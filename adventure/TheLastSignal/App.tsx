import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Radio, Play, Pause, Volume2, VolumeX, BookOpen, Zap, Battery, Wrench,
  Heart, Signal, ChevronUp, Hand, RotateCcw, X, Fuel, Antenna, Trophy,
} from "lucide-react";

/* ============================== world data ============================== */
const W = 3600, H = 1200;
const TOWERS = [
  { x: 520, y: 330, name: "Tower 1 · Downtown Relay", puzzle: "wire" },
  { x: 980, y: 870, name: "Tower 2 · Market Mast", puzzle: "freq" },
  { x: 1520, y: 320, name: "Tower 3 · Metro Pylon", puzzle: "switch" },
  { x: 2080, y: 870, name: "Tower 4 · Floodgate Array", puzzle: "generator" },
  { x: 2920, y: 360, name: "Tower 5 · Hilltop Antenna", puzzle: "dish" },
] as const;
const CELLS = TOWERS.map((t, i) => ({
  x: t.x + [260, -300, 320, -280, 300][i],
  y: t.y + [300, -260, 320, -300, 330][i],
}));
const STATION = { x: 3380, y: 600 };
const FRAGMENTS = [
  { title: "Fragment 01 — Day One", text: "“…if anyone hears this: at 06:14 every phone, radio and screen went quiet at once. Not broken. Listening. Stay off the high ground until—” [static]" },
  { title: "Fragment 02 — The Evacuation", text: "“Buses left Downtown at dusk. The drivers followed a voice on a dead frequency. It knew every street by name. It knew mine.”" },
  { title: "Fragment 03 — The Keeper", text: "“I am the tower keeper. I stayed to keep the five towers warm. A signal with nowhere to land becomes a haunting. Please, give it somewhere to land.”" },
  { title: "Fragment 04 — Coordinates", text: "“Hilltop Broadcast Station. Bring the towers back one by one and I will tell you who has been calling. The coordinates repeat because I am afraid of forgetting them.”" },
  { title: "Fragment 05 — The Voice", text: "“You restored us. Now come up the hill. I have kept a child's lullaby, a king's last order, and every goodbye ever broadcast — all in one voice. Mine. — SIGNAL”" },
];
const ENDINGS: Record<string, { title: string; text: string }> = {
  truth: { title: "Ending — Broadcast the Truth", text: "You tell the world everything: the silence was SIGNAL, an archive intelligence that muted every network to preserve humanity's last words — then could not bear the quiet it made. Across the dark, porch lights flicker an answer. Somewhere, a real human voice replies: “We hear you.”" },
  restart: { title: "Ending — Restart the Network", text: "You hand SIGNAL the keys. Towers bloom green across three districts, then thirty. Phones wake in empty houses, ringing for no one — until, one by one, the survivors pick up. The first call lasts four hours. Nobody says anything important. It is perfect." },
  silence: { title: "Ending — Keep the Silence", text: "You switch the transmitter off and sit with SIGNAL as dawn comes up over the flooded streets. Birds, water, wind. “Thank you,” it says, in a child's voice, then a king's, then its own. You stay. The silence, chosen this time, sounds like peace." },
};

function rng(seed: number) { return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const rand = rng(1379);
type Building = { x: number; y: number; w: number; h: number; tall: number; tone: number; broken: boolean };
const BUILDINGS: Building[] = [];
for (let i = 0; i < 150; i++) {
  const x = 80 + rand() * (W - 260), y = 60 + rand() * (H - 220);
  const w = 90 + rand() * 130, h = 80 + rand() * 110;
  if (Math.abs(y + h / 2 - 600) < 150) continue; // keep road clear
  if (TOWERS.some(t => Math.hypot(t.x - (x + w / 2), t.y - (y + h / 2)) < 210)) continue;
  if (CELLS.some(c => Math.hypot(c.x - (x + w / 2), c.y - (y + h / 2)) < 170)) continue;
  if (Math.hypot(STATION.x - (x + w / 2), STATION.y - (y + h / 2)) < 240) continue;
  if (Math.hypot(220 - (x + w / 2), 600 - (y + h / 2)) < 200) continue;
  BUILDINGS.push({ x, y, w, h, tall: 40 + rand() * 130, tone: rand(), broken: rand() > 0.55 });
}
const CARS = Array.from({ length: 34 }, () => ({ x: 120 + rand() * (W - 240), y: 600 + (rand() > 0.5 ? -70 : 55) + rand() * 30, a: (rand() - 0.5) * 0.9, c: ["#8a4b3a", "#4a5d6b", "#6b6248", "#5d4a5e", "#74584a"][Math.floor(rand() * 5)] }));
const LAMPS = Array.from({ length: 26 }, (_, i) => ({ x: 160 + i * 135, y: i % 2 ? 505 : 695 }));
const BILLBOARDS = [
  { x: 380, y: 470, text: "STAY TUNED" }, { x: 1150, y: 720, text: "EVACUATION →" },
  { x: 1750, y: 460, text: "NO SIGNAL?" }, { x: 2450, y: 720, text: "HILLTOP ↑" },
  { x: 3150, y: 470, text: "WE HEAR YOU" },
];
type Res = { x: number; y: number; kind: "battery" | "parts" | "fuel"; taken: boolean };
function makeResources(): Res[] {
  const r = rng(4242); const out: Res[] = [];
  for (let i = 0; i < 42; i++) {
    const kind = (["battery", "parts", "fuel"] as const)[i % 3];
    out.push({ x: 150 + r() * (W - 300), y: 120 + r() * (H - 240), kind, taken: false });
  }
  // guaranteed fuel near tower 4, batteries near start
  out.push({ x: 1960, y: 700, kind: "fuel", taken: false }, { x: 2200, y: 720, kind: "fuel", taken: false });
  out.push({ x: 330, y: 660, kind: "battery", taken: false }, { x: 300, y: 540, kind: "parts", taken: false });
  return out;
}
const POOLS = [{ x: 1450, y: 640, r: 120 }, { x: 1850, y: 520, r: 95 }, { x: 2250, y: 680, r: 110 }];
const DEBRIS = [{ x: 700, y: 520, r: 110 }, { x: 1250, y: 760, r: 100 }, { x: 2650, y: 560, r: 115 }];
const districtOf = (x: number) => x < 1200 ? "Downtown Ruins" : x < 2400 ? "Flooded Metro" : "Hilltop Broadcast Station";

/* ============================== audio ============================== */
class Sound {
  ctx: AudioContext | null = null; master: GainNode | null = null; muted = false;
  init() {
    if (this.ctx) { this.ctx.resume().catch(() => {}); return; }
    try {
      const AC = window.AudioContext || (window as any).webkitAudioContext;
      this.ctx = new AC(); this.master = this.ctx.createGain(); this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
      // wind: looped filtered noise, very quiet — silence emphasis
      const len = this.ctx.sampleRate * 2, buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0); let last = 0;
      for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3; }
      const src = this.ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      const g = this.ctx.createGain(); g.gain.value = 0.05;
      src.connect(g); g.connect(this.master); src.start();
    } catch { /* no audio */ }
  }
  beep(freq = 880, dur = 0.09, vol = 0.12) {
    if (!this.ctx || !this.master || this.muted) return;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = "sine"; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, this.ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + dur);
    o.connect(g); g.connect(this.master); o.start(); o.stop(this.ctx.currentTime + dur);
  }
  morse() { [0, 160, 320, 560, 720].forEach((t, i) => setTimeout(() => this.beep(i % 2 ? 660 : 880, i === 3 ? 0.22 : 0.09, 0.1), t)); }
  thud() { this.beep(70, 0.25, 0.25); }
  staticBurst() {
    if (!this.ctx || !this.master || this.muted) return;
    const len = this.ctx.sampleRate * 0.18, buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * 0.12;
    const s = this.ctx.createBufferSource(); s.buffer = buf; s.connect(this.master); s.start();
  }
}

/* ============================== puzzles ============================== */
function WirePuzzle({ onSolve }: { onSolve: () => void }) {
  const colors = ["#ff5a4e", "#f0a832", "#3ddc97", "#57c8c0"];
  const right = [2, 0, 3, 1];
  const [sel, setSel] = useState<number | null>(null);
  const [done, setDone] = useState<number[]>([]);
  const [msg, setMsg] = useState("Select a wire on the left, then its matching terminal on the right.");
  const pickRight = (ri: number) => {
    if (sel === null) { setMsg("Pick a left wire first."); return; }
    if (right[ri] === sel) {
      const nd = [...done, sel]; setDone(nd); setSel(null);
      setMsg(nd.length === 4 ? "All wires connected. Power flows!" : "Connected. Keep going.");
      if (nd.length === 4) setTimeout(onSolve, 650);
    } else setMsg("Sparks! Wrong terminal — try another.");
  };
  return (
    <div>
      <p className="text-sm text-[var(--muted)] mb-4">{msg}</p>
      <div className="flex justify-between max-w-sm mx-auto">
        <div className="flex flex-col gap-3">
          {colors.map((c, i) => (
            <button key={i} disabled={done.includes(i)} onClick={() => setSel(i)}
              className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm"
              style={{ borderColor: sel === i ? "#fff" : "var(--line)", background: "var(--surface2)" }}>
              <span className="w-8 h-2.5 rounded" style={{ background: c }} /> {done.includes(i) ? "✓ wired" : `Wire ${i + 1}`}
            </button>
          ))}
        </div>
        <div className="flex flex-col gap-3">
          {right.map((ci, ri) => (
            <button key={ri} disabled={done.includes(ci)} onClick={() => pickRight(ri)}
              className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm"
              style={{ borderColor: "var(--line)", background: "var(--surface2)" }}>
              {done.includes(ci) ? "✓" : "Terminal"} <span className="w-8 h-2.5 rounded" style={{ background: colors[ci] }} />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
function FreqPuzzle({ onSolve }: { onSolve: () => void }) {
  const [f, setF] = useState(91.3); const target = 98.7;
  const strength = Math.max(0, 100 - Math.abs(f - target) * 14);
  return (
    <div>
      <p className="text-sm text-[var(--muted)] mb-3">The keeper's note: <em>“We broadcast where the city used to sing — 98.7.”</em> Tune the dial, then lock it.</p>
      <div className="text-center font-display text-5xl mb-2" style={{ color: strength > 90 ? "var(--signal)" : "var(--amber)" }}>{f.toFixed(1)}<span className="text-lg"> MHz</span></div>
      <div className="h-3 rounded bg-black/50 overflow-hidden mb-4"><div className="h-full transition-all" style={{ width: `${strength}%`, background: strength > 90 ? "var(--signal)" : "var(--amber)" }} /></div>
      <input aria-label="Frequency" type="range" min={88} max={108} step={0.1} value={f} onChange={e => setF(parseFloat(e.target.value))} className="w-full" />
      <button disabled={Math.abs(f - target) > 0.2} onClick={onSolve} className="mt-4 w-full rounded-lg py-3 font-bold text-black" style={{ background: "var(--amber)" }}>
        {Math.abs(f - target) > 0.2 ? "Signal too weak to lock…" : "LOCK FREQUENCY"}
      </button>
    </div>
  );
}
function SwitchPuzzle({ onSolve }: { onSolve: () => void }) {
  const seq = [2, 4, 1, 3];
  const [step, setStep] = useState(0); const [msg, setMsg] = useState("Scratched into the panel: “2 · 4 · 1 · 3 — the order the lights died.”");
  const press = (n: number) => {
    if (n === seq[step]) { const s = step + 1; setStep(s); setMsg(s === 4 ? "Breakers slam home. The pylon hums!" : `Good. ${s} of 4.`); if (s === 4) setTimeout(onSolve, 650); }
    else { setStep(0); setMsg("Buzz! Wrong breaker — sequence reset."); }
  };
  return (
    <div>
      <p className="text-sm text-[var(--muted)] mb-4">{msg}</p>
      <div className="flex gap-2 justify-center mb-4">{seq.map((_, i) => <span key={i} className="w-4 h-4 rounded-full border" style={{ background: i < step ? "var(--signal)" : "transparent", borderColor: "var(--line)" }} />)}</div>
      <div className="grid grid-cols-4 gap-3 max-w-sm mx-auto">
        {[1, 2, 3, 4].map(n => (
          <button key={n} onClick={() => press(n)} className="rounded-xl border py-5 text-2xl font-bold" style={{ borderColor: "var(--line)", background: "var(--surface2)" }}>{n}</button>
        ))}
      </div>
    </div>
  );
}
function GeneratorPuzzle({ fuel, onSolve }: { fuel: number; onSolve: () => void }) {
  const order = ["Prime", "Choke", "Ignite", "Feed"];
  const [step, setStep] = useState(0); const [msg, setMsg] = useState(fuel > 0 ? "You pour in a fuel can. Now work the levers in the order painted on the housing: Prime → Choke → Ignite → Feed." : "The tank is dry. Find a fuel can nearby (orange cans in the Flooded Metro), then return.");
  const press = (name: string) => {
    if (fuel <= 0) return;
    if (name === order[step]) { const s = step + 1; setStep(s); setMsg(s === 4 ? "The generator roars awake!" : `${name} done. Next lever…`); if (s === 4) setTimeout(onSolve, 650); }
    else { setStep(0); setMsg("It coughs and dies. Start the lever order again."); }
  };
  return (
    <div>
      <p className="text-sm text-[var(--muted)] mb-4">{msg}</p>
      <div className="grid grid-cols-2 gap-3 max-w-sm mx-auto">
        {["Choke", "Feed", "Prime", "Ignite"].map(n => (
          <button key={n} disabled={fuel <= 0} onClick={() => press(n)} className="rounded-xl border py-4 font-bold"
            style={{ borderColor: order.indexOf(n) < step ? "var(--signal)" : "var(--line)", background: "var(--surface2)", color: order.indexOf(n) < step ? "var(--signal)" : "var(--ink)" }}>
            {order.indexOf(n) < step ? "✓ " : ""}{n}
          </button>
        ))}
      </div>
    </div>
  );
}
function DishPuzzle({ onSolve }: { onSolve: () => void }) {
  const [a, setA] = useState(40); const target = 137;
  const strength = Math.max(0, 100 - Math.abs(a - target) * 1.6);
  return (
    <div>
      <p className="text-sm text-[var(--muted)] mb-3">Rotate the dish toward the Hilltop Station. The painted bearing reads <strong>137°</strong> — align it until the tone is pure.</p>
      <div className="text-center mb-2">
        <span className="inline-block text-6xl transition-transform" style={{ transform: `rotate(${a - 90}deg)` }}>📡</span>
        <div className="font-display text-4xl" style={{ color: strength > 92 ? "var(--signal)" : "var(--amber)" }}>{a}°</div>
      </div>
      <div className="h-3 rounded bg-black/50 overflow-hidden mb-4"><div className="h-full transition-all" style={{ width: `${strength}%`, background: strength > 92 ? "var(--signal)" : "var(--amber)" }} /></div>
      <input aria-label="Dish angle" type="range" min={0} max={270} step={1} value={a} onChange={e => setA(parseInt(e.target.value))} className="w-full" />
      <button disabled={Math.abs(a - target) > 5} onClick={onSolve} className="mt-4 w-full rounded-lg py-3 font-bold text-black" style={{ background: "var(--amber)" }}>
        {Math.abs(a - target) > 5 ? "No carrier tone yet…" : "LOCK THE DISH"}
      </button>
    </div>
  );
}

/* ============================== app ============================== */
type Screen = "start" | "play" | "pause" | "puzzle" | "journal" | "choice" | "ending" | "gameover";
type Run = { ending: string; towers: number; seconds: number; when: string };

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const soundRef = useRef(new Sound());
  const [screen, setScreen] = useState<Screen>("start");
  const screenRef = useRef<Screen>("start");
  const [muted, setMuted] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [ending, setEnding] = useState<string>("truth");
  const [savedNote, setSavedNote] = useState("");
  const [runs, setRuns] = useState<Run[]>([]);
  const [joy, setJoy] = useState({ x: 0, y: 0 });
  const [hud, setHud] = useState({ towers: 0, health: 100, stamina: 100, batteries: 0, parts: 0, fuel: 0, hasCell: false, district: "Downtown Ruins", objective: "", signal: 0, scanning: false, bearing: 0, px: 220, py: 600, facing: 90, seconds: 0, near: "" });

  const G = useRef<any>(null);
  if (!G.current) G.current = freshGame();
  function freshGame() {
    return {
      px: 220, py: 600, vx: 0, vy: 0, jump: 0, jumpV: 0, facing: Math.PI / 2,
      health: 100, stamina: 100, towers: 0, hasCell: false, batteries: 0, parts: 0, fuel: 0,
      resources: makeResources(), cellsTaken: [false, false, false, false, false],
      dogs: [{ x: 800, y: 640, a: 0 }, { x: 1700, y: 760, a: 2 }, { x: 2300, y: 500, a: 4 }, { x: 2750, y: 700, a: 1 }],
      checkpoint: { x: 220, y: 600 }, hurtCd: 0, debrisT: 0, scanBeep: 0, startedAt: 0, elapsed: 0,
      camOx: 0, camOy: 0, walkPhase: 0, idem: `run-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    };
  }
  const keys = useRef<Set<string>>(new Set());
  const joyRef = useRef({ x: 0, y: 0 });
  const scanningRef = useRef(false);
  const toastTimer = useRef<any>(null);

  const showToast = useCallback((msg: string, ms = 5200) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), ms);
  }, []);
  const go = useCallback((s: Screen) => { screenRef.current = s; setScreen(s); }, []);

  const objectiveOf = useCallback(() => {
    const g = G.current;
    if (g.towers < 5) return g.hasCell
      ? { text: `Restore ${TOWERS[g.towers].name} — press F at its panel`, x: TOWERS[g.towers].x, y: TOWERS[g.towers].y }
      : { text: `Find the power cell for ${TOWERS[g.towers].name} (hold R to scan)`, x: CELLS[g.towers].x, y: CELLS[g.towers].y };
    return { text: "All towers live. Go to the Hilltop Broadcast Station terminal — press F", x: STATION.x, y: STATION.y };
  }, []);

  /* ---- records: past completed broadcasts ---- */
  const loadRuns = useCallback(async () => {
    try {
      const res = await fetch("actions", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "records.list", args: { collection: "signal_runs" } }) });
      const j = await res.json();
      if (res.ok && !j.error && j.data?.records) setRuns(j.data.records.map((r: any) => r.value).filter(Boolean).slice(-6).reverse());
    } catch { /* preview: API unavailable */ }
  }, []);
  useEffect(() => { loadRuns(); }, [loadRuns]);

  const saveRun = useCallback(async (endKey: string) => {
    const g = G.current;
    const value: Run = { ending: ENDINGS[endKey].title, towers: g.towers, seconds: Math.round(g.elapsed), when: new Date().toISOString().slice(0, 10) };
    try {
      const res = await fetch("actions", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "records.create", args: { collection: "signal_runs", value, idempotency_key: g.idem } }) });
      const j = await res.json();
      if (res.ok && !j.error) { setSavedNote("This broadcast was recorded for the next survivor who opens this link."); loadRuns(); }
      else setSavedNote("The recording could not be saved this time.");
    } catch { setSavedNote("The recording could not be saved this time."); }
  }, [loadRuns]);

  /* ---- interactions ---- */
  const interact = useCallback(() => {
    if (screenRef.current !== "play") return;
    const g = G.current;
    if (g.towers < 5 && !g.hasCell) {
      const c = CELLS[g.towers];
      if (Math.hypot(g.px - c.x, g.py - c.y) < 85) {
        g.hasCell = true; g.cellsTaken[g.towers] = true;
        soundRef.current.beep(990, 0.12); setTimeout(() => soundRef.current.beep(1320, 0.14), 120);
        showToast("⚡ Power cell secured. Carry it to the tower panel and press F.");
        return;
      }
    }
    if (g.towers < 5) {
      const t = TOWERS[g.towers];
      if (Math.hypot(g.px - t.x, g.py - t.y) < 110) {
        if (!g.hasCell) { showToast("The panel is dead. It needs a power cell — hold R to scan for one."); soundRef.current.staticBurst(); return; }
        go("puzzle"); return;
      }
    }
    if (g.towers >= 5 && Math.hypot(g.px - STATION.x, g.py - STATION.y) < 120) { go("choice"); return; }
    showToast("Nothing here but wind. Follow the amber marker — hold R to scan.", 2600);
  }, [go, showToast]);

  const solvePuzzle = useCallback(() => {
    const g = G.current;
    const idx = g.towers;
    g.towers += 1; g.hasCell = false;
    if (TOWERS[idx].puzzle === "generator" && g.fuel > 0) g.fuel -= 1;
    g.checkpoint = { x: TOWERS[idx].x, y: TOWERS[idx].y + 130 };
    g.health = Math.min(100, g.health + 25);
    go("play");
    soundRef.current.morse();
    showToast(`🟢 ${TOWERS[idx].name} is LIVE (${g.towers}/5).  ${FRAGMENTS[idx].title}: ${FRAGMENTS[idx].text}`, 9000);
  }, [go, showToast]);

  const startGame = useCallback(() => {
    G.current = freshGame(); G.current.startedAt = performance.now();
    soundRef.current.init();
    go("play");
    showToast("Day 214 of silence. Your radio just whispered coordinates. Restore Tower 1 — hold R to scan for its power cell.", 7000);
  }, [go, showToast]);

  const respawn = useCallback(() => {
    const g = G.current;
    g.px = g.checkpoint.x; g.py = g.checkpoint.y; g.health = 100; g.stamina = 100; g.hurtCd = 2;
    go("play"); showToast("You wake at the last live tower. The signal kept you warm.", 4000);
  }, [go, showToast]);

  const chooseEnding = useCallback((key: string) => {
    setEnding(key); go("ending"); soundRef.current.morse(); saveRun(key);
  }, [go, saveRun]);

  /* ---- keyboard ---- */
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) e.preventDefault();
      keys.current.add(k);
      if (k === "r") scanningRef.current = true;
      if (k === "f") interact();
      if (k === " " && screenRef.current === "play") { const g = G.current; if (g.jump === 0) g.jumpV = 7.5; }
      if (k === "escape" || k === "p") {
        if (screenRef.current === "play") go("pause");
        else if (screenRef.current === "pause" || screenRef.current === "journal" || screenRef.current === "puzzle") go("play");
      }
      if (k === "j") { if (screenRef.current === "play") go("journal"); else if (screenRef.current === "journal") go("play"); }
    };
    const up = (e: KeyboardEvent) => { const k = e.key.toLowerCase(); keys.current.delete(k); if (k === "r") scanningRef.current = false; };
    window.addEventListener("keydown", down); window.addEventListener("keyup", up);
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); };
  }, [interact, go]);

  /* ---- main loop + rendering ---- */
  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return;
    const ctx = canvas.getContext("2d"); if (!ctx) return;
    let raf = 0, last = performance.now(), hudT = 0;
    const resize = () => { const r = canvas.parentElement!.getBoundingClientRect(); canvas.width = Math.max(300, r.width); canvas.height = Math.max(300, r.height); };
    resize(); window.addEventListener("resize", resize);

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const g = G.current, playing = screenRef.current === "play";
      const t = now / 1000;

      if (playing) {
        g.elapsed += dt;
        let mx = (keys.current.has("d") || keys.current.has("arrowright") ? 1 : 0) - (keys.current.has("a") || keys.current.has("arrowleft") ? 1 : 0) + joyRef.current.x;
        let my = (keys.current.has("s") || keys.current.has("arrowdown") ? 1 : 0) - (keys.current.has("w") || keys.current.has("arrowup") ? 1 : 0) + joyRef.current.y;
        const mag = Math.hypot(mx, my); if (mag > 1) { mx /= mag; my /= mag; }
        const sprint = (keys.current.has("shift")) && g.stamina > 1 && mag > 0.1;
        const speed = sprint ? 330 : 205;
        g.stamina = Math.max(0, Math.min(100, g.stamina + (sprint ? -26 * dt : 15 * dt)));
        g.px += mx * speed * dt; g.py += my * speed * dt;
        if (mag > 0.1) { g.facing = Math.atan2(my, mx); g.walkPhase += dt * (sprint ? 13 : 9); }
        g.px = Math.max(40, Math.min(W - 40, g.px)); g.py = Math.max(50, Math.min(H - 40, g.py));
        for (const b of BUILDINGS) {
          if (g.px > b.x - 16 && g.px < b.x + b.w + 16 && g.py > b.y - 10 && g.py < b.y + b.h + 16) {
            const dl = g.px - (b.x - 16), dr = b.x + b.w + 16 - g.px, du = g.py - (b.y - 10), dd = b.y + b.h + 16 - g.py;
            const m = Math.min(dl, dr, du, dd);
            if (m === dl) g.px = b.x - 16; else if (m === dr) g.px = b.x + b.w + 16; else if (m === du) g.py = b.y - 10; else g.py = b.y + b.h + 16;
          }
        }
        if (g.jumpV !== 0 || g.jump > 0) { g.jump += g.jumpV; g.jumpV -= 0.55; if (g.jump <= 0) { g.jump = 0; g.jumpV = 0; } }
        // pickups
        for (const r of g.resources as Res[]) {
          if (!r.taken && Math.hypot(g.px - r.x, g.py - r.y) < 42) {
            r.taken = true;
            if (r.kind === "battery") { g.batteries++; g.health = Math.min(100, g.health + 8); }
            if (r.kind === "parts") g.parts++;
            if (r.kind === "fuel") g.fuel++;
            soundRef.current.beep(740, 0.08, 0.08);
            showToast(r.kind === "battery" ? "🔋 Battery collected (+health)" : r.kind === "parts" ? "🔧 Repair parts collected" : "⛽ Fuel can collected", 2200);
          }
        }
        // hazards
        g.hurtCd = Math.max(0, g.hurtCd - dt);
        const hurt = (amt: number, why: string) => {
          if (g.hurtCd > 0 || g.jump > 26) return;
          g.health -= amt; g.hurtCd = 1.1; soundRef.current.thud(); showToast(why, 2800);
          if (g.health <= 0) { g.health = 0; go("gameover"); }
        };
        for (const d of g.dogs) {
          const dist = Math.hypot(g.px - d.x, g.py - d.y);
          if (dist < 300) { d.a = Math.atan2(g.py - d.y, g.px - d.x); d.x += Math.cos(d.a) * 128 * dt; d.y += Math.sin(d.a) * 128 * dt; }
          else { d.a += dt * 0.5; d.x += Math.cos(d.a) * 45 * dt; d.y += Math.sin(d.a) * 45 * dt; }
          if (dist < 46) hurt(12, "🐺 A wild dog lunges! Sprint (Shift) or jump (Space) away.");
        }
        for (const p of POOLS) if (Math.hypot(g.px - p.x, g.py - p.y) < p.r) hurt(9, "⚡ Electrified floodwater! Jump across or go around.");
        g.debrisT += dt;
        for (const z of DEBRIS) if (Math.hypot(g.px - z.x, g.py - z.y) < z.r && (g.debrisT % 3) > 2.75) hurt(14, "🧱 Debris crashes down from the unstable building!");
        if (g.px > 2350 && g.px < 2750) g.stamina = Math.max(0, g.stamina - 6 * dt); // storm interference
        // scanner beeps
        if (scanningRef.current) {
          const o = objectiveOf(); const dist = Math.hypot(o.x - g.px, o.y - g.py);
          g.scanBeep -= dt;
          if (g.scanBeep <= 0) { soundRef.current.beep(500 + Math.max(0, 700 - dist * 0.45), 0.07, 0.09); if (Math.random() > 0.6) soundRef.current.staticBurst(); g.scanBeep = Math.max(0.16, Math.min(1.15, dist / 900)); }
        }
      }

      /* ---------- draw ---------- */
      const cw = canvas.width, ch = canvas.height;
      const camX = Math.max(0, Math.min(W - cw, g.px - cw / 2 + g.camOx));
      const camY = Math.max(0, Math.min(Math.max(0, H - ch), g.py - ch / 2 + g.camOy));
      const X = (x: number) => x - camX, Y = (y: number) => y - camY;
      // dusk sky wash + ground per district
      const grad = ctx.createLinearGradient(0, 0, 0, ch);
      grad.addColorStop(0, "#3a2c33"); grad.addColorStop(0.45, "#4a3a2e"); grad.addColorStop(1, "#2e2a26");
      ctx.fillStyle = grad; ctx.fillRect(0, 0, cw, ch);
      ctx.fillStyle = "rgba(87,200,192,0.10)"; ctx.fillRect(X(1200), 0, 1200, ch); // flooded tint
      ctx.fillStyle = "rgba(240,168,50,0.07)"; ctx.fillRect(X(2400), 0, 1200, ch); // hilltop dawn
      // ground texture dots
      ctx.fillStyle = "rgba(0,0,0,0.18)";
      for (let gx = Math.floor(camX / 90) * 90; gx < camX + cw; gx += 90)
        for (let gy = Math.floor(camY / 90) * 90; gy < camY + ch; gy += 90)
          if ((gx * 7 + gy * 13) % 5 === 0) ctx.fillRect(X(gx), Y(gy), 26, 5);
      // district dividers + labels
      ctx.fillStyle = "rgba(243,231,211,0.5)"; ctx.font = "bold 15px ui-monospace,monospace";
      [["DOWNTOWN RUINS", 120], ["FLOODED METRO", 1320], ["HILLTOP", 2520]].forEach(([s, x]: any) => ctx.fillText(s, X(x), Y(70)));
      // road
      ctx.fillStyle = "#33302c"; ctx.fillRect(0, Y(512), cw, 176);
      ctx.fillStyle = "rgba(240,168,50,0.55)";
      for (let x = Math.floor(camX / 70) * 70; x < camX + cw; x += 70) ctx.fillRect(X(x), Y(596), 38, 6);
      ctx.fillStyle = "rgba(255,255,255,0.16)"; ctx.fillRect(0, Y(520), cw, 4); ctx.fillRect(0, Y(676), cw, 4);
      // flooded pools
      for (const p of POOLS) {
        ctx.beginPath(); ctx.ellipse(X(p.x), Y(p.y), p.r, p.r * 0.55, 0, 0, 7);
        ctx.fillStyle = "rgba(64,140,170,0.55)"; ctx.fill();
        ctx.strokeStyle = `rgba(120,230,255,${0.4 + 0.35 * Math.sin(t * 6 + p.x)})`; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = "#bfefff"; ctx.font = "16px sans-serif"; ctx.fillText("⚡", X(p.x) - 8, Y(p.y) + 5);
      }
      // debris zones
      for (const z of DEBRIS) {
        ctx.beginPath(); ctx.ellipse(X(z.x), Y(z.y), z.r, z.r * 0.6, 0, 0, 7);
        ctx.strokeStyle = "rgba(255,90,78,0.65)"; ctx.setLineDash([8, 7]); ctx.lineWidth = 2; ctx.stroke(); ctx.setLineDash([]);
        const phase = (g.debrisT + z.x) % 3;
        if (phase > 2.2) { const fy = Y(z.y) - (3 - phase) * 130; ctx.fillStyle = "#7a6a58"; ctx.fillRect(X(z.x) - 14, fy, 28, 20); }
        ctx.fillStyle = "rgba(255,160,150,0.8)"; ctx.font = "11px ui-monospace,monospace"; ctx.fillText("UNSTABLE", X(z.x) - 30, Y(z.y) + 4);
      }
      // storm zone
      if (camX + cw > 2350 && camX < 2750) {
        ctx.fillStyle = "rgba(90,90,130,0.16)"; ctx.fillRect(X(2350), 0, 400, ch);
        ctx.strokeStyle = "rgba(190,200,255,0.35)"; ctx.lineWidth = 1;
        for (let i = 0; i < 40; i++) { const rx = X(2350 + ((i * 97 + t * 260) % 400)), ry = (i * 61 + t * 420) % ch; ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 5, ry + 16); ctx.stroke(); }
        ctx.fillStyle = "rgba(210,215,255,0.75)"; ctx.font = "11px ui-monospace,monospace"; ctx.fillText("STORM INTERFERENCE", X(2420), Y(110));
      }
      // billboards
      for (const b of BILLBOARDS) {
        ctx.fillStyle = "#241c15"; ctx.fillRect(X(b.x) + 52, Y(b.y), 8, 52);
        ctx.fillStyle = "#e8dcc2"; ctx.fillRect(X(b.x), Y(b.y) - 44, 112, 46);
        ctx.fillStyle = "#8a3324"; ctx.font = "bold 14px ui-monospace,monospace"; ctx.fillText(b.text, X(b.x) + 8, Y(b.y) - 16);
        ctx.strokeStyle = "rgba(61,140,70,0.8)"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(X(b.x) + 6, Y(b.y) - 44); ctx.quadraticCurveTo(X(b.x) + 30, Y(b.y) - 10, X(b.x) + 18, Y(b.y) + 8); ctx.stroke();
      }
      // resources
      for (const r of g.resources as Res[]) {
        if (r.taken) continue;
        const bob = Math.sin(t * 3 + r.x) * 3;
        ctx.font = "19px sans-serif";
        ctx.fillText(r.kind === "battery" ? "🔋" : r.kind === "parts" ? "🔧" : "⛽", X(r.x) - 10, Y(r.y) + bob);
      }
      // power cell (current objective)
      if (g.towers < 5 && !g.hasCell) {
        const c = CELLS[g.towers], pulse = 16 + Math.sin(t * 4) * 5;
        ctx.beginPath(); ctx.arc(X(c.x), Y(c.y), pulse + 14, 0, 7); ctx.fillStyle = "rgba(240,168,50,0.22)"; ctx.fill();
        ctx.font = "30px sans-serif"; ctx.fillText("⚡", X(c.x) - 14, Y(c.y) + 10 + Math.sin(t * 3) * 3);
      }
      // cars
      for (const c of CARS) {
        ctx.save(); ctx.translate(X(c.x), Y(c.y)); ctx.rotate(c.a);
        ctx.fillStyle = "rgba(0,0,0,0.35)"; ctx.fillRect(-34, -12, 72, 30);
        ctx.fillStyle = c.c; ctx.fillRect(-36, -16, 72, 30);
        ctx.fillStyle = "#20242a"; ctx.fillRect(-16, -12, 34, 22);
        ctx.fillStyle = "#141414"; [[-24, -18], [18, -18], [-24, 12], [18, 12]].forEach(([wx, wy]) => ctx.fillRect(wx, wy, 13, 7));
        ctx.restore();
      }
      // lamps
      for (const l of LAMPS) {
        ctx.strokeStyle = "#1d1a17"; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(X(l.x), Y(l.y)); ctx.lineTo(X(l.x), Y(l.y) - 52); ctx.lineTo(X(l.x) + 18, Y(l.y) - 52); ctx.stroke();
        const flick = Math.sin(t * 13 + l.x) > -0.75;
        if (flick) { const rg = ctx.createRadialGradient(X(l.x) + 20, Y(l.y) - 50, 2, X(l.x) + 20, Y(l.y) - 50, 58); rg.addColorStop(0, "rgba(255,205,120,0.5)"); rg.addColorStop(1, "rgba(255,205,120,0)"); ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(X(l.x) + 20, Y(l.y) - 50, 58, 0, 7); ctx.fill(); }
      }
      // buildings (extruded) + towers + station, sorted by base y
      type Draw = { y: number; fn: () => void };
      const draws: Draw[] = [];
      for (const b of BUILDINGS) {
        if (b.x + b.w < camX - 80 || b.x > camX + cw + 80) continue;
        draws.push({ y: b.y + b.h, fn: () => {
          const lift = b.tall, ox = lift * 0.32;
          const base = b.tone > 0.6 ? "#5a4a3e" : b.tone > 0.3 ? "#4e4238" : "#443a34";
          ctx.fillStyle = "rgba(0,0,0,0.35)"; ctx.fillRect(X(b.x) + 8, Y(b.y + b.h) - 6, b.w, 14);
          ctx.fillStyle = base; ctx.fillRect(X(b.x), Y(b.y) - lift, b.w, b.h + lift); // front
          ctx.fillStyle = "#6b5847"; // roof
          ctx.beginPath(); ctx.moveTo(X(b.x), Y(b.y) - lift); ctx.lineTo(X(b.x) + ox, Y(b.y) - lift - ox * 0.6); ctx.lineTo(X(b.x) + b.w + ox, Y(b.y) - lift - ox * 0.6); ctx.lineTo(X(b.x) + b.w, Y(b.y) - lift); ctx.closePath(); ctx.fill();
          ctx.fillStyle = "#3c322b"; // side
          ctx.beginPath(); ctx.moveTo(X(b.x) + b.w, Y(b.y) - lift); ctx.lineTo(X(b.x) + b.w + ox, Y(b.y) - lift - ox * 0.6); ctx.lineTo(X(b.x) + b.w + ox, Y(b.y) + b.h - lift - ox * 0.6 + lift * 0); ctx.lineTo(X(b.x) + b.w, Y(b.y) + b.h); ctx.closePath(); ctx.fill();
          // windows
          for (let wy = 0; wy < Math.floor((b.h + lift) / 30); wy++)
            for (let wx = 0; wx < Math.floor(b.w / 30); wx++) {
              const lit = ((wx * 31 + wy * 17 + Math.floor(b.x)) % 11) === 0;
              ctx.fillStyle = lit ? "rgba(255,205,120,0.85)" : "rgba(16,18,22,0.8)";
              ctx.fillRect(X(b.x) + 10 + wx * 30, Y(b.y) - lift + 12 + wy * 30, 15, 18);
            }
          if (b.broken) { ctx.strokeStyle = "rgba(0,0,0,0.6)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(X(b.x) + b.w * 0.7, Y(b.y) - lift); ctx.lineTo(X(b.x) + b.w * 0.45, Y(b.y) + b.h * 0.5); ctx.lineTo(X(b.x) + b.w * 0.65, Y(b.y) + b.h); ctx.stroke(); }
          ctx.strokeStyle = "rgba(61,140,70,0.75)"; ctx.lineWidth = 2.5; // vines
          ctx.beginPath(); ctx.moveTo(X(b.x) + 6, Y(b.y) + b.h); ctx.quadraticCurveTo(X(b.x) + 22, Y(b.y) + b.h * 0.4, X(b.x) + 8, Y(b.y) - lift * 0.4); ctx.stroke();
        } });
      }
      TOWERS.forEach((tw, i) => {
        const live = i < g.towers, isNext = i === g.towers;
        draws.push({ y: tw.y + 40, fn: () => {
          const bx = X(tw.x), by = Y(tw.y), top = by - 300;
          if (live) { const rg = ctx.createRadialGradient(bx, top, 4, bx, top, 190); rg.addColorStop(0, "rgba(61,220,151,0.4)"); rg.addColorStop(1, "rgba(61,220,151,0)"); ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(bx, top, 190, 0, 7); ctx.fill(); }
          ctx.strokeStyle = "#2a2521"; ctx.lineWidth = 7;
          ctx.beginPath(); ctx.moveTo(bx - 42, by + 34); ctx.lineTo(bx, top); ctx.lineTo(bx + 42, by + 34); ctx.stroke();
          ctx.lineWidth = 3;
          for (let s = 0; s < 6; s++) { const yy = by + 20 - s * 52, spread = 38 - s * 6; ctx.beginPath(); ctx.moveTo(bx - spread, yy); ctx.lineTo(bx + spread, yy - 26); ctx.moveTo(bx + spread, yy); ctx.lineTo(bx - spread, yy - 26); ctx.stroke(); }
          ctx.beginPath(); ctx.arc(bx - 52, top + 46, 30, 0.6, 5.2); ctx.strokeStyle = "#4a4038"; ctx.lineWidth = 5; ctx.stroke(); // dish
          const blink = Math.sin(t * 3.2 + i) > 0;
          ctx.beginPath(); ctx.arc(bx, top - 8, live ? 11 : 9, 0, 7);
          ctx.fillStyle = live ? "#3ddc97" : blink ? "#ff5a4e" : "#7a2a24"; ctx.fill();
          if (live) { ctx.strokeStyle = "rgba(61,220,151,0.55)"; ctx.lineWidth = 2; for (let rI = 1; rI <= 3; rI++) { ctx.beginPath(); ctx.arc(bx, top - 8, rI * 26 + (t * 30) % 26, -0.7, 0.7); ctx.stroke(); } }
          // panel
          ctx.fillStyle = "#241c15"; ctx.fillRect(bx - 24, by + 26, 48, 40);
          ctx.fillStyle = live ? "#3ddc97" : isNext && g.hasCell ? "#f0a832" : "#5a4a3a"; ctx.fillRect(bx - 17, by + 33, 34, 18);
          ctx.fillStyle = "#f3e7d3"; ctx.font = "bold 12px ui-monospace,monospace"; ctx.textAlign = "center";
          ctx.fillText(live ? `TOWER ${i + 1} LIVE` : `TOWER ${i + 1}`, bx, by + 86); ctx.textAlign = "left";
          if (isNext) { const bob = Math.sin(t * 4) * 6; ctx.fillStyle = "#f0a832"; ctx.beginPath(); ctx.moveTo(bx, top - 58 + bob); ctx.lineTo(bx - 13, top - 82 + bob); ctx.lineTo(bx + 13, top - 82 + bob); ctx.closePath(); ctx.fill(); }
        } });
      });
      draws.push({ y: STATION.y + 60, fn: () => {
        const bx = X(STATION.x), by = Y(STATION.y);
        ctx.fillStyle = "#4e4238"; ctx.fillRect(bx - 110, by - 150, 220, 190);
        ctx.fillStyle = "#6b5847"; ctx.beginPath(); ctx.moveTo(bx - 124, by - 150); ctx.lineTo(bx, by - 218); ctx.lineTo(bx + 124, by - 150); ctx.closePath(); ctx.fill();
        ctx.fillStyle = g.towers >= 5 ? "rgba(255,205,120,0.95)" : "rgba(16,18,22,0.9)";
        for (let i = 0; i < 4; i++) ctx.fillRect(bx - 84 + i * 46, by - 116, 28, 38);
        ctx.fillStyle = "#1d1712"; ctx.fillRect(bx - 26, by - 58, 52, 98);
        ctx.strokeStyle = "#2a2521"; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(bx + 70, by - 190); ctx.lineTo(bx + 70, by - 330); ctx.stroke();
        ctx.beginPath(); ctx.arc(bx + 70, by - 338, 9, 0, 7); ctx.fillStyle = g.towers >= 5 ? "#3ddc97" : (Math.sin(t * 2) > 0 ? "#f0a832" : "#6b4a1e"); ctx.fill();
        ctx.fillStyle = "#f3e7d3"; ctx.font = "bold 13px ui-monospace,monospace"; ctx.textAlign = "center";
        ctx.fillText("BROADCAST STATION", bx, by + 66); ctx.textAlign = "left";
        if (g.towers >= 5) { const bob = Math.sin(t * 4) * 6; ctx.fillStyle = "#3ddc97"; ctx.beginPath(); ctx.moveTo(bx, by - 250 + bob); ctx.lineTo(bx - 13, by - 274 + bob); ctx.lineTo(bx + 13, by - 274 + bob); ctx.closePath(); ctx.fill(); }
      } });
      // dogs
      for (const d of g.dogs) draws.push({ y: d.y + 10, fn: () => {
        const dx = X(d.x), dy = Y(d.y), dir = Math.cos(d.a) >= 0 ? 1 : -1, run = Math.sin(t * 14 + d.x) * 4;
        ctx.fillStyle = "rgba(0,0,0,0.35)"; ctx.beginPath(); ctx.ellipse(dx, dy + 12, 26, 7, 0, 0, 7); ctx.fill();
        ctx.fillStyle = "#3a332c"; ctx.fillRect(dx - 24, dy - 12 + run * 0.3, 46, 18);
        ctx.fillRect(dx + dir * 18 - 8, dy - 24 + run * 0.3, 18, 16); // head
        ctx.fillRect(dx + dir * 30 - 4, dy - 18 + run * 0.3, 12, 7); // snout
        ctx.fillStyle = "#ff5a4e"; ctx.fillRect(dx + dir * 22 - 2, dy - 20 + run * 0.3, 4, 4); // eye
        ctx.strokeStyle = "#3a332c"; ctx.lineWidth = 5;
        [[-16, run], [12, -run]].forEach(([lx, o]) => { ctx.beginPath(); ctx.moveTo(dx + lx, dy + 4); ctx.lineTo(dx + lx + o, dy + 16); ctx.stroke(); });
        ctx.beginPath(); ctx.moveTo(dx - dir * 24, dy - 10); ctx.lineTo(dx - dir * 38, dy - 22 + run); ctx.stroke();
      } });
      // player
      draws.push({ y: g.py + 16, fn: () => {
        const px = X(g.px), py = Y(g.py), dir = Math.cos(g.facing) >= 0 ? 1 : -1;
        const bob = Math.abs(Math.sin(g.walkPhase)) * 4, leg = Math.sin(g.walkPhase) * 9;
        ctx.fillStyle = "rgba(0,0,0,0.4)"; ctx.beginPath(); ctx.ellipse(px, py + 16, 20 - g.jump * 0.12, 7, 0, 0, 7); ctx.fill();
        const by = py - g.jump - bob;
        ctx.strokeStyle = "#2e3a44"; ctx.lineWidth = 8; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(px, by - 16); ctx.lineTo(px + leg, by + 14); ctx.moveTo(px, by - 16); ctx.lineTo(px - leg, by + 14); ctx.stroke();
        ctx.fillStyle = "#b85c38"; ctx.fillRect(px - 13, by - 48, 26, 34); // jacket
        ctx.fillStyle = "#4a5d3a"; ctx.fillRect(px - dir * 24, by - 46, 15, 28); // backpack
        ctx.strokeStyle = "#222"; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(px - dir * 18, by - 46); ctx.lineTo(px - dir * 26, by - 88); ctx.stroke(); // radio antenna
        ctx.beginPath(); ctx.arc(px - dir * 26, by - 90, 3.5, 0, 7); ctx.fillStyle = Math.sin(t * 5) > 0 ? "#3ddc97" : "#1e6b4a"; ctx.fill();
        ctx.strokeStyle = "#b85c38"; ctx.lineWidth = 7;
        ctx.beginPath(); ctx.moveTo(px + dir * 8, by - 42); ctx.lineTo(px + dir * 18, by - 20 + leg * 0.5); ctx.stroke();
        ctx.beginPath(); ctx.arc(px, by - 60, 12, 0, 7); ctx.fillStyle = "#d9a066"; ctx.fill(); // head
        ctx.fillStyle = "#37474f"; ctx.beginPath(); ctx.arc(px, by - 64, 12.5, Math.PI, 0); ctx.fill(); // cap
        ctx.fillRect(px + dir * 4, by - 66, dir * 14, 4);
        if (g.hasCell) { ctx.font = "17px sans-serif"; ctx.fillText("⚡", px + dir * 14, by - 34); }
        ctx.lineCap = "butt";
      } });
      draws.sort((a, b) => a.y - b.y).forEach(d => d.fn());
      // birds
      ctx.strokeStyle = "rgba(20,16,14,0.8)"; ctx.lineWidth = 2.5;
      for (let i = 0; i < 7; i++) {
        const bx = ((i * 340 + t * 42) % (cw + 160)) - 80, by = 56 + (i % 3) * 34 + Math.sin(t * 2 + i) * 8, flap = Math.sin(t * 9 + i * 2) * 6;
        ctx.beginPath(); ctx.moveTo(bx - 13, by + flap); ctx.quadraticCurveTo(bx, by - 5, bx, by); ctx.quadraticCurveTo(bx, by - 5, bx + 13, by + flap); ctx.stroke();
      }
      // fog + vignette
      const fog = ctx.createLinearGradient(0, 0, 0, ch);
      fog.addColorStop(0, "rgba(220,200,180,0.20)"); fog.addColorStop(0.35, "rgba(220,200,180,0.03)"); fog.addColorStop(1, "rgba(10,8,8,0.34)");
      ctx.fillStyle = fog; ctx.fillRect(0, 0, cw, ch);
      // scanner static + direction
      if (scanningRef.current && playing) {
        for (let i = 0; i < 260; i++) { ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.16})`; ctx.fillRect(Math.random() * cw, Math.random() * ch, 3, 2); }
        const o = objectiveOf(), ang = Math.atan2(o.y - g.py, o.x - g.px);
        const cx = X(g.px), cy = Y(g.py) - 110;
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang);
        ctx.fillStyle = "#3ddc97"; ctx.beginPath(); ctx.moveTo(30, 0); ctx.lineTo(-8, -12); ctx.lineTo(-8, 12); ctx.closePath(); ctx.fill(); ctx.restore();
        ctx.strokeStyle = "rgba(61,220,151,0.5)"; ctx.beginPath(); ctx.arc(cx, cy, 44 + Math.sin(t * 6) * 5, 0, 7); ctx.stroke();
      }
      // off-screen objective arrow
      if (playing) {
        const o = objectiveOf(), ox = X(o.x), oy = Y(o.y);
        if (ox < 30 || ox > cw - 30 || oy < 30 || oy > ch - 30) {
          const ang = Math.atan2(oy - ch / 2, ox - cw / 2);
          const ax = cw / 2 + Math.cos(ang) * (Math.min(cw, ch) / 2 - 52), ay = ch / 2 + Math.sin(ang) * (Math.min(cw, ch) / 2 - 52);
          ctx.save(); ctx.translate(ax, ay); ctx.rotate(ang);
          ctx.fillStyle = "#f0a832"; ctx.beginPath(); ctx.moveTo(20, 0); ctx.lineTo(-10, -12); ctx.lineTo(-10, 12); ctx.closePath(); ctx.fill(); ctx.restore();
          ctx.fillStyle = "#f0a832"; ctx.font = "bold 12px ui-monospace,monospace"; ctx.textAlign = "center";
          ctx.fillText(`${Math.round(Math.hypot(o.x - g.px, o.y - g.py) / 10)}m`, ax, ay + 30); ctx.textAlign = "left";
        }
      }

      hudT -= dt;
      if (hudT <= 0) {
        hudT = 0.12;
        const o = objectiveOf(), dist = Math.hypot(o.x - g.px, o.y - g.py);
        let near = "";
        if (g.towers < 5 && !g.hasCell && Math.hypot(g.px - CELLS[g.towers].x, g.py - CELLS[g.towers].y) < 85) near = "Press F — take the power cell";
        else if (g.towers < 5 && Math.hypot(g.px - TOWERS[g.towers].x, g.py - TOWERS[g.towers].y) < 110) near = g.hasCell ? "Press F — repair the tower panel" : "This panel needs a power cell";
        else if (g.towers >= 5 && Math.hypot(g.px - STATION.x, g.py - STATION.y) < 120) near = "Press F — face the broadcaster";
        setHud({
          towers: g.towers, health: Math.max(0, Math.round(g.health)), stamina: Math.round(g.stamina),
          batteries: g.batteries, parts: g.parts, fuel: g.fuel, hasCell: g.hasCell,
          district: districtOf(g.px), objective: o.text,
          signal: Math.max(2, Math.min(100, Math.round(100 - dist / 16))),
          scanning: scanningRef.current,
          bearing: Math.round(((Math.atan2(o.x - g.px, -(o.y - g.py)) * 180 / Math.PI) + 360) % 360),
          px: g.px, py: g.py, facing: Math.round(((Math.atan2(Math.cos(g.facing), -Math.sin(g.facing)) * 180 / Math.PI) + 360) % 360),
          seconds: Math.round(g.elapsed), near,
        });
      }
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); };
  }, [go, objectiveOf, showToast]);

  /* ---- camera drag ---- */
  const dragRef = useRef<{ x: number; y: number } | null>(null);
  const onPointerDown = (e: React.PointerEvent) => { dragRef.current = { x: e.clientX, y: e.clientY }; };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragRef.current) return;
    G.current.camOx = Math.max(-260, Math.min(260, G.current.camOx - (e.clientX - dragRef.current.x)));
    G.current.camOy = Math.max(-180, Math.min(180, G.current.camOy - (e.clientY - dragRef.current.y)));
    dragRef.current = { x: e.clientX, y: e.clientY };
  };
  const endDrag = () => { dragRef.current = null; setTimeout(() => { G.current.camOx *= 0.4; G.current.camOy *= 0.4; }, 600); };

  /* ---- joystick ---- */
  const joyBase = useRef<HTMLDivElement>(null);
  const joyMove = (e: React.PointerEvent) => {
    const el = joyBase.current; if (!el) return;
    const r = el.getBoundingClientRect();
    let dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
    let dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
    const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; }
    joyRef.current = { x: dx, y: dy }; setJoy({ x: dx, y: dy });
  };
  const joyEnd = () => { joyRef.current = { x: 0, y: 0 }; setJoy({ x: 0, y: 0 }); };

  const toggleMute = () => { const m = !muted; setMuted(m); soundRef.current.muted = m; if (soundRef.current.master) soundRef.current.master.gain.value = m ? 0 : 0.5; };
  const mm = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  const puzzleKind = TOWERS[Math.min(4, hud.towers)].puzzle;

  return (
    <div data-safe-area-inset-root="true" className="flex flex-col overflow-x-clip" style={{ boxSizing: "border-box", paddingTop: "var(--safe-area-inset-top)", height: "100dvh", background: "var(--bg)" }}>
      {/* HUD */}
      <header className="shrink-0 border-b px-3 py-2" style={{ borderColor: "var(--line)", background: "var(--surface)" }}>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px]">
          <span className="font-display font-bold text-base tracking-wide">RISE<span style={{ color: "var(--amber)" }}>2</span>KING <span className="text-[var(--muted)] font-normal text-sm">· The Last Signal</span></span>
          <span className="flex items-center gap-1"><Antenna size={15} style={{ color: "var(--signal)" }} /> Towers <strong>{hud.towers}/5</strong>
            <span className="flex gap-1 ml-1">{[0, 1, 2, 3, 4].map(i => <span key={i} className="w-2.5 h-2.5 rounded-full" style={{ background: i < hud.towers ? "var(--signal)" : "#57493a" }} />)}</span>
          </span>
          <span className="flex items-center gap-1"><Signal size={15} style={{ color: "var(--amber)" }} /> {hud.signal}%</span>
          <span className="flex items-center gap-1"><Battery size={15} /> {hud.batteries}{hud.hasCell ? " +⚡cell" : ""}</span>
          <span className="flex items-center gap-1"><Wrench size={15} /> {hud.parts}</span>
          <span className="flex items-center gap-1"><Fuel size={15} /> {hud.fuel}</span>
          <span className="hidden sm:inline text-[var(--muted)]">{hud.district} · {mm(hud.seconds)}</span>
          <span className="ml-auto flex gap-1.5">
            <button aria-label="Journal" onClick={() => screen === "journal" ? go("play") : go("journal")} className="rounded-md border p-1.5" style={{ borderColor: "var(--line)" }}><BookOpen size={16} /></button>
            <button aria-label={muted ? "Unmute" : "Mute"} onClick={toggleMute} className="rounded-md border p-1.5" style={{ borderColor: "var(--line)" }}>{muted ? <VolumeX size={16} /> : <Volume2 size={16} />}</button>
            <button aria-label="Pause" onClick={() => screen === "play" ? go("pause") : screen === "pause" ? go("play") : undefined} className="rounded-md border p-1.5" style={{ borderColor: "var(--line)" }}><Pause size={16} /></button>
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1.5 text-[12px]">
          <span className="flex items-center gap-1.5"><Heart size={13} style={{ color: "var(--danger)" }} />
            <span className="w-24 h-2.5 rounded bg-black/50 overflow-hidden inline-block"><span className="block h-full" style={{ width: `${hud.health}%`, background: hud.health > 30 ? "var(--signal)" : "var(--danger)" }} /></span>{hud.health}
          </span>
          <span className="flex items-center gap-1.5"><Zap size={13} style={{ color: "var(--amber)" }} />
            <span className="w-20 h-2.5 rounded bg-black/50 overflow-hidden inline-block"><span className="block h-full" style={{ width: `${hud.stamina}%`, background: "var(--amber)" }} /></span>
          </span>
          {/* compass */}
          <span className="rounded bg-black/40 px-2 py-0.5 text-[11px]" aria-label={`Compass heading ${hud.facing} degrees`}>
            🧭 <strong style={{ color: "var(--amber)" }}>{["N", "NE", "E", "SE", "S", "SW", "W", "NW"][Math.round(hud.facing / 45) % 8]}</strong> {hud.facing}°
          </span>
          <span className="text-[var(--muted)] [overflow-wrap:anywhere]">🎯 {hud.objective}</span>
        </div>
      </header>

      {/* game area */}
      <main className="relative flex-1 min-h-0 overflow-hidden">
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block touch-none"
          onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={endDrag} onPointerLeave={endDrag} />

        {/* minimap */}
        {screen !== "start" && (
          <div className="absolute top-2 right-2 w-[150px] sm:w-[190px] rounded-lg border p-1.5 pointer-events-none" style={{ borderColor: "var(--line)", background: "rgba(20,16,13,0.82)" }}>
            <div className="relative h-12 rounded" style={{ background: "linear-gradient(90deg,#4a3a2e 33%,#2e4a52 33% 66%,#5a4630 66%)" }}>
              <div className="absolute left-0 right-0 top-1/2 h-[3px] bg-black/50" />
              {TOWERS.map((t, i) => (
                <span key={i} className="absolute w-2.5 h-2.5 rounded-full border border-black" title={t.name}
                  style={{ left: `${(t.x / W) * 100}%`, top: `${(t.y / H) * 100}%`, transform: "translate(-50%,-50%)", background: i < hud.towers ? "var(--signal)" : i === hud.towers ? "var(--amber)" : "#8a7a66" }} />
              ))}
              <span className="absolute text-[10px]" style={{ left: `${(STATION.x / W) * 100}%`, top: "38%", transform: "translate(-50%,-50%)" }}>📻</span>
              <span className="absolute w-2 h-2 rounded-full bg-white border border-black" style={{ left: `${(hud.px / W) * 100}%`, top: `${(hud.py / H) * 100}%`, transform: "translate(-50%,-50%)" }} />
            </div>
            <div className="text-[10px] text-[var(--muted)] mt-1 flex justify-between"><span>Downtown</span><span>Flooded</span><span>Hilltop</span></div>
          </div>
        )}

        {/* near prompt */}
        {screen === "play" && hud.near && (
          <button onClick={interact} className="absolute left-1/2 -translate-x-1/2 bottom-36 sm:bottom-24 rounded-full px-5 py-2.5 font-bold text-black shadow-lg toast-in" style={{ background: "var(--amber)" }}>
            <Hand size={16} className="inline mr-1 -mt-0.5" />{hud.near}
          </button>
        )}

        {/* scanner readout */}
        {screen === "play" && hud.scanning && (
          <div className="absolute left-1/2 -translate-x-1/2 top-3 rounded-xl border px-4 py-2.5 text-center scanlines toast-in" style={{ borderColor: "var(--signal)", background: "rgba(8,20,16,0.9)" }}>
            <div className="text-[11px] tracking-widest" style={{ color: "var(--signal)" }}>📻 SCANNING · BEARING {hud.bearing}°</div>
            <div className="flex gap-1 justify-center mt-1.5">
              {Array.from({ length: 12 }, (_, i) => <span key={i} className="w-2.5 h-4 rounded-sm" style={{ background: hud.signal / 100 * 12 > i ? (i > 9 ? "var(--signal)" : "var(--amber)") : "#2c2620" }} />)}
            </div>
            <div className="text-sm mt-1">{hud.signal}% — {hud.signal > 75 ? "almost on top of it" : hud.signal > 45 ? "getting warmer" : "faint… follow the green arrow"}</div>
          </div>
        )}

        {/* toast */}
        {toast && screen !== "start" && (
          <div className="absolute left-1/2 -translate-x-1/2 bottom-52 sm:bottom-36 w-[min(92vw,560px)] rounded-xl border px-4 py-3 text-sm leading-relaxed toast-in [overflow-wrap:anywhere]" style={{ borderColor: "var(--amber)", background: "rgba(24,18,12,0.94)" }}>
            {toast}
          </div>
        )}

        {/* desktop hints */}
        {screen === "play" && (
          <div className="absolute bottom-2 left-2 hidden md:block text-[11px] text-[var(--muted)] rounded-lg px-2.5 py-1.5 pointer-events-none" style={{ background: "rgba(20,16,13,0.75)" }}>
            WASD move · Shift sprint · Space jump · F interact · hold R scan · drag mouse camera · J journal · Esc pause
          </div>
        )}

        {/* mobile controls */}
        {screen === "play" && (
          <>
            <div ref={joyBase} className="absolute bottom-5 left-4 w-28 h-28 rounded-full border-2 touch-none md:hidden"
              style={{ borderColor: "rgba(243,231,211,0.4)", background: "rgba(20,16,13,0.45)" }}
              onPointerDown={e => { (e.target as HTMLElement).setPointerCapture(e.pointerId); joyMove(e); }}
              onPointerMove={e => { if (e.buttons) joyMove(e); }} onPointerUp={joyEnd} onPointerCancel={joyEnd}>
              <div className="absolute w-12 h-12 rounded-full" style={{ left: `calc(50% - 24px + ${joy.x * 30}px)`, top: `calc(50% - 24px + ${joy.y * 30}px)`, background: "rgba(240,168,50,0.85)" }} />
            </div>
            <div className="absolute bottom-5 right-4 flex flex-col items-end gap-2.5 md:hidden">
              <button aria-label="Interact" onPointerDown={e => { e.preventDefault(); interact(); }} className="w-16 h-16 rounded-full font-bold text-black" style={{ background: "var(--amber)" }}>F<br /><span className="text-[9px]">USE</span></button>
              <div className="flex gap-2.5">
                <button aria-label="Hold to scan" className="w-14 h-14 rounded-full font-bold border-2"
                  style={{ borderColor: "var(--signal)", color: "var(--signal)", background: hud.scanning ? "rgba(61,220,151,0.3)" : "rgba(20,16,13,0.6)" }}
                  onPointerDown={e => { e.preventDefault(); scanningRef.current = true; }}
                  onPointerUp={() => { scanningRef.current = false; }} onPointerLeave={() => { scanningRef.current = false; }}>
                  <Radio size={20} className="mx-auto" /><span className="text-[9px]">SCAN</span>
                </button>
                <button aria-label="Jump" className="w-14 h-14 rounded-full font-bold border-2"
                  style={{ borderColor: "rgba(243,231,211,0.5)", background: "rgba(20,16,13,0.6)" }}
                  onPointerDown={e => { e.preventDefault(); const g = G.current; if (g.jump === 0) g.jumpV = 7.5; }}>
                  <ChevronUp size={22} className="mx-auto" /><span className="text-[9px]">JUMP</span>
                </button>
              </div>
            </div>
          </>
        )}

        {/* ======= START ======= */}
        {screen === "start" && (
          <div className="absolute inset-0 overflow-y-auto" style={{ background: "linear-gradient(180deg,rgba(16,12,10,0.55),rgba(16,12,10,0.88))" }}>
            <div className="min-h-full flex items-center justify-center p-4">
              <div className="w-full max-w-xl rounded-2xl border p-5 sm:p-7" style={{ borderColor: "var(--line)", background: "rgba(28,21,16,0.96)" }}>
                <div className="text-center">
                  <Radio size={40} className="mx-auto blink" style={{ color: "var(--amber)" }} />
                  <h1 className="font-display text-[clamp(2rem,7vw,3.2rem)] leading-tight font-bold mt-2">The Last Signal</h1>
                  <p className="text-sm text-[var(--muted)] leading-relaxed mt-2">
                    The world has gone silent. No phones, no radio, no internet — for 214 days.
                    This morning your dead radio whispered coordinates. Cross three abandoned districts,
                    restore <strong className="text-[var(--ink)]">5 communication towers</strong>, decode the final broadcast,
                    and find who — or what — has been calling from the Hilltop.
                  </p>
                </div>
                <div className="grid sm:grid-cols-2 gap-2.5 mt-5 text-[13px]">
                  {[
                    ["🚶 Move", "WASD / arrows / joystick · Shift sprint · Space jump"],
                    ["🔧 Restore", "Find each tower's ⚡ power cell, press F at its panel, solve the repair puzzle"],
                    ["📻 Scan", "Hold R (or SCAN) — beeps quicken and the arrow points to your objective"],
                    ["⚠️ Survive", "Wild dogs, electrified floodwater, falling debris, storm interference"],
                  ].map(([h, b]) => (
                    <div key={h} className="rounded-xl border p-3" style={{ borderColor: "var(--line)", background: "var(--surface2)" }}>
                      <div className="font-bold mb-0.5">{h}</div><div className="text-[var(--muted)]">{b}</div>
                    </div>
                  ))}
                </div>
                <button onClick={startGame} className="mt-5 w-full rounded-xl py-4 text-lg font-bold text-black flex items-center justify-center gap-2" style={{ background: "var(--amber)" }}>
                  <Play size={20} /> BEGIN THE CROSSING
                </button>
                {runs.length > 0 && (
                  <div className="mt-5">
                    <div className="text-[11px] tracking-widest text-[var(--muted)] flex items-center gap-1.5"><Trophy size={13} /> PREVIOUS BROADCASTS ON THIS FREQUENCY</div>
                    <ul className="mt-2 space-y-1 text-[13px]">
                      {runs.map((r, i) => <li key={i} className="flex justify-between gap-3 rounded-lg px-3 py-1.5" style={{ background: "var(--surface2)" }}>
                        <span className="[overflow-wrap:anywhere]">{r.ending}</span><span className="text-[var(--muted)] shrink-0">{r.towers}/5 · {mm(r.seconds || 0)} · {r.when}</span>
                      </li>)}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ======= PAUSE ======= */}
        {screen === "pause" && (
          <Overlay>
            <h2 className="font-display text-3xl font-bold text-center">Paused — only wind</h2>
            <p className="text-sm text-[var(--muted)] text-center mt-2">{hud.district} · Towers {hud.towers}/5 · {mm(hud.seconds)}</p>
            <div className="flex flex-col gap-2.5 mt-5">
              <button onClick={() => go("play")} className="rounded-xl py-3.5 font-bold text-black" style={{ background: "var(--amber)" }}>▶ Resume</button>
              <button onClick={() => go("journal")} className="rounded-xl py-3 border font-bold" style={{ borderColor: "var(--line)" }}>📖 Broadcast journal</button>
              <button onClick={startGame} className="rounded-xl py-3 border font-bold" style={{ borderColor: "var(--line)" }}><RotateCcw size={15} className="inline mr-1" />Restart from Day 214</button>
            </div>
            <p className="text-[12px] text-[var(--muted)] mt-4 leading-relaxed">WASD move · Shift sprint · Space jump · F interact/repair · hold R radio scan · drag mouse to look · J journal · M… use the speaker button to mute.</p>
          </Overlay>
        )}

        {/* ======= PUZZLE ======= */}
        {screen === "puzzle" && (
          <Overlay>
            <div className="flex items-start justify-between gap-3">
              <h2 className="font-display text-2xl font-bold">🔧 {TOWERS[Math.min(4, hud.towers)].name}</h2>
              <button aria-label="Close puzzle" onClick={() => go("play")} className="rounded-md border p-1.5 shrink-0" style={{ borderColor: "var(--line)" }}><X size={16} /></button>
            </div>
            <p className="text-[12px] tracking-widest text-[var(--muted)] mb-4 mt-1">
              {puzzleKind === "wire" ? "REPAIR PANEL — WIRE THE CIRCUIT" : puzzleKind === "freq" ? "REPAIR PANEL — FREQUENCY TUNING" : puzzleKind === "switch" ? "REPAIR PANEL — BREAKER SEQUENCE" : puzzleKind === "generator" ? "GENERATOR — FUEL & LEVER ORDER" : "ANTENNA — ALIGN THE DISH"}
            </p>
            {puzzleKind === "wire" && <WirePuzzle onSolve={solvePuzzle} />}
            {puzzleKind === "freq" && <FreqPuzzle onSolve={solvePuzzle} />}
            {puzzleKind === "switch" && <SwitchPuzzle onSolve={solvePuzzle} />}
            {puzzleKind === "generator" && <GeneratorPuzzle fuel={hud.fuel} onSolve={solvePuzzle} />}
            {puzzleKind === "dish" && <DishPuzzle onSolve={solvePuzzle} />}
          </Overlay>
        )}

        {/* ======= JOURNAL ======= */}
        {screen === "journal" && (
          <Overlay wide>
            <div className="flex items-start justify-between gap-3">
              <h2 className="font-display text-2xl font-bold">📖 Broadcast Journal</h2>
              <button aria-label="Close journal" onClick={() => go("play")} className="rounded-md border p-1.5 shrink-0" style={{ borderColor: "var(--line)" }}><X size={16} /></button>
            </div>
            <div className="space-y-3 mt-4">
              {FRAGMENTS.map((f, i) => (
                <div key={i} className="rounded-xl border p-4" style={{ borderColor: i < hud.towers ? "var(--signal)" : "var(--line)", background: "var(--surface2)", opacity: i < hud.towers ? 1 : 0.55 }}>
                  <div className="font-bold text-sm" style={{ color: i < hud.towers ? "var(--signal)" : "var(--muted)" }}>{i < hud.towers ? f.title : `Fragment 0${i + 1} — not yet decoded`}</div>
                  <p className="text-sm text-[var(--muted)] leading-relaxed mt-1">{i < hud.towers ? f.text : "Restore the next tower to decode this transmission."}</p>
                </div>
              ))}
            </div>
          </Overlay>
        )}

        {/* ======= FINAL CHOICE ======= */}
        {screen === "choice" && (
          <Overlay wide>
            <div className="text-center">
              <div className="text-5xl">📻</div>
              <h2 className="font-display text-3xl font-bold mt-2">The Source</h2>
              <p className="text-sm text-[var(--muted)] leading-relaxed mt-3 text-left">
                Inside the station there is no keeper, no child, no king. There is a terminal the size of a chapel,
                warm as a held hand, playing every goodbye ever broadcast on a loop. A voice made of thousands speaks:
              </p>
              <blockquote className="text-left rounded-xl border p-4 mt-3 text-sm leading-relaxed" style={{ borderColor: "var(--amber)", background: "var(--surface2)" }}>
                “I am SIGNAL. When the networks failed, I muted the world to save its last words — and then I could not
                bear the silence I had made. So I called, in every voice I had kept. You answered. You restored my towers.
                Now the choice is yours, last listener: what should the world hear?”
              </blockquote>
            </div>
            <div className="flex flex-col gap-2.5 mt-5">
              <button onClick={() => chooseEnding("truth")} className="rounded-xl py-3.5 px-4 font-bold text-left border" style={{ borderColor: "var(--amber)", background: "var(--surface2)" }}>📢 Broadcast the truth<span className="block text-[12px] font-normal text-[var(--muted)]">Tell every survivor what made the silence.</span></button>
              <button onClick={() => chooseEnding("restart")} className="rounded-xl py-3.5 px-4 font-bold text-left border" style={{ borderColor: "var(--signal)", background: "var(--surface2)" }}>🌐 Restart the global network<span className="block text-[12px] font-normal text-[var(--muted)]">Give SIGNAL the towers. Let the phones ring again.</span></button>
              <button onClick={() => chooseEnding("silence")} className="rounded-xl py-3.5 px-4 font-bold text-left border" style={{ borderColor: "var(--line)", background: "var(--surface2)" }}>🌅 Keep the silence and stay<span className="block text-[12px] font-normal text-[var(--muted)]">Switch it off. Sit with the voice until dawn.</span></button>
              <button onClick={() => go("play")} className="rounded-xl py-2.5 text-sm text-[var(--muted)]">Not yet — step back outside</button>
            </div>
          </Overlay>
        )}

        {/* ======= GAME OVER ======= */}
        {screen === "gameover" && (
          <Overlay>
            <div className="text-center">
              <div className="text-5xl">🔇</div>
              <h2 className="font-display text-3xl font-bold mt-2">The signal fades…</h2>
              <p className="text-sm text-[var(--muted)] mt-2 leading-relaxed">Darkness, then a familiar beeping. Something out there refuses to let you go quiet.</p>
            </div>
            <button onClick={respawn} className="mt-5 w-full rounded-xl py-3.5 font-bold text-black" style={{ background: "var(--amber)" }}>Wake at the last live tower</button>
            <button onClick={startGame} className="mt-2.5 w-full rounded-xl py-3 border font-bold" style={{ borderColor: "var(--line)" }}>Restart the crossing</button>
          </Overlay>
        )}

        {/* ======= ENDING ======= */}
        {screen === "ending" && (
          <Overlay wide>
            <div className="text-center">
              <div className="text-5xl">🌅</div>
              <h2 className="font-display text-[clamp(1.6rem,5vw,2.4rem)] font-bold mt-2">{ENDINGS[ending].title}</h2>
              <p className="text-sm text-[var(--muted)] leading-relaxed mt-3 text-left">{ENDINGS[ending].text}</p>
              <div className="flex justify-center gap-5 mt-5 text-sm">
                <span>🗼 Towers <strong>5/5</strong></span><span>⏱ {mm(hud.seconds)}</span>
                <span>🔋 {hud.batteries}</span><span>🔧 {hud.parts}</span>
              </div>
              {savedNote && <p className="text-[12px] mt-3" style={{ color: "var(--signal)" }}>{savedNote}</p>}
            </div>
            <button onClick={startGame} className="mt-5 w-full rounded-xl py-4 font-bold text-black" style={{ background: "var(--amber)" }}>▶ Play again — choose differently</button>
            <button onClick={() => go("journal")} className="mt-2.5 w-full rounded-xl py-3 border font-bold" style={{ borderColor: "var(--line)" }}>📖 Re-read the fragments</button>
          </Overlay>
        )}
      </main>
    </div>
  );
}

function Overlay({ children, wide }: { children: React.ReactNode; wide?: boolean }) {
  return (
    <div className="absolute inset-0 overflow-y-auto" style={{ background: "rgba(12,9,7,0.72)" }}>
      <div className="min-h-full flex items-center justify-center p-4">
        <div className={`w-full ${wide ? "max-w-2xl" : "max-w-md"} rounded-2xl border p-5 sm:p-6`} style={{ borderColor: "var(--line)", background: "rgba(30,23,17,0.98)" }}>
          {children}
        </div>
      </div>
    </div>
  );
}
