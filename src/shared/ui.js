  // ---------- shared chrome: the clock, the remote-button hints and the screen itself look the same in every room ----------
  // The styles live in shared/look.css. Hints are PS1-style: the button as a small boxed label, coloured dots for the
  // coloured buttons.
  var UI = (function () {
    function clock(d) { return WORLD.stamp(d).time; }
    function e(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
    // parts: [key, label]. key is the button as printed ("OK", "BACK", "◀ ▶"), or r / g / y / b for a coloured button,
    // or "" for words alone.
    function hint(k, label) {
      var lab = e(label);
      if (!k) return '<span class="fsn-h">' + lab + "</span>";
      if (/^[rgyb]$/.test(k)) return '<span class="fsn-h"><i class="fsn-ck ' + k + '"></i>' + lab + "</span>";
      return '<span class="fsn-h"><kbd>' + e(k) + "</kbd>" + lab + "</span>";
    }
    function hints(parts) { return parts.map(function (p) { return hint(p[0], p[1]); }).join(""); }
    // one screen over every room: faint scanlines, a soft vignette and a little grain, the same everywhere
    function screen() {
      try {
        if (document.getElementById("lr-screen")) return;
        var s = document.createElement("div"); s.id = "lr-screen"; s.setAttribute("aria-hidden", "true");
        s.innerHTML = '<i class="lr-grain"></i>';
        var c = document.createElement("canvas"); c.width = c.height = 128;
        var g = c.getContext("2d"), im = g.createImageData(128, 128);
        for (var i = 0; i < im.data.length; i += 4) { var v = Math.random() * 255 | 0; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 22; }
        g.putImageData(im, 0, 0);
        s.firstChild.style.backgroundImage = "url(" + c.toDataURL() + ")";
        (document.body || document.documentElement).appendChild(s);
      } catch (x) {}
    }
    function screenPaused(paused) {
      try { document.documentElement.classList.toggle("lr-no-screen", !!paused); } catch (x) {}
    }
    var cutting = false, pendingCut = null;
    function cut(fn) {
      if (cutting) {
        if (typeof fn === "function") pendingCut = fn;
        return;
      }
      var calm = false;
      try {
        calm = document.documentElement.classList.contains("calm") ||
          (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
      } catch (x) {}
      if (calm) {
        if (typeof fn === "function") fn();
        return;
      }
      var el = document.getElementById("lr-cut");
      if (!el) {
        el = document.createElement("div");
        el.id = "lr-cut";
        el.setAttribute("aria-hidden", "true");
        (document.body || document.documentElement).appendChild(el);
        void el.offsetWidth;
      }
      cutting = true;
      pendingCut = null;
      el.classList.add("on");
      setTimeout(function () {
        try {
          if (typeof fn === "function") fn();
        } finally {
          setTimeout(function () {
            el.classList.remove("on");
            cutting = false;
            var next = pendingCut;
            pendingCut = null;
            if (next) cut(next);
          }, 60);
        }
      }, 240);
    }
    var mountedClock = null;
    function mountClock(parent) {
      var host = parent || document.body || document.documentElement;
      if (mountedClock && mountedClock.el && mountedClock.el.parentNode) {
        if (parent && mountedClock.el.parentNode !== host) host.appendChild(mountedClock.el);
        mountedClock.update();
        return mountedClock;
      }
      var el = document.createElement("div");
      el.className = "lr-clock-persist lr-win";
      el.setAttribute("aria-hidden", "true");
      el.innerHTML = '<span class="d"></span><span class="t"></span><span class="w"></span>';
      var dEl = el.children[0], tEl = el.children[1], wEl = el.children[2];
      host.appendChild(el);
      function update(d) {
        if (typeof WORLD !== "object" || !WORLD || !WORLD.stamp) return;
        var st = WORLD.stamp(d);
        if (dEl.textContent !== st.day) dEl.textContent = st.day;
        if (tEl.textContent !== st.time) tEl.textContent = st.time;
        if (wEl.textContent !== st.wx) wEl.textContent = st.wx;
      }
      update();
      setInterval(function () { update(); }, 10000);
      mountedClock = {
        el: el,
        update: update,
        dim: function (on) { el.classList.toggle("dim", !!on); },
        hide: function (on) { el.classList.toggle("hide", !!on); }
      };
      return mountedClock;
    }
    // someone (or something) speaking: a dialogue window with the speaker on its tab, inside the given stage
    var sayT = null;
    function say(stage, text, who, ms, opts) {
      var el = stage.querySelector(".lr-say");
      if (!el) { el = document.createElement("div"); el.className = "lr-say lr-win"; stage.appendChild(el); }
      var body = opts && opts.html ? String(text == null ? "" : text) : e(text);
      el.innerHTML = (who ? '<span class="lr-tag">' + e(who) + "</span>" : "") + body + '<i class="lr-more" aria-hidden="true">▼</i>';
      el.style.display = "block"; clearTimeout(sayT); sayT = null;
      if (ms) sayT = setTimeout(function () { sayT = null; el.style.display = "none"; }, ms);
      return el;
    }
    function unsay(stage) { clearTimeout(sayT); sayT = null; var el = stage.querySelector(".lr-say"); if (el) el.style.display = "none"; }
    // The day card: black, the weekday in the sign face, then the date, the sky, a notice and a line about last time.
    // Any key (or a few seconds) lets the day begin; that key goes no further.
    function dayCard(c, done) {
      var el = document.createElement("div"), closed = false, timer = null;
      el.id = "lr-day"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", c.weekday + " " + c.date);
      el.innerHTML = '<div class="lr-day-in"><div class="lr-day-w">' + e(c.weekday) + '</div><div class="lr-day-d">' + e(c.date) + "</div>" +
        '<div class="lr-day-m">' + e(c.meta) + "</div>" +
        (c.notice ? '<div class="lr-day-n"><span>The Pell Lake Courier</span>' + e(c.notice) + "</div>" : "") +
        (c.last ? '<div class="lr-day-l">' + e(c.last) + "</div>" : "") + "</div>";
      (document.body || document.documentElement).appendChild(el);
      function close() {
        if (closed) return; closed = true; clearTimeout(timer);
        document.removeEventListener("keydown", key, true);
        el.className = "off";
        setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 900);
        if (done) done();
      }
      function key(ev) {
        ev.preventDefault(); ev.stopPropagation();
        if (ev.repeat) return;
        if (typeof SCORE === "object" && SCORE && SCORE.start) SCORE.start();
        close();
      }
      document.addEventListener("keydown", key, true);
      el.addEventListener("click", close);
      var raf = window.requestAnimationFrame || function (f) { setTimeout(f, 16); };
      raf(function () { raf(function () { if (!closed) el.className = "on"; }); });
      timer = setTimeout(close, c.ms || 7000);
      return { close: close };
    }
    return { dayCard: dayCard, say: say, unsay: unsay, clock: clock, hint: hint, hints: hints, screen: screen, screenPaused: screenPaused, cut: cut, mountClock: mountClock, esc: e };
  })();
