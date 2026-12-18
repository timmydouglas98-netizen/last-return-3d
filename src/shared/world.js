  // ---------- the shared world: one town, one clock, one sky for the Strip, the video store and the bar ----------
  // Pell Lake is invented. It keeps the real time of day, but its own sunrise and sunset (a northern lake town, so
  // dark by half past four in December) and its own weather, worked out from the date so every room agrees without
  // asking anyone. The video store's front desk can switch the sky to your real local weather, or pin the time.
  // Settings live in fnv-prefs:  time: "clock" (default) | "dusk" | "night"
  //                              sky:  "town" (default) | "live" | a weather kind to pin it
  var WORLD = (function () {
    var TOWN = "Pell Lake";
    var KINDS = ["clear", "cloudy", "overcast", "fog", "drizzle", "rain", "storm", "snow"];
    var WORDS = { clear: "Clear", cloudy: "Cloudy", overcast: "Overcast", fog: "Fog", drizzle: "Drizzle", rain: "Rain", storm: "Storm", snow: "Snow" };
    function lj(k, def) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch (e) { return def; } }
    function lset(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
    function prefs() { var p = lj("fnv-prefs", {}); return p && typeof p === "object" ? p : {}; }
    function wxNow() { var w = lj("fnv-wx", null); return w && typeof w.t === "number" && typeof w.key === "string" ? w : null; }
    function placeKey(p) { return p && typeof p.lat === "number" && typeof p.lon === "number" && isFinite(p.lat) && isFinite(p.lon) ? p.lat.toFixed(2) + "," + p.lon.toFixed(2) : ""; }
    function codeKind(code) {
      if (code == null) return "clear";
      if (code >= 95) return "storm";
      if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snow";
      if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return "rain";
      if (code >= 51 && code <= 57) return "drizzle";
      if (code === 45 || code === 48) return "fog";
      if (code === 3) return "overcast";
      if (code === 2) return "cloudy";
      return "clear";
    }
    // a small, stable hash: the same date and hour block always give the same answer, in every room and on every TV
    function hash() {
      var h = 2166136261;
      for (var i = 0; i < arguments.length; i++) { h ^= arguments[i] & 0xffff; h = Math.imul(h, 16777619); h ^= arguments[i] >>> 16; h = Math.imul(h, 16777619); }
      h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15;
      return (h >>> 0) / 4294967296;
    }
    function dayOfYear(d) { return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 1)) / 864e5) + 1; }
    function dayKey(d) { return d.getFullYear() * 400 + d.getMonth() * 32 + d.getDate(); }

    function shiftedDayKey(d, cutoff) {
      d = d || new Date();
      return dayKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() - (d.getHours() < cutoff ? 1 : 0)));
    }

    // Pell Lake's sun, in minutes after local midnight. Roughly 45° north: 8½ hours of light at midwinter, 15½ at midsummer.
    function sun(d) {
      d = d || new Date();
      var p = prefs();
      if (p.sky === "live") {
        var w = wxNow();
        if (w && w.key === placeKey(p.wxPlace) && Date.now() - w.t < 24 * 3600 * 1000 && typeof w.rise === "number" && typeof w.set === "number") {
          return { rise: w.rise, set: w.set };
        }
      }
      var len = 12 + 3.6 * Math.cos(2 * Math.PI * (dayOfYear(d) - 172) / 365.25), noon = 12 * 60 + 20;
      return { rise: Math.round(noon - len * 30), set: Math.round(noon + len * 30) };
    }
    function modeAt(d) {
      var m = d.getHours() * 60 + d.getMinutes(), s = sun(d);
      if (m < s.rise - 35 || m >= s.set + 50) return "night";
      if (m < s.rise + 50) return "golden";
      if (m < s.set - 80) return "day";
      if (m < s.set - 10) return "golden";
      return "sunset";
    }
    // time of day: the real clock (default), or pinned to dusk or to night at the front desk
    function mode(d) {
      var t = prefs().time;
      if (t === "dusk") return "sunset";
      if (t === "night") return "night";
      return modeAt(d || new Date());
    }

    // The town's weather. Each day has a front; each four-hour block mostly follows it. Mist settles at night.
    var SEASON = [
      // clear cloudy overcast fog drizzle rain storm snow
      [8, 8, 24, 18, 6, 6, 0, 30],    // winter: Dec, Jan, Feb
      [16, 14, 20, 14, 14, 18, 2, 2], // spring
      [34, 16, 12, 16, 8, 8, 6, 0],   // summer
      [14, 12, 22, 24, 14, 12, 2, 0]  // autumn
    ];
    var seasons=['winter','spring','summer','autumn'];
    function season(d){
      var name=prefs().season;
      return seasons.indexOf(name)>=0?name:seasons[Math.floor((((d||new Date()).getMonth()+1)%12)/3)];
    }
    function pick(weights, r) {
      var total = 0, i;
      for (i = 0; i < weights.length; i++) total += weights[i];
      r *= total;
      for (i = 0; i < weights.length; i++) { r -= weights[i]; if (r < 0) return KINDS[i]; }
      return KINDS[0];
    }
    function townWeather(d) {
      d = d || new Date();
      var w=SEASON[seasons.indexOf(season(d))];
      var day = dayKey(d), block = Math.floor(d.getHours() / 4);
      var front = pick(w, hash(day, 7));
      var k = hash(day, block, 3) < 0.7 ? front : pick(w, hash(day, block, 11));
      var h = d.getHours();
      if ((h >= 21 || h < 9) && (k === "clear" || k === "cloudy" || k === "overcast") && hash(day, block, 19) < 0.35) k = "fog";
      return k;
    }
    // Reconstruct yesterday's surface from the same local calendar after a restart.
    function traces(d) {
      d = d || new Date();
      var prev = new Date(d.getTime() - 4 * 3600000), yesterday = new Date(d);
      yesterday.setDate(d.getDate() - 1);
      var pin = prefs().sky, auto = !pin || pin === 'town';
      return {wet:auto && /rain|storm|drizzle/.test(townWeather(prev)),
        snow:auto && townWeather(yesterday)==='snow' && season(d)!=='summer',
        week:Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/604800000)};
    }
    function weather(d) {
      var p = prefs(), s = p.sky || "town";
      if (KINDS.indexOf(s) !== -1) return s;
      if (s === "live") {
        var w = wxNow();
        if (w && w.key === placeKey(p.wxPlace) && Date.now() - w.t < 3 * 3600 * 1000) return codeKind(w.code);
      }
      return townWeather(d);
    }
    function look(d) { return typeof outLook === "function" ? outLook(mode(d), weather(d)) : { mode: mode(d), weather: weather(d) }; }

    // the clock in the corner, Pell Lake style: THU 17 DEC  ·  8:41 PM  ·  FOG
    var DAYS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"], MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
    function stamp(d) {
      d = d || new Date();
      var h = d.getHours(), m = d.getMinutes();
      return { day: DAYS[d.getDay()] + " " + d.getDate() + " " + MONTHS[d.getMonth()],
        time: ((h + 11) % 12 + 1) + ":" + (m < 10 ? "0" : "") + m + (h < 12 ? " AM" : " PM"),
        wx: WORDS[weather(d)].toUpperCase() };
    }

    // Small things that are slightly off. Rare, the same for everyone on a given night, and never more than one.
    // "phone": the payphone rings for a few minutes at 1:17–1:20am and 3:00–3:03am.  "tape": a tape in the return slot nobody rented.
    // "away": the clerk isn't at the counter for a quarter hour.  "song": the jukebox hums a song with no name.
    function oddKind(day) { return hash(day, 101) < 0.22 ? ["phone", "tape", "away", "song"][Math.floor(hash(day, 103) * 4)] : ""; }
    function odd(kind, d) {
      d = d || new Date();
      var day = shiftedDayKey(d, 6);
      var tonight = oddKind(day);
      if (kind !== tonight) return false;
      if (kind === "phone") {
        var h = d.getHours(), m = d.getMinutes();
        return (h === 3 && m < 4) || (h === 1 && m >= 17 && m < 21);
      }
      if (kind === "away") {
        var at = 20 * 60 + Math.floor(hash(day, 107) * 230);
        var nm = (d.getHours() < 6 ? d.getHours() + 24 : d.getHours()) * 60 + d.getMinutes();
        return nm >= at && nm < at + 15;
      }
      return d.getHours() >= 21 || d.getHours() < 5;
    }

    // live weather, when the front desk asks for it: top the forecast up here too (only once a place is known)
    var busy = false, lastFail = 0;
    function isoMins(iso) { var m = /T(\d\d):(\d\d)/.exec(iso || ""); return m ? +m[1] * 60 + +m[2] : null; }
    function refresh(done) {
      var p = prefs(), w = wxNow(), key = placeKey(p.wxPlace);
      if (p.sky !== "live" || busy || !key) return;
      if (lastFail && Date.now() - lastFail < 5 * 60 * 1000) return;
      if (w && w.key === key && Date.now() - w.t < 20 * 60 * 1000) return;
      busy = true;
      var x = new XMLHttpRequest(), url = "https://api.open-meteo.com/v1/forecast?latitude=" + p.wxPlace.lat + "&longitude=" + p.wxPlace.lon +
        "&current=weather_code,precipitation,cloud_cover,wind_speed_10m&daily=sunrise,sunset&forecast_days=1&timezone=auto";
      try {
        x.open("GET", url, true); x.timeout = 8000;
        x.onload = function () {
          busy = false;
          try {
            if (x.status !== 200) { lastFail = Date.now(); return; }
            var j = JSON.parse(x.responseText), c = j && j.current || {}, dy = j && j.daily || {};
            if (typeof c.weather_code !== "number" || !isFinite(c.weather_code)) { lastFail = Date.now(); return; }
            var before = weather();
            var prev = wxNow(), same = prev && prev.key === key;
            var rise = isoMins((dy.sunrise || [])[0]), set = isoMins((dy.sunset || [])[0]);
            var next = { t: Date.now(), code: c.weather_code, precip: c.precipitation, cloud: c.cloud_cover, wind: c.wind_speed_10m, key: key };
            if (rise != null) next.rise = rise; else if (same && prev.rise != null) next.rise = prev.rise;
            if (set != null) next.set = set; else if (same && prev.set != null) next.set = prev.set;
            lset("fnv-wx", next);
            lastFail = 0;
            if (done && weather() !== before) done();
          } catch (e) { lastFail = Date.now(); }
        };
        x.onerror = x.ontimeout = x.onabort = function () { busy = false; lastFail = Date.now(); };
        x.send();
      } catch (e) { busy = false; lastFail = Date.now(); }
    }
    // call fn whenever the light or the weather changes (checked every half minute)
    function watch(fn) {
      var last = mode() + "|" + weather();
      function check() { var now = mode() + "|" + weather(); if (now !== last) { last = now; fn(); } }
      var iv = setInterval(function () { if (document.hidden) return; check(); refresh(check); }, 30000);
      refresh(check);
      return function stop() { clearInterval(iv); };
    }
    // One sound setting for the whole strip (kept with the store's: fnv-prefs sound + quiet). Blue cycles it everywhere.
    function sound() { var p = prefs(); return p.sound === false ? "off" : p.quiet ? "quiet" : "on"; }
    function cycleSound() {
      var p = prefs(), next = { on: "quiet", quiet: "off", off: "on" }[sound()];
      p.sound = next !== "off"; p.quiet = next === "quiet"; lset("fnv-prefs", p);
      return next;
    }
    var SOUND_WORDS = { on: "Sound on", quiet: "Sound quiet", off: "Sound off" };

    // The night log: what you rented and sang tonight (a night runs 6pm to 6am), shown when you leave Pell Lake.
    function nightKey(d) { return shiftedDayKey(d, 6); }
    function log(kind, text) {
      try {
        var n = lj("lr-night", null), k = nightKey();
        if (!n || n.night !== k) { if (n && n.items && n.items.length) lset("lr-night-prev", n); n = { night: k, items: [] }; }
        var t = String(text || "").slice(0, 60), prev = n.items[n.items.length - 1];
        if (prev && prev.k === kind && prev.t === t) { prev.d = Date.now(); }
        else { n.items.push({ k: kind, t: t, d: Date.now() }); }
        n.items = n.items.slice(-12); lset("lr-night", n);
      } catch (e) {}
    }
    function recent(kind) {
      var prev=lastNight(),all=(prev&&prev.items||[]).concat(tonight());
      for(var i=all.length-1;i>=0;i--){
        var item=all[i];
        if(item&&item.k===kind&&typeof item.t==='string'&&Date.now()-item.d<7*86400000)return item.t;
      }
      return '';
    }
    function tonight() { var n = lj("lr-night", null); return n && n.night === nightKey() && n.items ? n.items : []; }
    // Last night, as the log kept it: tonight's entry until a new night is written, then the copy kept aside.
    function lastNight() {
      var n = lj("lr-night", null), k = nightKey();
      if (n && n.night !== k && n.items && n.items.length) return n;
      var p = lj("lr-night-prev", null);
      return p && p.night !== k && p.items && p.items.length ? p : null;
    }

    // ---------- the town's days ----------
    // A day in Pell Lake starts at 5am. The first time you arrive on a new day you get its card: the date, the sky,
    // one notice from the Pell Lake Courier, and a line about last time.
    function townDay(d) { return shiftedDayKey(d, 5); }
    function newDay() { return lj("lr-day", 0) !== townDay(); }
    function markDay() { lset("lr-day", townDay()); }
    var COURIER = {
      all: ["St. Brigid’s bake sale, Saturday from ten. The lemon squares go first.",
        "Library book return is jammed. No fines until Walter finds his screwdriver.",
        "Town council meets Thursday. On the agenda: the streetlight on Lake Road, again.",
        "Pell Lake Lanes: league night has moved to Wednesdays.",
        "Found: a set of keys on a red tag. Ask at the front desk of the Lakeview Motel.",
        "The library stays open late on Thursdays. The waiting list for the new thriller is nine deep.",
        "KPLK 1340 AM: Marv’s Late Show, eleven until whenever Marv goes home.",
        "The diner on Route 9 is open till two. Pie of the day: cherry.",
        "Mr. Hale would like everyone to know that Biscuit is friendly, just loud.",
        "Bingo at the Legion hall, Friday. Doors at half past six.",
        "For sale: rowboat, some leaks, very reasonable. See the board at the bait shop.",
        "The county will be repainting the lines on the Strip. Nobody knows when.",
        "Choir practice is cancelled this week. Choir practice is cancelled most weeks.",
        "Lost and found at the video store: one mitten, two umbrellas, a library card.",
        "The bus to the city runs Tuesdays and Fridays, weather permitting.",
        "Happy birthday to Rhonda at the bar on the Strip. She says she’s thirty-nine."],
      season: [
        ["Ice on the north landing. Stay off the lake until the Parks office says it’s safe.",
          "Ice fishing derby, first Saturday in February. Hut permits at the hardware store.",
          "The plough does Lake Road first, then the Strip. Park on the even side.",
          "Thank you to whoever shovelled the church steps."],
        ["The ice went out on Tuesday. Mrs. Okafor won the pool again.",
          "Mud season. The county asks you to keep off the gravel roads.",
          "Seedlings for sale outside the hardware store. Tomatoes going fast.",
          "The marina opens on the first warm weekend. Nobody agrees which one that is."],
        ["Regatta on the lake, Sunday. Bring your own boat, or someone else’s.",
          "Mosquitoes are bad on the east shore. The Courier suggests the west shore.",
          "Fireworks off the town dock at dark. Dark is late this time of year.",
          "The swimming raft has drifted again. It’s somewhere near the point."],
        ["Leaf pickup starts Monday. Bags at the kerb, not in the lake.",
          "The cider press at the Grange is running weekends.",
          "Hayride at Miller’s farm, Saturday. Bring a blanket.",
          "The geese left early this year. The old-timers say that means snow."]],
      // faint, and only now and then: one thread of the town's strangeness at a time
      phone: "The payphone on the Strip was disconnected in March. Please stop calling it.",
      tape: "The video store asks whoever is leaving unlabelled tapes in the return slot to please stop.",
      song: "The bar’s jukebox is booked for a service. It has been playing a song nobody can name.",
      rare: ["Reminder: the ferry is not running. It has not run since 1988.",
        "Lost: a man’s wristwatch, stopped at three o’clock. Reward.",
        "The Courier regrets last week’s crossword. 14 down had no answer."]
    };
    function district(d) {
      d = d || new Date();
      var n = Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()-(d.getHours()<5?1:0))/86400000;
      var phase = ((n-20804)%28+28)%28;
      var reports = {
        0:"Lake Road lights out again. Council has pencilled in a visit for tomorrow.",
        1:"Leave the two spaces by the video shop clear. The line crew is due at noon.",
        2:"Lake Road has a new lamp. Anyone missing a ladder should call the depot.",
        3:"The lamp works. The last traffic cone is still waiting for a lift home.",
        12:"Missing grey cat, Pepper. Last seen following the bread van down Lake Road.",
        13:"Pepper has taken the afternoon shift at Friday Night Video. Please let her sleep.",
        14:"Pepper is home. Her owner sends thanks and a tin of biscuits to the video shop."
      };
      return {phase:phase,notice:reports[phase]||"",cones:phase===1?2:phase===2||phase===3?1:0,
        lamp:phase!==0&&phase!==1,cat:phase===13,tin:phase===14};
    }
    function notice(d) {
      var news=district(d).notice;if(news)return news;
      d = d || new Date();
      var day = townDay(d), r = hash(day, 211);
      var kind = oddKind(day);
      if (kind && COURIER[kind] && hash(day, 223) < 0.5) return COURIER[kind];
      if (!kind && r < 0.04) return COURIER.rare[Math.floor(hash(day, 227) * COURIER.rare.length)];
      var pool = r < 0.45 ? COURIER.season[seasons.indexOf(season(d))] : COURIER.all;
      return pool[Math.floor(hash(day, 229) * pool.length)];
    }
    // tomorrow's front, the way the town's sky will mostly go (only meaningful for the town's own weather)
    function forecast(d) {
      d = d || new Date();
      var t = new Date(d.getFullYear(), d.getMonth(), d.getDate() + (d.getHours() < 5 ? 0 : 1), 12);
      var w=SEASON[seasons.indexOf(season(t))];
      return pick(w, hash(dayKey(t), 7));
    }
    // Mr. Hale walks Biscuit along the Strip at the same times every evening, whatever the weather short of a storm.
    // Returns how far into a walk we are (0..1), or -1.
    var WALKS = [17 * 60 + 5, 19 * 60 + 42, 22 * 60 + 18], WALK_S = 46;
    function walker(d) {
      d = d || new Date();
      if (weather(d) === "storm") return -1;
      var s = (d.getHours() * 60 + d.getMinutes()) * 60 + d.getSeconds() + d.getMilliseconds() / 1000;
      for (var i = 0; i < WALKS.length; i++) { var f = (s - WALKS[i] * 60) / WALK_S; if (f >= 0 && f < 1) return f; }
      return -1;
    }
    return { recent:recent, traces:traces, season:season, district:district, log: log, tonight: tonight, lastNight: lastNight, newDay: newDay, markDay: markDay, notice: notice, forecast: forecast, walker: walker, sound: sound, cycleSound: cycleSound, soundWords: SOUND_WORDS, town: TOWN, kinds: KINDS, words: WORDS, mode: mode, modeAt: modeAt, sun: sun, weather: weather, townWeather: townWeather,
      look: look, stamp: stamp, odd: odd, refresh: refresh, watch: watch, codeKind: codeKind };
  })();
