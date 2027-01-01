#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { createBridge } = require("./bridge");

const ROOT = path.resolve(__dirname, "../..");
const BUDGETS = JSON.parse(fs.readFileSync(path.join(__dirname, "budgets.json"), "utf8"));
const REPO = JSON.parse(fs.readFileSync(path.join(ROOT, "repo.json"), "utf8"));
const PKG = path.join(ROOT, REPO.packages[0].file);

const DEVICES = [
  { name: "iPhone SE", model: "iPhone14,6", width: 375, height: 667, scale: 2 },
  { name: "standard", model: "iPhone15,4", width: 393, height: 852, scale: 3 },
  { name: "Pro Max", model: "iPhone16,2", width: 430, height: 932, scale: 3 },
  { name: "Air", model: "iPhone18,4", width: 420, height: 912, scale: 3 },
];

function loadScript() {
  const body = JSON.parse(fs.readFileSync(PKG, "utf8"));
  if (!body.script) throw new Error("package has no script");
  return body.script;
}

function percentile(values, p) {
  if (!values.length) return 0;
  const s = values.slice().sort((a, b) => a - b);
  const i = Math.min(s.length - 1, Math.max(0, Math.ceil((p / 100) * s.length) - 1));
  return s[i];
}

function heapMB() {
  if (global.gc) global.gc();
  return process.memoryUsage().heapUsed / (1024 * 1024);
}

function boot(device, prefs) {
  const bridge = createBridge({ ...device, prefs });
  const context = {
    console, Date, Math, Number, String, JSON, Array, Object,
    ...bridge.contextExtras(),
  };
  vm.createContext(context);
  vm.runInContext(loadScript(), context);
  bridge._context = context;
  return bridge;
}

function enable(bridge) {
  bridge.setPref("enabled", true);
}

const results = [];
function record(name, ok, detail) {
  results.push({ name, ok, detail });
  console.log((ok ? "PASS" : "FAIL") + " " + name + " — " + detail);
}

function measureTicks(bridge, count) {
  const samples = [];
  const calls = [];
  for (let i = 0; i < count; i++) {
    const before = bridge.state.bridgeCalls;
    bridge.advance(80, (dt) => samples.push(dt));
    calls.push(bridge.state.bridgeCalls - before);
  }
  return { samples, calls };
}

function scenarioTickCost() {
  const all = [];
  const callCounts = [];
  for (const device of DEVICES) {
    const bridge = boot(device, { resumeAfterInject: true });
    enable(bridge);
    bridge.advance(200);
    const { samples, calls } = measureTicks(bridge, 400);
    all.push(...samples);
    callCounts.push(...calls);
    const p95 = percentile(samples, 95);
    record(
      "tick cost " + device.name,
      p95 <= BUDGETS.tickP95Ms && Math.max(...samples) <= BUDGETS.tickMaxMs,
      `p95=${p95.toFixed(3)}ms max=${Math.max(...samples).toFixed(3)}ms n=${samples.length}`
    );
  }
  return { p95: percentile(all, 95), max: Math.max(...all), meanCalls: callCounts.reduce((a, b) => a + b, 0) / callCounts.length, maxCalls: Math.max(...callCounts) };
}

function scenarioRealtimeCadence() {
  return new Promise((resolve) => {
    const bridge = createBridge({ prefs: { enabled: true, resumeAfterInject: true, nightSleep: false } });
    const fires = [];
    let timerId = null;
    const context = {
      console, Date, Math, Number, String, JSON,
      ...bridge.contextExtras(),
      every: (sec, fn) => {
        const interval = Math.max(20, sec * 1000);
        timerId = setInterval(() => {
          fires.push(Date.now());
          fn();
        }, interval);
        return () => { if (timerId) clearInterval(timerId); timerId = null; };
      },
    };
    vm.createContext(context);
    vm.runInContext(loadScript(), context);
    const start = Date.now();
    setTimeout(() => {
      if (timerId) clearInterval(timerId);
      const elapsed = Date.now() - start;
      const expected = Math.floor(elapsed / 80);
      const late = fires.filter((at, i) => i > 0 && (at - fires[i - 1]) > 160).length;
      const ratio = fires.length ? late / fires.length : 1;
      const dropped = Math.max(0, expected - fires.length);
      record(
        "realtime cadence",
        fires.length > 0 && ratio <= BUDGETS.realtimeLateRatio && dropped <= Math.ceil(expected * 0.15),
        `fires=${fires.length} expected≈${expected} lateGaps=${late} dropped≈${dropped} elapsed=${elapsed}ms`
      );
      resolve({ fires: fires.length, expected, late, dropped, elapsed });
    }, BUDGETS.realtimeSeconds * 1000);
  });
}

function scenarioLongRun() {
  const bridge = boot(DEVICES[3], { resumeAfterInject: true, nightSleep: true });
  enable(bridge);
  bridge.advance(800);
  const startHeap = heapMB();
  const hours = BUDGETS.longRunHours;
  const ms = Math.round(hours * 3600 * 1000);
  let maxParticles = 0;
  const chunk = 60000;
  for (let done = 0; done < ms; done += chunk) {
    bridge.advance(Math.min(chunk, ms - done));
    const particles = bridge.liveViews().filter((v) => v.__cls === "UIImageView").length;
    if (particles > maxParticles) maxParticles = particles;
  }
  const endHeap = heapMB();
  const growth = endHeap - startHeap;
  record(
    "long run memory",
    growth <= BUDGETS.heapGrowthMB && maxParticles <= BUDGETS.maxLiveParticles + 4,
    `hours=${hours} heap ${startHeap.toFixed(2)}→${endHeap.toFixed(2)} MB growth=${growth.toFixed(2)} maxImageViews=${maxParticles}`
  );
  return { hours, startHeap, endHeap, growth, maxParticles };
}

function scenarioFrameLoad() {
  const cats = ["orange", "black", "white", "luna", "qamar"];
  const bridge = boot(DEVICES[1], { resumeAfterInject: true, particles: true, accessory: "santa" });
  const t0 = process.hrtime.bigint();
  const decoded = vm.runInContext(`
    (function () {
      let n = 0;
      const cats = ${JSON.stringify(cats)};
      for (const cat of cats) {
        const pack = SPRITES[cat] || {};
        for (const name of Object.keys(pack)) {
          for (const b64 of pack[name]) {
            if (imageFromBase64(b64)) n++;
          }
        }
      }
      for (const k of Object.keys(ACCESSORIES)) if (imageFromBase64(ACCESSORIES[k])) n++;
      for (const k of Object.keys(PARTICLES)) if (imageFromBase64(PARTICLES[k])) n++;
      return n;
    })()
  `, bridge._context);
  const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  const pack = vm.runInContext("SPRITES.orange", bridge._context);
  let frames = 0;
  for (const name of Object.keys(pack)) frames += pack[name].length;
  const expected = 5 * frames + 3 + 4;
  record(
    "frame load 5 cats",
    ms <= BUDGETS.frameLoadMs && decoded >= expected,
    `time=${ms.toFixed(1)}ms decoded=${decoded} expected>=${expected}`
  );
  return { ms, decoded, expected };
}

function scenarioGestures() {
  const samples = [];
  function timeGesture(bridge, name, extra) {
    const t0 = process.hrtime.bigint();
    bridge.fireGesture(name, extra);
    samples.push(Number(process.hrtime.bigint() - t0) / 1e6);
  }
  const bridge = boot(DEVICES[3], { resumeAfterInject: true });
  enable(bridge);
  bridge.advance(160);

  timeGesture(bridge, "screencat-cat");
  bridge.advance(80 * 10);

  timeGesture(bridge, "screencat-cat");
  timeGesture(bridge, "screencat-cat");
  bridge.advance(80 * 10);

  for (let i = 0; i < 4; i++) timeGesture(bridge, "screencat-island");
  bridge.advance(80);

  timeGesture(bridge, "screencat-hold", { state: 1 });
  timeGesture(bridge, "screencat-pan", { state: 2 });
  timeGesture(bridge, "screencat-pan", { state: 3 });

  for (let i = 0; i < 5; i++) timeGesture(bridge, "screencat-cat");
  const stopped = bridge.state.logs.some((l) => l.includes("full stop"));
  const p95 = percentile(samples, 95);
  record(
    "gesture latency",
    p95 <= BUDGETS.gestureP95Ms && stopped,
    `p95=${p95.toFixed(3)}ms max=${Math.max(...samples).toFixed(3)}ms n=${samples.length} fiveTapStop=${stopped}`
  );
  return { p95, max: Math.max(...samples), stopped };
}

function scenarioVolumeStress() {
  const original = 0.4375;
  const bridge = createBridge({ ...DEVICES[2], volume: original, prefs: { resumeAfterInject: true, volumeLick: true, realVolume: true, islandReact: false, nightSleep: false } });
  const context = {
    console, Date, Math: Object.create(Math), Number, String, JSON, Array, Object,
    ...bridge.contextExtras(),
  };
  context.Math.random = () => 0.1;
  vm.createContext(context);
  vm.runInContext(loadScript(), context);
  bridge.state.volume = original;
  enable(bridge);
  let dips = 0;
  let restores = 0;
  let panicMidDip = false;
  for (let i = 0; i < 40; i++) {
    bridge.advance(80 * 90);
    if (Math.abs(bridge.state.volume - original) > 1e-9) {
      dips++;
      if (!panicMidDip) {
        panicMidDip = true;
        bridge.setPref("panic", true);
        if (Math.abs(bridge.state.volume - original) < 1e-9) restores++;
        bridge.setPref("panic", false);
        bridge.setPref("enabled", false);
        bridge.setPref("enabled", true);
      }
    }
    bridge.advance(80 * 30);
    if (Math.abs(bridge.state.volume - original) < 1e-9) restores++;
  }
  for (let i = 0; i < 40 && Math.abs(bridge.state.volume - original) > 1e-9; i++) bridge.advance(80);
  const ok = Math.abs(bridge.state.volume - original) < 1e-9 && dips > 0 && panicMidDip;
  record(
    "volume save/restore stress",
    ok,
    `original=${original} final=${bridge.state.volume} observedDips=${dips} restoreChecks=${restores}`
  );
  return { original, final: bridge.state.volume, dips, restores, ok };
}

function scenarioPrefStorm() {
  const bridge = boot(DEVICES[0], { resumeAfterInject: true });
  enable(bridge);
  const cats = ["orange", "black", "white", "luna", "qamar"];
  const t0 = process.hrtime.bigint();
  for (let i = 0; i < 80; i++) {
    bridge.setPref("speed", 1 + (i % 6));
    bridge.setPref("size", 40 + (i % 10) * 4);
    bridge.setPref("cat", cats[i % cats.length]);
    bridge.advance(80);
  }
  const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  const alive = bridge.liveTimers().length > 0 && bridge.liveViews().length > 0;
  record("rapid pref changes", alive && ms < 4000, `time=${ms.toFixed(1)}ms timers=${bridge.liveTimers().length} views=${bridge.liveViews().length}`);
  return { ms, alive };
}

function catFrame(bridge) {
  const size = 64;
  const views = bridge.liveViews().filter((v) => v.__cls === "UIImageView" && v._frame && v._frame[2] >= 40);
  views.sort((a, b) => (b._frame[2] || 0) - (a._frame[2] || 0));
  return views[0] ? views[0]._frame : null;
}

function scenarioRoam() {
  const report = [];
  let ok = true;
  for (const device of DEVICES) {
    for (const cat of ["orange", "luna"]) {
      const bridge = boot(device, {
        resumeAfterInject: true,
        cat,
        nightSleep: false,
        islandReact: false,
        volumeLick: false,
        batteryReact: false,
        particles: false,
        size: 64,
      });
      enable(bridge);
      const cols = 4, rows = 6;
      const seen = new Set();
      let dwell = 0, maxDwell = 0, lastCell = "";
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      const ticks = Math.round((4 * 60 * 1000) / 80); // 4 minutes
      for (let i = 0; i < ticks; i++) {
        bridge.advance(80);
        const f = catFrame(bridge);
        if (!f) { ok = false; break; }
        minX = Math.min(minX, f[0]); maxX = Math.max(maxX, f[0]);
        minY = Math.min(minY, f[1]); maxY = Math.max(maxY, f[1]);
        const cx = Math.max(0, Math.min(cols - 1, Math.floor((f[0] / device.width) * cols)));
        const cy = Math.max(0, Math.min(rows - 1, Math.floor((f[1] / device.height) * rows)));
        const cell = cx + "," + cy;
        seen.add(cell);
        if (cell === lastCell) dwell++;
        else { dwell = 0; lastCell = cell; }
        if (dwell > maxDwell) maxDwell = dwell;
      }
      const coverage = seen.size / (cols * rows);
      const spanX = (maxX - minX) / device.width;
      const spanY = (maxY - minY) / device.height;
      const dwellSec = (maxDwell * 80) / 1000;
      const pass = coverage >= 0.40 && spanX >= 0.45 && spanY >= 0.35 && dwellSec <= 25;
      if (!pass) ok = false;
      const line = `${device.name}/${cat} cells=${seen.size}/${cols * rows} coverage=${(coverage * 100).toFixed(0)}% spanX=${(spanX * 100).toFixed(0)}% spanY=${(spanY * 100).toFixed(0)}% maxDwell=${dwellSec.toFixed(1)}s`;
      report.push(line);
      record("roam " + device.name + " " + cat, pass, line);
    }
  }
  return { ok, report };
}

function scenarioPlayMode() {
  const report = [];
  let ok = true;
  for (const device of DEVICES) {
    const bridge = boot(device, {
      resumeAfterInject: true,
      playMode: true,
      nightSleep: true,
      islandReact: true,
      volumeLick: false,
      batteryReact: false,
      particles: true,
      size: 64,
      cat: "orange · برتقالي",
    });
    enable(bridge);
    bridge.advance(160);
    const cols = 4, rows = 6;
    const seen = new Set();
    let still = 0, maxStill = 0;
    let lastX = null, lastY = null;
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    const ticks = Math.round((3 * 60 * 1000) / 80);
    const samples = [];
    for (let i = 0; i < ticks; i++) {
      bridge.advance(80, (dt) => samples.push(dt));
      const px = vm.runInContext("x", bridge._context);
      const py = vm.runInContext("y", bridge._context);
      if (lastX !== null && Math.abs(px - lastX) < 0.6 && Math.abs(py - lastY) < 0.6) still++;
      else still = 0;
      if (still > maxStill) maxStill = still;
      lastX = px; lastY = py;
      minX = Math.min(minX, px); maxX = Math.max(maxX, px);
      minY = Math.min(minY, py); maxY = Math.max(maxY, py);
      const cx = Math.max(0, Math.min(cols - 1, Math.floor((px / device.width) * cols)));
      const cy = Math.max(0, Math.min(rows - 1, Math.floor((py / device.height) * rows)));
      seen.add(cx + "," + cy);
    }
    const stillSec = (maxStill * 80) / 1000;
    const coverage = seen.size / (cols * rows);
    const spanX = (maxX - minX) / device.width;
    const spanY = (maxY - minY) / device.height;
    const bumps = bridge.state.logs.filter((l) => l.includes("island bump")).length;
    const p95 = percentile(samples, 95);
    const pass = stillSec <= 3.0 && coverage >= 0.70 && spanX >= 0.60 && spanY >= 0.70 && bumps >= 1
      && p95 <= BUDGETS.tickP95Ms && Math.max(...samples) <= BUDGETS.tickMaxMs;
    if (!pass) ok = false;
    const line = `${device.name} still=${stillSec.toFixed(2)}s coverage=${(coverage * 100).toFixed(0)}% spanX=${(spanX * 100).toFixed(0)}% spanY=${(spanY * 100).toFixed(0)}% bumps=${bumps} p95=${p95.toFixed(3)}ms`;
    report.push(line);
    record("play mode " + device.name, pass, line);

    for (let i = 0; i < 5; i++) bridge.fireGesture("screencat-cat");
    const stopped = bridge.state.logs.some((l) => l.includes("full stop"));
    bridge.setPref("enabled", false);
    bridge.setPref("enabled", true);
    bridge.setPref("playMode", true);
    bridge.advance(240);
    bridge.setPref("panic", true);
    const panicGone = bridge.liveTimers().length === 0;
    bridge.setPref("panic", false);
    bridge.setPref("enabled", false);
    const disabled = bridge.liveTimers().length === 0;
    const safety = stopped && panicGone && disabled;
    if (!safety) ok = false;
    record("play mode safety " + device.name, safety, `fiveTap=${stopped} panicTimers=${panicGone} disableTimers=${disabled}`);
  }
  return { ok, report };
}

function entropy(counts) {
  const total = Object.values(counts).reduce((a, b) => a + b, 0) || 1;
  let h = 0;
  for (const n of Object.values(counts)) {
    const p = n / total;
    if (p > 0) h -= p * Math.log2(p);
  }
  return h;
}

function scenarioInteractions() {
  const report = [];
  let ok = true;
  for (const device of DEVICES) {
    const bridge = boot(device, {
      resumeAfterInject: true, nightSleep: false, islandReact: false, volumeLick: false,
      batteryReact: false, particles: true, chaseFinger: false, provocation: false, size: 64,
    });
    enable(bridge);
    bridge.advance(200);
    bridge.setPan(device.width * 0.62, device.height * 0.40);
    bridge.fireGesture("screencat-hold", { state: 1 });
    bridge.fireGesture("screencat-pan", { state: 2 });
    bridge.advance(160);
    const cx = vm.runInContext("x + catSize()/2", bridge._context);
    const cy = vm.runInContext("y + catSize()/2", bridge._context);
    const follow = Math.abs(cx - device.width * 0.62) < 8 && Math.abs(cy - device.height * 0.40) < 8;
    const struggle = vm.runInContext("anim", bridge._context) === "struggle";
    bridge.advance(80 * 16);
    const bored = vm.runInContext("anim", bridge._context) === "bored" || bridge.state.logs.some((l) => l.includes("carry"));
    bridge.advance(80 * 40);
    const escaped = bridge.state.logs.some((l) => l.includes("slipped free"));
    for (let i = 0; i < 40 && vm.runInContext("falling", bridge._context); i++) bridge.advance(80);
    const landedY = vm.runInContext("y", bridge._context);
    const rest = vm.runInContext("homeRestY()", bridge._context);
    const landed = Math.abs(landedY - rest) < 3 && bridge.state.logs.some((l) => l.includes("landed on home bar"));

    vm.runInContext("x = homeBarRect()[0]; y = homeBarRect()[1] - catSize() + 4; carrying = true; dropProtest = false;", bridge._context);
    bridge.fireGesture("screencat-hold", { state: 3 });
    for (let i = 0; i < 50 && !bridge.state.logs.some((l) => l.includes("home bar protest")); i++) bridge.advance(80);
    const protest = bridge.state.logs.some((l) => l.includes("home bar protest"));

    const pass = follow && struggle && bored && escaped && landed && protest;
    if (!pass) ok = false;
    const line = `${device.name} follow=${follow} struggle=${struggle} bored=${bored} escape=${escaped} landY=${landedY.toFixed(1)} rest=${rest.toFixed(1)} protest=${protest}`;
    report.push(line);
    record("carry fall " + device.name, pass, line);
  }

  const visual = boot(DEVICES[1], { resumeAfterInject: true, provocation: true, realVolume: false, volumeLick: true, nightSleep: false, islandReact: false });
  enable(visual);
  const beforeVol = visual.state.volume;
  vm.runInContext("startProvoke('volume')", visual._context);
  visual.advance(80 * 20);
  const midVol = visual.state.volume;
  visual.advance(80 * 40);
  const visualGone = visual.liveViews().every((v) => v.__cls !== "UIView" || v._hidden || (v._frame && v._frame[2] > 100));
  const visualOk = Math.abs(midVol - beforeVol) < 1e-9 && Math.abs(visual.state.volume - beforeVol) < 1e-9 && visual.state.logs.some((l) => l.includes("volume visual restored"));
  record("provocation volume visual", visualOk, `volume ${beforeVol} -> ${visual.state.volume} restoredLog=${visual.state.logs.some((l) => l.includes("volume visual restored"))}`);
  if (!visualOk) ok = false;

  const real = createBridge({ ...DEVICES[1], volume: 0.5, prefs: { resumeAfterInject: true, provocation: true, realVolume: true, volumeLick: true, nightSleep: false } });
  const realCtx = { console, Date, Math, Number, String, JSON, Array, Object, ...real.contextExtras() };
  vm.createContext(realCtx);
  vm.runInContext(loadScript(), realCtx);
  real.setPref("enabled", true);
  real.advance(160);
  vm.runInContext("startProvoke('volume')", realCtx);
  real.advance(80 * 4);
  const dipped = real.state.volume < 0.5;
  real.advance(80 * 60);
  const restored = Math.abs(real.state.volume - 0.5) < 1e-9;
  record("provocation real volume restore", dipped && restored, `dipped=${dipped} final=${real.state.volume}`);
  if (!(dipped && restored)) ok = false;

  const net = boot(DEVICES[3], { resumeAfterInject: true, provocation: true, nightSleep: false, islandReact: false, particles: true });
  enable(net);
  vm.runInContext("startProvoke('network')", net._context);
  net.advance(80 * 30);
  const snapped = net.state.logs.some((l) => l.includes("network snap"));
  net.advance(80 * 40);
  const propsLeft = vm.runInContext("propViews.length", net._context);
  const netOk = snapped && propsLeft === 0;
  record("network snap overlay removed", netOk, `snapped=${snapped} propsLeft=${propsLeft}`);
  if (!netOk) ok = false;

  const mind = boot(DEVICES[1], { resumeAfterInject: true, nightSleep: false, islandReact: true, volumeLick: false, batteryReact: false, provocation: false, particles: false });
  enable(mind);
  const counts = {};
  let prev = "";
  let repeats = 0;
  for (let i = 0; i < 1800; i++) {
    mind.advance(80);
    const anim = vm.runInContext("anim", mind._context);
    if (anim !== prev) {
      if (anim === prev) repeats++;
      counts[anim] = (counts[anim] || 0) + 1;
      prev = anim;
    }
  }
  // Back-to-back check uses the action chosen by noteAction/lastAct transitions.
  let last = "";
  let backToBack = 0;
  let serial = 0;
  const mind2 = boot(DEVICES[2], { resumeAfterInject: true, nightSleep: false, islandReact: false, volumeLick: false, batteryReact: false, particles: false });
  enable(mind2);
  for (let i = 0; i < 1200; i++) {
    mind2.advance(80);
    const nowSerial = vm.runInContext("actSerial", mind2._context);
    const act = vm.runInContext("lastAct", mind2._context);
    if (nowSerial !== serial) {
      if (last && act === last && act.indexOf("walk") !== 0) backToBack++;
      last = act;
      serial = nowSerial;
    }
  }
  const h = entropy(counts);
  const variety = h >= 2.2 && backToBack === 0 && Object.keys(counts).length >= 6;
  record("mood variety", variety, `entropy=${h.toFixed(2)} actions=${Object.keys(counts).length} backToBack=${backToBack}`);
  if (!variety) ok = false;

  const grab = boot(DEVICES[3], { resumeAfterInject: true, nightSleep: false, islandReact: false, volumeLick: false, batteryReact: false });
  const pill = grab.addNamedView("SBHomeGrabberView", [140, 880, 134, 5]);
  enable(grab);
  grab.advance(200);
  pill._frame = [140, 820, 134, 5];
  grab.advance(160);
  const jumped = grab.state.logs.some((l) => l.includes("home bar jump"));
  record("home bar jump signal", jumped, `jumpLog=${jumped}`);
  if (!jumped) ok = false;

  const belly = boot(DEVICES[1], { resumeAfterInject: true, nightSleep: false, islandReact: false, volumeLick: false, batteryReact: false, particles: false });
  enable(belly);
  belly.advance(160);
  vm.runInContext("anim = 'belly_lie'; stateUntil = tickCount + 40;", belly._context);
  belly.fireGesture("screencat-cat");
  belly.advance(80 * 10);
  const bellyTap = belly.state.logs.some((l) => l.includes("belly touch"));
  for (let i = 0; i < 5; i++) belly.fireGesture("screencat-cat");
  const bellyStop = belly.state.logs.some((l) => l.includes("full stop"));
  record("belly touch keeps stop gesture", bellyTap && bellyStop, `bellyTap=${bellyTap} fiveTapStop=${bellyStop}`);
  if (!(bellyTap && bellyStop)) ok = false;

  return { ok, report };
}

function scenarioTeardown() {
  const bridge = boot(DEVICES[3], { resumeAfterInject: true });
  const hooksAfterStart = bridge.state.hooks.length;
  enable(bridge);
  bridge.advance(400);
  bridge.setPref("panic", true);
  const timers = bridge.liveTimers().length;
  const views = bridge.liveViews().filter((v) => v.__cls !== "SBVolumeControl").length;
  const hooks = bridge.state.hooks.length;
  record(
    "panic teardown",
    timers === 0 && views === 0 && hooks === hooksAfterStart,
    `timers=${timers} attachedViews=${views} hooks=${hooks} (jinsb keeps the original hook; extras would fail)`
  );
  return { timers, views, hooks };
}

async function main() {
  if (!fs.existsSync(PKG)) {
    console.error("missing", PKG);
    process.exit(1);
  }
  console.log("ScreenCat performance harness");
  console.log("package", PKG);
  console.log("budgets", JSON.stringify(BUDGETS));

  const summary = {
    tick: scenarioTickCost(),
    cadence: await scenarioRealtimeCadence(),
    longRun: scenarioLongRun(),
    frames: scenarioFrameLoad(),
    gestures: scenarioGestures(),
    volume: scenarioVolumeStress(),
    prefs: scenarioPrefStorm(),
    teardown: scenarioTeardown(),
    roam: scenarioRoam(),
    playMode: scenarioPlayMode(),
    interactions: scenarioInteractions(),
  };

  if (summary.tick.maxCalls > BUDGETS.maxBridgeCallsPerTick) {
    record("bridge calls per tick", false, `max=${summary.tick.maxCalls} budget=${BUDGETS.maxBridgeCallsPerTick}`);
  } else {
    record("bridge calls per tick", true, `mean=${summary.tick.meanCalls.toFixed(1)} max=${summary.tick.maxCalls}`);
  }

  const outDir = path.join(__dirname, "out");
  fs.mkdirSync(outDir, { recursive: true });
  const report = {
    measuredAt: new Date().toISOString(),
    node: process.version,
    budgets: BUDGETS,
    summary,
    results,
  };
  fs.writeFileSync(path.join(outDir, "last-run.json"), JSON.stringify(report, null, 2));
  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length} passed, ${failed.length} failed`);
  process.exit(failed.length ? 1 : 0);
}

main();
