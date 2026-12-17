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
    blob = json.dumps(dict(version=version, id=serial, venues=data), separators=(",", ":"))
    return (Path(__file__).parent / "loader/shell.html").read_text().replace("__PACKAGE__", blob.replace("<", r"\u003c"))
