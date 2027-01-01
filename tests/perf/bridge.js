"use strict";

/**
 * Strict mock of the jinsb SpringBoard JS bridge (jinsb 2.3.2).
 * Selector names follow Script.m. A method that the real class does not have
 * throws the same "no method" error the device logged for ScreenCat 1.1.1.
 * This is not SpringBoard and not an iPhone.
 */

// RLLocalClasses.h: these cls() names are local objects of the jinsb app.
const LOCAL_CLASSES = new Set(["NSData", "NSDate", "NSCalendar"]);

// Methods ScreenCat may send. Anything else throws "no method".
const METHODS = {
  "NSData+": ["alloc", "new"],
  "NSData-": ["initWithBase64EncodedString:options:", "length"],
  "NSDate+": ["date"],
  "NSCalendar+": ["currentCalendar"],
  "NSCalendar-": ["component:fromDate:"],
  "UIImage+": ["imageWithData:"],
  "UIImage-": [],
  "UIColor+": ["clearColor"],
  "UIDevice+": ["currentDevice"],
  "UIDevice-": ["setBatteryMonitoringEnabled:", "batteryLevel", "batteryState"],
  "UIApplication+": ["sharedApplication"],
  "UIApplication-": ["windowSceneManager"],
  "SpringBoard+": ["sharedApplication"],
  "SpringBoard-": ["volumeControl", "windowSceneManager"],
  "mgr-": ["embeddedDisplayWindowScene"],
  "UIWindow+": ["alloc"],
  "SBFTouchPassThroughWindow+": ["alloc"],
  "UIView+": ["alloc"],
  "UIImageView+": ["alloc"],
  "UITapGestureRecognizer+": ["alloc"],
  "UILongPressGestureRecognizer+": ["alloc"],
  "UIPanGestureRecognizer+": ["alloc"],
  "SBCaptureHardwareButton+": ["alloc"],
  "SBCaptureHardwareButton-": ["init"],
  "CALayer-": ["setBorderWidth:", "setCornerRadius:"],
  "SBVolumeControl-": [
    "respondsToSelector:",
    "_getMediaVolumeForIAP",
    "volume",
    "setVolume:animated:forKeyPress:",
    "changeVolumeByDelta:",
  ],
};

const VIEW_METHODS = [
  "init",
  "initWithFrame:",
  "initWithWindowScene:",
  "initWithTarget:action:",
  "setFrame:",
  "frame",
  "setHidden:",
  "isHidden",
  "hidden",
  "setAlpha:",
  "setName:",
  "name",
  "state",
  "setNumberOfTapsRequired:",
  "setCancelsTouchesInView:",
  "setDelaysTouchesEnded:",
  "setMinimumPressDuration:",
  "setUserInteractionEnabled:",
  "setBackgroundColor:",
  "setWindowLevel:",
  "setEnabled:",
  "layer",
  "addSubview:",
  "removeFromSuperview",
  "addGestureRecognizer:",
  "locationInView:",
  "setImage:",
];

function methodsFor(obj) {
  const side = obj.__isClass ? "+" : "-";
  const own = METHODS[obj.__cls + side] || [];
  if (!obj.__isClass && VIEW_METHODS.length && /View|Window|Recognizer|Pad|mgr|scene|color|ret|UI/.test(obj.__cls)) {
    return own.concat(VIEW_METHODS);
  }
  if (!obj.__isClass) return own.concat(VIEW_METHODS);
  return own;
}

// Script.m selector_for: "_" becomes ":" only for a selector the object responds to.
function selectorFor(obj, name, argc) {
  if (name.includes(":") || !name.includes("_")) return name;
  if (!argc) return name;
  if (!name.endsWith("_")) return name;
  const work = name.slice(0, -1) + ":";
  let lead = 0;
  while (lead < name.length && name[lead] === "_") lead++;
  const inner = [];
  for (let i = lead; i + 1 < name.length; i++) if (name[i] === "_") inner.push(i);
  if (inner.length < argc - 1) return work;
  const picked = pick(obj, work, inner, 0, argc - 1);
  return picked || work;
}

function pick(obj, work, inner, from, left) {
  if (!left) return hasMethod(obj, work) ? work : null;
  let chars = work.split("");
  for (let i = from; i + left <= inner.length; i++) {
    chars[inner[i]] = ":";
    const hit = pick(obj, chars.join(""), inner, i + 1, left - 1);
    if (hit) return hit;
    chars[inner[i]] = "_";
  }
  return null;
}

function hasMethod(obj, sel) {
  return methodsFor(obj).includes(sel);
}

function createBridge(options = {}) {
  const state = {
    now: 0,
    hour: options.hour ?? 14,
    volume: options.volume ?? 0.5,
    batteryLevel: 0.82,
    batteryState: 1,
    prefs: {
      enabled: false,
      resumeAfterInject: true,
      panic: false,
      cat: "orange",
      speed: 2,
      size: 64,
      accessory: "none",
      islandReact: true,
      volumeLick: true,
      chaseFinger: true,
      nightSleep: false,
      batteryReact: true,
      particles: true,
      ...(options.prefs || {}),
    },
    device: {
      model: options.model || "iPhone18,4",
      system: "27.0.1",
      width: options.width || 420,
      height: options.height || 912,
      scale: options.scale || 3,
      duo: false,
    },
    logs: [],
    hooks: [],
    timers: [],
    gone: [],
    views: [],
    recognizers: [],
    prefsFns: [],
    switchFns: [],
    bridgeCalls: 0,
    imageDecodes: 0,
    rejected: [],
    nextId: 1,
  };

  function nid() { return state.nextId++; }

  function rawOf(v) {
    if (!v) return v;
    return v.__raw ? v.__raw : v;
  }

  function makeObj(cls, extra = {}) {
    const obj = {
      __id: nid(),
      __cls: cls,
      _hidden: false,
      _frame: [0, 0, 0, 0],
      _subs: [],
      _recs: [],
      _alpha: 1,
      _name: "",
      _state: 0,
      _enabled: true,
      _image: null,
      _superview: null,
      _removed: false,
      ...extra,
    };
    return wrap(obj);
  }

  function wrap(obj) {
    return new Proxy(obj, {
      get(t, k) {
        if (k === "__h") return t.__cls;
        if (k === "__raw") return t;
        if (k === "call") return (sel, ...a) => send(t, String(sel), a);
        if (typeof k !== "string") return undefined;
        return (...a) => send(t, k, a);
      },
    });
  }

  const volumeControl = makeObj("SBVolumeControl");

  function reject(sel) {
    state.rejected.push(sel);
    throw new Error("no method " + sel);
  }

  function send(t, sel, a) {
    state.bridgeCalls++;
    const resolved = selectorFor(t, String(sel), a.length);
    if (!hasMethod(t, resolved)) reject(resolved);
    const s = resolved;
    if (s === "alloc") return makeObj(t.__cls);
    if (s === "init") return wrap(t);
    if (s === "sharedApplication") return makeObj(t.__cls === "SpringBoard" ? "SpringBoard" : "UIApplication");
    if (s === "currentDevice") return makeObj("UIDevice");
    if (s === "currentCalendar") return makeObj("NSCalendar");
    if (s === "date") return makeObj("NSDate");
    if (s === "clearColor") return makeObj("UIColor");
    if (s === "windowSceneManager") return makeObj("mgr");
    if (s === "embeddedDisplayWindowScene") return makeObj("scene");
    if (s === "volumeControl") return volumeControl;
    if (s === "initWithFrame:" || s === "initWithWindowScene:" || s === "initWithTarget:action:") {
      if (a[0] && Array.isArray(a[0])) t._frame = a[0].slice();
      return wrap(t);
    }
    if (s === "setFrame:") { t._frame = (a[0] || []).slice(); return; }
    if (s === "frame") return t._frame.slice();
    if (s === "setHidden:") { t._hidden = !!a[0]; return; }
    if (s === "hidden" || s === "isHidden") return t._hidden;
    if (s === "setAlpha:") { t._alpha = Number(a[0]); return; }
    if (s === "setName:") { t._name = String(a[0] || ""); return; }
    if (s === "name") return t._name;
    if (s === "state") return t._state;
    if (
      s === "setNumberOfTapsRequired:" || s === "setCancelsTouchesInView:" ||
      s === "setDelaysTouchesEnded:" || s === "setMinimumPressDuration:" ||
      s === "setUserInteractionEnabled:" || s === "setBackgroundColor:" ||
      s === "setWindowLevel:"
    ) return;
    if (s === "setEnabled:") { t._enabled = !!a[0]; return; }
    if (s === "layer") return makeObj("CALayer");
    if (s === "setBorderWidth:" || s === "setCornerRadius:") return;
    if (s === "addSubview:") {
      const child = rawOf(a[0]);
      if (child) {
        child._superview = t;
        t._subs.push(child);
        child._removed = false;
        if (!state.views.includes(child)) state.views.push(child);
      }
      return;
    }
    if (s === "removeFromSuperview") {
      t._removed = true;
      t._hidden = true;
      if (t._superview) t._superview._subs = t._superview._subs.filter((v) => v !== t);
      t._superview = null;
      return;
    }
    if (s === "addGestureRecognizer:") {
      const rec = rawOf(a[0]);
      if (rec) {
        rec._view = t;
        t._recs.push(rec);
        state.recognizers.push(rec);
      }
      return;
    }
    if (s === "locationInView:") return (state.panPoint || [state.device.width * 0.4, state.device.height * 0.5]).slice();
    if (s === "initWithBase64EncodedString:options:") {
      state.imageDecodes++;
      t._b64 = a[0];
      return wrap(t);
    }
    if (s === "length") return (t._b64 || "").length;
    if (s === "imageWithData:") return makeObj("UIImage", { _data: a[0] });
    if (s === "setImage:") { t._image = a[0]; return; }
    if (s === "component:fromDate:") return state.hour;
    if (s === "setBatteryMonitoringEnabled:") return;
    if (s === "batteryLevel") return state.batteryLevel;
    if (s === "batteryState") return state.batteryState;
    if (s === "respondsToSelector:") {
      const want = String(a[0] || "");
      return ["_getMediaVolumeForIAP", "setVolume:animated:forKeyPress:", "volume", "changeVolumeByDelta:"].includes(want);
    }
    if (s === "_getMediaVolumeForIAP" || s === "volume") return state.volume;
    if (s === "setVolume:animated:forKeyPress:") {
      state.volume = Math.max(0, Math.min(1, Number(a[0])));
      return;
    }
    if (s === "changeVolumeByDelta:") {
      state.volume = Math.max(0, Math.min(1, state.volume + Number(a[0])));
      return;
    }
    reject(s);
  }

  function liveViews() {
    return state.views.filter((v) => !v._removed && v._superview);
  }

  function liveTimers() {
    return state.timers.filter((t) => !t.cancelled);
  }

  const api = {
    state,
    liveViews,
    liveTimers,
    setPan(x, y) { state.panPoint = [x, y]; },
    addNamedView(cls, frame) {
      if (!state.namedViews) state.namedViews = {};
      const view = rawOf(makeObj(cls, { _frame: frame.slice() }));
      if (!state.namedViews[cls]) state.namedViews[cls] = [];
      state.namedViews[cls].push(view);
      return view;
    },
    setPref(key, value) {
      state.prefs[key] = value;
      for (const fn of state.prefsFns) fn();
    },
    setSwitch(on) {
      for (const fn of state.switchFns) fn(!!on);
    },
    findRecognizer(name) {
      return state.recognizers.find((r) => r._name === name && !r._removed);
    },
    fireGesture(name, extra = {}) {
      const rec = api.findRecognizer(name);
      if (!rec) throw new Error("missing recognizer " + name);
      rec._state = extra.state ?? 3;
      const hook = state.hooks[0];
      if (!hook) throw new Error("no hook");
      hook.fn(null, () => {}, wrap(rec));
    },
    advance(ms, onTick) {
      const end = state.now + ms;
      while (state.now < end) {
        let next = end;
        for (const t of state.timers) {
          if (!t.cancelled && t.next <= next) next = t.next;
        }
        state.now = next;
        for (const t of state.timers) {
          if (t.cancelled || t.next > state.now) continue;
          const t0 = process.hrtime.bigint();
          t.fn();
          const dt = Number(process.hrtime.bigint() - t0) / 1e6;
          if (onTick) onTick(dt, t);
          if (t.repeat) t.next += t.interval;
          else t.cancelled = true;
        }
      }
    },
    contextExtras() {
      return {
        device: state.device,
        log: (...a) => state.logs.push(a.map(String).join(" ")),
        pref: (k) => state.prefs[k],
        onPrefs: (fn) => state.prefsFns.push(fn),
        onSwitch: (fn) => state.switchFns.push(fn),
        after: (sec, fn) => {
          state.timers.push({ fn, interval: Math.max(20, sec * 1000), next: state.now + Math.max(20, sec * 1000), repeat: false, cancelled: false });
        },
        every: (sec, fn) => {
          const interval = Math.max(20, sec * 1000);
          const timer = { fn, interval, next: state.now + interval, repeat: true, cancelled: false };
          state.timers.push(timer);
          return () => { timer.cancelled = true; };
        },
        whenGone: (obj, sel, arg) => {
          const name = String(sel);
          // Hook.m always sends the dead-man selector with one integer argument.
          if (!name.endsWith(":")) throw new Error("whenGone selector must take one argument: " + name);
          state.gone.push({ obj, sel: name, arg });
        },
        views: (name) => {
      const extra = (state.namedViews && state.namedViews[name]) || [];
      return state.views.filter((v) => v.__cls === name && !v._removed).map(wrap).concat(extra.map(wrap));
    },
        hook: (c, sel, fn) => { state.hooks.push({ c, sel, fn }); return true; },
        cls: (name) => {
          if (name === "SBFTouchPassThroughWindow") return null;
          return makeObj(name, { __isClass: true, __local: LOCAL_CLASSES.has(name) });
        },
      };
    },
  };
  return api;
}

module.exports = { createBridge, selectorFor, LOCAL_CLASSES };
