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
const VERSION = "1.5.0";
const SPRITES = {};
const ACCESSORIES = {};
const PARTICLES = {};

const TARGET = "SBCaptureHardwareButton";
const ACTION = "_captureButtonGestureRecognizerAction:";
const TAP_GAP = 0.55;
const ISLAND_WINDOW = 1.4;

const CATS = {
    orange: { speed: 1.55, jump: 0.55, idle: 36, lie: 0.04, roam: 0.78 },
    black:  { speed: 1.05, jump: 0.22, idle: 52, lie: 0.10, roam: 0.62 },
    white:  { speed: 1.15, jump: 0.30, idle: 46, lie: 0.08, roam: 0.66 },
    luna:   { speed: 0.85, jump: 0.08, idle: 48, lie: 0.18, roam: 0.64 },
    qamar:  { speed: 1.10, jump: 0.28, idle: 44, lie: 0.10, roam: 0.64 }
};
// New actions: name, hold ticks, mover, weight by cat. Weights are relative.
const NEW_ACTIONS = [
    ["roll_over", 16, 0, { orange: 3, black: 2, white: 2, luna: 2, qamar: 2 }],
    ["roll_across", 22, 1, { orange: 3, black: 1, white: 2, luna: 1, qamar: 2 }],
    ["somersault", 18, 1, { orange: 3, black: 1, white: 2, luna: 1, qamar: 2 }],
    ["belly_up", 20, 0, { orange: 2, black: 2, white: 2, luna: 3, qamar: 2 }],
    ["zoomies", 18, 1, { orange: 5, black: 2, white: 3, luna: 1, qamar: 3 }],
    ["pounce", 14, 1, { orange: 4, black: 2, white: 2, luna: 1, qamar: 3 }],
    ["tail_chase", 18, 0, { orange: 3, black: 2, white: 2, luna: 1, qamar: 3 }],
    ["stretch_side", 16, 0, { orange: 2, black: 2, white: 2, luna: 3, qamar: 2 }],
    ["stretch_up", 16, 0, { orange: 2, black: 2, white: 2, luna: 3, qamar: 2 }],
    ["knead", 20, 0, { orange: 2, black: 3, white: 2, luna: 3, qamar: 2 }],
    ["yawn", 14, 0, { orange: 2, black: 2, white: 2, luna: 3, qamar: 2 }],
    ["sneeze", 12, 0, { orange: 2, black: 1, white: 2, luna: 1, qamar: 2 }],
    ["shake_off", 12, 0, { orange: 2, black: 2, white: 2, luna: 1, qamar: 2 }],
    ["scratch_ear", 14, 0, { orange: 2, black: 2, white: 2, luna: 2, qamar: 2 }],
    ["loaf", 24, 0, { orange: 1, black: 3, white: 2, luna: 4, qamar: 2 }],
    ["curl_up", 22, 0, { orange: 1, black: 2, white: 2, luna: 4, qamar: 2 }],
    ["peek_edge", 16, 1, { orange: 2, black: 2, white: 2, luna: 2, qamar: 3 }],
    ["climb_edge", 20, 1, { orange: 3, black: 1, white: 2, luna: 1, qamar: 2 }],
    ["hang_top", 16, 1, { orange: 2, black: 1, white: 2, luna: 1, qamar: 2 }],
    ["slide_fall", 16, 1, { orange: 3, black: 1, white: 2, luna: 1, qamar: 2 }],
    ["backflip", 16, 1, { orange: 3, black: 1, white: 2, luna: 1, qamar: 2 }],
    ["yarn_play", 20, 0, { orange: 3, black: 2, white: 2, luna: 2, qamar: 3 }],
    ["butterfly_bat", 18, 1, { orange: 3, black: 2, white: 2, luna: 1, qamar: 3 }],
    ["mouse_chase", 18, 1, { orange: 4, black: 2, white: 2, luna: 1, qamar: 3 }],
    ["laser_chase", 18, 1, { orange: 4, black: 2, white: 3, luna: 1, qamar: 3 }],
    ["hiss", 12, 0, { orange: 1, black: 2, white: 1, luna: 1, qamar: 2 }],
    ["arch_back", 14, 0, { orange: 2, black: 2, white: 2, luna: 1, qamar: 2 }],
    ["wiggle_jump", 14, 1, { orange: 3, black: 1, white: 2, luna: 1, qamar: 2 }],
    ["head_tilt", 14, 0, { orange: 2, black: 2, white: 3, luna: 2, qamar: 3 }],
    ["slow_blink", 14, 0, { orange: 2, black: 2, white: 2, luna: 3, qamar: 2 }],
    ["wave_paw", 14, 0, { orange: 2, black: 2, white: 2, luna: 2, qamar: 2 }],
    ["sit_pretty", 16, 0, { orange: 2, black: 2, white: 3, luna: 2, qamar: 2 }],
    ["tiptoe", 18, 1, { orange: 2, black: 2, white: 2, luna: 2, qamar: 2 }],
    ["spin", 16, 0, { orange: 3, black: 1, white: 2, luna: 1, qamar: 2 }],
    ["dance", 18, 0, { orange: 3, black: 1, white: 2, luna: 1, qamar: 2 }],
    ["hide_pop", 18, 0, { orange: 2, black: 2, white: 2, luna: 2, qamar: 3 }],
    ["sleep_side", 28, 0, { orange: 1, black: 2, white: 2, luna: 3, qamar: 2 }],
    ["sleep_curl", 28, 0, { orange: 1, black: 2, white: 2, luna: 4, qamar: 2 }],
    ["sleep_belly", 26, 0, { orange: 1, black: 2, white: 2, luna: 3, qamar: 2 }],
    ["crouch", 12, 0, { orange: 2, black: 2, white: 2, luna: 1, qamar: 2 }],
    ["leap", 14, 1, { orange: 4, black: 1, white: 2, luna: 1, qamar: 2 }],
    ["skid_stop", 12, 1, { orange: 2, black: 1, white: 2, luna: 1, qamar: 2 }],
    ["look_around", 14, 0, { orange: 2, black: 2, white: 2, luna: 2, qamar: 3 }],
    ["sniff_ground", 14, 0, { orange: 2, black: 2, white: 2, luna: 2, qamar: 3 }],
    ["paw_floor", 14, 0, { orange: 2, black: 2, white: 2, luna: 2, qamar: 2 }],
    ["chirp", 12, 0, { orange: 2, black: 1, white: 2, luna: 1, qamar: 2 }],
    ["chatter", 12, 0, { orange: 2, black: 1, white: 2, luna: 1, qamar: 3 }],
    ["groom_belly", 16, 0, { orange: 2, black: 2, white: 2, luna: 3, qamar: 2 }],
    ["groom_tail", 16, 0, { orange: 2, black: 2, white: 2, luna: 2, qamar: 2 }],
    ["balance", 14, 0, { orange: 2, black: 1, white: 2, luna: 1, qamar: 2 }],
    ["hop_back", 12, 1, { orange: 3, black: 1, white: 2, luna: 1, qamar: 2 }],
    ["moonwalk", 16, 1, { orange: 2, black: 1, white: 2, luna: 1, qamar: 2 }],
    ["box_jump", 12, 0, { orange: 3, black: 1, white: 2, luna: 1, qamar: 2 }],
    ["circle_walk", 18, 1, { orange: 3, black: 2, white: 2, luna: 1, qamar: 2 }]
];

let host = null, catView = null, hatView = null, shadowView = null, islandPad = null, islandFx = null;
let particleViews = [], recognizers = [], gestureTarget = null, panRec = null, stopTimer = null;
let tickCount = 0, frame = 0, stateUntil = 0;
let x = 28, y = 220, vx = 1, vy = 0.2, facing = "right", anim = "walk_right";
let hiddenOnly = false, sessionArmed = false, fullStop = false, playMode = false;
let chase = false, chaseX = 0, chaseY = 0;
let catTaps = [], islandTaps = [], tapTimer = 0;
let imageCache = {};
let cacheOrder = [];
let imageBroken = false;
let imageErrorLogged = false;
let lastCharge = null;
let batteryCache = { level: -1, state: 0, at: -999 };
let lastImageKey = "";
const MAX_PARTICLES = 6;
let mission = null; // island | volume
let volumeSaved = null, volumeDirty = false, volumeRestoreAt = 0;
let fxUntil = 0;
let targetX = 120, targetY = 280, roamLeft = 0, stuckTicks = 0, lastMoveX = 28, lastMoveY = 220;
let actionMover = false;
let bumpUntil = 0, lastBumpAt = -999, playAimIsland = 24, blinkLeft = 0;
let carrying = false, holdTicks = 0, falling = false, fallVy = 0, dropProtest = false;
let particlePool = [];
let mood = { boredom: 18, annoyance: 4, curiosity: 36, fun: 42, tired: 8 };
let lastAct = "", actCool = {}, actSerial = 0;
let grabberY = null, grabberSeen = false, islandSeen = false;
let propViews = [], provokeUntil = 0, provokeKind = null, provokeStep = 0;
let signalRead = "approx";
const CAT_ALIAS = {
    orange: "orange", "orange · برتقالي": "orange", "برتقالي": "orange",
    black: "black", "black · أسود": "black", "أسود": "black",
    white: "white", "white · أبيض": "white", "أبيض": "white",
    luna: "luna", "luna · لونا": "luna", "لونا": "luna",
    qamar: "qamar", "qamar · قمر": "qamar", "قمر": "qamar"
};
const ACC_ALIAS = {
    none: "none", "none · بدون": "none",
    beanie: "beanie", "beanie · قبعة": "beanie",
    party: "party", "party · حفلة": "party",
    santa: "santa", "santa · سانتا": "santa"
};
const PLAY_ACTS = ["zoomies", "pounce", "roll_across", "somersault", "backflip", "climb_edge", "leap", "mouse_chase", "laser_chase"];
const BELLY_IDLE = ["belly_lie", "belly_stretch", "belly_head_up", "belly_sleep", "belly_tail_swish", "belly_look", "belly_bored", "belly_curious"];
const BELLY_TOUCH = ["belly_touch_look", "belly_touch_ear", "belly_touch_blink", "belly_touch_kick", "belly_touch_puzzled", "belly_touch_surprise", "belly_touch_tail", "belly_touch_grab_hand", "belly_touch_away", "belly_touch_roll", "belly_touch_annoyed", "belly_touch_fake_sleep", "belly_touch_enjoy", "belly_touch_to_play", "belly_touch_return"];
const EXT_IDLE = ["fall_back", "wobble_fall", "sit_unbothered", "face_happy", "face_curious", "face_sleepy", "clean_face", "wash_ears", "scratch_head", "slow_walk", "look_up", "look_behind", "wave_paw", "hide_peek", "play_swat", "play_catch", "shiver", "yawn"];
function bellyPose() {
    return anim === "lie" || anim === "sleep_belly" || anim.indexOf("belly_") === 0;
}

function numPref(key, fallback) {
    const v = Number(pref(key));
    return Number.isFinite(v) ? v : fallback;
}
function boolPref(key) { return pref(key) === true; }
function panicOn() { return boolPref("panic"); }
function catId() {
    const s = String(pref("cat") || pref("skin") || "orange");
    const id = CAT_ALIAS[s] || s;
    return CATS[id] && SPRITES[id] ? id : "orange";
}
function presetId() {
    const s = String(pref("preset") || "playful");
    if (s.indexOf("calm") === 0 || s.indexOf("هادئ") >= 0) return "calm";
    if (s.indexOf("tiktok") === 0 || s.indexOf("تيك") >= 0) return "tiktok";
    return "playful";
}
function hyper() { return boolPref("playMode") || playMode; }
function accessoryId() {
    const s = String(pref("accessory") || "none");
    return ACC_ALIAS[s] || "none";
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
function walkSpeed() {
    const base = Math.max(1, Math.min(6, numPref("speed", 2))) * persona().speed;
    const preset = presetId();
    if (hyper()) return Math.max(base, 3.2) * 1.55;
    if (preset === "calm") return base * 0.72;
    if (preset === "tiktok") return base * 1.18;
    return base;
}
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
const CACHE_MAX = 96;
function cachedImage(key, b64) {
    if (imageCache[key]) return imageCache[key];
    const img = imageFromBase64(b64);
    if (!img) return null;
    imageCache[key] = img;
    cacheOrder.push(key);
    while (cacheOrder.length > CACHE_MAX) {
        const old = cacheOrder.shift();
        if (old !== key) delete imageCache[old];
    }
    return img;
}
function framesFor(name) {
    const pack = SPRITES[catId()] || SPRITES.orange || {};
    return pack[name] || pack.walk_right || [];
}
function currentImage() {
    const name = blinkLeft > 0 && anim.indexOf("walk") === 0 ? "slow_blink" : anim;
    const seq = framesFor(name);
    if (!seq.length) return null;
    return cachedImage(catId() + ":" + name + ":" + (frame % seq.length), seq[frame % seq.length]);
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
function playBounds() {
    const s = screen();
    const size = catSize();
    if (hyper()) {
        return {
            minX: 4,
            maxX: Math.max(12, s.w - size - 4),
            minY: 4,
            maxY: Math.max(28, s.h - size - 8)
        };
    }
    const pad = 10;
    const minY = topBand().island ? 58 : 34;
    return {
        minX: pad,
        maxX: Math.max(pad + 8, s.w - size - pad),
        minY: minY,
        maxY: Math.max(minY + 24, s.h - size - 100)
    };
}
function pickTarget(awayFromEdge) {
    const b = playBounds();
    targetX = b.minX + Math.random() * (b.maxX - b.minX);
    targetY = b.minY + Math.random() * (b.maxY - b.minY);
    if (awayFromEdge) {
        targetX = (b.minX + b.maxX) / 2 + (Math.random() - 0.5) * (b.maxX - b.minX) * 0.45;
        targetY = (b.minY + b.maxY) / 2 + (Math.random() - 0.5) * (b.maxY - b.minY) * 0.45;
    } else {
        const spanX = b.maxX - b.minX;
        const spanY = b.maxY - b.minY;
        if (Math.abs(targetX - x) < spanX * 0.35) targetX = x < (b.minX + b.maxX) / 2 ? b.maxX - Math.random() * spanX * 0.25 : b.minX + Math.random() * spanX * 0.25;
        if (Math.abs(targetY - y) < spanY * 0.28) targetY = y < (b.minY + b.maxY) / 2 ? b.maxY - Math.random() * spanY * 0.25 : b.minY + Math.random() * spanY * 0.25;
    }
    roamLeft = 40 + Math.floor(Math.random() * 50);
}
function stepToward(speed) {
    const dx = targetX - x;
    const dy = targetY - y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < 6) return true;
    const wantX = dx / dist;
    const wantY = dy / dist;
    vx = vx * 0.2 + wantX * 0.8;
    vy = vy * 0.2 + wantY * 0.8;
    const mag = Math.sqrt(vx * vx + vy * vy) || 1;
    vx /= mag;
    vy /= mag;
    facing = vx >= 0 ? "right" : "left";
    x += vx * speed;
    y += vy * speed;
    if (!actionMover) setAnim(walkAnim());
    return false;
}
function pickNewAction() {
    const id = catId();
    let total = 0;
    for (let i = 0; i < NEW_ACTIONS.length; i++) total += NEW_ACTIONS[i][3][id] || 1;
    let roll = Math.random() * total;
    for (let i = 0; i < NEW_ACTIONS.length; i++) {
        roll -= NEW_ACTIONS[i][3][id] || 1;
        if (roll <= 0) {
            actionMover = !!NEW_ACTIONS[i][2];
            setAnim(NEW_ACTIONS[i][0], NEW_ACTIONS[i][1]);
            if (actionMover) pickTarget(false);
            return;
        }
    }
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
    if (!boolPref("realVolume") || !boolPref("volumeLick") || panicOn() || fullStop) return;
    const current = readVolume();
    if (current === null) { log("ScreenCat: volume unreadable, skip lick"); return; }
    if (!volumeDirty) volumeSaved = current;
    const next = Math.max(0, current - 0.0625);
    if (writeVolume(next)) {
        if (!volumeDirty) volumeRestoreAt = tickCount + 18;
        volumeDirty = true;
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
    const walking = anim.indexOf("walk") === 0 || hyper();
    const bob = walking ? Math.sin(tickCount / 2.2) * 1.4 : Math.sin(tickCount / 6) * 0.4;
    if (catView) catView.setFrame_([x, y + bob, size, size]);
    if (hatView) hatView.setFrame_([x, y + bob - size * 0.18, size, size * 0.55]);
    if (shadowView) {
        const squash = walking ? 1 + Math.sin(tickCount / 2.2) * 0.06 : 1;
        shadowView.setFrame_([x + size * 0.18, y + size - 8, size * 0.64 * squash, 10]);
        shadowView.setHidden_(!mayShow());
    }
}
function applyImage() {
    const key = catId() + ":" + anim + ":" + (frame % Math.max(1, framesFor(anim).length));
    const img = currentImage();
    if (catView && img && key !== lastImageKey) {
        catView.setImage_(img);
        lastImageKey = key;
    }
    const acc = accessoryId();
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
        let slot = null;
        for (let i = 0; i < particlePool.length; i++) if (particlePool[i].idle) { slot = particlePool[i]; break; }
        if (!slot) {
            if (particlePool.length >= MAX_PARTICLES) return;
            const v = cls("UIImageView").alloc().initWithFrame_([x + catSize() * 0.55, y - 8, 22, 22]);
            v.setUserInteractionEnabled_(false);
            host.addSubview_(v);
            whenGone(v, "setHidden:", 1);
            slot = { view: v, idle: true, life: 0, vy: -1 };
            particlePool.push(slot);
        }
        slot.view.setImage_(img);
        slot.view.setHidden_(false);
        slot.view.setAlpha_(1);
        slot.view.setFrame_([x + catSize() * 0.55, y - 8, 22, 22]);
        slot.idle = false;
        slot.life = 18;
        slot.vy = kind === "zzz" ? -0.6 : -1.1;
        particleViews = particlePool.filter(p => !p.idle);
    } catch (e) { log("ScreenCat particle:", String(e)); }
}
function stepParticles() {
    for (let i = 0; i < particlePool.length; i++) {
        const p = particlePool[i];
        if (p.idle) continue;
        p.life--;
        try {
            const f = p.view.frame();
            p.view.setFrame_([f[0] + 0.3, f[1] + p.vy, f[2], f[3]]);
            p.view.setAlpha_(Math.max(0, p.life / 18));
            if (p.life <= 0) { p.view.setHidden_(true); p.idle = true; }
        } catch (e) { try { p.view.setHidden_(true); } catch (_) {} p.idle = true; }
    }
    particleViews = particlePool.filter(p => !p.idle);
}
function clearParticles() {
    for (let i = 0; i < particlePool.length; i++) {
        try { particlePool[i].view.setHidden_(true); } catch (_) {}
        particlePool[i].idle = true;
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
    if (shadowView) try { shadowView.setHidden_(true); } catch (_) {}
}
function teardown() {
    revertChanges();
    hideOverlay();
    hiddenOnly = false;
    sessionArmed = false;
    if (islandPad) { try { islandPad.removeFromSuperview(); } catch (_) {} islandPad = null; }
    if (hatView) { try { hatView.removeFromSuperview(); } catch (_) {} hatView = null; }
    if (shadowView) { try { shadowView.removeFromSuperview(); } catch (_) {} shadowView = null; }
    for (let i = 0; i < particlePool.length; i++) {
        try { particlePool[i].view.removeFromSuperview(); } catch (_) {}
    }
    particlePool = [];
    clearProps();
    if (catView) { try { catView.removeFromSuperview(); } catch (_) {} catView = null; }
    if (host) { try { host.setHidden_(true); } catch (_) {} host = null; }
    recognizers = [];
    imageCache = {};
    cacheOrder = [];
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
    shadowView = cls("UIImageView").alloc().initWithFrame_([x + 8, y + size - 8, size * 0.64, 10]);
    shadowView.setUserInteractionEnabled_(false);
    const shadowImg = cachedImage("p:shadow", PARTICLES.shadow);
    if (shadowImg) shadowView.setImage_(shadowImg);
    host.addSubview_(shadowView);
    whenGone(shadowView, "setHidden:", 1);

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
    islandPad.setUserInteractionEnabled_(false);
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
    if (roamLeft <= 0) pickTarget(false);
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
    if (shadowView) shadowView.setHidden_(true);
    clearParticles();
    if (!host) makeHost();
    if (islandPad) islandPad.setUserInteractionEnabled_(true);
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
        if (bellyPose()) {
            const pick = BELLY_TOUCH[Math.floor(Math.random() * BELLY_TOUCH.length)];
            setAnim(pick, 16);
            noteAction(pick);
            spawnParticle("heart");
            log("ScreenCat: belly touch", pick);
            return;
        }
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
function homeRestY() {
    const s = screen();
    return Math.max(8, s.h - catSize() - 22);
}
function homeBarRect() {
    try {
        const found = views("SBHomeGrabberView");
        if (found && found.length) {
            const f = found[0].frame();
            if (f && f.length >= 4 && f[2] > 8) {
                signalRead = "grabber";
                return f;
            }
        }
        const pill = views("MTLumaDodgePillView");
        if (pill && pill.length) {
            const f = pill[0].frame();
            if (f && f.length >= 4 && f[2] > 8) {
                signalRead = "pill";
                return f;
            }
        }
    } catch (_) {}
    const s = screen();
    signalRead = "approx";
    return [s.w * 0.5 - 67, s.h - 21, 134, 5];
}
function startFall(protest) {
    carrying = false;
    falling = true;
    fallVy = 1.2;
    dropProtest = !!protest;
    setAnim("fall", 80);
    if (panRec) panRec.setEnabled_(false);
    log("ScreenCat: fall");
}
function onHold(recognizer) {
    if (!mayShow()) return;
    const state = Number(recognizer.state());
    if (state === 1) {
        carrying = true;
        falling = false;
        holdTicks = 0;
        chase = false;
        playMode = false;
        if (panRec) panRec.setEnabled_(true);
        setAnim("struggle", 8);
        mood.annoyance = Math.min(100, mood.annoyance + 8);
        log("ScreenCat: carry");
    } else if (state === 3 || state === 4 || state === 5) {
        if (carrying) {
            const bar = homeBarRect();
            const size = catSize();
            const onBar = y + size > bar[1] - 8 && x + size > bar[0] && x < bar[0] + bar[2];
            startFall(onBar);
        }
    }
}
function onPan(recognizer) {
    if (!host) return;
    try {
        const p = recognizer.locationInView_(host);
        chaseX = Number(p[0]);
        chaseY = Number(p[1]);
    } catch (_) {}
    const state = Number(recognizer.state());
    if (carrying) {
        const size = catSize();
        x = chaseX - size / 2;
        y = chaseY - size / 2;
    } else if (chase && boolPref("chaseFinger")) {
        // Chase stays a separate behavior: a pan after chase has started follows the finger target.
    }
    if ((state === 3 || state === 4) && carrying) {
        const bar = homeBarRect();
        const size = catSize();
        const onBar = y + size > bar[1] - 8 && x + size > bar[0] && x < bar[0] + bar[2];
        startFall(onBar);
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
    const b = playBounds();
    if (kind === "island") {
        const band = topBand();
        targetX = Math.max(b.minX, Math.min(b.maxX, band.x + band.w / 2 - size / 2));
        targetY = b.minY;
    } else {
        targetX = b.minX;
        targetY = Math.max(b.minY, Math.min(b.maxY, s.h * 0.28));
    }
    roamLeft = 80;
    setAnim("lick", 16);
}
function finishMission() {
    if (mission === "island") pulseIsland();
    if (mission === "volume") nudgeVolumeDown();
    mission = null;
    setAnim("happy", 10);
}
function islandHit() {
    const band = topBand();
    const size = catSize();
    return x < band.x + band.w && x + size > band.x && y < band.y + band.h + 8 && y + size > band.y;
}
function bumpIsland() {
    if (tickCount - lastBumpAt < 18) return;
    lastBumpAt = tickCount;
    bumpUntil = tickCount + 10;
    const band = topBand();
    y = Math.max(y, band.y + band.h + 6);
    vy = 1;
    vx = vx >= 0 ? -1 : 1;
    x += vx * 10;
    setAnim("shake_off", 10);
    pulseIsland();
    spawnParticle("spark");
    spawnParticle("spark");
    playAimIsland = 120;
    pickTarget(false);
    targetY = Math.max(targetY, band.y + band.h + 90);
    log("ScreenCat: island bump");
}
function pickPlayAction() {
    const name = PLAY_ACTS[Math.floor(Math.random() * PLAY_ACTS.length)];
    const b = playBounds();
    actionMover = true;
    setAnim(name, 16);
    // Alternate corners so Play Mode crosses the whole screen, not just the middle.
    const corner = tickCount % 4;
    targetX = (corner === 0 || corner === 3) ? b.minX + 4 : b.maxX - 4;
    targetY = (corner === 0 || corner === 1) ? b.minY + 8 : b.maxY - 8;
    roamLeft = 30;
}
function chooseIdle() {
    actionMover = false;
    if (hyper()) {
        pickPlayAction();
        noteAction(anim);
        return;
    }
    if (boolPref("provocation") && mood.boredom > 55 && cooled("provoke") && Math.random() < 0.35) {
        mood.boredom = 10;
        noteAction("provoke");
        startProvoke(Math.random() < 0.5 ? "volume" : "network");
        return;
    }
    if (mood.tired > 70 && cooled("sleep_curl")) {
        mood.tired = 20;
        noteAction("sleep_curl");
        setAnim("sleep_curl", 28);
        return;
    }
    if (mood.curiosity > 60 && cooled("island_jump") && boolPref("islandReact")) {
        mood.curiosity = 20;
        noteAction("island_jump");
        startMission("island");
        return;
    }
    if (boolPref("chaseFinger") && mood.fun > 50 && cooled("chase") && Math.random() < 0.2) {
        chase = true;
        chaseX = x + 40;
        chaseY = y;
        noteAction("chase");
        setAnim("chase", 16);
        return;
    }
    const night = boolPref("nightSleep") && (hourNow() >= 22 || hourNow() < 7);
    if (night) { setAnim(Math.random() < 0.5 ? "sleep_curl" : "sleep", 50); spawnParticle("zzz"); return; }
    const bat = batteryInfo();
    if (boolPref("batteryReact") && bat.level >= 0 && bat.level <= 0.2 && bat.state !== 2) { setAnim("sit", 28); return; }
    if (boolPref("batteryReact") && (bat.state === 2 || bat.state === 3)) { setAnim("charge", 20); spawnParticle("spark"); return; }
    if (boolPref("islandReact") && Math.random() < 0.16) { startMission("island"); return; }
    if (volumeDirty) { pickTarget(false); setAnim(walkAnim()); return; }
    if (boolPref("volumeLick") && Math.random() < 0.12) { startMission("volume"); return; }
    if (anim.indexOf("walk") !== 0) { pickTarget(false); setAnim(walkAnim()); return; }
    if (Math.random() < persona().roam) { pickTarget(false); setAnim(walkAnim()); noteAction(anim); return; }
    if (Math.random() < persona().lie && cooled("loaf")) { setAnim(catId() === "luna" ? "loaf" : "stretch_side", 18); noteAction(anim); return; }
    if (Math.random() < 0.42) {
        const pool = mood.tired > 45 ? BELLY_IDLE : EXT_IDLE;
        const name = pool[Math.floor(Math.random() * pool.length)];
        if (cooled(name)) {
            setAnim(name, 16);
            noteAction(name);
            return;
        }
    }
    pickNewAction();
    if (anim === lastAct) pickNewAction();
    noteAction(anim);
}

function clearProps() {
    for (let i = 0; i < propViews.length; i++) {
        try { propViews[i].removeFromSuperview(); } catch (_) {}
    }
    propViews = [];
    provokeKind = null;
    provokeUntil = 0;
    provokeStep = 0;
}
function addProp(frame) {
    if (!host) return null;
    const v = cls("UIView").alloc().initWithFrame_(frame);
    v.setUserInteractionEnabled_(false);
    v.setBackgroundColor_(cls("UIColor").clearColor());
    try { v.layer().setBorderWidth_(2); v.layer().setCornerRadius_(4); } catch (_) {}
    host.addSubview_(v);
    whenGone(v, "setHidden:", 1);
    propViews.push(v);
    return v;
}
function startProvoke(kind) {
    clearProps();
    provokeKind = kind;
    provokeStep = 0;
    provokeUntil = tickCount + 48;
    const s = screen();
    if (kind === "volume") {
        x = 8;
        y = Math.max(80, s.h * 0.28);
        addProp([6, y - 10, 18, 90]);
        addProp([8, y + 40, 14, 16]);
        setAnim("paw_floor", 20);
        if (boolPref("realVolume")) nudgeVolumeDown();
        log("ScreenCat: volume visual");
    } else {
        x = Math.max(8, s.w - catSize() - 36);
        y = 28;
        addProp([s.w - 54, 14, 28, 12]);
        setAnim("jump", 16);
        log("ScreenCat: network tug");
    }
}
function stepProvoke() {
    if (!provokeKind) return false;
    provokeStep++;
    if (provokeKind === "volume" && propViews[1]) {
        const travel = 20 + Math.round(Math.sin(provokeStep / 3) * 28);
        try { propViews[1].setFrame_([8, y + travel, 14, 16]); } catch (_) {}
        x = 8;
    }
    if (provokeKind === "network" && propViews[0]) {
        const s = screen();
        const stretch = Math.min(46, 28 + provokeStep);
        try { propViews[0].setFrame_([s.w - 54 - (stretch - 28), 14, stretch, 12]); } catch (_) {}
        if (provokeStep === 28) {
            startFall(false);
            mood.fun = Math.min(100, mood.fun + 20);
            playMode = true;
            log("ScreenCat: network snap");
        }
    }
    if (tickCount >= provokeUntil) {
        if (provokeKind === "volume") {
            restoreVolume();
            log("ScreenCat: volume visual restored");
        }
        clearProps();
        if (falling) return true;
        playMode = false;
    }
    return true;
}
function noteAction(name) {
    if (name && name === lastAct && name.indexOf("walk") !== 0) log("ScreenCat: repeated action", name);
    lastAct = name;
    actSerial++;
    actCool[name] = tickCount + 36;
}
function cooled(name) {
    return name !== lastAct && (!actCool[name] || tickCount >= actCool[name]);
}
function updateMood() {
    mood.boredom = Math.min(100, mood.boredom + 0.35);
    mood.tired = Math.min(100, mood.tired + 0.08);
    mood.curiosity = Math.min(100, mood.curiosity + 0.12);
    mood.fun = Math.max(0, mood.fun - 0.05);
    if (carrying) mood.annoyance = Math.min(100, mood.annoyance + 0.8);
    else mood.annoyance = Math.max(0, mood.annoyance - 0.2);
}
function observeHome() {
    const bar = homeBarRect();
    if (grabberY !== null && bar[1] < grabberY - 2) {
        targetX = bar[0];
        targetY = Math.max(8, bar[1] - catSize() + 8);
        setAnim("jump", 12);
        actionMover = true;
        log("ScreenCat: home bar jump");
        if (Math.random() < 0.45) {
            const band = topBand();
            targetX = band.x;
            targetY = band.y + band.h;
        }
    }
    grabberY = bar[1];
    grabberSeen = signalRead !== "approx";
}
function stepCarryOrFall() {
    const size = catSize();
    if (carrying) {
        holdTicks++;
        if (chaseX || chaseY) {
            x = chaseX - size / 2;
            y = chaseY - size / 2;
        }
        if (holdTicks < 16) setAnim("struggle");
        else if (holdTicks < 52) {
            setAnim("bored");
            if (holdTicks === 16) spawnParticle("zzz");
        } else {
            log("ScreenCat: slipped free");
            startFall(false);
        }
        return true;
    }
    if (!falling) return false;
    fallVy += 1.15;
    y += fallVy;
    x += Math.sin(tickCount / 2) * 0.6;
    setAnim(y + size >= homeRestY() - 2 ? "land" : "fall");
    if (y >= homeRestY()) {
        y = homeRestY();
        falling = false;
        fallVy = 0;
        setAnim("land", 10);
        spawnParticle("spark");
        log("ScreenCat: landed on home bar");
        if (dropProtest) {
            dropProtest = false;
            setAnim("hiss", 14);
            spawnParticle("spark");
            log("ScreenCat: home bar protest");
        }
    }
    return true;
}

function tick() {
    if (panicOn()) { fullStopNow("panic"); return; }
    if (fullStop || !boolPref("enabled")) { teardown(); return; }
    if (volumeDirty && tickCount >= volumeRestoreAt) restoreVolume();
    if (tapTimer && tickCount >= tapTimer && catTaps.length) resolveCatTaps();

    if (!mayShow()) {
        hideOverlay();
        if (!host) makeHost();
        if (islandPad) {
            islandPad.setHidden_(false);
            islandPad.setUserInteractionEnabled_(true);
        }
        if (catView) catView.setHidden_(true);
        if (shadowView) shadowView.setHidden_(true);
        return;
    }
    if (!host || !catView) showOverlay();
    catView.setHidden_(false);
    if (islandPad) islandPad.setUserInteractionEnabled_(false);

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

    updateMood();
    observeHome();
    if (stepCarryOrFall()) {
        place();
        applyImage();
        stepParticles();
        stepIslandFx();
        return;
    }
    if (chase && tickCount >= stateUntil && anim === "chase") chase = false;
    if (stepProvoke() && !falling) {
        place();
        applyImage();
        stepParticles();
        return;
    }
    if (falling && stepCarryOrFall()) {
        place();
        applyImage();
        stepParticles();
        return;
    }

    if (hyper()) {
        playAimIsland--;
        if (playAimIsland <= 0) {
            const band = topBand();
            targetX = band.x + band.w / 2 - size / 2;
            targetY = Math.max(4, band.y);
            playAimIsland = 150;
            setAnim("zoomies", 40);
            actionMover = true;
        }
        if (islandHit()) bumpIsland();
    }

    if (chase) {
        const cx = x + size / 2, cy = y + size / 2;
        targetX = chaseX;
        targetY = chaseY;
        vx = chaseX > cx ? 1 : -1;
        vy = chaseY > cy ? 0.6 : -0.6;
        setAnim("chase");
        x += vx * speed * 1.4;
        y += vy * speed * 1.2;
    } else if (mission) {
        const arrived = stepToward(speed);
        setAnim("lick");
        if (arrived || tickCount >= stateUntil) finishMission();
    } else if (tickCount < stateUntil && anim.indexOf("walk") !== 0 && anim !== "chase") {
        if (actionMover || playMode) stepToward(speed * (anim === "zoomies" ? 1.8 : 1.15));
        else if (anim === "jump" || anim === "island_jump" || anim === "box_jump") y -= Math.sin((tickCount % 12) / 12 * Math.PI) * 1.6;
    } else {
        if (playMode && !boolPref("playMode") && tickCount > stateUntil) playMode = false;
        actionMover = false;
        roamLeft--;
        if (hyper()) {
            if (tickCount < bumpUntil) {
                y += 2.4;
                x += vx * speed;
            } else if (stepToward(speed)) {
                playAimIsland = 36;
                pickPlayAction();
            } else if (tickCount >= stateUntil && playAimIsland < 40) {
                pickPlayAction();
            }
        } else if (anim.indexOf("walk") === 0 || playMode) {
            if (stepToward(speed * (playMode ? 1.35 : 1))) chooseIdle();
        } else if (tickCount >= stateUntil) {
            chooseIdle();
        }
    }

    const b = playBounds();
    if (x < b.minX) { x = b.minX; pickTarget(true); }
    if (x > b.maxX) { x = b.maxX; pickTarget(true); }
    if (y < b.minY) { y = b.minY; pickTarget(true); }
    if (y > b.maxY && !falling) { y = b.maxY; pickTarget(true); }
    if (Math.abs(x - lastMoveX) < 0.4 && Math.abs(y - lastMoveY) < 0.4) stuckTicks++;
    else stuckTicks = 0;
    lastMoveX = x;
    lastMoveY = y;
    if (stuckTicks > 28) {
        stuckTicks = 0;
        actionMover = false;
        stateUntil = 0;
        pickTarget(true);
        setAnim(walkAnim());
    }

    if ((anim === "sleep" || anim === "lie") && tickCount % 20 === 0) spawnParticle("zzz");
    if (blinkLeft > 0) blinkLeft--;
    else if (anim.indexOf("walk") === 0 && tickCount % 46 === 0) blinkLeft = 3;
    if (anim.indexOf("walk") === 0 && tickCount % 7 === 0) {
        const dust = particleViews.length;
        spawnParticle("spark");
        if (particleViews.length > dust) {
            const last = particleViews[particleViews.length - 1];
            try { last.view.setFrame_([x + catSize() * 0.35, y + catSize() - 16, 14, 14]); last.vy = -0.2; last.life = 8; } catch (_) {}
        }
    }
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
        if (islandPad) {
            islandPad.setHidden_(false);
            islandPad.setUserInteractionEnabled_(true);
        }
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
    if (boolPref("playMode")) { playMode = true; stateUntil = 0; mission = null; }
    else playMode = false;
    if (boolPref("arabic")) log("ScreenCat: Arabic labels are bilingual in jinsb settings");
    imageCache = {};
    cacheOrder = [];
    lastImageKey = "";
    imageBroken = false;
    imageErrorLogged = false;
    sync();
});
onSwitch(on => { if (!on) { revertChanges(); teardown(); } else sync(); });

if (boolPref("resumeAfterInject") && boolPref("enabled") && !panicOn()) sessionArmed = true;
sync();
log("ScreenCat", VERSION, "ready on", device.model, device.system, screen().w + "x" + screen().h);
