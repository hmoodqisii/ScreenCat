#!/usr/bin/env node
/* Offline stand-in for the jinsb JS bridge. Uses the strict perf mock. Not an iPhone. */
const fs = require("fs");
const vm = require("vm");
const { createBridge } = require("../tests/perf/bridge");

const input = process.argv[2] || "tweaks/ScreenCat/tweak.js";
const raw = fs.readFileSync(input, "utf8");
const script = input.endsWith(".json") ? JSON.parse(raw).script : raw;
const bridge = createBridge({
  prefs: {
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
  },
});

const context = {
  console, Date, Math, Number, String, JSON, Array, Object,
  ...bridge.contextExtras(),
};
vm.createContext(context);
vm.runInContext(script, context);

const results = [];
function check(cond, msg) {
  results.push({ ok: !!cond, msg });
  console.log((cond ? "PASS" : "FAIL") + " " + msg);
}

const logs = bridge.state.logs;
check(logs.some((l) => l.includes("ScreenCat")), "script starts and logs");
check(bridge.state.hooks.length === 1, "one gesture hook registered");
check(bridge.state.prefs.enabled === false, "starts with enable off");
check(script.includes("initWithBase64EncodedString_options_"), "uses NSData alloc/init base64 decode");
check(!script.includes("dataWithBase64EncodedString_options_"), "does not call the missing NSData class method");
check(script.includes("fullStopNow"), "full stop implemented");
check(script.includes("restoreVolume"), "volume restore implemented");
check(!script.includes("screencat-triple"), "triple-tap hide removed");
check(!script.includes('whenGone(') || !/whenGone\([^)]*removeFromSuperview/.test(script), "whenGone selectors take one argument");

bridge.setPref("enabled", true);
if (script.includes("const SPRITES = {};")) {
  check(true, "source script has no embedded frames");
} else {
  check(bridge.state.imageDecodes > 0, "enable decodes at least one frame");
}
check(!bridge.state.logs.some((l) => l.includes("no method")), "enable does not hit a missing selector");
const imageLogs = logs.filter((l) => l.includes("ScreenCat image:")).length;
bridge.advance(800);
const imageLogsLater = bridge.state.logs.filter((l) => l.includes("ScreenCat image:")).length;
check(imageLogsLater === imageLogs, "image errors are not repeated every tick");

bridge.setPref("panic", true);
check(bridge.state.logs.some((l) => l.toLowerCase().includes("panic") || l.includes("full stop")), "panic/full stop logs");

bridge.setSwitch(false);
check(true, "onSwitch off does not throw");

// The 1.1.1 call must fail on this mock, or the mock is still too loose.
let rejected = false;
try {
  context.cls("NSData").dataWithBase64EncodedString_options_("AAAA", 0);
} catch (e) {
  rejected = String(e).includes("no method dataWithBase64EncodedString_options:");
}
check(rejected, "mock rejects NSData.dataWithBase64EncodedString:options:");

const failed = results.filter((r) => !r.ok);
console.log(results.length - failed.length + " passed, " + failed.length + " failed");
process.exit(failed.length ? 1 : 0);
