/*
 * ScreenCat 1.1.0 — jinsb SpringBoard tweak
 * Bridge: cls, views, hook, after, every, pref, onPrefs, onSwitch, whenGone, log, device.
 * SPRITES / ACCESSORIES / PARTICLES are filled by tools/build.py from the PNG frames.
 *
 * Gesture map:
 *   1 tap cat     -> heart
 *   2 taps cat    -> playful mode
 *   5 taps cat    -> full stop (Panic-equivalent). Stays off until settings re-enable.
 *   4 taps island -> show again only if the cat was hidden, not after a full stop
 *   long-press    -> chase finger
 */
const VERSION = "1.1.2";
const SPRITES = {};
const ACCESSORIES = {};
const PARTICLES = {};

const TARGET = "SBCaptureHardwareButton";
const ACTION = "_captureButtonGestureRecognizerAction:";
const TAP_GAP = 0.55;
const ISLAND_WINDOW = 1.4;

const CATS = {
    orange: { speed: 1.45, jump: 0.55, idle: 90, lie: 0.05 },
    black:  { speed: 0.95, jump: 0.22, idle: 140, lie: 0.12 },
    white:  { speed: 1.05, jump: 0.30, idle: 120, lie: 0.10 },
    luna:   { speed: 0.55, jump: 0.08, idle: 170, lie: 0.55 },
    qamar:  { speed: 1.00, jump: 0.28, idle: 120, lie: 0.15 }
};

let host = null, catView = null, hatView = null, islandPad = null, islandFx = null;
let particleViews = [], recognizers = [], gestureTarget = null, panRec = null, stopTimer = null;
let tickCount = 0, frame = 0, stateUntil = 0;
let x = 28, y = 220, vx = 1, vy = 0.2, facing = "right", anim = "walk_right";
let hiddenOnly = false, sessionArmed = false, fullStop = false, playMode = false;
let chase = false, chaseX = 0, chaseY = 0;
let catTaps = [], islandTaps = [], tapTimer = 0;
let imageCache = {};
let imageBroken = false;
let imageErrorLogged = false;
let lastCharge = null;
let batteryCache = { level: -1, state: 0, at: -999 };
let lastImageKey = "";
const MAX_PARTICLES = 6;
let mission = null; // island | volume
let volumeSaved = null, volumeDirty = false, volumeRestoreAt = 0;
let fxUntil = 0;

function numPref(key, fallback) {
    const v = Number(pref(key));
    return Number.isFinite(v) ? v : fallback;
}
function boolPref(key) { return pref(key) === true; }
function panicOn() { return boolPref("panic"); }
function catId() {
    const s = String(pref("cat") || pref("skin") || "orange");
    return CATS[s] && SPRITES[s] ? s : "orange";
}
function persona() { return CATS[catId()] || CATS.orange; }
function userEnabled() { return boolPref("enabled") && !panicOn() && !fullStop; }
function mayShow() {
    if (!userEnabled() || hiddenOnly) return false;
    if (boolPref("resumeAfterInject")) return true;
    return sessionArmed;
}
function screen() {
    return { w: Number(device.width) || 390, h: Number(device.height) || 844, scale: Number(device.scale) || 3 };
}
function topBand() {
    const s = screen();
    const island = s.h >= 812;
    return { island: island, x: s.w * 0.5 - (island ? 70 : 80), y: island ? 11 : 0, w: island ? 140 : 160, h: island ? 37 : 48 };
}
function catSize() { return Math.max(40, Math.min(112, numPref("size", 64))); }
function walkSpeed() { return Math.max(1, Math.min(6, numPref("speed", 2))) * persona().speed; }
function noteImageError(err) {
    imageBroken = true;
    if (imageErrorLogged) return;
    imageErrorLogged = true;
    log("ScreenCat image:", String(err));
}
function imageFromBase64(b64) {
    if (!b64 || imageBroken) return null;
    try {
        // NSData is a local class in jinsb. Foundation has no +dataWithBase64EncodedString:options:.
        // KeyboardStyle decodes with alloc + initWithBase64EncodedString:options:, then UIImage imageWithData:.
        const data = cls("NSData").alloc().initWithBase64EncodedString_options_(b64, 0);
        const img = data ? cls("UIImage").imageWithData_(data) : null;
        if (!img) noteImageError("decode failed");
        return img;
    } catch (e) {
        noteImageError(e);
        return null;
    }
}
function cachedImage(key, b64) {
    if (imageCache[key]) return imageCache[key];
    const img = imageFromBase64(b64);
    if (img) imageCache[key] = img;
    return img;
}
function framesFor(name) {
    const pack = SPRITES[catId()] || SPRITES.orange || {};
    return pack[name] || pack.walk_right || [];
}
function currentImage() {
    const seq = framesFor(anim);
    if (!seq.length) return null;
    return cachedImage(catId() + ":" + anim + ":" + (frame % seq.length), seq[frame % seq.length]);
}
function hourNow() {
    try { return Number(cls("NSCalendar").currentCalendar().component_fromDate_(32, cls("NSDate").date())); }
    catch (e) { return 12; }
}
function batteryInfo() {
    if (tickCount - batteryCache.at < 12) return batteryCache;
    try {
        const dev = cls("UIDevice").currentDevice();
        dev.setBatteryMonitoringEnabled_(true);
        batteryCache = { level: Number(dev.batteryLevel()), state: Number(dev.batteryState()), at: tickCount };
        return batteryCache;
    } catch (e) {
        batteryCache = { level: -1, state: 0, at: tickCount };
        return batteryCache;
    }
}
function setAnim(name, holdTicks) {
    if (anim !== name) { anim = name; frame = 0; }
    if (holdTicks) stateUntil = tickCount + holdTicks;
}
function walkAnim() {
    if (Math.abs(vx) >= Math.abs(vy)) return vx >= 0 ? "walk_right" : "walk_left";
    return vy < 0 ? "walk_up" : "walk_down";
}

function volumeControl() {
    try { return cls("SpringBoard").sharedApplication().volumeControl(); } catch (e) { return null; }
}
function readVolume() {
    const vc = volumeControl();
    if (!vc) return null;
    try {
        if (vc.call("respondsToSelector:", "_getMediaVolumeForIAP")) {
            const v = Number(vc.call("_getMediaVolumeForIAP"));
            if (Number.isFinite(v)) return v;
        }
    } catch (_) {}
    try {
        const v = Number(vc.volume());
        if (Number.isFinite(v)) return v;
    } catch (_) {}
    return null;
}
function writeVolume(value) {
    const vc = volumeControl();
    if (!vc || !Number.isFinite(value)) return false;
    const v = Math.max(0, Math.min(1, value));
    try {
        if (vc.call("respondsToSelector:", "setVolume:animated:forKeyPress:")) {
            vc.call("setVolume:animated:forKeyPress:", v, false, false);
            return true;
        }
    } catch (_) {}
    try {
        vc.call("changeVolumeByDelta:", v - (readVolume() || 0));
        return true;
    } catch (_) {}
    return false;
}
function restoreVolume() {
    if (!volumeDirty || volumeSaved === null) { volumeDirty = false; return; }
    writeVolume(volumeSaved);
    const now = readVolume();
    if (now !== null && Math.abs(now - volumeSaved) > 0.02) writeVolume(volumeSaved);
    volumeDirty = false;
    volumeRestoreAt = 0;
    log("ScreenCat: volume restored to", volumeSaved);
}
function nudgeVolumeDown() {
    if (!boolPref("volumeLick") || panicOn() || fullStop) return;
    const current = readVolume();
    if (current === null) { log("ScreenCat: volume unreadable, skip lick"); return; }
    if (!volumeDirty) volumeSaved = current;
    const next = Math.max(0, current - 0.0625);
    if (writeVolume(next)) {
        volumeDirty = true;
        volumeRestoreAt = tickCount + 18;
        log("ScreenCat: volume dipped", current, "->", next);
    }
}

function clearIslandFx() {
    fxUntil = 0;
    if (islandFx) {
        try { islandFx.setHidden_(true); islandFx.removeFromSuperview(); } catch (_) {}
        islandFx = null;
    }
}
function pulseIsland() {
    if (!host) return;
    const band = topBand();
    if (!islandFx) {
        islandFx = cls("UIView").alloc().initWithFrame_([band.x, band.y, band.w, band.h]);
        islandFx.setUserInteractionEnabled_(false);
        islandFx.setBackgroundColor_(cls("UIColor").clearColor());
        try { islandFx.layer().setBorderWidth_(2); islandFx.layer().setCornerRadius_(band.h / 2); } catch (_) {}
        host.addSubview_(islandFx);
        whenGone(islandFx, "setHidden:", 1);
    }
    islandFx.setHidden_(false);
    fxUntil = tickCount + 16;
}
function stepIslandFx() {
    if (!islandFx || tickCount > fxUntil) { if (islandFx) islandFx.setHidden_(true); return; }
    const band = topBand();
    const wobble = Math.sin(tickCount / 2) * 3;
    islandFx.setFrame_([band.x + wobble, band.y, band.w, band.h]);
    try { islandFx.setAlpha_(0.35 + 0.35 * Math.abs(Math.sin(tickCount / 2))); } catch (_) {}
}

function place() {
    const size = catSize();
    if (catView) catView.setFrame_([x, y, size, size]);
    if (hatView) hatView.setFrame_([x, y - size * 0.18, size, size * 0.55]);
}
function applyImage() {
    const key = catId() + ":" + anim + ":" + (frame % Math.max(1, framesFor(anim).length));
    const img = currentImage();
    if (catView && img && key !== lastImageKey) {
        catView.setImage_(img);
        lastImageKey = key;
    }
    const acc = String(pref("accessory") || "none");
    if (!hatView) return;
    if (acc !== "none" && ACCESSORIES[acc] && mayShow()) {
        hatView.setHidden_(false);
        const himg = cachedImage("acc:" + acc, ACCESSORIES[acc]);
        if (himg) hatView.setImage_(himg);
    } else hatView.setHidden_(true);
}
function spawnParticle(kind) {
    if (!boolPref("particles") || !host || !PARTICLES[kind]) return;
    try {
        const img = cachedImage("p:" + kind, PARTICLES[kind]);
        if (!img) return;
        const v = cls("UIImageView").alloc().initWithFrame_([x + catSize() * 0.55, y - 8, 22, 22]);
        v.setImage_(img);
        v.setUserInteractionEnabled_(false);
        host.addSubview_(v);
        if (particleViews.length >= MAX_PARTICLES) {
            try { particleViews[0].view.removeFromSuperview(); } catch (_) {}
            particleViews.shift();
        }
        particleViews.push({ view: v, life: 18, vy: kind === "zzz" ? -0.6 : -1.1 });
        whenGone(v, "setHidden:", 1);
    } catch (e) { log("ScreenCat particle:", String(e)); }
}
function stepParticles() {
    const keep = [];
    for (let i = 0; i < particleViews.length; i++) {
        const p = particleViews[i];
        p.life--;
        try {
            const f = p.view.frame();
            p.view.setFrame_([f[0] + 0.3, f[1] + p.vy, f[2], f[3]]);
            p.view.setAlpha_(Math.max(0, p.life / 18));
            if (p.life <= 0) p.view.removeFromSuperview();
            else keep.push(p);
        } catch (e) { try { p.view.removeFromSuperview(); } catch (_) {} }
    }
    particleViews = keep;
}
function clearParticles() {
    for (let i = 0; i < particleViews.length; i++) {
        try { particleViews[i].view.removeFromSuperview(); } catch (_) {}
    }
    particleViews = [];
}
function revertChanges() {
    restoreVolume();
    clearIslandFx();
    playMode = false;
    chase = false;
    mission = null;
    catTaps = [];
    islandTaps = [];
}
function hideOverlay() {
    chase = false;
    if (stopTimer) { try { stopTimer(); } catch (_) {} stopTimer = null; }
    clearParticles();
    if (catView) try { catView.setHidden_(true); } catch (_) {}
    if (hatView) try { hatView.setHidden_(true); } catch (_) {}
}
function teardown() {
    revertChanges();
    hideOverlay();
    hiddenOnly = false;
    sessionArmed = false;
    if (islandPad) { try { islandPad.removeFromSuperview(); } catch (_) {} islandPad = null; }
    if (hatView) { try { hatView.removeFromSuperview(); } catch (_) {} hatView = null; }
    if (catView) { try { catView.removeFromSuperview(); } catch (_) {} catView = null; }
    if (host) { try { host.setHidden_(true); } catch (_) {} host = null; }
    recognizers = [];
    imageCache = {};
    lastImageKey = "";
}
function addTap(view, name) {
    const rec = cls("UITapGestureRecognizer").alloc().call("initWithTarget:action:", gestureTarget, ACTION);
    rec.setName_(name);
    rec.setNumberOfTapsRequired_(1);
    rec.setCancelsTouchesInView_(false);
    rec.setDelaysTouchesEnded_(false);
    view.addGestureRecognizer_(rec);
    recognizers.push(rec);
    whenGone(rec, "setEnabled:", 0);
    return rec;
}
function addLongPress(view, name) {
    const rec = cls("UILongPressGestureRecognizer").alloc().call("initWithTarget:action:", gestureTarget, ACTION);
    rec.setName_(name);
    rec.setMinimumPressDuration_(0.45);
    rec.setCancelsTouchesInView_(false);
    view.addGestureRecognizer_(rec);
    recognizers.push(rec);
    whenGone(rec, "setEnabled:", 0);
}
function addPan(view, name) {
    const rec = cls("UIPanGestureRecognizer").alloc().call("initWithTarget:action:", gestureTarget, ACTION);
    rec.setName_(name);
    rec.setCancelsTouchesInView_(false);
    rec.setEnabled_(false);
    view.addGestureRecognizer_(rec);
    recognizers.push(rec);
    whenGone(rec, "setEnabled:", 0);
    return rec;
}
function makeHost() {
    const s = screen();
    const app = cls("UIApplication").sharedApplication();
    let scene = null;
    try { scene = app.windowSceneManager().embeddedDisplayWindowScene(); } catch (_) {}
    const Window = cls("SBFTouchPassThroughWindow") || cls("UIWindow");
    host = null;
    if (scene) {
        try { host = Window.alloc().call("initWithWindowScene:", scene); } catch (_) { host = null; }
    }
    if (!host) host = Window.alloc().initWithFrame_([0, 0, s.w, s.h]);
    host.call("setFrame:", [0, 0, s.w, s.h]);
    host.call("setWindowLevel:", 100000000);
    host.setBackgroundColor_(cls("UIColor").clearColor());
    host.setHidden_(false);
    whenGone(host, "setHidden:", 1);

    const size = catSize();
    catView = cls("UIImageView").alloc().initWithFrame_([x, y, size, size]);
    catView.setUserInteractionEnabled_(true);
    catView.setBackgroundColor_(cls("UIColor").clearColor());
    host.addSubview_(catView);
    whenGone(catView, "setHidden:", 1);

    hatView = cls("UIImageView").alloc().initWithFrame_([x, y - 10, size, size * 0.55]);
    hatView.setUserInteractionEnabled_(false);
    hatView.setHidden_(true);
    host.addSubview_(hatView);

    const band = topBand();
    islandPad = cls("UIView").alloc().initWithFrame_([band.x, band.y, band.w, band.h]);
    islandPad.setBackgroundColor_(cls("UIColor").clearColor());
    islandPad.setUserInteractionEnabled_(true);
    host.addSubview_(islandPad);

    try { gestureTarget = cls(TARGET).alloc().init(); } catch (_) { gestureTarget = cls(TARGET).alloc(); }
    addTap(catView, "screencat-cat");
    addLongPress(catView, "screencat-hold");
    addTap(islandPad, "screencat-island");
    panRec = addPan(host, "screencat-pan");
}
function showOverlay() {
    if (!host) makeHost();
    host.setHidden_(false);
    if (catView) catView.setHidden_(false);
    applyImage();
    place();
    if (!stopTimer) stopTimer = every(0.08, tick);
}
function hideOnly() {
    hiddenOnly = true;
    revertChanges();
    if (panRec) panRec.setEnabled_(false);
    if (catView) catView.setHidden_(true);
    if (hatView) hatView.setHidden_(true);
    clearParticles();
    if (!host) makeHost();
    if (!stopTimer) stopTimer = every(0.08, tick);
}
function bringBack() {
    if (fullStop || panicOn() || !boolPref("enabled")) return;
    hiddenOnly = false;
    sessionArmed = true;
    if (catView) catView.setHidden_(false);
    spawnParticle("heart");
    log("ScreenCat: shown again");
}
function fullStopNow(reason) {
    fullStop = true;
    hiddenOnly = false;
    sessionArmed = false;
    revertChanges();
    teardown();
    log("ScreenCat: full stop (" + reason + ")");
}
function resolveCatTaps() {
    const n = catTaps.length;
    catTaps = [];
    if (!mayShow() && n < 5) return;
    if (n >= 5) { fullStopNow("5 taps"); return; }
    if (n === 2) {
        playMode = true;
        setAnim("play", 40);
        spawnParticle("spark");
        log("ScreenCat: play mode");
        return;
    }
    if (n === 1) {
        setAnim("happy", 12);
        spawnParticle("heart");
    }
}
function onCatTap() {
    const now = Date.now() / 1000;
    catTaps = catTaps.filter(t => now - t < TAP_GAP * 4);
    catTaps.push(now);
    tapTimer = tickCount + 8;
    if (catTaps.length >= 5) resolveCatTaps();
}
function onHold(recognizer) {
    if (!boolPref("chaseFinger") || !mayShow()) return;
    if (Number(recognizer.state()) === 1) {
        chase = true;
        playMode = false;
        if (panRec) panRec.setEnabled_(true);
        setAnim("chase", 8);
        spawnParticle("spark");
    }
}
function onPan(recognizer) {
    if (!chase || !host) return;
    try {
        const p = recognizer.locationInView_(host);
        chaseX = Number(p[0]); chaseY = Number(p[1]);
    } catch (_) {}
    const state = Number(recognizer.state());
    if (state === 3 || state === 4) {
        chase = false;
        if (panRec) panRec.setEnabled_(false);
    }
}
function onIslandTap() {
    if (fullStop || panicOn()) return;
    const now = Date.now() / 1000;
    islandTaps = islandTaps.filter(t => now - t < ISLAND_WINDOW);
    islandTaps.push(now);
    if (islandTaps.length >= 4) {
        islandTaps = [];
        if (hiddenOnly || !mayShow()) bringBack();
    }
}

hook(TARGET, ACTION, (self, orig, recognizer) => {
    if (!recognizer) return orig();
    let name = "";
    try { name = String(recognizer.name() || ""); } catch (_) { return orig(); }
    if (name.indexOf("screencat-") !== 0) return orig();
    try {
        if (name === "screencat-cat") onCatTap();
        else if (name === "screencat-hold") onHold(recognizer);
        else if (name === "screencat-pan") onPan(recognizer);
        else if (name === "screencat-island") onIslandTap();
    } catch (e) { log("ScreenCat gesture:", String(e)); }
});

function startMission(kind) {
    mission = kind;
    const s = screen();
    const size = catSize();
    if (kind === "island") {
        const band = topBand();
        x = band.x + band.w / 2 - size / 2;
        y = band.y + band.h + 2;
        setAnim("lick", 16);
    } else {
        x = 2;
        y = Math.max(80, s.h * 0.28);
        setAnim("lick", 16);
    }
}
function finishMission() {
    if (mission === "island") pulseIsland();
    if (mission === "volume") nudgeVolumeDown();
    mission = null;
    setAnim("happy", 10);
}
function chooseIdle() {
    const night = boolPref("nightSleep") && (hourNow() >= 22 || hourNow() < 7);
    if (night) { setAnim("sleep", 50); spawnParticle("zzz"); return; }
    const bat = batteryInfo();
    if (boolPref("batteryReact") && bat.level >= 0 && bat.level <= 0.2 && bat.state !== 2) { setAnim("sit", 28); return; }
    if (boolPref("batteryReact") && (bat.state === 2 || bat.state === 3)) { setAnim("charge", 20); spawnParticle("spark"); return; }
    if (Math.random() < persona().lie) { setAnim(catId() === "luna" ? "lie" : "stretch", 22); return; }
    if (boolPref("islandReact") && Math.random() < 0.28) { startMission("island"); return; }
    if (boolPref("volumeLick") && Math.random() < 0.22) { startMission("volume"); return; }
    if (Math.random() < persona().jump) { setAnim("jump", 12); return; }
    const roll = tickCount % 4;
    if (roll === 0) setAnim("sit", 20);
    else if (roll === 1) setAnim("groom", 16);
    else if (roll === 2) setAnim("play", 14);
    else setAnim("turn", 10);
}

function tick() {
    if (panicOn()) { fullStopNow("panic"); return; }
    if (fullStop || !boolPref("enabled")) { teardown(); return; }
    if (volumeDirty && tickCount >= volumeRestoreAt) restoreVolume();
    if (tapTimer && tickCount >= tapTimer && catTaps.length) resolveCatTaps();

    if (!mayShow()) {
        hideOverlay();
        if (!host) makeHost();
        if (islandPad) islandPad.setHidden_(false);
        if (catView) catView.setHidden_(true);
        return;
    }
    if (!host || !catView) showOverlay();
    catView.setHidden_(false);

    tickCount++;
    frame++;
    const s = screen();
    const size = catSize();
    const speed = walkSpeed() * (playMode ? 1.35 : 1);

    const bat = batteryInfo();
    if (boolPref("batteryReact")) {
        if (lastCharge !== null && lastCharge !== 2 && bat.state === 2) { setAnim("charge", 24); spawnParticle("spark"); }
        lastCharge = bat.state;
    }

    if (chase) {
        const cx = x + size / 2, cy = y + size / 2;
        vx = chaseX > cx ? 1 : -1;
        vy = chaseY > cy ? 0.6 : -0.6;
        setAnim("chase");
        x += vx * speed * 1.4;
        y += vy * speed * 1.2;
    } else if (mission) {
        setAnim("lick");
        if (tickCount >= stateUntil) finishMission();
    } else if (tickCount < stateUntil && anim.indexOf("walk") !== 0 && anim !== "chase") {
        if (anim === "jump" || anim === "island_jump" || playMode) y -= Math.sin((tickCount % 12) / 12 * Math.PI) * (playMode ? 2.2 : 1.6);
        if (playMode && tickCount % 10 === 0) { vx = vx >= 0 ? -1 : 1; x += vx * speed * 1.6; }
    } else {
        if (playMode && tickCount > stateUntil) playMode = false;
        if (tickCount % persona().idle === 0) chooseIdle();
        else if (tickCount % 70 === 0 && anim !== "sleep" && anim !== "lie") setAnim(walkAnim());
        if (anim.indexOf("walk") === 0 || playMode) {
            x += vx * speed;
            y += vy * speed * 0.45;
        }
    }

    const maxX = Math.max(0, s.w - size);
    const minY = topBand().island ? 52 : 28;
    const maxY = Math.max(minY + 20, s.h - size - 90);
    if (x <= 0) { x = 0; vx = Math.abs(vx); facing = "right"; setAnim("turn", 8); }
    if (x >= maxX) { x = maxX; vx = -Math.abs(vx); facing = "left"; setAnim("turn", 8); }
    if (y <= minY) { y = minY; vy = Math.abs(vy); }
    if (y >= maxY) { y = maxY; vy = -Math.abs(vy); }

    if ((anim === "sleep" || anim === "lie") && tickCount % 20 === 0) spawnParticle("zzz");
    place();
    applyImage();
    stepParticles();
    stepIslandFx();
}

function sync() {
    if (panicOn()) { fullStopNow("panic"); return; }
    if (!boolPref("enabled")) { fullStop = false; teardown(); return; }
    if (fullStop) { teardown(); return; }
    if (boolPref("enabled")) sessionArmed = true;
    if (!mayShow()) {
        if (!host) makeHost();
        hideOverlay();
        if (islandPad) islandPad.setHidden_(false);
        if (!stopTimer) stopTimer = every(0.08, tick);
        return;
    }
    showOverlay();
}

let lastEnabled = boolPref("enabled");
let lastPanic = panicOn();
onPrefs(() => {
    const en = boolPref("enabled");
    const pan = panicOn();
    if ((!lastEnabled && en && !pan) || (lastPanic && !pan && en)) {
        fullStop = false;
        sessionArmed = true;
    }
    lastEnabled = en;
    lastPanic = pan;
    imageCache = {};
    lastImageKey = "";
    imageBroken = false;
    imageErrorLogged = false;
    sync();
});
onSwitch(on => { if (!on) { revertChanges(); teardown(); } else sync(); });

if (boolPref("resumeAfterInject") && boolPref("enabled") && !panicOn()) sessionArmed = true;
sync();
log("ScreenCat", VERSION, "ready on", device.model, device.system, screen().w + "x" + screen().h);
