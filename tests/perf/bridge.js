"use strict";

/**
 * Faithful-enough mock of the jinsb SpringBoard JS bridge.
 * This is not SpringBoard and not an iPhone.
 */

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

  function send(t, sel, a) {
    state.bridgeCalls++;
    const s = String(sel).replace(/_/g, ":");
    if (s === "alloc") return makeObj(t.__cls);
    if (
      s === "sharedApplication" || s === "sharedInstance" || s === "currentDevice" ||
      s === "currentCalendar" || s === "date" || s === "clearColor"
    ) {
      return makeObj(t.__cls + "." + s);
    }
    if (s === "windowSceneManager") return makeObj("mgr");
    if (s === "embeddedDisplayWindowScene") return makeObj("scene");
    if (s === "volumeControl") return volumeControl;
    if (s.startsWith("initWithFrame") || s.startsWith("initWithWindowScene") || s === "init" || s.startsWith("initWithTarget:action")) {
      if (a[0] && Array.isArray(a[0])) t._frame = a[0].slice();
      return wrap(t);
    }
    if (s.startsWith("setFrame") || s === "setFrame:") { t._frame = (a[0] || []).slice(); return; }
    if (s === "frame") return t._frame.slice();
    if (s.startsWith("setHidden")) { t._hidden = !!a[0]; return; }
    if (s === "hidden" || s === "isHidden") return t._hidden;
    if (s.startsWith("setAlpha")) { t._alpha = Number(a[0]); return; }
    if (s.startsWith("setName")) { t._name = String(a[0] || ""); return; }
    if (s === "name") return t._name;
    if (s === "state") return t._state;
    if (
      s.startsWith("setNumberOfTapsRequired") || s.startsWith("setCancelsTouchesInView") ||
      s.startsWith("setDelaysTouchesEnded") || s.startsWith("setMinimumPressDuration") ||
      s.startsWith("setUserInteractionEnabled") || s.startsWith("setBackgroundColor") ||
      s.startsWith("setWindowLevel")
    ) return;
    if (s.startsWith("setEnabled")) { t._enabled = !!a[0]; return; }
    if (s === "layer") return makeObj("CALayer");
    if (s.startsWith("setBorderWidth") || s.startsWith("setCornerRadius")) return;
    if (s === "addSubview:" || s.startsWith("addSubview")) {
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
    if (s === "addGestureRecognizer:" || s.startsWith("addGestureRecognizer")) {
      const rec = rawOf(a[0]);
      if (rec) {
        rec._view = t;
        t._recs.push(rec);
        state.recognizers.push(rec);
      }
      return;
    }
    if (s.startsWith("locationInView")) return [state.device.width * 0.4, state.device.height * 0.5];
    if (s.startsWith("dataWithBase64EncodedString")) {
      state.imageDecodes++;
      return makeObj("NSData", { _b64: a[0] });
    }
    if (s.startsWith("imageWithData")) return makeObj("UIImage", { _data: a[0] });
    if (s.startsWith("setImage")) { t._image = a[0]; return; }
    if (s.startsWith("component:fromDate") || s.startsWith("component")) return state.hour;
    if (s.startsWith("setBatteryMonitoringEnabled")) return;
    if (s === "batteryLevel") return state.batteryLevel;
    if (s === "batteryState") return state.batteryState;
    if (s.startsWith("respondsToSelector")) {
      const want = String(a[0] || "");
      return ["_getMediaVolumeForIAP", "setVolume:animated:forKeyPress:", "volume", "changeVolumeByDelta:"].includes(want);
    }
    if (s === "_getMediaVolumeForIAP" || s === "volume") return state.volume;
    if (s.startsWith("setVolume:animated:forKeyPress") || s.startsWith("setVolume")) {
      state.volume = Math.max(0, Math.min(1, Number(a[0])));
      return;
    }
    if (s.startsWith("changeVolumeByDelta")) {
      state.volume = Math.max(0, Math.min(1, state.volume + Number(a[0])));
      return;
    }
    return makeObj("ret");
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
        whenGone: (obj, sel, arg) => { state.gone.push({ obj, sel, arg }); },
        views: (name) => state.views.filter((v) => v.__cls === name && !v._removed).map(wrap),
        hook: (c, sel, fn) => { state.hooks.push({ c, sel, fn }); return true; },
        cls: (name) => makeObj(name, { __isClass: true }),
      };
    },
  };
  return api;
}

module.exports = { createBridge };
