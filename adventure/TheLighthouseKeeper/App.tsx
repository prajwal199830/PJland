import { useCallback, useEffect, useRef, useState } from 'react';
import { Play, Pause, Volume2, VolumeX, Heart, Coins, Crown, RotateCcw, Wind, Sparkles, ChevronRight, Swords, Hand, ArrowUp } from 'lucide-react';

/* ================= types & world data ================= */
type V = { x: number; y: number; z: number };
const v = (x: number, y: number, z: number): V => ({ x, y, z });
const add = (a: V, b: V): V => v(a.x + b.x, a.y + b.y, a.z + b.z);
const sub = (a: V, b: V): V => v(a.x - b.x, a.y - b.y, a.z - b.z);
const mul = (a: V, s: number): V => v(a.x * s, a.y * s, a.z * s);
const dot = (a: V, b: V) => a.x * b.x + a.y * b.y + a.z * b.z;
const cross = (a: V, b: V): V => v(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x);
const len = (a: V) => Math.hypot(a.x, a.y, a.z);
const norm = (a: V): V => { const l = len(a) || 1; return mul(a, 1 / l); };
const dist = (a: V, b: V) => len(sub(a, b));
const distXZ = (a: V, b: V) => Math.hypot(a.x - b.x, a.z - b.z);
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
// deterministic pseudo-random
const rnd = (seed: number) => { const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

interface Island { name: string; sub: string; c: V; r: number; top: string; top2: string; rock: string; guardian?: string; }
const ISLANDS: Island[] = [
  { name: 'Meadow Kingdom', sub: 'Kingdom I · The Green Below', c: v(0, 0, 0), r: 15, top: '#57b84e', top2: '#7ed06a', rock: '#8a6a4f', guardian: 'Bramble, the Meadow Stag' },
  { name: 'Wind Kingdom', sub: 'Kingdom II · Where the Sky Breathes', c: v(32, 18, -12), r: 14, top: '#4fb8a8', top2: '#7fd8c4', rock: '#7d7468', guardian: 'Zephyra, the Wind Eagle' },
  { name: 'Crystal Kingdom', sub: 'Kingdom III · The Singing Ice', c: v(10, 36, -38), r: 14, top: '#bfe6f5', top2: '#e6f7ff', rock: '#6d7fa8', guardian: 'Glacior, the Crystal Golem' },
  { name: 'Fire Kingdom', sub: 'Kingdom IV · The Ember Crown', c: v(-24, 54, -20), r: 14, top: '#5a3a34', top2: '#7a4a3a', rock: '#3d2a28', guardian: 'Pyrrha, the Fire Dragon' },
  { name: 'Storm Kingdom', sub: 'Kingdom V · The Thunder Throne', c: v(-6, 72, 10), r: 14, top: '#4a4a6e', top2: '#66669a', rock: '#33334d', guardian: 'Voltair, the Storm Serpent' },
  { name: 'Sky Castle', sub: 'The Kingdom Above the Clouds', c: v(26, 94, -4), r: 16, top: '#e8d9a8', top2: '#f7ecc4', rock: '#9a8a70' },
];
const GUARDIAN_POS: V[] = ISLANDS.slice(0, 5).map((isl, i) => add(isl.c, v(Math.cos(i * 2.1) * 6, 0, Math.sin(i * 2.1) * 6 - 3)));
const liftPos = (i: number): V => {
  const a = ISLANDS[i], b = ISLANDS[i + 1];
  const d = norm(v(b.c.x - a.c.x, 0, b.c.z - a.c.z));
  return add(a.c, mul(d, a.r - 2.5));
};
const spawnPos = (i: number): V => add(ISLANDS[i].c, v(0, 0, ISLANDS[i].r - 6));

const around = (i: number, n: number, rad: number, yOff: number, seed: number): V[] =>
  Array.from({ length: n }, (_, k) => {
    const ang = (k / n) * Math.PI * 2 + rnd(seed + k) * 0.9;
    const rr = rad * (0.55 + rnd(seed + k * 3) * 0.45);
    return add(ISLANDS[i].c, v(Math.cos(ang) * rr, yOff, Math.sin(ang) * rr));
  });

const APPLES = around(0, 5, 11, 1.2, 11);
const RINGS: V[] = Array.from({ length: 6 }, (_, k) => {
  const ang = (k / 6) * Math.PI * 2;
  return add(ISLANDS[1].c, v(Math.cos(ang) * (10 + (k % 2) * 4), 4 + (k % 3) * 3.2, Math.sin(ang) * (10 + (k % 2) * 4)));
});
const UPDRAFTS = around(1, 3, 8, 0, 41);
const CRYSTALS = around(2, 4, 9.5, 0, 61);
const CRYSTAL_COLORS = ['#ff5d7a', '#ffb340', '#3fd68f', '#4da3ff'];
const CRYSTAL_NAMES = ['Rose', 'Amber', 'Jade', 'Azure'];
const SEQ = [1, 3, 0, 2];
const PILLARS = around(3, 4, 10, 0, 81);
const ORB_SPOTS = [add(ISLANDS[3].c, v(-4, 1.2, 5)), add(ISLANDS[3].c, v(5, 1.2, -4))];
const RODS = around(4, 3, 9.5, 0, 101);
const CROWN_POS = add(ISLANDS[5].c, v(0, 2.2, -7));
const GATE_POS = add(ISLANDS[5].c, v(0, 0, 2));
const COIN_POS: V[] = [];
ISLANDS.forEach((isl, i) => {
  const n = i === 5 ? 2 : i === 0 ? 4 : 3;
  for (let k = 0; k < n; k++) {
    const ang = rnd(i * 17 + k * 5) * Math.PI * 2;
    const rr = 4 + rnd(i * 23 + k) * (isl.r - 6);
    COIN_POS.push(add(isl.c, v(Math.cos(ang) * rr, 1.3 + (k % 2) * 1.6, Math.sin(ang) * rr)));
  }
}); // 4+3+3+3+3+2 = 18 … plus 2 on the climb
COIN_POS.push(v(16, 11, -6), v(18, 83, 3));
const HEART_POS = ISLANDS.slice(0, 5).map((isl, i) => add(isl.c, v(Math.cos(i * 3.3) * 8, 1.2, Math.sin(i * 3.3) * 8)));

const INTRO: { title: string; text: string }[] = [
  { title: 'Bramble, the Meadow Stag', text: 'Little guardian, the Crown of Clouds waits above five kingdoms. First, prove your kindness: gather my 5 golden apples before the meadow bell tolls. Follow the beam of light!' },
  { title: 'Zephyra, the Wind Eagle', text: 'You climbed the first wind! Now trust it. Ride my updrafts, hold jump to spread your wings, and glide through all 6 wind rings. Mind the gusts — they push the careless.' },
  { title: 'Glacior, the Crystal Golem', text: 'THE ICE REMEMBERS. TOUCH MY CRYSTALS IN THE ORDER THEY SING: AMBER, AZURE, ROSE, JADE. WALK SOFTLY — THE GROUND HERE FORGETS YOUR FEET.' },
  { title: 'Pyrrha, the Fire Dragon', text: 'Hmph. A small knight with a cape. My four flame pillars burn too hot even for me. Carry a water orb to each and douse it — and dodge my fireballs, they are… enthusiastic.' },
  { title: 'Voltair, the Storm Serpent', text: 'Sssso close to the castle, little spark. Wake my 3 storm rods with your hand, but never stand where the sky gathers its light. The thunder always keeps its promises.' },
  { title: 'The Sky Castle', text: 'Five seals sing in your pocket and the golden gate swings wide. The Crown of Clouds rests on the throne beyond. Go on, guardian — claim what the sky kept for you.' },
];
const OUTRO: { title: string; text: string }[] = [
  { title: 'Bramble, the Meadow Stag', text: 'Every apple, and not one bruised. Take the Meadow Seal. The wind lift at the meadow edge will carry you upward now.' },
  { title: 'Zephyra, the Wind Eagle', text: 'You flew like you were born to it! The Wind Seal is yours. Ride the lift to the Crystal Kingdom — dress warmly.' },
  { title: 'Glacior, the Crystal Golem', text: 'THE SONG IS COMPLETE. TAKE THE CRYSTAL SEAL. THE FIRE ABOVE… WILL TEST YOUR COURAGE.' },
  { title: 'Pyrrha, the Fire Dragon', text: 'Cool at last. You have earned the Fire Seal, small knight. One kingdom remains — and it is very, very loud.' },
  { title: 'Voltair, the Storm Serpent', text: 'Five seals, little spark. The Storm Seal is yours. The lift to the Sky Castle awaits — the Crown is almost within reach.' },
];
const SEAL_NAMES = ['Meadow', 'Wind', 'Crystal', 'Fire', 'Storm'];
const SEAL_COLORS = ['#57b84e', '#2fc4b2', '#6fc3ff', '#ff7a3c', '#b78bff'];

/* ================= game state ================= */
type Mode = 'start' | 'playing' | 'paused' | 'dialogue' | 'gameover' | 'win';
interface Particle { p: V; vel: V; life: number; max: number; color: string; size: number; grav: number }
interface Fireball { p: V; vel: V; life: number }
interface Strike { p: V; t: number; struck: boolean }
interface G {
  pos: V; vel: V; facing: number; grounded: boolean; gliding: boolean; swing: number;
  camYaw: number; camPitch: number;
  health: number; stamina: number; coins: number; time: number;
  island: number; checkpoint: number; seals: boolean[]; seenIntro: boolean[];
  apples: boolean[]; appleTimer: number; rings: boolean[]; seqStep: number; crystalFlash: number[];
  pillars: boolean[]; carrying: boolean; orbTaken: boolean[]; rods: boolean[];
  coinTaken: boolean[]; heartTaken: boolean[]; heartTimer: number[];
  particles: Particle[]; fireballs: Fireball[]; strikes: Strike[];
  fireTimer: number; strikeTimer: number; invuln: number; hurtFlash: number;
  transit: { from: V; to: V; t: number; dest: number } | null;
  gateOpen: number; winSaved: boolean; msg: string; msgT: number; t: number;
}
function makeGame(): G {
  return {
    pos: add(spawnPos(0), v(0, 0.1, 0)), vel: v(0, 0, 0), facing: Math.PI, grounded: true, gliding: false, swing: 0,
    camYaw: Math.PI, camPitch: 0.32,
    health: 100, stamina: 100, coins: 0, time: 0,
    island: 0, checkpoint: 0, seals: [false, false, false, false, false], seenIntro: [false, false, false, false, false, false],
    apples: APPLES.map(() => false), appleTimer: 120, rings: RINGS.map(() => false), seqStep: 0, crystalFlash: [0, 0, 0, 0],
    pillars: PILLARS.map(() => false), carrying: false, orbTaken: [false, false], rods: RODS.map(() => false),
    coinTaken: COIN_POS.map(() => false), heartTaken: HEART_POS.map(() => false), heartTimer: HEART_POS.map(() => 0),
    particles: [], fireballs: [], strikes: [],
    fireTimer: 2, strikeTimer: 2.5, invuln: 0, hurtFlash: 0,
    transit: null, gateOpen: 0, winSaved: false, msg: '', msgT: 0, t: 0,
  };
}
const fmtTime = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/* ================= sound ================= */
let audioCtx: AudioContext | null = null;
function tone(freq: number, dur: number, type: OscillatorType, vol: number, slide = 0, delay = 0) {
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    const t0 = audioCtx.currentTime + delay;
    const o = audioCtx.createOscillator(); const g = audioCtx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
    g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(audioCtx.destination); o.start(t0); o.stop(t0 + dur + 0.05);
  } catch { /* audio unavailable */ }
}

/* ================= records API ================= */
interface Completion { time: number; coins: number; rank: string; date: string }
async function api(action: string, args: Record<string, unknown>) {
  const res = await fetch("actions", { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action, args }) });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.error) throw new Error(json.error || `HTTP ${res.status}`);
  return json.data;
}

interface Hud {
  health: number; stamina: number; coins: number; time: number; seals: boolean[];
  island: number; altitude: number; objective: string; progress: string; prompt: string;
  msg: string; carrying: boolean; arrow: number; appleTimer: number;
}
const initialHud: Hud = { health: 100, stamina: 100, coins: 0, time: 0, seals: [false, false, false, false, false], island: 0, altitude: 0, objective: '', progress: '', prompt: '', msg: '', carrying: false, arrow: 0, appleTimer: -1 };

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gRef = useRef<G>(makeGame());
  const keysRef = useRef<Set<string>>(new Set());
  const joyRef = useRef({ x: 0, y: 0, active: false });
  const touchRef = useRef({ jump: false, sprint: false });
  const modeRef = useRef<Mode>('start');
  const mutedRef = useRef(false);
  const [mode, setModeState] = useState<Mode>('start');
  const [hud, setHud] = useState<Hud>(initialHud);
  const [dialogue, setDialogue] = useState<{ title: string; text: string; seal?: number } | null>(null);
  const [muted, setMuted] = useState(false);
  const [records, setRecords] = useState<Completion[]>([]);
  const [finalStats, setFinalStats] = useState<{ time: number; coins: number; rank: string } | null>(null);

  const setMode = useCallback((m: Mode) => { modeRef.current = m; setModeState(m); }, []);
  const sfx = useCallback((kind: string) => {
    if (mutedRef.current) return;
    if (kind === 'coin') { tone(1180, 0.14, 'sine', 0.12); tone(1760, 0.2, 'sine', 0.1, 0, 0.07); }
    else if (kind === 'pickup') tone(740, 0.18, 'triangle', 0.14, 320);
    else if (kind === 'jump') tone(320, 0.16, 'sine', 0.08, 260);
    else if (kind === 'hurt') tone(180, 0.25, 'sawtooth', 0.12, -90);
    else if (kind === 'seal') [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.5, 'triangle', 0.14, 0, i * 0.13));
    else if (kind === 'roar') { tone(90, 0.7, 'sawtooth', 0.16, 60); tone(64, 0.8, 'square', 0.08, 40, 0.05); }
    else if (kind === 'thunder') tone(55, 0.6, 'sawtooth', 0.18, -25);
    else if (kind === 'splash') tone(500, 0.3, 'sine', 0.12, -320);
    else if (kind === 'wrong') tone(220, 0.3, 'square', 0.08, -60);
    else if (kind === 'lift') tone(300, 0.9, 'sine', 0.1, 700);
    else if (kind === 'win') [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => tone(f, 0.7, 'triangle', 0.15, 0, i * 0.16));
    else if (kind === 'swing') tone(900, 0.1, 'sine', 0.05, -550);
  }, []);

  const loadRecords = useCallback(async () => {
    try {
      const data = await api("records.list", { collection: 'completions' });
      const rows = (data?.records ?? []) as { value: Completion }[];
      setRecords(rows.map(r => r.value).filter(r => typeof r?.time === 'number').sort((a, b) => a.time - b.time).slice(0, 5));
    } catch { /* records unavailable in preview */ }
  }, []);
  useEffect(() => { loadRecords(); }, [loadRecords]);

  const showDialogue = useCallback((title: string, text: string, seal?: number) => {
    setDialogue({ title, text, seal }); setMode('dialogue');
  }, [setMode]);

  const burst = useCallback((p: V, color: string, n = 22, speed = 6) => {
    const g = gRef.current;
    for (let i = 0; i < n; i++) {
      const a = rnd(g.t * 100 + i * 7) * Math.PI * 2, up = rnd(i * 13 + g.t) * 0.9;
      g.particles.push({ p: { ...p }, vel: v(Math.cos(a) * speed * rnd(i + 3), up * speed, Math.sin(a) * speed * rnd(i + 9)), life: 0, max: 0.9 + rnd(i) * 0.7, color, size: 0.14 + rnd(i * 2) * 0.18, grav: -7 });
    }
  }, []);

  const objectiveOf = useCallback((g: G): { text: string; progress: string; target: V | null } => {
    const i = g.checkpoint;
    if (i < 5 && !g.seals[i]) {
      if (i === 0) { const n = g.apples.filter(Boolean).length; const idx = g.apples.findIndex(a => !a); return { text: 'Gather the 5 golden apples for Bramble', progress: `${n} / 5 apples`, target: idx >= 0 ? APPLES[idx] : GUARDIAN_POS[0] }; }
      if (i === 1) { const n = g.rings.filter(Boolean).length; const idx = g.rings.findIndex(r => !r); return { text: 'Ride an updraft, hold Jump to glide through the wind rings', progress: `${n} / 6 rings`, target: idx >= 0 ? RINGS[idx] : GUARDIAN_POS[1] }; }
      if (i === 2) return { text: `Touch crystals in order: ${SEQ.map(s => CRYSTAL_NAMES[s]).join(' → ')}`, progress: `${g.seqStep} / 4 in sequence`, target: CRYSTALS[SEQ[g.seqStep]] };
      if (i === 3) {
        const n = g.pillars.filter(Boolean).length; const idx = g.pillars.findIndex(p => !p);
        return g.carrying
          ? { text: 'Carry the water orb to a flame pillar — press F / Attack beside it', progress: `${n} / 4 pillars doused`, target: idx >= 0 ? add(PILLARS[idx], v(0, 3, 0)) : GUARDIAN_POS[3] }
          : { text: 'Pick up a glowing water orb', progress: `${n} / 4 pillars doused`, target: ORB_SPOTS[g.orbTaken[0] ? 1 : 0] };
      }
      const n = g.rods.filter(Boolean).length; const idx = g.rods.findIndex(r => !r);
      return { text: 'Wake the 3 storm rods (F) — dodge the telegraphed lightning!', progress: `${n} / 3 rods awake`, target: idx >= 0 ? add(RODS[idx], v(0, 3.4, 0)) : GUARDIAN_POS[4] };
    }
    if (i < 5) return { text: `Take the wind lift to the ${ISLANDS[i + 1].name}`, progress: `${SEAL_NAMES[i]} Seal earned`, target: add(liftPos(i), v(0, 2, 0)) };
    return { text: 'Enter the gate and claim the Crown of Clouds (F)', progress: '5 / 5 seals', target: CROWN_POS };
  }, []);

  const awardSeal = useCallback((i: number) => {
    const g = gRef.current;
    if (g.seals[i]) return;
    g.seals[i] = true; sfx('seal'); sfx('roar');
    burst(add(GUARDIAN_POS[i], v(0, 3, 0)), SEAL_COLORS[i], 42, 8);
    burst(add(g.pos, v(0, 2, 0)), '#ffd873', 30, 6);
    showDialogue(OUTRO[i].title, OUTRO[i].text, i);
  }, [burst, sfx, showDialogue]);

  const damage = useCallback((amount: number, why: string) => {
    const g = gRef.current;
    if (g.invuln > 0 || modeRef.current !== 'playing') return;
    g.health -= amount; g.invuln = 1; g.hurtFlash = 0.45; sfx('hurt');
    g.msg = why; g.msgT = 2.6;
    burst(add(g.pos, v(0, 1.4, 0)), '#ff5d5d', 14, 4);
    if (g.health <= 0) { g.health = 0; setMode('gameover'); }
  }, [burst, setMode, sfx]);

  const interact = useCallback(() => {
    const g = gRef.current;
    if (modeRef.current !== 'playing' || g.transit) return;
    const p = g.pos;
    // crown
    if (g.checkpoint === 5 && dist(p, CROWN_POS) < 5) {
      const rank = g.time < 420 && g.coins >= 14 ? 'King of Clouds, First of the Sky' : g.time < 600 ? 'King of Clouds' : 'King of Clouds, the Patient';
      setFinalStats({ time: g.time, coins: g.coins, rank });
      setMode('win'); sfx('win');
      for (let k = 0; k < 5; k++) burst(add(CROWN_POS, v((k - 2) * 3, k, 0)), ['#ffd873', '#ff8fb3', '#7fd8ff', '#9dff9d', '#c9a7ff'][k], 46, 9);
      if (!g.winSaved) {
        g.winSaved = true;
        const value: Completion = { time: Math.round(g.time), coins: g.coins, rank, date: new Date().toISOString().slice(0, 10) };
        api("records.create", { collection: 'completions', value }).then(() => loadRecords()).catch(() => { /* preview */ });
      }
      return;
    }
    // lift
    if (g.checkpoint < 5 && distXZ(p, liftPos(g.checkpoint)) < 3.4 && Math.abs(p.y - ISLANDS[g.checkpoint].c.y) < 3) {
      const i = g.checkpoint;
      if (!g.seals[i]) { g.msg = `🔒 The wind lift is sealed. Earn the ${SEAL_NAMES[i]} Seal first!`; g.msgT = 3; sfx('wrong'); return; }
      g.transit = { from: { ...p }, to: add(spawnPos(i + 1), v(0, 0.1, 0)), t: 0, dest: i + 1 };
      sfx('lift'); return;
    }
    // crystals
    if (g.checkpoint === 2 && !g.seals[2]) {
      const idx = CRYSTALS.findIndex(c => distXZ(p, c) < 3 && Math.abs(p.y - c.y) < 3.5);
      if (idx >= 0) {
        g.crystalFlash[idx] = 0.8; tone(mutedRef.current ? 0 : [660, 880, 990, 1174][idx], 0.5, 'sine', mutedRef.current ? 0 : 0.14);
        burst(add(CRYSTALS[idx], v(0, 2.4, 0)), CRYSTAL_COLORS[idx], 18, 5);
        if (idx === SEQ[g.seqStep]) {
          g.seqStep++;
          if (g.seqStep >= 4) awardSeal(2);
          else { g.msg = `♪ ${CRYSTAL_NAMES[idx]} sings true… next: ${CRYSTAL_NAMES[SEQ[g.seqStep]]}`; g.msgT = 2.4; }
        } else { g.seqStep = 0; g.msg = '✗ Wrong note — the sequence resets. Amber first!'; g.msgT = 2.6; sfx('wrong'); }
        return;
      }
    }
    // flame pillars
    if (g.checkpoint === 3 && !g.seals[3]) {
      const idx = PILLARS.findIndex((pp, k) => !g.pillars[k] && distXZ(p, pp) < 4.2);
      if (idx >= 0) {
        if (!g.carrying) { g.msg = 'You need a water orb to douse this pillar!'; g.msgT = 2.4; sfx('wrong'); return; }
        g.pillars[idx] = true; g.carrying = false; sfx('splash');
        burst(add(PILLARS[idx], v(0, 3, 0)), '#7fd8ff', 36, 7);
        if (g.pillars.every(Boolean)) awardSeal(3);
        else { g.msg = `💧 Pillar doused! ${g.pillars.filter(Boolean).length} / 4`; g.msgT = 2.4; }
        return;
      }
    }
    // storm rods
    if (g.checkpoint === 4 && !g.seals[4]) {
      const idx = RODS.findIndex((r, k) => !g.rods[k] && distXZ(p, r) < 3.4);
      if (idx >= 0) {
        g.rods[idx] = true; sfx('thunder');
        burst(add(RODS[idx], v(0, 3.6, 0)), '#c9a7ff', 34, 8);
        if (g.rods.every(Boolean)) awardSeal(4);
        else { g.msg = `⚡ Rod awake! ${g.rods.filter(Boolean).length} / 3`; g.msgT = 2.4; }
        return;
      }
    }
    // guardian talk
    const gi = g.checkpoint;
    if (gi < 5 && distXZ(p, GUARDIAN_POS[gi]) < 5) {
      const obj = objectiveOf(g);
      showDialogue(ISLANDS[gi].guardian!, g.seals[gi] ? `The ${SEAL_NAMES[gi]} Seal is yours. The wind lift glows at the island's edge — onward, upward!` : `Your task: ${obj.text}. (${obj.progress}) Follow the beam of light.`);
      return;
    }
  }, [awardSeal, burst, loadRecords, objectiveOf, setMode, sfx, showDialogue]);

  const attack = useCallback(() => {
    const g = gRef.current;
    if (modeRef.current !== 'playing') return;
    g.swing = 0.35; sfx('swing');
    interact();
  }, [interact, sfx]);

  /* ---------- main loop ---------- */
  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext('2d')!;
    let raf = 0; let last = performance.now(); let hudT = 0;
    const resize = () => {
      const dpr = Math.min(1.6, window.devicePixelRatio || 1);
      canvas.width = Math.floor(canvas.clientWidth * dpr);
      canvas.height = Math.floor(canvas.clientHeight * dpr);
    };
    resize(); window.addEventListener('resize', resize);

    const groundAt = (p: V): { y: number; island: number } | null => {
      let best: { y: number; island: number } | null = null;
      ISLANDS.forEach((isl, i) => {
        if (distXZ(p, isl.c) < isl.r && p.y >= isl.c.y - 1.2) {
          if (!best || isl.c.y > best.y) best = { y: isl.c.y, island: i };
        }
      });
      return best;
    };

    const arrive = (dest: number) => {
      const g = gRef.current;
      g.checkpoint = dest; g.island = dest;
      g.health = Math.min(100, g.health + 30);
      if (!g.seenIntro[dest]) {
        g.seenIntro[dest] = true; sfx('roar');
        showDialogue(INTRO[dest].title, INTRO[dest].text);
      } else { g.msg = `☁ ${ISLANDS[dest].name}`; g.msgT = 2.6; }
    };

    const update = (dt: number) => {
      const g = gRef.current;
      g.t += dt;
      // particles always drift
      g.particles = g.particles.filter(pt => (pt.life += dt) < pt.max);
      g.particles.forEach(pt => { pt.vel.y += pt.grav * dt; pt.p = add(pt.p, mul(pt.vel, dt)); });
      if (modeRef.current === 'start') { g.camYaw += dt * 0.12; return; }
      if (modeRef.current !== 'playing') return;
      g.time += dt;
      if (g.msgT > 0) g.msgT -= dt;
      if (g.invuln > 0) g.invuln -= dt;
      if (g.hurtFlash > 0) g.hurtFlash -= dt;
      if (g.swing > 0) g.swing -= dt;
      g.crystalFlash = g.crystalFlash.map(f => Math.max(0, f - dt));
      if (g.checkpoint === 5) g.gateOpen = Math.min(1, g.gateOpen + dt * 0.5);

      // transit (wind lift ride)
      if (g.transit) {
        const tr = g.transit; tr.t += dt / 2.6;
        const t = Math.min(1, tr.t);
        const mid = mul(add(tr.from, tr.to), 0.5); mid.y = Math.max(tr.from.y, tr.to.y) + 13;
        const a = add(mul(tr.from, (1 - t) * (1 - t)), mul(mid, 2 * (1 - t) * t));
        g.pos = add(a, mul(tr.to, t * t));
        g.vel = v(0, 0, 0); g.gliding = true;
        if (rnd(g.t * 60) > 0.4) burst(g.pos, '#bfe9ff', 2, 1.5);
        if (t >= 1) { const dest = tr.dest; g.transit = null; g.gliding = false; arrive(dest); }
        return;
      }

      // input direction (camera-relative)
      const keys = keysRef.current;
      let ix = 0, iz = 0;
      if (keys.has('w') || keys.has('arrowup')) iz += 1;
      if (keys.has('s') || keys.has('arrowdown')) iz -= 1;
      if (keys.has('a') || keys.has('arrowleft')) ix -= 1;
      if (keys.has('d') || keys.has('arrowright')) ix += 1;
      if (joyRef.current.active) { ix += joyRef.current.x; iz += -joyRef.current.y; }
      const mag = Math.hypot(ix, iz);
      if (mag > 1) { ix /= mag; iz /= mag; }
      const fwd = v(Math.sin(g.camYaw), 0, Math.cos(g.camYaw));
      const right = v(-fwd.z, 0, fwd.x);
      const wish = add(mul(fwd, iz), mul(right, ix));
      const jumpHeld = keys.has(' ') || touchRef.current.jump;
      const sprintHeld = keys.has('shift') || keys.has('e') || touchRef.current.sprint;
      const sprinting = sprintHeld && mag > 0.1 && g.stamina > 1;
      const speed = sprinting ? 13.5 : 9;
      if (sprinting) g.stamina = Math.max(0, g.stamina - 22 * dt);

      const onIce = g.checkpoint === 2 && g.grounded;
      const accel = g.grounded ? (onIce ? 1.6 : 11) : 3.2;
      g.vel.x = lerp(g.vel.x, wish.x * speed, Math.min(1, accel * dt));
      g.vel.z = lerp(g.vel.z, wish.z * speed, Math.min(1, accel * dt));
      if (mag > 0.1) {
        const targetFacing = Math.atan2(wish.x, wish.z);
        let d = targetFacing - g.facing;
        while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
        g.facing += d * Math.min(1, 12 * dt);
      }
      // wind push in Wind Kingdom
      if (g.checkpoint === 1) {
        const gust = Math.sin(g.t * 0.7) * (g.grounded ? 1.2 : 4.5);
        g.vel.x += gust * dt; g.vel.z += Math.cos(g.t * 0.5) * (g.grounded ? 0.6 : 2.4) * dt;
      }
      // jump / glide
      g.gliding = false;
      if (jumpHeld && g.grounded) { g.vel.y = 11.5; g.grounded = false; sfx('jump'); burst(g.pos, '#ffffff', 8, 2.5); }
      else if (jumpHeld && !g.grounded && g.vel.y < 2.5 && g.stamina > 0) {
        g.gliding = true;
        g.vel.y = Math.max(g.vel.y - 6 * dt, -3.2);
        g.stamina = Math.max(0, g.stamina - 13 * dt);
        // glide forward along facing
        g.vel.x += Math.sin(g.facing) * 7 * dt;
        g.vel.z += Math.cos(g.facing) * 7 * dt;
      } else {
        g.vel.y -= 27 * dt;
      }
      if (!sprinting && !g.gliding) g.stamina = Math.min(100, g.stamina + (g.grounded ? 26 : 10) * dt);

      g.pos = add(g.pos, mul(g.vel, dt));
      const ground = groundAt(g.pos);
      if (ground && g.pos.y <= ground.y + 0.02 && g.vel.y <= 0) {
        g.pos.y = ground.y; g.vel.y = 0; g.grounded = true;
        if (ground.island !== g.island) g.island = ground.island;
      } else if (ground && Math.abs(g.pos.y - ground.y) < 0.05) g.grounded = true;
      else g.grounded = false;

      // updrafts
      if (g.checkpoint === 1) for (const u of UPDRAFTS) {
        if (distXZ(g.pos, u) < 2.6 && g.pos.y < u.y + 16) { g.vel.y = Math.max(g.vel.y, 13); g.grounded = false; if (rnd(g.t * 40) > 0.5) burst(add(u, v(0, 1, 0)), '#d8fff4', 2, 2); }
      }
      // fell off
      if (g.pos.y < ISLANDS[g.checkpoint].c.y - 26) {
        g.pos = add(spawnPos(g.checkpoint), v(0, 0.2, 0)); g.vel = v(0, 0, 0);
        g.invuln = 0; damage(15, '☁ The clouds caught you… but it stings. −15 health');
        g.invuln = 1.5;
      }

      /* --- challenge pickups --- */
      if (g.checkpoint === 0 && !g.seals[0]) {
        g.appleTimer -= dt;
        if (g.appleTimer <= 0) { g.apples = APPLES.map(() => false); g.appleTimer = 120; g.msg = '🔔 The meadow bell tolls — the apples regrow. Try again!'; g.msgT = 3; sfx('wrong'); }
        APPLES.forEach((a, k) => {
          if (!g.apples[k] && dist(g.pos, a) < 1.9) {
            g.apples[k] = true; sfx('pickup'); burst(a, '#ffd873', 20, 5);
            if (g.apples.every(Boolean)) awardSeal(0);
            else { g.msg = `🍎 Golden apple! ${g.apples.filter(Boolean).length} / 5`; g.msgT = 2; }
          }
        });
      }
      if (g.checkpoint === 1 && !g.seals[1]) {
        RINGS.forEach((r, k) => {
          if (!g.rings[k] && dist(add(g.pos, v(0, 1.2, 0)), r) < 3) {
            g.rings[k] = true; sfx('coin'); burst(r, '#2fc4b2', 28, 6);
            g.stamina = Math.min(100, g.stamina + 35);
            if (g.rings.every(Boolean)) awardSeal(1);
            else { g.msg = `🌀 Wind ring! ${g.rings.filter(Boolean).length} / 6`; g.msgT = 2; }
          }
        });
      }
      if (g.checkpoint === 3 && !g.seals[3] && !g.carrying) {
        ORB_SPOTS.forEach((o, k) => {
          if (!g.orbTaken[k] && dist(g.pos, o) < 2) {
            g.orbTaken[k] = true; g.carrying = true; sfx('pickup'); burst(o, '#7fd8ff', 20, 5);
            g.msg = '💧 Water orb carried — take it to a flame pillar!'; g.msgT = 2.4;
            setTimeout(() => { gRef.current.orbTaken[k] = false; }, 6000);
          }
        });
      }
      COIN_POS.forEach((c, k) => {
        if (!g.coinTaken[k] && dist(add(g.pos, v(0, 1, 0)), c) < 2) {
          g.coinTaken[k] = true; g.coins++; sfx('coin'); burst(c, '#ffd873', 16, 4.5);
          g.msg = `⭐ Sky coin! ${g.coins} / 20`; g.msgT = 1.6;
        }
      });
      HEART_POS.forEach((h, k) => {
        if (g.heartTaken[k]) { g.heartTimer[k] -= dt; if (g.heartTimer[k] <= 0) g.heartTaken[k] = false; }
        else if (dist(g.pos, h) < 2 && g.health < 100) {
          g.heartTaken[k] = true; g.heartTimer[k] = 25; g.health = Math.min(100, g.health + 35);
          sfx('pickup'); burst(h, '#ff8fb3', 20, 5); g.msg = '❤ +35 health'; g.msgT = 1.8;
        }
      });

      /* --- hazards --- */
      if (g.checkpoint === 3 && !g.seals[3]) {
        g.fireTimer -= dt;
        if (g.fireTimer <= 0) {
          g.fireTimer = 2.3;
          const from = add(GUARDIAN_POS[3], v(0, 3.4, 0));
          const target = add(g.pos, mul(g.vel, 0.45));
          g.fireballs.push({ p: from, vel: mul(norm(sub(add(target, v(0, 1, 0)), from)), 15), life: 4 });
          sfx('roar');
        }
      }
      g.fireballs = g.fireballs.filter(f => (f.life -= dt) > 0 && f.p.y > ISLANDS[3].c.y - 4);
      g.fireballs.forEach(f => {
        f.p = add(f.p, mul(f.vel, dt));
        if (rnd(g.t * 50 + f.p.x) > 0.4) g.particles.push({ p: { ...f.p }, vel: v(0, 1.5, 0), life: 0, max: 0.5, color: '#ff9a3c', size: 0.3, grav: 2 });
        if (dist(f.p, add(g.pos, v(0, 1.2, 0))) < 1.5) { f.life = 0; damage(14, '🔥 Fireball! −14 health'); }
      });
      if (g.checkpoint === 4 && !g.seals[4]) {
        g.strikeTimer -= dt;
        if (g.strikeTimer <= 0) {
          g.strikeTimer = 2.6;
          const nearRod = RODS.some((r, k) => !g.rods[k] && distXZ(g.pos, r) < 7);
          const base = nearRod && rnd(g.t) > 0.45 ? g.pos : add(ISLANDS[4].c, v((rnd(g.t * 3) - 0.5) * 18, 0, (rnd(g.t * 7) - 0.5) * 18));
          g.strikes.push({ p: v(base.x, ISLANDS[4].c.y, base.z), t: 0, struck: false });
        }
      }
      g.strikes = g.strikes.filter(s => s.t < 1.5);
      g.strikes.forEach(s => {
        s.t += dt;
        if (s.t >= 1 && !s.struck) {
          s.struck = true; sfx('thunder');
          burst(add(s.p, v(0, 1, 0)), '#e6dcff', 26, 7);
          if (distXZ(g.pos, s.p) < 3.1 && Math.abs(g.pos.y - s.p.y) < 3) damage(16, '⚡ Struck by lightning! −16 health');
        }
      });
    };

    /* ================= rendering ================= */
    const draw = () => {
      const g = gRef.current;
      const W = canvas.width, H = canvas.height;
      if (!W || !H) return;
      const alt = clamp(g.pos.y / 94, 0, 1);
      const skyTop = `rgb(${Math.round(lerp(70, 38, alt))},${Math.round(lerp(150, 52, alt))},${Math.round(lerp(235, 130, alt))})`;
      const skyBot = `rgb(${Math.round(lerp(205, 150, alt))},${Math.round(lerp(238, 170, alt))},${Math.round(lerp(255, 230, alt))})`;
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, skyTop); grad.addColorStop(0.65, skyBot); grad.addColorStop(1, '#fff4e0');
      ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
      // sun / stars
      ctx.fillStyle = 'rgba(255,240,190,.95)';
      ctx.beginPath(); ctx.arc(W * 0.84, H * 0.14, H * 0.045, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,240,190,.25)';
      ctx.beginPath(); ctx.arc(W * 0.84, H * 0.14, H * 0.085, 0, Math.PI * 2); ctx.fill();
      if (alt > 0.35) for (let i = 0; i < 70; i++) {
        ctx.fillStyle = `rgba(255,255,255,${(alt - 0.3) * (0.4 + rnd(i) * 0.6)})`;
        ctx.fillRect(rnd(i * 3) * W, rnd(i * 7) * H * 0.55, 2.4, 2.4);
      }

      const camDist = 17;
      const camTarget = add(g.pos, v(0, 2.2, 0));
      const camPos = v(
        camTarget.x - Math.sin(g.camYaw) * Math.cos(g.camPitch) * camDist,
        camTarget.y + Math.sin(g.camPitch) * camDist,
        camTarget.z - Math.cos(g.camYaw) * Math.cos(g.camPitch) * camDist,
      );
      const cf = norm(sub(camTarget, camPos));
      const cr = norm(cross(cf, v(0, 1, 0)));
      const cu = cross(cr, cf);
      const focal = H * 0.95;
      type P2 = { x: number; y: number; s: number; d: number } | null;
      const proj = (p: V): P2 => {
        const d = sub(p, camPos);
        const cz = dot(d, cf);
        if (cz < 0.6) return null;
        return { x: W / 2 + (dot(d, cr) / cz) * focal, y: H / 2 - (dot(d, cu) / cz) * focal, s: focal / cz, d: cz };
      };
      const poly = (pts: V[], fill: string, stroke?: string) => {
        const ps = pts.map(proj);
        if (ps.some(p => !p)) return;
        ctx.beginPath();
        ps.forEach((p, i) => i === 0 ? ctx.moveTo(p!.x, p!.y) : ctx.lineTo(p!.x, p!.y));
        ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
        if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.stroke(); }
      };
      const disc = (c: V, r: number, fill: string, yOff = 0) => {
        const pts: V[] = [];
        for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; pts.push(v(c.x + Math.cos(a) * r, c.y + yOff, c.z + Math.sin(a) * r)); }
        poly(pts, fill);
      };
      const box = (c: V, w: number, h: number, d: number, color: string, roof?: string) => {
        const x0 = c.x - w / 2, x1 = c.x + w / 2, z0 = c.z - d / 2, z1 = c.z + d / 2, y0 = c.y, y1 = c.y + h;
        const shade = (hex: string, f: number) => {
          const n = parseInt(hex.slice(1), 16);
          const r = clamp(((n >> 16) & 255) * f, 0, 255), gg = clamp(((n >> 8) & 255) * f, 0, 255), b = clamp((n & 255) * f, 0, 255);
          return `rgb(${r|0},${gg|0},${b|0})`;
        };
        poly([v(x0,y0,z1),v(x1,y0,z1),v(x1,y1,z1),v(x0,y1,z1)], shade(color, 0.82));
        poly([v(x1,y0,z0),v(x1,y0,z1),v(x1,y1,z1),v(x1,y1,z0)], shade(color, 0.66));
        poly([v(x0,y0,z0),v(x0,y0,z1),v(x0,y1,z1),v(x0,y1,z0)], shade(color, 0.74));
        poly([v(x0,y0,z0),v(x1,y0,z0),v(x1,y1,z0),v(x0,y1,z0)], shade(color, 0.58));
        if (roof) {
          const peak = v(c.x, y1 + h * 0.55, c.z);
          poly([v(x0 - 0.3, y1, z1 + 0.3), v(x1 + 0.3, y1, z1 + 0.3), peak], shade(roof, 0.9));
          poly([v(x1 + 0.3, y1, z0 - 0.3), v(x1 + 0.3, y1, z1 + 0.3), peak], shade(roof, 0.7));
          poly([v(x0 - 0.3, y1, z0 - 0.3), v(x0 - 0.3, y1, z1 + 0.3), peak], shade(roof, 0.8));
          poly([v(x0 - 0.3, y1, z0 - 0.3), v(x1 + 0.3, y1, z0 - 0.3), peak], shade(roof, 0.62));
        } else poly([v(x0,y1,z0),v(x1,y1,z0),v(x1,y1,z1),v(x0,y1,z1)], shade(color, 1.08));
      };
      const cone = (c: V, r: number, h: number, color: string, down = false) => {
        const apex = v(c.x, c.y + (down ? -h : h), c.z);
        for (let i = 0; i < 10; i++) {
          const a0 = (i / 10) * Math.PI * 2, a1 = ((i + 1) / 10) * Math.PI * 2;
          const f = 0.72 + 0.28 * Math.abs(Math.sin(a0 + 0.6));
          const n = parseInt(color.slice(1), 16);
          const col = `rgb(${clamp(((n>>16)&255)*f,0,255)|0},${clamp(((n>>8)&255)*f,0,255)|0},${clamp((n&255)*f,0,255)|0})`;
          poly([v(c.x + Math.cos(a0) * r, c.y, c.z + Math.sin(a0) * r), v(c.x + Math.cos(a1) * r, c.y, c.z + Math.sin(a1) * r), apex], col);
        }
      };
      const billboard = (p: V, fn: (x: number, y: number, s: number) => void) => {
        const q = proj(p); if (!q) return; fn(q.x, q.y, q.s);
      };
      const label = (p: V, text: string, color = '#fff') => billboard(p, (x, y, s) => {
        const fs = clamp(s * 0.55, 10, 26);
        ctx.font = `800 ${fs}px Nunito, sans-serif`; ctx.textAlign = 'center';
        ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(20,26,54,.65)';
        ctx.strokeText(text, x, y); ctx.fillStyle = color; ctx.fillText(text, x, y);
      });

      interface Item { d: number; fn: () => void }
      const items: Item[] = [];
      const push = (p: V, fn: () => void) => { const q = proj(p); items.push({ d: q ? q.d : 9999, fn }); };

      // clouds
      for (let i = 0; i < 46; i++) {
        const base = ISLANDS[i % 6].c;
        const p = v(base.x + (rnd(i * 3) - 0.5) * 110 + Math.sin(g.t * 0.05 + i) * 3, base.y - 7 - rnd(i * 5) * 9, base.z + (rnd(i * 7) - 0.5) * 110);
        push(p, () => billboard(p, (x, y, s) => {
          ctx.fillStyle = 'rgba(255,255,255,.88)';
          const r = s * (2.6 + rnd(i) * 2.4);
          [[0, 0, 1], [-0.8, 0.12, 0.7], [0.8, 0.1, 0.75], [0.2, -0.28, 0.8]].forEach(([ox, oy, os]) => {
            ctx.beginPath(); ctx.ellipse(x + ox * r, y + oy * r, r * os, r * os * 0.42, 0, 0, Math.PI * 2); ctx.fill();
          });
        }));
      }
      // birds
      for (let i = 0; i < 9; i++) {
        const a = g.t * 0.14 + i * 0.9;
        const p = v(Math.cos(a) * (26 + i * 3), 14 + i * 9 + Math.sin(g.t + i) * 1.4, Math.sin(a) * (26 + i * 3) - 10);
        push(p, () => billboard(p, (x, y, s) => {
          const w = clamp(s * 0.7, 4, 22), flap = Math.sin(g.t * 9 + i * 2) * w * 0.45;
          ctx.strokeStyle = 'rgba(30,40,80,.8)'; ctx.lineWidth = Math.max(1.6, s * 0.09); ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(x - w, y - flap); ctx.quadraticCurveTo(x, y + w * 0.25, x + w, y - flap); ctx.stroke();
        }));
      }
      // rainbow near meadow
      push(add(ISLANDS[0].c, v(-24, 8, -26)), () => {
        ['#ff6b6b', '#ffb340', '#ffe066', '#6bdb7a', '#4da3ff', '#b78bff'].forEach((col, k) => {
          ctx.beginPath(); let started = false;
          for (let i = 0; i <= 24; i++) {
            const a = (i / 24) * Math.PI;
            const p = proj(v(-24 + Math.cos(a) * (17 - k * 0.8), Math.sin(a) * (13 - k * 0.6), -26));
            if (!p) continue;
            if (!started) { ctx.moveTo(p.x, p.y); started = true; } else ctx.lineTo(p.x, p.y);
          }
          ctx.strokeStyle = col + 'aa'; ctx.lineWidth = Math.max(2, H * 0.006); ctx.stroke();
        });
      });

      // islands + props
      ISLANDS.forEach((isl, i) => {
        push(isl.c, () => {
          cone(v(isl.c.x, isl.c.y - 0.4, isl.c.z), isl.r * 0.96, isl.r * 0.95, isl.rock, true);
          disc(isl.c, isl.r, isl.top, 0);
          disc(isl.c, isl.r * 0.78, isl.top2, 0.06);
          disc(isl.c, isl.r * 0.45, isl.top, 0.1);
          // rim stones / flowers
          for (let k = 0; k < 14; k++) {
            const a = (k / 14) * Math.PI * 2 + rnd(i * 9 + k);
            const p = add(isl.c, v(Math.cos(a) * (isl.r - 1), 0.25, Math.sin(a) * (isl.r - 1)));
            billboard(p, (x, y, s) => {
              ctx.fillStyle = i === 0 ? ['#ff8fb3', '#ffe066', '#fff'][k % 3] : i === 3 ? '#ff7a3c' : i === 2 ? '#dff4ff' : 'rgba(255,255,255,.75)';
              ctx.beginPath(); ctx.arc(x, y, clamp(s * 0.16, 1.5, 7), 0, Math.PI * 2); ctx.fill();
            });
          }
          // waterfall
          if (i === 0 || i === 2) {
            const edge = add(isl.c, v(isl.r * 0.72, 0, isl.r * 0.55));
            poly([edge, add(edge, v(1.6, 0, 0.6)), add(edge, v(2.2, -13, 1)), add(edge, v(0.2, -13, 0.2))], 'rgba(140,215,255,.5)');
          }
        });
        // trees / props per island
        const treeSpots = around(i, i === 5 ? 4 : 6, isl.r - 3.5, 0, 200 + i * 31);
        treeSpots.forEach((tp, k) => {
          if (distXZ(tp, GUARDIAN_POS[i] ?? isl.c) < 4) return;
          push(tp, () => {
            if (i === 0 || i === 1) { box(tp, 0.5, 1.6, 0.5, '#7a5230'); cone(add(tp, v(0, 1.4, 0)), 1.5, 3.2, i === 0 ? '#2e8b3e' : '#1f9d8a'); }
            else if (i === 2) cone(tp, 0.9, 3.4 + rnd(k) * 2, '#8fd4ff');
            else if (i === 3) { cone(tp, 1.3, 2.6, '#4a3230'); billboard(add(tp, v(0, 1, 0)), (x, y, s) => { ctx.fillStyle = `rgba(255,${120 + Math.sin(g.t * 6 + k) * 50},40,.9)`; ctx.beginPath(); ctx.arc(x, y, clamp(s * 0.22, 2, 9), 0, Math.PI * 2); ctx.fill(); }); }
            else if (i === 4) box(tp, 0.8, 3.6 + rnd(k) * 2, 0.8, '#3a3a5e');
            else { box(tp, 0.45, 1.4, 0.45, '#8a6a4f'); cone(add(tp, v(0, 1.2, 0)), 1.3, 2.8, '#c9a13c'); }
          });
        });
        if (i === 0) {
          [[-7, -6], [7.5, -7], [-9, 4]].forEach(([ox, oz], k) => {
            const hp = add(isl.c, v(ox, 0, oz));
            push(hp, () => { box(hp, 3.4, 2.6, 3.2, ['#fff3d6', '#ffe3ec', '#e3f2ff'][k], ['#c94f4f', '#7a5fd0', '#3f9db8'][k]); box(add(hp, v(0, 0, 1.65)), 0.9, 1.6, 0.15, '#7a5230'); });
          });
        }
        if (i === 1) {
          const wp = add(isl.c, v(-6, 0, -6));
          push(wp, () => {
            box(wp, 2.6, 6.5, 2.6, '#f5ead2', '#b85c38');
            billboard(add(wp, v(0, 5.6, 1.8)), (x, y, s) => {
              ctx.strokeStyle = '#fff8e7'; ctx.lineWidth = clamp(s * 0.22, 2, 9); ctx.lineCap = 'round';
              for (let b = 0; b < 4; b++) {
                const a = g.t * 1.6 + (b * Math.PI) / 2;
                ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * s * 2.6, y + Math.sin(a) * s * 2.6); ctx.stroke();
              }
              ctx.fillStyle = '#b85c38'; ctx.beginPath(); ctx.arc(x, y, clamp(s * 0.3, 2, 10), 0, Math.PI * 2); ctx.fill();
            });
          });
          UPDRAFTS.forEach(u => push(u, () => {
            disc(u, 2.4, 'rgba(160,255,235,.4)', 0.12);
            for (let k = 0; k < 3; k++) {
              const yy = ((g.t * 4 + k * 2.4) % 7);
              billboard(add(u, v(Math.sin(g.t * 3 + k * 2) * 0.9, yy, Math.cos(g.t * 3 + k * 2) * 0.9)), (x, y, s) => {
                ctx.strokeStyle = 'rgba(220,255,248,.85)'; ctx.lineWidth = clamp(s * 0.1, 1.5, 5);
                ctx.beginPath(); ctx.arc(x, y, clamp(s * (0.5 + yy * 0.12), 3, 42), 0.4, Math.PI * 1.5); ctx.stroke();
              });
            }
          }));
        }
        if (i === 5) {
          // castle
          const base = add(isl.c, v(0, 0, -9));
          push(base, () => {
            box(add(base, v(0, 0, 0)), 11, 7, 5, '#f3e6c8');
            [[-6.5, 11], [6.5, 11], [-3.4, 8.5], [3.4, 8.5]].forEach(([ox, h]) => {
              box(add(base, v(ox, 0, 0)), 2.8, h, 2.8, '#efe0ba');
              cone(add(base, v(ox, h, 0)), 2.2, 3.6, '#c94f7a');
              billboard(add(base, v(ox, h + 3.9, 0)), (x, y, s) => {
                ctx.fillStyle = '#f5b93f';
                ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + s * 1.1, y + s * 0.28); ctx.lineTo(x, y + s * 0.56); ctx.closePath(); ctx.fill();
              });
            });
            box(add(base, v(0, 7, 0)), 5, 4.5, 4.4, '#f7ecc4');
            cone(add(base, v(0, 11.5, 0)), 3.6, 4.6, '#7a5fd0');
            // windows
            for (let k = -2; k <= 2; k++) box(add(base, v(k * 2, 3.4, 2.55)), 0.8, 1.5, 0.12, '#ffd873');
          });
          // gate
          push(GATE_POS, () => {
            const open = g.gateOpen;
            box(add(GATE_POS, v(-3.4, 0, 0)), 1.1, 6.4, 1.1, '#d9c48f');
            box(add(GATE_POS, v(3.4, 0, 0)), 1.1, 6.4, 1.1, '#d9c48f');
            box(add(GATE_POS, v(0, 6.4, 0)), 8, 1, 1.2, '#f5b93f');
            const slide = open * 2.7;
            box(add(GATE_POS, v(-1.5 - slide, 0, 0)), 2.9, 5.6, 0.35, '#8a6a2f');
            box(add(GATE_POS, v(1.5 + slide, 0, 0)), 2.9, 5.6, 0.35, '#8a6a2f');
            label(add(GATE_POS, v(0, 8.2, 0)), open > 0.6 ? '✦ The Gate is Open ✦' : '🔒 Sky Castle Gate', '#ffe9a8');
          });
          // throne + crown
          push(CROWN_POS, () => {
            box(add(CROWN_POS, v(0, -2.2, -0.6)), 2.6, 3.4, 0.8, '#7a2e4f');
            box(add(CROWN_POS, v(0, -2.2, 0.4)), 2.4, 1.1, 1.6, '#a83a68');
            const bob = Math.sin(g.t * 2.2) * 0.3;
            billboard(add(CROWN_POS, v(0, bob, 0)), (x, y, s) => {
              const w = clamp(s * 1.5, 8, 64);
              ctx.fillStyle = '#ffd23c'; ctx.strokeStyle = '#b97e0a'; ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.moveTo(x - w / 2, y + w * 0.32); ctx.lineTo(x - w / 2, y - w * 0.28); ctx.lineTo(x - w / 4, y + w * 0.02);
              ctx.lineTo(x, y - w * 0.5); ctx.lineTo(x + w / 4, y + w * 0.02); ctx.lineTo(x + w / 2, y - w * 0.28); ctx.lineTo(x + w / 2, y + w * 0.32);
              ctx.closePath(); ctx.fill(); ctx.stroke();
              ['#ff5d7a', '#4da3ff', '#3fd68f'].forEach((c, k) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x + (k - 1) * w * 0.28, y + w * 0.14, w * 0.09, 0, Math.PI * 2); ctx.fill(); });
              ctx.fillStyle = `rgba(255,230,150,${0.35 + Math.sin(g.t * 4) * 0.15})`;
              ctx.beginPath(); ctx.arc(x, y, w * 0.85, 0, Math.PI * 2); ctx.fill();
            });
            label(add(CROWN_POS, v(0, 2.4, 0)), '👑 Crown of Clouds', '#ffe9a8');
          });
        }
        // lift pad + floating stairs to next
        if (i < 5) {
          const lp = liftPos(i);
          const unlocked = g.seals[i];
          push(lp, () => {
            disc(lp, 2.5, unlocked ? 'rgba(255,215,115,.85)' : 'rgba(120,125,150,.8)', 0.14);
            disc(lp, 1.7, unlocked ? '#fff3cf' : '#9aa0b5', 0.2);
            for (let k = 0; k < 5; k++) {
              const a = g.t * (unlocked ? 2.2 : 0.4) + (k / 5) * Math.PI * 2;
              billboard(add(lp, v(Math.cos(a) * 1.9, 0.5 + ((g.t * 1.4 + k * 0.5) % 2.6), Math.sin(a) * 1.9)), (x, y, s) => {
                ctx.fillStyle = unlocked ? '#ffd873' : '#c8ccdd';
                ctx.beginPath(); ctx.arc(x, y, clamp(s * 0.16, 2, 8), 0, Math.PI * 2); ctx.fill();
              });
            }
            label(add(lp, v(0, 3.6, 0)), unlocked ? `⬆ Wind Lift → ${ISLANDS[i + 1].name}` : `🔒 Lift sealed — earn the ${SEAL_NAMES[i]} Seal`, unlocked ? '#ffe9a8' : '#dfe4ff');
          });
          // floating rocks / stairs arc
          for (let k = 1; k <= 6; k++) {
            const t = k / 7;
            const a = ISLANDS[i].c, b = ISLANDS[i + 1].c;
            const p = v(lerp(a.x, b.x, t), lerp(a.y, b.y, t) - 2 + Math.sin(t * Math.PI) * 5 + Math.sin(g.t + k) * 0.4, lerp(a.z, b.z, t));
            push(p, () => { cone(p, 1.7 - Math.abs(t - 0.5), 2.2, ISLANDS[i].rock, true); disc(p, 1.7 - Math.abs(t - 0.5), unlocked ? '#ffe9a8' : '#cfd6e8', 0.05); });
          }
        }
        // island name sign when near
        if (g.checkpoint === i) push(add(isl.c, v(0, 9.5, 0)), () => label(add(isl.c, v(0, 9.5, 0)), isl.name, 'rgba(255,255,255,.92)'));
      });

      /* guardians */
      GUARDIAN_POS.forEach((gp, i) => {
        push(gp, () => {
          const bob = Math.sin(g.t * 1.8 + i * 2) * 0.22;
          billboard(add(gp, v(0, bob, 0)), (x, y, s) => {
            const u = clamp(s, 2, 90); // ~1 world unit in px
            ctx.lineCap = 'round';
            if (i === 0) { // stag
              ctx.fillStyle = '#9a6a42';
              ctx.beginPath(); ctx.ellipse(x, y - u * 2.1, u * 1.5, u * 0.95, 0, 0, Math.PI * 2); ctx.fill();
              ctx.strokeStyle = '#7d5433'; ctx.lineWidth = u * 0.34;
              [[-1, 0], [-0.55, 0.2], [0.8, 0], [1.15, 0.2]].forEach(([ox]) => { ctx.beginPath(); ctx.moveTo(x + ox * u, y - u * 1.6); ctx.lineTo(x + ox * u, y); ctx.stroke(); });
              ctx.strokeStyle = '#9a6a42'; ctx.lineWidth = u * 0.55;
              ctx.beginPath(); ctx.moveTo(x + u * 1.2, y - u * 2.5); ctx.lineTo(x + u * 1.9, y - u * 3.7); ctx.stroke();
              ctx.fillStyle = '#a97a4e'; ctx.beginPath(); ctx.ellipse(x + u * 2.15, y - u * 3.85, u * 0.62, u * 0.45, 0.4, 0, Math.PI * 2); ctx.fill();
              ctx.strokeStyle = '#e8d9b0'; ctx.lineWidth = u * 0.16;
              [-0.25, 0.25].forEach(off => {
                ctx.beginPath(); ctx.moveTo(x + (1.95 + off) * u, y - u * 4.2);
                ctx.quadraticCurveTo(x + (1.7 + off) * u, y - u * 5.4, x + (1.25 + off) * u, y - u * 6);
                ctx.moveTo(x + (1.82 + off) * u, y - u * 5); ctx.lineTo(x + (2.35 + off) * u, y - u * 5.5);
                ctx.moveTo(x + (1.6 + off) * u, y - u * 5.5); ctx.lineTo(x + (1.15 + off) * u, y - u * 5.2);
                ctx.stroke();
              });
              ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(x + u * 2.3, y - u * 3.95, u * 0.11, 0, Math.PI * 2); ctx.fill();
              ctx.fillStyle = 'rgba(255,240,190,.5)'; ctx.beginPath(); ctx.arc(x, y - u * 2.4, u * 2.1, 0, Math.PI * 2); ctx.fill();
            } else if (i === 1) { // eagle (hovering)
              const hy = y - u * 3.6 + Math.sin(g.t * 2.4) * u * 0.3;
              const flap = Math.sin(g.t * 5) * u * 1.1;
              ctx.fillStyle = '#5a7fa8';
              [[-1], [1]].forEach(([dir]) => {
                ctx.beginPath(); ctx.moveTo(x, hy);
                ctx.quadraticCurveTo(x + dir * u * 2.2, hy - u * 1.2 - flap, x + dir * u * 3.9, hy - u * 0.4 - flap * 1.5);
                ctx.quadraticCurveTo(x + dir * u * 2, hy + u * 0.5, x, hy + u * 0.6);
                ctx.closePath(); ctx.fill();
              });
              ctx.fillStyle = '#7fa8cc'; ctx.beginPath(); ctx.ellipse(x, hy + u * 0.3, u * 0.85, u * 1.05, 0, 0, Math.PI * 2); ctx.fill();
              ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, hy - u * 0.85, u * 0.62, 0, Math.PI * 2); ctx.fill();
              ctx.fillStyle = '#f5a623'; ctx.beginPath(); ctx.moveTo(x - u * 0.22, hy - u * 0.7); ctx.lineTo(x + u * 0.22, hy - u * 0.7); ctx.lineTo(x, hy - u * 0.25); ctx.closePath(); ctx.fill();
              ctx.fillStyle = '#1d2440';
              [-0.24, 0.24].forEach(off => { ctx.beginPath(); ctx.arc(x + off * u, hy - u * 0.95, u * 0.1, 0, Math.PI * 2); ctx.fill(); });
              ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(x - u * 0.7, hy + u * 1.2); ctx.lineTo(x + u * 0.7, hy + u * 1.2); ctx.lineTo(x, hy + u * 2.1); ctx.closePath(); ctx.fill();
            } else if (i === 2) { // golem
              ctx.fillStyle = '#7d94b8';
              ctx.fillRect(x - u * 1.15, y - u * 3.6, u * 2.3, u * 2.1);
              ctx.fillStyle = '#93aacd'; ctx.fillRect(x - u * 0.75, y - u * 4.9, u * 1.5, u * 1.3);
              ctx.fillStyle = '#6d84a8';
              ctx.fillRect(x - u * 1.95, y - u * 3.7, u * 0.75, u * 2.5);
              ctx.fillRect(x + u * 1.2, y - u * 3.7, u * 0.75, u * 2.5);
              ctx.fillRect(x - u * 1.05, y - u * 1.5, u * 0.85, u * 1.5);
              ctx.fillRect(x + u * 0.2, y - u * 1.5, u * 0.85, u * 1.5);
              ctx.fillStyle = '#bfe9ff';
              [[-0.35], [0.35]].forEach(([off]) => { ctx.beginPath(); ctx.arc(x + off * u, y - u * 4.25, u * 0.16, 0, Math.PI * 2); ctx.fill(); });
              ctx.fillStyle = '#8fd4ff';
              [[-0.8, -3.6, 1.1], [0.1, -3.6, 1.6], [0.85, -3.6, 0.9]].forEach(([ox, oy, h]) => {
                ctx.beginPath(); ctx.moveTo(x + (ox - 0.28) * u, y + oy * u); ctx.lineTo(x + ox * u, y + (oy - h) * u); ctx.lineTo(x + (ox + 0.28) * u, y + oy * u); ctx.closePath(); ctx.fill();
              });
              ctx.fillStyle = `rgba(140,220,255,${0.5 + Math.sin(g.t * 3) * 0.25})`;
              ctx.beginPath(); ctx.arc(x, y - u * 2.6, u * 0.42, 0, Math.PI * 2); ctx.fill();
            } else if (i === 3) { // dragon
              const flap = Math.sin(g.t * 4.2) * u * 0.8;
              ctx.fillStyle = '#c94f2e';
              [[-1], [1]].forEach(([dir]) => {
                ctx.beginPath(); ctx.moveTo(x + dir * u * 0.6, y - u * 2.9);
                ctx.quadraticCurveTo(x + dir * u * 2.6, y - u * 4.6 - flap, x + dir * u * 3.6, y - u * 3.4 - flap);
                ctx.quadraticCurveTo(x + dir * u * 2.2, y - u * 3.1, x + dir * u * 1.7, y - u * 2.2);
                ctx.closePath(); ctx.fill();
              });
              ctx.fillStyle = '#e05c33'; ctx.beginPath(); ctx.ellipse(x, y - u * 1.9, u * 1.25, u * 1.15, 0, 0, Math.PI * 2); ctx.fill();
              ctx.fillStyle = '#f7c873'; ctx.beginPath(); ctx.ellipse(x, y - u * 1.6, u * 0.7, u * 0.85, 0, 0, Math.PI * 2); ctx.fill();
              ctx.strokeStyle = '#e05c33'; ctx.lineWidth = u * 0.5;
              ctx.beginPath(); ctx.moveTo(x - u * 1.1, y - u * 1.3); ctx.quadraticCurveTo(x - u * 2.6, y - u * 0.7, x - u * 2.9, y - u * 1.9 + Math.sin(g.t * 3) * u * 0.3); ctx.stroke();
              ctx.fillStyle = '#e05c33'; ctx.beginPath(); ctx.arc(x + u * 0.4, y - u * 3.5, u * 0.78, 0, Math.PI * 2); ctx.fill();
              ctx.beginPath(); ctx.ellipse(x + u * 1.05, y - u * 3.25, u * 0.55, u * 0.38, 0, 0, Math.PI * 2); ctx.fill();
              ctx.fillStyle = '#f7e3b0';
              [[-0.1], [0.55]].forEach(([off]) => { ctx.beginPath(); ctx.moveTo(x + off * u, y - u * 4.15); ctx.lineTo(x + (off - 0.35) * u, y - u * 4.95); ctx.lineTo(x + (off + 0.3) * u, y - u * 4.1); ctx.closePath(); ctx.fill(); });
              ctx.fillStyle = '#ffe066'; ctx.beginPath(); ctx.arc(x + u * 0.62, y - u * 3.65, u * 0.14, 0, Math.PI * 2); ctx.fill();
              if (rnd(Math.floor(g.t * 2)) > 0.55) { ctx.fillStyle = 'rgba(255,140,50,.85)'; ctx.beginPath(); ctx.arc(x + u * 1.75, y - u * 3.2, u * (0.22 + rnd(g.t) * 0.2), 0, Math.PI * 2); ctx.fill(); }
            } else { // serpent
              for (let k = 0; k < 6; k++) {
                const sx = x + Math.sin(g.t * 2 + k * 0.85) * u * 0.85;
                const sy = y - k * u * 0.78;
                ctx.fillStyle = k % 2 ? '#5a4a9e' : '#6e5cb8';
                ctx.beginPath(); ctx.ellipse(sx, sy - u * 0.4, u * (1.05 - k * 0.07), u * 0.52, 0, 0, Math.PI * 2); ctx.fill();
              }
              const hx = x + Math.sin(g.t * 2 + 5 * 0.85) * u * 0.85, hy = y - 6 * u * 0.78 - u * 0.5;
              ctx.fillStyle = '#7d6cc9'; ctx.beginPath(); ctx.ellipse(hx, hy, u * 0.72, u * 0.58, 0, 0, Math.PI * 2); ctx.fill();
              ctx.fillStyle = '#c9a7ff';
              [[-0.55], [0.55]].forEach(([off]) => { ctx.beginPath(); ctx.moveTo(hx + off * u, hy - u * 0.4); ctx.lineTo(hx + off * u * 1.7, hy - u * 1.25); ctx.lineTo(hx + off * u * 0.4, hy - u * 0.75); ctx.closePath(); ctx.fill(); });
              ctx.fillStyle = '#ffe066';
              [-0.26, 0.26].forEach(off => { ctx.beginPath(); ctx.arc(hx + off * u, hy - u * 0.12, u * 0.12, 0, Math.PI * 2); ctx.fill(); });
              ctx.strokeStyle = '#ff8fb3'; ctx.lineWidth = u * 0.09;
              ctx.beginPath(); ctx.moveTo(hx, hy + u * 0.35); ctx.lineTo(hx, hy + u * 0.85); ctx.moveTo(hx, hy + u * 0.85); ctx.lineTo(hx - u * 0.2, hy + u * 1.1); ctx.moveTo(hx, hy + u * 0.85); ctx.lineTo(hx + u * 0.2, hy + u * 1.1); ctx.stroke();
              if (Math.sin(g.t * 7) > 0.86) { ctx.strokeStyle = '#e6dcff'; ctx.lineWidth = u * 0.12; ctx.beginPath(); ctx.moveTo(hx + u * 1.6, hy - u * 2); ctx.lineTo(hx + u * 1.1, hy - u * 0.6); ctx.lineTo(hx + u * 1.55, hy - u * 0.55); ctx.lineTo(hx + u * 1, hy + u * 0.7); ctx.stroke(); }
            }
          });
          label(add(gp, v(0, i === 1 ? 7.6 : 6.4, 0)), `${g.seals[i] ? '✦ ' : ''}${ISLANDS[i].guardian!.split(',')[0]}`, SEAL_COLORS[i]);
        });
      });

      /* challenge objects */
      APPLES.forEach((a, k) => { if (!g.apples[k]) push(a, () => billboard(add(a, v(0, Math.sin(g.t * 3 + k) * 0.22, 0)), (x, y, s) => {
        ctx.fillStyle = 'rgba(255,215,115,.45)'; ctx.beginPath(); ctx.arc(x, y, clamp(s * 0.85, 5, 44), 0, Math.PI * 2); ctx.fill();
        ctx.font = `${clamp(s * 1.25, 14, 58)}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('🍎', x, y);
      })); });
      RINGS.forEach((r, k) => { if (!g.rings[k]) push(r, () => billboard(r, (x, y, s) => {
        ctx.strokeStyle = '#2fc4b2'; ctx.lineWidth = clamp(s * 0.3, 3, 15);
        ctx.beginPath(); ctx.arc(x, y, clamp(s * 2.1, 12, 130), 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = clamp(s * 0.12, 1.5, 6);
        ctx.beginPath(); ctx.arc(x, y, clamp(s * 2.1, 12, 130), g.t * 2.4, g.t * 2.4 + 1.6); ctx.stroke();
      })); });
      CRYSTALS.forEach((c, k) => push(c, () => {
        const flash = g.crystalFlash[k];
        const isNext = !g.seals[2] && SEQ[g.seqStep] === k && g.checkpoint === 2;
        cone(c, 1.15, 3.6 + flash * 1.2, CRYSTAL_COLORS[k]);
        billboard(add(c, v(0, 4.6 + Math.sin(g.t * 2.6 + k) * 0.25, 0)), (x, y, s) => {
          ctx.fillStyle = CRYSTAL_COLORS[k];
          ctx.beginPath(); ctx.arc(x, y, clamp(s * (isNext ? 0.55 + Math.sin(g.t * 6) * 0.14 : 0.36), 4, 30), 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
        });
        label(add(c, v(0, 5.7, 0)), CRYSTAL_NAMES[k], CRYSTAL_COLORS[k]);
      }));
      PILLARS.forEach((p, k) => push(p, () => {
        box(p, 1.7, 3.4, 1.7, g.pillars[k] ? '#5a5a66' : '#6e3428');
        if (!g.pillars[k]) billboard(add(p, v(0, 4.4 + Math.sin(g.t * 9 + k * 2) * 0.3, 0)), (x, y, s) => {
          ctx.font = `${clamp(s * 2.1, 18, 92)}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('🔥', x, y);
        });
        else label(add(p, v(0, 4.3, 0)), '💧 doused', '#9fdcff');
      }));
      ORB_SPOTS.forEach((o, k) => { if (!g.orbTaken[k]) push(o, () => billboard(add(o, v(0, Math.sin(g.t * 3.4 + k * 2) * 0.25, 0)), (x, y, s) => {
        ctx.fillStyle = 'rgba(127,216,255,.4)'; ctx.beginPath(); ctx.arc(x, y, clamp(s * 1, 6, 52), 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#4db8ff'; ctx.beginPath(); ctx.arc(x, y, clamp(s * 0.58, 5, 32), 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#dff4ff'; ctx.beginPath(); ctx.arc(x - s * 0.18, y - s * 0.2, clamp(s * 0.18, 2, 10), 0, Math.PI * 2); ctx.fill();
      })); });
      RODS.forEach((r, k) => push(r, () => {
        box(r, 0.55, 4.6, 0.55, g.rods[k] ? '#8a76d9' : '#4a4a66');
        billboard(add(r, v(0, 5.2, 0)), (x, y, s) => {
          ctx.fillStyle = g.rods[k] ? '#e6dcff' : '#8a8ab0';
          ctx.beginPath(); ctx.arc(x, y, clamp(s * (g.rods[k] ? 0.62 + Math.sin(g.t * 8 + k) * 0.14 : 0.42), 4, 34), 0, Math.PI * 2); ctx.fill();
          if (g.rods[k]) { ctx.strokeStyle = '#c9a7ff'; ctx.lineWidth = clamp(s * 0.12, 1.5, 6); ctx.beginPath(); ctx.moveTo(x, y - s * 1.5); ctx.lineTo(x - s * 0.4, y - s * 0.4); ctx.lineTo(x + s * 0.15, y - s * 0.35); ctx.lineTo(x - s * 0.3, y + s * 0.6); ctx.stroke(); }
        });
        label(add(r, v(0, 6.4, 0)), g.rods[k] ? '⚡ awake' : 'storm rod', g.rods[k] ? '#e6dcff' : '#b9b9d9');
      }));
      COIN_POS.forEach((c, k) => { if (!g.coinTaken[k]) push(c, () => billboard(add(c, v(0, Math.sin(g.t * 3 + k) * 0.2, 0)), (x, y, s) => {
        const w = clamp(s * 0.62, 5, 34) * Math.abs(Math.cos(g.t * 3.4 + k)) + 2;
        ctx.fillStyle = '#ffd23c'; ctx.strokeStyle = '#b97e0a'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(x, y, w, clamp(s * 0.62, 5, 34), 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#b97e0a'; ctx.font = `900 ${clamp(s * 0.7, 7, 36)}px Nunito`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('★', x, y + 1);
      })); });
      HEART_POS.forEach((h, k) => { if (!g.heartTaken[k]) push(h, () => billboard(add(h, v(0, Math.sin(g.t * 3.2 + k) * 0.22, 0)), (x, y, s) => {
        ctx.font = `${clamp(s * 1.15, 13, 54)}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('❤️', x, y);
      })); });
      // objective beam
      const obj = objectiveOf(g);
      if (obj.target && modeRef.current !== 'start') {
        const tp = obj.target;
        push(tp, () => {
          const a = proj(v(tp.x, tp.y - 1, tp.z)), b = proj(v(tp.x, tp.y + 15, tp.z));
          if (a && b) {
            const lg = ctx.createLinearGradient(0, b.y, 0, a.y);
            lg.addColorStop(0, 'rgba(255,230,150,0)'); lg.addColorStop(1, 'rgba(255,215,115,.75)');
            ctx.strokeStyle = lg; ctx.lineWidth = clamp(a.s * 0.55, 4, 30); ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(a.x, a.y); ctx.stroke();
          }
          billboard(add(tp, v(0, 2.6 + Math.sin(g.t * 4) * 0.4, 0)), (x, y, s) => {
            ctx.fillStyle = '#ffd873'; ctx.strokeStyle = '#a96a0d'; ctx.lineWidth = 2;
            const w = clamp(s * 0.55, 7, 34);
            ctx.beginPath(); ctx.moveTo(x - w, y - w); ctx.lineTo(x + w, y - w); ctx.lineTo(x, y + w * 0.6); ctx.closePath(); ctx.fill(); ctx.stroke();
          });
        });
      }
      // fireballs & strikes
      g.fireballs.forEach(f => push(f.p, () => billboard(f.p, (x, y, s) => {
        ctx.fillStyle = 'rgba(255,120,40,.4)'; ctx.beginPath(); ctx.arc(x, y, clamp(s * 0.95, 6, 52), 0, Math.PI * 2); ctx.fill();
        ctx.font = `${clamp(s * 1.5, 15, 72)}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('🔥', x, y);
      })));
      g.strikes.forEach(s => push(s.p, () => {
        disc(s.p, 3.1, s.struck ? 'rgba(230,220,255,.75)' : `rgba(255,80,80,${0.25 + Math.sin(g.t * 16) * 0.18})`, 0.16);
        if (!s.struck) label(add(s.p, v(0, 2.2, 0)), '⚠', '#ffb3b3');
        else {
          const a = proj(add(s.p, v(0, 16, 0))), b = proj(s.p);
          if (a && b) {
            ctx.strokeStyle = '#f2ecff'; ctx.lineWidth = clamp(b.s * 0.3, 3, 16); ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(a.x, a.y);
            ctx.lineTo((a.x + b.x) / 2 + 14, (a.y + b.y) / 2); ctx.lineTo((a.x + b.x) / 2 - 8, (a.y + b.y) / 2 + 10); ctx.lineTo(b.x, b.y); ctx.stroke();
          }
        }
      }));
      // particles
      g.particles.forEach(pt => push(pt.p, () => billboard(pt.p, (x, y, s) => {
        ctx.globalAlpha = clamp(1 - pt.life / pt.max, 0, 1);
        ctx.fillStyle = pt.color;
        ctx.beginPath(); ctx.arc(x, y, clamp(s * pt.size, 1.5, 16), 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
      })));

      /* player */
      push(g.pos, () => {
        // shadow
        const ground = ISLANDS.find(isl => distXZ(g.pos, isl.c) < isl.r);
        if (ground && g.pos.y - ground.c.y < 18) disc(v(g.pos.x, ground.c.y, g.pos.z), clamp(0.85 - (g.pos.y - ground.c.y) * 0.03, 0.25, 0.85), 'rgba(20,26,54,.3)', 0.14);
        billboard(g.pos, (x, y, s) => {
          const u = clamp(s, 2, 90);
          const runBob = g.grounded && len(v(g.vel.x, 0, g.vel.z)) > 1 ? Math.abs(Math.sin(g.t * 11)) * u * 0.14 : 0;
          const by = y - runBob;
          const blink = g.invuln > 0 && Math.sin(g.t * 26) > 0;
          ctx.globalAlpha = blink ? 0.45 : 1;
          // cape
          const capeWave = Math.sin(g.t * 6) * u * 0.16;
          ctx.fillStyle = '#c94f7a';
          ctx.beginPath();
          ctx.moveTo(x - u * 0.42, by - u * 1.85);
          ctx.quadraticCurveTo(x - u * (g.gliding ? 1.7 : 0.95), by - u * (g.gliding ? 1.5 : 0.5) + capeWave, x - u * 0.3, by - u * 0.35);
          ctx.lineTo(x + u * 0.3, by - u * 0.35);
          ctx.quadraticCurveTo(x + u * (g.gliding ? 1.7 : 0.95), by - u * (g.gliding ? 1.5 : 0.5) - capeWave, x + u * 0.42, by - u * 1.85);
          ctx.closePath(); ctx.fill();
          if (g.gliding) { // wings
            ctx.fillStyle = 'rgba(255,255,255,.92)';
            [[-1], [1]].forEach(([dir]) => {
              ctx.beginPath(); ctx.moveTo(x + dir * u * 0.3, by - u * 1.8);
              ctx.quadraticCurveTo(x + dir * u * 1.9, by - u * 2.7 + Math.sin(g.t * 7) * u * 0.2, x + dir * u * 2.5, by - u * 1.7);
              ctx.quadraticCurveTo(x + dir * u * 1.4, by - u * 1.35, x + dir * u * 0.35, by - u * 1.25);
              ctx.closePath(); ctx.fill();
            });
          }
          // legs
          ctx.strokeStyle = '#3a4a7a'; ctx.lineWidth = u * 0.3; ctx.lineCap = 'round';
          const step = g.grounded ? Math.sin(g.t * 11) * u * 0.34 * clamp(len(v(g.vel.x, 0, g.vel.z)) / 9, 0, 1) : u * 0.22;
          ctx.beginPath(); ctx.moveTo(x - u * 0.2, by - u * 0.85); ctx.lineTo(x - u * 0.2 + step, by); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(x + u * 0.2, by - u * 0.85); ctx.lineTo(x + u * 0.2 - step, by); ctx.stroke();
          // body tunic
          ctx.fillStyle = '#3f7fd0';
          ctx.beginPath();
          ctx.moveTo(x - u * 0.48, by - u * 0.8); ctx.lineTo(x - u * 0.42, by - u * 1.95);
          ctx.lineTo(x + u * 0.42, by - u * 1.95); ctx.lineTo(x + u * 0.48, by - u * 0.8);
          ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#f5b93f'; ctx.fillRect(x - u * 0.46, by - u * 1.08, u * 0.92, u * 0.18);
          // arms + sword swing
          ctx.strokeStyle = '#f2c49b'; ctx.lineWidth = u * 0.26;
          ctx.beginPath(); ctx.moveTo(x - u * 0.45, by - u * 1.8); ctx.lineTo(x - u * 0.78, by - u * 1.15 + step * 0.5); ctx.stroke();
          const swingA = g.swing > 0 ? Math.sin((0.35 - g.swing) / 0.35 * Math.PI) : 0;
          const handX = x + u * (0.78 + swingA * 0.5), handY = by - u * (1.15 + swingA * 0.85);
          ctx.beginPath(); ctx.moveTo(x + u * 0.45, by - u * 1.8); ctx.lineTo(handX, handY); ctx.stroke();
          ctx.strokeStyle = '#e8f2ff'; ctx.lineWidth = u * 0.14;
          ctx.beginPath(); ctx.moveTo(handX, handY); ctx.lineTo(handX + u * (0.35 + swingA * 0.75), handY - u * (0.95 - swingA * 0.5)); ctx.stroke();
          ctx.strokeStyle = '#a96a0d'; ctx.lineWidth = u * 0.12;
          ctx.beginPath(); ctx.moveTo(handX - u * 0.16, handY + u * 0.1); ctx.lineTo(handX + u * 0.2, handY - u * 0.14); ctx.stroke();
          // head + hair + circlet
          ctx.fillStyle = '#f7d3ac'; ctx.beginPath(); ctx.arc(x, by - u * 2.35, u * 0.46, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#6e4423';
          ctx.beginPath(); ctx.arc(x, by - u * 2.48, u * 0.48, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
          ctx.fillRect(x - u * 0.48, by - u * 2.52, u * 0.2, u * 0.62);
          ctx.fillRect(x + u * 0.28, by - u * 2.52, u * 0.2, u * 0.62);
          ctx.strokeStyle = '#ffd23c'; ctx.lineWidth = u * 0.11;
          ctx.beginPath(); ctx.arc(x, by - u * 2.42, u * 0.47, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
          ctx.fillStyle = '#4da3ff'; ctx.beginPath(); ctx.arc(x, by - u * 2.86, u * 0.12, 0, Math.PI * 2); ctx.fill();
          // glow + carrying orb
          ctx.fillStyle = 'rgba(255,230,150,.28)'; ctx.beginPath(); ctx.arc(x, by - u * 1.5, u * 1.25, 0, Math.PI * 2); ctx.fill();
          if (g.carrying) {
            ctx.fillStyle = '#4db8ff'; ctx.beginPath(); ctx.arc(x, by - u * 3.35 + Math.sin(g.t * 4) * u * 0.1, u * 0.34, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#dff4ff'; ctx.beginPath(); ctx.arc(x - u * 0.11, by - u * 3.46, u * 0.11, 0, Math.PI * 2); ctx.fill();
          }
          ctx.globalAlpha = 1;
        });
      });

      items.sort((a, b) => b.d - a.d).forEach(it => it.fn());

      if (g.hurtFlash > 0) { ctx.fillStyle = `rgba(220,40,40,${g.hurtFlash * 0.4})`; ctx.fillRect(0, 0, W, H); }
      // vignette
      const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, H * 0.95);
      vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(16,20,48,.28)');
      ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    };

    const promptOf = (g: G): string => {
      if (g.transit) return '☁ Riding the wind…';
      const p = g.pos;
      if (g.checkpoint === 5 && dist(p, CROWN_POS) < 5) return 'F — Claim the Crown of Clouds 👑';
      if (g.checkpoint < 5 && distXZ(p, liftPos(g.checkpoint)) < 3.4) return g.seals[g.checkpoint] ? `F — Ride the wind lift to ${ISLANDS[g.checkpoint + 1].name} ⬆` : `🔒 Sealed lift — earn the ${SEAL_NAMES[g.checkpoint]} Seal`;
      if (g.checkpoint === 2 && !g.seals[2] && CRYSTALS.some(c => distXZ(p, c) < 3)) return 'F — Touch this crystal ♪';
      if (g.checkpoint === 3 && !g.seals[3] && PILLARS.some((pp, k) => !g.pillars[k] && distXZ(p, pp) < 4.2)) return g.carrying ? 'F — Douse the flame pillar 💧' : 'Bring a water orb here 💧';
      if (g.checkpoint === 4 && !g.seals[4] && RODS.some((r, k) => !g.rods[k] && distXZ(p, r) < 3.4)) return 'F — Wake the storm rod ⚡';
      if (g.checkpoint < 5 && distXZ(p, GUARDIAN_POS[g.checkpoint]) < 5) return `F — Talk to ${ISLANDS[g.checkpoint].guardian!.split(',')[0]}`;
      return '';
    };

    const frame = (now: number) => {
      const dt = clamp((now - last) / 1000, 0, 0.05); last = now;
      update(dt); draw();
      hudT += dt;
      if (hudT > 0.1) {
        hudT = 0;
        const g = gRef.current;
        const obj = objectiveOf(g);
        let arrow = 0;
        if (obj.target) {
          const toT = Math.atan2(obj.target.x - g.pos.x, obj.target.z - g.pos.z);
          arrow = toT - g.camYaw;
        }
        setHud({
          health: Math.max(0, Math.round(g.health)), stamina: Math.round(g.stamina), coins: g.coins,
          time: g.time, seals: [...g.seals], island: g.checkpoint, altitude: Math.max(0, Math.round(g.pos.y * 12)),
          objective: obj.text, progress: obj.progress, prompt: promptOf(g),
          msg: g.msgT > 0 ? g.msg : '', carrying: g.carrying, arrow,
          appleTimer: g.checkpoint === 0 && !g.seals[0] ? Math.ceil(g.appleTimer) : -1,
        });
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ---------- input ---------- */
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
      if (e.repeat) return;
      keysRef.current.add(k);
      if (k === 'f') interact();
      if (k === 'j') attack();
      if (k === 'p' || k === 'escape') {
        if (modeRef.current === 'playing') setMode('paused');
        else if (modeRef.current === 'paused') setMode('playing');
      }
      if ((k === 'enter' || k === ' ') && modeRef.current === 'dialogue') closeDialogue();
    };
    const up = (e: KeyboardEvent) => keysRef.current.delete(e.key.toLowerCase());
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [interact, attack]);

  const dragRef = useRef<{ id: number; x: number; y: number; moved: number } | null>(null);
  const onCanvasDown = (e: React.PointerEvent) => { dragRef.current = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0 }; };
  const onCanvasMove = (e: React.PointerEvent) => {
    const d = dragRef.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    d.moved += Math.abs(dx) + Math.abs(dy); d.x = e.clientX; d.y = e.clientY;
    const g = gRef.current;
    g.camYaw -= dx * 0.0055;
    g.camPitch = clamp(g.camPitch + dy * 0.004, -0.12, 1.05);
  };
  const onCanvasUp = (e: React.PointerEvent) => {
    const d = dragRef.current;
    if (d && d.id === e.pointerId && d.moved < 6 && modeRef.current === 'playing') attack();
    dragRef.current = null;
  };

  const joyBaseRef = useRef<HTMLDivElement>(null);
  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0 });
  const joyPointer = (e: React.PointerEvent, end = false) => {
    const base = joyBaseRef.current; if (!base) return;
    if (end) { joyRef.current = { x: 0, y: 0, active: false }; setJoyKnob({ x: 0, y: 0 }); return; }
    const r = base.getBoundingClientRect();
    let dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
    let dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
    const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; }
    joyRef.current = { x: dx, y: dy, active: true };
    setJoyKnob({ x: dx * 30, y: dy * 30 });
  };

  const startGame = () => {
    gRef.current = makeGame();
    const g = gRef.current;
    g.seenIntro[0] = true;
    setFinalStats(null);
    showDialogue(INTRO[0].title, INTRO[0].text);
    sfx('seal');
  };
  const closeDialogue = () => { setDialogue(null); if (modeRef.current === 'dialogue') setMode('playing'); };
  const retry = () => {
    const g = gRef.current;
    g.health = 100; g.stamina = 100; g.invuln = 1.5;
    g.pos = add(spawnPos(g.checkpoint), v(0, 0.2, 0)); g.vel = v(0, 0, 0);
    g.fireballs = []; g.strikes = [];
    setMode('playing');
  };
  const toggleMute = () => { const m = !muted; setMuted(m); mutedRef.current = m; };

  const sealCount = hud.seals.filter(Boolean).length;
  const isl = ISLANDS[hud.island];

  return (
    <div data-safe-area-inset-root className="relative h-[100dvh] w-full overflow-x-clip bg-[#79bdf0]" style={{ boxSizing: 'border-box', paddingTop: 'var(--safe-area-inset-top)' }}>
      <div className="relative h-full w-full">
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full cursor-grab active:cursor-grabbing"
          onPointerDown={onCanvasDown} onPointerMove={onCanvasMove} onPointerUp={onCanvasUp} onPointerCancel={() => { dragRef.current = null; }} />

        {/* ===== HUD ===== */}
        {mode !== 'start' && (
          <>
            <div className="pointer-events-none absolute left-2 top-2 sm:left-4 sm:top-4 flex flex-col gap-2 max-w-[46vw]">
              <div className="hud-panel px-3 py-2">
                <div className="flex items-center gap-1.5" aria-label={`Seals ${sealCount} of 5`}>
                  {SEAL_NAMES.map((n, i) => (
                    <span key={n} title={`${n} Seal`} className="grid h-7 w-7 sm:h-8 sm:w-8 place-items-center rounded-full border-2 text-sm"
                      style={{ borderColor: hud.seals[i] ? SEAL_COLORS[i] : 'rgba(255,255,255,.35)', background: hud.seals[i] ? SEAL_COLORS[i] : 'rgba(255,255,255,.12)', filter: hud.seals[i] ? 'none' : 'grayscale(1) opacity(.55)' }}>
                      {['🍎', '🌀', '💎', '🔥', '⚡'][i]}
                    </span>
                  ))}
                  <span className="ml-1 font-black text-sm sm:text-base">{sealCount}/5</span>
                </div>
                <div className="mt-1 font-display font-bold leading-tight text-[15px] sm:text-lg">{isl.name}</div>
                <div className="text-[11px] sm:text-xs opacity-85">{isl.sub} · ⛰ {hud.altitude} m</div>
                <div className="mt-1.5 h-1.5 w-full rounded-full bg-white/20 overflow-hidden">
                  <div className="h-full rounded-full bg-gradient-to-r from-sky-300 to-amber-300 transition-all" style={{ width: `${clamp((hud.altitude / (94 * 12)) * 100, 2, 100)}%` }} />
                </div>
              </div>
              <div className="hud-panel px-3 py-2 w-44 sm:w-52">
                <div className="flex items-center gap-1.5 text-xs font-black"><Heart size={14} className="text-rose-400" fill="currentColor" /> {hud.health}</div>
                <div className="mt-1 h-2.5 rounded-full bg-white/20 overflow-hidden"><div className="h-full bg-gradient-to-r from-rose-500 to-rose-300 transition-all" style={{ width: `${hud.health}%` }} /></div>
                <div className="mt-1.5 flex items-center gap-1.5 text-xs font-black"><Wind size={14} className="text-teal-300" /> Stamina</div>
                <div className="mt-1 h-2 rounded-full bg-white/20 overflow-hidden"><div className="h-full bg-gradient-to-r from-teal-400 to-emerald-300 transition-all" style={{ width: `${hud.stamina}%` }} /></div>
              </div>
            </div>

            <div className="pointer-events-none absolute left-1/2 top-2 sm:top-4 -translate-x-1/2 w-[min(92vw,560px)] px-1">
              <div className="hud-panel px-3 py-2 text-center mx-auto w-fit max-w-full">
                <div className="flex items-center justify-center gap-2">
                  <span className="inline-block text-amber-300 text-lg leading-none transition-transform" style={{ transform: `rotate(${hud.arrow}rad)` }}>➤</span>
                  <span className="font-extrabold text-[13px] sm:text-[15px] leading-snug [overflow-wrap:anywhere]">{hud.objective}</span>
                </div>
                <div className="text-xs font-bold text-amber-200">
                  {hud.progress}{hud.appleTimer >= 0 ? ` · 🔔 ${fmtTime(hud.appleTimer)}` : ''}{hud.carrying ? ' · 💧 carrying orb' : ''}
                </div>
              </div>
              {hud.msg && <div key={hud.msg} className="toastin absolute left-1/2 top-full mt-2 -translate-x-1/2 whitespace-nowrap max-w-[92vw] overflow-hidden text-ellipsis rounded-full bg-[rgba(255,248,231,.95)] px-4 py-1.5 text-[13px] sm:text-sm font-black text-[#4a2c00] shadow-lg">{hud.msg}</div>}
            </div>

            <div className="absolute right-2 top-2 sm:right-4 sm:top-4 flex flex-col items-end gap-2">
              <div className="flex gap-2">
                <div className="hud-panel px-3 py-2 font-black text-sm flex items-center gap-2">
                  <span className="flex items-center gap-1"><Coins size={16} className="text-amber-300" /> {hud.coins}/20</span>
                  <span className="opacity-80">⏱ {fmtTime(hud.time)}</span>
                </div>
                <button aria-label={muted ? 'Unmute' : 'Mute'} onClick={toggleMute} className="hud-panel grid h-10 w-10 place-items-center hover:scale-105 transition">{muted ? <VolumeX size={18} /> : <Volume2 size={18} />}</button>
                <button aria-label="Pause" onClick={() => mode === 'playing' && setMode('paused')} className="hud-panel grid h-10 w-10 place-items-center hover:scale-105 transition"><Pause size={18} /></button>
              </div>
            </div>

            {hud.prompt && mode === 'playing' && (
              <div className="pointer-events-none absolute bottom-36 sm:bottom-24 left-1/2 -translate-x-1/2 whitespace-nowrap max-w-[94vw] overflow-hidden text-ellipsis rounded-full bg-[rgba(20,26,54,.85)] border border-amber-200/60 px-4 py-2 text-sm font-black text-amber-100 shadow-xl">{hud.prompt}</div>
            )}

            {/* mobile controls */}
            <div className="absolute bottom-4 left-4 sm:bottom-6 sm:left-6">
              <div ref={joyBaseRef} className="touch-btn relative h-28 w-28 rounded-full border-2 border-white/50 bg-[rgba(20,26,54,.35)] backdrop-blur-sm"
                onPointerDown={e => { (e.target as HTMLElement).setPointerCapture(e.pointerId); joyPointer(e); }}
                onPointerMove={e => { if (joyRef.current.active) joyPointer(e); }}
                onPointerUp={e => joyPointer(e, true)} onPointerCancel={e => joyPointer(e, true)}>
                <div className="absolute left-1/2 top-1/2 h-12 w-12 rounded-full bg-white/85 shadow-lg grid place-items-center text-lg" style={{ transform: `translate(calc(-50% + ${joyKnob.x}px), calc(-50% + ${joyKnob.y}px))` }}>🕹️</div>
              </div>
            </div>
            <div className="absolute bottom-4 right-3 sm:bottom-6 sm:right-6 flex items-end gap-2">
              <button aria-label="Sprint" className="touch-btn hud-panel flex h-14 w-14 flex-col items-center justify-center rounded-full text-[10px] font-black"
                onPointerDown={() => { touchRef.current.sprint = true; }} onPointerUp={() => { touchRef.current.sprint = false; }} onPointerLeave={() => { touchRef.current.sprint = false; }}>
                <Wind size={20} />SPRINT
              </button>
              <button aria-label="Interact" className="touch-btn flex h-14 w-14 flex-col items-center justify-center rounded-full bg-teal-400/90 border-2 border-white/70 text-white text-[10px] font-black shadow-lg"
                onPointerDown={e => { e.preventDefault(); interact(); }}>
                <Hand size={20} />USE
              </button>
              <button aria-label="Attack" className="touch-btn flex h-14 w-14 flex-col items-center justify-center rounded-full bg-rose-500/90 border-2 border-white/70 text-white text-[10px] font-black shadow-lg"
                onPointerDown={e => { e.preventDefault(); attack(); }}>
                <Swords size={20} />ATK
              </button>
              <button aria-label="Jump and glide" className="touch-btn btn-gold flex h-[72px] w-[72px] flex-col items-center justify-center rounded-full text-[11px] font-black"
                onPointerDown={e => { e.preventDefault(); touchRef.current.jump = true; }}
                onPointerUp={() => { touchRef.current.jump = false; }} onPointerLeave={() => { touchRef.current.jump = false; }} onPointerCancel={() => { touchRef.current.jump = false; }}>
                <ArrowUp size={24} />JUMP
              </button>
            </div>
          </>
        )}

        {/* ===== START ===== */}
        {mode === 'start' && (
          <div className="absolute inset-0 overflow-y-auto">
            <div className="min-h-full flex items-center justify-center p-3 py-6">
              <div className="popin w-[min(94vw,640px)] rounded-3xl border-2 border-amber-200/80 bg-[rgba(20,26,54,.78)] backdrop-blur-md text-white shadow-2xl px-5 py-6 sm:px-8 text-center">
                <div className="floaty text-5xl sm:text-6xl" aria-hidden>👑</div>
                <p className="mt-1 text-[11px] font-black tracking-[0.3em] text-amber-200">RISE2KING</p>
                <h1 className="font-display text-[clamp(26px,6vw,44px)] font-extrabold leading-tight text-amber-100">Kingdom Above<br />the Clouds</h1>
                <p className="mx-auto mt-3 max-w-md text-sm sm:text-[15px] leading-relaxed text-sky-100">
                  Five floating kingdoms, five great guardians, five Sky Seals. Climb the chain of islands,
                  pass each guardian's challenge, open the golden gate of the Sky Castle — and claim the Crown of Clouds.
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-1.5 text-xs font-black">
                  {['🍎 Meadow', '🌀 Wind', '💎 Crystal', '🔥 Fire', '⚡ Storm', '👑 Castle'].map(s => (
                    <span key={s} className="rounded-full bg-white/12 border border-white/25 px-2.5 py-1">{s}</span>
                  ))}
                </div>
                <button onClick={startGame} className="btn-gold mt-5 inline-flex items-center gap-2 rounded-full px-8 py-3.5 text-lg font-black">
                  <Play size={22} fill="currentColor" /> Begin the Climb
                </button>
                <div className="mx-auto mt-5 grid max-w-lg grid-cols-2 gap-x-4 gap-y-1.5 text-left text-[12.5px] sm:text-[13px] text-sky-100/95">
                  <span>🕹️ <b>WASD / Arrows</b> — move</span><span>🖱️ <b>Drag</b> — camera</span>
                  <span>🪽 <b>Space</b> — jump, hold to glide</span><span>💨 <b>Shift / E</b> — sprint</span>
                  <span>✋ <b>F</b> — talk / use / lift</span><span>⚔️ <b>Click / J</b> — attack</span>
                  <span>📱 Touch joystick + buttons</span><span>⏸️ <b>P</b> — pause</span>
                </div>
                {records.length > 0 && (
                  <div className="mx-auto mt-5 max-w-md rounded-2xl bg-white/10 border border-amber-200/40 px-4 py-3">
                    <div className="font-display font-bold text-amber-200 text-sm">🏆 Hall of Cloud Kings</div>
                    {records.map((r, i) => (
                      <div key={i} className="mt-1 flex justify-between gap-2 text-[13px] font-bold">
                        <span className="truncate">{i + 1}. {r.rank}</span><span>⏱ {fmtTime(r.time)} · ⭐ {r.coins}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ===== DIALOGUE ===== */}
        {mode === 'dialogue' && dialogue && (
          <div className="absolute inset-x-0 bottom-0 flex justify-center p-3 pb-5 sm:pb-8 pointer-events-none">
            <div className="popin pointer-events-auto w-[min(94vw,620px)] rounded-3xl border-2 border-amber-200 bg-[rgba(255,248,231,.97)] shadow-2xl px-5 py-4 sm:px-7 sm:py-5">
              {dialogue.seal !== undefined && (
                <div className="mb-2 flex items-center gap-2">
                  <span className="grid h-11 w-11 place-items-center rounded-full text-xl shadow" style={{ background: SEAL_COLORS[dialogue.seal] }}>{['🍎', '🌀', '💎', '🔥', '⚡'][dialogue.seal]}</span>
                  <span className="font-display text-lg font-extrabold text-[#8a5a00]">{SEAL_NAMES[dialogue.seal]} Seal earned! ({sealCount}/5)</span>
                  <Sparkles className="text-amber-500" size={20} />
                </div>
              )}
              <div className="font-display text-base sm:text-lg font-bold text-[#5a3a7a]">{dialogue.title}</div>
              <p className="mt-1 text-[15px] sm:text-base leading-relaxed text-[#33304d]">{dialogue.text}</p>
              <button onClick={closeDialogue} className="btn-gold mt-3 inline-flex items-center gap-1 rounded-full px-6 py-2.5 font-black">
                Continue <ChevronRight size={18} />
              </button>
            </div>
          </div>
        )}

        {/* ===== PAUSE ===== */}
        {mode === 'paused' && (
          <div className="absolute inset-0 grid place-items-center bg-[rgba(14,18,42,.55)] p-3">
            <div className="popin w-[min(92vw,400px)] rounded-3xl border-2 border-amber-200/70 bg-[rgba(20,26,54,.92)] text-white px-6 py-6 text-center shadow-2xl">
              <h2 className="font-display text-3xl font-extrabold text-amber-100">Paused</h2>
              <p className="mt-2 text-sm text-sky-100">{isl.name} · {sealCount}/5 seals · ⏱ {fmtTime(hud.time)} · ⭐ {hud.coins}/20</p>
              <p className="mt-3 text-[13px] leading-relaxed text-sky-100/85">WASD move · drag camera · Space jump / hold glide<br />Shift sprint · F talk & use · Click/J attack</p>
              <button onClick={() => setMode('playing')} className="btn-gold mt-5 flex w-full items-center justify-center gap-2 rounded-full px-6 py-3 font-black"><Play size={19} fill="currentColor" /> Keep Climbing</button>
              <button onClick={startGame} className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-full border-2 border-white/40 px-6 py-2.5 font-black hover:bg-white/10"><RotateCcw size={17} /> Restart Adventure</button>
              <button onClick={toggleMute} className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-full border-2 border-white/40 px-6 py-2.5 font-black hover:bg-white/10">{muted ? <VolumeX size={17} /> : <Volume2 size={17} />} {muted ? 'Unmute' : 'Mute'} Sound</button>
            </div>
          </div>
        )}

        {/* ===== GAME OVER ===== */}
        {mode === 'gameover' && (
          <div className="absolute inset-0 grid place-items-center bg-[rgba(42,14,24,.55)] p-3">
            <div className="popin w-[min(92vw,420px)] rounded-3xl border-2 border-rose-200/70 bg-[rgba(38,20,44,.94)] text-white px-6 py-7 text-center shadow-2xl">
              <div className="text-5xl" aria-hidden>☁️💫</div>
              <h2 className="font-display mt-2 text-3xl font-extrabold text-rose-100">The Clouds Catch You</h2>
              <p className="mt-2 text-sm leading-relaxed text-rose-100/90">Your wings are tired, little guardian — but your {sealCount} seal{sealCount === 1 ? '' : 's'} still shine. Rest on {isl.name} and climb again.</p>
              <button onClick={retry} className="btn-gold mt-5 flex w-full items-center justify-center gap-2 rounded-full px-6 py-3 font-black"><RotateCcw size={19} /> Retry from {isl.name}</button>
              <button onClick={startGame} className="mt-2.5 w-full rounded-full border-2 border-white/40 px-6 py-2.5 font-black hover:bg-white/10">Restart Adventure</button>
            </div>
          </div>
        )}

        {/* ===== WIN ===== */}
        {mode === 'win' && finalStats && (
          <div className="absolute inset-0 overflow-y-auto bg-[rgba(30,24,8,.35)]">
            <div className="min-h-full flex items-center justify-center p-3 py-6">
              <div className="popin w-[min(94vw,520px)] rounded-3xl border-2 border-amber-300 bg-[rgba(255,248,231,.97)] px-6 py-7 text-center shadow-2xl">
                <div className="floaty text-6xl" aria-hidden>👑</div>
                <h2 className="font-display mt-1 text-[clamp(24px,6vw,36px)] font-extrabold leading-tight text-[#8a5a00]">The Crown of Clouds<br />is Yours!</h2>
                <p className="mt-2 flex items-center justify-center gap-1.5 font-black text-[#5a3a7a]"><Crown size={18} className="text-amber-500" /> {finalStats.rank}</p>
                <div className="mx-auto mt-4 grid max-w-sm grid-cols-3 gap-2 text-center">
                  <div className="rounded-2xl bg-amber-100 px-2 py-3"><div className="text-xl font-black">⏱ {fmtTime(finalStats.time)}</div><div className="text-[11px] font-bold text-[#8a6a2f]">CLIMB TIME</div></div>
                  <div className="rounded-2xl bg-amber-100 px-2 py-3"><div className="text-xl font-black">⭐ {finalStats.coins}/20</div><div className="text-[11px] font-bold text-[#8a6a2f]">SKY COINS</div></div>
                  <div className="rounded-2xl bg-amber-100 px-2 py-3"><div className="text-xl font-black">✦ 5/5</div><div className="text-[11px] font-bold text-[#8a6a2f]">SKY SEALS</div></div>
                </div>
                <p className="mt-3 text-sm text-[#55506e]">From the green meadow to the thunder throne, every guardian bows as the bells of the Sky Castle ring.</p>
                {records.length > 0 && (
                  <div className="mx-auto mt-4 max-w-sm rounded-2xl bg-white/70 border border-amber-300 px-4 py-3 text-left">
                    <div className="font-display font-bold text-[#8a5a00] text-sm text-center">🏆 Hall of Cloud Kings</div>
                    {records.map((r, i) => (
                      <div key={i} className="mt-1 flex justify-between gap-2 text-[13px] font-bold text-[#4a4468]">
                        <span className="truncate">{i + 1}. {r.rank}</span><span>⏱ {fmtTime(r.time)} · ⭐ {r.coins}</span>
                      </div>
                    ))}
                  </div>
                )}
                <button onClick={startGame} className="btn-gold mt-5 inline-flex items-center gap-2 rounded-full px-8 py-3.5 text-lg font-black"><RotateCcw size={20} /> Play Again</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
