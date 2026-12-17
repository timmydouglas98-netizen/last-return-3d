  function svgWrap(body, w, h) { return '<svg xmlns="http://www.w3.org/2000/svg" width="' + (w || 1920) + '" height="' + (h || 1080) + '" viewBox="0 0 1920 1080">' + body + "</svg>"; }

  function resolveLook(mode, wx) {
    var m = (typeof mode === "string" && LIGHT[mode]) ? mode : (typeof WORLD !== "undefined" && WORLD.mode ? WORLD.mode() : "night");
    var w = (typeof wx === "string" && OVC.hasOwnProperty(wx)) ? wx : (typeof WORLD !== "undefined" && WORLD.weather ? WORLD.weather() : "clear");
    return outLook(m, w);
  }

  // Rolling northern conifer treeline silhouette across the far shore of Pell Lake
  function pineRidge(yBase, hMin, hMax, step, seed, fill, x0, x1, hillAmp, ex) {
    var r = rand(seed), x = x0, d = "M" + n1(x0) + "," + n1(yBase + 60) + " L" + n1(x0) + "," + n1(yBase);
    var ph1 = r() * 6.28, ph2 = r() * 6.28;
    while (x < x1) {
      var w = step * (.7 + r() * .65);
      var hill = Math.sin(x * .0026 + ph1) * hillAmp + Math.cos(x * .0058 + ph2) * (hillAmp * .45);
      var h = hMin + r() * (hMax - hMin);
      var top = yBase - h - hill;
      var mid = x + w * .5;
      var shY = top + h * .46;
      d += " L" + n1(x + w * .22) + "," + n1(shY) + " L" + n1(mid) + "," + n1(top) + " L" + n1(x + w * .78) + "," + n1(shY) + " L" + n1(x + w) + "," + n1(yBase - Math.max(0, hill * .5) - h * .14);
      x += w;
    }
    d += " L" + n1(x1) + "," + n1(yBase + 60) + " Z";
    return Pt(d, fill, ex);
  }

  // =================== Pell Lake through the bar's window (the stage's backdrop) ===================
  function cityView(mode, wx) {
    var P = resolveLook(mode, wx), r = rand(77), o = "", i;
    var skyStops = P.sky.map(function (s) {
      return '<stop offset="' + s[0] + '" stop-color="' + s[1] + '"/>';
    }).join("");
    var glowCol = P.night ? "#8ea2d6" : P.mode === "sunset" ? "#f29a6a" : P.mode === "golden" ? "#ffd090" : "#e6f0f8";
    var glowOp = P.heavy || P.fog ? (P.night ? ".1" : ".16") : (P.night ? ".24" : P.mode === "day" ? ".24" : ".42");

    var skyTop = P.sky[0][1], skyMid = P.sky[Math.floor(P.sky.length / 2)][1], skyBot = P.sky[P.sky.length - 1][1];
    var lakeTint = P.night ? "#080f20" : P.mode === "sunset" ? "#1d1a32" : P.mode === "golden" ? "#1f2b40" : "#1d3852";
    var lk0 = cmix(skyBot, lakeTint, P.heavy ? .46 : .34);
    var lk1 = cmix(skyMid, lakeTint, .56);
    var lk2 = cmix(skyTop, lakeTint, .74);

    o += "<defs>" +
      '<linearGradient id="cs" x1="0" y1="0" x2="0" y2="750" gradientUnits="userSpaceOnUse">' + skyStops + "</linearGradient>" +
      '<radialGradient id="cg" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="' + glowCol + '" stop-opacity="' + glowOp + '"/><stop offset="1" stop-color="' + glowCol + '" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="lk" x1="0" y1="740" x2="0" y2="1008" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="' + lk0 + '"/><stop offset=".48" stop-color="' + lk1 + '"/><stop offset="1" stop-color="' + lk2 + '"/></linearGradient>' +
      "</defs>";

    // sky + horizon glow
    o += R(0, 0, 1920, 750, "url(#cs)") + El(P.night ? 1390 : 960, 710, 1180, 290, "url(#cg)");

    // stars & pale moon on clear / partly cloudy nights
    if (P.night && !P.heavy && !P.fog) {
      var sr = rand(313);
      for (i = 0; i < 44; i++) {
        var sx = 54 + sr() * 1812, sy = 48 + sr() * 420, srad = .9 + sr() * 1.3;
        o += Ci(sx, sy, srad, sr() < .65 ? "#dce6ff" : "#fff1d0", op((.2 + sr() * .48).toFixed(2)));
      }
      o += halo(1390, 210, 88, 88, "#cad8f8", .36) + Ci(1390, 210, 24, "#eef3ff", op(".88")) + Ci(1398, 204, 21, skyTop, op(".18"));
    }

    // stratus cloud bands
    var cloudBands = [[160, 145, 620, 25], [1080, 96, 680, 22], [720, 275, 540, 18]];
    if (P.heavy) cloudBands.push([80, 340, 820, 28], [1040, 320, 780, 26]);
    cloudBands.forEach(function (b) {
      o += streak(b[0], b[1], b[2], b[3], r, P.cloud, P.lx, P.ly);
    });

    // distant northern pine ridges on the far shore (y ~ 560..760)
    var farBase = P.night ? "#131b33" : P.mode === "sunset" ? "#31284a" : P.mode === "golden" ? "#3e4662" : "#4b657b";
    var midBase = P.night ? "#0d1527" : P.mode === "sunset" ? "#231f3a" : P.mode === "golden" ? "#2b3648" : "#2d4843";
    var nearBase = P.night ? "#090f1d" : P.mode === "sunset" ? "#19172b" : P.mode === "golden" ? "#1f2936" : "#1e342f";
    var colFar = Hz(P, farBase, P.fog ? .74 : P.snow ? .56 : P.heavy ? .46 : .36);
    var colMid = Hz(P, midBase, P.fog ? .56 : P.snow ? .38 : P.heavy ? .3 : .18);
    var colNear = Hz(P, nearBase, P.fog ? .42 : P.snow ? .26 : .08);

    o += pineRidge(734, 42, 108, 26, 41, colFar, -20, 1940, 32);

    // far-shore small-town water tower silhouette rising above the left pines
    var wtCol = Hz(P, midBase, P.fog ? .66 : P.snow ? .48 : .32);
    o += R(506, 624, 38, 30, wtCol) + Pg([502, 624, 525, 608, 548, 624], wtCol) + R(501, 653, 48, 4, wtCol) +
      '<path d="M510,657 L502,724 M520,657 L517,724 M530,657 L533,724 M540,657 L548,724 M506,684 L544,684 M504,706 L546,706" fill="none" stroke="' + wtCol + '" stroke-width="2.5"/>';

    o += pineRidge(742, 26, 76, 20, 83, colMid, -20, 1940, 18);
    // near wooded headlands framing the cove on left and right
    o += pineRidge(752, 22, 62, 18, 129, colNear, -20, 440, 14);
    o += pineRidge(752, 22, 66, 18, 173, colNear, 1480, 1940, 14);

    if (P.snow) {
      o += El(210, 744, 240, 8, Hz(P, "#dce6f2", .32), op(".65")) +
        El(1710, 744, 240, 8, Hz(P, "#dce6f2", .32), op(".65")) +
        R(0, 738, 1920, 4, Hz(P, "#dce6f2", .45), op(".32"));
    }
    if (P.fog) {
      o += El(960, 732, 1240, 56, P.haze, op(".44")) +
        El(420, 742, 620, 38, P.haze, op(".36")) +
        El(1520, 740, 640, 40, P.haze, op(".36"));
    }

    // calm Pell Lake water (y ~ 740..1006)
    o += R(0, 740, 1920, 268, "url(#lk)");

    // soft vertical moon / horizon shimmer on the water
    var shimX = P.night ? 1390 : 960;
    var shimCol = P.night ? "#b8c9ee" : P.mode === "sunset" ? "#f5b082" : P.mode === "golden" ? "#ffe0a8" : "#dce9f5";
    var shimA = P.heavy || P.fog ? .12 : (P.night ? .3 : .34);
    var wr = rand(211);
    for (i = 0; i < 18; i++) {
      var wy = 752 + i * 13 + wr() * 4;
      var ww = 54 + i * 14 + wr() * 36;
      var wxOff = (wr() - .5) * (18 + i * 3);
      var wa = shimA * (1 - i / 22) * (.55 + wr() * .45);
      o += R(shimX + wxOff - ww / 2, wy, ww, 2.5 + (i > 10 ? 1 : 0), shimCol, op(wa.toFixed(3)));
    }

    // subtle calm horizontal lake ripples
    for (i = 0; i < 28; i++) {
      var ry = 754 + wr() * 238, rx = 40 + wr() * 1760, rw = 48 + wr() * 140;
      o += R(rx, ry, rw, 2, i % 3 === 0 ? lk0 : lakeTint, op((.16 + wr() * .16).toFixed(2)));
    }

    // 5 tiny warm amber cabin lights across the far shoreline with gentle broken water reflections
    var cabins = [[365, 741], [685, 739], [1035, 742], [1295, 740], [1595, 742]];
    var cabA = P.night ? 1 : P.mode === "sunset" ? .85 : (P.heavy || P.fog || P.snow) ? .55 : .28;
    cabins.forEach(function (c, ci) {
      var cx = c[0], cy = c[1], cr = rand(500 + ci * 19);
      o += halo(cx, cy, 17, 10, "#ffba63", cabA * .52);
      o += R(cx - 3, cy - 2, 6, 4, "#ffda8c", op((cabA * .94).toFixed(2)));
      if (ci % 2 === 0) o += R(cx + 6, cy - 1, 3, 3, "#ffc872", op((cabA * .68).toFixed(2)));
      for (var k = 0; k < 6; k++) {
        var rfy = cy + 12 + k * (9 + k * 2.1);
        var rfw = 8 + k * 1.4 + cr() * 6;
        var rfx = cx - rfw / 2 + (cr() - .5) * (4 + k * 1.6);
        var rfa = cabA * (.5 - k * .065) * (P.fog ? .65 : 1);
        if (rfa > .04) o += R(rfx, rfy, rfw, 2.2, "#ffca76", op(rfa.toFixed(3)));
      }
    });

    return o;
  }

  function windowPlateSVG(mode, wx) {
    // Pell Lake seen through the bar's warm dark-wood picture window
    var o = cityView(mode, wx), wd = "#24140d", wl = "#58341e", wh = "#8a5a34";
    // outer casing & bevel trim
    o += R(0, 0, 1920, 36, wd) + R(0, 36, 1920, 6, wl) + R(0, 42, 1920, 2, "#140a06");
    o += R(0, 0, 36, 1080, wd) + R(36, 0, 6, 1080, wl);
    o += R(1884, 0, 36, 1080, wd) + R(1878, 0, 6, 1080, wl);
    // warm dark wood sill along the bottom
    o += R(0, 1004, 1920, 76, "#341c12") + R(0, 1000, 1920, 10, "#5e3820") + R(0, 1000, 1920, 3, wh) + R(0, 1010, 1920, 4, "#1a0d08");
    return svgWrap(o);
  }

  function fairyLights(x0, y0, x1, y1, sag, n, seed) {
    var r = rand(seed), o = '<path d="M' + x0 + "," + y0 + " Q" + (x0 + x1) / 2 + "," + ((y0 + y1) / 2 + sag * 2) + " " + x1 + "," + y1 + '" fill="none" stroke="#1a0d08" stroke-width="3"/>';
    // warm muted tavern tones: amber, cream, soft teal, warm dusty rose
    var cols = ["#e6a94e", "#f5e2ba", "#68a8a3", "#d47a7a"];
    for (var i = 1; i < n; i++) {
      var t = i / n, x = x0 + (x1 - x0) * t, y = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * ((y0 + y1) / 2 + sag * 2) + t * t * y1, c = cols[i % cols.length];
      o += '<g class="twk" style="animation-delay:-' + (r() * 3.2).toFixed(2) + 's">' + Ci(x, y + 9, 14, c, op(".2")) + Ci(x, y + 9, 6.5, cmix(c, "#fff7e2", .42), ink(2, "#1a0d08")) + "</g>";
    }
    return o;
  }

  function candle(x, y) {
    return halo(x, y - 20, 68, 48, "#ffcb74", .48) + R(x - 13, y - 26, 26, 28, "#b04c36", ink(2.5) + ' fill-opacity=".86"') + '<path class="flame" d="M' + x + "," + (y - 46) + " q7,12 0,18 q-7,-6 0,-18 Z" + '" fill="#ffd97d"' + ink(1.5) + "/>";
  }

  function weatherCels(P) {
    var o = "", i, r;
    if (P.fog) {
      var bands = [
        [340, 706, 460, 26, ".18", "mist-band", "0s"],
        [1360, 752, 520, 30, ".2", "mist-band mist-rev", "-9s"],
        [760, 818, 560, 28, ".16", "mist-band", "-18s"],
        [1420, 882, 480, 24, ".14", "mist-band mist-rev", "-5s"]
      ];
      bands.forEach(function (b) {
        o += '<g class="' + b[5] + '" style="animation-delay:' + b[6] + '">' + El(b[0], b[1], b[2], b[3], P.haze, op(b[4])) + "</g>";
      });
    } else if (P.snow) {
      r = rand(911);
      var far = "", near = "";
      for (i = 0; i < 18; i++) {
        far += Ci(56 + r() * 1808, 48 + r() * 940, 1.8 + r() * 1.4, "#e6eef8", op((.28 + r() * .26).toFixed(2)));
      }
      for (i = 0; i < 12; i++) {
        near += Ci(56 + r() * 1808, 48 + r() * 940, 2.8 + r() * 1.8, "#f0f5fc", op((.38 + r() * .3).toFixed(2)));
      }
      o += '<g class="snow-layer snow-far">' + far + '<g transform="translate(0,-960)">' + far + '</g></g>' +
        '<g class="snow-layer snow-near">' + near + '<g transform="translate(0,-960)">' + near + "</g></g>";
    } else if (P.wet) {
      // subtle glistening wet-glass streaks along the outer & upper pane
      r = rand(641);
      var xs = [96, 168, 245, 340, 480, 690, 940, 1180, 1410, 1560, 1675, 1758, 1828];
      for (i = 0; i < xs.length; i++) {
        var gx = xs[i] + (r() - .5) * 28, gy = 68 + r() * 420, gl = 42 + r() * 96;
        var ga = (P.storm ? .22 : .15) + r() * .1;
        o += '<g class="glass-streak" style="animation-delay:-' + (r() * 6).toFixed(1) + 's">' +
          R(gx, gy, 2.2, gl, "#d8e6f8", op(ga.toFixed(2))) +
          Ci(gx + 1.1, gy + gl, 2.6, "#e6f0fc", op((ga * 1.35).toFixed(2))) +
          "</g>";
      }
    }
    if (!o) return "";
    return '<defs><clipPath id="winClip">' + R(42, 42, 1836, 958, "#000") + '</clipPath></defs><g clip-path="url(#winClip)">' + o + "</g>";
  }

  function windowCelsSVG(mode, wx) {
    var P = resolveLook(mode, wx), o = "";
    // far-shore silhouette radio mast with slow pulsing red warning beacon
    var mastCol = Hz(P, P.night ? "#0d1426" : "#22293c", P.fog ? .56 : P.snow ? .34 : .18);
    o += '<path d="M1214,738 L1217,510 L1219,510 L1222,738 Z" fill="' + mastCol + '"/>' +
      '<path d="M1215,696 L1221,696 M1215.5,648 L1220.5,648 M1216,600 L1220,600 M1216.5,554 L1219.5,554" fill="none" stroke="' + mastCol + '" stroke-width="2"/>' +
      '<g class="beacon">' + Ci(1218, 506, 15, "#e0483e", op(".34")) + Ci(1218, 506, 7, "#ff786b", op(".7")) + Ci(1218, 506, 3.5, "#ffd4cc") + "</g>";
    o += weatherCels(P);
    o += fairyLights(40, 56, 1880, 56, 22, 26, 12);
    o += candle(1730, 1004) + candle(240, 1004);
    // potted plant on the sill
    o += Pt("M1466,1004 l8,-52 l52,0 l8,52 Z", "#9c523b", ink(3)) + Pt(blobD(1500, 920, 52, 44, rand(8), 9, .4), "#2c5c43", ink(3)) + Pt(blobD(1488, 906, 22, 16, rand(3), 7, .3), "#477d57");
    return o;
  }

  var POL_BG = ["#d4b483", "#a67474", "#738b99", "#7d8f72", "#8d7e99", "#c4916e"];
