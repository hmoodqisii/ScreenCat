/*
 * ScreenCat 1.0.0 — jinsb SpringBoard tweak
 * Uses the documented bridge: cls, views, hook, after, every, pref, onPrefs, onSwitch, whenGone, log, device.
 * Gesture recognizers follow the same target+hook pattern used by public jinsb sources.
 * SPRITES / ACCESSORIES / PARTICLES are filled by tools/build.py from the PNG frames.
 */
const VERSION = "1.0.0";
const SPRITES = {};
const ACCESSORIES = {};
const PARTICLES = {};

const TARGET = "SBCaptureHardwareButton";
const ACTION = "_captureButtonGestureRecognizerAction:";
const TAP_WINDOW = 1.4;

let host = null;
let catView = null;
let hatView = null;
let particleViews = [];
let islandPad = null;
let stopTimer = null;
let tickCount = 0;
let x = 28, y = 220, vx = 1, vy = 0.2;
let facing = "right";
let anim = "walk_right";
let frame = 0;
let stateUntil = 0;
let hiddenByTap = false;
let sessionArmed = false;
let chase = false;
let chaseX = 0, chaseY = 0;
let islandTaps = [];
let lastBattery = null;
let lastCharge = null;
let imageCache = {};
let recognizers = [];

function numPref(key, fallback) {
    const v = Number(pref(key));
    return Number.isFinite(v) ? v : fallback;
}
function boolPref(key) {
    return pref(key) === true;
}
function panicOn() {
    return boolPref("panic");
}
function userEnabled() {
    return boolPref("enabled") && !panicOn();
}
function mayShow() {
    if (!userEnabled() || hiddenByTap) return false;
    if (boolPref("resumeAfterInject")) return true;
    return sessionArmed;
}
function screen() {
    return {
        w: Number(device.width) || 390,
        h: Number(device.height) || 844,
        scale: Number(device.scale) || 3
    };
}
function topBand() {
    const s = screen();
    const island = s.h >= 812;
    return {
        island: island,
        x: s.w * 0.5 - (island ? 70 : 80),
        y: island ? 11 : 0,
        w: island ? 140 : 160,
        h: island ? 37 : 48
    };
}
function catSize() {
    return Math.max(40, Math.min(112, numPref("size", 64)));
}
function walkSpeed() {
    return Math.max(1, Math.min(6, numPref("speed", 2)));
}
function skinName() {
    const s = String(pref("skin") || "orange");
    return SPRITES[s] ? s : "orange";
}
function imageFromBase64(b64) {
    if (!b64) return null;
    try {
        const data = cls("NSData").dataWithBase64EncodedString_options_(b64, 0);
        if (!data) return null;
        return cls("UIImage").imageWithData_(data);
    } catch (e) {
        log("ScreenCat image:", String(e));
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
    const pack = SPRITES[skinName()] || SPRITES.orange || {};
    return pack[name] || pack.walk_right || [];
}
function currentImage() {
    const seq = framesFor(anim);
    if (!seq.length) return null;
    const b64 = seq[frame % seq.length];
    return cachedImage(skinName() + ":" + anim + ":" + (frame % seq.length), b64);
}
function hourNow() {
    try {
        const date = cls("NSDate").date();
        const cal = cls("NSCalendar").currentCalendar();
        return Number(cal.component_fromDate_(32, date)); // NSCalendarUnitHour = 32
    } catch (e) {
        return 12;
    }
}
function batteryInfo() {
    try {
        const dev = cls("UIDevice").currentDevice();
        dev.setBatteryMonitoringEnabled_(true);
        return { level: Number(dev.batteryLevel()), state: Number(dev.batteryState()) };
    } catch (e) {
        return { level: -1, state: 0 };
    }
}
function setAnim(name, holdTicks) {
    if (anim !== name) {
        anim = name;
        frame = 0;
    }
    if (holdTicks) stateUntil = tickCount + holdTicks;
}
function walkAnim() {
    if (Math.abs(vx) >= Math.abs(vy)) return vx >= 0 ? "walk_right" : "walk_left";
    return vy < 0 ? "walk_up" : "walk_down";
}
function place() {
    const size = catSize();
    if (catView) catView.setFrame_([x, y, size, size]);
    if (hatView) hatView.setFrame_([x, y - size * 0.18, size, size * 0.55]);
}
function applyImage() {
    const img = currentImage();
    if (catView && img) catView.setImage_(img);
    const acc = String(pref("accessory") || "none");
    if (hatView) {
        if (acc !== "none" && ACCESSORIES[acc] && mayShow()) {
            hatView.setHidden_(false);
            const himg = cachedImage("acc:" + acc, ACCESSORIES[acc]);
            if (himg) hatView.setImage_(himg);
        } else {
            hatView.setHidden_(true);
        }
    }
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
        particleViews.push({ view: v, life: 18, vy: kind === "zzz" ? -0.6 : -1.1 });
        whenGone(v, "removeFromSuperview", 0);
    } catch (e) {
        log("ScreenCat particle:", String(e));
    }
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
        } catch (e) {
            try { p.view.removeFromSuperview(); } catch (_) {}
        }
    }
    particleViews = keep;
}
function clearParticles() {
    for (let i = 0; i < particleViews.length; i++) {
        try { particleViews[i].view.removeFromSuperview(); } catch (_) {}
    }
    particleViews = [];
}
function hideOverlay() {
    chase = false;
    if (stopTimer) {
        try { stopTimer(); } catch (_) {}
        stopTimer = null;
    }
    clearParticles();
    if (catView) { try { catView.setHidden_(true); } catch (_) {} }
    if (hatView) { try { hatView.setHidden_(true); } catch (_) {} }
}
function teardown() {
    hideOverlay();
    hiddenByTap = false;
    sessionArmed = false;
    if (islandPad) { try { islandPad.removeFromSuperview(); } catch (_) {} islandPad = null; }
    if (hatView) { try { hatView.removeFromSuperview(); } catch (_) {} hatView = null; }
    if (catView) { try { catView.removeFromSuperview(); } catch (_) {} catView = null; }
    if (host) { try { host.setHidden_(true); host.removeFromSuperview(); } catch (_) {} host = null; }
    recognizers = [];
    imageCache = {};
}
function addTap(view, name, taps) {
    const rec = cls("UITapGestureRecognizer").alloc().call("initWithTarget:action:", gestureTarget, ACTION);
    rec.setName_(name);
    rec.setNumberOfTapsRequired_(taps);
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
    return rec;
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
let gestureTarget = null;
let panRec = null;

function makeHost() {
    const s = screen();
    const app = cls("UIApplication").sharedApplication();
    let scene = null;
    try { scene = app.windowSceneManager().embeddedDisplayWindowScene(); } catch (_) {}
    const Window = cls("SBFTouchPassThroughWindow") || cls("UIWindow");
    if (scene && cls("SBFTouchPassThroughWindow")) {
        host = Window.alloc().call("initWithWindowScene:role:debugName:", scene, null, "ScreenCat");
    } else {
        host = Window.alloc().initWithFrame_([0, 0, s.w, s.h]);
    }
    host.call("setFrame:", [0, 0, s.w, s.h]);
    host.call("setWindowLevel:", 1990);
    host.setBackgroundColor_(cls("UIColor").clearColor());
    host.setHidden_(false);
    whenGone(host, "setHidden:", 1);

    const size = catSize();
    catView = cls("UIImageView").alloc().initWithFrame_([x, y, size, size]);
    catView.setUserInteractionEnabled_(true);
    catView.setBackgroundColor_(cls("UIColor").clearColor());
    host.addSubview_(catView);
    whenGone(catView, "removeFromSuperview", 0);

    hatView = cls("UIImageView").alloc().initWithFrame_([x, y - 10, size, size * 0.55]);
    hatView.setUserInteractionEnabled_(false);
    hatView.setHidden_(true);
    host.addSubview_(hatView);

    const band = topBand();
    islandPad = cls("UIView").alloc().initWithFrame_([band.x, band.y, band.w, band.h]);
    islandPad.setBackgroundColor_(cls("UIColor").clearColor());
    islandPad.setUserInteractionEnabled_(true);
    host.addSubview_(islandPad);

    gestureTarget = cls(TARGET).alloc();
    addTap(catView, "screencat-triple", 3);
    addTap(catView, "screencat-single", 1);
    addLongPress(catView, "screencat-hold");
    addTap(islandPad, "screencat-island", 1);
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

function hideCatKeepPad() {
    hiddenByTap = true;
    chase = false;
    if (panRec) panRec.setEnabled_(false);
    if (catView) catView.setHidden_(true);
    if (hatView) hatView.setHidden_(true);
    clearParticles();
    if (!stopTimer) stopTimer = every(0.08, tick);
}

function bringBack() {
    hiddenByTap = false;
    sessionArmed = true;
    if (catView) catView.setHidden_(false);
    spawnParticle("heart");
    log("ScreenCat: shown again");
}

function onCatTriple() {
    hideCatKeepPad();
    log("ScreenCat: hidden by triple tap");
}
function onCatSingle() {
    if (!mayShow()) return;
    setAnim("happy", 12);
    spawnParticle("heart");
}
function onHold(recognizer) {
    if (!boolPref("chaseFinger") || !mayShow()) return;
    const state = Number(recognizer.state());
    if (state === 1) {
        chase = true;
        if (panRec) panRec.setEnabled_(true);
        setAnim("chase", 8);
        spawnParticle("spark");
    }
}
function onPan(recognizer) {
    if (!chase || !host) return;
    try {
        const p = recognizer.locationInView_(host);
        chaseX = Number(p[0]);
        chaseY = Number(p[1]);
    } catch (_) {}
    const state = Number(recognizer.state());
    if (state === 3 || state === 4) {
        chase = false;
        if (panRec) panRec.setEnabled_(false);
    }
}
function onIslandTap() {
    const now = Date.now() / 1000;
    islandTaps = islandTaps.filter(t => now - t < TAP_WINDOW);
    islandTaps.push(now);
    if (islandTaps.length >= 4) {
        islandTaps = [];
        if (userEnabled()) bringBack();
    }
}

hook(TARGET, ACTION, (self, orig, recognizer) => {
    if (!recognizer) return orig();
    let name = "";
    try { name = String(recognizer.name() || ""); } catch (_) { return orig(); }
    if (name.indexOf("screencat-") !== 0) return orig();
    try {
        if (name === "screencat-triple") onCatTriple();
        else if (name === "screencat-single") onCatSingle();
        else if (name === "screencat-hold") onHold(recognizer);
        else if (name === "screencat-pan") onPan(recognizer);
        else if (name === "screencat-island") onIslandTap();
    } catch (e) {
        log("ScreenCat gesture:", String(e));
    }
});

function chooseIdle() {
    const night = boolPref("nightSleep") && (hourNow() >= 22 || hourNow() < 7);
    if (night) {
        setAnim("sleep", 50);
        spawnParticle("zzz");
        return;
    }
    const bat = batteryInfo();
    if (boolPref("batteryReact") && bat.level >= 0 && bat.level <= 0.2 && bat.state !== 2) {
        setAnim("sit", 28);
        return;
    }
    if (boolPref("batteryReact") && (bat.state === 2 || bat.state === 3)) {
        setAnim("charge", 20);
        spawnParticle("spark");
        return;
    }
    const roll = tickCount % 5;
    if (roll === 0) setAnim("sit", 22);
    else if (roll === 1) setAnim("groom", 18);
    else if (roll === 2) setAnim("play", 16);
    else if (roll === 3) setAnim("jump", 12);
    else setAnim("turn", 10);
}

function maybeIsland() {
    if (!boolPref("islandReact") || !mayShow()) return;
    if (tickCount % 220 !== 0) return;
    const band = topBand();
    const size = catSize();
    x = band.x + band.w / 2 - size / 2;
    y = band.y + band.h - 4;
    setAnim(band.island ? "island_jump" : "peek", 16);
}

function tick() {
    if (panicOn() || !userEnabled()) {
        teardown();
        return;
    }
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
    const speed = walkSpeed();

    const bat = batteryInfo();
    if (boolPref("batteryReact")) {
        if (lastCharge !== null && lastCharge !== 2 && bat.state === 2) {
            setAnim("charge", 24);
            spawnParticle("spark");
        }
        lastCharge = bat.state;
        lastBattery = bat.level;
    }

    if (chase) {
        const cx = x + size / 2, cy = y + size / 2;
        vx = chaseX > cx ? 1 : -1;
        vy = chaseY > cy ? 0.6 : -0.6;
        facing = vx >= 0 ? "right" : "left";
        setAnim("chase");
        x += vx * speed * 1.4;
        y += vy * speed * 1.2;
    } else if (tickCount < stateUntil && anim !== "walk_right" && anim !== "walk_left" && anim !== "walk_up" && anim !== "walk_down" && anim !== "chase") {
        if (anim === "jump" || anim === "island_jump") y -= Math.sin((tickCount % 12) / 12 * Math.PI) * 1.6;
    } else {
        if (tickCount % 160 === 0) chooseIdle();
        else if (tickCount % 90 === 0 && anim !== "sleep") setAnim(walkAnim());
        maybeIsland();
        if (anim.indexOf("walk") === 0 || anim === "chase") {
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

    if (anim === "sleep" && tickCount % 20 === 0) spawnParticle("zzz");
    place();
    applyImage();
    stepParticles();
}

function sync() {
    if (panicOn()) {
        teardown();
        log("ScreenCat: Panic Mode");
        return;
    }
    if (!userEnabled()) {
        teardown();
        return;
    }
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

onPrefs(() => {
    if (boolPref("enabled") && !panicOn()) sessionArmed = true;
    imageCache = {};
    sync();
});
onSwitch(on => {
    if (!on) teardown();
    else sync();
});

if (boolPref("resumeAfterInject") && boolPref("enabled") && !panicOn()) sessionArmed = true;
sync();
log("ScreenCat", VERSION, "ready on", device.model, device.system, screen().w + "x" + screen().h);
