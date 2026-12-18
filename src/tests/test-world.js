// Pell Lake's world: its sun, its weather, the rare odd moments, the shared sound setting and the night log.
const fs = require("fs"), vm = require("vm"), assert = require("assert");
const src = fs.readFileSync(__dirname + "/../shared/world.js", "utf8");

function world(prefs, now) {
  const store = { "fnv-prefs": JSON.stringify(prefs || {}) };
  const RealDate = Date;
  class FakeDate extends RealDate {
    constructor(...a) { if (a.length) super(...a); else super(now.getTime()); }
    static now() { return now.getTime(); }
  }
  const env = {
    Date: FakeDate, Math, JSON, setInterval() {}, XMLHttpRequest: function () {},
    localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } },
    outLook: (m, w) => ({ mode: m, wx: w })
  };
  vm.runInNewContext(src + "\nthis.WORLD = WORLD;", env);
  env.WORLD.store = store;
  return env.WORLD;
}
let passed = 0;
function ok(cond, msg) { assert(cond, msg); passed++; }

// the sun: dark early in December, late in June
const dec = world({}, new Date(2026, 11, 17, 12)), jun = world({}, new Date(2026, 5, 21, 12));
const sd = dec.sun(new Date(2026, 11, 17)), sj = jun.sun(new Date(2026, 5, 21));
ok(sd.set < 17 * 60 && sd.rise > 7 * 60, "December: sunrise after 7, sunset before 5");
ok(sj.set > 20 * 60 && sj.rise < 6 * 60, "June: long days");
ok(dec.modeAt(new Date(2026, 11, 17, 20, 30)) === "night", "8:30pm in December is night");
ok(dec.modeAt(new Date(2026, 11, 17, 12, 0)) === "day", "noon is day");
ok(jun.modeAt(new Date(2026, 5, 21, 20, 30)) !== "night", "8:30pm in June is still light");

// time can be pinned at the front desk
ok(world({ time: "night" }, new Date(2026, 11, 17, 12)).mode() === "night", "pinned night");
ok(world({ time: "dusk" }, new Date(2026, 11, 17, 2)).mode() === "sunset", "pinned dusk");

// the town's weather: the same answer every time for a given hour, a real mix across a winter, and snow in winter
const kinds = {};
for (let d = 1; d <= 90; d++) for (let h = 0; h < 24; h += 4) {
  const at = new Date(2026, 11, d, h, 10), w = world({}, at);
  const a = w.weather(), b = w.weather();
  ok(a === b, "stable within the hour");
  ok(w.kinds.indexOf(a) !== -1, "a known kind: " + a);
  kinds[a] = (kinds[a] || 0) + 1;
}
ok(Object.keys(kinds).length >= 5, "winter has at least five kinds of weather: " + JSON.stringify(kinds));
ok((kinds.snow || 0) > 40, "it snows in winter");
ok(world({ sky: "rain" }, new Date(2026, 6, 1, 12)).weather() === "rain", "a pinned sky wins");
ok(world({ sky: "live" }, new Date(2026, 6, 1, 12)).weather() === world({}, new Date(2026, 6, 1, 12)).weather(), "live with no forecast falls back to the town");

// odd moments: rare, one kind a night, and the payphone only rings around 3am
let oddNights = 0;
for (let d = 0; d < 365; d++) {
  const base = new Date(2026, 0, 1 + d, 22, 0);
  const w = world({}, base);
  const any = ["tape", "song"].some((k) => w.odd(k, base)) || w.odd("phone", new Date(base.getTime() + 5 * 3600e3)) ||
    [0, 1, 2, 3].some((h) => [0, 15, 30, 45].some((m) => w.odd("away", new Date(2026, 0, 1 + d, 20 + h, m))));
  if (any) oddNights++;
  ok(!w.odd("phone", new Date(2026, 0, 1 + d, 22, 0)), "no ringing at 10pm");
}
ok(oddNights > 20 && oddNights < 120, "odd nights are rare but real: " + oddNights + "/365");

// one sound setting, cycled by Blue anywhere: on, quiet, off, on
const s = world({ sound: true }, new Date());
ok(s.sound() === "on", "starts on");
ok(s.cycleSound() === "quiet" && s.sound() === "quiet", "then quiet");
ok(s.cycleSound() === "off" && s.sound() === "off", "then off");
ok(s.cycleSound() === "on", "then on again");
ok(JSON.parse(s.store["fnv-prefs"]).sound === true, "kept with the store's prefs");

// the night log keeps tonight only (a night runs from 6pm to 6am)
const n1 = world({}, new Date(2026, 11, 17, 23, 0));
n1.log("rent", "Fargo"); n1.log("sang", "Tim: Khe Sanh");
ok(n1.tonight().length === 2, "two things tonight");
const n2 = world({}, new Date(2026, 11, 18, 2, 0)); n2.store["lr-night"] = n1.store["lr-night"];
ok(n2.tonight().length === 2, "still tonight at 2am");
const n3 = world({}, new Date(2026, 11, 18, 19, 0)); n3.store["lr-night"] = n1.store["lr-night"];
ok(n3.tonight().length === 0, "a new night the next evening");

// the clock in the corner
const st = world({}, new Date(2026, 11, 17, 20, 5)).stamp(new Date(2026, 11, 17, 20, 5));
ok(st.day === "THU 17 DEC" && st.time === "8:05 PM", "stamp: " + st.day + " " + st.time);

// odd("phone") rings in both late-night windows (1:17-1:20am and 3:00-3:03am) on a phone-odd night
let phoneDay = null, quietDay = null;
for (let d = 0; d < 365; d++) {
  const probe3 = new Date(2026, 0, 2 + d, 3, 0);
  const w = world({}, probe3);
  if (w.odd("phone", probe3)) {
    if (phoneDay === null) phoneDay = d;
  } else if (quietDay === null) {
    quietDay = d;
  }
  if (phoneDay !== null && quietDay !== null) break;
}
ok(phoneDay !== null, "found a phone-odd night within the year");
ok(quietDay !== null, "found a non-phone night within the year");
{
  const w = world({}, new Date(2026, 0, 2 + phoneDay, 1, 18));
  ok(!w.odd("phone", new Date(2026, 0, 2 + phoneDay, 1, 16)), "1:16am before first payphone window");
  ok(w.odd("phone", new Date(2026, 0, 2 + phoneDay, 1, 17)), "1:17am starts first payphone window");
  ok(w.odd("phone", new Date(2026, 0, 2 + phoneDay, 1, 20)), "1:20am still in first payphone window");
  ok(!w.odd("phone", new Date(2026, 0, 2 + phoneDay, 1, 21)), "1:21am after first payphone window");
  ok(!w.odd("phone", new Date(2026, 0, 2 + phoneDay, 2, 59)), "2:59am before second payphone window");
  ok(w.odd("phone", new Date(2026, 0, 2 + phoneDay, 3, 0)), "3:00am starts second payphone window");
  ok(w.odd("phone", new Date(2026, 0, 2 + phoneDay, 3, 3)), "3:03am still in second payphone window");
  ok(!w.odd("phone", new Date(2026, 0, 2 + phoneDay, 3, 4)), "3:04am after second payphone window");
  const wq = world({}, new Date(2026, 0, 2 + quietDay, 1, 18));
  ok(!wq.odd("phone", new Date(2026, 0, 2 + quietDay, 1, 18)), "non-phone night silent at 1:18am");
  ok(!wq.odd("phone", new Date(2026, 0, 2 + quietDay, 3, 1)), "non-phone night silent at 3:01am");
}

// night log accepts diary entries (phone, note) alongside rent and sang
const n5 = world({}, new Date(2026, 11, 18, 1, 18));
n5.log("phone", "Answered the payphone at 1:18 am");
n5.log("note", "Found an unlabelled tape in the slot");
ok(n5.tonight().length === 2 && n5.tonight()[0].k === "phone" && n5.tonight()[1].k === "note", "diary kinds stored cleanly");

// odd("away") midnight wraparound: a 15-minute window starting 23:46..23:49 stays active past 00:00
let wrapDay = null;
for (let d = 0; d < 10000; d++) {
  const late = new Date(2026, 0, 1 + d, 23, 55);
  const w = world({}, late);
  if (w.odd("away", late) && w.odd("away", new Date(2026, 0, 2 + d, 0, 2))) {
    wrapDay = d;
    ok(!w.odd("away", new Date(2026, 0, 2 + d, 0, 15)), "away window ends within 15m after midnight");
    break;
  }
}
ok(wrapDay !== null, "found an odd('away') night crossing midnight from 23:55 to 00:02");

// night log deduplicates consecutive identical entries while keeping non-consecutive repeats
const n4 = world({}, new Date(2026, 11, 17, 23, 0));
n4.log("rent", "Fargo");
n4.log("rent", "Fargo");
ok(n4.tonight().length === 1, "consecutive duplicate log entry is deduplicated");
n4.log("sang", "Tim: Khe Sanh");
n4.log("rent", "Fargo");
ok(n4.tonight().length === 3, "non-consecutive repeat is kept");

// refresh preserves sunrise/sunset, parses daily sunrise/sunset, and backs off for 5m after failures
(function testRefreshAndWatch() {
  let nowMs = new Date(2026, 11, 17, 21, 0).getTime();
  const store = {
    "fnv-prefs": JSON.stringify({ sky: "live", wxPlace: { lat: 45.0, lon: -88.0 } }),
    "fnv-wx": JSON.stringify({ t: nowMs - 25 * 60 * 1000, code: 0, key: "45.00,-88.00", rise: 455, set: 985 })
  };
  const RealDate = Date;
  class StepDate extends RealDate {
    constructor(...a) { if (a.length) super(...a); else super(nowMs); }
    static now() { return nowMs; }
  }
  const calls = [];
  let mode = "fail";
  let intervalFn = null;
  function FakeXHR() {}
  FakeXHR.prototype.open = function (m, url) { this.url = url; };
  FakeXHR.prototype.send = function () {
    calls.push(this.url);
    if (mode === "fail") { this.onerror && this.onerror(); return; }
    this.status = 200;
    if (mode === "no-daily") {
      this.responseText = JSON.stringify({ current: { weather_code: 63, precipitation: 2, cloud_cover: 90, wind_speed_10m: 12 } });
    } else {
      this.responseText = JSON.stringify({
        current: { weather_code: 73, precipitation: 1, cloud_cover: 100, wind_speed_10m: 8 },
        daily: { sunrise: ["2026-12-17T07:32"], sunset: ["2026-12-17T16:22"] }
      });
    }
    this.onload && this.onload();
  };
  const env = {
    document:{hidden:false}, Date: StepDate, Math, JSON, setInterval: (f) => { intervalFn = f; }, XMLHttpRequest: FakeXHR,
    localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } },
    outLook: (m, w) => ({ mode: m, wx: w })
  };
  vm.runInNewContext(src + "\nthis.WORLD = WORLD;", env);
  const W = env.WORLD;

  // failure triggers 5-minute backoff
  let notified = 0;
  W.watch(() => { notified++; });
  ok(calls.length === 1 && calls[0].indexOf("daily=sunrise,sunset") !== -1, "refresh requests daily sunrise/sunset");
  nowMs += 2 * 60 * 1000;
  intervalFn();
  ok(calls.length === 1, "backoff prevents hammering Open-Meteo within 5 minutes");

  // after 5m backoff, response without daily preserves existing rise/set
  env.document.hidden=true;
  nowMs += 5 * 60 * 1000;intervalFn();
  ok(calls.length===1,"no refresh when hidden");
  env.document.hidden=false;
  mode = "no-daily";
  nowMs += 4 * 60 * 1000;
  intervalFn();
  ok(calls.length === 2, "watch retries refresh after 5m backoff");
  let saved = JSON.parse(store["fnv-wx"]);
  ok(saved.rise === 455 && saved.set === 985, "existing rise/set preserved when response omits daily");
  ok(W.weather() === "rain" && notified === 1, "watch notifies once on weather change");

  // after 20m TTL, watch refreshes again and stores new sunrise/sunset
  mode = "with-daily";
  nowMs += 21 * 60 * 1000;
  intervalFn();
  ok(calls.length === 3, "watch periodically refreshes live weather after 20m TTL");
  saved = JSON.parse(store["fnv-wx"]);
  ok(saved.rise === 7 * 60 + 32 && saved.set === 16 * 60 + 22, "daily sunrise/sunset parsed and stored");
  ok(W.weather() === "snow" && notified === 2, "watch notifies on second weather change");
})();

// ---- the town's days: the Courier, tomorrow's front, Mr. Hale's walks, the day card and last night ----
(function () {
  const seen = {}, at = (y, m, d, h, mi, s) => new Date(y, m, d, h, mi || 0, s || 0);
  for (let i = 0; i < 365; i++) {
    const d = at(2026, 0, 1 + i, 20), W = world({}, d), n = W.notice(d);
    ok(typeof n === "string" && n.length > 10 && n.length < 120, "a notice every day, short enough for the card");
    ok(W.notice(d) === world({}, d).notice(at(2026, 0, 1 + i, 21)), "the same notice all evening, on every TV");
    seen[n] = 1;
  }
  ok(Object.keys(seen).length >= 25, "plenty of different notices across a year");
  const morn = world({}, at(2026, 11, 17, 4)), eve = world({}, at(2026, 11, 17, 22));
  ok(morn.notice(at(2026, 11, 17, 4)) === world({}, at(2026, 11, 16, 22)).notice(at(2026, 11, 16, 22)), "before 5am it is still yesterday's paper");
  ok(eve.kinds.indexOf(eve.forecast(at(2026, 11, 17, 22))) !== -1, "tomorrow's front is a weather kind");
  ok(eve.forecast(at(2026, 11, 17, 22)) === eve.forecast(at(2026, 11, 18, 2)), "after midnight, tomorrow is still the same tomorrow");

  const W = world({ sky: "snow" }, at(2026, 11, 17, 19, 42, 23));
  ok(W.walker(at(2026, 11, 17, 19, 41, 59)) === -1, "no walk before 7:42");
  const mid = W.walker(at(2026, 11, 17, 19, 42, 23));
  ok(mid > 0.45 && mid < 0.55, "halfway along the Strip 23 seconds in");
  ok(W.walker(at(2026, 11, 17, 19, 42, 46)) === -1, "past the payphone and gone after 46 seconds");
  ok(W.walker(at(2026, 11, 17, 22, 18, 10)) >= 0 && W.walker(at(2026, 11, 17, 17, 5, 10)) >= 0, "three walks an evening");
  ok(world({ sky: "storm" }, at(2026, 11, 17, 19, 42, 10)).walker(at(2026, 11, 17, 19, 42, 10)) === -1, "not in a storm");

  const D = world({}, at(2026, 11, 17, 20));
  ok(D.newDay() === true, "the first arrival of the day gets a card");
  D.markDay();
  ok(D.newDay() === false, "only once");
  ok(D.lastNight() === null, "no last night on a fresh TV");
  D.log("rent", "Fargo");
  ok(D.lastNight() === null, "tonight is not last night");
  const store = D.store, Next = world({}, at(2026, 11, 18, 20));
  Object.assign(Next.store, store);
  ok(Next.newDay() === true, "a new day the next evening");
  ok(Next.lastNight() && Next.lastNight().items[0].t === "Fargo", "last night's rentals are remembered");
  Next.log("sang", "Tim: Dancing Queen");
  ok(Next.lastNight() && Next.lastNight().items[0].t === "Fargo", "and kept aside once tonight starts its own log");
  ok(Next.tonight().length === 1 && Next.tonight()[0].k === "sang", "tonight's log starts fresh");
})();

console.log("World tests: " + passed + " passed, 0 failed.");
{
 const W=world({},new Date(2026,0,1,11)), phases=new Set()
 for(let i=0;i<56;i++){
  const day=new Date(2026,0,1+i,21),late=new Date(2026,0,2+i,4),event=W.district(day)
  phases.add(event.phase)
  assert.equal(event.phase,W.district(late).phase)
  if(event.notice)assert.equal(event.notice,W.notice(day))
  if(event.cat)assert(W.notice(day).includes("Pepper"))
 }
 assert.equal(phases.size,28)
}
for(let [i,season] of ['winter','spring','summer','autumn'].entries()){
 const date=new Date(2026,i*3,14,18)
 assert.equal(world({},date).season(),season)
 const pinned=world({season:season,sky:'rain'},new Date(2026,4,1))
 assert.equal(pinned.season(),season)
 assert.equal(pinned.weather(),'rain')
}
