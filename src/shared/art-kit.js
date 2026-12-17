  function rand(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
  function hx(c) { var n = parseInt(c.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function hexOf(a) {
    var s = "#";
    for (var i = 0; i < 3; i++) { var v = Math.max(0, Math.min(255, Math.round(a[i]))); s += (v < 16 ? "0" : "") + v.toString(16); }
    return s;
  }
  function cmix(a, b, t) { var x = hx(a), y = hx(b); return hexOf([x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t]); }
  function cmul(a, b, k) { var x = hx(a), y = hx(b); k = k || 1; return hexOf([x[0] * y[0] / 255 * k, x[1] * y[1] / 255 * k, x[2] * y[2] / 255 * k]); }

  var LIGHT = {
    day:    { sun: "#fff8ea", amb: "#aeb8da", top: "#f4f6ff", haze: "#c3d7ea", warm: 0, lx: -1, ly: -1,
              sky: [[0, "#2c6fc4"], [.38, "#5597dc"], [.72, "#97c2e8"], [1, "#d0e4ee"]], ovc: ["#7d889a", "#b3bbc7"],
              cloud: ["#9aa5cb", "#c3cce6", "#f2f5ff", "#ffffff"] },
    golden: { sun: "#ffd6a0", amb: "#9f98c4", top: "#ffe4c6", haze: "#ecc1a4", warm: 0, lx: -1, ly: -.45,
              sky: [[0, "#36639f"], [.36, "#7596c8"], [.64, "#d9b8a4"], [.86, "#ffc48a"], [1, "#ffdba4"]], ovc: ["#88808f", "#c3aaa3"],
              cloud: ["#957c9e", "#c49fae", "#ffdcbe", "#fff3df"] },
    sunset: { sun: "#eeb1aa", amb: "#857eb4", top: "#d9b2c8", haze: "#c38aa2", warm: .85, lx: -1, ly: .4,
              sky: [[0, "#1d2558"], [.26, "#3b3c7a"], [.5, "#81538a"], [.68, "#cf7883"], [.84, "#f4a46b"], [1, "#ffd08d"]], ovc: ["#3c385a", "#82667e"],
              cloud: ["#3c2f5f", "#5a4478", "#875b87", "#f39a76"] },
    night:  { sun: "#7682bc", amb: "#46508a", top: "#6670ac", haze: "#323a6c", warm: 1, lx: .25, ly: -1,
              sky: [[0, "#050820"], [.4, "#0e1646"], [.72, "#1c2257"], [.9, "#332c5f"], [1, "#553c65"]], ovc: ["#0e1025", "#28263e"],
              cloud: ["#0f132e", "#181e47", "#252d5e", "#444f88"] }
  };
  var OVC = { clear: 0, cloudy: .22, overcast: .55, drizzle: .55, rain: .66, storm: .8, fog: .5, snow: .55 };
  function outLook(mode, wx) {
    var L = LIGHT[mode], ovc = OVC[wx] || 0, heavy = ovc > .3, storm = wx === "storm";
    var P = { mode: mode, wx: wx, ovc: ovc, heavy: heavy, storm: storm, wet: wx === "drizzle" || wx === "rain" || storm,
      snow: wx === "snow", fog: wx === "fog", warm: L.warm, lit: L.warm > 0, night: mode === "night", lx: L.lx, ly: L.ly };
    var dull = cmix(L.amb, "#ffffff", mode === "night" ? .1 : .32);
    P.sun = heavy ? cmix(L.sun, dull, .82) : ovc ? cmix(L.sun, dull, .3) : L.sun;
    P.amb = heavy ? cmix(L.amb, dull, .3) : L.amb;
    P.top = heavy ? cmix(L.top, dull, .7) : L.top;
    P.haze = heavy ? cmix(L.haze, L.ovc[1], .75) : L.haze;
    if (heavy) { P.lx = -.2; P.ly = -1; }
    var sky = L.sky;
    if (heavy) sky = [[0, L.ovc[0]], [.6, cmix(L.ovc[0], L.ovc[1], .55)], [1, L.ovc[1]]];
    else if (ovc) sky = sky.map(function (s) { return [s[0], cmix(s[1], L.ovc[1], .25)]; });
    P.cloud = heavy ? [cmul(L.ovc[0], "#9a9aae"), L.ovc[0], cmix(L.ovc[0], L.ovc[1], .5), cmix(L.ovc[1], "#ffffff", mode === "night" ? .05 : .18)] : L.cloud;
    if (storm) {
      // a storm darkens the day; at night it is already dark, so it only greys a little (the cars and lot must still read)
      var dk = mode === "night" ? "#dcdaea" : "#b6b4cc";
      P.sun = cmul(P.sun, dk); P.amb = cmul(P.amb, dk); P.top = cmul(P.top, dk); P.haze = cmul(P.haze, dk);
      var dsk = mode === "night" ? "#d4d2e4" : "#a8a6c0";
      sky = sky.map(function (s) { return [s[0], cmul(s[1], dsk)]; });
      P.cloud = P.cloud.map(function (c) { return cmul(c, dsk); });
    }
    if (wx === "snow" && mode !== "night") { P.haze = cmix(P.haze, "#e8ecf4", .35); }
    P.sky = sky;
    P.ink = "#2a1c18";
    return P;
  }
  function Hz(P, col, d) { if (P.fog) d = Math.min(.9, d * 1.75 + .1); return cmix(col, P.haze, d); }

  // ---- little SVG writers (the background is assembled as SVG, then painted into a canvas) ----
  function n1(v) { return Math.round(v * 10) / 10; }
  function R(x, y, w, h, f, ex) { return '<rect x="' + n1(x) + '" y="' + n1(y) + '" width="' + n1(w) + '" height="' + n1(h) + '" fill="' + f + '"' + (ex || "") + "/>"; }
  function Pt(d, f, ex) { return '<path d="' + d + '" fill="' + f + '"' + (ex || "") + "/>"; }
  function Pg(pts, f, ex) {
    var s = [];
    for (var i = 0; i < pts.length; i += 2) s.push(n1(pts[i]) + "," + n1(pts[i + 1]));
    return '<polygon points="' + s.join(" ") + '" fill="' + f + '"' + (ex || "") + "/>";
  }
  function El(cx, cy, rx, ry, f, ex) { return '<ellipse cx="' + n1(cx) + '" cy="' + n1(cy) + '" rx="' + n1(rx) + '" ry="' + n1(ry) + '" fill="' + f + '"' + (ex || "") + "/>"; }
  function Ci(cx, cy, r, f, ex) { return '<circle cx="' + n1(cx) + '" cy="' + n1(cy) + '" r="' + n1(r) + '" fill="' + f + '"' + (ex || "") + "/>"; }
  function op(a) { return ' fill-opacity="' + a + '"'; }
  // a scalloped blob: leafy clumps, cloud puffs, shrubs
  function blobD(cx, cy, rx, ry, r, lobes, amp) {
    var pts = [], ph = r() * 6.2832, i;
    for (i = 0; i < lobes; i++) {
      var a = ph + i / lobes * 6.2832, k = 1 + (r() - .5) * amp;
      pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
    }
    var d = "M" + n1(pts[0][0]) + "," + n1(pts[0][1]);
    for (i = 0; i < lobes; i++) {
      var p = pts[i], q = pts[(i + 1) % lobes], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, b = .2 + r() * .14;
      d += " Q" + n1(mx + (mx - cx) * b) + "," + n1(my + (my - cy) * b) + " " + n1(q[0]) + "," + n1(q[1]);
    }
    return d + "Z";
  }
  var clipN = 0;
  // cel-painted mass: a lit crescent on the side facing the light, body tone, then a hard shadow tone
  // on the far side. shapes(fill) draws the silhouette in one colour; cols = [deep, shade, body, lit]
  function celMass(shapes, box, cols, lx, ly, k, shadeCut) {
    var id = "cm" + (clipN++), o = '<clipPath id="' + id + '">' + shapes("#000") + "</clipPath>";
    o += '<g clip-path="url(#' + id + ')">' + R(box[0], box[1], box[2], box[3], cols[3]);
    o += '<g transform="translate(' + n1(-lx * k) + "," + n1(-ly * k) + ')">' + shapes(cols[2]) + "</g>";
    if (shadeCut) o += shadeCut;
    return o + "</g>";
  }



  function streak(x, y, w, t, r, cols, lx, ly) {
    // a long flat stratus band
    var n = Math.max(4, Math.round(w / (t * 1.6))), segs = [], seeds = [];
    for (var i = 0; i < n; i++) {
      var u = (i + .5) / n, bell = Math.pow(Math.sin(Math.PI * u), .7);
      segs.push([x + u * w + (r() - .5) * t, y - t * .25 * bell + (r() - .5) * t * .4, (w / n) * (.7 + r() * .5) + t * .6, t * (.35 + .75 * bell) * (.8 + r() * .4)]);
      seeds.push(Math.floor(r() * 1e6) + 1);
    }
    function shapes(f) { return segs.map(function (s, j) { return Pt(blobD(s[0], s[1], s[2] * .62, s[3], rand(seeds[j]), 8, .14), f); }).join("") + El(x + w / 2, y + t * .3, w * .5, t * .26, f); }
    // the shadow edge follows the band's own rise and fall, puff by puff, instead of a ruler line across the middle
    var pts = segs.map(function (s) { return [s[0], s[1] + (ly > 0 ? s[3] * .34 : -s[3] * .1)]; }).sort(function (a, b) { return a[0] - b[0]; });
    var xl = x - t * 2, xr = x + w + t * 2, edge = "";
    for (var k = 0; k < pts.length; k++) {
      var nx = k + 1 < pts.length ? (pts[k][0] + pts[k + 1][0]) / 2 : xr, ny = k + 1 < pts.length ? (pts[k][1] + pts[k + 1][1]) / 2 : pts[k][1];
      edge += " Q" + n1(pts[k][0]) + "," + n1(pts[k][1] + (k % 2 ? 1 : -1) * t * .06) + " " + n1(nx) + "," + n1(ny);
    }
    var cut;
    if (ly > 0) cut = Pt("M" + n1(xl) + "," + n1(y - t * 3) + " L" + n1(xr) + "," + n1(y - t * 3) + " L" + n1(xr) + "," + n1(pts[pts.length - 1][1]) + revEdge(pts, xl, t) + " Z", cols[1]);
    else cut = Pt("M" + n1(xl) + "," + n1(pts[0][1]) + edge + " L" + n1(xr) + "," + n1(y + t * 3) + " L" + n1(xl) + "," + n1(y + t * 3) + " Z", cols[1]);
    return celMass(shapes, [x - t * 2, y - t * 3, w + t * 4, t * 6], cols, lx, ly, t * .28, cut);
  }
  function revEdge(pts, xl, t) {
    var d = "";
    for (var k = pts.length - 1; k >= 0; k--) {
      var nx = k > 0 ? (pts[k][0] + pts[k - 1][0]) / 2 : xl, ny = k > 0 ? (pts[k][1] + pts[k - 1][1]) / 2 : pts[k][1];
      d += " Q" + n1(pts[k][0]) + "," + n1(pts[k][1] + (k % 2 ? 1 : -1) * t * .06) + " " + n1(nx) + "," + n1(ny);
    }
    return d;
  }



  var INK = "#2a1c18";
  function ink(w, c) { return ' stroke="' + (c || INK) + '" stroke-width="' + (w || 2) + '" stroke-linejoin="round" stroke-linecap="round"'; }
  // a painted glow: hard-edged rings of light, the way they were laid in on a cel
  // A pale lamp colour laid thinly over a dusk sky reads as grey smoke, not light; so the outer rings of a pale glow
  // are a warmer, stronger version of it and only the core keeps the lamp's own cream.
  function pale(col) { var c = hx(col), mx = Math.max(c[0], c[1], c[2]), mn = Math.min(c[0], c[1], c[2]); return mn > 160 && mx - mn < 90; }
  function halo(cx, cy, rx, ry, col, a, cls) {
    var outer = col, mid = col;
    var k = [.26, .38, .6];
    // a lamp's glow is tighter and brighter than a neon's wash
    if (pale(col)) { outer = cmix(col, "#ff8a3d", .6); mid = cmix(col, "#ffb04a", .35); rx *= .7; ry *= .7; k = [.2, .42, .85]; }
    return '<g' + (cls ? ' class="' + cls + '"' : "") + ">" + El(cx, cy, rx, ry, outer, op((a * k[0]).toFixed(3))) + El(cx, cy, rx * .7, ry * .7, mid, op((a * k[1]).toFixed(3))) + El(cx, cy, rx * .42, ry * .42, col, op((a * k[2]).toFixed(3))) + "</g>";
  }
  function rhalo(x, y, w, h, pad, col, a) {
    var o = "";
    for (var i = 2; i >= 1; i--) o += '<rect x="' + n1(x - pad * i) + '" y="' + n1(y - pad * i) + '" width="' + n1(w + pad * i * 2) + '" height="' + n1(h + pad * i * 2) + '" rx="' + n1(pad * i * 2) + '" fill="' + (i === 2 && pale(col) ? cmix(col, "#ff8a3d", .5) : col) + '"' + op((a * (i === 2 ? .1 : .16)).toFixed(3)) + "/>";
    return o;
  }


  var texTile = null;
  function paintTile() {
    var c = document.createElement("canvas"); c.width = c.height = 256;
    var g = c.getContext("2d"), img = g.createImageData(256, 256), d = img.data, oct = [[4, .5, 11], [8, .32, 23], [32, .18, 37]], grids = [], r = rand(997);
    oct.forEach(function (o) { var a = [], q = rand(o[2]); for (var i = 0; i < o[0] * o[0]; i++) a.push(q()); grids.push(a); });
    for (var y = 0; y < 256; y++) for (var x = 0; x < 256; x++) {
      var v = 0;
      for (var k = 0; k < oct.length; k++) {
        var n = oct[k][0], gx = x / 256 * n, gy = y / 256 * n, x0 = Math.floor(gx), y0 = Math.floor(gy), fx = gx - x0, fy = gy - y0, G = grids[k];
        fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
        var x1 = (x0 + 1) % n, y1 = (y0 + 1) % n, a = G[y0 * n + x0], b = G[y0 * n + x1], cc = G[y1 * n + x0], dd = G[y1 * n + x1];
        v += (a + (b - a) * fx + (cc - a) * fy + (a - b - cc + dd) * fx * fy) * oct[k][1];
      }
      var j = (y * 256 + x) * 4, val = 128 + (v - .5) * 120 + (r() - .5) * 34;
      d[j] = d[j + 1] = d[j + 2] = val; d[j + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    return c;
  }
  function texturize(cv, a) {
    try {
      var g = cv.getContext("2d");
      g.save();
      g.globalAlpha = a;
      g.globalCompositeOperation = "overlay";
      g.fillStyle = g.createPattern(texTile || (texTile = paintTile()), "repeat");
      g.fillRect(0, 0, cv.width, cv.height);
      g.restore();
    } catch (e) {}
  }
  function svgToCanvas(svg, cv, ok, done) {
    var img = new Image(), url = null;
    function fin(good) {
      if (url) try { URL.revokeObjectURL(url); } catch (e) {}
      if (!ok()) return;
      if (good) try { var g = cv.getContext("2d"); g.clearRect(0, 0, cv.width, cv.height); g.drawImage(img, 0, 0, cv.width, cv.height); } catch (e) { good = false; }
      done(good);
    }
    img.onload = function () { fin(true); };
    img.onerror = function () { fin(false); };
    try { url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" })); img.src = url; }
    catch (e) { url = null; img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg); }
  }

  function dropTile(size, n, lmin, lmax, w, amin, amax, seed) {
    var r = rand(seed), out = '<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size + '">';
    for (var i = 0; i < n; i++) {
      var x = r() * size, len = lmin + r() * (lmax - lmin), y = r() * (size - len), a = (amin + r() * (amax - amin)).toFixed(2);
      out += '<path d="M' + x.toFixed(1) + "," + y.toFixed(1) + " L" + (x + w * .5).toFixed(1) + "," + (y + len).toFixed(1) + " L" + (x - w * .5).toFixed(1) + "," + (y + len).toFixed(1) + 'Z" fill="#e4ecff" fill-opacity="' + a + '"/>';
    }
    return 'url("data:image/svg+xml;charset=utf-8,' + encodeURIComponent(out + "</svg>") + '")';
  }

