import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Play, Pause, Volume2, VolumeX, BookOpen, Coins, Heart, Timer, Navigation,
  X, RotateCcw, Shovel, Hand, ArrowUp, Trophy, Skull, Wind, Crown, Sun,
  Sparkles, MapPin, Home, FastForward,
} from 'lucide-react';

/* ============================== types & data ============================== */
type Scene = 'surface' | 'eye' | 'snake' | 'throne';
type Screen = 'start' | 'playing' | 'paused' | 'win' | 'gameover';
type PuzzleKind = 'order' | 'rings' | 'door' | null;

interface DigSpot { id: string; x: number; y: number; kind: string; need: number; prog: number; dug: boolean }
interface Mob { x: number; y: number; hx: number; hy: number; scene: Scene; kind: 'scorpion' | 'snake'; phase: number; dir: number }
interface Particle { x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number; max: number; color: string; size: number; scene: Scene }
interface Floater { x: number; y: number; z: number; text: string; color: string; life: number; scene: Scene }
interface Rock { x: number; y: number; t: number; scene: Scene; landed: boolean }
interface Clue { title: string; body: string; symbols: string }

interface Game {
  scene: Scene; px: number; py: number; face: number; walk: number; moving: boolean;
  z: number; vz: number; kx: number; ky: number;
  hp: number; coins: number; relics: number; timer: number; elapsed: number;
  digs: DigSpot[]; mobs: Mob[]; particles: Particle[]; floaters: Floater[]; rocks: Rock[];
  flags: Record<string, boolean>; clues: Clue[];
  checkpoint: { scene: Scene; x: number; y: number };
  hurtCd: number; digAnim: number; digSoundT: number; rockT: number; shake: number;
  location: string; warned: Record<string, boolean>; digTarget: string | null;
}

const SYMS = [
  { id: 'Sun', glyph: '☀' }, { id: 'Eye', glyph: '◉' }, { id: 'Snake', glyph: '∿' },
  { id: 'Crown', glyph: '♛' }, { id: 'Scarab', glyph: '✺' },
];
const ORDER_SEQ = ['Sun', 'Eye', 'Snake', 'Crown'];
const RING_TARGET = [1, 4, 0]; // Eye, Scarab, Sun
const DOOR_SEQ = ['Eye', 'Crown', 'Sun', 'Snake'];

const PILLARS: [number, number, number][] = [
  [1040, 620, 120], [1360, 620, 86], [1040, 820, 64], [1360, 820, 128], [1040, 1030, 110], [1360, 1030, 58],
  [1040, 1220, 78], [1360, 1220, 118], [430, 620, 96], [660, 560, 52], [1740, 560, 104], [1980, 640, 66],
  [700, 1120, 88], [1720, 1120, 60], [880, 900, 46], [1540, 920, 92],
];
const STATUES: [number, number][] = [[920, 510], [1480, 510], [600, 1020], [1820, 1020]];
const PALMS: [number, number][] = [[250, 1020], [500, 1010], [230, 1230], [540, 1240], [360, 950]];
const SPIKES: { x: number; y: number; r: number; scene: Scene }[] = [
  { x: 900, y: 960, r: 56, scene: 'surface' }, { x: 1560, y: 1060, r: 56, scene: 'surface' },
  { x: 650, y: 390, r: 58, scene: 'eye' }, { x: 450, y: 370, r: 62, scene: 'snake' },
];

function seeded(n: number) { let s = 1234567; const out: number[] = []; for (let i = 0; i < n; i++) { s = (s * 1103515245 + 12345) % 2147483648; out.push(s / 2147483648); } return out; }
const RND = seeded(900);
const DUNES = Array.from({ length: 46 }, (_, i) => ({ x: RND[i * 3] * 2400, y: 200 + RND[i * 3 + 1] * 1600, rx: 140 + RND[i * 3 + 2] * 260, ry: 34 + RND[i * 3 + 2] * 60 }));
const SPECKS = Array.from({ length: 420 }, (_, i) => ({ x: RND[(i * 2) % 900] * 2400, y: 220 + RND[(i * 2 + 1) % 900] * 1550, r: 1 + RND[(i * 7) % 900] * 2.6 }));
const GLYPHS = '☀ ◉ ∿ ♛ ✺ ☥ ✦ ☀ ◉ ∿ ♛ ✺ ☥ ✦ ☀ ◉ ∿ ♛ ✺ ☥';

function freshGame(): Game {
  return {
    scene: 'surface', px: 1200, py: 1460, face: -Math.PI / 2, walk: 0, moving: false,
    z: 0, vz: 0, kx: 0, ky: 0, hp: 100, coins: 0, relics: 0, timer: 300, elapsed: 0,
    digs: [
      { id: 'tablet', x: 1005, y: 1295, kind: 'tablet', need: 2.6, prog: 0, dug: false },
      { id: 'ch1', x: 540, y: 800, kind: 'ch1', need: 3.6, prog: 0, dug: false },
      { id: 'ch2', x: 1880, y: 820, kind: 'ch2', need: 3.6, prog: 0, dug: false },
      { id: 'relic', x: 1680, y: 1370, kind: 'relic', need: 4.4, prog: 0, dug: false },
      { id: 'coins', x: 760, y: 430, kind: 'coins', need: 2.4, prog: 0, dug: false },
      { id: 'dates', x: 2060, y: 1290, kind: 'dates', need: 2.4, prog: 0, dug: false },
      { id: 'trap', x: 1510, y: 650, kind: 'trap', need: 2.6, prog: 0, dug: false },
      { id: 'gem', x: 440, y: 1450, kind: 'gem', need: 3.0, prog: 0, dug: false },
    ],
    mobs: [
      { x: 640, y: 720, hx: 640, hy: 720, scene: 'surface', kind: 'scorpion', phase: 0, dir: 0 },
      { x: 1780, y: 900, hx: 1780, hy: 900, scene: 'surface', kind: 'scorpion', phase: 2, dir: 0 },
      { x: 1200, y: 700, hx: 1200, hy: 700, scene: 'surface', kind: 'scorpion', phase: 4, dir: 0 },
      { x: 1620, y: 1280, hx: 1620, hy: 1280, scene: 'surface', kind: 'scorpion', phase: 1, dir: 0 },
      { x: 820, y: 470, hx: 820, hy: 470, scene: 'surface', kind: 'scorpion', phase: 3, dir: 0 },
      { x: 300, y: 380, hx: 300, hy: 380, scene: 'eye', kind: 'snake', phase: 0, dir: 0 },
      { x: 620, y: 300, hx: 620, hy: 300, scene: 'eye', kind: 'snake', phase: 2.5, dir: 0 },
      { x: 260, y: 320, hx: 260, hy: 320, scene: 'snake', kind: 'snake', phase: 1, dir: 0 },
      { x: 640, y: 420, hx: 640, hy: 420, scene: 'snake', kind: 'snake', phase: 4, dir: 0 },
      { x: 300, y: 300, hx: 300, hy: 300, scene: 'throne', kind: 'snake', phase: 0.5, dir: 0 },
      { x: 600, y: 300, hx: 600, hy: 300, scene: 'throne', kind: 'snake', phase: 3.5, dir: 0 },
    ],
    particles: [], floaters: [], rocks: [], flags: {}, clues: [],
    checkpoint: { scene: 'surface', x: 1200, y: 1460 },
    hurtCd: 0, digAnim: 0, digSoundT: 0, rockT: 2.2, shake: 0, location: 'Excavation Camp', warned: {}, digTarget: null,
  };
}

const SCENE_NAME: Record<Scene, string> = { surface: 'Surface Ruins', eye: 'Chamber of the Eye', snake: 'Chamber of the Snake', throne: 'Buried Throne Chamber' };

function objective(g: Game): { text: string; x: number; y: number; scene: Scene; sx: number; sy: number } {
  const dig = (id: string) => g.digs.find(d => d.id === id)!;
  let o: { text: string; x: number; y: number; scene: Scene; sx: number; sy: number };
  if (!g.flags.tablet) { const d = dig('tablet'); o = { text: 'Dig the glowing mound by the camp — find the symbol tablet', x: d.x, y: d.y, scene: 'surface', sx: d.x, sy: d.y }; }
  else if (!dig('ch1').dug) { const d = dig('ch1'); o = { text: 'Dig in the west ruins to uncover a hidden chamber', x: d.x, y: d.y, scene: 'surface', sx: d.x, sy: d.y }; }
  else if (!g.flags.p1) { const d = dig('ch1'); o = { text: 'Enter the Chamber of the Eye and wake the symbol stones', x: 450, y: 205, scene: 'eye', sx: d.x, sy: d.y }; }
  else if (!dig('ch2').dug) { const d = dig('ch2'); o = { text: 'Dig in the east ruins — a second chamber sleeps below', x: d.x, y: d.y, scene: 'surface', sx: d.x, sy: d.y }; }
  else if (!g.flags.p2) { const d = dig('ch2'); o = { text: 'Enter the Chamber of the Snake and turn the rings', x: 450, y: 205, scene: 'snake', sx: d.x, sy: d.y }; }
  else if (!g.flags.relic3) { const d = dig('relic'); o = { text: 'Dig deep south-east — the third Sun Relic is buried there', x: d.x, y: d.y, scene: 'surface', sx: d.x, sy: d.y }; }
  else if (!g.flags.door) o = { text: 'Carry the 3 Sun Relics to the Buried Temple door', x: 1200, y: 470, scene: 'surface', sx: 1200, sy: 470 };
  else if (!g.flags.crown) o = { text: 'Enter the Throne Chamber and claim the Crown of Sand', x: 450, y: 205, scene: 'throne', sx: 1200, sy: 470 };
  else o = { text: 'The Crown of Sand is yours', x: g.px, y: g.py, scene: g.scene, sx: g.px, sy: g.py };
  if (g.scene !== o.scene) {
    if (g.scene !== 'surface') return { text: 'Return to the surface — ' + o.text.charAt(0).toLowerCase() + o.text.slice(1), x: 450, y: 535, scene: g.scene, sx: o.sx, sy: o.sy };
    return { ...o, x: o.sx, y: o.sy, scene: 'surface' };
  }
  return o;
}

interface Interact { id: string; x: number; y: number; label: string }
function interactables(g: Game): Interact[] {
  const list: Interact[] = [];
  if (g.scene === 'surface') {
    const b = g.digs.find(d => d.id === 'ch1')!, c = g.digs.find(d => d.id === 'ch2')!;
    if (b.dug) list.push({ id: 'enter-eye', x: b.x, y: b.y, label: 'Descend into the Chamber of the Eye' });
    if (c.dug) list.push({ id: 'enter-snake', x: c.x, y: c.y, label: 'Descend into the Chamber of the Snake' });
    list.push({ id: 'temple', x: 1200, y: 470, label: g.flags.door ? 'Enter the Buried Throne Chamber' : 'Read the sealed temple door' });
    if (!g.flags.oasis) list.push({ id: 'oasis', x: 515, y: 1120, label: 'Rest at the oasis (+health)' });
  } else {
    list.push({ id: 'exit', x: 450, y: 535, label: 'Climb back to the surface' });
    if (g.scene === 'eye') {
      if (!g.flags.p1) list.push({ id: 'puzzle-order', x: 450, y: 215, label: 'Touch the four symbol stones' });
      if (!g.flags.lootEye) list.push({ id: 'loot-eye', x: 175, y: 225, label: 'Open the gilded sarcophagus' });
    }
    if (g.scene === 'snake') {
      if (!g.flags.p2) list.push({ id: 'puzzle-rings', x: 450, y: 215, label: 'Turn the ring altar' });
      if (!g.flags.lootSnake) list.push({ id: 'loot-snake', x: 725, y: 225, label: 'Open the gilded sarcophagus' });
    }
    if (g.scene === 'throne') {
      list.push({ id: 'crown', x: 450, y: 215, label: 'Claim the Crown of Sand' });
      if (!g.flags.treasure1) list.push({ id: 'treasure1', x: 205, y: 340, label: 'Gather the treasure pile' });
      if (!g.flags.treasure2) list.push({ id: 'treasure2', x: 695, y: 340, label: 'Gather the treasure pile' });
    }
  }
  return list;
}

function colliders(scene: Scene): { x: number; y: number; r: number }[] {
  if (scene === 'surface') {
    const c = PILLARS.map(([x, y]) => ({ x, y, r: 30 }));
    STATUES.forEach(([x, y]) => c.push({ x, y, r: 44 }));
    PALMS.forEach(([x, y]) => c.push({ x, y, r: 16 }));
    c.push({ x: 1045, y: 1540, r: 58 }, { x: 1365, y: 1540, r: 58 });
    for (let x = 980; x <= 1420; x += 55) c.push({ x, y: 400, r: 40 });
    return c;
  }
  const c = [{ x: 150, y: 170, r: 34 }, { x: 750, y: 170, r: 34 }, { x: 150, y: 470, r: 34 }, { x: 750, y: 470, r: 34 }, { x: 450, y: 185, r: 52 }];
  if (scene === 'eye') c.push({ x: 175, y: 215, r: 46 });
  if (scene === 'snake') c.push({ x: 725, y: 215, r: 46 });
  return c;
}

const fmt = (s: number) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`;
const dist = (ax: number, ay: number, bx: number, by: number) => Math.hypot(ax - bx, ay - by);

/* ============================== records ============================== */
interface RunRecord { id: string; value: { result?: string; coins?: number; relics?: number; timeLeft?: number; rank?: string } }
async function api(action: string, args: Record<string, unknown>) {
  const res = await fetch("actions", { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action, args }) });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.error) throw new Error(json.error || 'records unavailable');
  return json.data;
}

/* ============================== app ============================== */
interface Hud { hp: number; coins: number; relics: number; timer: number; objective: string; compass: number; distM: number; location: string; prompt: string; digPct: number; nearDig: boolean }
interface FinalStats { coins: number; relics: number; timeLeft: number; elapsed: number; rank: string }

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gRef = useRef<Game>(freshGame());
  const camRef = useRef(0);
  const keysRef = useRef<Set<string>>(new Set());
  const joyRef = useRef({ x: 0, y: 0 });
  const digBtnRef = useRef(false);
  const savedRef = useRef(false);
  const toastTimer = useRef<number>(0);

  const [screen, setScreen] = useState<Screen>('start');
  const [puzzle, setPuzzle] = useState<PuzzleKind>(null);
  const [clue, setClue] = useState<Clue | null>(null);
  const [journal, setJournal] = useState(false);
  const [muted, setMuted] = useState(false);
  const [toast, setToast] = useState('');
  const [hud, setHud] = useState<Hud>({ hp: 100, coins: 0, relics: 0, timer: 300, objective: '', compass: 0, distM: 0, location: 'Excavation Camp', prompt: '', digPct: -1, nearDig: false });
  const [finalStats, setFinalStats] = useState<FinalStats | null>(null);
  const [scores, setScores] = useState<RunRecord[]>([]);
  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0 });

  const screenRef = useRef(screen); screenRef.current = screen;
  const puzzleRef = useRef(puzzle); puzzleRef.current = puzzle;
  const clueRef = useRef(clue); clueRef.current = clue;
  const journalRef = useRef(journal); journalRef.current = journal;
  const mutedRef = useRef(muted); mutedRef.current = muted;

  /* ---------- audio (all generated) ---------- */
  const audioRef = useRef<{ ctx: AudioContext; master: GainNode; wind: GainNode } | null>(null);
  const ensureAudio = useCallback(() => {
    if (audioRef.current) { audioRef.current.ctx.resume().catch(() => {}); return; }
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AC();
      const master = ctx.createGain(); master.gain.value = mutedRef.current ? 0 : 0.9; master.connect(ctx.destination);
      const len = ctx.sampleRate * 2; const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0); let last = 0;
      for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; data[i] = last * 3.2; }
      const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      const filt = ctx.createBiquadFilter(); filt.type = 'bandpass'; filt.frequency.value = 480; filt.Q.value = 0.6;
      const wind = ctx.createGain(); wind.gain.value = 0.05;
      src.connect(filt); filt.connect(wind); wind.connect(master); src.start();
      audioRef.current = { ctx, master, wind };
    } catch { /* audio unavailable */ }
  }, []);
  const tone = useCallback((freq: number, dur: number, type: OscillatorType, vol: number, slide = 0, delay = 0) => {
    const a = audioRef.current; if (!a) return;
    const t = a.ctx.currentTime + delay;
    const o = a.ctx.createOscillator(); const gn = a.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    gn.gain.setValueAtTime(vol, t); gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(gn); gn.connect(a.master); o.start(t); o.stop(t + dur + 0.05);
  }, []);
  const sfx = useCallback((name: string) => {
    if (name === 'dig') { tone(90 + Math.random() * 40, 0.16, 'triangle', 0.22, -50); }
    else if (name === 'chime') { [659, 880, 1175, 1568].forEach((f, i) => tone(f, 0.5, 'sine', 0.16, 0, i * 0.11)); }
    else if (name === 'coin') { tone(1245, 0.12, 'square', 0.06); tone(1865, 0.2, 'square', 0.05, 0, 0.07); }
    else if (name === 'door') { tone(58, 1.4, 'sawtooth', 0.2, 26); tone(43, 1.4, 'triangle', 0.26, 14); }
    else if (name === 'hurt') { tone(220, 0.22, 'sawtooth', 0.14, -130); }
    else if (name === 'wrong') { tone(160, 0.35, 'square', 0.1, -60); tone(120, 0.4, 'square', 0.09, -40, 0.12); }
    else if (name === 'jump') { tone(300, 0.18, 'sine', 0.08, 240); }
    else if (name === 'win') { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.7, 'triangle', 0.18, 0, i * 0.16)); }
    else if (name === 'stone') { tone(140, 0.2, 'triangle', 0.2, -60); }
  }, [tone]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(''), 3400);
  }, []);

  const loadScores = useCallback(async () => {
    try {
      const data = await api("records.list", { collection: 'beneath_sand_runs', limit: 30 });
      const recs: RunRecord[] = data?.records ?? [];
      recs.sort((a, b) => ((b.value.relics ?? 0) - (a.value.relics ?? 0)) || ((b.value.coins ?? 0) - (a.value.coins ?? 0)));
      setScores(recs);
    } catch { setScores([]); }
  }, []);
  useEffect(() => { loadScores(); }, [loadScores]);

  const saveRun = useCallback(async (result: string, stats: FinalStats) => {
    if (savedRef.current) return; savedRef.current = true;
    try {
      await api("records.create", { collection: 'beneath_sand_runs', value: { result, coins: stats.coins, relics: stats.relics, timeLeft: Math.round(stats.timeLeft), rank: stats.rank, at: new Date().toISOString() } });
      loadScores();
    } catch { /* preview without backend */ }
  }, [loadScores]);

  /* ---------- helpers that mutate game ---------- */
  const floater = useCallback((text: string, color = '#ffd76a', x?: number, y?: number) => {
    const g = gRef.current;
    g.floaters.push({ x: x ?? g.px, y: y ?? g.py, z: 70, text, color, life: 1.6, scene: g.scene });
  }, []);
  const burst = useCallback((x: number, y: number, color: string, n = 22, power = 130) => {
    const g = gRef.current;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = (0.3 + Math.random() * 0.7) * power;
      g.particles.push({ x, y, z: 6, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.7, vz: 90 + Math.random() * 170, life: 0.7 + Math.random() * 0.5, max: 1.1, color, size: 2 + Math.random() * 3.4, scene: g.scene });
    }
  }, []);
  const addClue = useCallback((c: Clue, popup = true) => {
    const g = gRef.current;
    if (!g.clues.some(k => k.title === c.title)) g.clues.push(c);
    if (popup) setClue(c);
  }, []);
  const addTime = useCallback((sec: number, why: string) => {
    const g = gRef.current; g.timer = Math.min(330, g.timer + sec);
    floater(`+${sec}s ${why}`, '#7ef0c9');
  }, [floater]);

  const endRun = useCallback((won: boolean) => {
    const g = gRef.current;
    const score = g.coins + g.relics * 100 + Math.max(0, g.timer) * 2 + g.hp;
    const rank = won ? (score > 950 ? 'Desert King' : score > 720 ? 'Pharaoh of the Dunes' : 'Tomb Raider Royal') : (g.relics >= 2 ? 'Sand Survivor' : 'Buried Explorer');
    const stats: FinalStats = { coins: g.coins, relics: g.relics, timeLeft: Math.max(0, g.timer), elapsed: g.elapsed, rank };
    setFinalStats(stats);
    setPuzzle(null); setClue(null);
    setScreen(won ? 'win' : 'gameover');
    sfx(won ? 'win' : 'door');
    saveRun(won ? 'Crown claimed' : 'Buried by the storm', stats);
  }, [saveRun, sfx]);

  const damage = useCallback((amount: number, fromX: number, fromY: number) => {
    const g = gRef.current;
    if (g.hurtCd > 0 || screenRef.current !== 'playing') return;
    g.hp -= amount; g.hurtCd = 1.0; g.shake = Math.max(g.shake, 7);
    const a = Math.atan2(g.py - fromY, g.px - fromX);
    g.kx += Math.cos(a) * 260; g.ky += Math.sin(a) * 260;
    burst(g.px, g.py, '#e05252', 12, 110); sfx('hurt');
    floater(`-${amount} health`, '#ff9a8a');
    if (g.hp <= 0) {
      g.hp = 60; g.timer -= 20; g.scene = g.checkpoint.scene; g.px = g.checkpoint.x; g.py = g.checkpoint.y; g.z = 0; g.vz = 0;
      showToast('You wake at your last checkpoint — the storm took 20 seconds.');
      if (g.timer <= 0) { g.timer = 0; endRun(false); }
    }
  }, [burst, endRun, floater, sfx, showToast]);

  const enterScene = useCallback((scene: Scene, x: number, y: number, shelterKey?: string) => {
    const g = gRef.current;
    g.scene = scene; g.px = x; g.py = y; g.z = 0; g.vz = 0; g.kx = 0; g.ky = 0;
    g.checkpoint = { scene, x, y };
    sfx('door'); burst(x, y, '#e9c98a', 26, 120);
    showToast(SCENE_NAME[scene]);
    if (shelterKey && !g.flags[shelterKey]) { g.flags[shelterKey] = true; addTime(15, 'shelter'); }
    if (scene === 'snake' && !g.flags.snakeClue) {
      g.flags.snakeClue = true;
      addClue({ title: 'Wall of Rings', body: 'Carved above the altar, the wall pattern reads: Eye, then Scarab, then Sun. Turn each ring until the altar matches the wall.', symbols: '◉ ✺ ☀' }, false);
    }
    if (scene === 'eye' && !g.flags.eyeClue) {
      g.flags.eyeClue = true;
      addClue({ title: 'Chamber of the Eye', body: 'Four symbol stones wait in the torchlight. The tablet from the camp mound tells the order they must be pressed.', symbols: '☀ ◉ ∿ ♛' }, false);
    }
  }, [addClue, addTime, burst, sfx, showToast]);

  const doInteract = useCallback(() => {
    const g = gRef.current;
    if (screenRef.current !== 'playing' || puzzleRef.current || clueRef.current) return;
    const near = interactables(g).filter(i => dist(g.px, g.py, i.x, i.y) < 100).sort((a, b) => dist(g.px, g.py, a.x, a.y) - dist(g.px, g.py, b.x, b.y))[0];
    if (!near) return;
    switch (near.id) {
      case 'enter-eye': enterScene('eye', 450, 500, 'shelterEye'); break;
      case 'enter-snake': enterScene('snake', 450, 500, 'shelterSnake'); break;
      case 'exit': {
        const back = g.scene === 'eye' ? g.digs.find(d => d.id === 'ch1')! : g.scene === 'snake' ? g.digs.find(d => d.id === 'ch2')! : { x: 1200, y: 540 };
        enterScene('surface', back.x, back.y + 55); break;
      }
      case 'temple':
        if (g.flags.door) enterScene('throne', 450, 500, 'shelterThrone');
        else if (g.relics < 3) { g.shake = 5; sfx('wrong'); showToast(`The seal holds fast. Sun Relics: ${g.relics}/3 — the door wants all three.`); }
        else setPuzzle('door');
        break;
      case 'puzzle-order': setPuzzle('order'); break;
      case 'puzzle-rings': setPuzzle('rings'); break;
      case 'oasis': g.flags.oasis = true; g.hp = Math.min(100, g.hp + 45); floater('+45 health', '#7ef0c9'); burst(g.px, g.py, '#5fd4c4', 20, 90); sfx('chime'); showToast('Cool water and dates. You feel restored.'); break;
      case 'loot-eye': case 'loot-snake':
        g.flags[near.id === 'loot-eye' ? 'lootEye' : 'lootSnake'] = true;
        g.coins += 40; g.hp = Math.min(100, g.hp + 15);
        floater('+40 coins', '#ffd76a', near.x, near.y); burst(near.x, near.y, '#f2b93b', 30, 140); sfx('coin');
        showToast('Gold scarabs and dried dates inside the sarcophagus.'); break;
      case 'treasure1': case 'treasure2':
        g.flags[near.id] = true; g.coins += 60;
        floater('+60 coins', '#ffd76a', near.x, near.y); burst(near.x, near.y, '#f2b93b', 36, 150); sfx('coin'); break;
      case 'crown': {
        g.flags.crown = true; g.coins += 100;
        burst(near.x, near.y, '#ffd76a', 70, 220); burst(near.x, near.y, '#fff3d6', 40, 160);
        endRun(true); break;
      }
    }
  }, [burst, endRun, enterScene, floater, sfx, showToast]);

  const completeDig = useCallback((d: DigSpot) => {
    const g = gRef.current;
    d.dug = true; g.shake = Math.max(g.shake, 4);
    burst(d.x, d.y, '#e9c98a', 46, 190); burst(d.x, d.y, '#b98a4a', 30, 140);
    switch (d.kind) {
      case 'tablet':
        g.flags.tablet = true; sfx('chime'); addTime(10, 'discovery');
        addClue({ title: 'Symbol Tablet', body: 'Scratched into warm stone: “The first door remembers the sky. Press Sun, then Eye, then Snake, then Crown — and the relic wakes.”', symbols: '☀ → ◉ → ∿ → ♛' });
        break;
      case 'ch1': sfx('door'); showToast('Stone steps spiral down — a hidden chamber! Press F at the stairs.'); addTime(10, 'discovery'); break;
      case 'ch2': sfx('door'); showToast('A second stairway breathes cold air. Press F to descend.'); addTime(10, 'discovery'); break;
      case 'relic':
        g.flags.relic3 = true; g.relics += 1; sfx('chime'); addTime(30, 'Sun Relic');
        addClue({ title: 'Third Sun Relic', body: 'The relic hums in your hand. On its base, the final fragment of the throne seal: “The last symbol is the Snake.”', symbols: '☀  ∿' });
        break;
      case 'coins': g.coins += 30; floater('+30 coins', '#ffd76a', d.x, d.y); sfx('coin'); showToast('A buried cache of ancient coins.'); break;
      case 'dates': g.coins += 10; g.hp = Math.min(100, g.hp + 40); floater('+40 health', '#7ef0c9', d.x, d.y); sfx('chime'); showToast('A sealed jar of honeyed dates — still good, somehow.'); break;
      case 'gem': g.coins += 70; floater('+70 coins', '#ffd76a', d.x, d.y); sfx('coin'); showToast('A fist-sized desert emerald! Worth a fortune.'); break;
      case 'trap': {
        g.coins += 15; sfx('wrong'); g.shake = 9;
        for (let i = 0; i < 2; i++) g.mobs.push({ x: d.x + (i ? 70 : -70), y: d.y + 40, hx: d.x, hy: d.y, scene: 'surface', kind: 'scorpion', phase: i * 3, dir: 0 });
        showToast('A decoy cache — and it was guarded. Scorpions!');
        break;
      }
    }
  }, [addClue, addTime, burst, floater, sfx, showToast]);

  const puzzleSolved = useCallback((kind: 'order' | 'rings' | 'door') => {
    const g = gRef.current;
    setPuzzle(null); sfx('chime');
    if (kind === 'order') {
      g.flags.p1 = true; g.relics += 1; addTime(30, 'Sun Relic');
      burst(450, 185, '#ffd76a', 60, 200);
      g.checkpoint = { scene: 'eye', x: 450, y: 500 };
      addClue({ title: 'First Sun Relic', body: 'The stones sink and a Sun Relic rises from the altar. Engraved on its rim, throne-seal fragment I: “First, the Eye.”', symbols: '☀  ◉' });
    } else if (kind === 'rings') {
      g.flags.p2 = true; g.relics += 1; addTime(30, 'Sun Relic');
      burst(450, 185, '#ffd76a', 60, 200);
      g.checkpoint = { scene: 'snake', x: 450, y: 500 };
      addClue({ title: 'Second Sun Relic', body: 'The rings lock with a deep clang and the altar opens. Fragment II of the throne seal: “Then the Crown, then the Sun.”', symbols: '☀  ♛ ☀' });
    } else {
      g.flags.door = true; sfx('door'); g.shake = 12;
      burst(1200, 430, '#e9c98a', 70, 220);
      showToast('The great door grinds open. The Throne Chamber awaits — press F to enter.');
    }
  }, [addClue, addTime, burst, sfx, showToast]);

  const puzzleWrong = useCallback((penalty: number) => {
    const g = gRef.current;
    g.timer -= penalty; g.shake = 8; sfx('wrong');
    if (g.timer <= 0) { g.timer = 0; setPuzzle(null); endRun(false); }
  }, [endRun, sfx]);

  const startGame = useCallback(() => {
    ensureAudio();
    gRef.current = freshGame();
    camRef.current = 0; savedRef.current = false;
    keysRef.current.clear(); joyRef.current = { x: 0, y: 0 }; setJoyKnob({ x: 0, y: 0 });
    setPuzzle(null); setClue(null); setJournal(false); setFinalStats(null);
    setScreen('playing');
    showToast('Excavation Camp — the storm is coming. Dig the glowing mound.');
  }, [ensureAudio, showToast]);

  const toMenu = useCallback(() => {
    gRef.current = freshGame(); camRef.current = 0;
    setPuzzle(null); setClue(null); setJournal(false); setScreen('start');
  }, []);

  const doJump = useCallback(() => {
    const g = gRef.current;
    if (screenRef.current === 'playing' && g.z <= 0.01 && !puzzleRef.current && !clueRef.current) { g.vz = 330; sfx('jump'); }
  }, [sfx]);

  /* ---------- keyboard ---------- */
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
      if (e.repeat) return;
      keysRef.current.add(k);
      if (k === ' ') doJump();
      if (k === 'f') {
        const g = gRef.current;
        const nearDig = g.scene === 'surface' && g.digs.some(d => !d.dug && dist(g.px, g.py, d.x, d.y) < 105);
        if (!nearDig) doInteract();
      }
      if (k === 'p' || k === 'escape') {
        if (screenRef.current === 'playing' && !puzzleRef.current && !clueRef.current) setScreen('paused');
        else if (screenRef.current === 'paused') setScreen('playing');
      }
      if (k === 'j' && screenRef.current === 'playing') setJournal(j => !j);
      if (k === 'm') setMuted(m => !m);
      if (k === 'enter' && screenRef.current === 'start') startGame();
    };
    const up = (e: KeyboardEvent) => keysRef.current.delete(e.key.toLowerCase());
    window.addEventListener('keydown', down); window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, [doInteract, doJump, startGame]);

  useEffect(() => { if (audioRef.current) audioRef.current.master.gain.value = muted ? 0 : 0.9; }, [muted]);

  /* ---------- update ---------- */
  const update = useCallback((dt: number) => {
    const g = gRef.current;
    g.elapsed += dt; g.timer -= dt;
    if (g.timer <= 120 && !g.warned.w120) { g.warned.w120 = true; showToast('Wind rising — the sandstorm is two minutes out.'); }
    if (g.timer <= 60 && !g.warned.w60) { g.warned.w60 = true; showToast('⚠ Sandstorm imminent! Find relics or shelter to gain time.'); sfx('wrong'); }
    if (g.timer <= 30 && !g.warned.w30) { g.warned.w30 = true; showToast('⚠ 30 seconds! The dunes are swallowing the ruins!'); }
    if (g.timer <= 0) { g.timer = 0; endRun(false); return; }

    const keys = keysRef.current;
    let ix = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
    let iy = (keys.has('s') || keys.has('arrowdown') ? 1 : 0) - (keys.has('w') || keys.has('arrowup') ? 1 : 0);
    ix += joyRef.current.x; iy += joyRef.current.y;
    const mag = Math.hypot(ix, iy);
    const sprint = keys.has('shift') || keys.has('e');
    g.moving = mag > 0.12;
    if (g.moving) {
      const nx = ix / Math.max(1, mag), ny = iy / Math.max(1, mag);
      const speed = (sprint ? 330 : 205) * Math.min(1, mag);
      const a = camRef.current, cos = Math.cos(a), sin = Math.sin(a);
      const wx = nx * cos - ny * sin, wy = nx * sin + ny * cos;
      g.px += wx * speed * dt; g.py += wy * speed * dt;
      g.face = Math.atan2(ny, nx); g.walk += dt * (sprint ? 15 : 10.5);
      if (Math.random() < dt * 7 && g.z === 0) burst(g.px, g.py + 6, g.scene === 'surface' ? '#e6c184' : '#8a7355', 1, 26);
    }
    g.px += g.kx * dt; g.py += g.ky * dt;
    g.kx *= Math.pow(0.0015, dt); g.ky *= Math.pow(0.0015, dt);

    if (g.z > 0 || g.vz > 0) { g.z += g.vz * dt; g.vz -= 950 * dt; if (g.z <= 0) { g.z = 0; g.vz = 0; burst(g.px, g.py + 8, '#e6c184', 6, 55); } }

    // bounds + collision
    if (g.scene === 'surface') { g.px = Math.max(90, Math.min(2310, g.px)); g.py = Math.max(300, Math.min(1710, g.py)); }
    else { g.px = Math.max(105, Math.min(795, g.px)); g.py = Math.max(120, Math.min(560, g.py)); }
    for (const c of colliders(g.scene)) {
      const d = dist(g.px, g.py, c.x, c.y), min = c.r + 20;
      if (d < min && d > 0.01) { g.px = c.x + (g.px - c.x) / d * min; g.py = c.y + (g.py - c.y) / d * min; }
    }

    // digging
    g.digTarget = null;
    const digging = keys.has('f') || keys.has('q') || digBtnRef.current;
    if (g.scene === 'surface') {
      const near = g.digs.filter(d => !d.dug && dist(g.px, g.py, d.x, d.y) < 105).sort((a, b) => dist(g.px, g.py, a.x, a.y) - dist(g.px, g.py, b.x, b.y))[0];
      if (near) {
        g.digTarget = near.id;
        if (digging) {
          near.prog += dt; g.digAnim += dt * 9; g.face = Math.atan2(near.y - g.py, near.x - g.px) - 0; // world-ish, fine for flip
          g.digSoundT -= dt;
          if (g.digSoundT <= 0) { g.digSoundT = 0.34; sfx('dig'); }
          burst(near.x + (Math.random() - 0.5) * 40, near.y + (Math.random() - 0.5) * 22, Math.random() < 0.5 ? '#eec887' : '#c99a55', 3, 150);
          if (near.prog >= near.need) completeDig(near);
        }
      }
    }
    if (!digging) g.digAnim *= Math.pow(0.001, dt);

    // mobs
    g.hurtCd = Math.max(0, g.hurtCd - dt);
    for (const m of g.mobs) {
      if (m.scene !== g.scene) continue;
      const dp = dist(m.x, m.y, g.px, g.py);
      let tx: number, ty: number, sp: number;
      if (dp < 230) { tx = g.px; ty = g.py; sp = m.kind === 'scorpion' ? 92 : 74; }
      else { tx = m.hx + Math.cos(g.elapsed * 0.55 + m.phase) * 85; ty = m.hy + Math.sin(g.elapsed * 0.75 + m.phase) * 55; sp = 46; }
      const d = dist(m.x, m.y, tx, ty);
      if (d > 4) { m.dir = Math.atan2(ty - m.y, tx - m.x); m.x += Math.cos(m.dir) * sp * dt; m.y += Math.sin(m.dir) * sp * dt; }
      if (dp < 36 && g.z < 26) damage(m.kind === 'scorpion' ? 12 : 10, m.x, m.y);
    }
    // spike pits
    for (const s of SPIKES) if (s.scene === g.scene && dist(g.px, g.py, s.x, s.y) < s.r - 8 && g.z < 22) damage(14, s.x, s.y);
    // falling rocks in chambers
    if (g.scene !== 'surface') {
      g.rockT -= dt;
      if (g.rockT <= 0) { g.rockT = 2.6 + Math.random() * 1.2; g.rocks.push({ x: g.px + (Math.random() - 0.5) * 130, y: g.py + (Math.random() - 0.5) * 110, t: 0, scene: g.scene, landed: false }); }
    }
    for (const r of g.rocks) {
      if (r.scene !== g.scene) continue;
      r.t += dt;
      if (!r.landed && r.t >= 0.95) {
        r.landed = true; g.shake = Math.max(g.shake, 5);
        burst(r.x, r.y, '#9a8a76', 18, 130); sfx('stone');
        if (dist(g.px, g.py, r.x, r.y) < 58 && g.z < 30) damage(15, r.x, r.y - 10);
      }
    }
    g.rocks = g.rocks.filter(r => r.t < 1.7);

    // particles & floaters
    for (const p of g.particles) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vz -= 620 * dt; if (p.z < 0) { p.z = 0; p.vz *= -0.3; p.vx *= 0.7; p.vy *= 0.7; } }
    g.particles = g.particles.filter(p => p.life > 0);
    for (const f of g.floaters) { f.life -= dt; f.z += 34 * dt; }
    g.floaters = g.floaters.filter(f => f.life > 0);
    g.shake *= Math.pow(0.0005, dt); if (g.shake < 0.05) g.shake = 0;

    // location
    let loc = SCENE_NAME[g.scene];
    if (g.scene === 'surface') {
      if (dist(g.px, g.py, 380, 1120) < 270) loc = 'The Oasis';
      else if (dist(g.px, g.py, 1200, 1480) < 300) loc = 'Excavation Camp';
      else if (g.py < 620 && Math.abs(g.px - 1200) < 380) loc = 'Buried Temple';
      else if (g.px < 800) loc = 'West Ruins';
      else if (g.px > 1600) loc = 'East Ruins';
    }
    if (loc !== g.location) { g.location = loc; if (g.elapsed > 1.5) showToast(loc); }

    // wind audio follows storm
    if (audioRef.current) {
      const phase = g.scene !== 'surface' ? 0.012 : g.timer > 180 ? 0.045 : g.timer > 110 ? 0.09 : g.timer > 55 ? 0.16 : 0.26;
      audioRef.current.wind.gain.setTargetAtTime(phase, audioRef.current.ctx.currentTime, 0.4);
    }
  }, [burst, completeDig, damage, endRun, sfx, showToast]);

  /* ---------- drawing ---------- */
  const sandRef = useRef<{ x: number; y: number; s: number; l: number }[]>([]);
  const draw = useCallback((dt: number, time: number) => {
    const canvas = canvasRef.current; if (!canvas) return;
    const ctx = canvas.getContext('2d'); if (!ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = window.innerWidth, H = window.innerHeight;
    if (canvas.width !== W * dpr || canvas.height !== H * dpr) { canvas.width = W * dpr; canvas.height = H * dpr; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const g = gRef.current;
    const scenic = screenRef.current === 'start';
    const scene: Scene = scenic ? 'surface' : g.scene;
    const fx = scenic ? 1200 : g.px, fy = scenic ? 880 : g.py;
    const cam = camRef.current, cos = Math.cos(cam), sin = Math.sin(cam);
    const cx = W / 2 + (g.shake ? (Math.random() - 0.5) * g.shake * 2 : 0);
    const cy = H / 2 + (g.shake ? (Math.random() - 0.5) * g.shake * 2 : 0);
    const toS = (x: number, y: number) => { const dx = x - fx, dy = y - fy; return { x: cx + dx * cos + dy * sin, y: cy + (-dx * sin + dy * cos) * 0.82, depth: -dx * sin + dy * cos }; };
    const storm = scene !== 'surface' ? 0.06 : g.timer > 180 ? 0.22 : g.timer > 110 ? 0.5 : g.timer > 55 ? 0.85 : 1.35;
    const dark = scene !== 'surface' ? 0 : g.timer > 180 ? 0 : g.timer > 110 ? 0.14 : g.timer > 55 ? 0.3 : 0.48;

    // backdrop
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    if (scene === 'surface') { bg.addColorStop(0, '#f2a95c'); bg.addColorStop(0.45, '#eec27e'); bg.addColorStop(1, '#dfa75e'); }
    else { bg.addColorStop(0, '#120b06'); bg.addColorStop(1, '#241608'); }
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

    // ground in rotated space
    ctx.save();
    ctx.translate(cx, cy); ctx.scale(1, 0.82); ctx.rotate(-cam); ctx.translate(-fx, -fy);
    if (scene === 'surface') {
      ctx.fillStyle = '#e9bc74'; ctx.fillRect(fx - 1600, fy - 1600, 3200, 3200);
      for (const d of DUNES) { ctx.fillStyle = 'rgba(214,158,84,.5)'; ctx.beginPath(); ctx.ellipse(d.x, d.y, d.rx, d.ry, 0.3, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = 'rgba(250,220,160,.45)'; ctx.beginPath(); ctx.ellipse(d.x - 14, d.y - d.ry * 0.45, d.rx * 0.8, d.ry * 0.5, 0.3, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = 'rgba(160,110,55,.55)';
      for (const s of SPECKS) { ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill(); }
      // processional path
      ctx.fillStyle = '#cfa15f'; ctx.fillRect(1135, 430, 130, 1080);
      ctx.strokeStyle = 'rgba(120,80,35,.5)'; ctx.lineWidth = 3;
      for (let y = 460; y < 1500; y += 64) { ctx.beginPath(); ctx.moveTo(1135, y); ctx.lineTo(1265, y); ctx.stroke(); }
      // ruin slabs
      ctx.fillStyle = 'rgba(196,158,102,.8)';
      [[430, 660, 340, 260], [1630, 660, 340, 260], [950, 360, 500, 130], [880, 1180, 640, 90]].forEach(([x, y, w, h]) => ctx.fillRect(x, y, w, h));
      ctx.strokeStyle = 'rgba(120,80,35,.35)'; ctx.lineWidth = 2;
      for (let x = 430; x < 770; x += 56) { ctx.beginPath(); ctx.moveTo(x, 660); ctx.lineTo(x, 920); ctx.stroke(); }
      for (let x = 1630; x < 1970; x += 56) { ctx.beginPath(); ctx.moveTo(x, 660); ctx.lineTo(x, 920); ctx.stroke(); }
      // oasis
      const pond = ctx.createRadialGradient(380, 1120, 20, 380, 1120, 175);
      pond.addColorStop(0, '#7fe3d4'); pond.addColorStop(0.7, '#2aa79b'); pond.addColorStop(1, '#177e74');
      ctx.fillStyle = pond; ctx.beginPath(); ctx.ellipse(380, 1120, 185, 128, 0.2, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 3;
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(380, 1120, 60 + i * 42 + Math.sin(time * 1.6 + i) * 5, 38 + i * 26, 0.2, 0, Math.PI * 2); ctx.stroke(); }
      ctx.fillStyle = 'rgba(90,140,70,.55)'; ctx.beginPath(); ctx.ellipse(380, 1120, 215, 152, 0.2, 0, Math.PI * 2); ctx.globalCompositeOperation = 'destination-over'; ctx.fill(); ctx.globalCompositeOperation = 'source-over';
    } else {
      ctx.fillStyle = '#0d0805'; ctx.fillRect(fx - 1400, fy - 1400, 2800, 2800);
      ctx.fillStyle = scene === 'throne' ? '#4a3823' : '#42301e'; ctx.fillRect(60, 60, 780, 520);
      ctx.strokeStyle = 'rgba(0,0,0,.4)'; ctx.lineWidth = 2;
      for (let x = 60; x <= 840; x += 65) { ctx.beginPath(); ctx.moveTo(x, 60); ctx.lineTo(x, 580); ctx.stroke(); }
      for (let y = 60; y <= 580; y += 65) { ctx.beginPath(); ctx.moveTo(60, y); ctx.lineTo(840, y); ctx.stroke(); }
      ctx.fillStyle = scene === 'throne' ? 'rgba(150,32,32,.75)' : 'rgba(15,90,84,.6)';
      ctx.fillRect(398, 210, 104, 370);
      ctx.strokeStyle = 'rgba(242,185,59,.7)'; ctx.lineWidth = 3; ctx.strokeRect(398, 210, 104, 370);
      // walls + hieroglyphs
      ctx.strokeStyle = '#2c1e10'; ctx.lineWidth = 52; ctx.strokeRect(60, 60, 780, 520);
      ctx.strokeStyle = '#5a4126'; ctx.lineWidth = 6; ctx.strokeRect(88, 88, 724, 464);
      ctx.fillStyle = 'rgba(242,201,110,.75)'; ctx.font = '26px serif'; ctx.textAlign = 'center';
      ctx.fillText(GLYPHS, 450, 72); ctx.fillText(GLYPHS, 450, 574);
      ctx.save(); ctx.translate(72, 320); ctx.rotate(-Math.PI / 2); ctx.fillText(GLYPHS.slice(0, 22), 0, 8); ctx.restore();
      ctx.save(); ctx.translate(828, 320); ctx.rotate(Math.PI / 2); ctx.fillText(GLYPHS.slice(0, 22), 0, 8); ctx.restore();
    }
    // spike pits (ground)
    for (const s of SPIKES) {
      if (s.scene !== scene) continue;
      ctx.fillStyle = '#241407'; ctx.beginPath(); ctx.ellipse(s.x, s.y, s.r, s.r * 0.78, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#cfc4ae';
      for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, r = s.r * (0.35 + (i % 3) * 0.22); const x = s.x + Math.cos(a) * r, y = s.y + Math.sin(a) * r * 0.78; ctx.beginPath(); ctx.moveTo(x - 6, y + 5); ctx.lineTo(x, y - 17); ctx.lineTo(x + 6, y + 5); ctx.fill(); }
    }
    // rock telegraphs
    for (const r of g.rocks) {
      if (r.scene !== scene) continue;
      ctx.fillStyle = `rgba(220,60,30,${0.16 + 0.3 * Math.min(1, r.t)})`;
      ctx.beginPath(); ctx.ellipse(r.x, r.y, 58, 45, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,120,70,.8)'; ctx.lineWidth = 3; ctx.stroke();
    }
    ctx.restore();

    /* billboard entities */
    type Ent = { depth: number; fn: () => void };
    const ents: Ent[] = [];
    const add = (x: number, y: number, fn: (p: { x: number; y: number }) => void) => { const p = toS(x, y); if (p.x > -420 && p.x < W + 420 && p.y > -420 && p.y < H + 320) ents.push({ depth: p.depth, fn: () => fn(p) }); };
    const shadow = (p: { x: number; y: number }, rx: number) => { ctx.fillStyle = 'rgba(90,55,15,.35)'; ctx.beginPath(); ctx.ellipse(p.x + rx * 0.35, p.y + 4, rx, rx * 0.3, 0, 0, Math.PI * 2); ctx.fill(); };

    if (scene === 'surface') {
      // distant pyramids
      const pyramid = (x: number, y: number, s: number) => add(x, y, p => {
        ctx.fillStyle = '#d9a55e'; ctx.beginPath(); ctx.moveTo(p.x - s, p.y); ctx.lineTo(p.x, p.y - s * 0.78); ctx.lineTo(p.x + s, p.y); ctx.fill();
        ctx.fillStyle = '#b97f3c'; ctx.beginPath(); ctx.moveTo(p.x, p.y - s * 0.78); ctx.lineTo(p.x + s, p.y); ctx.lineTo(p.x, p.y); ctx.fill();
        ctx.fillStyle = '#f2b93b'; ctx.beginPath(); ctx.moveTo(p.x - s * 0.13, p.y - s * 0.68); ctx.lineTo(p.x, p.y - s * 0.78); ctx.lineTo(p.x + s * 0.13, p.y - s * 0.68); ctx.fill();
      });
      pyramid(430, 210, 300); pyramid(1980, 180, 360); pyramid(760, 150, 190);
      // temple facade
      add(1200, 415, p => {
        shadow(p, 270);
        ctx.fillStyle = '#c99a55'; ctx.fillRect(p.x - 260, p.y - 190, 520, 190);
        ctx.fillStyle = '#a87c3e'; ctx.fillRect(p.x - 285, p.y - 228, 570, 42);
        ctx.fillStyle = '#8a6228'; ctx.beginPath(); ctx.moveTo(p.x - 285, p.y - 228); ctx.lineTo(p.x, p.y - 300); ctx.lineTo(p.x + 285, p.y - 228); ctx.fill();
        ctx.fillStyle = '#f2b93b'; ctx.font = '44px serif'; ctx.textAlign = 'center'; ctx.fillText('☀', p.x, p.y - 238);
        for (let i = -3; i <= 3; i++) { if (i === 0) continue; const x = p.x + i * 72; const gr = ctx.createLinearGradient(x - 17, 0, x + 17, 0); gr.addColorStop(0, '#a87c3e'); gr.addColorStop(0.5, '#e8c07c'); gr.addColorStop(1, '#8a6228'); ctx.fillStyle = gr; ctx.fillRect(x - 17, p.y - 186, 34, 186); ctx.fillStyle = '#8a6228'; ctx.fillRect(x - 23, p.y - 196, 46, 14); }
        // door
        const open = g.flags.door;
        ctx.fillStyle = open ? '#120a04' : '#6e4f22'; ctx.fillRect(p.x - 46, p.y - 168, 92, 168);
        if (!open) {
          ctx.strokeStyle = '#f2b93b'; ctx.lineWidth = 3; ctx.strokeRect(p.x - 46, p.y - 168, 92, 168);
          ctx.fillStyle = '#ffd76a'; ctx.font = '30px serif';
          ctx.fillText('◉', p.x, p.y - 122); ctx.fillText('♛', p.x, p.y - 82); ctx.fillText('☀', p.x, p.y - 42);
          const glow = 0.35 + 0.2 * Math.sin(time * 3);
          ctx.fillStyle = `rgba(255,200,80,${glow})`; ctx.beginPath(); ctx.arc(p.x, p.y - 84, 7 + g.relics * 3, 0, Math.PI * 2); ctx.fill();
        } else {
          const gr = ctx.createRadialGradient(p.x, p.y - 60, 4, p.x, p.y - 60, 90);
          gr.addColorStop(0, 'rgba(255,205,100,.85)'); gr.addColorStop(1, 'rgba(255,205,100,0)');
          ctx.fillStyle = gr; ctx.fillRect(p.x - 90, p.y - 170, 180, 180);
        }
        ctx.fillStyle = '#b98a4a'; ctx.fillRect(p.x - 90, p.y, 180, 12); ctx.fillRect(p.x - 70, p.y + 12, 140, 10);
      });
      for (const [x, y, h] of PILLARS) add(x, y, p => {
        shadow(p, 34);
        const gr = ctx.createLinearGradient(p.x - 19, 0, p.x + 19, 0); gr.addColorStop(0, '#a87c3e'); gr.addColorStop(0.5, '#ecd096'); gr.addColorStop(1, '#96702f');
        ctx.fillStyle = gr; ctx.fillRect(p.x - 19, p.y - h, 38, h);
        ctx.fillStyle = '#8a6228'; ctx.fillRect(p.x - 27, p.y - 12, 54, 12);
        if (h > 95) ctx.fillRect(p.x - 27, p.y - h - 12, 54, 14);
        else { ctx.fillStyle = '#c9a15e'; ctx.beginPath(); ctx.moveTo(p.x - 19, p.y - h); ctx.lineTo(p.x - 4, p.y - h - 14); ctx.lineTo(p.x + 10, p.y - h - 4); ctx.lineTo(p.x + 19, p.y - h - 12); ctx.lineTo(p.x + 19, p.y - h); ctx.fill(); }
        ctx.strokeStyle = 'rgba(110,75,30,.55)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(p.x - 6, p.y - h + 16); ctx.lineTo(p.x + 3, p.y - h * 0.55); ctx.lineTo(p.x - 4, p.y - 20); ctx.stroke();
        ctx.fillStyle = 'rgba(120,80,35,.6)'; ctx.font = '17px serif'; ctx.textAlign = 'center'; ctx.fillText('☥', p.x, p.y - h * 0.45);
      });
      for (const [x, y] of STATUES) add(x, y, p => {
        shadow(p, 52);
        ctx.fillStyle = '#9a743c'; ctx.fillRect(p.x - 42, p.y - 26, 84, 26);
        const gr = ctx.createLinearGradient(p.x - 26, 0, p.x + 26, 0); gr.addColorStop(0, '#7d5c2a'); gr.addColorStop(0.5, '#c9a15e'); gr.addColorStop(1, '#6e4f22');
        ctx.fillStyle = gr;
        ctx.beginPath(); ctx.moveTo(p.x - 26, p.y - 26); ctx.lineTo(p.x - 16, p.y - 118); ctx.lineTo(p.x + 16, p.y - 118); ctx.lineTo(p.x + 26, p.y - 26); ctx.fill();
        ctx.beginPath(); ctx.arc(p.x, p.y - 136, 19, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.moveTo(p.x - 15, p.y - 148); ctx.lineTo(p.x - 11, p.y - 186); ctx.lineTo(p.x - 3, p.y - 150); ctx.fill();
        ctx.beginPath(); ctx.moveTo(p.x + 15, p.y - 148); ctx.lineTo(p.x + 11, p.y - 186); ctx.lineTo(p.x + 3, p.y - 150); ctx.fill();
        ctx.fillStyle = '#3a2810'; ctx.beginPath(); ctx.ellipse(p.x, p.y - 126, 8, 12, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffd76a'; ctx.beginPath(); ctx.arc(p.x - 7, p.y - 140, 2.6, 0, Math.PI * 2); ctx.arc(p.x + 7, p.y - 140, 2.6, 0, Math.PI * 2); ctx.fill();
      });
      for (const [x, y] of PALMS) add(x, y, p => {
        shadow(p, 30);
        ctx.strokeStyle = '#7a5a30'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.quadraticCurveTo(p.x + 12, p.y - 62, p.x + 26, p.y - 108); ctx.stroke();
        ctx.strokeStyle = '#2e7d46'; ctx.lineWidth = 6; ctx.lineCap = 'round';
        for (let i = 0; i < 7; i++) { const a = -Math.PI * 0.95 + i * 0.32; ctx.beginPath(); ctx.moveTo(p.x + 26, p.y - 108); ctx.quadraticCurveTo(p.x + 26 + Math.cos(a) * 44, p.y - 108 + Math.sin(a) * 34 - 16, p.x + 26 + Math.cos(a) * 72, p.y - 108 + Math.sin(a) * 44 + 20); ctx.stroke(); }
        ctx.fillStyle = '#c98a2e'; ctx.beginPath(); ctx.arc(p.x + 18, p.y - 100, 6, 0, Math.PI * 2); ctx.arc(p.x + 32, p.y - 98, 6, 0, Math.PI * 2); ctx.fill();
      });
      // camp tents + fire
      const tent = (x: number, y: number, col: string) => add(x, y, p => {
        shadow(p, 74);
        ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(p.x - 78, p.y); ctx.lineTo(p.x, p.y - 92); ctx.lineTo(p.x + 78, p.y); ctx.fill();
        ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.moveTo(p.x, p.y - 92); ctx.lineTo(p.x + 78, p.y); ctx.lineTo(p.x + 14, p.y); ctx.fill();
        ctx.fillStyle = '#2a1a0c'; ctx.beginPath(); ctx.moveTo(p.x - 17, p.y); ctx.lineTo(p.x, p.y - 46); ctx.lineTo(p.x + 17, p.y); ctx.fill();
        ctx.strokeStyle = '#5a3d16'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(p.x, p.y - 92); ctx.lineTo(p.x, p.y - 112); ctx.stroke();
        ctx.fillStyle = '#c2410c'; ctx.beginPath(); ctx.moveTo(p.x, p.y - 112); ctx.lineTo(p.x + 26, p.y - 104 + Math.sin(time * 6 + x) * 3); ctx.lineTo(p.x, p.y - 96); ctx.fill();
      });
      tent(1045, 1560, '#e8dcc0'); tent(1365, 1560, '#d9c8a4');
      add(1200, 1575, p => {
        const fl = 1 + Math.sin(time * 11) * 0.16;
        const gr = ctx.createRadialGradient(p.x, p.y - 14, 2, p.x, p.y - 14, 62);
        gr.addColorStop(0, 'rgba(255,180,70,.8)'); gr.addColorStop(1, 'rgba(255,120,30,0)');
        ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(p.x, p.y - 14, 62, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#5a3d16'; ctx.fillRect(p.x - 24, p.y - 6, 48, 8);
        ctx.fillStyle = '#f97316'; ctx.beginPath(); ctx.ellipse(p.x, p.y - 18 * fl, 11, 19 * fl, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fde68a'; ctx.beginPath(); ctx.ellipse(p.x, p.y - 13 * fl, 6, 11 * fl, 0, 0, Math.PI * 2); ctx.fill();
      });
      // dig mounds
      for (const d of g.digs) add(d.x, d.y, p => {
        if (!d.dug) {
          const shrink = 1 - (d.prog / d.need) * 0.55;
          const pulse = 0.5 + 0.5 * Math.sin(time * 3.2 + d.x);
          ctx.strokeStyle = `rgba(255,215,106,${0.35 + pulse * 0.45})`; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.ellipse(p.x, p.y + 4, 58 + pulse * 9, 22 + pulse * 4, 0, 0, Math.PI * 2); ctx.stroke();
          const gr = ctx.createRadialGradient(p.x - 12, p.y - 30 * shrink, 6, p.x, p.y, 62 * shrink);
          gr.addColorStop(0, '#f4d79a'); gr.addColorStop(1, '#c99a55');
          ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(p.x, p.y, 56 * shrink, 34 * shrink, 0, Math.PI, Math.PI * 2); ctx.fill();
          ctx.fillRect(p.x - 56 * shrink, p.y - 2, 112 * shrink, 5);
          ctx.fillStyle = `rgba(255,240,190,${0.5 + pulse * 0.5})`;
          for (let i = 0; i < 3; i++) { const sx = p.x + Math.sin(time * 2 + i * 2.1 + d.x) * 34, sy = p.y - 26 - ((time * 22 + i * 17) % 30); ctx.beginPath(); ctx.arc(sx, sy, 2.4, 0, Math.PI * 2); ctx.fill(); }
          if (d.prog > 0) { ctx.strokeStyle = '#fff3d6'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(p.x, p.y - 52, 15, -Math.PI / 2, -Math.PI / 2 + (d.prog / d.need) * Math.PI * 2); ctx.stroke(); }
        } else if (d.kind === 'ch1' || d.kind === 'ch2') {
          ctx.fillStyle = '#170d04'; ctx.beginPath(); ctx.ellipse(p.x, p.y, 54, 30, 0, 0, Math.PI * 2); ctx.fill();
          for (let i = 0; i < 4; i++) { ctx.fillStyle = `rgb(${150 - i * 26},${112 - i * 20},${62 - i * 12})`; ctx.fillRect(p.x - 40 + i * 5, p.y - 16 + i * 9, 80 - i * 10, 8); }
          const gr = ctx.createRadialGradient(p.x, p.y - 8, 2, p.x, p.y - 8, 66);
          gr.addColorStop(0, 'rgba(255,190,90,.55)'); gr.addColorStop(1, 'rgba(255,190,90,0)');
          ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(p.x, p.y - 8, 66, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#ffd76a'; ctx.font = '20px serif'; ctx.textAlign = 'center'; ctx.fillText('☥', p.x, p.y - 42 + Math.sin(time * 2.4) * 4);
        } else {
          ctx.fillStyle = '#a87c3e'; ctx.beginPath(); ctx.ellipse(p.x, p.y, 50, 24, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#6e4f22'; ctx.beginPath(); ctx.ellipse(p.x, p.y - 2, 34, 15, 0, 0, Math.PI * 2); ctx.fill();
        }
      });
    } else {
      // chamber furniture
      const torch = (x: number, y: number) => add(x, y, p => {
        const fl = 1 + Math.sin(time * 12 + x * 0.1) * 0.18;
        const gr = ctx.createRadialGradient(p.x, p.y - 66, 4, p.x, p.y - 66, 130);
        gr.addColorStop(0, 'rgba(255,170,60,.5)'); gr.addColorStop(1, 'rgba(255,120,30,0)');
        ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(p.x, p.y - 66, 130, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#4a3010'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x, p.y - 52); ctx.stroke();
        ctx.fillStyle = '#f97316'; ctx.beginPath(); ctx.ellipse(p.x, p.y - 66 * fl, 10, 19 * fl, Math.sin(time * 9 + x) * 0.14, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fde68a'; ctx.beginPath(); ctx.ellipse(p.x, p.y - 60 * fl, 5, 11 * fl, 0, 0, Math.PI * 2); ctx.fill();
      });
      torch(130, 150); torch(770, 150); torch(130, 520); torch(770, 520); torch(450, 128);
      for (const [x, y] of [[150, 170], [750, 170], [150, 470], [750, 470]] as [number, number][]) add(x, y, p => {
        shadow(p, 36);
        const gr = ctx.createLinearGradient(p.x - 20, 0, p.x + 20, 0); gr.addColorStop(0, '#5a4126'); gr.addColorStop(0.5, '#a87c4e'); gr.addColorStop(1, '#4a3319');
        ctx.fillStyle = gr; ctx.fillRect(p.x - 20, p.y - 128, 40, 128);
        ctx.fillStyle = '#3a2810'; ctx.fillRect(p.x - 28, p.y - 142, 56, 15); ctx.fillRect(p.x - 28, p.y - 12, 56, 12);
        ctx.fillStyle = 'rgba(255,215,106,.8)'; ctx.font = '18px serif'; ctx.textAlign = 'center'; ctx.fillText('☥', p.x, p.y - 66);
      });
      // exit stairs
      add(450, 545, p => {
        ctx.fillStyle = '#120a04'; ctx.beginPath(); ctx.ellipse(p.x, p.y, 58, 30, 0, 0, Math.PI * 2); ctx.fill();
        for (let i = 0; i < 4; i++) { ctx.fillStyle = `rgb(${170 - i * 28},${132 - i * 22},${76 - i * 13})`; ctx.fillRect(p.x - 42 + i * 5, p.y + 12 - i * 10, 84 - i * 10, 9); }
        const gr = ctx.createRadialGradient(p.x, p.y - 26, 2, p.x, p.y - 26, 74);
        gr.addColorStop(0, 'rgba(255,230,170,.75)'); gr.addColorStop(1, 'rgba(255,230,170,0)');
        ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(p.x, p.y - 26, 74, 0, Math.PI * 2); ctx.fill();
      });
      const sarcophagus = (x: number, y: number, opened: boolean) => add(x, y, p => {
        shadow(p, 56);
        ctx.fillStyle = '#8a6228'; ctx.fillRect(p.x - 34, p.y - 96, 68, 96);
        ctx.fillStyle = opened ? '#3a2810' : '#c9962e'; ctx.fillRect(p.x - 28, p.y - 90, 56, 84);
        ctx.fillStyle = '#f2b93b'; ctx.beginPath(); ctx.arc(p.x, p.y - 72, 17, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#0f766e'; ctx.beginPath(); ctx.arc(p.x - 6, p.y - 76, 3, 0, Math.PI * 2); ctx.arc(p.x + 6, p.y - 76, 3, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#0f766e'; ctx.lineWidth = 4;
        for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(p.x - 24, p.y - 44 + i * 14); ctx.lineTo(p.x + 24, p.y - 44 + i * 14); ctx.stroke(); }
        if (!opened) { const pu = 0.5 + 0.5 * Math.sin(time * 3); ctx.fillStyle = `rgba(255,230,160,${0.4 + pu * 0.5})`; ctx.beginPath(); ctx.arc(p.x, p.y - 112, 3.4, 0, Math.PI * 2); ctx.fill(); }
      });
      if (scene === 'eye') {
        sarcophagus(175, 230, !!g.flags.lootEye);
        // four symbol stones
        ORDER_SEQ.forEach((s, i) => {
          const x = 330 + i * 80;
          add(x, 200, p => {
            shadow(p, 34);
            const done = !!g.flags.p1;
            ctx.fillStyle = done ? '#7d6428' : '#6b5230'; ctx.fillRect(p.x - 30, p.y - 104, 60, 104);
            ctx.fillStyle = done ? '#a8873a' : '#8a6c40'; ctx.fillRect(p.x - 36, p.y - 118, 72, 16);
            const pu = 0.55 + 0.45 * Math.sin(time * 3 + i * 1.4);
            ctx.fillStyle = done ? '#ffe9a8' : `rgba(255,215,106,${pu})`;
            ctx.font = '42px serif'; ctx.textAlign = 'center';
            ctx.fillText(SYMS.find(k => k.id === s)!.glyph, p.x, p.y - 48);
            ctx.font = '600 13px Rajdhani, sans-serif'; ctx.fillStyle = '#e8d9b0'; ctx.fillText(s.toUpperCase(), p.x, p.y - 18);
          });
        });
        if (g.flags.p1) add(450, 262, p => { ctx.fillStyle = 'rgba(255,215,106,.9)'; ctx.font = '26px serif'; ctx.textAlign = 'center'; ctx.fillText('☀', p.x, p.y + Math.sin(time * 2.4) * 4); });
      }
      if (scene === 'snake') {
        sarcophagus(725, 230, !!g.flags.lootSnake);
        add(450, 205, p => {
          shadow(p, 64);
          ctx.fillStyle = '#5a4126'; ctx.fillRect(p.x - 58, p.y - 46, 116, 46);
          ctx.fillStyle = '#8a6c40'; ctx.fillRect(p.x - 68, p.y - 58, 136, 14);
          const done = !!g.flags.p2;
          [58, 40, 22].forEach((r, i) => {
            ctx.strokeStyle = done ? '#ffd76a' : ['#c9962e', '#0f766e', '#b45309'][i]; ctx.lineWidth = 9;
            ctx.beginPath(); ctx.arc(p.x, p.y - 108, r, time * (done ? 0.15 : 0.4) * (i % 2 ? -1 : 1), time * (done ? 0.15 : 0.4) * (i % 2 ? -1 : 1) + Math.PI * 1.65); ctx.stroke();
          });
          ctx.fillStyle = '#ffd76a'; ctx.font = '30px serif'; ctx.textAlign = 'center';
          ctx.fillText(done ? '☀' : '◉', p.x, p.y - 98);
          ctx.font = '600 14px Rajdhani, sans-serif'; ctx.fillStyle = '#e8d9b0'; ctx.fillText('◉  ✺  ☀', p.x, p.y - 188);
        });
      }
      if (scene === 'throne') {
        const treasure = (x: number, y: number, taken: boolean) => add(x, y, p => {
          shadow(p, 52);
          ctx.fillStyle = taken ? '#6e5a30' : '#d9a52e'; ctx.beginPath(); ctx.ellipse(p.x, p.y, 54, 26, 0, Math.PI, Math.PI * 2); ctx.fill();
          if (!taken) {
            ctx.fillStyle = '#ffd76a';
            for (let i = 0; i < 12; i++) { ctx.beginPath(); ctx.arc(p.x - 38 + (i * 29) % 76, p.y - 8 - (i * 13) % 20, 5, 0, Math.PI * 2); ctx.fill(); }
            ctx.fillStyle = '#e05252'; ctx.beginPath(); ctx.arc(p.x - 14, p.y - 24, 5, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#2dd4bf'; ctx.beginPath(); ctx.arc(p.x + 18, p.y - 18, 5, 0, Math.PI * 2); ctx.fill();
          }
        });
        treasure(205, 350, !!g.flags.treasure1); treasure(695, 350, !!g.flags.treasure2);
        add(450, 190, p => {
          shadow(p, 92);
          // throne
          ctx.fillStyle = '#7c1d1d'; ctx.fillRect(p.x - 62, p.y - 218, 124, 180);
          ctx.strokeStyle = '#f2b93b'; ctx.lineWidth = 6; ctx.strokeRect(p.x - 62, p.y - 218, 124, 180);
          ctx.fillStyle = '#f2b93b'; ctx.font = '52px serif'; ctx.textAlign = 'center'; ctx.fillText('☀', p.x, p.y - 158);
          ctx.fillStyle = '#991b1b'; ctx.fillRect(p.x - 78, p.y - 66, 156, 34);
          ctx.fillStyle = '#8a6228'; ctx.fillRect(p.x - 78, p.y - 34, 20, 34); ctx.fillRect(p.x + 58, p.y - 34, 20, 34);
          // pedestal + crown
          ctx.fillStyle = '#5a4126'; ctx.fillRect(p.x - 34, p.y - 6, 68, 40);
          const bob = Math.sin(time * 2.2) * 6;
          const gr = ctx.createRadialGradient(p.x, p.y - 44 + bob, 4, p.x, p.y - 44 + bob, 86);
          gr.addColorStop(0, 'rgba(255,215,106,.85)'); gr.addColorStop(1, 'rgba(255,215,106,0)');
          ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(p.x, p.y - 44 + bob, 86, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#f2b93b';
          ctx.beginPath();
          ctx.moveTo(p.x - 34, p.y - 26 + bob); ctx.lineTo(p.x - 38, p.y - 62 + bob); ctx.lineTo(p.x - 16, p.y - 40 + bob);
          ctx.lineTo(p.x, p.y - 72 + bob); ctx.lineTo(p.x + 16, p.y - 40 + bob); ctx.lineTo(p.x + 38, p.y - 62 + bob); ctx.lineTo(p.x + 34, p.y - 26 + bob);
          ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#e05252'; ctx.beginPath(); ctx.arc(p.x, p.y - 38 + bob, 6, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#2dd4bf'; ctx.beginPath(); ctx.arc(p.x - 20, p.y - 36 + bob, 4.5, 0, Math.PI * 2); ctx.arc(p.x + 20, p.y - 36 + bob, 4.5, 0, Math.PI * 2); ctx.fill();
        });
      }
    }

    // mobs
    for (const m of g.mobs) {
      if (m.scene !== scene) continue;
      add(m.x, m.y, p => {
        shadow(p, 26);
        const wig = Math.sin(time * 14 + m.phase * 5);
        if (m.kind === 'scorpion') {
          ctx.strokeStyle = '#3a2410'; ctx.lineWidth = 4; ctx.lineCap = 'round';
          for (let i = -1; i <= 1; i++) for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(p.x + i * 9, p.y - 8); ctx.lineTo(p.x + i * 13 + s * 16, p.y + 2 + wig * s * 2); ctx.stroke(); }
          ctx.fillStyle = '#5a3410'; ctx.beginPath(); ctx.ellipse(p.x, p.y - 12, 21, 12, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#7a4a16'; ctx.beginPath(); ctx.ellipse(p.x - 4, p.y - 16, 14, 8, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#5a3410'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(p.x + 18, p.y - 14); ctx.quadraticCurveTo(p.x + 40, p.y - 30, p.x + 30, p.y - 52 + wig * 3); ctx.stroke();
          ctx.fillStyle = '#c2410c'; ctx.beginPath(); ctx.moveTo(p.x + 30, p.y - 52 + wig * 3); ctx.lineTo(p.x + 22, p.y - 64 + wig * 3); ctx.lineTo(p.x + 37, p.y - 60 + wig * 3); ctx.fill();
          for (const s of [-1, 1]) { ctx.fillStyle = '#5a3410'; ctx.beginPath(); ctx.ellipse(p.x - 26, p.y - 10 + s * 11, 10, 6, s * 0.5, 0, Math.PI * 2); ctx.fill(); }
          ctx.fillStyle = '#ff5a3c'; ctx.beginPath(); ctx.arc(p.x - 15, p.y - 17, 2.6, 0, Math.PI * 2); ctx.arc(p.x - 15, p.y - 9, 2.6, 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.lineCap = 'round';
          for (let i = 6; i >= 0; i--) {
            const sx = p.x - i * 13, sy = p.y - 8 + Math.sin(time * 7 + m.phase + i * 0.9) * 7;
            ctx.strokeStyle = i % 2 ? '#2e7d46' : '#3da35d'; ctx.lineWidth = 11 - i * 0.9;
            ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + 14, p.y - 8 + Math.sin(time * 7 + m.phase + (i - 1) * 0.9) * 7); ctx.stroke();
          }
          const hy = p.y - 20 + Math.sin(time * 7 + m.phase) * 5;
          ctx.fillStyle = '#3da35d'; ctx.beginPath(); ctx.ellipse(p.x + 8, hy, 13, 9, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fde68a'; ctx.beginPath(); ctx.arc(p.x + 12, hy - 3, 2.6, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#e05252'; ctx.lineWidth = 2.4;
          ctx.beginPath(); ctx.moveTo(p.x + 20, hy + 1); ctx.lineTo(p.x + 30, hy + 1); ctx.moveTo(p.x + 30, hy + 1); ctx.lineTo(p.x + 35, hy - 3); ctx.moveTo(p.x + 30, hy + 1); ctx.lineTo(p.x + 35, hy + 5); ctx.stroke();
        }
      });
    }

    // falling rocks (airborne)
    for (const r of g.rocks) {
      if (r.scene !== scene || r.landed) continue;
      add(r.x, r.y, p => {
        const fall = Math.min(1, r.t / 0.95); const z = (1 - fall * fall) * 260;
        ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.beginPath(); ctx.ellipse(p.x, p.y, 16 + fall * 26, 8 + fall * 12, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#7a6a54'; ctx.beginPath();
        const s = 24; ctx.moveTo(p.x - s, p.y - z); ctx.lineTo(p.x - s * 0.3, p.y - z - s); ctx.lineTo(p.x + s * 0.8, p.y - z - s * 0.7); ctx.lineTo(p.x + s, p.y - z + s * 0.3); ctx.lineTo(p.x, p.y - z + s * 0.6); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#9a8a76'; ctx.beginPath(); ctx.arc(p.x - 6, p.y - z - 8, 8, 0, Math.PI * 2); ctx.fill();
      });
    }

    // objective beacon
    if (!scenic && screenRef.current === 'playing') {
      const o = objective(g);
      if (o.scene === scene && dist(o.x, o.y, g.px, g.py) > 70) add(o.x, o.y, p => {
        const gr = ctx.createLinearGradient(0, p.y - 190, 0, p.y);
        gr.addColorStop(0, 'rgba(255,215,106,0)'); gr.addColorStop(1, 'rgba(255,215,106,.4)');
        ctx.fillStyle = gr; ctx.fillRect(p.x - 13, p.y - 190, 26, 190);
        ctx.fillStyle = '#ffd76a'; ctx.save(); ctx.translate(p.x, p.y - 150 + Math.sin(time * 3) * 7); ctx.rotate(Math.PI / 4); ctx.fillRect(-8, -8, 16, 16); ctx.restore();
      });
    }

    // player
    if (!scenic) add(g.px, g.py, p => {
      const hurt = g.hurtCd > 0.55;
      ctx.fillStyle = 'rgba(60,35,8,.45)'; ctx.beginPath(); ctx.ellipse(p.x, p.y + 4, 24 - g.z * 0.05, 9 - g.z * 0.02, 0, 0, Math.PI * 2); ctx.fill();
      const bob = g.moving && g.z === 0 ? Math.abs(Math.sin(g.walk)) * 4 : 0;
      const y = p.y - g.z - bob;
      const flip = Math.cos(g.face) < -0.15 ? -1 : 1;
      // lantern glow
      const gr = ctx.createRadialGradient(p.x + flip * 26, y - 34, 2, p.x + flip * 26, y - 34, scene === 'surface' ? 56 : 120);
      gr.addColorStop(0, 'rgba(255,200,100,.5)'); gr.addColorStop(1, 'rgba(255,200,100,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(p.x + flip * 26, y - 34, scene === 'surface' ? 56 : 120, 0, Math.PI * 2); ctx.fill();
      ctx.save(); ctx.translate(p.x, y); ctx.scale(flip, 1);
      const legSwing = g.moving ? Math.sin(g.walk) * 13 : 0;
      ctx.strokeStyle = '#5a4632'; ctx.lineWidth = 9; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, -30); ctx.lineTo(legSwing, g.z > 0 ? -8 : 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -30); ctx.lineTo(-legSwing, g.z > 0 ? -12 : 0); ctx.stroke();
      ctx.fillStyle = '#3a2810'; ctx.beginPath(); ctx.ellipse(legSwing + 3, 1, 8, 4, 0, 0, Math.PI * 2); ctx.ellipse(-legSwing + 3, 1, 8, 4, 0, 0, Math.PI * 2); ctx.fill();
      // backpack
      ctx.fillStyle = '#92600f'; ctx.fillRect(-24, -66, 15, 34);
      ctx.fillStyle = '#b45309'; ctx.fillRect(-24, -66, 15, 9);
      // body tunic
      ctx.fillStyle = hurt ? '#e05252' : '#0f766e';
      ctx.beginPath(); ctx.moveTo(-13, -30); ctx.lineTo(-11, -70); ctx.lineTo(13, -70); ctx.lineTo(15, -30); ctx.fill();
      ctx.fillStyle = '#f2b93b'; ctx.fillRect(-13, -44, 27, 6);
      ctx.fillStyle = '#fff3d6'; ctx.beginPath(); ctx.moveTo(-11, -70); ctx.lineTo(0, -56); ctx.lineTo(12, -70); ctx.fill();
      // arm + lantern
      ctx.strokeStyle = '#c98a5a'; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.moveTo(9, -64); ctx.lineTo(24, -44 + Math.sin(g.walk) * (g.moving ? 4 : 0)); ctx.stroke();
      ctx.fillStyle = '#3a2810'; ctx.fillRect(19, -44, 11, 15);
      ctx.fillStyle = '#ffd76a'; ctx.fillRect(21.5, -41, 6, 9);
      // shovel arm
      const digSwing = g.digAnim > 0.05 ? Math.sin(g.digAnim) * 0.85 : 0;
      ctx.save(); ctx.translate(-8, -64); ctx.rotate(0.5 + digSwing);
      ctx.strokeStyle = '#c98a5a'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-6, 22); ctx.stroke();
      ctx.strokeStyle = '#8a5a2a'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-6, 14); ctx.lineTo(-13, 52); ctx.stroke();
      ctx.fillStyle = '#b8c4cc'; ctx.beginPath(); ctx.moveTo(-21, 50); ctx.lineTo(-5, 50); ctx.lineTo(-8, 70); ctx.lineTo(-13, 76); ctx.lineTo(-18, 70); ctx.fill();
      ctx.restore();
      // head + hat
      ctx.fillStyle = hurt ? '#ffb0a0' : '#d99a63'; ctx.beginPath(); ctx.arc(1, -82, 13, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#2a1a0c'; ctx.beginPath(); ctx.arc(6, -84, 2.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e8c07c'; ctx.beginPath(); ctx.ellipse(1, -92, 23, 6.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#d9a95e'; ctx.beginPath(); ctx.ellipse(1, -96, 13, 9, 0, Math.PI, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#b45309'; ctx.fillRect(-12, -96, 26, 5);
      ctx.restore();
    });

    ents.sort((a, b) => a.depth - b.depth).forEach(e => e.fn());

    // particles
    for (const pt of g.particles) {
      if (pt.scene !== scene) continue;
      const p = toS(pt.x, pt.y);
      ctx.globalAlpha = Math.max(0, Math.min(1, pt.life / pt.max));
      ctx.fillStyle = pt.color; ctx.beginPath(); ctx.arc(p.x, p.y - pt.z, pt.size, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // floaters
    ctx.textAlign = 'center'; ctx.font = '700 19px Rajdhani, sans-serif';
    for (const f of g.floaters) {
      if (f.scene !== scene) continue;
      const p = toS(f.x, f.y);
      ctx.globalAlpha = Math.min(1, f.life);
      ctx.strokeStyle = 'rgba(30,18,6,.85)'; ctx.lineWidth = 4; ctx.strokeText(f.text, p.x, p.y - f.z);
      ctx.fillStyle = f.color; ctx.fillText(f.text, p.x, p.y - f.z);
    }
    ctx.globalAlpha = 1;

    // storm darkening + vignette
    if (dark > 0) { ctx.fillStyle = `rgba(70,42,18,${dark})`; ctx.fillRect(0, 0, W, H); }
    const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.42, W / 2, H / 2, Math.max(W, H) * 0.78);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, scene === 'surface' ? `rgba(60,30,5,${0.32 + dark})` : 'rgba(0,0,0,.72)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);

    // blowing sand streaks
    if (sandRef.current.length === 0) sandRef.current = Array.from({ length: 170 }, () => ({ x: Math.random() * 1600, y: Math.random() * 1000, s: 0.5 + Math.random(), l: 14 + Math.random() * 42 }));
    const count = Math.floor(170 * Math.min(1, storm));
    ctx.strokeStyle = scene === 'surface' ? 'rgba(255,226,170,.5)' : 'rgba(230,200,150,.28)';
    ctx.lineWidth = 1.6; ctx.beginPath();
    for (let i = 0; i < count; i++) {
      const s = sandRef.current[i];
      s.x += dt * (260 + storm * 520) * s.s; s.y += dt * 46 * s.s + Math.sin(time * 3 + i) * dt * 30;
      if (s.x > W + 60) { s.x = -60; s.y = Math.random() * H; }
      if (s.y > H + 20) s.y = -10;
      ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - s.l * (0.6 + storm), s.y - 3);
    }
    ctx.stroke();
  }, []);

  /* ---------- main loop ---------- */
  useEffect(() => {
    let raf = 0; let last = performance.now(); let hudT = 0;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const time = now / 1000;
      if (screenRef.current === 'start') camRef.current += dt * 0.045;
      if (screenRef.current === 'playing' && !puzzleRef.current && !clueRef.current && !journalRef.current) update(dt);
      draw(dt, time);
      hudT -= dt;
      if (hudT <= 0) {
        hudT = 0.09;
        const g = gRef.current; const o = objective(g);
        const dx = o.x - g.px, dy = o.y - g.py, a = camRef.current;
        const rx = dx * Math.cos(a) + dy * Math.sin(a), ry = (-dx * Math.sin(a) + dy * Math.cos(a)) * 0.82;
        const near = interactables(g).filter(i => dist(g.px, g.py, i.x, i.y) < 100).sort((x, y) => dist(g.px, g.py, x.x, x.y) - dist(g.px, g.py, y.x, y.y))[0];
        const dig = g.digs.find(d => d.id === g.digTarget);
        setHud({
          hp: Math.max(0, Math.round(g.hp)), coins: g.coins, relics: g.relics, timer: g.timer,
          objective: o.text, compass: Math.atan2(ry, rx) * 180 / Math.PI + 90,
          distM: Math.round(Math.hypot(dx, dy) / 12), location: g.location,
          prompt: near ? near.label : '', digPct: dig ? dig.prog / dig.need : -1, nearDig: !!dig,
        });
      }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [draw, update]);

  /* ---------- pointer: drag to rotate camera ---------- */
  const dragRef = useRef<{ id: number; x: number } | null>(null);
  const onCanvasDown = (e: React.PointerEvent) => { dragRef.current = { id: e.pointerId, x: e.clientX }; };
  const onCanvasMove = (e: React.PointerEvent) => {
    if (dragRef.current && dragRef.current.id === e.pointerId) {
      camRef.current += (e.clientX - dragRef.current.x) * 0.006;
      dragRef.current.x = e.clientX;
    }
  };
  const onCanvasUp = () => { dragRef.current = null; };

  /* ---------- joystick ---------- */
  const joyBaseRef = useRef<HTMLDivElement>(null);
  const joyPointer = useRef<number | null>(null);
  const joyMove = (e: React.PointerEvent) => {
    const base = joyBaseRef.current; if (!base) return;
    const r = base.getBoundingClientRect();
    let dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
    let dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
    const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; }
    joyRef.current = { x: dx, y: dy }; setJoyKnob({ x: dx * 30, y: dy * 30 });
  };

  const overlayOpen = !!puzzle || !!clue || journal;
  const stormPhase = hud.timer > 180 ? 'Calm skies' : hud.timer > 110 ? 'Wind rising' : hud.timer > 55 ? 'Storm closing in' : 'SANDSTORM!';

  return (
    <div data-safe-area-inset-root className="overflow-x-clip" style={{ boxSizing: 'border-box', paddingTop: 'var(--safe-area-inset-top)', height: '100dvh', background: '#1c1107' }}>
      <div className="relative h-full w-full overflow-hidden">
        <h1 className="sr-only">Beneath the Sand</h1>
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full touch-none-all"
          onPointerDown={onCanvasDown} onPointerMove={onCanvasMove} onPointerUp={onCanvasUp} onPointerCancel={onCanvasUp} />

        {/* ================= HUD ================= */}
        {(screen === 'playing' || screen === 'paused') && (
          <div className="pointer-events-none absolute inset-0 flex flex-col">
            <div className="flex flex-wrap items-start gap-2 p-2 sm:p-3">
              <div className="hud-chip flex items-center gap-2 rounded-xl px-3 py-1.5">
                {[0, 1, 2].map(i => (
                  <Sun key={i} size={21} className={i < hud.relics ? 'text-amber-300' : 'text-amber-100/30'} fill={i < hud.relics ? '#f2b93b' : 'none'} />
                ))}
                <span className="text-base font-bold text-amber-100">{hud.relics}/3</span>
              </div>
              <div className="hud-chip flex items-center gap-1.5 rounded-xl px-3 py-1.5">
                <Coins size={19} className="text-amber-300" /><span className="text-base font-bold text-amber-100">{hud.coins}</span>
              </div>
              <div className="hud-chip flex items-center gap-2 rounded-xl px-3 py-1.5">
                <Heart size={18} className={hud.hp <= 30 ? 'animate-pulse-soft text-red-400' : 'text-red-300'} fill="currentColor" />
                <div className="h-2.5 w-16 overflow-hidden rounded-full bg-black/50 sm:w-24">
                  <div className={`h-full rounded-full transition-all ${hud.hp <= 30 ? 'bg-red-500' : 'bg-emerald-400'}`} style={{ width: `${hud.hp}%` }} />
                </div>
                <span className="text-sm font-bold text-amber-100">{hud.hp}</span>
              </div>
              <div className={`hud-chip flex items-center gap-2 rounded-xl px-3 py-1.5 ${hud.timer <= 55 ? 'border-red-400/70' : ''}`}>
                <Wind size={18} className={hud.timer <= 55 ? 'animate-pulse-soft text-red-300' : 'text-amber-200'} />
                <div>
                  <div className="flex items-center gap-1.5 leading-none">
                    <Timer size={14} className="text-amber-200" />
                    <span className={`text-lg font-bold leading-none ${hud.timer <= 55 ? 'text-red-300' : 'text-amber-100'}`}>{fmt(hud.timer)}</span>
                    <span className="hidden text-xs font-semibold uppercase tracking-wide text-amber-200/80 sm:inline">{stormPhase}</span>
                  </div>
                  <div className="mt-1 h-1.5 w-28 overflow-hidden rounded-full bg-black/50 sm:w-36">
                    <div className={`h-full rounded-full ${hud.timer <= 55 ? 'bg-red-500' : hud.timer <= 110 ? 'bg-orange-400' : 'bg-amber-300'}`} style={{ width: `${Math.min(100, hud.timer / 300 * 100)}%` }} />
                  </div>
                </div>
              </div>
              <div className="pointer-events-auto ml-auto flex gap-2">
                <button aria-label="Journal" onClick={() => setJournal(true)} className="hud-chip rounded-xl p-2.5 text-amber-100 transition hover:bg-amber-900/80"><BookOpen size={19} /></button>
                <button aria-label={muted ? 'Unmute' : 'Mute'} onClick={() => setMuted(m => !m)} className="hud-chip rounded-xl p-2.5 text-amber-100 transition hover:bg-amber-900/80">{muted ? <VolumeX size={19} /> : <Volume2 size={19} />}</button>
                <button aria-label="Pause" onClick={() => setScreen(screen === 'paused' ? 'playing' : 'paused')} className="hud-chip rounded-xl p-2.5 text-amber-100 transition hover:bg-amber-900/80">{screen === 'paused' ? <Play size={19} /> : <Pause size={19} />}</button>
              </div>
            </div>

            <div className="flex justify-center px-3">
              <div className="hud-chip flex max-w-xl items-center gap-2.5 rounded-full py-1.5 pl-2 pr-4">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-400/20">
                  <Navigation size={18} className="text-amber-300 transition-transform duration-150" style={{ transform: `rotate(${hud.compass}deg)` }} fill="#f2b93b" />
                </span>
                <span className="text-sm font-semibold leading-tight text-amber-50 [overflow-wrap:anywhere] sm:text-base">{hud.objective}</span>
                <span className="shrink-0 text-xs font-bold text-amber-300">{hud.distM}m</span>
              </div>
            </div>

            <div className="mt-auto flex flex-col items-center gap-2 pb-3">
              {toast && (
                <div key={toast} className="animate-rise hud-chip flex items-center gap-2 rounded-full px-4 py-1.5 text-center">
                  <MapPin size={15} className="shrink-0 text-amber-300" />
                  <span className="text-sm font-semibold text-amber-50 [overflow-wrap:anywhere] sm:text-base">{toast}</span>
                </div>
              )}
              {hud.digPct >= 0 && (
                <div className="hud-chip w-56 rounded-xl px-3 py-2">
                  <div className="mb-1 flex items-center justify-center gap-1.5 text-sm font-bold text-amber-100"><Shovel size={15} /> Excavating…</div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-black/50"><div className="h-full bg-amber-300" style={{ width: `${hud.digPct * 100}%` }} /></div>
                </div>
              )}
              {screen === 'playing' && !overlayOpen && hud.prompt && !hud.nearDig && (
                <button onClick={doInteract} className="pointer-events-auto flex items-center gap-2 rounded-full bg-amber-400 px-5 py-2.5 text-base font-bold text-amber-950 shadow-lg shadow-black/40 transition hover:bg-amber-300">
                  <Hand size={18} /> {hud.prompt} <span className="hidden rounded bg-amber-950/20 px-1.5 text-xs sm:inline">F</span>
                </button>
              )}
              {screen === 'playing' && !overlayOpen && hud.nearDig && hud.digPct < 0.02 && (
                <div className="hud-chip flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-bold text-amber-100">
                  <Shovel size={16} className="text-amber-300" /> Hold <span className="rounded bg-amber-400/25 px-1.5">F</span> or the Dig button to excavate
                </div>
              )}
              <div className="hidden text-xs font-semibold tracking-wide text-amber-100/70 drop-shadow md:block">
                WASD move · drag to rotate camera · Space jump · Shift sprint · hold F/Q dig · F interact · J journal
              </div>
            </div>
          </div>
        )}

        {/* ================= mobile controls ================= */}
        {screen === 'playing' && !overlayOpen && (
          <>
            <div ref={joyBaseRef} className="touch-none-all absolute bottom-24 left-4 h-28 w-28 rounded-full border border-amber-200/40 bg-black/30 backdrop-blur-sm md:hidden"
              onPointerDown={e => { joyPointer.current = e.pointerId; (e.target as HTMLElement).setPointerCapture(e.pointerId); joyMove(e); }}
              onPointerMove={e => { if (joyPointer.current === e.pointerId) joyMove(e); }}
              onPointerUp={() => { joyPointer.current = null; joyRef.current = { x: 0, y: 0 }; setJoyKnob({ x: 0, y: 0 }); }}
              onPointerCancel={() => { joyPointer.current = null; joyRef.current = { x: 0, y: 0 }; setJoyKnob({ x: 0, y: 0 }); }}>
              <div className="absolute left-1/2 top-1/2 h-12 w-12 rounded-full bg-amber-300/85 shadow-lg" style={{ transform: `translate(calc(-50% + ${joyKnob.x}px), calc(-50% + ${joyKnob.y}px))` }} />
            </div>
            <div className="absolute bottom-24 right-4 flex items-end gap-2.5 md:hidden">
              <button aria-label="Jump" className="touch-none-all flex h-14 w-14 flex-col items-center justify-center rounded-full border border-amber-200/40 bg-black/40 text-amber-100 backdrop-blur-sm active:bg-amber-400/50"
                onPointerDown={e => { e.preventDefault(); doJump(); }}>
                <ArrowUp size={20} /><span className="text-[10px] font-bold">JUMP</span>
              </button>
              <button aria-label="Interact" className="touch-none-all flex h-14 w-14 flex-col items-center justify-center rounded-full border border-amber-200/40 bg-black/40 text-amber-100 backdrop-blur-sm active:bg-amber-400/50"
                onPointerDown={e => { e.preventDefault(); doInteract(); }}>
                <Hand size={20} /><span className="text-[10px] font-bold">USE</span>
              </button>
              <button aria-label="Dig" className="touch-none-all flex h-[4.5rem] w-[4.5rem] flex-col items-center justify-center rounded-full bg-amber-400 text-amber-950 shadow-lg shadow-black/40 active:bg-amber-300"
                onPointerDown={e => { e.preventDefault(); digBtnRef.current = true; }}
                onPointerUp={() => { digBtnRef.current = false; }} onPointerLeave={() => { digBtnRef.current = false; }} onPointerCancel={() => { digBtnRef.current = false; }}>
                <Shovel size={24} /><span className="text-[11px] font-bold">DIG</span>
              </button>
            </div>
          </>
        )}

        {/* ================= start screen ================= */}
        {screen === 'start' && (
          <div className="absolute inset-0 overflow-y-auto bg-gradient-to-b from-black/35 via-transparent to-black/60">
            <div className="mx-auto flex min-h-full w-full max-w-2xl flex-col items-center justify-center px-4 py-8 text-center">
              <div className="animate-rise w-full">
                <div className="mb-1 flex items-center justify-center gap-3 text-amber-200">
                  <span className="h-px w-10 bg-amber-300/60" /><Crown size={22} className="text-amber-300" /><span className="text-sm font-bold uppercase tracking-[0.35em]">Rise2King</span><span className="h-px w-10 bg-amber-300/60" />
                </div>
                <div className="font-display text-[clamp(2.4rem,9vw,4.6rem)] font-black leading-[1.02] text-amber-50 drop-shadow-[0_4px_18px_rgba(0,0,0,0.65)]">
                  BENEATH<br />THE SAND
                </div>
                <p className="mx-auto mt-3 max-w-lg text-base font-semibold leading-snug text-amber-50 drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)] sm:text-lg">
                  A buried civilization sleeps under the dunes. Dig through the ruins, wake the hidden chambers,
                  solve the ancient symbol puzzles and claim the Crown of Sand — before the next sandstorm buries everything again.
                </p>
                <button onClick={startGame} className="group mx-auto mt-5 flex items-center gap-2.5 rounded-full bg-gradient-to-b from-amber-300 to-amber-500 px-9 py-3.5 text-xl font-bold text-amber-950 shadow-[0_10px_30px_rgba(0,0,0,0.5)] transition hover:scale-[1.04] active:scale-95">
                  <Play size={24} fill="currentColor" /> Begin the Expedition
                </button>
                <div className="gold-frame mx-auto mt-6 grid max-w-xl grid-cols-2 gap-x-4 gap-y-2 rounded-2xl bg-[var(--panel)] p-4 text-left text-sm font-semibold text-amber-100/95 sm:grid-cols-3 sm:text-[15px]">
                  <span>🏃 WASD / joystick — move</span>
                  <span>🖱️ Drag — rotate camera</span>
                  <span>⛏️ Hold F / Q — dig mounds</span>
                  <span>✋ F / Use — interact</span>
                  <span>⬆ Space — jump traps</span>
                  <span>💨 Shift — sprint</span>
                  <span className="col-span-2 sm:col-span-3">☀ Find <b className="text-amber-300">3 Sun Relics</b>, open the temple seal, take the Crown. Relics &amp; shelter buy storm time.</span>
                </div>
                {scores.length > 0 && (
                  <div className="gold-frame mx-auto mt-4 max-w-xl rounded-2xl bg-[var(--panel)] p-4 text-left">
                    <div className="mb-2 flex items-center gap-2 font-display text-sm font-bold uppercase tracking-widest text-amber-300"><Trophy size={16} /> Past expeditions</div>
                    <ul className="space-y-1 text-sm font-semibold text-amber-100/90">
                      {scores.slice(0, 5).map(s => (
                        <li key={s.id} className="flex flex-wrap items-center gap-x-3">
                          <span className="text-amber-300">{s.value.rank ?? 'Explorer'}</span>
                          <span>{s.value.result}</span>
                          <span className="ml-auto text-amber-200/80">☀ {s.value.relics ?? 0}/3 · {s.value.coins ?? 0} coins · {fmt(s.value.timeLeft ?? 0)} left</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ================= pause ================= */}
        {screen === 'paused' && (
          <Overlay>
            <Panel title="Paused" icon={<Pause className="text-amber-300" />}>
              <p className="mb-4 text-center font-semibold text-amber-100/85">The wind holds its breath… for now. {fmt(hud.timer)} before the storm.</p>
              <MenuButton onClick={() => setScreen('playing')} primary><Play size={19} /> Resume</MenuButton>
              <MenuButton onClick={startGame}><RotateCcw size={18} /> Restart expedition</MenuButton>
              <MenuButton onClick={() => setMuted(m => !m)}>{muted ? <VolumeX size={18} /> : <Volume2 size={18} />} {muted ? 'Unmute sound' : 'Mute sound'}</MenuButton>
              <MenuButton onClick={toMenu}><Home size={18} /> Back to camp (menu)</MenuButton>
            </Panel>
          </Overlay>
        )}

        {/* ================= clue popup ================= */}
        {clue && screen === 'playing' && (
          <Overlay>
            <Panel title={clue.title} icon={<Sparkles className="text-amber-300" />}>
              <div className="animate-floaty py-2 text-center text-5xl tracking-[0.2em] text-amber-300">{clue.symbols}</div>
              <p className="mb-5 text-center text-lg font-semibold leading-snug text-amber-50">{clue.body}</p>
              <MenuButton onClick={() => setClue(null)} primary><Play size={18} /> Continue digging</MenuButton>
              <p className="mt-2 text-center text-xs font-semibold text-amber-200/60">Saved to your journal (J)</p>
            </Panel>
          </Overlay>
        )}

        {/* ================= journal ================= */}
        {journal && screen === 'playing' && (
          <Overlay>
            <Panel title="Explorer's Journal" icon={<BookOpen className="text-amber-300" />} onClose={() => setJournal(false)}>
              <div className="mb-3 flex items-center gap-2 rounded-xl bg-amber-400/10 px-3 py-2 text-sm font-bold text-amber-100">
                <Navigation size={15} className="shrink-0 text-amber-300" /> {hud.objective}
              </div>
              {gRef.current.clues.length === 0
                ? <p className="py-3 text-center font-semibold text-amber-100/80">No clues yet — dig the glowing mounds.</p>
                : <ul className="max-h-[46dvh] space-y-3 overflow-y-auto pr-1">
                    {gRef.current.clues.map(c => (
                      <li key={c.title} className="rounded-xl bg-black/30 p-3">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="font-display font-bold text-amber-200">{c.title}</span>
                          <span className="text-xl text-amber-300">{c.symbols}</span>
                        </div>
                        <p className="mt-1 font-medium leading-snug text-amber-50/90">{c.body}</p>
                      </li>
                    ))}
                  </ul>}
              <div className="mt-4"><MenuButton onClick={() => setJournal(false)} primary>Close journal</MenuButton></div>
            </Panel>
          </Overlay>
        )}

        {/* ================= puzzle ================= */}
        {puzzle && screen === 'playing' && (
          <PuzzlePanel kind={puzzle} hasTablet={!!gRef.current.flags.tablet} clues={gRef.current.clues}
            onClose={() => setPuzzle(null)} onSolved={() => puzzleSolved(puzzle)} onWrong={puzzleWrong} sfx={sfx} />
        )}

        {/* ================= win / game over ================= */}
        {(screen === 'win' || screen === 'gameover') && finalStats && (
          <Overlay>
            <Panel title={screen === 'win' ? 'Crown of Sand Claimed!' : 'Buried by the Storm'}
              icon={screen === 'win' ? <Crown className="text-amber-300" size={30} /> : <Skull className="text-red-300" size={30} />}>
              <p className="mb-4 text-center text-lg font-semibold leading-snug text-amber-50">
                {screen === 'win'
                  ? 'You rise from the Throne Chamber as the storm breaks over the dunes — the buried kingdom has a ruler once more.'
                  : 'The sand closes over the ruins, and the Crown sleeps on. Somewhere below, the chambers wait for the next explorer.'}
              </p>
              <div className="mb-2 text-center">
                <div className="text-xs font-bold uppercase tracking-[0.3em] text-amber-300/80">Your rank</div>
                <div className="font-display text-3xl font-black text-amber-300">{finalStats.rank}</div>
              </div>
              <div className="mb-5 grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
                <Stat label="Sun Relics" value={`${finalStats.relics}/3`} />
                <Stat label="Coins" value={String(finalStats.coins)} />
                <Stat label="Storm time left" value={fmt(finalStats.timeLeft)} />
                <Stat label="Expedition" value={fmt(finalStats.elapsed)} />
              </div>
              <MenuButton onClick={startGame} primary><RotateCcw size={18} /> Play again</MenuButton>
              <MenuButton onClick={toMenu}><Home size={18} /> Back to camp (menu)</MenuButton>
            </Panel>
          </Overlay>
        )}
      </div>
    </div>
  );
}

/* ============================== UI pieces ============================== */
function Overlay({ children }: { children: React.ReactNode }) {
  return (
    <div className="absolute inset-0 overflow-y-auto bg-black/55 backdrop-blur-[2px]">
      <div className="flex min-h-full items-center justify-center p-4">{children}</div>
    </div>
  );
}
function Panel({ title, icon, onClose, children }: { title: string; icon?: React.ReactNode; onClose?: () => void; children: React.ReactNode }) {
  return (
    <div className="gold-frame animate-rise relative w-full max-w-md rounded-3xl bg-[var(--panel)] p-5 sm:p-6">
      {onClose && <button aria-label="Close" onClick={onClose} className="absolute right-3 top-3 rounded-full bg-black/40 p-1.5 text-amber-100 transition hover:bg-black/70"><X size={17} /></button>}
      <div className="mb-3 flex items-center justify-center gap-2.5 text-center">
        {icon}
        <span className="font-display text-2xl font-black tracking-wide text-amber-50">{title}</span>
      </div>
      {children}
    </div>
  );
}
function MenuButton({ children, onClick, primary }: { children: React.ReactNode; onClick: () => void; primary?: boolean }) {
  return (
    <button onClick={onClick} className={`mb-2 flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-lg font-bold transition active:scale-95 ${primary ? 'bg-gradient-to-b from-amber-300 to-amber-500 text-amber-950 hover:brightness-110' : 'bg-amber-100/10 text-amber-50 hover:bg-amber-100/20'}`}>
      {children}
    </button>
  );
}
function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-black/30 px-2 py-2.5">
      <div className="text-xl font-bold leading-none text-amber-200">{value}</div>
      <div className="mt-1 text-[11px] font-bold uppercase tracking-wide text-amber-100/60">{label}</div>
    </div>
  );
}

/* ============================== puzzles ============================== */
function PuzzlePanel({ kind, hasTablet, clues, onClose, onSolved, onWrong, sfx }: {
  kind: 'order' | 'rings' | 'door'; hasTablet: boolean; clues: Clue[];
  onClose: () => void; onSolved: () => void; onWrong: (penalty: number) => void; sfx: (n: string) => void;
}) {
  const [input, setInput] = useState<string[]>([]);
  const [rings, setRings] = useState<number[]>([0, 0, 0]);
  const [msg, setMsg] = useState('');
  const [shakeKey, setShakeKey] = useState(0);

  const seq = kind === 'order' ? ORDER_SEQ : DOOR_SEQ;
  const penalty = kind === 'door' ? 15 : 10;

  const press = (id: string) => {
    sfx('stone');
    const next = [...input, id];
    if (seq[next.length - 1] !== id) {
      setInput([]); setShakeKey(k => k + 1);
      setMsg(`The stone grinds in protest — wrong symbol. The storm gains ${penalty} seconds!`);
      onWrong(penalty);
      return;
    }
    setInput(next); setMsg('');
    if (next.length === seq.length) window.setTimeout(onSolved, 420);
  };

  const checkRings = () => {
    if (rings.every((r, i) => r === RING_TARGET[i])) { sfx('stone'); window.setTimeout(onSolved, 350); }
    else {
      setShakeKey(k => k + 1);
      setMsg(`The rings shudder and reset their hum — that is not the wall pattern. −${penalty}s.`);
      onWrong(penalty);
    }
  };

  const titles = { order: 'The Four Symbol Stones', rings: 'The Ring Altar', door: 'Seal of the Throne Door' };
  const fragments = clues.filter(c => /Relic|Tablet/.test(c.title));

  return (
    <Overlay>
      <div key={shakeKey} className={shakeKey ? 'animate-[shake_.4s_ease]' : ''} style={shakeKey ? undefined : undefined}>
        <style>{`@keyframes shake{0%,100%{transform:none}25%{transform:translateX(-7px)}75%{transform:translateX(7px)}}`}</style>
        <Panel title={titles[kind]} icon={<Sparkles className="text-amber-300" />} onClose={onClose}>
          {kind === 'order' && (
            <p className="mb-4 text-center font-semibold leading-snug text-amber-100/90">
              {hasTablet
                ? <>Your tablet reads: <span className="text-amber-300">☀ Sun → ◉ Eye → ∿ Snake → ♛ Crown</span>. Press the stones in that order.</>
                : 'Four ancient stones. Somewhere on the surface, a buried tablet tells their order — or risk guessing. A wrong press costs 10 seconds.'}
            </p>
          )}
          {kind === 'door' && (
            <div className="mb-4 text-center font-semibold leading-snug text-amber-100/90">
              <p>The three Sun Relics blaze in their sockets. Now speak the seal — four symbols, in the order the fragments taught you. A wrong symbol costs 15 seconds.</p>
              {fragments.length > 0 && (
                <ul className="mt-2 space-y-1 text-left text-sm">
                  {fragments.map(c => <li key={c.title} className="rounded-lg bg-black/30 px-3 py-1.5"><b className="text-amber-300">{c.title}:</b> {c.body}</li>)}
                </ul>
              )}
            </div>
          )}
          {kind === 'rings' && (
            <p className="mb-4 text-center font-semibold leading-snug text-amber-100/90">
              The wall pattern above the altar reads <span className="text-lg text-amber-300">◉ Eye · ✺ Scarab · ☀ Sun</span>.
              Tap each ring to turn it, then seal the pattern. A wrong seal costs 10 seconds.
            </p>
          )}

          {kind !== 'rings' ? (
            <>
              <div className="mb-4 flex justify-center gap-2.5">
                {seq.map((_, i) => (
                  <div key={i} className={`flex h-14 w-14 items-center justify-center rounded-2xl border-2 text-3xl transition ${input[i] ? 'border-amber-300 bg-amber-400/25 text-amber-200' : 'border-amber-100/20 bg-black/30 text-amber-100/25'}`}>
                    {input[i] ? SYMS.find(s => s.id === input[i])!.glyph : '·'}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-4 gap-2.5">
                {SYMS.slice(0, 4).map(s => (
                  <button key={s.id} onClick={() => press(s.id)}
                    className="flex flex-col items-center rounded-2xl border border-amber-200/30 bg-gradient-to-b from-amber-100/15 to-black/30 px-1 py-3 text-amber-50 transition hover:border-amber-300 hover:bg-amber-400/25 active:scale-95">
                    <span className="text-4xl leading-none text-amber-300">{s.glyph}</span>
                    <span className="mt-1.5 text-xs font-bold uppercase tracking-wide">{s.id}</span>
                  </button>
                ))}
              </div>
            </>
          ) : (
            <>
              <div className="mb-2 flex items-start justify-center gap-3 sm:gap-5">
                {rings.map((r, i) => (
                  <div key={i} className="flex flex-col items-center">
                    <button aria-label={`Ring ${i + 1}: ${SYMS[r].id}. Tap to turn.`}
                      onClick={() => { sfx('stone'); setRings(prev => prev.map((v, j) => j === i ? (v + 1) % SYMS.length : v)); setMsg(''); }}
                      className={`flex items-center justify-center rounded-full border-4 transition active:scale-95 ${rings[i] === RING_TARGET[i] ? 'border-amber-300 bg-amber-400/20' : 'border-amber-100/25 bg-black/40 hover:border-amber-200/60'}`}
                      style={{ width: 92 - i * 8, height: 92 - i * 8 }}>
                      <span className="text-4xl text-amber-300">{SYMS[r].glyph}</span>
                    </button>
                    <span className="mt-1.5 text-sm font-bold uppercase tracking-wide text-amber-100">{SYMS[r].id}</span>
                    <span className="flex items-center gap-0.5 text-[11px] font-semibold text-amber-200/60"><FastForward size={11} className="rotate-90" /> tap to turn</span>
                  </div>
                ))}
              </div>
              <div className="mt-3">
                <MenuButton onClick={checkRings} primary>Seal the pattern</MenuButton>
              </div>
            </>
          )}

          {msg && <p className="mt-3 rounded-xl bg-red-500/15 px-3 py-2 text-center font-semibold leading-snug text-red-200">{msg}</p>}
          <button onClick={onClose} className="mt-3 w-full text-center text-sm font-bold text-amber-200/70 transition hover:text-amber-100">Step back from the {kind === 'door' ? 'door' : kind === 'rings' ? 'altar' : 'stones'}</button>
        </Panel>
      </div>
    </Overlay>
  );
}
