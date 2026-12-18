  // ---------- the line between phones and the TV ----------
  // Slips travel through ntfy.sh, a free public relay that needs no account. Everything is scrambled first
  // (NaCl secretbox) with a key that only lives in the QR code, so the relay only ever carries gibberish.
  var RELAY_DEFAULT = "https://ntfy.sh";
  function relayBase() {
    try {
      var u = String(localStorage.getItem("snk-relay") || "").trim().replace(/\/+$/, "");
      return /^https:\/\/[^\/\s]+(?:\/.*)?$/i.test(u) ? u : RELAY_DEFAULT;
    } catch (e) { return RELAY_DEFAULT; }
  }
  function b64(u8) { var s = ""; for (var i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function unb64(str) {
    str = String(str).replace(/-/g, "+").replace(/_/g, "/"); while (str.length % 4) str += "=";
    var s = atob(str), u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u;
  }
  function cleanSurrogates(str) {
    var s = String(str == null ? "" : str), out = "";
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      if (c >= 0xD800 && c <= 0xDBFF) {
        var n = i + 1 < s.length ? s.charCodeAt(i + 1) : 0;
        if (n >= 0xDC00 && n <= 0xDFFF) { out += s.charAt(i) + s.charAt(i + 1); i++; }
      } else if (c < 0xDC00 || c > 0xDFFF) {
        out += s.charAt(i);
      }
    }
    return out;
  }
  function toBytes(str) {
    var clean = cleanSurrogates(str);
    if (typeof TextEncoder !== "undefined") {
      try { return new TextEncoder().encode(clean); } catch (e) {}
    }
    var s = unescape(encodeURIComponent(clean)), u = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
    return u;
  }
  function fromBytes(u) {
    if (typeof TextDecoder !== "undefined") {
      try { return new TextDecoder("utf-8").decode(u); } catch (e) {}
    }
    var s = ""; for (var i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return decodeURIComponent(escape(s));
  }
  function seal(obj, key) {
    var nonce = nacl.randomBytes(24), box = nacl.secretbox(toBytes(JSON.stringify(obj)), nonce, key), out = new Uint8Array(24 + box.length);
    out.set(nonce); out.set(box, 24); return b64(out);
  }
  function unseal(str, key) {
    try { var u = unb64(str); if (u.length < 41) return null; var m = nacl.secretbox.open(u.subarray(24), u.subarray(0, 24), key); return m ? JSON.parse(fromBytes(m)) : null; } catch (e) { return null; }
  }
  function randomId(n) {
    var a = "abcdefghijklmnopqrstuvwxyz0123456789", s = "";
    while (s.length < n) { var u = nacl.randomBytes(n * 2); for (var i = 0; i < u.length && s.length < n; i++) if (u[i] < 252) s += a[u[i] % 36]; }
    return s;
  }
  function relaySend(topic, obj, key) {
    return Promise.resolve().then(function () {
      obj.ts = Date.now();
      return fetch(relayBase() + "/" + topic, { method: "POST", body: seal(obj, key) });
    }).then(function (r) { if (!r.ok) { var e = new Error("relay " + r.status); e.status = r.status; throw e; } });
  }
  // keeps one listening connection open, and reopens it (catching up on anything missed) when it drops
  function relayListen(topic, key, onMsg, onState) {
    var es = null, seen = Object.create(null), seenOrder = [], nowSec = Math.floor(Date.now() / 1000), last = Math.max(0, nowSec - 15), dead = false, retry = null, delay = 5000;
    var stateKey = "snk-relay-" + topic;
    function markSeen(k) {
      if (!k || seen[k]) return;
      seen[k] = 1;
      seenOrder.push(k);
      while (seenOrder.length > 500) { delete seen[seenOrder.shift()]; }
    }
    function loadState() {
      try {
        var raw = sessionStorage.getItem(stateKey);
        if (!raw) return;
        var st = JSON.parse(raw);
        if (st && typeof st.last === "number" && st.last > nowSec - 600 && st.last <= nowSec + 60) {
          last = Math.floor(st.last);
        }
        if (st && Array.isArray(st.seen)) {
          for (var i = 0; i < st.seen.length; i++) {
            if (typeof st.seen[i] === "string") markSeen(st.seen[i]);
          }
        }
      } catch (e) {}
    }
    function saveState() {
      try {
        sessionStorage.setItem(stateKey, JSON.stringify({ last: last, seen: seenOrder.slice(-500) }));
      } catch (e) {}
    }
    loadState();
    function open() {
      if (dead) return;
      try { es = new EventSource(relayBase() + "/" + topic + "/sse?since=" + last); } catch (e) { onState(false); retry = setTimeout(open, delay); delay = Math.min(40000, delay * 2); return; }
      es.onopen = function () { if (dead) return; delay = 5000; onState(true); };
      es.onmessage = function (e) {
        if (dead) return;
        var d; try { d = JSON.parse(e.data); } catch (x) { return; }
        if (!d || d.event !== "message" || !d.message) return;
        var nk = "n:" + String(d.message).slice(0, 32);
        if ((d.id && seen[d.id]) || seen[nk]) return;
        var m = unseal(d.message, key);
        if (!m || typeof m !== "object") return;
        if (d.id) markSeen(d.id);
        markSeen(nk);
        if (d.time && d.time > last) last = d.time;
        saveState();
        // old slips left on the relay are ignored (10m past + 1m clock-ahead skew)
        var age = Date.now() - m.ts;
        if (typeof m.ts === "number" && age < 600000 && age > -60000) onMsg(m);
      };
      es.onerror = function () {
        if (dead) return;
        onState(false); try { es.close(); } catch (x) {} clearTimeout(retry);
        var wait = Math.round(delay * (0.8 + Math.random() * 0.4));
        delay = Math.min(40000, delay * 2);
        retry = setTimeout(open, wait);
      };
    }
    function reconnect() {
      if (dead) return;
      clearTimeout(retry);
      delay = 5000;
      if (es) { try { es.close(); } catch (e) {} es = null; }
      open();
    }
    open();
    return {
      close: function () { dead = true; clearTimeout(retry); if (es) try { es.close(); } catch (e) {} },
      reconnect: reconnect
    };
  }
