#!/usr/bin/env node
/* Offline stand-in for the jinsb JS bridge. Not an iPhone. */
const fs = require("fs");
const vm = require("vm");

const script = fs.readFileSync(process.argv[2] || "tweaks/ScreenCat/tweak.js", "utf8");
const prefs = {
  enabled: false,
  resumeAfterInject: false,
  panic: false,
  speed: 2,
  size: 64,
  cat: "orange",
  volumeLick: true,
  accessory: "none",
  islandReact: true,
  chaseFinger: true,
  nightSleep: true,
  batteryReact: true,
  particles: true,
};
const logs = [];
const hooks = [];
let prefsFn = null;
let switchFn = null;
const timers = [];

function proxy(name) {
  const target = { __name: name, _hidden: false, _frame: [0, 0, 0, 0] };
  return new Proxy(target, {
    get(t, k) {
      if (k === "__h") return name;
      if (k === "call") return (sel, ...a) => send(t, sel, a);
      return (...a) => send(t, String(k), a);
    },
  });
}
function send(t, sel, a) {
  const s = String(sel).replace(/_/g, ":");
  if (s.startsWith("setHidden")) t._hidden = !!a[0];
  if (s.startsWith("setFrame") || s.startsWith("initWithFrame")) t._frame = a[0];
  if (s === "hidden") return t._hidden;
  if (s === "frame") return t._frame;
  if (s === "name") return t._name;
  if (s === "state") return t._state || 0;
  if (s.startsWith("locationInView")) return [100, 200];
  if (s === "date") return proxy("NSDate");
  if (s === "currentCalendar") return proxy("NSCalendar");
  if (s.startsWith("component")) return 14;
  if (s === "currentDevice") return proxy("UIDevice");
  if (s === "batteryLevel") return 0.8;
  if (s === "batteryState") return 1;
  if (s === "sharedApplication") return proxy("UIApplication");
  if (s === "windowSceneManager") return proxy("mgr");
  if (s === "embeddedDisplayWindowScene") return proxy("scene");
  if (s === "clearColor") return proxy("color");
  if (s.startsWith("dataWithBase64")) return proxy("NSData");
  if (s.startsWith("imageWithData")) return proxy("UIImage");
  if (s === "alloc") return proxy(t.__name || "obj");
  return proxy("ret");
}

const context = {
  console,
  Date,
  Math,
  Number,
  String,
  JSON,
  device: { model: "iPhone18,4", system: "27.0.1", width: 420, height: 912, scale: 3, duo: false },
  log: (...a) => logs.push(a.join(" ")),
  pref: (k) => prefs[k],
  onPrefs: (fn) => { prefsFn = fn; },
  onSwitch: (fn) => { switchFn = fn; },
  after: () => {},
  every: (sec, fn) => { timers.push(fn); return () => {}; },
  whenGone: () => {},
  views: () => [],
  hook: (c, sel, fn) => { hooks.push({ c, sel, fn }); return true; },
  cls: (name) => proxy(name),
};
vm.createContext(context);
vm.runInContext(script, context);

const results = [];
function check(cond, msg) {
  results.push({ ok: !!cond, msg });
  console.log((cond ? "PASS" : "FAIL") + " " + msg);
}

check(logs.some((l) => l.includes("ScreenCat")), "script starts and logs");
check(hooks.length === 1, "one gesture hook registered");
check(prefs.enabled === false, "starts with enable off");
check(script.includes("fullStopNow"), "full stop implemented");
check(script.includes("restoreVolume"), "volume restore implemented");
check(!script.includes("screencat-triple"), "triple-tap hide removed");

prefs.enabled = true;
if (prefsFn) prefsFn();
check(true, "onPrefs after enable does not throw");

prefs.panic = true;
if (prefsFn) prefsFn();
check(logs.some((l) => l.toLowerCase().includes("panic") || l.includes("full stop")), "panic/full stop logs");

if (switchFn) switchFn(false);
check(true, "onSwitch off does not throw");

const failed = results.filter((r) => !r.ok);
console.log(results.length - failed.length + " passed, " + failed.length + " failed");
process.exit(failed.length ? 1 : 0);
