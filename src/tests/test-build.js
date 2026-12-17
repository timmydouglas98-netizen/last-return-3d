// Build pipeline tests: storage isolation (isolated()), storage-iteration guard,
// 3D cover asset integrity & size savings, and prototype/ decoupling.
const assert = require("assert");
const cp = require("child_process");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.resolve(__dirname, "..", "..");
let passed = 0;
function ok(cond, msg) {
  assert(cond, msg);
  passed++;
}

// 1. Run Python tests directly against src/build.py's isolated() and check_storage_iteration()
const pyScript = `
import json, pathlib, sys
sys.path.insert(0, str(pathlib.Path(${JSON.stringify(path.join(ROOT, "src"))})))
import build

cases = [
    # (input, allow_ls_alias, expected)
    ('localStorage.getItem(a ? "x" : "y")', False, 'localStorage.getItem("lr2-" + (a ? "x" : "y"))'),
    ('sessionStorage.setItem(k || "def", "1")', False, 'sessionStorage.setItem("lr2-" + (k || "def"), "1")'),
    ('window.localStorage.getItem("k")', False, 'window.localStorage.getItem("lr2-" + ("k"))'),
    ('window.sessionStorage.removeItem("k")', False, 'window.sessionStorage.removeItem("lr2-" + ("k"))'),
    ('window.indexedDB.open("fsn-cache", 1)', False, 'window.indexedDB.open("lr2-" + ("fsn-cache"), 1)'),
    ('ls.getItem("k")', True, 'ls.getItem("lr2-" + ("k"))'),
    ('ls.setItem(k, v)', True, 'ls.setItem("lr2-" + (k), v)'),
    ('ls.removeItem("k")', True, 'ls.removeItem("lr2-" + ("k"))'),
    ('ls.getItem("k")', False, 'ls.getItem("k")'),
    ('ls.setItem(k, v)', False, 'ls.setItem(k, v)'),
    ('urls.open("x")', False, 'urls.open("x")'),
    ('urls.open("x")', True, 'urls.open("x")'),
    ('tools.getItem("x")', True, 'tools.getItem("x")'),
    ('foo.localStorage.getItem("x")', False, 'foo.localStorage.getItem("x")'),
    ('localStorage.setItem(makeKey(a, b), val)', False, 'localStorage.setItem("lr2-" + (makeKey(a, b)), val)'),
    ('localStorage.setItem("a,b)\\\\"c", "v")', False, 'localStorage.setItem("lr2-" + ("a,b)\\\\"c"), "v")'),
    ('localStorage.getItem(localStorage.getItem("k"))', False, 'localStorage.getItem("lr2-" + (localStorage.getItem("lr2-" + ("k"))))'),
    ('localStorage.setItem("a", sessionStorage.getItem("b"))', False, 'localStorage.setItem("lr2-" + ("a"), sessionStorage.getItem("lr2-" + ("b")))'),
]

results = []
for src, allow_ls, expected in cases:
    actual = build.isolated(src, allow_ls_alias=allow_ls)
    results.append({"src": src, "allow_ls": allow_ls, "expected": expected, "actual": actual})

bad_iters = [
    "Object.keys(localStorage)",
    "Object.entries(window.localStorage)",
    "Object.values(sessionStorage)",
    "Object.keys(window.sessionStorage)",
    "for (var k in localStorage) {}",
    "for (let k in window.sessionStorage) {}",
]
iter_results = []
for snippet in bad_iters:
    raised = False
    try:
        build.check_storage_iteration("test", snippet)
    except RuntimeError:
        raised = True
    iter_results.append({"snippet": snippet, "raised": raised})

good_ok = True
try:
    build.check_storage_iteration("test", "for (var i = 0; i < localStorage.length; i++) localStorage.key(i);")
except RuntimeError:
    good_ok = False

print(json.dumps({"cases": results, "iters": iter_results, "good_ok": good_ok}))
`;

const pyOut = cp.execFileSync("python3", ["-c", pyScript], { cwd: ROOT, encoding: "utf8" });
const pyRes = JSON.parse(pyOut);

for (const c of pyRes.cases) {
  ok(
    c.actual === c.expected,
    `isolated(${c.src}, allow_ls=${c.allow_ls}): expected ${c.expected}, got ${c.actual}`
  );
}
for (const it of pyRes.iters) {
  ok(it.raised === true, `check_storage_iteration must reject: ${it.snippet}`);
}
ok(pyRes.good_ok === true, "check_storage_iteration allows localStorage.key(i) loop");

// 2. Runtime verification in JS VM that rewritten ternary & logical-OR expressions preserve precedence
{
  const seen = [];
  const fakeStorage = {
    getItem(k) { seen.push(["get", k]); return k; },
    setItem(k, v) { seen.push(["set", k, v]); }
  };
  const ternCode = pyRes.cases[0].actual; // localStorage.getItem("lr2-" + (a ? "x" : "y"))
  const orCode = pyRes.cases[1].actual;   // sessionStorage.setItem("lr2-" + (k || "def"), "1")
  const ctx = { localStorage: fakeStorage, sessionStorage: fakeStorage, a: false, k: "" };
  vm.runInNewContext(ternCode, ctx);
  ctx.a = true;
  vm.runInNewContext(ternCode, ctx);
  vm.runInNewContext(orCode, ctx);
  ctx.k = "custom";
  vm.runInNewContext(orCode, ctx);
  ok(seen[0][1] === "lr2-y", "ternary false branch gets lr2- prefix: " + seen[0][1]);
  ok(seen[1][1] === "lr2-x", "ternary true branch gets lr2- prefix: " + seen[1][1]);
  ok(seen[2][1] === "lr2-def", "logical OR fallback gets lr2- prefix: " + seen[2][1]);
  ok(seen[3][1] === "lr2-custom", "logical OR truthy key gets lr2- prefix: " + seen[3][1]);
}

// 3. Verify src/scenes/covers/ has 16 valid non-empty images and is much smaller than prototype/src/covers/
const coversDir = path.join(ROOT, "src", "scenes", "covers");
const manifestPath = path.join(coversDir, "manifest.json");
ok(fs.existsSync(manifestPath), "src/scenes/covers/manifest.json exists");
const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
ok(Array.isArray(manifest) && manifest.length === 16, "manifest lists exactly 16 covers");

let totalNewBytes = 0;
for (const fname of manifest) {
  const fpath = path.join(coversDir, fname);
  ok(fs.existsSync(fpath), "cover file exists: " + fname);
  const buf = fs.readFileSync(fpath);
  ok(buf.length > 500, "cover file is non-empty: " + fname + " (" + buf.length + " bytes)");
  const isJpeg = buf[0] === 0xff && buf[1] === 0xd8;
  const isWebp = buf.slice(0, 4).toString("ascii") === "RIFF" && buf.slice(8, 12).toString("ascii") === "WEBP";
  ok(isJpeg || isWebp, "cover file has valid JPEG or WebP magic bytes: " + fname);
  totalNewBytes += buf.length;
}
ok(totalNewBytes < 250000, "16 resized covers stay compact (<250 KB): " + totalNewBytes + " bytes");

const protoMovies = path.join(ROOT, "prototype", "src", "movies.json");
if (fs.existsSync(protoMovies)) {
  const movies = JSON.parse(fs.readFileSync(protoMovies, "utf8")).slice(0, 16);
  let totalProtoBytes = 0;
  for (const m of movies) {
    totalProtoBytes += fs.statSync(path.join(ROOT, "prototype", "src", "covers", m[0] + ".webp")).size;
  }
  ok(
    totalNewBytes < totalProtoBytes * 0.5,
    `resized covers (${totalNewBytes} B) are >50% smaller than prototype (${totalProtoBytes} B)`
  );
}

// 4. Verify src/build.py has zero references to prototype/ and street.html dropped @@SHARED_ART_KIT@@
const buildPy = fs.readFileSync(path.join(ROOT, "src", "build.py"), "utf8");
ok(!/prototype\//.test(buildPy), "src/build.py has zero references to prototype/");
const streetHtml = fs.readFileSync(path.join(ROOT, "src", "street", "street.html"), "utf8");
ok(streetHtml.indexOf("@@SHARED_ART_KIT@@") === -1, "src/street/street.html has no unused @@SHARED_ART_KIT@@");

console.log("Build tests: " + passed + " passed, 0 failed.");
