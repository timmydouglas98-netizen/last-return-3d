  // =====================================================================
  // ---------- outside: the weather settings and the shared world ----------
  // The street itself is the 3D Strip now (street/street.html). What's left here is the front desk's
  // weather plumbing: your real local weather when you ask for it, and the seasonal decorations.
  // =====================================================================
  /* @@SHARED_ART_KIT@@ */


  // ---- real local weather via WORLD.refresh() (single source of truth for fnv-wx & WORLD.words) ----
  var WX_MODES = ["town", "live", "clear", "fog", "drizzle", "rain", "snow", "storm"];
  function wxWord(k) { return ((typeof WORLD === "object" && WORLD.words && WORLD.words[k]) || k || "clear").toLowerCase(); }
  function wxStored() { return store("fnv-wx", null, function (w) { return numIn(w.t, 0, 1e13) && typeof w.key === "string" ? w : null; }); }
  function clearWxCache() { try { localStorage.removeItem("fnv-wx"); } catch (e) {} }
  function placeKey(p) { return p ? p.lat.toFixed(2) + "," + p.lon.toFixed(2) : ""; }
  function wxKind() { return WORLD.weather(); }
  function deviceZone() { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) { return ""; } }
  function geocode(name) {
    var tz = deviceZone();
    return getJSON("https://geocoding-api.open-meteo.com/v1/search?count=10&language=en&format=json&name=" + encodeURIComponent(name), 8000).then(function (j) {
      var rs = j.results || [], pick = rs.filter(function (r) { return r.timezone === tz; })[0] || rs[0];
      return pick ? { name: pick.name, admin: pick.admin1 || pick.country || "", lat: pick.latitude, lon: pick.longitude } : null;
    });
  }
  function ensurePlace() {
    if (prefs.wxPlace) return Promise.resolve(prefs.wxPlace);
    var city = (deviceZone().split("/").pop() || "").replace(/_/g, " ");
    if (!city || /^UTC|GMT/.test(city)) return Promise.resolve(null);
    return geocode(city).then(function (p) { if (p) { p.auto = true; prefs.wxPlace = p; save("fnv-prefs", prefs); } return p; });
  }
  function refreshWeather(force) {
    // only when the front desk asks for your real weather; Pell Lake keeps its own sun and sky otherwise
    if (prefs.sky !== "live") return;
    if (force) clearWxCache();
    ensurePlace().then(function (p) {
      if (!p) return;
      var onDone = function () {
        if (typeof syncWorldVisuals === "function") syncWorldVisuals();
        if (modal && modal.view === "outside") outsidePanel(modal.idx);
      };
      if (typeof WORLD === "object" && WORLD.refresh) WORLD.refresh(onDone);
      if (force) {
        setTimeout(function () {
          if (modal && modal.view === "outside" && wxStored()) outsidePanel(modal.idx);
        }, 2500);
      }
    }, function () {});
  }
  function decoKind() {
    var s = activeSeason();
    if (!s) return "off";
    if (s === SEASONS[9]) return "halloween";
    if (s === SEASONS[11]) return "holiday";
    if (s === SEASONS[0]) return "winter";
    if (s === SEASONS[6]) return "summer";
    if (s === SEASONS[1]) return "date";
    return "off";
  }

  // a soft sound routed through the ambience bus, optionally panned
  function ptone(freq, start, dur, vol, pan, dest, glide) {
    var o = ac.createOscillator(), g = ac.createGain(), t0 = ac.currentTime + start;
    o.type = "sine"; o.frequency.setValueAtTime(freq, t0);
    if (glide) o.frequency.linearRampToValueAtTime(freq * glide, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(vol, t0 + Math.min(0.04, dur / 3)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    var node = g;
    if (ac.createStereoPanner) { var p = ac.createStereoPanner(); p.pan.value = pan || 0; g.connect(p); node = p; }
    o.connect(g); node.connect(dest); o.start(t0); o.stop(t0 + dur + 0.05);
  }

