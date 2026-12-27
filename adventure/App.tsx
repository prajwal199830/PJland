import { useEffect, useRef, useState, useCallback } from "react";
import {
  Play, Pause, Volume2, VolumeX, Key, ArrowUp, ArrowDown, Zap,
  RotateCcw, Trophy, Lock, LockOpen, Timer, Waves, Shell, Wind,
} from "lucide-react";

/* ============================== types ============================== */
type V3 = { x: number; y: number; z: number };
type RGB = [number, number, number];
type Mode = "start" | "playing" | "paused" | "over" | "win";

interface DiveRecord { id: string; value: { result: string; seconds: number; pearls: number; keys: number; when: string } }

const KEYS_POS: (V3 & { name: string; story: string })[] = [
  { x: -38, y: 6, z: -28, name: "Key of Tides", story: "The Key of Tides hums. Somewhere west, a drowned bell tolls once." },
  { x: 40, y: 11, z: -6, name: "Key of Coral", story: "The Key of Coral is warm. The reef itself seems to bow as you pass." },
  { x: 16, y: 4, z: 36, name: "Key of the Deep", story: "The Key of the Deep. Three keys. The temple gate is waiting, north." },
];
const PEARLS_POS: V3[] = [
  { x: -14, y: 3, z: 22 }, { x: 10, y: 5, z: 14 }, { x: -26, y: 4, z: 2 },
  { x: 24, y: 3, z: -20 }, { x: -8, y: 7, z: -16 }, { x: 34, y: 4, z: 24 },
  { x: -44, y: 5, z: 14 }, { x: 6, y: 3, z: -36 }, { x: -20, y: 9, z: -40 },
  { x: 46, y: 6, z: -34 },
];
const VENTS: V3[] = [
  { x: -18, y: 1, z: 34 }, { x: 28, y: 1, z: 6 }, { x: -30, y: 1, z: -12 },
  { x: 14, y: 1, z: -28 }, { x: -6, y: 1, z: -44 },
];
const GATE: V3 = { x: 0, y: 8, z: -52 };

/* deterministic scatter */
function seeded(n: number) { let s = n; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
const rnd = seeded(1234567);
const CORALS = Array.from({ length: 90 }, () => ({
  x: (rnd() - 0.5) * 116, z: (rnd() - 0.5) * 116, s: 0.7 + rnd() * 1.6,
  c: [[255, 122, 102], [255, 159, 67], [196, 113, 237], [255, 107, 157], [62, 207, 154]][Math.floor(rnd() * 5)] as RGB,
  seed: rnd() * 10,
})).filter((c) => Math.abs(c.x) > 7 || c.z > -44);
const ROCKS = Array.from({ length: 70 }, () => ({
  x: (rnd() - 0.5) * 120, z: (rnd() - 0.5) * 120, s: 0.8 + rnd() * 2.6, seed: rnd() * 10,
})).filter((r) => Math.abs(r.x) > 6 || r.z > -44);
const WEED = Array.from({ length: 80 }, () => ({
  x: (rnd() - 0.5) * 118, z: (rnd() - 0.5) * 118, h: 2.5 + rnd() * 4, seed: rnd() * 10,
}));
const PILLARS: V3[] = [];
[[-38, -28], [40, -6], [16, 36]].forEach(([cx, cz]) => {
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    PILLARS.push({ x: cx + Math.cos(a) * 8, y: 0, z: cz + Math.sin(a) * 8 });
  }
});
[[-16, -34], [16, -34], [-16, -20], [16, -20], [-24, 18], [26, 30], [-34, 34]].forEach(([x, z]) => PILLARS.push({ x, y: 0, z }));
const HOUSES = [
  { x: 34, z: 14, ry: 0 }, { x: 46, z: 2, ry: 0 }, { x: -44, z: -6, ry: 0 },
  { x: -30, z: 22, ry: 0 }, { x: 30, z: -38, ry: 0 }, { x: -46, z: -38, ry: 0 },
  { x: 44, z: 38, ry: 0 }, { x: -12, z: 46, ry: 0 },
];
const STATUES = [
  { x: -12, z: -44 }, { x: 12, z: -44 }, { x: 8, z: 30 }, { x: 24, z: 42 }, { x: -46, z: -20 },
];

interface Hazard { kind: "jelly" | "shark"; cx: number; cz: number; r: number; y: number; speed: number; phase: number; pos: V3; dir: number }
function makeHazards(): Hazard[] {
  return [
    { kind: "jelly", cx: -22, cz: -2, r: 9, y: 8, speed: 0.35, phase: 0, pos: { x: 0, y: 8, z: 0 }, dir: 1 },
    { kind: "jelly", cx: 22, cz: 18, r: 10, y: 7, speed: -0.3, phase: 2, pos: { x: 0, y: 7, z: 0 }, dir: 1 },
    { kind: "jelly", cx: -4, cz: -30, r: 8, y: 9, speed: 0.4, phase: 4, pos: { x: 0, y: 9, z: 0 }, dir: 1 },
    { kind: "jelly", cx: 38, cz: -26, r: 7, y: 10, speed: -0.38, phase: 1, pos: { x: 0, y: 10, z: 0 }, dir: 1 },
    { kind: "shark", cx: 0, cz: 2, r: 26, y: 10, speed: 0.22, phase: 0, pos: { x: 0, y: 10, z: 0 }, dir: 1 },
    { kind: "shark", cx: -8, cz: -38, r: 20, y: 12, speed: -0.18, phase: 3, pos: { x: 0, y: 12, z: 0 }, dir: 1 },
  ];
}

interface Game {
  player: V3; vel: V3; camYaw: number; camPitch: number; face: number; lean: number;
  oxygen: number; keys: boolean[]; pearls: boolean[]; time: number;
  gateOpen: number; unlocked: boolean; invuln: number; hurt: number;
  hazards: Hazard[]; bubbles: { p: V3; s: number; v: number }[];
  ventFx: { p: V3; life: number }[]; saved: boolean; lockMsgAt: number; bob: number;
}
function freshGame(): Game {
  return {
    player: { x: 0, y: 8, z: 44 }, vel: { x: 0, y: 0, z: 0 },
    camYaw: 0, camPitch: 0.12, face: 0, lean: 0,
    oxygen: 100, keys: [false, false, false], pearls: PEARLS_POS.map(() => false),
    time: 0, gateOpen: 0, unlocked: false, invuln: 0, hurt: 0,
    hazards: makeHazards(),
    bubbles: Array.from({ length: 130 }, () => ({
      p: { x: (Math.random() - 0.5) * 110, y: Math.random() * 26, z: (Math.random() - 0.5) * 110 },
      s: 0.06 + Math.random() * 0.22, v: 0.7 + Math.random() * 1.4,
    })),
    ventFx: [], saved: false, lockMsgAt: -99, bob: 0,
  };
}

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const dist3 = (a: V3, b: V3) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

/* ============================== records ============================== */
async function api(action: string, args: Record<string, unknown>) {
  const res = await fetch("actions", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ action, args }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.error) throw new Error(json.error || `HTTP ${res.status}`);
  return json.data;
}

/* ============================== app ============================== */
export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const G = useRef<Game>(freshGame());
  const keysDown = useRef<Set<string>>(new Set());
  const joy = useRef({ x: 0, y: 0, active: false });
  const hold = useRef({ up: false, down: false, sprint: false });
  const drag = useRef<{ id: number; x: number; y: number } | null>(null);
  const audioRef = useRef<AudioContext | null>(null);
  const toastTimer = useRef<number>(0);

  const [mode, setMode] = useState<Mode>("start");
  const modeRef = useRef<Mode>("start");
  const [muted, setMuted] = useState(false);
  const mutedRef = useRef(false);
  const [toast, setToast] = useState<string | null>(null);
  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0 });
  const [dives, setDives] = useState<DiveRecord[]>([]);
  const [hud, setHud] = useState({
    oxygen: 100, keys: 0, pearls: 0, depth: 14, time: 0, compass: 0,
    targetLabel: "Ancient Key", targetDist: 0, nearGate: false, canUnlock: false,
    nearVent: false, hurt: 0, sprinting: false,
  });

  const setModeBoth = (m: Mode) => { modeRef.current = m; setMode(m); };

  const showToast = useCallback((msg: string, ms = 4200) => {
    setToast(msg);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), ms);
  }, []);

  /* ---------- audio ---------- */
  const beep = useCallback((freq: number, dur = 0.15, type: OscillatorType = "sine", vol = 0.12, slide = 0, delay = 0) => {
    if (mutedRef.current) return;
    try {
      if (!audioRef.current) audioRef.current = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      const ctx = audioRef.current;
      if (ctx.state === "suspended") void ctx.resume();
      const t = ctx.currentTime + delay;
      const o = ctx.createOscillator(); const g = ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur + 0.02);
    } catch { /* audio unavailable */ }
  }, []);
  const sfx = useRef({
    key: () => { beep(880, 0.18, "triangle", 0.14); beep(1318, 0.3, "triangle", 0.14, 0, 0.12); beep(1760, 0.45, "sine", 0.1, 0, 0.26); },
    pearl: () => beep(1568, 0.14, "sine", 0.1, 500),
    hurt: () => beep(160, 0.3, "sawtooth", 0.14, -90),
    unlock: () => { beep(392, 0.4, "triangle", 0.15); beep(523, 0.4, "triangle", 0.15, 0, 0.2); beep(784, 0.7, "triangle", 0.16, 0, 0.42); beep(90, 1.1, "sine", 0.18, -30, 0.1); },
    locked: () => { beep(220, 0.18, "square", 0.06); beep(185, 0.25, "square", 0.06, 0, 0.16); },
    win: () => [523, 659, 784, 1047, 1319].forEach((f, i) => beep(f, 0.5, "triangle", 0.14, 0, i * 0.16)),
    over: () => [440, 349, 262, 196].forEach((f, i) => beep(f, 0.55, "sine", 0.13, -40, i * 0.28)),
    bubble: () => beep(500 + Math.random() * 500, 0.09, "sine", 0.025, 350),
    warn: () => beep(1047, 0.12, "square", 0.05),
  });

  /* ---------- records ---------- */
  const loadDives = useCallback(async () => {
    try {
      const data = await api("records.list", { collection: "dives" });
      const recs = (data.records || []) as DiveRecord[];
      recs.sort((a, b) => {
        if (a.value.result !== b.value.result) return a.value.result === "escaped" ? -1 : 1;
        return a.value.seconds - b.value.seconds;
      });
      setDives(recs.slice(0, 8));
    } catch { /* offline preview: hall stays empty */ }
  }, []);
  useEffect(() => { void loadDives(); }, [loadDives]);

  const saveDive = useCallback(async (result: string) => {
    const g = G.current;
    if (g.saved) return; g.saved = true;
    try {
      await api("records.create", {
        collection: "dives",
        value: {
          result, seconds: Math.round(g.time),
          pearls: g.pearls.filter(Boolean).length,
          keys: g.keys.filter(Boolean).length,
          when: new Date().toISOString().slice(0, 10),
        },
      });
      void loadDives();
    } catch { /* not saved; no fake success shown */ }
  }, [loadDives]);

  const endGame = useCallback((won: boolean) => {
    setModeBoth(won ? "win" : "over");
    if (won) sfx.current.win(); else sfx.current.over();
    void saveDive(won ? "escaped" : "lost");
  }, [saveDive]);
  const endRef = useRef(endGame); endRef.current = endGame;
  const toastRef = useRef(showToast); toastRef.current = showToast;

  const startGame = () => {
    G.current = freshGame();
    keysDown.current.clear();
    setModeBoth("playing");
    beep(660, 0.2, "triangle", 0.1); beep(990, 0.3, "triangle", 0.1, 0, 0.14);
    showToast("Five hundred years ago this kingdom sang. Find its 3 ancient keys — follow the compass.", 5200);
  };

  const tryUnlock = useCallback(() => {
    const g = G.current;
    if (modeRef.current !== "playing" || g.unlocked) return;
    if (dist3(g.player, GATE) > 11) return;
    if (g.keys.every(Boolean)) {
      g.unlocked = true;
      sfx.current.unlock();
      toastRef.current("The three keys turn as one. Stone grinds on stone — swim through the light!", 5200);
    } else {
      sfx.current.locked();
      toastRef.current(`Sealed. The gate wants ${3 - g.keys.filter(Boolean).length} more ancient key${3 - g.keys.filter(Boolean).length > 1 ? "s" : ""}.`, 3600);
    }
  }, []);
  const unlockRef = useRef(tryUnlock); unlockRef.current = tryUnlock;

  /* ---------- keyboard ---------- */
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
      keysDown.current.add(k);
      if (k === "f") unlockRef.current();
      if (k === "p" || k === "escape") {
        if (modeRef.current === "playing") setModeBoth("paused");
        else if (modeRef.current === "paused") setModeBoth("playing");
      }
      if (k === "m") { mutedRef.current = !mutedRef.current; setMuted(mutedRef.current); }
    };
    const up = (e: KeyboardEvent) => keysDown.current.delete(e.key.toLowerCase());
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); };
  }, []);

  /* ============================== main loop + render ============================== */
  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    let raf = 0; let last = performance.now(); let frame = 0; let warnAt = 0;

    const resize = () => {
      const dpr = Math.min(1.6, window.devicePixelRatio || 1);
      canvas.width = canvas.clientWidth * dpr;
      canvas.height = canvas.clientHeight * dpr;
    };
    resize();
    window.addEventListener("resize", resize);

    const FOG: RGB = [7, 44, 70];
    const fogMix = (c: RGB, z: number, shade = 1): string => {
      const f = 1 - Math.exp(-z * 0.016);
      const r = Math.round((c[0] * shade) * (1 - f) + FOG[0] * f);
      const g = Math.round((c[1] * shade) * (1 - f) + FOG[1] * f);
      const b = Math.round((c[2] * shade) * (1 - f) + FOG[2] * f);
      return `rgb(${r},${g},${b})`;
    };

    const step = (now: number) => {
      raf = requestAnimationFrame(step);
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      frame++;
      const g = G.current;
      const mode = modeRef.current;
      const t = now / 1000;

      /* ----- update ----- */
      let sprinting = false;
      if (mode === "playing") {
        g.time += dt;
        const kd = keysDown.current;
        let ix = 0, iz = 0, iy = 0;
        if (kd.has("w") || kd.has("arrowup")) iz += 1;
        if (kd.has("s") || kd.has("arrowdown")) iz -= 1;
        if (kd.has("a") || kd.has("arrowleft")) ix -= 1;
        if (kd.has("d") || kd.has("arrowright")) ix += 1;
        if (kd.has(" ")) iy += 1;
        if (kd.has("c")) iy -= 1;
        if (joy.current.active) { ix += joy.current.x; iz -= joy.current.y; }
        if (hold.current.up) iy += 1;
        if (hold.current.down) iy -= 1;
        sprinting = (kd.has("e") || kd.has("shift") || hold.current.sprint) && (ix !== 0 || iz !== 0 || iy !== 0);
        const speed = sprinting ? 10.5 : 6;
        const sin = Math.sin(g.camYaw), cos = Math.cos(g.camYaw);
        // forward = (sin,-cos), right = (cos,sin)
        let mx = sin * iz + cos * ix;
        let mz = -cos * iz + sin * ix;
        const ml = Math.hypot(mx, mz);
        if (ml > 1) { mx /= ml; mz /= ml; }
        const accel = 5;
        g.vel.x += (mx * speed - g.vel.x) * Math.min(1, accel * dt);
        g.vel.z += (mz * speed - g.vel.z) * Math.min(1, accel * dt);
        g.vel.y += (iy * 5.2 - g.vel.y) * Math.min(1, accel * dt);
        g.player.x += g.vel.x * dt;
        g.player.y += g.vel.y * dt;
        g.player.z += g.vel.z * dt;
        g.bob += dt * (2 + Math.hypot(g.vel.x, g.vel.z) * 0.7);
        if (ml > 0.1) {
          const targetFace = Math.atan2(mx, -mz);
          let d = targetFace - g.face;
          while (d > Math.PI) d -= Math.PI * 2;
          while (d < -Math.PI) d += Math.PI * 2;
          g.face += d * Math.min(1, 8 * dt);
        }
        g.lean += ((ix * 0.35) - g.lean) * Math.min(1, 6 * dt);

        // bounds + collisions
        g.player.x = Math.max(-58, Math.min(58, g.player.x));
        g.player.z = Math.max(-58, Math.min(58, g.player.z));
        g.player.y = Math.max(1.4, Math.min(24, g.player.y));
        const blockers: { x: number; z: number; r: number }[] = [
          ...PILLARS.map((p) => ({ x: p.x, z: p.z, r: 1.6 })),
          ...HOUSES.map((h) => ({ x: h.x, z: h.z, r: 5.2 })),
          ...STATUES.map((s) => ({ x: s.x, z: s.z, r: 2.2 })),
        ];
        for (const b of blockers) {
          const dx = g.player.x - b.x, dz = g.player.z - b.z;
          const d = Math.hypot(dx, dz);
          if (d < b.r && d > 0.001 && g.player.y < 13) {
            g.player.x = b.x + (dx / d) * b.r;
            g.player.z = b.z + (dz / d) * b.r;
          }
        }
        // temple wall: z=-50 line, gate opening |x|<3.6 when unlocked
        if (g.player.z < -49.4 && g.player.y < 17) {
          const throughGate = g.unlocked && g.gateOpen > 0.6 && Math.abs(g.player.x) < 3.4;
          if (!throughGate && g.player.z > -54) g.player.z = -49.4;
        }
        if (g.unlocked) g.gateOpen = Math.min(1, g.gateOpen + dt * 0.45);
        if (g.unlocked && g.player.z < -54.5 && Math.abs(g.player.x) < 5) { endRef.current(true); }

        // oxygen
        g.oxygen -= dt * (sprinting ? 1.55 : 0.62);
        let nearVent = false;
        for (const v of VENTS) {
          if (dist3(g.player, { x: v.x, y: g.player.y, z: v.z }) < 3.6 && g.player.y < 12) {
            nearVent = true;
            if (g.oxygen < 100) {
              g.oxygen = Math.min(100, g.oxygen + dt * 26);
              if (frame % 5 === 0) g.ventFx.push({ p: { x: g.player.x + (Math.random() - 0.5), y: g.player.y - 1, z: g.player.z + (Math.random() - 0.5) }, life: 1 });
              if (frame % 22 === 0) sfx.current.bubble();
            }
          }
        }
        (g as Game & { nearVent?: boolean }).nearVent = nearVent;
        if (g.oxygen < 30 && g.oxygen > 0 && t - warnAt > 2.4) { warnAt = t; sfx.current.warn(); }
        if (g.oxygen <= 0) { g.oxygen = 0; endRef.current(false); }

        // collectibles
        KEYS_POS.forEach((k, i) => {
          if (!g.keys[i] && dist3(g.player, k) < 3) {
            g.keys[i] = true; sfx.current.key();
            toastRef.current(`${k.name} claimed (${g.keys.filter(Boolean).length}/3). ${k.story}`, 5600);
          }
        });
        PEARLS_POS.forEach((p, i) => {
          if (!g.pearls[i] && dist3(g.player, p) < 2.4) {
            g.pearls[i] = true; sfx.current.pearl();
            toastRef.current(`Pearl gathered — ${g.pearls.filter(Boolean).length} of 10. The old kingdom still pays its divers.`, 2600);
          }
        });

        // hazards
        g.invuln = Math.max(0, g.invuln - dt);
        g.hurt = Math.max(0, g.hurt - dt * 1.6);
        for (const h of g.hazards) {
          const a = h.phase + t * h.speed;
          const nx = h.cx + Math.cos(a) * h.r, nz = h.cz + Math.sin(a) * h.r;
          h.dir = nx >= h.pos.x ? 1 : -1;
          h.pos.x = nx; h.pos.z = nz;
          h.pos.y = h.y + Math.sin(t * 1.3 + h.phase) * 1.4;
          if (g.invuln <= 0 && dist3(g.player, h.pos) < (h.kind === "shark" ? 3.2 : 2.6)) {
            g.oxygen = Math.max(0, g.oxygen - 12);
            g.invuln = 2; g.hurt = 1; sfx.current.hurt();
            const dx = g.player.x - h.pos.x, dz = g.player.z - h.pos.z;
            const d = Math.max(0.4, Math.hypot(dx, dz));
            g.vel.x += (dx / d) * 11; g.vel.z += (dz / d) * 11; g.vel.y += 3;
            toastRef.current(h.kind === "shark" ? "A shark clips your tank — oxygen venting!" : "Jellyfish sting! Your regulator sputters.", 3000);
          }
        }

        // locked-gate hint
        if (!g.unlocked && dist3(g.player, GATE) < 12 && g.time - g.lockMsgAt > 9) {
          g.lockMsgAt = g.time;
          if (g.keys.every(Boolean)) toastRef.current("Three keys, one gate. Press F or tap Unlock.", 4200);
          else { sfx.current.locked(); toastRef.current(`The temple gate is sealed. ${g.keys.filter(Boolean).length} of 3 ancient keys found.`, 4200); }
        }
        if (frame % 90 === 0 && Math.random() < 0.6) sfx.current.bubble();
      } else if (mode === "start") {
        g.camYaw = Math.sin(t * 0.07) * 0.55;
        g.player.y = 8 + Math.sin(t * 0.8) * 0.5;
        for (const h of g.hazards) {
          const a = h.phase + t * h.speed;
          h.pos.x = h.cx + Math.cos(a) * h.r; h.pos.z = h.cz + Math.sin(a) * h.r;
          h.pos.y = h.y + Math.sin(t * 1.3 + h.phase) * 1.4;
        }
      }
      // ambient bubbles always drift
      for (const b of g.bubbles) {
        b.p.y += b.v * dt; b.p.x += Math.sin(t * 2 + b.p.z) * dt * 0.3;
        if (b.p.y > 27) { b.p.y = 0.5; b.p.x = g.player.x + (Math.random() - 0.5) * 90; b.p.z = g.player.z + (Math.random() - 0.5) * 90; }
      }
      g.ventFx = g.ventFx.filter((f) => (f.life -= dt * 0.8) > 0);
      g.ventFx.forEach((f) => { f.p.y += dt * 3; });

      /* ----- HUD sync ----- */
      if (frame % 5 === 0) {
        const remaining = KEYS_POS.filter((_, i) => !g.keys[i]);
        const target = remaining.length
          ? remaining.reduce((a, b) => (dist3(g.player, a) < dist3(g.player, b) ? a : b))
          : GATE;
        const targetYaw = Math.atan2(target.x - g.player.x, -(target.z - g.player.z));
        setHud({
          oxygen: Math.max(0, g.oxygen), keys: g.keys.filter(Boolean).length,
          pearls: g.pearls.filter(Boolean).length,
          depth: Math.round(((26 - g.player.y) / 26) * 42),
          time: g.time, compass: ((targetYaw - g.camYaw) * 180) / Math.PI,
          targetLabel: remaining.length ? "Nearest ancient key" : "Temple gate",
          targetDist: Math.round(dist3(g.player, target)),
          nearGate: dist3(g.player, GATE) < 12,
          canUnlock: !g.unlocked && g.keys.every(Boolean) && dist3(g.player, GATE) < 12,
          nearVent: !!(g as Game & { nearVent?: boolean }).nearVent,
          hurt: g.hurt, sprinting,
        });
      }

      /* ================= render ================= */
      const W = canvas.width, H = canvas.height;
      if (!W || !H) return;
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, "#14648c"); grad.addColorStop(0.45, "#0a4468"); grad.addColorStop(1, "#041e33");
      ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
      // god rays
      ctx.save(); ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < 6; i++) {
        const rx = W * (0.12 + i * 0.16) + Math.sin(t * 0.25 + i * 1.7) * W * 0.03;
        const rg = ctx.createLinearGradient(rx, 0, rx + W * 0.1, H * 0.85);
        rg.addColorStop(0, "rgba(170,230,255,0.13)"); rg.addColorStop(1, "rgba(170,230,255,0)");
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.moveTo(rx, 0); ctx.lineTo(rx + W * 0.045, 0); ctx.lineTo(rx + W * 0.16, H * 0.85); ctx.lineTo(rx + W * 0.02, H * 0.85);
        ctx.closePath(); ctx.fill();
      }
      ctx.restore();

      // camera
      const fwdH = { x: Math.sin(g.camYaw), z: -Math.cos(g.camYaw) };
      const cam: V3 = {
        x: g.player.x - fwdH.x * 12.5,
        y: Math.max(1.6, Math.min(29, g.player.y + 4.6 + g.camPitch * 9)),
        z: g.player.z - fwdH.z * 12.5,
      };
      const look: V3 = { x: g.player.x + fwdH.x * 7, y: g.player.y + 0.6 - g.camPitch * 4, z: g.player.z + fwdH.z * 7 };
      let fv = { x: look.x - cam.x, y: look.y - cam.y, z: look.z - cam.z };
      const fl = Math.hypot(fv.x, fv.y, fv.z); fv = { x: fv.x / fl, y: fv.y / fl, z: fv.z / fl };
      let rv = { x: fv.z * 0 - fv.y * 0 + 0, y: 0, z: 0 };
      // right = normalize(cross(fv, up(0,1,0))) = ( -fv.z? ) compute properly:
      rv = { x: fv.y * 0 - fv.z * 1, y: fv.z * 0 - fv.x * 0, z: fv.x * 1 - fv.y * 0 };
      // cross(fv,up) = (fv.y*0 - fv.z*1, fv.z*0 - fv.x*0, fv.x*1 - fv.y*0) = (-fv.z,0,fv.x) -> that's LEFT when fv=-z gives (1,0,0)? fv=(0,0,-1): (-(-1),0,0)=(1,0,0) right. good.
      const rl = Math.hypot(rv.x, rv.y, rv.z) || 1; rv = { x: rv.x / rl, y: rv.y / rl, z: rv.z / rl };
      const uv = {
        x: rv.y * fv.z - rv.z * fv.y,
        y: rv.z * fv.x - rv.x * fv.z,
        z: rv.x * fv.y - rv.y * fv.x,
      };
      const focal = H * 0.95;
      const proj = (p: V3) => {
        const dx = p.x - cam.x, dy = p.y - cam.y, dz = p.z - cam.z;
        const cz = dx * fv.x + dy * fv.y + dz * fv.z;
        const cx2 = dx * rv.x + dy * rv.y + dz * rv.z;
        const cy2 = dx * uv.x + dy * uv.y + dz * uv.z;
        return { x: W / 2 + (cx2 / Math.max(0.1, cz)) * focal, y: H / 2 - (cy2 / Math.max(0.1, cz)) * focal, z: cz, s: focal / Math.max(0.1, cz) };
      };

      type Item = { z: number; draw: () => void };
      const items: Item[] = [];
      const poly = (pts: V3[], color: RGB, shade = 1, alpha = 1) => {
        const ps = pts.map(proj);
        if (ps.some((p) => p.z < 0.6)) return;
        const z = ps.reduce((a, p) => a + p.z, 0) / ps.length;
        if (z > 150) return;
        items.push({
          z, draw: () => {
            ctx.globalAlpha = alpha;
            ctx.fillStyle = fogMix(color, z, shade);
            ctx.beginPath();
            ps.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
            ctx.closePath(); ctx.fill();
            ctx.globalAlpha = 1;
          },
        });
      };
      const billboard = (p: V3, draw: (x: number, y: number, s: number, z: number) => void) => {
        const pr = proj(p);
        if (pr.z < 0.6 || pr.z > 150) return;
        items.push({ z: pr.z, draw: () => draw(pr.x, pr.y, pr.s, pr.z) });
      };
      const box = (cx: number, cy: number, cz: number, w: number, h: number, d: number, color: RGB) => {
        const x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - h / 2, y1 = cy + h / 2, z0 = cz - d / 2, z1 = cz + d / 2;
        poly([{ x: x0, y: y1, z: z0 }, { x: x1, y: y1, z: z0 }, { x: x1, y: y1, z: z1 }, { x: x0, y: y1, z: z1 }], color, 1.18); // top
        poly([{ x: x0, y: y0, z: z1 }, { x: x1, y: y0, z: z1 }, { x: x1, y: y1, z: z1 }, { x: x0, y: y1, z: z1 }], color, 0.95); // south
        poly([{ x: x1, y: y0, z: z0 }, { x: x0, y: y0, z: z0 }, { x: x0, y: y1, z: z0 }, { x: x1, y: y1, z: z0 }], color, 0.8); // north
        poly([{ x: x0, y: y0, z: z0 }, { x: x0, y: y0, z: z1 }, { x: x0, y: y1, z: z1 }, { x: x0, y: y1, z: z0 }], color, 0.68); // west
        poly([{ x: x1, y: y0, z: z1 }, { x: x1, y: y0, z: z0 }, { x: x1, y: y1, z: z0 }, { x: x1, y: y1, z: z1 }], color, 0.86); // east
      };

      const SAND: RGB = [148, 138, 102], STONE: RGB = [122, 128, 124], STONE_D: RGB = [92, 102, 100];
      const MARBLE: RGB = [176, 180, 168], GOLD: RGB = [242, 193, 78];

      // seabed tiles
      for (let gx = -6; gx < 6; gx++) for (let gz = -6; gz < 6; gz++) {
        const x = gx * 11, z = gz * 11;
        const checker = (gx + gz) % 2 === 0;
        poly(
          [{ x, y: 0, z }, { x: x + 11, y: 0, z }, { x: x + 11, y: 0, z: z + 11 }, { x, y: 0, z: z + 11 }],
          checker ? SAND : [132, 124, 94], 0.9,
        );
      }
      // central avenue to temple
      poly([{ x: -4.5, y: 0.06, z: 50 }, { x: 4.5, y: 0.06, z: 50 }, { x: 4.5, y: 0.06, z: -50 }, { x: -4.5, y: 0.06, z: -50 }], [168, 158, 122], 1);
      for (let i = 0; i < 12; i++) {
        const z = 46 - i * 8;
        poly([{ x: -4.5, y: 0.1, z }, { x: 4.5, y: 0.1, z }, { x: 4.5, y: 0.1, z: z - 0.5 }, { x: -4.5, y: 0.1, z: z - 0.5 }], GOLD, 0.75);
      }

      // ruins: pillars (some broken)
      PILLARS.forEach((p, i) => {
        const hgt = i % 4 === 3 ? 5.5 : 11 + (i % 3) * 1.6;
        box(p.x, 0.6, p.z, 3, 1.2, 3, STONE_D);
        box(p.x, hgt / 2 + 1, p.z, 1.9, hgt, 1.9, i % 5 === 0 ? MARBLE : STONE);
        if (i % 4 !== 3) box(p.x, hgt + 1.5, p.z, 2.9, 1, 2.9, STONE_D);
        else box(p.x + 2.6, 0.8, p.z + 1, 3.4, 1.5, 1.8, STONE); // fallen chunk
      });
      // key shrines: glowing plinth under each key
      KEYS_POS.forEach((k, i) => {
        if (g.keys[i]) return;
        box(k.x, k.y - 3.4, k.z, 3.2, 1, 3.2, STONE_D);
        box(k.x, k.y - 4.6, k.z, 2, 1.6, 2, STONE);
      });
      // houses
      HOUSES.forEach((h, i) => {
        box(h.x, 3.4, h.z, 8, 6.8, 7, i % 2 ? [150, 138, 116] : [138, 128, 110]);
        // roof prism
        poly([{ x: h.x - 4.6, y: 6.8, z: h.z - 4 }, { x: h.x + 4.6, y: 6.8, z: h.z - 4 }, { x: h.x, y: 10.4, z: h.z - 4 }], [116, 84, 70], 0.85);
        poly([{ x: h.x + 4.6, y: 6.8, z: h.z + 4 }, { x: h.x - 4.6, y: 6.8, z: h.z + 4 }, { x: h.x, y: 10.4, z: h.z + 4 }], [128, 94, 78], 1);
        poly([{ x: h.x - 4.6, y: 6.8, z: h.z + 4 }, { x: h.x, y: 10.4, z: h.z + 4 }, { x: h.x, y: 10.4, z: h.z - 4 }, { x: h.x - 4.6, y: 6.8, z: h.z - 4 }], [104, 74, 62], 0.75);
        poly([{ x: h.x, y: 10.4, z: h.z + 4 }, { x: h.x + 4.6, y: 6.8, z: h.z + 4 }, { x: h.x + 4.6, y: 6.8, z: h.z - 4 }, { x: h.x, y: 10.4, z: h.z - 4 }], [140, 102, 84], 1.05);
        // glowing windows + door on south face
        const wz = h.z + 3.53;
        poly([{ x: h.x - 2.6, y: 3.4, z: wz }, { x: h.x - 1.2, y: 3.4, z: wz }, { x: h.x - 1.2, y: 5.2, z: wz }, { x: h.x - 2.6, y: 5.2, z: wz }], [255, 205, 110], 1.1);
        poly([{ x: h.x + 1.4, y: 3.4, z: wz }, { x: h.x + 2.8, y: 3.4, z: wz }, { x: h.x + 2.8, y: 5.2, z: wz }, { x: h.x + 1.4, y: 5.2, z: wz }], [255, 205, 110], 1.1);
        poly([{ x: h.x - 0.8, y: 0, z: wz }, { x: h.x + 0.8, y: 0, z: wz }, { x: h.x + 0.8, y: 3, z: wz }, { x: h.x - 0.8, y: 3, z: wz }], [70, 52, 44], 1);
      });
      // statues
      STATUES.forEach((s, i) => {
        box(s.x, 1, s.z, 3.4, 2, 3.4, STONE_D);
        box(s.x, 5.4, s.z, 2, 7, 1.6, MARBLE); // torso robe
        box(s.x, 8.6, s.z, 2.6, 1.4, 1.7, MARBLE); // shoulders
        if (i % 2 === 0) box(s.x + 2, 7.6, s.z, 2.4, 0.9, 0.9, MARBLE); // arm
        billboard({ x: s.x, y: 10.2, z: s.z }, (x, y, sc, z) => {
          ctx.fillStyle = fogMix(MARBLE, z, 1.05);
          ctx.beginPath(); ctx.arc(x, y, 0.85 * sc, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = fogMix(GOLD, z, 0.9);
          ctx.fillRect(x - 0.85 * sc, y - 1.15 * sc, 1.7 * sc, 0.32 * sc); // crown band
        });
      });

      /* ----- temple ----- */
      box(0, 0.5, -46, 30, 1, 8, STONE_D); // steps
      box(0, 1.2, -48, 26, 1, 6, STONE);
      box(-11.5, 9, -52, 15, 18, 3, MARBLE); // left wall
      box(11.5, 9, -52, 15, 18, 3, MARBLE); // right wall
      box(0, 19.5, -52, 38, 3.4, 4, STONE); // lintel
      poly([{ x: -19, y: 21.2, z: -50 }, { x: 19, y: 21.2, z: -50 }, { x: 0, y: 27, z: -50 }], MARBLE, 1.05); // pediment
      poly([{ x: -19, y: 21.2, z: -54 }, { x: 0, y: 27, z: -54 }, { x: 19, y: 21.2, z: -54 }], STONE, 0.8);
      poly([{ x: -19, y: 21.2, z: -50 }, { x: 0, y: 27, z: -50 }, { x: 0, y: 27, z: -54 }, { x: -19, y: 21.2, z: -54 }], STONE, 0.9);
      poly([{ x: 0, y: 27, z: -50 }, { x: 19, y: 21.2, z: -50 }, { x: 19, y: 21.2, z: -54 }, { x: 0, y: 27, z: -54 }], STONE, 0.75);
      [-16, -8, 8, 16].forEach((x) => { box(x, 9, -48.5, 2.2, 17, 2.2, MARBLE); box(x, 17.8, -48.5, 3.2, 1, 3.2, GOLD); });
      // gold trim + sun disc
      box(0, 17.6, -50.4, 38, 0.7, 0.4, GOLD);
      billboard({ x: 0, y: 23.4, z: -49.8 }, (x, y, sc, z) => {
        const pulse = 1 + Math.sin(t * 2) * 0.06;
        const rg = ctx.createRadialGradient(x, y, 0, x, y, 2.6 * sc * pulse);
        rg.addColorStop(0, "rgba(255,230,150,0.95)"); rg.addColorStop(0.5, "rgba(242,193,78,0.55)"); rg.addColorStop(1, "rgba(242,193,78,0)");
        ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(x, y, 2.6 * sc * pulse, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = fogMix(GOLD, z, 1.1);
        ctx.beginPath(); ctx.arc(x, y, 1.15 * sc, 0, Math.PI * 2); ctx.fill();
      });
      // portal glow behind gate
      if (g.gateOpen > 0.02) {
        poly(
          [{ x: -3.8, y: 0, z: -55.5 }, { x: 3.8, y: 0, z: -55.5 }, { x: 3.8, y: 17.4, z: -55.5 }, { x: -3.8, y: 17.4, z: -55.5 }],
          [140, 240, 220], 1.25, 0.35 + g.gateOpen * 0.6,
        );
      }
      // gate doors slide apart
      const slide = g.gateOpen * 3.9;
      box(-2 - slide, 8.7, -52, 4, 17.4, 1.2, [96, 78, 52]);
      box(2 + slide, 8.7, -52, 4, 17.4, 1.2, [96, 78, 52]);
      [-2 - slide, 2 + slide].forEach((x) => {
        box(x, 13.5, -51.3, 3.2, 0.5, 0.3, GOLD);
        box(x, 4, -51.3, 3.2, 0.5, 0.3, GOLD);
      });
      if (!g.unlocked) {
        billboard({ x: 0, y: 9.5, z: -51.2 }, (x, y, sc, z) => {
          const n = g.keys.filter(Boolean).length;
          for (let i = 0; i < 3; i++) {
            const kx = x + (i - 1) * 1.7 * sc;
            ctx.strokeStyle = i < n ? "rgba(255,215,110,1)" : "rgba(160,175,180,0.75)";
            ctx.lineWidth = Math.max(1.5, 0.16 * sc);
            ctx.beginPath(); ctx.arc(kx, y, 0.55 * sc, 0, Math.PI * 2); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(kx, y + 0.55 * sc); ctx.lineTo(kx, y + 1.5 * sc);
            ctx.moveTo(kx, y + 1.15 * sc); ctx.lineTo(kx + 0.45 * sc, y + 1.15 * sc); ctx.stroke();
          }
          void z;
        });
      }

      /* ----- nature billboards ----- */
      for (const r of ROCKS) {
        billboard({ x: r.x, y: r.s * 0.45, z: r.z }, (x, y, sc, z) => {
          ctx.fillStyle = fogMix([96, 104, 106], z, 0.95);
          ctx.beginPath();
          for (let i = 0; i <= 7; i++) {
            const a = (i / 7) * Math.PI * 2;
            const rr = r.s * sc * (0.65 + 0.35 * Math.sin(r.seed + i * 2.3));
            const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr * 0.62;
            i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
          }
          ctx.closePath(); ctx.fill();
          ctx.fillStyle = fogMix([62, 150, 110], z, 0.8);
          ctx.beginPath(); ctx.ellipse(x, y - r.s * sc * 0.42, r.s * sc * 0.6, r.s * sc * 0.2, 0, 0, Math.PI * 2); ctx.fill();
        });
      }
      for (const c of CORALS) {
        billboard({ x: c.x, y: 0, z: c.z }, (x, y, sc, z) => {
          ctx.strokeStyle = fogMix(c.c, z, 1);
          ctx.lineCap = "round";
          const branch = (bx: number, by: number, ang: number, len: number, wdt: number, depth: number) => {
            const ex = bx + Math.cos(ang) * len, ey = by + Math.sin(ang) * len;
            ctx.lineWidth = Math.max(1, wdt);
            ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(ex, ey); ctx.stroke();
            if (depth <= 0) {
              ctx.fillStyle = fogMix(c.c, z, 1.25);
              ctx.beginPath(); ctx.arc(ex, ey, Math.max(1.2, wdt * 0.9), 0, Math.PI * 2); ctx.fill();
              return;
            }
            branch(ex, ey, ang - 0.45 - 0.1 * Math.sin(c.seed), len * 0.72, wdt * 0.68, depth - 1);
            branch(ex, ey, ang + 0.4 + 0.12 * Math.cos(c.seed), len * 0.72, wdt * 0.68, depth - 1);
          };
          branch(x, y, -Math.PI / 2 + Math.sin(t * 0.8 + c.seed) * 0.05, c.s * sc * 0.85, c.s * sc * 0.22, 3);
        });
      }
      for (const w of WEED) {
        billboard({ x: w.x, y: 0, z: w.z }, (x, y, sc, z) => {
          ctx.strokeStyle = fogMix([38, 160, 110], z, 0.95);
          ctx.lineWidth = Math.max(1.2, 0.13 * sc); ctx.lineCap = "round";
          for (let b = -1; b <= 1; b++) {
            ctx.beginPath(); ctx.moveTo(x + b * 0.35 * sc, y);
            for (let i = 1; i <= 4; i++) {
              const yy = y - (w.h * sc * i) / 4;
              const xx = x + b * 0.35 * sc + Math.sin(t * 1.4 + w.seed + i * 0.9) * 0.32 * sc * (i / 4);
              ctx.lineTo(xx, yy);
            }
            ctx.stroke();
          }
        });
      }
      // oxygen vents
      for (const v of VENTS) {
        billboard({ x: v.x, y: 0, z: v.z }, (x, y, sc, z) => {
          ctx.fillStyle = fogMix([80, 88, 90], z, 1);
          ctx.beginPath(); ctx.ellipse(x, y, 1.7 * sc, 0.8 * sc, 0, 0, Math.PI * 2); ctx.fill();
          const pulse = 0.6 + 0.4 * Math.sin(t * 3 + v.x);
          const rg = ctx.createRadialGradient(x, y - 0.4 * sc, 0, x, y - 0.4 * sc, 2.4 * sc);
          rg.addColorStop(0, `rgba(150,240,255,${0.5 * pulse})`); rg.addColorStop(1, "rgba(150,240,255,0)");
          ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(x, y - 0.4 * sc, 2.4 * sc, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "rgba(220,250,255,0.9)";
          for (let i = 0; i < 7; i++) {
            const yy = ((t * 1.6 + i / 7 + v.x * 0.13) % 1) * 7;
            const bx = x + Math.sin(t * 3 + i * 2.1) * 0.4 * sc;
            ctx.globalAlpha = 0.85 - yy / 9;
            ctx.beginPath(); ctx.arc(bx, y - yy * sc, Math.max(1, (0.14 + yy * 0.03) * sc), 0, Math.PI * 2); ctx.fill();
          }
          ctx.globalAlpha = 1;
        });
      }
      // pearls
      PEARLS_POS.forEach((p, i) => {
        if (g.pearls[i]) return;
        const bobY = p.y + Math.sin(t * 1.6 + i * 1.3) * 0.35;
        billboard({ x: p.x, y: bobY, z: p.z }, (x, y, sc, z) => {
          const rg = ctx.createRadialGradient(x, y, 0, x, y, 1.3 * sc);
          rg.addColorStop(0, "rgba(255,240,250,0.85)"); rg.addColorStop(1, "rgba(255,240,250,0)");
          ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(x, y, 1.3 * sc, 0, Math.PI * 2); ctx.fill();
          const pg = ctx.createRadialGradient(x - 0.15 * sc, y - 0.15 * sc, 0, x, y, 0.42 * sc);
          pg.addColorStop(0, "#ffffff"); pg.addColorStop(0.7, "#f3d9e8"); pg.addColorStop(1, "#c9a3c0");
          ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(x, y, 0.42 * sc, 0, Math.PI * 2); ctx.fill();
          void z;
        });
      });
      // keys
      KEYS_POS.forEach((k, i) => {
        if (g.keys[i]) return;
        const bobY = k.y + Math.sin(t * 1.8 + i * 2) * 0.45;
        billboard({ x: k.x, y: bobY, z: k.z }, (x, y, sc) => {
          const pulse = 1 + Math.sin(t * 3 + i) * 0.12;
          const rg = ctx.createRadialGradient(x, y, 0, x, y, 3 * sc * pulse);
          rg.addColorStop(0, "rgba(255,220,120,0.75)"); rg.addColorStop(1, "rgba(255,220,120,0)");
          ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(x, y, 3 * sc * pulse, 0, Math.PI * 2); ctx.fill();
          ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 1.4 + i) * 0.5);
          ctx.strokeStyle = "#ffd76e"; ctx.lineWidth = Math.max(2, 0.3 * sc); ctx.lineCap = "round";
          ctx.shadowColor = "rgba(255,200,60,0.9)"; ctx.shadowBlur = 0.5 * sc;
          ctx.beginPath(); ctx.arc(0, -0.85 * sc, 0.62 * sc, 0, Math.PI * 2); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(0, -0.23 * sc); ctx.lineTo(0, 1.35 * sc); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(0, 0.85 * sc); ctx.lineTo(0.62 * sc, 0.85 * sc); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(0, 1.35 * sc); ctx.lineTo(0.72 * sc, 1.35 * sc); ctx.stroke();
          ctx.restore();
        });
      });
      // fish school
      for (let i = 0; i < 22; i++) {
        const a = t * 0.25 + i * 0.28;
        const cx = Math.sin(t * 0.05) * 24, cz = Math.cos(t * 0.04) * 24 - 6;
        const p = { x: cx + Math.cos(a) * (6 + (i % 5)), y: 13 + Math.sin(t + i) * 1.6, z: cz + Math.sin(a) * (6 + (i % 5)) };
        const dir = -Math.sin(a) >= 0 ? 1 : -1;
        billboard(p, (x, y, sc, z) => {
          ctx.fillStyle = fogMix(i % 3 ? [255, 190, 80] : [120, 210, 240], z, 1);
          ctx.save(); ctx.translate(x, y); ctx.scale(dir, 1);
          ctx.beginPath(); ctx.ellipse(0, 0, 0.55 * sc, 0.22 * sc, 0, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.moveTo(-0.5 * sc, 0); ctx.lineTo(-0.95 * sc, -0.32 * sc); ctx.lineTo(-0.95 * sc, 0.32 * sc); ctx.closePath(); ctx.fill();
          ctx.restore();
        });
      }
      // hazards
      for (const h of g.hazards) {
        if (h.kind === "jelly") {
          billboard(h.pos, (x, y, sc, z) => {
            const squash = 1 + Math.sin(t * 3.2 + h.phase) * 0.14;
            const rg = ctx.createRadialGradient(x, y, 0, x, y, 2.2 * sc);
            rg.addColorStop(0, "rgba(255,150,220,0.5)"); rg.addColorStop(1, "rgba(255,150,220,0)");
            ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(x, y, 2.2 * sc, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = fogMix([244, 140, 210], z, 1.05);
            ctx.globalAlpha = 0.88;
            ctx.beginPath(); ctx.ellipse(x, y, 1.15 * sc * squash, 0.95 * sc / squash, 0, Math.PI, 0); ctx.closePath(); ctx.fill();
            ctx.globalAlpha = 1;
            ctx.strokeStyle = fogMix([255, 170, 225], z, 1);
            ctx.lineWidth = Math.max(1.4, 0.13 * sc); ctx.lineCap = "round";
            for (let i = -3; i <= 3; i++) {
              ctx.beginPath(); ctx.moveTo(x + i * 0.3 * sc, y + 0.1 * sc);
              for (let sIdx = 1; sIdx <= 3; sIdx++) {
                ctx.lineTo(x + i * 0.3 * sc + Math.sin(t * 4 + h.phase + i + sIdx * 1.2) * 0.28 * sc, y + (0.1 + sIdx * 0.75) * sc);
              }
              ctx.stroke();
            }
            ctx.fillStyle = "rgba(60,10,50,0.85)";
            ctx.beginPath(); ctx.arc(x - 0.35 * sc, y - 0.35 * sc, 0.11 * sc, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(x + 0.35 * sc, y - 0.35 * sc, 0.11 * sc, 0, Math.PI * 2); ctx.fill();
          });
        } else {
          billboard(h.pos, (x, y, sc, z) => {
            ctx.save(); ctx.translate(x, y); ctx.scale(h.dir, 1);
            const wag = Math.sin(t * 5 + h.phase) * 0.35 * sc;
            ctx.fillStyle = fogMix([110, 130, 145], z, 1);
            ctx.beginPath(); // body
            ctx.moveTo(2.6 * sc, 0);
            ctx.quadraticCurveTo(0.6 * sc, -0.85 * sc, -1.8 * sc, -0.3 * sc + wag * 0.4);
            ctx.lineTo(-3.1 * sc, -1.15 * sc + wag);
            ctx.lineTo(-2.7 * sc, wag);
            ctx.lineTo(-3.1 * sc, 1.05 * sc + wag);
            ctx.lineTo(-1.8 * sc, 0.35 * sc + wag * 0.4);
            ctx.quadraticCurveTo(0.6 * sc, 0.8 * sc, 2.6 * sc, 0);
            ctx.fill();
            ctx.beginPath(); // dorsal fin
            ctx.moveTo(0.2 * sc, -0.72 * sc); ctx.lineTo(-0.5 * sc, -1.6 * sc); ctx.lineTo(-1.1 * sc, -0.55 * sc); ctx.closePath(); ctx.fill();
            ctx.fillStyle = fogMix([225, 235, 238], z, 1); // belly
            ctx.beginPath(); ctx.ellipse(0.7 * sc, 0.34 * sc, 1.7 * sc, 0.42 * sc, 0, 0, Math.PI); ctx.fill();
            ctx.fillStyle = "#10181d";
            ctx.beginPath(); ctx.arc(1.95 * sc, -0.18 * sc, 0.13 * sc, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = "rgba(20,30,36,0.8)"; ctx.lineWidth = Math.max(1, 0.07 * sc);
            ctx.beginPath(); ctx.moveTo(2.55 * sc, 0.12 * sc); ctx.quadraticCurveTo(2.1 * sc, 0.42 * sc, 1.6 * sc, 0.36 * sc); ctx.stroke();
            ctx.restore();
          });
        }
      }
      // ambient + vent bubbles
      for (const b of g.bubbles) {
        billboard(b.p, (x, y, sc, z) => {
          ctx.strokeStyle = `rgba(200,240,255,${Math.max(0.08, 0.5 - z / 160)})`;
          ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.arc(x, y, Math.max(1, b.s * sc), 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = "rgba(255,255,255,0.5)";
          ctx.beginPath(); ctx.arc(x - b.s * sc * 0.35, y - b.s * sc * 0.35, Math.max(0.6, b.s * sc * 0.25), 0, Math.PI * 2); ctx.fill();
        });
      }
      for (const f of g.ventFx) {
        billboard(f.p, (x, y, sc) => {
          ctx.strokeStyle = `rgba(190,245,255,${f.life * 0.8})`; ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.arc(x, y, 0.22 * sc, 0, Math.PI * 2); ctx.stroke();
        });
      }

      /* ----- diver ----- */
      const blink = g.invuln > 0 && Math.floor(t * 10) % 2 === 0;
      billboard(g.player, (x, y, sc) => {
        if (blink) ctx.globalAlpha = 0.35;
        const kick = Math.sin(g.bob * 3.2) * 0.5;
        const bobY = Math.sin(g.bob * 1.6) * 0.14 * sc;
        // diver light
        const lg = ctx.createRadialGradient(x, y + bobY, 0, x, y + bobY, 5.2 * sc);
        lg.addColorStop(0, "rgba(255,244,190,0.4)"); lg.addColorStop(1, "rgba(255,244,190,0)");
        ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(x, y + bobY, 5.2 * sc, 0, Math.PI * 2); ctx.fill();
        ctx.save(); ctx.translate(x, y + bobY); ctx.rotate(g.lean * 0.6);
        const u = sc; // unit
        // fins / legs
        ctx.strokeStyle = "#123a52"; ctx.lineWidth = 0.42 * u; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(-0.3 * u, 0.9 * u); ctx.lineTo((-0.45 + kick * 0.35) * u, 2 * u); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0.3 * u, 0.9 * u); ctx.lineTo((0.45 - kick * 0.35) * u, 2 * u); ctx.stroke();
        ctx.fillStyle = "#f2c14e";
        ctx.save(); ctx.translate((-0.45 + kick * 0.35) * u, 2.05 * u); ctx.rotate(kick * 0.7);
        ctx.beginPath(); ctx.ellipse(0, 0.42 * u, 0.26 * u, 0.55 * u, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        ctx.save(); ctx.translate((0.45 - kick * 0.35) * u, 2.05 * u); ctx.rotate(-kick * 0.7);
        ctx.beginPath(); ctx.ellipse(0, 0.42 * u, 0.26 * u, 0.55 * u, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        // arms swimming
        ctx.strokeStyle = "#17597e"; ctx.lineWidth = 0.38 * u;
        const armSwing = Math.sin(g.bob * 3.2) * 0.55;
        ctx.beginPath(); ctx.moveTo(-0.62 * u, -0.55 * u);
        ctx.quadraticCurveTo((-1.25 - armSwing * 0.3) * u, (-0.1 + armSwing) * u, (-1.05 - armSwing * 0.5) * u, (0.55 + armSwing) * u); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0.62 * u, -0.55 * u);
        ctx.quadraticCurveTo((1.25 + armSwing * 0.3) * u, (-0.1 - armSwing) * u, (1.05 + armSwing * 0.5) * u, (0.55 - armSwing) * u); ctx.stroke();
        // body capsule (wetsuit)
        const bg = ctx.createLinearGradient(-0.7 * u, 0, 0.7 * u, 0);
        bg.addColorStop(0, "#0f4a6e"); bg.addColorStop(0.5, "#1b7fae"); bg.addColorStop(1, "#0f4a6e");
        ctx.fillStyle = bg;
        ctx.beginPath(); ctx.ellipse(0, 0.1 * u, 0.72 * u, 1.15 * u, 0, 0, Math.PI * 2); ctx.fill();
        // oxygen tank on back
        const tg = ctx.createLinearGradient(-0.35 * u, 0, 0.35 * u, 0);
        tg.addColorStop(0, "#9fb6bd"); tg.addColorStop(0.5, "#e6f2f4"); tg.addColorStop(1, "#8aa5ad");
        ctx.fillStyle = tg;
        ctx.beginPath(); ctx.ellipse(0, -0.05 * u, 0.36 * u, 0.92 * u, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#f2c14e"; ctx.fillRect(-0.36 * u, -0.28 * u, 0.72 * u, 0.2 * u);
        ctx.fillRect(-0.36 * u, 0.34 * u, 0.72 * u, 0.2 * u);
        // helmet / head
        ctx.fillStyle = "#f0c297";
        ctx.beginPath(); ctx.arc(0, -1.42 * u, 0.52 * u, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#5a3d2b"; // hair cap (back of head)
        ctx.beginPath(); ctx.arc(0, -1.5 * u, 0.52 * u, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
        ctx.strokeStyle = "#ffd76e"; ctx.lineWidth = 0.14 * u; // circlet of the kingdom
        ctx.beginPath(); ctx.arc(0, -1.42 * u, 0.54 * u, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
        // headlamp glow dot
        ctx.fillStyle = "#fff3b0";
        ctx.beginPath(); ctx.arc(0, -1.95 * u, 0.13 * u, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        ctx.globalAlpha = 1;
        // exhale bubbles
        if (modeRef.current === "playing" && frame % 26 < 13) {
          ctx.strokeStyle = "rgba(210,245,255,0.75)"; ctx.lineWidth = 1.3;
          const rise = (frame % 26) / 26;
          ctx.beginPath(); ctx.arc(x + 0.5 * sc + Math.sin(t * 6) * 0.15 * sc, y - (1.6 + rise * 1.6) * sc, (0.1 + rise * 0.14) * sc, 0, Math.PI * 2); ctx.stroke();
        }
      });

      items.sort((a, b) => b.z - a.z);
      for (const it of items) it.draw();

      // plankton sparkle + vignette
      ctx.fillStyle = "rgba(220,245,255,0.35)";
      for (let i = 0; i < 40; i++) {
        const px = ((i * 173.3 + t * 14 * (1 + (i % 3))) % W);
        const py = ((i * 97.7 + Math.sin(t + i) * 18) % H + H) % H;
        ctx.fillRect(px, py, 2, 2);
      }
      const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.42, W / 2, H / 2, Math.max(W, H) * 0.78);
      vg.addColorStop(0, "rgba(2,16,28,0)"); vg.addColorStop(1, "rgba(2,16,28,0.55)");
      ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
      if (g.hurt > 0) {
        ctx.fillStyle = `rgba(220,50,50,${g.hurt * 0.22})`;
        ctx.fillRect(0, 0, W, H);
      }
    };
    raf = requestAnimationFrame(step);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ---------- pointer camera drag ---------- */
  const onPointerDown = (e: React.PointerEvent) => {
    if (modeRef.current !== "playing") return;
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    G.current.camYaw += (e.clientX - d.x) * 0.005;
    G.current.camPitch = Math.max(-0.45, Math.min(0.65, G.current.camPitch + (e.clientY - d.y) * 0.003));
    d.x = e.clientX; d.y = e.clientY;
  };
  const endDrag = () => { drag.current = null; };

  /* ---------- joystick ---------- */
  const joyRef = useRef<HTMLDivElement>(null);
  const joyMove = (e: React.PointerEvent) => {
    const el = joyRef.current; if (!el) return;
    const r = el.getBoundingClientRect();
    let dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
    let dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
    const l = Math.hypot(dx, dy);
    if (l > 1) { dx /= l; dy /= l; }
    joy.current = { x: dx, y: dy, active: true };
    setJoyKnob({ x: dx * 30, y: dy * 30 });
  };
  const joyEnd = () => { joy.current = { x: 0, y: 0, active: false }; setJoyKnob({ x: 0, y: 0 }); };

  const holdBtn = (key: "up" | "down" | "sprint") => ({
    onPointerDown: (e: React.PointerEvent) => { e.preventDefault(); hold.current[key] = true; },
    onPointerUp: () => { hold.current[key] = false; },
    onPointerLeave: () => { hold.current[key] = false; },
    onPointerCancel: () => { hold.current[key] = false; },
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  });

  const toggleMute = () => { mutedRef.current = !mutedRef.current; setMuted(mutedRef.current); };
  const lowO2 = hud.oxygen < 30 && mode === "playing";

  return (
    <div
      data-safe-area-inset-root
      className="relative h-[100dvh] w-full overflow-x-clip bg-[var(--abyss)] no-select"
      style={{ boxSizing: "border-box", paddingTop: "var(--safe-area-inset-top)" }}
    >
      <div className="relative h-full w-full overflow-hidden">
        <canvas
          ref={canvasRef}
          className="absolute inset-0 h-full w-full cursor-grab active:cursor-grabbing"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onPointerLeave={endDrag}
        />

        {/* low oxygen vignette */}
        {lowO2 && (
          <div className="pointer-events-none absolute inset-0 anim-warn"
            style={{ boxShadow: "inset 0 0 120px 40px rgba(220,40,40,0.55)" }} />
        )}

        {/* ---------- HUD ---------- */}
        {(mode === "playing" || mode === "paused") && (
          <>
            <div className="absolute left-0 right-0 top-0 flex flex-wrap items-start justify-between gap-2 p-3 sm:p-4 pointer-events-none">
              <div className="min-w-[170px] flex-1 max-w-[320px] rounded-2xl bg-black/35 backdrop-blur-sm px-3 py-2.5 border border-white/15">
                <div className="flex items-center justify-between text-[11px] font-bold tracking-widest text-[var(--mist)]">
                  <span className="flex items-center gap-1"><Wind size={13} /> OXYGEN</span>
                  <span className={lowO2 ? "text-red-300 anim-warn" : "text-white"}>{Math.ceil(hud.oxygen)}%</span>
                </div>
                <div className="mt-1.5 h-3.5 overflow-hidden rounded-full bg-white/15">
                  <div
                    className="h-full rounded-full transition-[width] duration-200"
                    style={{
                      width: `${hud.oxygen}%`,
                      background: hud.oxygen < 30
                        ? "linear-gradient(90deg,#e53e3e,#fc8181)"
                        : hud.oxygen < 55
                          ? "linear-gradient(90deg,#dd8a1d,#f6c453)"
                          : "linear-gradient(90deg,#1db9c9,#6ee7c8)",
                    }}
                  />
                </div>
                {lowO2 && <p className="mt-1 text-[11px] font-bold text-red-300 anim-warn">⚠ OXYGEN LOW — find a glowing air vent!</p>}
                {hud.nearVent && !lowO2 && <p className="mt-1 text-[11px] font-bold text-cyan-200">Air vent — refilling oxygen…</p>}
                {hud.sprinting && <p className="mt-1 text-[11px] font-bold text-amber-200">Sprinting — oxygen draining fast</p>}
              </div>

              <div className="flex flex-col items-center gap-1">
                <div className="relative h-16 w-16 rounded-full bg-black/35 backdrop-blur-sm border border-white/20 flex items-center justify-center">
                  <span className="absolute top-0.5 text-[10px] font-black text-[var(--gold)]">N</span>
                  <ArrowUp
                    size={30}
                    className="text-[var(--gold)] drop-shadow"
                    style={{ transform: `rotate(${hud.compass}deg)`, transition: "transform .15s linear" }}
                  />
                </div>
                <p className="rounded-full bg-black/40 px-2.5 py-0.5 text-[11px] font-semibold text-white whitespace-nowrap">
                  {hud.targetLabel} · {hud.targetDist}m
                </p>
              </div>

              <div className="flex flex-col items-end gap-2 pointer-events-auto">
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1 rounded-full bg-black/35 backdrop-blur-sm border border-white/15 px-3 py-1.5">
                    {[0, 1, 2].map((i) => (
                      <Key key={i} size={18} className={i < hud.keys ? "text-[var(--gold)]" : "text-white/30"} />
                    ))}
                    <span className="text-sm font-bold text-white">{hud.keys}/3</span>
                  </div>
                  <div className="flex items-center gap-1.5 rounded-full bg-black/35 backdrop-blur-sm border border-white/15 px-3 py-1.5">
                    <Shell size={17} className="text-pink-200" />
                    <span className="text-sm font-bold text-white">{hud.pearls}/10</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-black/35 border border-white/15 px-3 py-1 text-xs font-semibold text-white flex items-center gap-1">
                    <Waves size={13} /> {hud.depth}m deep
                  </span>
                  <span className="rounded-full bg-black/35 border border-white/15 px-3 py-1 text-xs font-semibold text-white flex items-center gap-1">
                    <Timer size={13} /> {fmt(hud.time)}
                  </span>
                  <button aria-label={muted ? "Unmute" : "Mute"} onClick={toggleMute}
                    className="rounded-full bg-black/40 border border-white/20 p-2 text-white hover:bg-black/60">
                    {muted ? <VolumeX size={17} /> : <Volume2 size={17} />}
                  </button>
                  <button aria-label="Pause" onClick={() => setModeBoth("paused")}
                    className="rounded-full bg-black/40 border border-white/20 p-2 text-white hover:bg-black/60">
                    <Pause size={17} />
                  </button>
                </div>
              </div>
            </div>

            {/* unlock / locked prompt */}
            {hud.nearGate && mode === "playing" && (
              <div className="absolute left-1/2 top-[22%] -translate-x-1/2 flex flex-col items-center gap-2 px-3 text-center">
                {hud.canUnlock ? (
                  <button onClick={tryUnlock}
                    className="anim-glow flex items-center gap-2 rounded-full bg-[var(--gold)] px-6 py-3 text-base font-black text-[#4a3200] hover:brightness-110 active:scale-95 transition">
                    <LockOpen size={20} /> UNLOCK THE TEMPLE
                  </button>
                ) : hud.keys < 3 ? (
                  <p className="flex items-center gap-2 rounded-full bg-black/55 border border-[var(--gold)]/50 px-4 py-2 text-sm font-bold text-amber-100">
                    <Lock size={16} className="text-[var(--gold)]" /> Sealed — {hud.keys}/3 ancient keys
                  </p>
                ) : (
                  <p className="rounded-full bg-black/55 border border-emerald-300/50 px-4 py-2 text-sm font-bold text-emerald-100">
                    The way is open — swim through the light!
                  </p>
                )}
              </div>
            )}

            {/* toast */}
            {toast && mode === "playing" && (
              <div key={toast} className="anim-toast pointer-events-none absolute bottom-28 sm:bottom-10 left-1/2 w-[min(92vw,560px)] -translate-x-1/2 rounded-2xl bg-[#04263d]/85 backdrop-blur border border-cyan-200/25 px-4 py-3 text-center shadow-xl">
                <p className="text-sm sm:text-[15px] leading-snug text-cyan-50 [overflow-wrap:anywhere]">{toast}</p>
              </div>
            )}

            {/* mobile controls */}
            <div className="absolute bottom-5 left-4 sm:hidden">
              <div
                ref={joyRef}
                className="relative h-32 w-32 rounded-full border-2 border-white/30 bg-white/10 backdrop-blur-sm touch-none"
                onPointerDown={(e) => { (e.target as HTMLElement).setPointerCapture(e.pointerId); joyMove(e); }}
                onPointerMove={(e) => { if (joy.current.active) joyMove(e); }}
                onPointerUp={joyEnd} onPointerCancel={joyEnd}
              >
                <div className="absolute left-1/2 top-1/2 h-14 w-14 rounded-full bg-white/35 border border-white/50 shadow"
                  style={{ transform: `translate(calc(-50% + ${joyKnob.x}px), calc(-50% + ${joyKnob.y}px))` }} />
              </div>
              <p className="mt-1 text-center text-[10px] font-bold tracking-widest text-white/70">SWIM</p>
            </div>
            <div className="absolute bottom-5 right-4 flex flex-col items-center gap-2.5 sm:hidden">
              <button aria-label="Swim up" {...holdBtn("up")}
                className="flex h-16 w-16 flex-col items-center justify-center rounded-full border-2 border-cyan-200/50 bg-cyan-400/25 text-white backdrop-blur-sm active:bg-cyan-300/50 touch-none">
                <ArrowUp size={24} /><span className="text-[9px] font-black">UP</span>
              </button>
              <button aria-label="Sprint" {...holdBtn("sprint")}
                className="flex h-14 w-14 flex-col items-center justify-center rounded-full border-2 border-amber-200/50 bg-amber-400/25 text-white backdrop-blur-sm active:bg-amber-300/50 touch-none">
                <Zap size={20} /><span className="text-[9px] font-black">SPRINT</span>
              </button>
              <button aria-label="Swim down" {...holdBtn("down")}
                className="flex h-16 w-16 flex-col items-center justify-center rounded-full border-2 border-blue-200/50 bg-blue-500/25 text-white backdrop-blur-sm active:bg-blue-400/50 touch-none">
                <ArrowDown size={24} /><span className="text-[9px] font-black">DOWN</span>
              </button>
            </div>
            <p className="absolute bottom-3 left-1/2 hidden -translate-x-1/2 whitespace-nowrap text-[11px] font-medium text-white/55 sm:block pointer-events-none">
              WASD swim · Space up · C down · E sprint · drag mouse to look · F unlock
            </p>
          </>
        )}

        {/* mute on menu screens */}
        {mode !== "playing" && mode !== "paused" && (
          <button aria-label={muted ? "Unmute" : "Mute"} onClick={toggleMute}
            className="absolute right-4 top-4 z-20 rounded-full bg-black/40 border border-white/20 p-2.5 text-white hover:bg-black/60">
            {muted ? <VolumeX size={19} /> : <Volume2 size={19} />}
          </button>
        )}

        {/* ---------- START ---------- */}
        {mode === "start" && (
          <div className="absolute inset-0 z-10 overflow-y-auto bg-gradient-to-b from-[#032035]/55 via-transparent to-[#021626]/80">
            <div className="mx-auto flex min-h-full w-full max-w-2xl flex-col items-center justify-center px-4 py-8 text-center">
              <p className="text-xs font-black tracking-[0.35em] text-[var(--gold)]">RISE2KING</p>
              <h1 className="font-display mt-2 text-[clamp(2.4rem,9vw,4.6rem)] font-black leading-[1.02] text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.6)]">
                The Sunken<br />Kingdom
              </h1>
              <p className="mt-4 max-w-md text-[15px] leading-relaxed text-cyan-50/95 [overflow-wrap:anywhere]">
                Five hundred years ago, a whole kingdom slipped beneath the waves in a single night.
                Dive its drowned streets, recover the <strong className="text-[var(--gold)]">3 ancient keys</strong>,
                unlock the temple — and escape before your oxygen runs out.
              </p>
              <button onClick={startGame}
                className="anim-glow group mt-6 flex items-center gap-3 rounded-full bg-[var(--gold)] px-10 py-4 text-xl font-black tracking-wide text-[#4a3200] transition hover:brightness-110 active:scale-95">
                <Play size={24} className="fill-current transition group-hover:scale-125" /> DIVE IN
              </button>

              <div className="mt-7 grid w-full max-w-lg grid-cols-1 gap-3 text-left sm:grid-cols-2">
                <div className="rounded-2xl bg-black/40 backdrop-blur border border-white/15 p-4">
                  <h2 className="text-xs font-black tracking-widest text-[var(--gold)]">HOW TO PLAY</h2>
                  <ul className="mt-2 space-y-1.5 text-[13px] leading-snug text-cyan-50">
                    <li>🗝️ Follow the compass to each glowing key in the ruins.</li>
                    <li>🫧 Oxygen drains as you swim — refill at glowing air vents.</li>
                    <li>🪼 Jellyfish &amp; sharks knock oxygen out of your tank.</li>
                    <li>🏛️ Bring all 3 keys north to the temple gate and unlock it.</li>
                    <li>🦪 Grab 10 pearls along the way for glory.</li>
                  </ul>
                </div>
                <div className="rounded-2xl bg-black/40 backdrop-blur border border-white/15 p-4">
                  <h2 className="text-xs font-black tracking-widest text-[var(--gold)]">CONTROLS</h2>
                  <ul className="mt-2 space-y-1.5 text-[13px] leading-snug text-cyan-50">
                    <li><strong className="text-white">WASD / Arrows</strong> — swim</li>
                    <li><strong className="text-white">Space / C</strong> — swim up / down</li>
                    <li><strong className="text-white">E</strong> — sprint (burns oxygen)</li>
                    <li><strong className="text-white">Drag mouse</strong> — rotate camera</li>
                    <li><strong className="text-white">F</strong> — unlock gate · <strong className="text-white">P</strong> pause · <strong className="text-white">M</strong> mute</li>
                    <li><strong className="text-white">Mobile</strong> — joystick + UP / DOWN / SPRINT, drag to look</li>
                  </ul>
                </div>
              </div>

              <div className="mt-3 w-full max-w-lg rounded-2xl bg-black/40 backdrop-blur border border-white/15 p-4 text-left">
                <h2 className="flex items-center gap-2 text-xs font-black tracking-widest text-[var(--gold)]">
                  <Trophy size={14} /> HALL OF DIVERS
                </h2>
                {dives.length === 0 ? (
                  <p className="mt-2 text-[13px] text-cyan-100/80">No dives recorded yet — be the first name carved here.</p>
                ) : (
                  <ol className="mt-2 space-y-1 text-[13px] text-cyan-50">
                    {dives.map((d, i) => (
                      <li key={d.id} className="flex items-center justify-between gap-2">
                        <span>{i + 1}. {d.value.result === "escaped" ? "👑 Escaped the kingdom" : "🌊 Lost to the deep"}</span>
                        <span className="whitespace-nowrap text-cyan-200">{fmt(d.value.seconds)} · 🗝️{d.value.keys}/3 · 🦪{d.value.pearls}/10</span>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ---------- PAUSE ---------- */}
        {mode === "paused" && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#021626]/70 backdrop-blur-[2px] px-4">
            <div className="w-full max-w-sm rounded-3xl bg-[#06304d]/90 border border-cyan-200/25 p-6 text-center shadow-2xl">
              <h1 className="font-display text-3xl font-black text-white">Holding your breath</h1>
              <p className="mt-2 text-sm text-cyan-100">
                {fmt(hud.time)} in · {hud.keys}/3 keys · {hud.pearls}/10 pearls · {Math.ceil(hud.oxygen)}% oxygen
              </p>
              <button onClick={() => setModeBoth("playing")}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-[var(--gold)] px-6 py-3.5 text-lg font-black text-[#4a3200] hover:brightness-110 active:scale-95 transition">
                <Play size={20} className="fill-current" /> KEEP SWIMMING
              </button>
              <button onClick={startGame}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-full bg-white/10 border border-white/25 px-6 py-3 font-bold text-white hover:bg-white/20 active:scale-95 transition">
                <RotateCcw size={18} /> Restart dive
              </button>
              <button onClick={() => { G.current = freshGame(); setModeBoth("start"); }}
                className="mt-3 w-full rounded-full px-6 py-2 font-semibold text-cyan-200 hover:text-white transition">
                Back to the surface
              </button>
            </div>
          </div>
        )}

        {/* ---------- GAME OVER ---------- */}
        {mode === "over" && (
          <div className="absolute inset-0 z-10 overflow-y-auto bg-[#1a0505]/55">
            <div className="mx-auto flex min-h-full w-full max-w-md flex-col items-center justify-center px-4 py-8 text-center">
              <p className="text-6xl" aria-hidden>🫧</p>
              <h1 className="font-display mt-3 text-[clamp(2.2rem,8vw,3.6rem)] font-black leading-tight text-white drop-shadow">
                The deep keeps you
              </h1>
              <p className="mt-3 text-[15px] leading-relaxed text-cyan-50">
                Your last bubble rises toward a sun you can no longer reach.
                The kingdom has waited 500 years — it can wait one more dive.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2 text-sm font-bold text-white">
                <span className="rounded-full bg-black/45 border border-white/20 px-4 py-2">⏱ {fmt(hud.time)}</span>
                <span className="rounded-full bg-black/45 border border-white/20 px-4 py-2">🗝️ {hud.keys}/3 keys</span>
                <span className="rounded-full bg-black/45 border border-white/20 px-4 py-2">🦪 {hud.pearls}/10 pearls</span>
              </div>
              <button onClick={startGame}
                className="anim-glow mt-6 flex items-center gap-2 rounded-full bg-[var(--gold)] px-9 py-4 text-lg font-black text-[#4a3200] hover:brightness-110 active:scale-95 transition">
                <RotateCcw size={21} /> DIVE AGAIN
              </button>
              <button onClick={() => { G.current = freshGame(); setModeBoth("start"); }}
                className="mt-3 rounded-full px-6 py-2 font-semibold text-cyan-200 hover:text-white transition">
                Back to the surface
              </button>
            </div>
          </div>
        )}

        {/* ---------- WIN ---------- */}
        {mode === "win" && (
          <div className="absolute inset-0 z-10 overflow-y-auto bg-[#2a1e02]/45">
            <div className="mx-auto flex min-h-full w-full max-w-md flex-col items-center justify-center px-4 py-8 text-center">
              <p className="text-6xl" aria-hidden>👑</p>
              <h1 className="font-display mt-3 text-[clamp(2.2rem,8vw,3.6rem)] font-black leading-tight text-white drop-shadow">
                Rise, King of the Deep!
              </h1>
              <p className="mt-3 text-[15px] leading-relaxed text-amber-50">
                Light floods the temple as the ancient seal breaks. Five hundred years of silence —
                ended by one diver who refused to run out of air.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2 text-sm font-bold text-white">
                <span className="rounded-full bg-black/45 border border-[var(--gold)]/60 px-4 py-2">⏱ {fmt(hud.time)}</span>
                <span className="rounded-full bg-black/45 border border-[var(--gold)]/60 px-4 py-2">🦪 {hud.pearls}/10 pearls</span>
                <span className="rounded-full bg-black/45 border border-[var(--gold)]/60 px-4 py-2">🫧 {Math.ceil(hud.oxygen)}% oxygen left</span>
              </div>
              <p className="mt-4 text-sm font-semibold text-amber-200">
                {hud.pearls === 10 ? "Every pearl recovered. A flawless coronation. 🏆"
                  : hud.time < 150 ? "A lightning coronation — the bards will sing of this. ⚡"
                  : "The crown is yours. The pearls still wait below…"}
              </p>
              <button onClick={startGame}
                className="anim-glow mt-6 flex items-center gap-2 rounded-full bg-[var(--gold)] px-9 py-4 text-lg font-black text-[#4a3200] hover:brightness-110 active:scale-95 transition">
                <Play size={21} className="fill-current" /> PLAY AGAIN
              </button>
              <button onClick={() => { G.current = freshGame(); setModeBoth("start"); }}
                className="mt-3 rounded-full px-6 py-2 font-semibold text-amber-100 hover:text-white transition">
                Back to the surface
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
