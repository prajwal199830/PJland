import React, { useEffect, useRef, useState, useCallback } from "react";
import { Play, Pause, Volume2, VolumeX, Heart, Cog, Gem, Wrench, Clock, BookOpen, RotateCw, RotateCcw, X, Lightbulb, Check, ArrowUp, Sparkles, RotateCcw as RestartIcon } from "lucide-react";

/* ============================== DATA ============================== */
const WORLD_W = 4200, WORLD_H = 720;
const DISTRICTS = [
  { name: "Entrance Gearworks", x0: 0, x1: 700, tint: "#241a12", frozenTint: "#1b1e24" },
  { name: "Flooded Pump District", x0: 700, x1: 1400, tint: "#14262b", frozenTint: "#161c22" },
  { name: "Elevator Tower", x0: 1400, x1: 2100, tint: "#2b1d12", frozenTint: "#1d1c22" },
  { name: "Bridge District", x0: 2100, x1: 2800, tint: "#1d2a1a", frozenTint: "#191e20" },
  { name: "Power Core & Train Yard", x0: 2800, x1: 3500, tint: "#2e1a24", frozenTint: "#1e1a22" },
  { name: "Grand Clock Chamber", x0: 3500, x1: 4200, tint: "#33240f", frozenTint: "#202028" },
];
type PuzzleKind = "gear" | "lever" | "valve";
interface Mech { id: string; name: string; x: number; y: number; district: number; puzzle: PuzzleKind; parts: number; desc: string; gearSolution?: number[]; sourceDir?: number; }
const MECHS: Mech[] = [
  { id: "pump", name: "Water Pump", x: 1060, y: 300, district: 1, puzzle: "valve", parts: 0, desc: "Drain the flooded streets" },
  { id: "elevator", name: "Elevator Motor", x: 1760, y: 300, district: 2, puzzle: "gear", parts: 2, desc: "Wake the tower lift", gearSolution: [1, -1, 1], sourceDir: 1 },
  { id: "bridge", name: "Bridge Winch", x: 2460, y: 300, district: 3, puzzle: "lever", parts: 1, desc: "Raise the great bridge" },
  { id: "generator", name: "Light Generator", x: 3060, y: 280, district: 4, puzzle: "gear", parts: 2, desc: "Relight the Power Core", gearSolution: [-1, 1, -1], sourceDir: -1 },
  { id: "train", name: "Train Engine", x: 3360, y: 420, district: 4, puzzle: "gear", parts: 3, desc: "Send power to the Grand Clock", gearSolution: [1, -1, 1], sourceDir: 1 },
  { id: "grand", name: "Grand Clock Heart", x: 3960, y: 340, district: 5, puzzle: "valve", parts: 0, desc: "Decide the fate of time" },
];
const GATES = [ // x, mech index that must be repaired to pass
  { x: 1400, mech: 0 }, { x: 2100, mech: 1 }, { x: 2800, mech: 2 }, { x: 3500, mech: 4 },
];
const PARTS = [
  [220, 430], [420, 250], [600, 470], [820, 460], [960, 470], [1240, 250],
  [1520, 470], [1960, 460], [2220, 250], [2640, 470], [2920, 500], [3220, 240],
].map(([x, y], i) => ({ id: "p" + i, x, y }));
const CRYSTALS = [
  [330, 180], [760, 220], [1320, 520], [1640, 180], [2320, 520], [2720, 200], [3140, 540], [3720, 220],
].map(([x, y], i) => ({ id: "c" + i, x, y }));
const NOTES = [
  { id: "n0", x: 300, y: 350, title: "Note I — The Stopped Hour", text: "The disaster came at noon: the cavern roof cracked and the river rushed in. I had one breath to choose. So I stopped the Grand Clock, and the city froze mid-fall — safe, silent, waiting." },
  { id: "n1", x: 900, y: 340, title: "Note II — Valves & Levers", text: "Pressure valves must be opened from lowest pressure to highest, or the pipes scream. And the bridge levers? Copper first, then Brass, then Iron. I carved it here so I would not forget." },
  { id: "n2", x: 1880, y: 430, title: "Note III — Meshing Gears", text: "Gears that touch always turn against each other. If the drive gear spins clockwise, its neighbour must spin counter-clockwise, and the next clockwise again. Power only flows when they alternate." },
  { id: "n3", x: 2580, y: 430, title: "Note IV — The King", text: "The King was on the bridge when the roof fell. Frozen time holds him between one heartbeat and the next. Restart time and he falls. Reverse it, and perhaps no one falls at all." },
  { id: "n4", x: 3660, y: 430, title: "Note V — My Price", text: "Whoever restarts the clock pays with the years it was stopped. I am old already; I would pay gladly. But if you keep time frozen, the city needs a Clockmaker. It would need you." },
];
const CITIZENS: [number, number, number][] = [
  [480, 380, 0], [880, 300, 1], [1180, 420, 1], [1580, 360, 2], [1980, 300, 2],
  [2300, 380, 3], [2620, 320, 3], [2980, 380, 4], [3280, 300, 4], [3800, 340, 5], [4080, 420, 5],
];
const BUILDINGS: [number, number, number, number, number][] = [ // x,y,w,h,district
  [80, 60, 150, 110, 0], [320, 50, 120, 130, 0], [540, 70, 130, 100, 0], [120, 560, 160, 110, 0], [470, 570, 150, 100, 0],
  [760, 60, 140, 110, 1], [1140, 60, 150, 110, 1], [820, 570, 150, 100, 1], [1180, 560, 140, 110, 1],
  [1460, 60, 130, 120, 2], [1900, 60, 150, 110, 2], [1500, 570, 150, 100, 2], [1920, 560, 130, 110, 2],
  [2160, 60, 150, 110, 3], [2580, 60, 140, 110, 3], [2200, 570, 140, 100, 3], [2600, 570, 150, 100, 3],
  [2860, 60, 130, 110, 4], [2860, 570, 150, 100, 4],
  [3560, 60, 150, 110, 5], [3560, 570, 150, 100, 5],
];
const STEAM = [{ x: 700, y: 380 }, { x: 1400, y: 300 }, { x: 2100, y: 420 }, { x: 2800, y: 320 }, { x: 3500, y: 400 }, { x: 3150, y: 470 }];
const PISTONS = [{ x: 1650, y: 350, phase: 0 }, { x: 2350, y: 350, phase: 2 }, { x: 3220, y: 350, phase: 4 }];
const SPARKS = [{ x: 2980, y: 300 }, { x: 3420, y: 300 }, { x: 3740, y: 500 }];
const PITS = [{ x: 2020, y: 300, w: 70, h: 140 }, { x: 2710, y: 280, w: 70, h: 140 }, { x: 3430, y: 300, w: 60, h: 130 }];

interface GameState {
  px: number; py: number; pz: number; vz: number; face: number; walk: number; moving: boolean;
  health: number; invuln: number; checkpoint: { x: number; y: number };
  repaired: boolean[]; puzzleDone: boolean[]; repairProg: number;
  partsTaken: Set<string>; crystalsTaken: Set<string>; notesRead: Set<string>;
  parts: number; crystals: number; mainGears: number; elapsed: number; district: number;
  camX: number; camY: number; peekX: number; peekY: number; ended: boolean;
}
function freshGame(): GameState {
  return {
    px: 140, py: 360, pz: 0, vz: 0, face: 1, walk: 0, moving: false,
    health: 100, invuln: 0, checkpoint: { x: 140, y: 360 },
    repaired: MECHS.map(() => false), puzzleDone: MECHS.map(() => false), repairProg: 0,
    partsTaken: new Set(), crystalsTaken: new Set(), notesRead: new Set(),
    parts: 0, crystals: 0, mainGears: 0, elapsed: 0, district: 0,
    camX: 140, camY: 360, peekX: 0, peekY: 0, ended: false,
  };
}
type Screen = "start" | "playing" | "paused" | "puzzle" | "clue" | "journal" | "gameover" | "choice" | "ending";
const ENDINGS = [
  { id: "restart", title: "Restart Time", text: "You set the three main gears turning and time lurches forward. Water crashes, bells ring, citizens gasp awake — and the Clockmaker, somewhere above, ages all his stolen years in a single breath, smiling. The city lives, scars and all. It is enough. It is everything." },
  { id: "frozen", title: "Keep Time Frozen", text: "You take the Clockmaker's wrench and his post. The city sleeps on, perfectly safe, forever at noon. Generations of you will wind the gears that never turn. Some nights, a frozen citizen's eyes seem to follow you. You tell yourself it is only the light." },
  { id: "reverse", title: "Reverse Time", text: "You run the Grand Clock backwards. The river climbs back into the rock, the roof knits itself whole, and the King steps back from the bridge, laughing, alive. The city resets to the morning of the disaster — and this time, a warning note waits on the Clockmaker's desk. In your handwriting." },
];

/* ============================== AUDIO ============================== */
function useAudio(mutedRef: React.MutableRefObject<boolean>) {
  const ctxRef = useRef<AudioContext | null>(null);
  const ensure = () => {
    if (!ctxRef.current) { try { ctxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)(); } catch { /* no audio */ } }
    if (ctxRef.current?.state === "suspended") ctxRef.current.resume().catch(() => {});
    return ctxRef.current;
  };
  const tone = useCallback((freq: number, dur = 0.15, type: OscillatorType = "sine", vol = 0.12, slide = 0) => {
    if (mutedRef.current) return; const ac = ensure(); if (!ac) return;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, ac.currentTime);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), ac.currentTime + dur);
    g.gain.setValueAtTime(vol, ac.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + dur);
  }, [mutedRef]);
  const noise = useCallback((dur = 0.3, vol = 0.08) => {
    if (mutedRef.current) return; const ac = ensure(); if (!ac) return;
    const buf = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate);
    const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const s = ac.createBufferSource(); s.buffer = buf;
    const f = ac.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 3000;
    const g = ac.createGain(); g.gain.value = vol;
    s.connect(f).connect(g).connect(ac.destination); s.start();
  }, [mutedRef]);
  return { ensure, tone, noise };
}

/* ============================== APP ============================== */
export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const gRef = useRef<GameState>(freshGame());
  const keysRef = useRef<Set<string>>(new Set());
  const joyRef = useRef({ x: 0, y: 0 });
  const interactHeldRef = useRef(false);
  const sprintTouchRef = useRef(false);
  const [screen, setScreen] = useState<Screen>("start");
  const screenRef = useRef<Screen>("start");
  screenRef.current = screen;
  const [muted, setMuted] = useState(false);
  const mutedRef = useRef(false); mutedRef.current = muted;
  const audio = useAudio(mutedRef);
  const [hud, setHud] = useState({ repaired: 0, parts: 0, crystals: 0, notes: 0, mainGears: 0, health: 100, district: 0, prog: 0, angle: 0, dist: 0, elapsed: 0 });
  const [prompt, setPrompt] = useState("");
  const promptRef = useRef("");
  const [toast, setToast] = useState("");
  const toastTimer = useRef<any>(null);
  const [puzzleMech, setPuzzleMech] = useState<number>(0);
  const [clue, setClue] = useState<typeof NOTES[0] | null>(null);
  const [ending, setEnding] = useState<typeof ENDINGS[0] | null>(null);
  const [chronicle, setChronicle] = useState<any[]>([]);
  const [savedNote, setSavedNote] = useState("");
  const savedRef = useRef(false);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [sprintOn, setSprintOn] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToast(msg); clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 3400);
  }, []);

  /* ---- records: chronicle of endings ---- */
  const loadChronicle = useCallback(async () => {
    try {
      const r = await fetch("actions", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "records.list", args: { collection: "clockmaker_endings", limit: 20 } }) });
      const j = await r.json();
      if (r.ok && !j.error && j.data?.records) setChronicle(j.data.records);
    } catch { /* preview without backend */ }
  }, []);
  useEffect(() => { loadChronicle(); }, [loadChronicle]);

  const currentMech = () => gRef.current.repaired.findIndex(r => !r);
  const targetPos = () => {
    const g = gRef.current; const i = currentMech();
    if (i === -1) return { x: MECHS[5].x, y: MECHS[5].y };
    const m = MECHS[i];
    if (g.parts < m.parts) {
      const near = PARTS.filter(p => !g.partsTaken.has(p.id)).sort((a, b) => Math.hypot(a.x - g.px, a.y - g.py) - Math.hypot(b.x - g.px, b.y - g.py))[0];
      if (near) return near;
    }
    return m;
  };
  const objective = () => {
    const g = gRef.current; const i = currentMech();
    if (i === -1) return "Time is yours to decide";
    const m = MECHS[i];
    if (g.parts < m.parts) return `Collect brass gear parts (${g.parts}/${m.parts}) for the ${m.name}`;
    if (m.id === "grand" && g.mainGears < 3) return `Gather the 3 main gears (${g.mainGears}/3)`;
    if (!g.puzzleDone[i]) return `Reach the ${m.name} — ${m.desc.toLowerCase()}`;
    return `Hold F / Interact to repair the ${m.name}`;
  };
  const clockText = () => {
    const mins = hud.repaired * 9;
    return `12:${String(mins).padStart(2, "0")}`;
  };

  /* ---- interaction ---- */
  const nearestInteract = () => {
    const g = gRef.current;
    for (const n of NOTES) if (Math.hypot(n.x - g.px, n.y - g.py) < 80) return { kind: "note" as const, note: n };
    for (let i = 0; i < MECHS.length; i++) {
      const m = MECHS[i];
      if (!g.repaired[i] && Math.hypot(m.x - g.px, m.y - g.py) < 105) return { kind: "mech" as const, index: i };
    }
    return null;
  };
  const attemptInteract = useCallback(() => {
    if (screenRef.current !== "playing") return;
    const g = gRef.current; const near = nearestInteract();
    if (!near) return;
    if (near.kind === "note") {
      if (!g.notesRead.has(near.note.id)) { g.notesRead.add(near.note.id); audio.tone(880, 0.25, "sine", 0.1); }
      setClue(near.note); setScreen("clue"); return;
    }
    const i = near.index, m = MECHS[i];
    if (i !== currentMech()) { showToast(`The ${m.name} is silent. Repair the ${MECHS[currentMech()].name} first.`); audio.tone(160, 0.2, "square", 0.06); return; }
    if (g.parts < m.parts) { showToast(`Needs ${m.parts} brass gear parts — you carry ${g.parts}. Follow the compass beam.`); audio.tone(160, 0.2, "square", 0.06); return; }
    if (m.id === "grand" && g.mainGears < 3) { showToast(`The Heart needs the 3 main gears. You have ${g.mainGears}.`); return; }
    if (!g.puzzleDone[i]) { setPuzzleMech(i); setScreen("puzzle"); audio.tone(520, 0.15, "triangle", 0.1); }
  }, [audio, showToast]);

  const jump = useCallback(() => {
    const g = gRef.current;
    if (screenRef.current === "playing" && g.pz === 0) { g.vz = 520; audio.tone(300, 0.12, "sine", 0.05, 200); }
  }, [audio]);

  const damage = useCallback((amt: number, why: string) => {
    const g = gRef.current;
    if (g.invuln > 0 || screenRef.current !== "playing") return;
    g.health -= amt; g.invuln = 1.1; audio.noise(0.25, 0.12); audio.tone(140, 0.25, "sawtooth", 0.08, -60);
    showToast(why);
    if (g.health <= 0) { g.health = 0; setScreen("gameover"); }
  }, [audio, showToast]);

  const respawn = () => {
    const g = gRef.current;
    g.px = g.checkpoint.x; g.py = g.checkpoint.y; g.pz = 0; g.vz = 0; g.health = 100; g.invuln = 2; g.repairProg = 0;
    setScreen("playing"); showToast("You wake at the last checkpoint, wrench in hand.");
  };

  const completeRepair = useCallback((i: number) => {
    const g = gRef.current; const m = MECHS[i];
    g.repaired[i] = true; g.repairProg = 0; g.parts -= m.parts;
    g.checkpoint = { x: Math.min(m.x + 60, WORLD_W - 80), y: 360 };
    audio.tone(660, 0.3, "sine", 0.12); setTimeout(() => audio.tone(990, 0.4, "sine", 0.12), 140);
    audio.noise(0.5, 0.05);
    if (m.id === "grand") { setScreen("choice"); return; }
    showToast(`${m.name} repaired! Time stirs — the clock now reads 12:${String(g.repaired.filter(Boolean).length * 9).padStart(2, "0")}. District unfrozen.`);
  }, [audio, showToast]);

  const chooseEnding = async (e: typeof ENDINGS[0]) => {
    setEnding(e); setScreen("ending");
    audio.tone(523, 0.5, "sine", 0.12); setTimeout(() => audio.tone(784, 0.7, "sine", 0.12), 250);
    if (savedRef.current) return; savedRef.current = true;
    const g = gRef.current;
    try {
      const r = await fetch("actions", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "records.create", args: { collection: "clockmaker_endings", value: { ending: e.title, crystals: g.crystals, notes: g.notesRead.size, seconds: Math.round(g.elapsed), at: new Date().toISOString() } } }) });
      const j = await r.json();
      if (r.ok && !j.error) { setSavedNote("This ending was written into the shared Chronicle."); loadChronicle(); }
      else setSavedNote("Ending reached. The Chronicle could not be written just now.");
    } catch { setSavedNote("Ending reached. The Chronicle is unavailable in this preview."); }
  };

  const restart = () => {
    gRef.current = freshGame(); savedRef.current = false; setEnding(null); setSavedNote("");
    setScreen("playing"); showToast("Noon again. The city holds its breath.");
  };

  /* ---- keyboard ---- */
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) e.preventDefault();
      if (k === " " && !e.repeat) jump();
      if ((k === "f" || k === "e") && !e.repeat) { interactHeldRef.current = true; attemptInteract(); }
      if (k === "escape" || k === "p") {
        if (screenRef.current === "playing") setScreen("paused");
        else if (screenRef.current === "paused") setScreen("playing");
      }
      keysRef.current.add(k);
    };
    const up = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase(); keysRef.current.delete(k);
      if (k === "f" || k === "e") interactHeldRef.current = false;
    };
    window.addEventListener("keydown", down); window.addEventListener("keyup", up);
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); };
  }, [jump, attemptInteract]);

  /* ============================== GAME LOOP + RENDER ============================== */
  useEffect(() => {
    const canvas = canvasRef.current!, wrap = wrapRef.current!;
    const ctx = canvas.getContext("2d")!;
    let W = 800, H = 500, raf = 0, last = performance.now(), tickAcc = 0, frame = 0;
    const resize = () => {
      const r = wrap.getBoundingClientRect(); const dpr = Math.min(2, window.devicePixelRatio || 1);
      W = r.width; H = r.height; canvas.width = W * dpr; canvas.height = H * dpr;
      canvas.style.width = W + "px"; canvas.style.height = H + "px"; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize(); const ro = new ResizeObserver(resize); ro.observe(wrap);

    const gear = (x: number, y: number, r: number, ang: number, color: string, teeth = 10) => {
      ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.fillStyle = color;
      for (let i = 0; i < teeth; i++) { ctx.save(); ctx.rotate((i / teeth) * Math.PI * 2); ctx.fillRect(r * 0.82, -r * 0.13, r * 0.34, r * 0.26); ctx.restore(); }
      ctx.beginPath(); ctx.arc(0, 0, r * 0.92, 0, 7); ctx.fill();
      ctx.globalCompositeOperation = "destination-out";
      ctx.beginPath(); ctx.arc(0, 0, r * 0.34, 0, 7); ctx.fill();
      ctx.globalCompositeOperation = "source-over";
      ctx.strokeStyle = "rgba(0,0,0,.35)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, r * 0.62, 0, 7); ctx.stroke();
      ctx.restore();
    };

    const step = (now: number) => {
      raf = requestAnimationFrame(step);
      const dt = Math.min(0.05, (now - last) / 1000); last = now; frame++;
      const g = gRef.current; const t = now / 1000;
      const playing = screenRef.current === "playing";

      /* --- update --- */
      if (playing) {
        g.elapsed += dt;
        const k = keysRef.current;
        let dx = (k.has("d") || k.has("arrowright") ? 1 : 0) - (k.has("a") || k.has("arrowleft") ? 1 : 0) + joyRef.current.x;
        let dy = (k.has("s") || k.has("arrowdown") ? 1 : 0) - (k.has("w") || k.has("arrowup") ? 1 : 0) + joyRef.current.y;
        const len = Math.hypot(dx, dy); if (len > 1) { dx /= len; dy /= len; }
        const sprint = k.has("shift") || sprintTouchRef.current;
        const speed = sprint ? 350 : 235;
        g.moving = len > 0.12;
        if (g.moving) { g.walk += dt * (sprint ? 13 : 10); if (Math.abs(dx) > 0.1) g.face = dx > 0 ? 1 : -1; }
        let nx = g.px + dx * speed * dt, ny = g.py + dy * speed * dt;
        // conveyor in power core pushes east
        if (g.repaired[3] && g.px > 3000 && g.px < 3480 && g.py > 500 && g.py < 560) nx += 120 * dt;
        // gates
        for (const gate of GATES) {
          if (!g.repaired[gate.mech]) {
            if (g.px < gate.x - 14 && nx >= gate.x - 14) { nx = gate.x - 14; if (frame % 90 === 0) showToast(`Sealed gate — repair the ${MECHS[gate.mech].name} to pass.`); }
            if (g.px > gate.x + 14 && nx <= gate.x + 14) nx = gate.x + 14;
          }
        }
        // buildings collision (feet point)
        for (const [bx, by, bw, bh] of BUILDINGS) {
          if (nx > bx - 12 && nx < bx + bw + 12 && ny > by + bh - 26 && ny < by + bh + 16) ny = g.py;
        }
        g.px = Math.max(30, Math.min(WORLD_W - 30, nx));
        g.py = Math.max(190, Math.min(WORLD_H - 40, ny));
        // jump physics
        if (g.pz > 0 || g.vz > 0) { g.pz += g.vz * dt; g.vz -= 1400 * dt; if (g.pz <= 0) { g.pz = 0; g.vz = 0; } }
        g.invuln = Math.max(0, g.invuln - dt);
        g.district = Math.min(5, Math.floor(g.px / 700));
        // collectibles
        for (const p of PARTS) if (!g.partsTaken.has(p.id) && Math.hypot(p.x - g.px, p.y - g.py) < 42) {
          g.partsTaken.add(p.id); g.parts++; audio.tone(1180, 0.12, "triangle", 0.1); showToast(`Brass gear part collected (${g.parts} carried)`);
        }
        for (const c of CRYSTALS) if (!g.crystalsTaken.has(c.id) && Math.hypot(c.x - g.px, c.y - g.py) < 42) {
          g.crystalsTaken.add(c.id); g.crystals++; audio.tone(1560, 0.3, "sine", 0.1); showToast(`Time crystal ${g.crystals}/8 — it hums with a stolen second.`);
        }
        // hazards
        for (const s of STEAM) {
          const active = (t + s.x) % 3 < 1.7;
          if (active && g.pz < 26 && Math.hypot(s.x - g.px, s.y - g.py) < 40) damage(14, "Scalded by a steam vent! Time your crossing.");
        }
        for (const p of PISTONS) {
          const py2 = p.y + Math.sin(t * 1.6 + p.phase) * 95;
          if (g.pz < 30 && Math.abs(p.x - g.px) < 44 && Math.abs(py2 - g.py) < 44) damage(18, "Clipped by a crusher piston!");
        }
        for (const s of SPARKS) {
          const active = (t * 1.4 + s.x) % 2 < 1.1;
          if (active && Math.hypot(s.x - g.px, s.y - g.py) < 46) damage(12, "Electric sparks bite! Wait for the lull.");
        }
        for (const pit of PITS) {
          if (g.pz < 8 && g.px > pit.x && g.px < pit.x + pit.w && g.py > pit.y && g.py < pit.y + pit.h) {
            g.health -= 15; audio.noise(0.3, 0.1);
            if (g.health <= 0) { g.health = 0; setScreen("gameover"); }
            else { g.px = g.checkpoint.x; g.py = g.checkpoint.y; g.invuln = 1.5; showToast("You fall into the gear pit and crawl out at the checkpoint. Jump (Space) to cross!"); }
          }
        }
        // repair hold
        const near = nearestInteract();
        const ci = currentMech();
        let promptText = "";
        if (near?.kind === "note") promptText = `F — Read ${near.note.title.split("—")[0].trim()}`;
        else if (near?.kind === "mech") {
          const m = MECHS[near.index];
          if (near.index !== ci) promptText = `${m.name} (repair the ${MECHS[ci].name} first)`;
          else if (g.parts < m.parts) promptText = `${m.name} needs ${m.parts} gear parts (you have ${g.parts})`;
          else if (!g.puzzleDone[near.index]) promptText = `F — Open the ${m.name} mechanism`;
          else promptText = `Hold F — Repair the ${m.name}`;
        }
        if (promptText !== promptRef.current) { promptRef.current = promptText; setPrompt(promptText); }
        if (interactHeldRef.current && near?.kind === "mech" && near.index === ci && g.puzzleDone[ci] && g.parts >= MECHS[ci].parts) {
          g.repairProg += dt / 2.6;
          if (frame % 9 === 0) { audio.tone(220 + Math.random() * 160, 0.06, "square", 0.045); }
          if (g.repairProg >= 1) completeRepair(ci);
        } else if (g.repairProg > 0) g.repairProg = Math.max(0, g.repairProg - dt * 0.7);
        // ticking sound grows as time returns
        tickAcc += dt;
        const tickEvery = g.repaired.filter(Boolean).length ? 1 : 2.6;
        if (tickAcc > tickEvery) { tickAcc = 0; audio.tone(1900, 0.03, "square", 0.018); }
      }
      // camera
      const camTX = screenRef.current === "start" ? 420 + Math.sin(t * 0.12) * 180 : g.px + g.peekX;
      const camTY = screenRef.current === "start" ? 360 : g.py + g.peekY;
      g.camX += (camTX - g.camX) * Math.min(1, dt * 5);
      g.camY += (camTY - g.camY) * Math.min(1, dt * 5);
      g.peekX *= 0.96; g.peekY *= 0.96;

      /* --- draw --- */
      const scale = Math.max(0.62, Math.min(1.15, W / 950));
      const ox = W / 2 - g.camX * scale, oy = H / 2 - g.camY * scale;
      const X = (x: number) => ox + x * scale, Y = (y: number) => oy + y * scale;
      ctx.fillStyle = "#0d0a12"; ctx.fillRect(0, 0, W, H);
      // cavern backdrop
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, "#171126"); grad.addColorStop(0.45, "#241722"); grad.addColorStop(1, "#120d0a");
      ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
      // stalactites + crystals on cave wall
      ctx.fillStyle = "#0a0714";
      for (let i = 0; i < 40; i++) {
        const sx = ((i * 173) % 4400) * scale + ox - 100, sw = 26 + (i % 5) * 12, sh = 50 + (i % 7) * 22;
        if (sx < -80 || sx > W + 80) continue;
        ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(sx + sw, 0); ctx.lineTo(sx + sw / 2, sh); ctx.closePath(); ctx.fill();
      }
      for (let i = 0; i < 26; i++) {
        const cx = ((i * 331 + 90) % 4300), cy = 60 + (i % 4) * 34;
        const sx = X(cx); if (sx < -30 || sx > W + 30) continue;
        const awake = DISTRICTS[Math.min(5, Math.floor(cx / 700))] && g.repaired[Math.max(0, Math.min(5, Math.floor(cx / 700) - 1))] || cx < 700;
        ctx.fillStyle = awake ? `rgba(45,212,191,${0.55 + Math.sin(t * 2 + i) * 0.25})` : "rgba(120,130,150,.35)";
        ctx.beginPath(); ctx.moveTo(sx, Y(cy) - 16 * scale); ctx.lineTo(sx + 7 * scale, Y(cy)); ctx.lineTo(sx, Y(cy) + 10 * scale); ctx.lineTo(sx - 7 * scale, Y(cy)); ctx.closePath(); ctx.fill();
      }
      // district floors
      DISTRICTS.forEach((d, di) => {
        const unfrozen = di === 0 || g.repaired[di - 1] || (di === 5 && g.repaired[4]);
        ctx.fillStyle = unfrozen ? d.tint : d.frozenTint;
        ctx.fillRect(X(d.x0), Y(150), (d.x1 - d.x0) * scale, (WORLD_H - 150) * scale);
        // floor plates
        ctx.strokeStyle = "rgba(0,0,0,.28)"; ctx.lineWidth = 1;
        for (let fx = d.x0; fx <= d.x1; fx += 70) { ctx.beginPath(); ctx.moveTo(X(fx), Y(150)); ctx.lineTo(X(fx), Y(WORLD_H)); ctx.stroke(); }
        for (let fy = 220; fy <= WORLD_H; fy += 70) { ctx.beginPath(); ctx.moveTo(X(d.x0), Y(fy)); ctx.lineTo(X(d.x1), Y(fy)); ctx.stroke(); }
        // street
        ctx.fillStyle = unfrozen ? "rgba(217,164,65,.10)" : "rgba(160,180,220,.06)";
        ctx.fillRect(X(d.x0), Y(315), (d.x1 - d.x0) * scale, 95 * scale);
        // lamps
        for (let lx = d.x0 + 90; lx < d.x1; lx += 175) {
          const on = unfrozen;
          ctx.strokeStyle = "#3a2a18"; ctx.lineWidth = 4 * scale;
          ctx.beginPath(); ctx.moveTo(X(lx), Y(300)); ctx.lineTo(X(lx), Y(238)); ctx.stroke();
          const lg = ctx.createRadialGradient(X(lx), Y(232), 2, X(lx), Y(232), 46 * scale);
          lg.addColorStop(0, on ? "rgba(255,196,86,.85)" : "rgba(150,170,210,.25)"); lg.addColorStop(1, "rgba(255,196,86,0)");
          ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(X(lx), Y(232), 46 * scale, 0, 7); ctx.fill();
          ctx.fillStyle = on ? "#ffd98a" : "#8fa3c4"; ctx.beginPath(); ctx.arc(X(lx), Y(232), 6 * scale, 0, 7); ctx.fill();
        }
        // district sign
        ctx.fillStyle = "rgba(0,0,0,.45)"; const label = d.name.toUpperCase();
        ctx.font = `600 ${Math.max(10, 13 * scale)}px Georgia`; const tw = ctx.measureText(label).width;
        ctx.fillRect(X(d.x0 + 24), Y(168), tw + 18, 24 * scale);
        ctx.fillStyle = unfrozen ? "#e8c37a" : "#93a7c9"; ctx.fillText(label, X(d.x0 + 33), Y(168) + 17 * scale);
      });
      // flooded water (pump district) — still & icy until repaired, then drains/flows
      ctx.fillStyle = g.repaired[0] ? "rgba(45,160,190,.20)" : "rgba(140,180,230,.30)";
      ctx.fillRect(X(700), Y(440), 700 * scale, 180 * scale);
      ctx.strokeStyle = "rgba(190,230,255,.5)"; ctx.lineWidth = 1.5;
      for (let i = 0; i < 8; i++) {
        const wy = 470 + i * 20, off = g.repaired[0] ? Math.sin(t * 2 + i) * 14 : 0;
        ctx.beginPath(); ctx.moveTo(X(720 + off), Y(wy)); ctx.lineTo(X(900 + off), Y(wy)); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(X(1050 - off), Y(wy)); ctx.lineTo(X(1240 - off), Y(wy)); ctx.stroke();
      }
      // conveyor belt
      ctx.fillStyle = "#241a20"; ctx.fillRect(X(3000), Y(500), 480 * scale, 60 * scale);
      ctx.strokeStyle = "#d9a441"; ctx.lineWidth = 2; ctx.strokeRect(X(3000), Y(500), 480 * scale, 60 * scale);
      ctx.fillStyle = "rgba(217,164,65,.6)";
      for (let i = 0; i < 12; i++) { const bx = 3020 + ((i * 42 + (g.repaired[3] ? t * 120 : 0)) % 450); ctx.fillRect(X(bx), Y(506), 5 * scale, 48 * scale); }
      // train tracks + bridge planks
      ctx.strokeStyle = "#6b4a26"; ctx.lineWidth = 5 * scale;
      ctx.beginPath(); ctx.moveTo(X(2800), Y(455)); ctx.lineTo(X(3500), Y(455)); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(X(2800), Y(485)); ctx.lineTo(X(3500), Y(485)); ctx.stroke();
      // pits
      for (const pit of PITS) {
        ctx.fillStyle = "#050308"; ctx.fillRect(X(pit.x), Y(pit.y), pit.w * scale, pit.h * scale);
        ctx.strokeStyle = "#b87333"; ctx.lineWidth = 3; ctx.strokeRect(X(pit.x), Y(pit.y), pit.w * scale, pit.h * scale);
        gear(X(pit.x + pit.w / 2), Y(pit.y + pit.h / 2), 26 * scale, t * 0.7, "rgba(184,115,51,.5)", 8);
      }
      // giant background gears per district
      DISTRICTS.forEach((d, di) => {
        const unfrozen = di === 0 || g.repaired[di - 1];
        const ang = unfrozen ? t * (di % 2 ? -0.25 : 0.25) : di * 0.7;
        gear(X(d.x0 + 180), Y(120), 78 * scale, ang, unfrozen ? "rgba(184,115,51,.55)" : "rgba(110,125,155,.4)", 12);
        gear(X(d.x0 + 520), Y(95), 54 * scale, -ang * 1.4, unfrozen ? "rgba(217,164,65,.45)" : "rgba(110,125,155,.32)", 10);
      });
      // Grand Clock tower
      (() => {
        const cx = X(3960), cy = Y(210), r = 118 * scale;
        ctx.fillStyle = "#2a1c10"; ctx.fillRect(cx - 70 * scale, cy, 140 * scale, 190 * scale);
        ctx.fillStyle = "#3a2814"; ctx.beginPath(); ctx.moveTo(cx - 84 * scale, cy); ctx.lineTo(cx, cy - 150 * scale); ctx.lineTo(cx + 84 * scale, cy); ctx.closePath(); ctx.fill();
        const face = ctx.createRadialGradient(cx, cy - 30 * scale, 6, cx, cy - 30 * scale, r);
        face.addColorStop(0, g.repaired[5] ? "#fff3d0" : "#cfd9ea"); face.addColorStop(1, g.repaired[5] ? "#d9a441" : "#7787a5");
        ctx.fillStyle = face; ctx.beginPath(); ctx.arc(cx, cy - 30 * scale, r * 0.78, 0, 7); ctx.fill();
        ctx.strokeStyle = "#8a5a1e"; ctx.lineWidth = 7 * scale; ctx.stroke();
        ctx.fillStyle = "#2a1c10"; ctx.font = `bold ${15 * scale}px Georgia`; ctx.textAlign = "center";
        for (let h = 1; h <= 12; h++) { const a = (h / 12) * Math.PI * 2 - Math.PI / 2; ctx.fillText(String(h), cx + Math.cos(a) * r * 0.62, cy - 30 * scale + Math.sin(a) * r * 0.62 + 5); }
        const mins = g.repaired.filter(Boolean).length * 9;
        const ma = (mins / 60) * Math.PI * 2 - Math.PI / 2;
        ctx.strokeStyle = "#1c1208"; ctx.lineWidth = 6 * scale; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(cx, cy - 30 * scale); ctx.lineTo(cx, cy - 30 * scale - r * 0.42); ctx.stroke(); // hour at 12
        ctx.lineWidth = 4 * scale;
        ctx.beginPath(); ctx.moveTo(cx, cy - 30 * scale); ctx.lineTo(cx + Math.cos(ma) * r * 0.6, cy - 30 * scale + Math.sin(ma) * r * 0.6); ctx.stroke();
        ctx.textAlign = "left";
      })();
      // gates
      for (const gate of GATES) {
        const open = g.repaired[gate.mech];
        ctx.fillStyle = "#3a2814"; ctx.fillRect(X(gate.x - 12), Y(170), 24 * scale, 520 * scale);
        if (!open) {
          ctx.strokeStyle = "rgba(217,164,65,.85)"; ctx.lineWidth = 4 * scale;
          for (let gy = 200; gy < 680; gy += 44) { ctx.beginPath(); ctx.moveTo(X(gate.x - 12), Y(gy)); ctx.lineTo(X(gate.x + 12), Y(gy)); ctx.stroke(); }
          gear(X(gate.x), Y(360), 30 * scale, 0.4, "#d9a441", 9);
          ctx.fillStyle = "#f3e5c8"; ctx.font = `bold ${12 * scale}px Georgia`; ctx.textAlign = "center";
          ctx.fillText("SEALED", X(gate.x), Y(320)); ctx.textAlign = "left";
        } else {
          ctx.fillStyle = "rgba(45,212,191,.8)"; ctx.beginPath(); ctx.arc(X(gate.x), Y(200), 7 * scale, 0, 7); ctx.fill();
        }
      }
      // buildings (2.5D extruded)
      for (const [bx, by, bw, bh, di] of BUILDINGS) {
        const unfrozen = di === 0 || g.repaired[di - 1];
        const lift = 34 * scale;
        ctx.fillStyle = unfrozen ? "#4a3018" : "#2c3242";
        ctx.fillRect(X(bx), Y(by) - lift, bw * scale, bh * scale); // facade
        ctx.fillStyle = unfrozen ? "#6b4423" : "#3d465c";
        ctx.beginPath(); ctx.moveTo(X(bx), Y(by) - lift); ctx.lineTo(X(bx + 18), Y(by) - lift - 18 * scale); ctx.lineTo(X(bx + bw + 18), Y(by) - lift - 18 * scale); ctx.lineTo(X(bx + bw), Y(by) - lift); ctx.closePath(); ctx.fill(); // roof
        ctx.fillStyle = unfrozen ? "#38240f" : "#232936";
        ctx.beginPath(); ctx.moveTo(X(bx + bw), Y(by) - lift); ctx.lineTo(X(bx + bw + 18), Y(by) - lift - 18 * scale); ctx.lineTo(X(bx + bw + 18), Y(by + bh) - lift - 18 * scale); ctx.lineTo(X(bx + bw), Y(by + bh) - lift); ctx.closePath(); ctx.fill();
        // windows
        for (let wy = 0; wy < 3; wy++) for (let wx = 0; wx < 3; wx++) {
          const lit = unfrozen && ((wx * 7 + wy * 3 + bx) % 4 !== 0);
          ctx.fillStyle = lit ? "rgba(255,205,110,.95)" : "rgba(140,160,195,.35)";
          ctx.fillRect(X(bx + 16 + wx * (bw - 40) / 2), Y(by + 14 + wy * (bh - 34) / 2) - lift, 15 * scale, 19 * scale);
        }
        // chimney steam
        if (unfrozen) {
          for (let i = 0; i < 3; i++) {
            const ph = (t * 0.5 + i / 3 + bx * 0.01) % 1;
            ctx.fillStyle = `rgba(230,235,245,${0.28 * (1 - ph)})`;
            ctx.beginPath(); ctx.arc(X(bx + bw - 18) + ph * 22 * scale, Y(by) - lift - 24 * scale - ph * 56 * scale, (6 + ph * 13) * scale, 0, 7); ctx.fill();
          }
        }
      }
      // elevator tower shaft (moves after repair)
      (() => {
        const ex = X(1760), top = Y(150), bot = Y(300);
        ctx.strokeStyle = "#8a5a1e"; ctx.lineWidth = 5 * scale;
        ctx.beginPath(); ctx.moveTo(ex - 46 * scale, top); ctx.lineTo(ex - 46 * scale, bot); ctx.moveTo(ex + 46 * scale, top); ctx.lineTo(ex + 46 * scale, bot); ctx.stroke();
        const cabY = g.repaired[1] ? top + (Math.sin(t * 0.8) * 0.5 + 0.5) * (bot - top - 54 * scale) : bot - 54 * scale;
        ctx.fillStyle = "#5a3a1a"; ctx.fillRect(ex - 40 * scale, cabY, 80 * scale, 54 * scale);
        ctx.fillStyle = g.repaired[1] ? "#ffd98a" : "#8fa3c4"; ctx.fillRect(ex - 28 * scale, cabY + 9 * scale, 56 * scale, 26 * scale);
      })();
      // citizens
      for (const [cx2, cy2, di] of CITIZENS) {
        const awake = di === 0 || g.repaired[di - 1];
        const bob = awake ? Math.sin(t * 2.4 + cx2) * 2.5 : 0;
        const sx = X(cx2), sy = Y(cy2) + bob * scale;
        ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.beginPath(); ctx.ellipse(sx, Y(cy2) + 4, 15 * scale, 5 * scale, 0, 0, 7); ctx.fill();
        if (awake) { const gl = ctx.createRadialGradient(sx, sy - 26 * scale, 2, sx, sy - 26 * scale, 40 * scale); gl.addColorStop(0, "rgba(255,205,110,.5)"); gl.addColorStop(1, "rgba(255,205,110,0)"); ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(sx, sy - 26 * scale, 40 * scale, 0, 7); ctx.fill(); }
        ctx.fillStyle = awake ? "#7a4a6b" : "#7d8aa5";
        ctx.beginPath(); ctx.moveTo(sx - 12 * scale, sy); ctx.lineTo(sx - 8 * scale, sy - 34 * scale); ctx.lineTo(sx + 8 * scale, sy - 34 * scale); ctx.lineTo(sx + 12 * scale, sy); ctx.closePath(); ctx.fill();
        ctx.fillStyle = awake ? "#f0c8a0" : "#a7b4c9"; ctx.beginPath(); ctx.arc(sx, sy - 42 * scale, 9 * scale, 0, 7); ctx.fill();
        ctx.fillStyle = awake ? "#3a2814" : "#5d6b84"; ctx.fillRect(sx - 10 * scale, sy - 52 * scale, 20 * scale, 5 * scale);
        if (!awake) { ctx.strokeStyle = "rgba(200,220,255,.55)"; ctx.lineWidth = 1.4; ctx.strokeRect(sx - 13 * scale, sy - 54 * scale, 26 * scale, 56 * scale); }
      }
      // notes
      for (const n of NOTES) {
        const read = g.notesRead.has(n.id); const sx = X(n.x), sy = Y(n.y) + Math.sin(t * 2 + n.x) * 3 * scale;
        ctx.fillStyle = read ? "rgba(201,171,124,.55)" : "#f3e5c8";
        ctx.save(); ctx.translate(sx, sy - 16 * scale); ctx.rotate(-0.12);
        ctx.fillRect(-11 * scale, -14 * scale, 22 * scale, 28 * scale);
        ctx.strokeStyle = "#8a5a1e"; ctx.lineWidth = 1.5; ctx.strokeRect(-11 * scale, -14 * scale, 22 * scale, 28 * scale);
        ctx.strokeStyle = "rgba(90,58,26,.8)";
        for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-7 * scale, (-6 + i * 6) * scale); ctx.lineTo(7 * scale, (-6 + i * 6) * scale); ctx.stroke(); }
        ctx.restore();
        if (!read) { ctx.fillStyle = "#2dd4bf"; ctx.font = `bold ${15 * scale}px Georgia`; ctx.textAlign = "center"; ctx.fillText("!", sx, sy - 38 * scale); ctx.textAlign = "left"; }
      }
      // collectibles
      for (const p of PARTS) if (!g.partsTaken.has(p.id)) {
        const bob = Math.sin(t * 3 + p.x) * 4;
        gear(X(p.x), Y(p.y) - 14 * scale + bob * scale, 15 * scale, t * 1.6 + p.x, "#e8b34b", 8);
        ctx.fillStyle = "rgba(255,220,140,.9)"; ctx.beginPath(); ctx.arc(X(p.x), Y(p.y) - 14 * scale + bob * scale, 3.4 * scale, 0, 7); ctx.fill();
      }
      for (const c of CRYSTALS) if (!g.crystalsTaken.has(c.id)) {
        const bob = Math.sin(t * 2.6 + c.x) * 5, sx = X(c.x), sy = Y(c.y) - 18 * scale + bob * scale;
        const gl = ctx.createRadialGradient(sx, sy, 2, sx, sy, 34 * scale);
        gl.addColorStop(0, "rgba(45,212,191,.65)"); gl.addColorStop(1, "rgba(45,212,191,0)");
        ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(sx, sy, 34 * scale, 0, 7); ctx.fill();
        ctx.fillStyle = "#5eead4";
        ctx.beginPath(); ctx.moveTo(sx, sy - 18 * scale); ctx.lineTo(sx + 9 * scale, sy); ctx.lineTo(sx, sy + 14 * scale); ctx.lineTo(sx - 9 * scale, sy); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,.85)";
        ctx.beginPath(); ctx.moveTo(sx, sy - 18 * scale); ctx.lineTo(sx + 4 * scale, sy - 2 * scale); ctx.lineTo(sx, sy + 6 * scale); ctx.lineTo(sx - 4 * scale, sy - 2 * scale); ctx.closePath(); ctx.fill();
      }
      // mechanisms
      MECHS.forEach((m, i) => {
        const sx = X(m.x), sy = Y(m.y); const done = g.repaired[i];
        const isTarget = i === currentMech();
        // pipes
        ctx.strokeStyle = "#7a4a22"; ctx.lineWidth = 9 * scale; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(sx - 70 * scale, sy + 6); ctx.lineTo(sx - 34 * scale, sy + 6); ctx.moveTo(sx + 34 * scale, sy + 6); ctx.lineTo(sx + 70 * scale, sy + 6); ctx.stroke();
        // body
        ctx.fillStyle = done ? "#5a3a1a" : "#333c4e";
        ctx.fillRect(sx - 42 * scale, sy - 66 * scale, 84 * scale, 72 * scale);
        ctx.fillStyle = done ? "#7a4f22" : "#414c63";
        ctx.fillRect(sx - 42 * scale, sy - 66 * scale, 84 * scale, 14 * scale);
        ctx.strokeStyle = isTarget ? "#2dd4bf" : "#1c1208"; ctx.lineWidth = isTarget ? 3 : 2;
        ctx.strokeRect(sx - 42 * scale, sy - 66 * scale, 84 * scale, 72 * scale);
        // main gear on machine
        gear(sx, sy - 30 * scale, 27 * scale, done ? t * 1.8 : i * 0.8, done ? "#e8b34b" : "#8fa3c4", 9);
        // status light
        ctx.fillStyle = done ? "#4ade80" : (Math.sin(t * 5) > 0 ? "#f87171" : "#7f1d1d");
        ctx.beginPath(); ctx.arc(sx + 32 * scale, sy - 58 * scale, 5.5 * scale, 0, 7); ctx.fill();
        // steam when working
        if (done) for (let s2 = 0; s2 < 3; s2++) {
          const ph = (t * 0.7 + s2 / 3) % 1;
          ctx.fillStyle = `rgba(235,240,250,${0.3 * (1 - ph)})`;
          ctx.beginPath(); ctx.arc(sx - 30 * scale + ph * 16 * scale, sy - 72 * scale - ph * 44 * scale, (5 + ph * 11) * scale, 0, 7); ctx.fill();
        }
        // label
        ctx.font = `600 ${Math.max(10, 12.5 * scale)}px Georgia`; ctx.textAlign = "center";
        const lw = ctx.measureText(m.name).width;
        ctx.fillStyle = "rgba(10,6,4,.72)"; ctx.fillRect(sx - lw / 2 - 8, sy + 12 * scale, lw + 16, 20 * scale);
        ctx.fillStyle = done ? "#4ade80" : "#f3e5c8";
        ctx.fillText(done ? `${m.name} ✓` : m.name, sx, sy + 26 * scale);
        ctx.textAlign = "left";
      });
      // objective beam
      if (screenRef.current === "playing" || screenRef.current === "paused") {
        const tp = targetPos(); const sx = X(tp.x), sy = Y(tp.y);
        const bg = ctx.createLinearGradient(0, sy - 260 * scale, 0, sy);
        bg.addColorStop(0, "rgba(45,212,191,0)"); bg.addColorStop(1, "rgba(45,212,191,.4)");
        ctx.fillStyle = bg; ctx.fillRect(sx - 9 * scale, sy - 260 * scale, 18 * scale, 260 * scale);
        ctx.fillStyle = "#2dd4bf";
        const bounce = Math.sin(t * 4) * 6 * scale;
        ctx.beginPath(); ctx.moveTo(sx, sy - 92 * scale + bounce); ctx.lineTo(sx - 11 * scale, sy - 112 * scale + bounce); ctx.lineTo(sx + 11 * scale, sy - 112 * scale + bounce); ctx.closePath(); ctx.fill();
      }
      // hazards
      for (const s of STEAM) {
        const active = (t + s.x) % 3 < 1.7; const sx = X(s.x), sy = Y(s.y);
        ctx.fillStyle = "#4a3018"; ctx.beginPath(); ctx.ellipse(sx, sy, 26 * scale, 10 * scale, 0, 0, 7); ctx.fill();
        ctx.strokeStyle = "#d9a441"; ctx.lineWidth = 2; ctx.stroke();
        if (active) for (let i = 0; i < 5; i++) {
          const ph = (t * 1.6 + i / 5) % 1;
          ctx.fillStyle = `rgba(240,246,255,${0.5 * (1 - ph)})`;
          ctx.beginPath(); ctx.arc(sx + Math.sin(ph * 9 + s.x) * 9 * scale, sy - ph * 92 * scale, (8 + ph * 17) * scale, 0, 7); ctx.fill();
        } else { ctx.fillStyle = "rgba(240,246,255,.35)"; ctx.beginPath(); ctx.arc(sx, sy - 8 * scale, 6 * scale, 0, 7); ctx.fill(); }
      }
      for (const p of PISTONS) {
        const py2 = p.y + Math.sin(t * 1.6 + p.phase) * 95; const sx = X(p.x), sy = Y(py2);
        ctx.strokeStyle = "#6b4a26"; ctx.lineWidth = 8 * scale;
        ctx.beginPath(); ctx.moveTo(sx, Y(160)); ctx.lineTo(sx, sy - 30 * scale); ctx.stroke();
        ctx.fillStyle = "#8a3b2e"; ctx.fillRect(sx - 38 * scale, sy - 32 * scale, 76 * scale, 58 * scale);
        ctx.fillStyle = "#c0563f"; ctx.fillRect(sx - 38 * scale, sy + 16 * scale, 76 * scale, 10 * scale);
        ctx.fillStyle = "#f3e5c8"; ctx.font = `bold ${13 * scale}px Georgia`; ctx.textAlign = "center"; ctx.fillText("!", sx, sy + 2); ctx.textAlign = "left";
      }
      for (const s of SPARKS) {
        const active = (t * 1.4 + s.x) % 2 < 1.1; const sx = X(s.x), sy = Y(s.y);
        ctx.fillStyle = "#2a2a3a"; ctx.fillRect(sx - 12 * scale, sy - 40 * scale, 24 * scale, 44 * scale);
        ctx.fillStyle = "#5eead4"; ctx.beginPath(); ctx.arc(sx, sy - 46 * scale, 8 * scale, 0, 7); ctx.fill();
        if (active) {
          ctx.strokeStyle = "rgba(94,234,212,.9)"; ctx.lineWidth = 2;
          for (let i = 0; i < 4; i++) {
            ctx.beginPath(); let px2 = sx, py3 = sy - 46 * scale; ctx.moveTo(px2, py3);
            for (let seg = 0; seg < 3; seg++) { px2 += (Math.random() - 0.5) * 46 * scale; py3 += 16 * scale; ctx.lineTo(px2, py3); }
            ctx.stroke();
          }
          ctx.strokeStyle = "rgba(94,234,212,.35)"; ctx.beginPath(); ctx.arc(sx, sy, 46 * scale, 0, 7); ctx.stroke();
        }
      }
      // frozen particles in unrepaired districts / drifting motes elsewhere
      for (let i = 0; i < 70; i++) {
        const baseX = (i * 613) % WORLD_W, baseY = 190 + ((i * 197) % 470);
        const di = Math.min(5, Math.floor(baseX / 700));
        const awake = di === 0 || g.repaired[di - 1];
        const px3 = baseX + (awake ? Math.sin(t * 0.7 + i) * 16 : 0);
        const py4 = baseY + (awake ? Math.cos(t * 0.5 + i * 2) * 12 : 0);
        const sx = X(px3); if (sx < 0 || sx > W) continue;
        ctx.fillStyle = awake ? "rgba(255,214,140,.55)" : "rgba(190,215,255,.8)";
        ctx.beginPath(); ctx.arc(sx, Y(py4), awake ? 2 : 2.6, 0, 7); ctx.fill();
      }
      /* --- player inventor --- */
      (() => {
        const sx = X(g.px), groundY = Y(g.py), sy = groundY - g.pz * scale;
        ctx.fillStyle = "rgba(0,0,0,.45)"; ctx.beginPath();
        ctx.ellipse(sx, groundY + 4, Math.max(8, 17 * scale - g.pz * 0.05), 6 * scale, 0, 0, 7); ctx.fill();
        if (g.invuln > 0 && Math.floor(t * 14) % 2 === 0) ctx.globalAlpha = 0.45;
        const legSwing = g.moving && g.pz === 0 ? Math.sin(g.walk) * 11 * scale : 0;
        ctx.strokeStyle = "#2c2118"; ctx.lineWidth = 7 * scale; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(sx, sy - 22 * scale); ctx.lineTo(sx + legSwing, sy - 1); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(sx, sy - 22 * scale); ctx.lineTo(sx - legSwing, sy - 1); ctx.stroke();
        // backpack with glow
        const bx2 = sx - g.face * 13 * scale;
        const gl = ctx.createRadialGradient(bx2, sy - 36 * scale, 2, bx2, sy - 36 * scale, 34 * scale);
        gl.addColorStop(0, "rgba(45,212,191,.55)"); gl.addColorStop(1, "rgba(45,212,191,0)");
        ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(bx2, sy - 36 * scale, 34 * scale, 0, 7); ctx.fill();
        ctx.fillStyle = "#8a5a1e"; ctx.fillRect(bx2 - 8 * scale, sy - 50 * scale, 16 * scale, 26 * scale);
        gear(bx2, sy - 37 * scale, 8 * scale, t * 2.4, "#e8b34b", 7);
        // coat
        ctx.fillStyle = "#14655c";
        ctx.beginPath(); ctx.moveTo(sx - 11 * scale, sy - 16 * scale); ctx.lineTo(sx - 8 * scale, sy - 48 * scale);
        ctx.lineTo(sx + 8 * scale, sy - 48 * scale); ctx.lineTo(sx + 11 * scale, sy - 16 * scale); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#d9a441"; ctx.fillRect(sx - 9 * scale, sy - 30 * scale, 18 * scale, 4 * scale);
        // arm + wrench
        const repairing = g.repairProg > 0;
        const armA = repairing ? Math.sin(t * 16) * 0.5 : (g.moving ? Math.sin(g.walk) * 0.5 : 0.15);
        const hx = sx + g.face * (13 + Math.cos(armA) * 6) * scale, hy = sy - 34 * scale + Math.sin(armA) * 9 * scale;
        ctx.strokeStyle = "#14655c"; ctx.lineWidth = 6.5 * scale;
        ctx.beginPath(); ctx.moveTo(sx + g.face * 6 * scale, sy - 44 * scale); ctx.lineTo(hx, hy); ctx.stroke();
        ctx.strokeStyle = "#c9cfd8"; ctx.lineWidth = 4 * scale;
        ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + g.face * 13 * scale, hy - 9 * scale); ctx.stroke();
        ctx.beginPath(); ctx.arc(hx + g.face * 15 * scale, hy - 11 * scale, 5 * scale, 0.6, 5.4); ctx.stroke();
        if (repairing && frame % 3 === 0) {
          ctx.strokeStyle = "rgba(255,220,120,.95)"; ctx.lineWidth = 1.6;
          for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(hx + g.face * 16 * scale, hy - 10 * scale); ctx.lineTo(hx + g.face * 16 * scale + (Math.random() - 0.5) * 30, hy - 10 * scale + (Math.random() - 0.5) * 30); ctx.stroke(); }
        }
        // head, hat, goggles
        ctx.fillStyle = "#f0c8a0"; ctx.beginPath(); ctx.arc(sx, sy - 58 * scale, 10.5 * scale, 0, 7); ctx.fill();
        ctx.fillStyle = "#4a3018"; ctx.fillRect(sx - 13 * scale, sy - 68 * scale, 26 * scale, 5 * scale);
        ctx.fillRect(sx - 8.5 * scale, sy - 81 * scale, 17 * scale, 14 * scale);
        ctx.fillStyle = "#2dd4bf"; ctx.fillRect(sx - 8.5 * scale, sy - 70 * scale, 17 * scale, 3.4 * scale);
        ctx.fillStyle = "#1c1208";
        ctx.beginPath(); ctx.arc(sx + g.face * 4.5 * scale, sy - 58 * scale, 1.8 * scale, 0, 7); ctx.fill();
        ctx.strokeStyle = "#8a5a1e"; ctx.lineWidth = 2.4 * scale;
        ctx.beginPath(); ctx.arc(sx + g.face * 4.5 * scale, sy - 58 * scale, 4.6 * scale, 0, 7); ctx.stroke();
        ctx.globalAlpha = 1;
      })();
      // vignette
      const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.42, W / 2, H / 2, Math.max(W, H) * 0.78);
      vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,.5)");
      ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);

      if (frame % 5 === 0) {
        const tp = targetPos();
        setHud({
          repaired: g.repaired.filter(Boolean).length, parts: g.parts, crystals: g.crystals,
          notes: g.notesRead.size, mainGears: g.mainGears, health: Math.max(0, Math.round(g.health)),
          district: g.district, prog: g.repairProg, elapsed: g.elapsed,
          angle: Math.atan2(tp.y - g.py, tp.x - g.px) * 180 / Math.PI + 90,
          dist: Math.round(Math.hypot(tp.x - g.px, tp.y - g.py) / 28),
        });
      }
    };
    raf = requestAnimationFrame(step);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* camera drag */
  const dragRef = useRef<{ x: number; y: number } | null>(null);
  const onCanvasPointer = (e: React.PointerEvent) => {
    if (e.type === "pointerdown") dragRef.current = { x: e.clientX, y: e.clientY };
    else if (e.type === "pointermove" && dragRef.current) {
      gRef.current.peekX = Math.max(-260, Math.min(260, (dragRef.current.x - e.clientX) * 1.4));
      gRef.current.peekY = Math.max(-160, Math.min(160, (dragRef.current.y - e.clientY) * 1.4));
    } else dragRef.current = null;
  };

  /* joystick */
  const joyBase = useRef<HTMLDivElement>(null);
  const onJoy = (e: React.PointerEvent) => {
    const el = joyBase.current; if (!el) return;
    if (e.type === "pointerup" || e.type === "pointercancel" || e.type === "pointerleave") {
      joyRef.current = { x: 0, y: 0 }; setKnob({ x: 0, y: 0 }); return;
    }
    const r = el.getBoundingClientRect();
    let dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
    let dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
    const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; }
    joyRef.current = { x: dx, y: dy }; setKnob({ x: dx * 30, y: dy * 30 });
  };

  const startGame = () => { audio.ensure(); audio.tone(440, 0.2, "triangle", 0.1); setScreen("playing"); showToast("Follow the teal beam. First: the Water Pump, east."); };

  return (
    <div data-safe-area-inset-root className="overflow-x-clip" style={{ boxSizing: "border-box", paddingTop: "var(--safe-area-inset-top)", height: "100dvh", background: "var(--bg)", display: "flex", flexDirection: "column" }}>
      <div ref={wrapRef} className="relative flex-1 min-h-0 overflow-hidden select-none">
        <canvas ref={canvasRef} className="absolute inset-0 touch-none"
          onPointerDown={onCanvasPointer} onPointerMove={onCanvasPointer} onPointerUp={onCanvasPointer} onPointerLeave={onCanvasPointer} />

        {/* ===== HUD ===== */}
        {screen !== "start" && (
          <>
            <div className="absolute top-2 left-2 right-2 flex flex-wrap items-start gap-2 pointer-events-none">
              <div className="rounded-xl px-3 py-2 pointer-events-auto" style={{ background: "rgba(18,13,10,.82)", border: "1px solid var(--line)" }}>
                <div className="text-[10px] tracking-[.25em]" style={{ color: "var(--muted)" }}>RISE2KING</div>
                <h1 className="font-display text-base sm:text-lg leading-tight">{DISTRICTS[hud.district].name}</h1>
                <div className="text-xs sm:text-sm" style={{ color: "var(--teal)" }}>{objective()}</div>
              </div>
              <div className="flex flex-wrap gap-1.5 pointer-events-auto ml-auto">
                <HudChip icon={<Wrench size={14} />} label={`${hud.repaired}/6 mechanisms`} />
                <HudChip icon={<Cog size={14} />} label={`${hud.parts} gear parts`} />
                <HudChip icon={<Cog size={14} color="#2dd4bf" />} label={`${hud.mainGears}/3 main gears`} />
                <HudChip icon={<Gem size={14} />} label={`${hud.crystals}/8 crystals`} />
                <HudChip icon={<BookOpen size={14} />} label={`${hud.notes}/5 notes`} />
                <div className="rounded-full px-3 py-1.5 flex items-center gap-1.5 text-sm font-bold" style={{ background: hud.repaired ? "rgba(58,40,16,.9)" : "rgba(30,38,56,.9)", border: "1px solid var(--line)", color: hud.repaired ? "#ffd98a" : "#b9c9e8" }}>
                  <Clock size={15} /> {clockText()} {hud.repaired === 0 ? "· frozen" : "· stirring"}
                </div>
                <button aria-label={muted ? "Unmute" : "Mute"} onClick={() => setMuted(m => !m)} className="rounded-full p-2" style={{ background: "rgba(18,13,10,.82)", border: "1px solid var(--line)", color: "var(--ink)" }}>
                  {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
                </button>
                <button aria-label="Journal" onClick={() => screen === "playing" && setScreen("journal")} className="rounded-full p-2" style={{ background: "rgba(18,13,10,.82)", border: "1px solid var(--line)", color: "var(--ink)" }}>
                  <BookOpen size={16} />
                </button>
                <button aria-label="Pause" onClick={() => screen === "playing" ? setScreen("paused") : screen === "paused" && setScreen("playing")} className="rounded-full p-2" style={{ background: "rgba(18,13,10,.82)", border: "1px solid var(--line)", color: "var(--ink)" }}>
                  {screen === "paused" ? <Play size={16} /> : <Pause size={16} />}
                </button>
              </div>
            </div>

            {/* health + compass */}
            <div className="absolute left-2 bottom-28 sm:bottom-3 flex flex-col gap-2 pointer-events-none">
              <div className="rounded-xl px-3 py-2" style={{ background: "rgba(18,13,10,.82)", border: "1px solid var(--line)" }}>
                <div className="flex items-center gap-1.5 text-xs mb-1"><Heart size={13} color="#f87171" /> Health {hud.health}</div>
                <div className="w-32 h-2.5 rounded-full overflow-hidden" style={{ background: "#3a2020" }}>
                  <div className="h-full rounded-full transition-all" style={{ width: `${hud.health}%`, background: hud.health > 35 ? "#4ade80" : "#f87171" }} />
                </div>
              </div>
              <div className="rounded-xl px-3 py-2 flex items-center gap-2" style={{ background: "rgba(18,13,10,.82)", border: "1px solid var(--line)" }}>
                <span className="inline-block" style={{ transform: `rotate(${hud.angle}deg)`, color: "var(--teal)", transition: "transform .15s linear" }}><ArrowUp size={20} /></span>
                <span className="text-xs">Objective<br />{hud.dist} m</span>
              </div>
            </div>

            {prompt && screen === "playing" && (
              <div className="absolute left-1/2 -translate-x-1/2 bottom-36 sm:bottom-24 rounded-full px-4 py-2 text-sm font-semibold whitespace-nowrap max-w-[94vw] overflow-hidden text-ellipsis"
                style={{ background: "rgba(10,40,38,.9)", border: "1px solid var(--teal)", color: "#ccfbf1" }}>{prompt}</div>
            )}
            {hud.prog > 0 && (
              <div className="absolute left-1/2 -translate-x-1/2 bottom-24 sm:bottom-14 w-64 max-w-[85vw]">
                <div className="text-center text-xs mb-1" style={{ color: "#ffd98a" }}>Repairing… keep holding!</div>
                <div className="h-3.5 rounded-full overflow-hidden" style={{ background: "rgba(0,0,0,.6)", border: "1px solid var(--brass)" }}>
                  <div className="h-full" style={{ width: `${hud.prog * 100}%`, background: "linear-gradient(90deg,#b87333,#ffd98a)" }} />
                </div>
              </div>
            )}
            {toast && (
              <div className="absolute left-1/2 -translate-x-1/2 top-24 sm:top-20 w-[92vw] max-w-md text-center rounded-xl px-4 py-2.5 text-sm pointer-events-none"
                style={{ background: "rgba(30,22,16,.94)", border: "1px solid var(--brass)", color: "var(--ink)" }}>{toast}</div>
            )}

            {/* mobile controls */}
            <div className="absolute bottom-3 left-3 sm:hidden">
              <div ref={joyBase} className="relative w-28 h-28 rounded-full touch-none"
                style={{ background: "rgba(18,13,10,.55)", border: "1.5px solid var(--line)" }}
                onPointerDown={onJoy} onPointerMove={e => e.buttons && onJoy(e)} onPointerUp={onJoy} onPointerCancel={onJoy} onPointerLeave={onJoy}>
                <div className="absolute left-1/2 top-1/2 w-12 h-12 rounded-full flex items-center justify-center"
                  style={{ transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))`, background: "rgba(217,164,65,.85)", color: "#1c1208" }}>
                  <Cog size={22} />
                </div>
              </div>
            </div>
            <div className="absolute bottom-3 right-3 flex items-end gap-2 sm:hidden">
              <button aria-label="Toggle sprint" onClick={() => { const v = !sprintOn; setSprintOn(v); sprintTouchRef.current = v; }}
                className="rounded-full w-14 h-14 text-[11px] font-bold"
                style={{ background: sprintOn ? "var(--teal)" : "rgba(18,13,10,.7)", color: sprintOn ? "#06231f" : "var(--ink)", border: "1.5px solid var(--line)" }}>SPRINT</button>
              <button aria-label="Jump" onPointerDown={e => { e.preventDefault(); jump(); }}
                className="rounded-full w-16 h-16 text-xs font-bold touch-none"
                style={{ background: "rgba(58,40,16,.85)", color: "#ffd98a", border: "1.5px solid var(--brass)" }}>JUMP</button>
              <button aria-label="Interact"
                onPointerDown={e => { e.preventDefault(); interactHeldRef.current = true; attemptInteract(); }}
                onPointerUp={() => { interactHeldRef.current = false; }} onPointerLeave={() => { interactHeldRef.current = false; }} onPointerCancel={() => { interactHeldRef.current = false; }}
                className="rounded-full w-[4.5rem] h-[4.5rem] text-xs font-bold touch-none flex flex-col items-center justify-center gap-0.5"
                style={{ background: "rgba(10,60,55,.9)", color: "#ccfbf1", border: "1.5px solid var(--teal)" }}>
                <Wrench size={20} />HOLD
              </button>
            </div>
            <div className="absolute bottom-2 right-3 hidden sm:block text-[11px] pointer-events-none" style={{ color: "rgba(243,229,200,.55)" }}>
              WASD move · Space jump · Shift sprint · F interact / hold to repair · drag to look · Esc pause
            </div>
          </>
        )}

        {/* ===== START ===== */}
        {screen === "start" && (
          <Overlay>
            <div className="w-full max-w-2xl rounded-3xl p-5 sm:p-8 my-auto" style={{ background: "rgba(22,15,10,.94)", border: "1.5px solid var(--brass)", boxShadow: "0 24px 70px rgba(0,0,0,.7)" }}>
              <div className="text-[11px] tracking-[.35em] text-center" style={{ color: "var(--muted)" }}>RISE2KING</div>
              <h1 className="font-display text-center font-bold leading-tight" style={{ fontSize: "clamp(1.7rem,6vw,3rem)", color: "#ffd98a" }}>The Clockmaker's Secret</h1>
              <p className="mt-3 text-sm sm:text-base leading-relaxed" style={{ color: "var(--ink)" }}>
                Deep beneath the kingdom lies a brass city run by giant machines — and it has been <strong>12:00 noon</strong> there
                for a very long time. Citizens stand frozen mid-step. Gears hang mid-turn. The river hangs mid-flood.
                You are the inventor who just climbed down. Repair the six broken mechanisms, redirect the gears,
                and learn why the Clockmaker stopped time… then decide what to do with it.
              </p>
              <div className="grid sm:grid-cols-2 gap-3 mt-4 text-sm">
                <div className="rounded-2xl p-3" style={{ background: "var(--surface2)", border: "1px solid var(--line)" }}>
                  <div className="font-bold mb-1" style={{ color: "#ffd98a" }}>How to play</div>
                  <ul className="space-y-1" style={{ color: "var(--muted)" }}>
                    <li><b style={{ color: "var(--ink)" }}>WASD / joystick</b> — move · <b style={{ color: "var(--ink)" }}>Space</b> — jump pits</li>
                    <li><b style={{ color: "var(--ink)" }}>Shift</b> — sprint · <b style={{ color: "var(--ink)" }}>drag</b> — look around</li>
                    <li><b style={{ color: "var(--ink)" }}>F / HOLD button</b> — open mechanisms, read notes, hold to repair</li>
                    <li>Collect <b style={{ color: "var(--ink)" }}>gear parts</b> before machines that need them.</li>
                  </ul>
                </div>
                <div className="rounded-2xl p-3" style={{ background: "var(--surface2)", border: "1px solid var(--line)" }}>
                  <div className="font-bold mb-1" style={{ color: "#ffd98a" }}>The journey east</div>
                  <ol className="space-y-1 list-decimal list-inside" style={{ color: "var(--muted)" }}>
                    <li>Flooded Pump District</li><li>Elevator Tower</li><li>Bridge District</li>
                    <li>Power Core &amp; Train Yard</li><li>The Grand Clock Chamber</li>
                  </ol>
                  <div className="mt-1">Beware steam vents, crusher pistons &amp; sparks.</div>
                </div>
              </div>
              <button onClick={startGame} className="mt-5 w-full rounded-2xl py-3.5 text-lg font-bold flex items-center justify-center gap-2"
                style={{ background: "linear-gradient(180deg,#e8b34b,#b87333)", color: "#241505", border: "1px solid #ffd98a" }}>
                <Play size={20} /> Enter the Frozen City
              </button>
              <button onClick={() => setMuted(m => !m)} className="mt-2 w-full rounded-2xl py-2 text-sm flex items-center justify-center gap-2"
                style={{ background: "transparent", color: "var(--muted)", border: "1px solid var(--line)" }}>
                {muted ? <VolumeX size={15} /> : <Volume2 size={15} />} Sound {muted ? "off" : "on"}
              </button>
              {chronicle.length > 0 && (
                <div className="mt-4 rounded-2xl p-3 text-sm" style={{ background: "rgba(0,0,0,.3)", border: "1px solid var(--line)" }}>
                  <div className="font-bold mb-1" style={{ color: "#ffd98a" }}>Chronicle of past endings</div>
                  <ul className="space-y-0.5" style={{ color: "var(--muted)" }}>
                    {chronicle.slice(0, 5).map((r: any) => (
                      <li key={r.id}>“{r.value?.ending}” — {r.value?.crystals ?? 0} crystals, {r.value?.notes ?? 0} notes, {Math.floor((r.value?.seconds ?? 0) / 60)}m {String((r.value?.seconds ?? 0) % 60).padStart(2, "0")}s</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </Overlay>
        )}

        {/* ===== PAUSE ===== */}
        {screen === "paused" && (
          <Overlay>
            <Panel title="Paused — time waits (as usual)">
              <p className="text-sm" style={{ color: "var(--muted)" }}>{objective()}. The clock reads {clockText()}. {hud.repaired}/6 mechanisms repaired, {hud.crystals}/8 crystals, {hud.notes}/5 notes found.</p>
              <div className="text-sm mt-3 space-y-1" style={{ color: "var(--muted)" }}>
                <div>WASD / arrows / joystick — move</div>
                <div>Space — jump · Shift — sprint · F — interact, hold to repair</div>
                <div>Drag the scene to look around. Esc resumes.</div>
              </div>
              <button onClick={() => setScreen("playing")} className="btn-primary"><Play size={17} /> Resume</button>
              <button onClick={() => setMuted(m => !m)} className="btn-ghost">{muted ? <VolumeX size={15} /> : <Volume2 size={15} />} Sound {muted ? "off" : "on"}</button>
              <button onClick={restart} className="btn-ghost"><RestartIcon size={15} /> Restart from noon</button>
            </Panel>
          </Overlay>
        )}

        {/* ===== PUZZLE ===== */}
        {screen === "puzzle" && (
          <PuzzleUI mech={MECHS[puzzleMech]} audio={audio}
            onClose={() => setScreen("playing")}
            onSolved={() => {
              const g = gRef.current; g.puzzleDone[puzzleMech] = true;
              if (MECHS[puzzleMech].puzzle === "gear") { g.mainGears++; showToast(`Power connected! You claim a Main Gear (${g.mainGears}/3). Now hold F to repair.`); }
              else showToast("Mechanism unlocked! Now hold F / HOLD to repair it.");
              setScreen("playing");
            }} />
        )}

        {/* ===== CLUE ===== */}
        {screen === "clue" && clue && (
          <Overlay>
            <Panel title={clue.title}>
              <p className="leading-relaxed italic" style={{ color: "var(--ink)" }}>“{clue.text}”</p>
              <p className="text-xs mt-2" style={{ color: "var(--muted)" }}>— in the Clockmaker's hand. Notes found: {hud.notes}/5. Re-read anytime in the journal.</p>
              <button onClick={() => setScreen("playing")} className="btn-primary"><Check size={17} /> Pocket the note</button>
            </Panel>
          </Overlay>
        )}

        {/* ===== JOURNAL ===== */}
        {screen === "journal" && (
          <Overlay>
            <Panel title="Clockmaker's Notes">
              {NOTES.filter(n => gRef.current.notesRead.has(n.id)).length === 0
                ? <p className="text-sm" style={{ color: "var(--muted)" }}>No notes yet. Look for glowing pages marked “!”.</p>
                : NOTES.filter(n => gRef.current.notesRead.has(n.id)).map(n => (
                  <div key={n.id} className="mb-3">
                    <div className="font-bold text-sm" style={{ color: "#ffd98a" }}>{n.title}</div>
                    <p className="text-sm italic" style={{ color: "var(--muted)" }}>{n.text}</p>
                  </div>
                ))}
              <button onClick={() => setScreen("playing")} className="btn-primary"><X size={16} /> Close journal</button>
            </Panel>
          </Overlay>
        )}

        {/* ===== GAME OVER ===== */}
        {screen === "gameover" && (
          <Overlay>
            <Panel title="The gears claim another…">
              <p className="text-sm leading-relaxed" style={{ color: "var(--muted)" }}>
                You black out among the machines — but a frozen city is patient. You wake at your last checkpoint
                with every repair, gear part and crystal you had. Time, after all, is not passing.
              </p>
              <button onClick={respawn} className="btn-primary"><RotateCcw size={17} /> Wake at checkpoint</button>
              <button onClick={restart} className="btn-ghost"><RestartIcon size={15} /> Restart the whole day</button>
            </Panel>
          </Overlay>
        )}

        {/* ===== FINALE CHOICE ===== */}
        {screen === "choice" && (
          <Overlay>
            <div className="w-full max-w-2xl rounded-3xl p-5 sm:p-7 my-auto" style={{ background: "rgba(22,15,10,.96)", border: "1.5px solid var(--teal)" }}>
              <div className="text-center text-[11px] tracking-[.3em]" style={{ color: "var(--teal)" }}>THE GRAND CLOCK HEART BEATS AGAIN</div>
              <h2 className="font-display text-center text-2xl sm:text-3xl font-bold mt-1" style={{ color: "#ffd98a" }}>What should time do?</h2>
              <p className="text-sm sm:text-base mt-3 leading-relaxed" style={{ color: "var(--ink)" }}>
                The truth, at last: at noon the cavern roof cracked, the river rushed in, and the King stood on the falling bridge.
                The Clockmaker stopped the Grand Clock to hold the whole city — King included — between one heartbeat and the next.
                Your three main gears are seated. The choice he could never make is now yours.
              </p>
              <div className="grid gap-2.5 mt-4">
                {ENDINGS.map(e => (
                  <button key={e.id} onClick={() => chooseEnding(e)} className="text-left rounded-2xl px-4 py-3"
                    style={{ background: "var(--surface2)", border: "1px solid var(--line)", color: "var(--ink)" }}>
                    <span className="font-bold" style={{ color: "#ffd98a" }}>{e.title}</span>
                    <span className="block text-sm mt-0.5" style={{ color: "var(--muted)" }}>
                      {e.id === "restart" && "The city lives again — and the Clockmaker pays his stolen years."}
                      {e.id === "frozen" && "The city stays safe forever at noon — with you as its Clockmaker."}
                      {e.id === "reverse" && "Undo the disaster, save the King — and reset the city to that morning."}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </Overlay>
        )}

        {/* ===== ENDING ===== */}
        {screen === "ending" && ending && (
          <Overlay>
            <Panel title={`Ending: ${ending.title}`}>
              <p className="leading-relaxed" style={{ color: "var(--ink)" }}>{ending.text}</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-4 text-center text-sm">
                <Stat label="Mechanisms" value="6/6" />
                <Stat label="Crystals" value={`${hud.crystals}/8`} />
                <Stat label="Notes" value={`${hud.notes}/5`} />
                <Stat label="Your time" value={`${Math.floor(hud.elapsed / 60)}m ${String(Math.floor(hud.elapsed % 60)).padStart(2, "0")}s`} />
              </div>
              {savedNote && <p className="text-xs mt-3 flex items-center gap-1.5" style={{ color: "var(--teal)" }}><Sparkles size={13} /> {savedNote}</p>}
              <button onClick={restart} className="btn-primary"><Play size={17} /> Play again — another noon</button>
              <button onClick={() => { gRef.current = freshGame(); savedRef.current = false; setScreen("start"); }} className="btn-ghost">Back to title</button>
            </Panel>
          </Overlay>
        )}
      </div>
      <style>{`
        .btn-primary{margin-top:1rem;width:100%;border-radius:1rem;padding:.8rem 1rem;font-weight:700;display:flex;align-items:center;justify-content:center;gap:.5rem;background:linear-gradient(180deg,#e8b34b,#b87333);color:#241505;border:1px solid #ffd98a;}
        .btn-ghost{margin-top:.5rem;width:100%;border-radius:1rem;padding:.6rem 1rem;font-size:.875rem;display:flex;align-items:center;justify-content:center;gap:.5rem;background:transparent;color:var(--muted);border:1px solid var(--line);}
      `}</style>
    </div>
  );
}

function HudChip({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <div className="rounded-full px-2.5 py-1.5 flex items-center gap-1.5 text-xs sm:text-sm"
      style={{ background: "rgba(18,13,10,.82)", border: "1px solid var(--line)", color: "var(--ink)" }}>
      <span style={{ color: "var(--brass)" }}>{icon}</span>{label}
    </div>
  );
}
function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl py-2.5" style={{ background: "var(--surface2)", border: "1px solid var(--line)" }}>
      <div className="font-bold" style={{ color: "#ffd98a" }}>{value}</div>
      <div className="text-[11px]" style={{ color: "var(--muted)" }}>{label}</div>
    </div>
  );
}
function Overlay({ children }: { children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 overflow-y-auto pt-[max(1rem,var(--safe-area-inset-top))] pb-4 px-3 z-20" style={{ background: "rgba(5,3,8,.55)" }}>
      <div className="min-h-full flex items-center justify-center">{children}</div>
    </div>
  );
}
function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="w-full max-w-lg rounded-3xl p-5 sm:p-7 my-auto" style={{ background: "rgba(22,15,10,.96)", border: "1.5px solid var(--brass)", boxShadow: "0 24px 70px rgba(0,0,0,.7)" }}>
      <h2 className="font-display text-xl sm:text-2xl font-bold mb-3" style={{ color: "#ffd98a" }}>{title}</h2>
      {children}
    </div>
  );
}

/* ============================== PUZZLES ============================== */
function PuzzleUI({ mech, onClose, onSolved, audio }: { mech: Mech; onClose: () => void; onSolved: () => void; audio: any }) {
  const [dirs, setDirs] = useState<number[]>([0, 0, 0]);
  const [seq, setSeq] = useState<string[]>([]);
  const [msg, setMsg] = useState("");
  const [hint, setHint] = useState(false);
  const [shake, setShake] = useState(0);

  const fail = (m: string) => { setMsg(m); setShake(s => s + 1); audio.tone(150, 0.25, "square", 0.07); };

  const checkGears = () => {
    if (dirs.some(d => d === 0)) return fail("Every gear slot must be set turning — tap a gear to change its direction.");
    if (dirs.every((d, i) => d === mech.gearSolution![i])) { audio.tone(784, 0.35, "sine", 0.12); onSolved(); }
    else fail("The gears grind and lock. Meshing gears must turn against each other — check the chain from the drive gear.");
  };

  const leverOrder = ["Copper", "Brass", "Iron"];
  const valveOrder = [10, 20, 30, 40];
  const pressSeq = (item: string, order: string[]) => {
    const next = [...seq, item];
    if (order[next.length - 1] !== item) { setSeq([]); return fail(mech.puzzle === "lever" ? "Wrong lever — the winch resets with a clang. The Clockmaker's note knew the order…" : "Pressure spikes! The valves reset. Open them from lowest to highest."); }
    audio.tone(420 + next.length * 140, 0.18, "triangle", 0.11); setSeq(next); setMsg("");
    if (next.length === order.length) { setTimeout(onSolved, 350); }
  };

  return (
    <Overlay>
      <div key={shake} className={`w-full max-w-lg rounded-3xl p-5 sm:p-7 my-auto ${shake ? "shake" : ""}`}
        style={{ background: "rgba(22,15,10,.97)", border: "1.5px solid var(--brass)" }}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-[10px] tracking-[.3em]" style={{ color: "var(--muted)" }}>
              {mech.puzzle === "gear" ? "GEAR REDIRECT PUZZLE" : mech.puzzle === "lever" ? "LEVER ORDER PUZZLE" : "PRESSURE VALVE PUZZLE"}
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold" style={{ color: "#ffd98a" }}>{mech.name}</h2>
          </div>
          <button aria-label="Close puzzle" onClick={onClose} className="rounded-full p-2 shrink-0" style={{ border: "1px solid var(--line)", color: "var(--ink)" }}><X size={16} /></button>
        </div>

        {mech.puzzle === "gear" && (
          <>
            <p className="text-sm mt-2" style={{ color: "var(--muted)" }}>
              The drive gear on the left spins <b style={{ color: "var(--ink)" }}>{mech.sourceDir === 1 ? "clockwise ↻" : "counter-clockwise ↺"}</b>.
              Tap each loose gear to set its direction so power flows through all three to the {mech.name}.
            </p>
            <div className="flex items-center justify-center gap-1 sm:gap-2 mt-5 flex-wrap">
              <GearDial label="DRIVE" dir={mech.sourceDir!} fixed />
              <PowerLink on={dirs[0] !== 0 && dirs[0] === -mech.sourceDir!} />
              {dirs.map((d, i) => (
                <React.Fragment key={i}>
                  <GearDial label={`GEAR ${i + 1}`} dir={d} onClick={() => {
                    const nd = [...dirs]; nd[i] = d === 0 ? 1 : d === 1 ? -1 : 0; setDirs(nd); setMsg("");
                    audio.tone(600, 0.08, "square", 0.05);
                  }} />
                  {i < 2 && <PowerLink on={d !== 0 && dirs[i + 1] !== 0 && dirs[i + 1] === -d} />}
                </React.Fragment>
              ))}
              <PowerLink on={dirs.every((d, i) => d === mech.gearSolution![i])} />
              <div className="text-center">
                <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center"
                  style={{ background: dirs.every((d, i) => d === mech.gearSolution![i]) ? "rgba(45,212,191,.25)" : "var(--surface2)", border: `1.5px solid ${dirs.every((d, i) => d === mech.gearSolution![i]) ? "var(--teal)" : "var(--line)"}` }}>
                  <Wrench size={24} color={dirs.every((d, i) => d === mech.gearSolution![i]) ? "#2dd4bf" : "#c9ab7c"} />
                </div>
                <div className="text-[10px] mt-1 tracking-widest" style={{ color: "var(--muted)" }}>TARGET</div>
              </div>
            </div>
            <div className="text-center text-xs mt-2" style={{ color: "var(--muted)" }}>Tap a gear: unset → clockwise ↻ → counter-clockwise ↺</div>
            <button onClick={checkGears} className="btn-primary"><Check size={17} /> Engage gears</button>
          </>
        )}

        {mech.puzzle === "lever" && (
          <>
            <p className="text-sm mt-2" style={{ color: "var(--muted)" }}>Three levers, one safe order. Pull them in the sequence the Clockmaker recorded — a wrong pull resets the winch.</p>
            <div className="flex justify-center gap-2 mt-4">
              {leverOrder.map((_, i) => (
                <span key={i} className="w-3.5 h-3.5 rounded-full" style={{ background: seq.length > i ? "var(--teal)" : "transparent", border: "1.5px solid var(--teal)" }} />
              ))}
            </div>
            <div className="grid grid-cols-3 gap-2.5 mt-4">
              {["Brass", "Iron", "Copper"].map(name => (
                <button key={name} onClick={() => pressSeq(name, leverOrder)} className="rounded-2xl py-4 font-bold"
                  style={{
                    background: seq.includes(name) ? "rgba(45,212,191,.2)" : "var(--surface2)",
                    border: `1.5px solid ${seq.includes(name) ? "var(--teal)" : "var(--line)"}`,
                    color: name === "Copper" ? "#e8a06a" : name === "Brass" ? "#ffd98a" : "#c9cfd8",
                  }}>
                  <span className="block text-2xl">{seq.includes(name) ? "⬇" : "⬆"}</span>{name} lever
                </button>
              ))}
            </div>
          </>
        )}

        {mech.puzzle === "valve" && (
          <>
            <p className="text-sm mt-2" style={{ color: "var(--muted)" }}>
              {mech.id === "grand" ? "Ease the Heart's pressure valves open in order, lowest pressure first, or the Heart will seize." : "Open the pressure valves from lowest pressure to highest. A wrong valve spikes the pipes and resets them all."}
            </p>
            <div className="flex justify-center gap-2 mt-4">
              {valveOrder.map((_, i) => (
                <span key={i} className="w-3.5 h-3.5 rounded-full" style={{ background: seq.length > i ? "var(--teal)" : "transparent", border: "1.5px solid var(--teal)" }} />
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2.5 mt-4">
              {[30, 10, 40, 20].map(p => (
                <button key={p} onClick={() => pressSeq(String(p), valveOrder.map(String))} className="rounded-2xl py-4 font-bold"
                  style={{
                    background: seq.includes(String(p)) ? "rgba(45,212,191,.2)" : "var(--surface2)",
                    border: `1.5px solid ${seq.includes(String(p)) ? "var(--teal)" : "var(--line)"}`, color: "var(--ink)",
                  }}>
                  <span className="block text-xl" style={{ color: "#5eead4" }}>◎</span>Valve · {p} psi
                </button>
              ))}
            </div>
          </>
        )}

        {msg && <p className="text-sm mt-3 text-center" style={{ color: "var(--danger)" }}>{msg}</p>}
        {hint && (
          <p className="text-sm mt-3 rounded-2xl px-3 py-2" style={{ background: "rgba(45,212,191,.1)", border: "1px solid var(--teal)", color: "#ccfbf1" }}>
            {mech.puzzle === "gear" && `Gears that touch turn against each other. Drive is ${mech.sourceDir === 1 ? "↻" : "↺"}, so Gear 1 must be ${mech.sourceDir === 1 ? "↺" : "↻"}, Gear 2 the opposite of Gear 1, and so on.`}
            {mech.puzzle === "lever" && "From Note II: “Copper first, then Brass, then Iron.”"}
            {mech.puzzle === "valve" && "Lowest pressure first: 10, then 20, then 30, then 40 psi."}
          </p>
        )}
        <div className="flex gap-2 mt-3">
          <button onClick={() => setHint(h => !h)} className="btn-ghost" style={{ marginTop: 0 }}><Lightbulb size={15} /> {hint ? "Hide hint" : "Hint"}</button>
          <button onClick={onClose} className="btn-ghost" style={{ marginTop: 0 }}>Step away</button>
        </div>
      </div>
    </Overlay>
  );
}
function GearDial({ label, dir, fixed, onClick }: { label: string; dir: number; fixed?: boolean; onClick?: () => void }) {
  const inner = (
    <>
      <span className="relative flex items-center justify-center w-14 h-14 sm:w-16 sm:h-16">
        <Cog size={52} color={dir === 0 ? "#5d6b84" : fixed ? "#b87333" : "#e8b34b"}
          style={dir !== 0 ? { animation: `spin${dir === 1 ? "" : "r"} 2.6s linear infinite` } : undefined} />
        <span className="absolute text-lg font-bold" style={{ color: "#fff7e0", textShadow: "0 1px 3px #000" }}>
          {dir === 1 ? "↻" : dir === -1 ? "↺" : "?"}
        </span>
      </span>
      <span className="text-[10px] tracking-widest" style={{ color: "var(--muted)" }}>{label}</span>
      <span className="text-[10px]" style={{ color: dir === 0 ? "#5d6b84" : "var(--teal)" }}>{dir === 1 ? "clockwise" : dir === -1 ? "counter" : "unset"}</span>
      <style>{`@keyframes spinr{from{transform:rotate(0)}to{transform:rotate(-360deg)}} @keyframes spin{from{transform:rotate(0)}to{transform:rotate(360deg)}}`}</style>
    </>
  );
  const cls = "flex flex-col items-center gap-0.5 rounded-2xl px-1.5 py-2";
  const style: React.CSSProperties = { background: "rgba(0,0,0,.3)", border: `1.5px solid ${dir === 0 ? "var(--line)" : "var(--brass)"}` };
  return fixed
    ? <div className={cls} style={style}>{inner}</div>
    : <button onClick={onClick} aria-label={`${label}, currently ${dir === 1 ? "clockwise" : dir === -1 ? "counter-clockwise" : "unset"}. Tap to change.`} className={cls} style={style}>{inner}</button>;
}
function PowerLink({ on }: { on: boolean }) {
  return <div className="h-1.5 w-4 sm:w-7 rounded-full shrink-0 mb-8" style={{ background: on ? "var(--teal)" : "#3a3a44", boxShadow: on ? "0 0 10px var(--teal)" : "none", transition: "all .2s" }} />;
}
