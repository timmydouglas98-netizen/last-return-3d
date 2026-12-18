"""Assemble a self-contained, immutable TV edition without rewriting storage keys twice."""
import hashlib
import json
import re
from pathlib import Path

def package(version, rooms):
    data = {}
    for name, html in rooms.items():
        v = re.search(r'var APP_VERSION = "([^"]+)"', html).group(1)
        data[name] = dict(version=v, hash=hashlib.sha256(html.encode()).hexdigest(), html=html)
    assert set(data) == {"street", "video", "karaoke"}
    serial = hashlib.sha256("".join(e["hash"] for e in data.values()).encode()).hexdigest()[:10]
    # Share data URLs between rooms without changing the standalone documents.
    pattern = re.compile(r"data:[-a-zA-Z0-9.+/]+;base64,[A-Za-z0-9+/=]{256,}")
    from collections import Counter
    counts = Counter(url for html in rooms.values() for url in pattern.findall(html))
    assets = [url for url, count in counts.items() if count > 1]
    keys = {url: f"__PELL_A_{i}__" for i, url in enumerate(assets)}
    for name, entry in data.items():
        entry["html"] = pattern.sub(lambda m: keys.get(m[0], m[0]), entry["html"])
        restored = re.sub(r"__PELL_A_(\d+)__", lambda m: assets[int(m[1])], entry["html"])
        if restored != rooms[name]:
            raise ValueError(f"Package did not round-trip {name}")
    blob = json.dumps(dict(version=version, id=serial, venues=data, assets=assets), separators=(",", ":"))
    return (Path(__file__).parent / "loader/shell.html").read_text().replace("__PACKAGE__", blob.replace("<", r"\u003c"))
