import { useEffect, useRef, useState, useCallback } from 'react';
import { Play, Pause, BookOpen, Lightbulb, Volume2, VolumeX, X, KeyRound, TrainFront, Sparkles, Heart, Clock, Compass, ArrowUp, HelpCircle, RotateCcw, DoorOpen, Crown, Flame } from 'lucide-react';

/* ============================== DATA ============================== */
type Era = { year: string; name: string; wall: string; wallDark: string; floor: string; seat: string; accent: string; sky1: string; sky2: string; night: boolean; poster: string; poster2: string };
const ERAS: Era[] = [
  { year: '2026', name: 'The Present Coach', wall: '#cfd6da', wallDark: '#9aa7ad', floor: '#3c4650', seat: '#2e6f8e', accent: '#37b6c9', sky1: '#7ec8e3', sky2: '#e8f4f8', night: false, poster: 'NEXT STOP: —', poster2: 'NO SIGNAL' },
  { year: '1999', name: 'The Retro Coach', wall: '#e8d9a8', wallDark: '#c2a96b', floor: '#5a4632', seat: '#b8452e', accent: '#e07b39', sky1: '#f2a65a', sky2: '#f7d08a', night: false, poster: 'MILLENNIUM!', poster2: 'REWIND ▶▶' },
  { year: '1975', name: 'The Vintage Coach', wall: '#c9b18c', wallDark: '#9a7f56', floor: '#4a3826', seat: '#6b7f3e', accent: '#c9a227', sky1: '#5a6e8c', sky2: '#c9b18c', night: false, poster: 'RADIO 75 FM', poster2: 'TUNE IN' },
  { year: '1947', name: 'The Independence Coach', wall: '#e6dcc3', wallDark: '#b3a37e', floor: '#54432c', seat: '#7a4a2b', accent: '#2e7d4f', sky1: '#f4c95d', sky2: '#fdeec9', night: false, poster: 'FREEDOM DAWNS', poster2: 'A NEW NATION' },
  { year: '1920', name: 'The Royal Coach', wall: '#5e2434', wallDark: '#3d1622', floor: '#2e1a24', seat: '#8e2434', accent: '#d9a441', sky1: '#2b2340', sky2: '#7a4a6b', night: true, poster: '👑 RISE2KING', poster2: 'THE KING RIDES' },
  { year: '1885', name: 'The Steam Coach', wall: '#8a6b48', wallDark: '#5f4830', floor: '#3a2c1e', seat: '#6e4f30', accent: '#e07b39', sky1: '#3a3f4a', sky2: '#8a7a68', night: true, poster: 'STEAM LINE No.9', poster2: 'COAL & IRON' },
  { year: '1800', name: 'The Engine · Timeless', wall: '#2c2c30', wallDark: '#1a1a1e', floor: '#22201e', seat: '#3a3a3e', accent: '#f4c95d', sky1: '#05060f', sky2: '#1c1c3a', night: true, poster: 'THE ENGINE', poster2: 'TIMELESS' },
];
type Clue = { title: string; icon: string; text: string; deduction: string };
const CLUES: Clue[] = [
  { title: 'A Ticket With No Name', icon: '🎫', text: 'Your ticket. Seat 1, Coach 2026. The name field is blank — but the destination is printed clearly: "THE YEAR YOU FORGOT." The conductor punched it exactly one hundred times.', deduction: 'You boarded willingly. Someone — maybe you — erased your name so the train could keep you.' },
  { title: 'The Photograph', icon: '📷', text: 'A photo from 1999: a crowd celebrating the new millennium on this very train. In the back row, wearing your coat, is you. You have not aged a day.', deduction: 'You have ridden this train before — at least since 1999. The loop is older than your memory.' },
  { title: 'The Newspaper', icon: '📰', text: 'Headline, 1975: "MYSTERY TRAIN PASSES THROUGH STATION WITHOUT STOPPING — FOR THE 10,000TH NIGHT." Witnesses describe a lone passenger at the window, mouthing: help.', deduction: 'The train never stops because no station exists in every year at once. It runs between years, not places.' },
  { title: 'The Unsent Letter', icon: '✉️', text: '"My dearest, by the time this reaches you I will be a king or a ghost. The conductor offered me the crown of this train. I refused — and he smiled, and wound his watch backwards." Signed with your handwriting.', deduction: 'The conductor recruits a successor. Refusing did not free you; it only restarted your ride.' },
  { title: 'The Royal Seal', icon: '👑', text: 'A golden seal stamped RISE2KING. Beneath the crown, tiny engraving: "Every king of the train was once a passenger who pulled the lever. Every passenger was once a king who let go."', deduction: 'Kingship and captivity are the same seat. The crown is the lock — and possibly the key.' },
  { title: 'The Conductor’s Logbook', icon: '📖', text: '1885. First entry: "We built her to carry the years themselves, so nothing would be lost. But a train that carries every year can never arrive in any one of them. Forgive us." The last page is dated tomorrow.', deduction: 'The train was built to preserve time. Stopping it may free everyone — or erase every year it carries.' },
  { title: 'The Golden Lever Key', icon: '🗝️', text: 'The key is warm, like a held hand. Engraved on its bow: "Choose, and the choosing ends the loop. Brake, crown, or door — but choose as yourself, with your name remembered."', deduction: 'You remember now. The choice at the engine is real, and it is yours.' },
];
const HINTS = [
  'Your ticket glows on the seat ahead. Walk to it and press E.',
  'A brass key glints beneath a seat on the left. It opens the luggage rack where the photo hides.',
  'Interact with the radio three times to tune through the static. The newspaper waits by the window.',
  'The suitcase code is the year of this coach — it is written all around you.',
  'Read the king’s portrait, then pull the three levers in the order it names: Crown, Star, Moon.',
  'Turn the great valve three times to clear the steam, then take the logbook.',
  'Take the golden key, then face the control lever and choose.',
];
const FRAG_POS: [number, number][] = [[-2.2, 6], [2.2, 11], [-2.2, 20], [2.2, 33], [-2.2, 41], [2.2, 48], [-2.2, 62], [2.2, 69], [-2.2, 76], [0, 90]];
const CL = 14; // compartment length

type Screen = 'start' | 'playing' | 'paused' | 'clue' | 'journal' | 'code' | 'choice' | 'ending';
type EndingId = 'brake' | 'conductor' | 'door';
const ENDINGS: Record<EndingId, { title: string; icon: string; text: string }> = {
  brake: { title: 'The Train Stops', icon: '🛑', text: 'You pull the emergency brake. Sparks, silence — then birdsong, in every year at once. The compartments empty like a held breath released: a crowd from 1999, a letter-writer from 1947, a king from 1920, all stepping down into their own mornings. You step down last, into 2026, holding a ticket that finally bears your name.' },
  conductor: { title: 'The New Conductor', icon: '👑', text: 'You take the conductor’s watch and wind it forward. The crown of the Rise2King settles — not heavy, exactly, but final. The train rolls on through every year, and now you decide who boards, who remembers, and who gets to wake up. Somewhere in coach 2026, a passenger is about to open their eyes.' },
  door: { title: 'The Golden Door', icon: '🚪', text: 'You turn the golden key in a door that was never on any plan. Warm light, your street, your year, the exact minute you left — as if nothing happened. Only the ticket in your pocket says otherwise, punched one hundred and one times. Behind you, faintly, a train that never stops passes through the night.' },
};

/* ============================== AUDIO ============================== */
class TrainAudio {
  ctx: AudioContext | null = null; master: GainNode | null = null; muted = false; clickTimer: number | null = null;
  start() {
    if (this.ctx) { this.ctx.resume(); return; }
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AC(); this.master = this.ctx.createGain(); this.master.gain.value = this.muted ? 0 : 0.5; this.master.connect(this.ctx.destination);
      const len = this.ctx.sampleRate * 2; const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0); let last = 0;
      for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2; }
      const src = this.ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      const filt = this.ctx.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 220;
      const g = this.ctx.createGain(); g.gain.value = 0.5;
      src.connect(filt); filt.connect(g); g.connect(this.master); src.start();
      const osc = this.ctx.createOscillator(); osc.type = 'sine'; osc.frequency.value = 52;
      const og = this.ctx.createGain(); og.gain.value = 0.12; osc.connect(og); og.connect(this.master); osc.start();
      const clickety = () => {
        if (!this.ctx || !this.master) return;
        [0, 0.14].forEach(off => {
          const s = this.ctx!.createBufferSource(); s.buffer = buf;
          const f = this.ctx!.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900;
          const cg = this.ctx!.createGain(); const t = this.ctx!.currentTime + off;
          cg.gain.setValueAtTime(0.0, t); cg.gain.linearRampToValueAtTime(0.35, t + 0.015); cg.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
          s.connect(f); f.connect(cg); cg.connect(this.master!); s.start(t); s.stop(t + 0.12);
        });
        this.clickTimer = window.setTimeout(clickety, 620 + Math.random() * 160);
      };
      clickety();
    } catch { /* audio unavailable */ }
  }
  tone(freq: number, dur = 0.35, type: OscillatorType = 'sine', vol = 0.25, delay = 0) {
    if (!this.ctx || !this.master) return;
    const t = this.ctx.currentTime + delay; const o = this.ctx.createOscillator(); const g = this.ctx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.05);
  }
  chime() { this.tone(880, 0.5); this.tone(1318, 0.7, 'sine', 0.2, 0.12); }
  door() { this.tone(140, 0.6, 'triangle', 0.35); this.tone(98, 0.8, 'triangle', 0.3, 0.15); this.tone(1568, 0.4, 'sine', 0.12, 0.3); }
  click() { this.tone(660, 0.08, 'square', 0.08); }
  bad() { this.tone(196, 0.35, 'sawtooth', 0.12); }
  sting() { this.tone(110, 1.4, 'sawtooth', 0.14); this.tone(116.5, 1.4, 'sawtooth', 0.14); }
  setMuted(m: boolean) { this.muted = m; if (this.master && this.ctx) this.master.gain.value = m ? 0 : 0.5; }
}

/* ============================== GAME STATE ============================== */
type G = {
  px: number; pz: number; yaw: number; pitch: number; vy: number; jumpY: number;
  clues: boolean[]; fragments: boolean[]; sanity: number; timer: number; elapsed: number;
  keyFound: boolean; radioTunes: number; suitcaseOpen: boolean; portraitRead: boolean; leverSeq: number; sealReady: boolean;
  valveTurns: number; darkUntil: number; nextDark: number; loopCount: number; endingSaved: boolean; startedAt: number;
};
const freshG = (): G => ({
  px: 0, pz: 2.2, yaw: 0, pitch: 0, vy: 0, jumpY: 0,
  clues: Array(7).fill(false), fragments: Array(10).fill(false), sanity: 100, timer: 480, elapsed: 0,
  keyFound: false, radioTunes: 0, suitcaseOpen: false, portraitRead: false, leverSeq: 0, sealReady: false,
  valveTurns: 0, darkUntil: 0, nextDark: 55, loopCount: 0, endingSaved: false, startedAt: Date.now(),
});
function clueReady(g: G, i: number) {
  if (g.clues[i]) return false;
  if (i === 1) return g.keyFound;
  if (i === 2) return g.radioTunes >= 3;
  if (i === 3) return g.suitcaseOpen;
  if (i === 4) return g.sealReady;
  if (i === 5) return g.valveTurns >= 3;
  return true;
}
function objective(g: G): string {
  const i = Math.min(6, Math.floor(g.pz / CL));
  if (g.clues[6]) return 'Face the control lever. Choose how this ends.';
  if (!g.clues[i]) {
    if (i === 0) return 'Find your ticket in the 2026 coach.';
    if (i === 1) return g.keyFound ? 'Open the luggage rack and take the photograph.' : 'Search the 1999 coach for a brass key.';
    if (i === 2) return g.radioTunes >= 3 ? 'Take the newspaper by the window.' : `Tune the radio through the static (${g.radioTunes}/3).`;
    if (i === 3) return g.suitcaseOpen ? 'Take the unsent letter.' : 'Open the locked suitcase. It wants a year.';
    if (i === 4) return g.sealReady ? 'Take the royal seal.' : g.portraitRead ? `Pull the levers in order: Crown, Star, Moon (${g.leverSeq}/3).` : 'Study the king’s portrait.';
    if (i === 5) return g.valveTurns >= 3 ? 'Take the conductor’s logbook.' : `Turn the steam valve (${g.valveTurns}/3).`;
    return 'Take the golden lever key.';
  }
  return i < 6 ? `The door to ${ERAS[i + 1].year} is open. Walk through.` : 'Face the control lever.';
}
type Interactable = { id: string; x: number; z: number; label: string };
function interactables(g: G): Interactable[] {
  const list: Interactable[] = [];
  const i = Math.min(6, Math.floor(g.pz / CL)); const base = i * CL;
  // lamp in every compartment
  list.push({ id: 'lamp', x: 2.55, z: base + 7, label: 'Rest by the lamp (+sanity)' });
  if (i === 1 && !g.keyFound) list.push({ id: 'key', x: -2.1, z: base + 4.5, label: 'Take the brass key' });
  if (i === 2 && g.radioTunes < 3) list.push({ id: 'radio', x: 2.1, z: base + 7, label: 'Tune the radio' });
  if (i === 3 && !g.suitcaseOpen) list.push({ id: 'suitcase', x: -2.0, z: base + 8, label: 'Open the locked suitcase' });
  if (i === 4 && !g.sealReady) {
    list.push({ id: 'portrait', x: -2.6, z: base + 7, label: 'Study the king’s portrait' });
    list.push({ id: 'lever0', x: 2.5, z: base + 4, label: 'Pull the 👑 Crown lever' });
    list.push({ id: 'lever1', x: 2.5, z: base + 7, label: 'Pull the ⭐ Star lever' });
    list.push({ id: 'lever2', x: 2.5, z: base + 10, label: 'Pull the 🌙 Moon lever' });
  }
  if (i === 5 && g.valveTurns < 3) list.push({ id: 'valve', x: 2.2, z: base + 7, label: 'Turn the steam valve' });
  if (clueReady(g, i)) list.push({ id: 'clue', x: cluePos(i)[0], z: cluePos(i)[1], label: `Take: ${CLUES[i].title}` });
  if (i === 6 && g.clues[6]) list.push({ id: 'final', x: 0, z: base + 11.5, label: 'Face the control lever' });
  return list;
}
function cluePos(i: number): [number, number] {
  const b = i * CL;
  return [[1.6, b + 8], [-1.8, b + 10], [1.9, b + 5], [-1.7, b + 8.6], [0, b + 12], [-1.6, b + 10.5], [0, b + 9]][i] as [number, number];
}
function targetPos(g: G): [number, number] {
  const i = Math.min(6, Math.floor(g.pz / CL));
  const its = interactables(g).filter(t => t.id !== 'lamp');
  if (its.length) { const t = its[0]; return [t.x, t.z]; }
  return [0, (i + 1) * CL + 1];
}

/* ============================== RENDERER ============================== */
type Pt = [number, number, number];
type Poly = { pts: Pt[]; color: string; label?: string; labelColor?: string; glow?: boolean; eyes?: boolean };
function shade(hex: string, f: number): string {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.round(((n >> 16) & 255) * f)), gg = Math.min(255, Math.round(((n >> 8) & 255) * f)), b = Math.min(255, Math.round((n & 255) * f));
  return `rgb(${r},${gg},${b})`;
}
function buildScene(g: G, time: number): Poly[] {
  const polys: Poly[] = [];
  const quad = (a: Pt, b: Pt, c: Pt, d: Pt, color: string, label?: string, labelColor?: string) => polys.push({ pts: [a, b, c, d], color, label, labelColor });
  const box = (cx: number, cy: number, cz: number, w: number, h: number, d: number, color: string, label?: string) => {
    const x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy, y1 = cy + h, z0 = cz - d / 2, z1 = cz + d / 2;
    quad([x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], shade(color, 1.18)); // top
    quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], shade(color, 0.95), label, '#f2e8d5'); // front
    quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], shade(color, 0.7));
    quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], shade(color, 0.82));
    quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], shade(color, 0.82));
  };
  for (let i = 0; i < 7; i++) {
    const e = ERAS[i], b = i * CL, b2 = b + CL;
    if (b2 < g.pz - 16 || b > g.pz + 34) continue;
    // floor + ceiling + carpet runner
    quad([-3, 0, b], [3, 0, b], [3, 0, b2], [-3, 0, b2], e.floor);
    quad([-0.85, 0.02, b], [0.85, 0.02, b], [0.85, 0.02, b2], [-0.85, 0.02, b2], shade(e.accent, 0.55));
    quad([-3, 3.1, b], [3, 3.1, b], [3, 3.1, b2], [-3, 3.1, b2], e.wallDark);
    // side walls with window openings
    for (const sx of [-3, 3]) {
      quad([sx, 0, b], [sx, 0, b2], [sx, 0.95, b2], [sx, 0.95, b], e.wallDark);
      quad([sx, 2.15, b], [sx, 2.15, b2], [sx, 3.1, b2], [sx, 3.1, b], e.wall);
      const wins = [2, 5.2, 8.4, 11.6];
      let prev = 0;
      for (const w of wins) {
        if (w - 1 > prev) quad([sx, 0.95, b + prev], [sx, 0.95, b + w - 1], [sx, 2.15, b + w - 1], [sx, 2.15, b + prev], e.wall);
        // window frame top/bottom accent
        quad([sx * 0.995, 2.08, b + w - 1], [sx * 0.995, 2.08, b + w + 1], [sx * 0.995, 2.18, b + w + 1], [sx * 0.995, 2.18, b + w - 1], e.accent);
        prev = w + 1;
      }
      if (prev < CL) quad([sx, 0.95, b + prev], [sx, 0.95, b2], [sx, 2.15, b2], [sx, 2.15, b + prev], e.wall);
    }
    // posters
    const px = i % 2 === 0 ? -2.96 : 2.96;
    quad([px, 1.25, b + 6.2], [px, 1.25, b + 7.8], [px, 2.05, b + 7.8], [px, 2.05, b + 6.2], shade(e.accent, 0.8), e.poster, '#fff8e6');
    quad([-px, 1.25, b + 9.4], [-px, 1.25, b + 11], [-px, 2.05, b + 11], [-px, 2.05, b + 9.4], shade(e.wallDark, 0.9), e.poster2, '#f2e8d5');
    // seats / furnishings per era
    if (i < 6) {
      for (const rz of [3.4, 6.6, 9.8]) {
        for (const sx of [-2.05, 2.05]) {
          if (i === 4) { box(sx, 0, b + rz, 1.5, 0.55, 1.1, e.seat); box(sx, 0.55, b + rz - 0.45, 1.5, 0.85, 0.22, shade(e.seat, 1.1)); }
          else { box(sx, 0, b + rz, 1.6, 0.5, 1.0, e.seat); box(sx, 0.5, b + rz - 0.42, 1.6, 0.75, 0.18, shade(e.seat, 1.12)); }
        }
      }
      box(-2.05, 0, b + 5, 1.2, 0.75, 0.7, e.wallDark); // table / luggage
      box(2.05, 0, b + 8.2, 1.1, 0.65, 0.8, shade(e.accent, 0.7));
    }
    // era props
    if (i === 0) box(1.6, 0.5, b + 8, 0.9, 0.08, 0.6, '#e8eef2');
    if (i === 1) { box(-1.8, 0, b + 10, 1.2, 1.5, 0.6, '#7a5a34', '🧳'); if (!g.keyFound) polys.push({ pts: [[-2.1, 0.35, b + 4.5]], color: '#f4c95d', label: '🔑', glow: true }); }
    if (i === 2) box(2.1, 0.65, b + 7, 0.85, 0.55, 0.5, '#8a5a2b', g.radioTunes >= 3 ? '📻♪' : '📻');
    if (i === 3) box(-2.0, 0, b + 8, 1.1, 0.7, 0.75, '#6e4a26', g.suitcaseOpen ? '🧳 open' : '🔒 4-digit');
    if (i === 4) {
      quad([-2.94, 1.1, b + 6], [-2.94, 1.1, b + 8], [-2.94, 2.5, b + 8], [-2.94, 2.5, b + 6], '#2e1a24', '👑 THE KING', '#f4c95d');
      const icons = ['👑', '⭐', '🌙'];
      icons.forEach((ic, k) => { box(2.55, 0, b + 4 + k * 3, 0.55, 1.15, 0.55, k < g.leverSeq ? '#2e7d4f' : '#4a2432', ic); });
    }
    if (i === 5) { box(2.2, 0, b + 7, 0.9, 1.3, 0.9, '#3a3a3e', '⚙ VALVE'); box(-2.1, 0, b + 4, 1.3, 0.8, 1.0, '#1c1c1e', '⬛ COAL'); box(-2.1, 0, b + 11, 1.2, 1.0, 0.8, '#54432c'); }
    if (i === 6) {
      box(0, 0, b + 12.3, 2.6, 1.5, 1.0, '#232326', '⚙ ENGINE');
      box(0, 0, b + 11.5, 0.5, 1.25, 0.5, '#3a3a3e', g.clues[6] ? '🕹 CHOOSE' : '🕹');
      box(-2.1, 0, b + 6, 1.1, 1.6, 0.8, '#2c2c30', '🔥');
      box(2.1, 0, b + 6, 1.1, 1.6, 0.8, '#2c2c30', '🔥');
      quad([0 - 1.1, 0, b + 13.6], [1.1, 0, b + 13.6], [1.1, 2.7, b + 13.6], [-1.1, 2.7, b + 13.6], '#6e5518', '✦ GOLDEN DOOR ✦', '#ffe9a8');
    }
    // lamp
    polys.push({ pts: [[2.55, 1.9, b + 7]], color: '#ffd98a', label: '🏮', glow: true });
    // partition + door at far end (except after engine)
    if (i < 6) {
      const dz = b2, unlocked = g.clues[i];
      quad([-3, 0, dz], [-0.72, 0, dz], [-0.72, 3.1, dz], [-3, 3.1, dz], e.wallDark);
      quad([0.72, 0, dz], [3, 0, dz], [3, 3.1, dz], [0.72, 3.1, dz], e.wallDark);
      quad([-0.72, 2.25, dz], [0.72, 2.25, dz], [0.72, 3.1, dz], [-0.72, 3.1, dz], e.wallDark, `→ ${ERAS[i + 1].year}`, '#f4c95d');
      const slide = unlocked ? Math.min(1.25, Math.max(0, 2.6 - Math.abs(g.pz - dz)) * 0.9) : 0;
      quad([-0.72 + slide, 0, dz], [0.72 + slide, 0, dz], [0.72 + slide, 2.25, dz], [-0.72 + slide, 2.25, dz], unlocked ? shade(e.accent, 0.75) : '#4a3a28', unlocked ? 'OPEN' : '🔒 LOCKED', '#fff3d6');
    }
    if (i === 0) quad([-3, 0, 0], [3, 0, 0], [3, 3.1, 0], [-3, 3.1, 0], e.wallDark, 'NO WAY BACK', '#f2e8d5');
    if (i === 6) { quad([-3, 0, b2], [-1.1, 0, b2], [-1.1, 3.1, b2], [-3, 3.1, b2], e.wallDark); quad([1.1, 0, b2], [3, 0, b2], [3, 3.1, b2], [1.1, 3.1, b2], e.wallDark); quad([-1.1, 2.7, b2], [1.1, 2.7, b2], [1.1, 3.1, b2], [-1.1, 3.1, b2], e.wallDark); }
    // clue object
    if (clueReady(g, i)) {
      const [cx, cz] = cluePos(i); const bob = 1.25 + Math.sin(time * 2.4 + i) * 0.12;
      polys.push({ pts: [[cx, bob, cz]], color: '#f4c95d', label: CLUES[i].icon, glow: true });
    }
  }
  // fragments
  FRAG_POS.forEach(([fx, fz], k) => {
    if (g.fragments[k] || Math.abs(fz - g.pz) > 30) return;
    polys.push({ pts: [[fx, 1.1 + Math.sin(time * 3 + k) * 0.1, fz]], color: '#9be7ff', label: '◆', glow: true });
  });
  // shadow figure during darkness
  if (time < g.darkUntil) {
    const i = Math.min(6, Math.floor(g.pz / CL)); const sz = Math.min((i + 1) * CL - 1.2, g.pz + 7);
    polys.push({ pts: [[-0.42, 0, sz], [0.42, 0, sz], [0.34, 2.35, sz], [-0.34, 2.35, sz]], color: 'rgba(2,2,6,0.92)', eyes: true });
  }
  return polys;
}
function drawScene(ctx: CanvasRenderingContext2D, w: number, h: number, g: G, time: number) {
  const i = Math.min(6, Math.floor(g.pz / CL)); const e = ERAS[i];
  const speed = 1 + g.elapsed / 240;
  // landscape background (seen through windows)
  const grad = ctx.createLinearGradient(0, 0, 0, h); grad.addColorStop(0, e.sky1); grad.addColorStop(0.62, e.sky2); grad.addColorStop(0.63, shade(e.sky2, 0.55)); grad.addColorStop(1, shade(e.sky2, 0.3));
  ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);
  const horizon = h * 0.6 + g.pitch * h * 0.5;
  if (e.night) { ctx.fillStyle = 'rgba(255,255,240,0.9)'; for (let s = 0; s < 90; s++) { const sx = ((s * 173.3 - time * 6 * speed) % (w + 40) + w + 40) % (w + 40) - 20; const sy = (s * 97.7) % (h * 0.45); ctx.fillRect(sx, sy, 2, 2); } }
  else { ctx.fillStyle = 'rgba(255,244,200,0.95)'; ctx.beginPath(); ctx.arc(w * 0.78, h * 0.18, Math.min(w, h) * 0.055, 0, 7); ctx.fill(); }
  // mountains (slow parallax)
  ctx.fillStyle = e.night ? 'rgba(30,32,54,0.95)' : 'rgba(90,110,130,0.8)';
  ctx.beginPath(); ctx.moveTo(0, horizon);
  for (let x = 0; x <= w; x += 24) { const ph = Math.abs(Math.sin((x + time * 26 * speed) * 0.008)) * h * 0.24 + Math.abs(Math.sin((x + time * 26 * speed) * 0.021)) * h * 0.08; ctx.lineTo(x, horizon - ph); }
  ctx.lineTo(w, horizon); ctx.closePath(); ctx.fill();
  // trees (fast parallax)
  ctx.fillStyle = e.night ? 'rgba(8,14,12,0.97)' : 'rgba(34,74,52,0.92)';
  const spacing = 90; const off = (time * 320 * speed) % spacing;
  for (let x = -spacing; x < w + spacing; x += spacing) {
    const tx = x - off + ((Math.floor((x + time * 320 * speed) / spacing) * 37) % 30);
    const th = h * (0.16 + ((Math.floor((x + time * 320 * speed) / spacing) * 53) % 10) / 90);
    ctx.beginPath(); ctx.moveTo(tx, horizon + h * 0.16); ctx.lineTo(tx + 16, horizon + h * 0.16 - th); ctx.lineTo(tx + 32, horizon + h * 0.16); ctx.closePath(); ctx.fill();
  }
  // camera
  const shake = Math.sin(time * 31) * 0.012 + Math.sin(time * 47) * 0.008;
  const camY = 1.62 + g.jumpY + shake;
  const camX = g.px + Math.sin(time * 23) * 0.01;
  const f = Math.min(w, h) * 1.05;
  const cx = w / 2, cy = h / 2 + g.pitch * h;
  const cosY = Math.cos(g.yaw), sinY = Math.sin(g.yaw);
  const toCam = (p: Pt): Pt => { const dx = p[0] - camX, dz = p[2] - g.pz; return [dx * cosY - dz * sinY, p[1] - camY, dx * sinY + dz * cosY]; };
  const polys = buildScene(g, time);
  type Drawn = { pts: [number, number][]; depth: number; color: string; label?: string; labelColor?: string; glow?: boolean; eyes?: boolean; center: [number, number]; scale: number };
  const drawn: Drawn[] = [];
  for (const poly of polys) {
    let cam = poly.pts.map(toCam);
    if (cam.length === 1) {
      const [rx, ry, rz] = cam[0]; if (rz < 0.35 || rz > 36) continue;
      const sx = cx + (rx / rz) * f, sy = cy - (ry / rz) * f;
      drawn.push({ pts: [[sx, sy]], depth: rz, color: poly.color, label: poly.label, labelColor: poly.labelColor, glow: poly.glow, center: [sx, sy], scale: f / rz });
      continue;
    }
    // clip against near plane rz >= 0.28
    const clipped: Pt[] = [];
    for (let k = 0; k < cam.length; k++) {
      const a = cam[k], b = cam[(k + 1) % cam.length];
      if (a[2] >= 0.28) clipped.push(a);
      if ((a[2] >= 0.28) !== (b[2] >= 0.28)) { const t = (0.28 - a[2]) / (b[2] - a[2]); clipped.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 0.28]); }
    }
    if (clipped.length < 3) continue;
    cam = clipped;
    const depth = cam.reduce((s, p) => s + p[2], 0) / cam.length;
    if (depth > 40) continue;
    const pts = cam.map(p => [cx + (p[0] / p[2]) * f, cy - (p[1] / p[2]) * f] as [number, number]);
    const center: [number, number] = [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length];
    drawn.push({ pts, depth, color: poly.color, label: poly.label, labelColor: poly.labelColor, glow: poly.glow, eyes: poly.eyes, center, scale: f / Math.max(depth, 0.4) });
  }
  drawn.sort((a, b) => b.depth - a.depth);
  const flicker = (Math.sin(time * 53) > 0.985 || (time % 17) < 0.07) ? 0.55 : 1;
  const dark = time < g.darkUntil;
  for (const d of drawn) {
    if (d.pts.length === 1) {
      if (d.glow) { const r = Math.max(14, d.scale * 0.55); const rg = ctx.createRadialGradient(d.center[0], d.center[1], 0, d.center[0], d.center[1], r); rg.addColorStop(0, 'rgba(244,201,93,0.75)'); rg.addColorStop(1, 'rgba(244,201,93,0)'); ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(d.center[0], d.center[1], r, 0, 7); ctx.fill(); }
      if (d.label) { ctx.font = `${Math.max(14, Math.min(52, d.scale * 0.42))}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(d.label, d.center[0], d.center[1]); }
      continue;
    }
    ctx.beginPath(); d.pts.forEach((p, k) => k === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])); ctx.closePath();
    ctx.fillStyle = d.color; ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.22)'; ctx.lineWidth = 1; ctx.stroke();
    if (d.eyes) { ctx.fillStyle = '#ffdf6b'; const ey = d.center[1] - d.scale * 0.75; ctx.beginPath(); ctx.arc(d.center[0] - d.scale * 0.09, ey, Math.max(2, d.scale * 0.035), 0, 7); ctx.arc(d.center[0] + d.scale * 0.09, ey, Math.max(2, d.scale * 0.035), 0, 7); ctx.fill(); }
    if (d.label && d.depth < 15 && d.center[0] > -60 && d.center[0] < w + 60 && d.center[1] > -40 && d.center[1] < h + 40) {
      const fs = Math.max(9, Math.min(30, d.scale * 0.17));
      ctx.font = `bold ${fs}px Georgia, serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillText(d.label, d.center[0] + 1, d.center[1] + 1);
      ctx.fillStyle = d.labelColor || '#f2e8d5'; ctx.fillText(d.label, d.center[0], d.center[1]);
    }
  }
  // lighting overlay
  const vg = ctx.createRadialGradient(cx, cy, Math.min(w, h) * 0.35, cx, cy, Math.max(w, h) * 0.75);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(0,0,10,${dark ? 0.55 : 0.34})`);
  ctx.fillStyle = vg; ctx.fillRect(0, 0, w, h);
  if (dark) { ctx.fillStyle = 'rgba(2,2,12,0.62)'; ctx.fillRect(0, 0, w, h); }
  else if (flicker < 1) { ctx.fillStyle = 'rgba(0,0,8,0.4)'; ctx.fillRect(0, 0, w, h); }
  // crosshair
  ctx.strokeStyle = 'rgba(244,201,93,0.8)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(cx, cy, 5, 0, 7); ctx.stroke();
}

/* ============================== APP ============================== */
export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gRef = useRef<G>(freshG());
  const keysRef = useRef<Set<string>>(new Set());
  const joyRef = useRef({ x: 0, y: 0 });
  const audioRef = useRef(new TrainAudio());
  const [screen, setScreen] = useState<Screen>('start');
  const screenRef = useRef<Screen>('start');
  const [showHow, setShowHow] = useState(false);
  const [muted, setMuted] = useState(false);
  const [toast, setToast] = useState('');
  const [clueIdx, setClueIdx] = useState(0);
  const [code, setCode] = useState('');
  const [codeErr, setCodeErr] = useState('');
  const [ending, setEnding] = useState<EndingId>('brake');
  const [pastJourneys, setPastJourneys] = useState<number | null>(null);
  const [hud, setHud] = useState({ year: '2026', name: ERAS[0].name, clues: 0, frags: 0, sanity: 100, timer: 480, objective: '', prompt: '', bearing: 0, dark: false, loops: 0 });
  const toastTimer = useRef(0);

  const go = useCallback((s: Screen) => { screenRef.current = s; setScreen(s); }, []);
  const say = useCallback((msg: string, ms = 4200) => {
    setToast(msg); window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(''), ms);
  }, []);

  /* ---- persistence: past journeys ---- */
  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("actions", { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'records.list', args: { collection: 'journeys' } }) });
        const json = await res.json();
        if (res.ok && !json.error && json.data?.records) setPastJourneys(json.data.records.length);
      } catch { /* preview without backend */ }
    })();
  }, []);
  const saveJourney = useCallback(async (end: EndingId) => {
    const g = gRef.current; if (g.endingSaved) return; g.endingSaved = true;
    try {
      const res = await fetch("actions", { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'records.create', args: { collection: 'journeys', value: { ending: end, clues: g.clues.filter(Boolean).length, fragments: g.fragments.filter(Boolean).length, seconds: Math.round(g.elapsed), loops: g.loopCount } } }) });
      const json = await res.json();
      if (res.ok && !json.error) setPastJourneys(n => (n ?? 0) + 1);
    } catch { /* not saved in preview */ }
  }, []);

  /* ---- interactions ---- */
  const nearest = useCallback((): Interactable | null => {
    const g = gRef.current; let best: Interactable | null = null; let bd = 2.6;
    for (const t of interactables(g)) { const d = Math.hypot(t.x - g.px, t.z - g.pz); if (d < bd) { bd = d; best = t; } }
    return best;
  }, []);

  const loopReset = useCallback((why: string) => {
    const g = gRef.current;
    g.px = 0; g.pz = 2.2; g.yaw = 0; g.sanity = 100; g.timer = 480; g.darkUntil = 0; g.nextDark = g.elapsed + 55; g.loopCount += 1;
    audioRef.current.sting();
    say(`${why} You wake in the 2026 coach. Your clues remain — the train keeps what you learned. (Loop ${g.loopCount + 1})`, 6000);
  }, [say]);

  const interact = useCallback(() => {
    if (screenRef.current !== 'playing') return;
    const g = gRef.current; const t = nearest(); const audio = audioRef.current;
    if (!t) { say('Nothing to interact with here. Follow the compass arrow.'); return; }
    const i = Math.min(6, Math.floor(g.pz / CL));
    if (t.id === 'lamp') { g.sanity = Math.min(100, g.sanity + 45); audio.chime(); say('Warm lamplight. Your breathing slows. Sanity restored.'); }
    else if (t.id === 'key') { g.keyFound = true; audio.chime(); say('🔑 Brass key found under the seat! The luggage rack at the far end can be opened now.'); }
    else if (t.id === 'radio') {
      g.radioTunes += 1; audio.click(); audio.tone(440 + g.radioTunes * 220, 0.3, 'sine', 0.15);
      if (g.radioTunes >= 3) { audio.chime(); say('📻 "…the train that never stops… passenger still aboard…" The announcement ends. A newspaper flutters by the window.'); }
      else say(`📻 Static… a voice almost forms… (${g.radioTunes}/3)`);
    }
    else if (t.id === 'suitcase') { setCode(''); setCodeErr(''); go('code'); }
    else if (t.id === 'portrait') { g.portraitRead = true; audio.click(); say('👑 Beneath the portrait, engraved: "First the Crown, then the Star, last the Moon — as a king rises, shines, and sets."', 6000); }
    else if (t.id.startsWith('lever')) {
      const k = Number(t.id.slice(5));
      if (!g.portraitRead) { audio.bad(); say('Three levers: 👑 ⭐ 🌙. Somewhere here must say the order. Try the portrait.'); }
      else if (k === g.leverSeq) {
        g.leverSeq += 1; audio.door();
        if (g.leverSeq >= 3) { g.sealReady = true; audio.chime(); say('A hidden panel clicks open. The royal seal gleams inside!'); }
        else say(`Clunk. Correct. (${g.leverSeq}/3)`);
      } else { g.leverSeq = 0; audio.bad(); say('Wrong lever — all three spring back. Crown, Star, Moon.'); }
    }
    else if (t.id === 'valve') {
      g.valveTurns += 1; audio.tone(180, 0.5, 'triangle', 0.3); audio.tone(1200, 0.4, 'sine', 0.06);
      if (g.valveTurns >= 3) { audio.chime(); say('Steam sighs away. The conductor’s logbook sits on the bench.'); }
      else say(`The valve groans and turns. Steam thins… (${g.valveTurns}/3)`);
    }
    else if (t.id === 'clue') {
      g.clues[i] = true; setClueIdx(i); audio.chime(); if (i < 6) setTimeout(() => audio.door(), 450);
      go('clue');
    }
    else if (t.id === 'final') { audio.sting(); go('choice'); }
  }, [nearest, say, go]);

  const submitCode = () => {
    const g = gRef.current;
    if (code.trim() === '1947') {
      g.suitcaseOpen = true; audioRef.current.chime(); go('playing');
      say('🔓 The suitcase clicks open. Inside: a letter, never sent.');
    } else { setCodeErr('The lock refuses. The year of this coach is the key — look at the signs.'); audioRef.current.bad(); }
  };

  const chooseEnding = (end: EndingId) => {
    setEnding(end); audioRef.current.chime(); audioRef.current.door();
    saveJourney(end); go('ending');
  };
  const playAgain = () => { gRef.current = freshG(); go('playing'); say('You wake up inside a moving train. No passengers. Find the ticket.'); };
  const startGame = () => { audioRef.current.start(); gRef.current = freshG(); go('playing'); say('You wake up inside a moving train. No passengers. The windows show a landscape that should not be moving this fast…'); };

  /* ---- keyboard ---- */
  useEffect(() => {
    const down = (ev: KeyboardEvent) => {
      const k = ev.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) ev.preventDefault();
      if (k === 'tab') { ev.preventDefault(); if (screenRef.current === 'playing') go('journal'); else if (screenRef.current === 'journal') go('playing'); return; }
      keysRef.current.add(k);
      if ((k === 'e' || k === 'f') && !ev.repeat) interact();
      if (k === 'j' && !ev.repeat) { if (screenRef.current === 'playing') go('journal'); else if (screenRef.current === 'journal') go('playing'); }
      if (k === 'escape' || k === 'p') {
        if (screenRef.current === 'playing') go('paused');
        else if (screenRef.current === 'paused' || screenRef.current === 'journal') go('playing');
      }
      if (k === ' ' && screenRef.current === 'playing') { const g = gRef.current; if (g.jumpY === 0) g.vy = 3.4; }
    };
    const up = (ev: KeyboardEvent) => keysRef.current.delete(ev.key.toLowerCase());
    window.addEventListener('keydown', down); window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, [interact, go]);

  /* ---- main loop ---- */
  useEffect(() => {
    let raf = 0; let last = performance.now(); let hudAt = 0;
    const seatBoxes: [number, number, number, number][] = [];
    for (let i = 0; i < 6; i++) for (const rz of [3.4, 6.6, 9.8]) for (const sx of [-2.05, 2.05]) seatBoxes.push([sx - 0.8, sx + 0.8, i * CL + rz - 0.55, i * CL + rz + 0.55]);
    const blocked = (nx: number, nz: number, oz: number) => {
      const g = gRef.current;
      if (nx < -2.45 || nx > 2.45 || nz < 0.55 || nz > 7 * CL - 0.7) return true;
      for (let bIdx = 1; bIdx <= 6; bIdx++) {
        const b = bIdx * CL;
        if ((oz < b && nz >= b) || (oz >= b && nz < b)) {
          if (Math.abs(nx) > 0.62) return true;
          if (!g.clues[bIdx - 1]) return true;
        }
      }
      for (const [x0, x1, z0, z1] of seatBoxes) if (nx > x0 - 0.3 && nx < x1 + 0.3 && nz > z0 - 0.3 && nz < z1 + 0.3) return true;
      return false;
    };
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const g = gRef.current; const time = now / 1000;
      const canvas = canvasRef.current; if (!canvas) return;
      const parent = canvas.parentElement;
      if (parent) {
        const w = parent.clientWidth, h = parent.clientHeight;
        if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      }
      if (screenRef.current === 'playing') {
        g.elapsed += dt; g.timer -= dt;
        if (g.timer <= 0) loopReset('⏳ The loop closes. The train resets its years…');
        if (g.elapsed > g.nextDark) { g.darkUntil = time + 7; g.nextDark = g.elapsed + 50 + Math.random() * 18; audioRef.current.sting(); say('🌑 The lights die. Something is standing in the aisle. Do not look at it — find a lamp after.', 5000); }
        if (time < g.darkUntil) { g.sanity -= dt * 3.2; if (g.sanity <= 0) loopReset('Your nerve breaks in the dark.'); }
        const keys = keysRef.current;
        let fwd = (keys.has('w') || keys.has('arrowup') ? 1 : 0) - (keys.has('s') || keys.has('arrowdown') ? 1 : 0) - joyRef.current.y;
        let str = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0) + joyRef.current.x;
        const mag = Math.hypot(fwd, str); if (mag > 1) { fwd /= mag; str /= mag; }
        const speed = (keys.has('shift') ? 6.4 : 3.9);
        const sinY = Math.sin(g.yaw), cosY = Math.cos(g.yaw);
        const vx = (sinY * fwd + cosY * str) * speed * dt;
        const vz = (cosY * fwd - sinY * str) * speed * dt;
        if (!blocked(g.px + vx, g.pz, g.pz)) g.px += vx;
        if (!blocked(g.px, g.pz + vz, g.pz)) g.pz += vz;
        if (keys.has('q')) g.yaw -= dt * 1.9;
        if (keys.has('e') && false) { /* E is interact */ }
        if (g.vy !== 0 || g.jumpY > 0) { g.jumpY += g.vy * dt; g.vy -= 9.5 * dt; if (g.jumpY <= 0) { g.jumpY = 0; g.vy = 0; } }
        FRAG_POS.forEach(([fx, fz], k) => {
          if (!g.fragments[k] && Math.hypot(fx - g.px, fz - g.pz) < 1.05) {
            g.fragments[k] = true; audioRef.current.tone(1568, 0.4, 'sine', 0.18); audioRef.current.tone(2093, 0.5, 'sine', 0.14, 0.1);
            say(`◆ Memory fragment ${g.fragments.filter(Boolean).length}/10 — a flash: ${['a platform at dawn', 'your own laugh', 'a crown on a seat', 'a hand letting go', 'bells, far away', 'a name on a ticket', 'the conductor, young', 'a door of gold', 'every year at once', 'home'][k]}.`);
          }
        });
      }
      const ctx = canvas.getContext('2d');
      if (ctx) drawScene(ctx, canvas.width, canvas.height, g, time);
      if (now - hudAt > 140) {
        hudAt = now;
        const i = Math.min(6, Math.floor(g.pz / CL));
        const [tx, tz] = targetPos(g);
        const bearing = Math.atan2(tx - g.px, tz - g.pz) - g.yaw;
        const near = nearest();
        setHud({
          year: ERAS[i].year, name: ERAS[i].name, clues: g.clues.filter(Boolean).length,
          frags: g.fragments.filter(Boolean).length, sanity: Math.max(0, Math.round(g.sanity)),
          timer: Math.max(0, Math.ceil(g.timer)), objective: objective(g),
          prompt: near ? near.label : '', bearing, dark: time < g.darkUntil, loops: g.loopCount,
        });
      }
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [nearest, loopReset, say]);

  /* ---- drag look ---- */
  const dragRef = useRef<{ id: number; x: number; y: number } | null>(null);
  const onPointerDown = (ev: React.PointerEvent) => { dragRef.current = { id: ev.pointerId, x: ev.clientX, y: ev.clientY }; };
  const onPointerMove = (ev: React.PointerEvent) => {
    const d = dragRef.current; if (!d || d.id !== ev.pointerId) return;
    const g = gRef.current;
    g.yaw += (ev.clientX - d.x) * 0.0052;
    g.pitch = Math.max(-0.32, Math.min(0.32, g.pitch - (ev.clientY - d.y) * 0.0022));
    d.x = ev.clientX; d.y = ev.clientY;
  };
  const onPointerUp = () => { dragRef.current = null; };

  /* ---- joystick ---- */
  const joyBaseRef = useRef<HTMLDivElement>(null);
  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0 });
  const joyMove = (ev: React.PointerEvent) => {
    const el = joyBaseRef.current; if (!el) return;
    const r = el.getBoundingClientRect();
    let dx = (ev.clientX - (r.left + r.width / 2)) / (r.width / 2);
    let dy = (ev.clientY - (r.top + r.height / 2)) / (r.height / 2);
    const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; }
    joyRef.current = { x: dx, y: dy }; setJoyKnob({ x: dx * 30, y: dy * 30 });
  };
  const joyEnd = () => { joyRef.current = { x: 0, y: 0 }; setJoyKnob({ x: 0, y: 0 }); };

  const g = gRef.current;
  const theory = hud.clues === 0 ? 'No theory yet. The train is empty, and it is moving. That is already impossible.'
    : hud.clues < 3 ? 'Theory: you have ridden before. The train runs between years, and it is keeping you.'
    : hud.clues < 5 ? 'Theory: the conductor recruits a successor — a king for the train. Refusing restarted the loop.'
    : hud.clues < 7 ? 'Theory: the train carries every year so nothing is lost. Stopping it frees everyone — or erases them. The choice is at the engine.'
    : 'Theory complete. Brake, crown, or golden door. Choose as yourself.';
  const mm = String(Math.floor(hud.timer / 60)); const ss = String(hud.timer % 60).padStart(2, '0');

  const btn = 'pointer-events-auto flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-black/55 px-3 py-2 text-sm text-[var(--ink)] backdrop-blur active:scale-95 transition';
  const modalWrap = 'fixed inset-0 z-40 overflow-y-auto bg-black/70 backdrop-blur-sm pt-[max(1rem,var(--safe-area-inset-top))] pb-6 px-4';
  const panel = 'fade-up w-full max-w-lg rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-7 text-[var(--ink)] shadow-2xl';

  return (
    <div data-safe-area-inset-root className="font-ui relative h-[100dvh] w-full overflow-x-clip bg-[var(--bg)] text-[var(--ink)] select-none" style={{ boxSizing: 'border-box', paddingTop: 'var(--safe-area-inset-top)' }}>
      <div className="relative h-full w-full overflow-hidden">
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full touch-none cursor-grab active:cursor-grabbing"
          onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp} />

        {/* HUD */}
        {screen !== 'start' && (
          <div className="pointer-events-none absolute inset-x-0 top-0 z-20 p-3 sm:p-4">
            <div className="flex flex-wrap items-start gap-2">
              <div className="rounded-2xl border border-[var(--line)] bg-black/55 px-4 py-2 backdrop-blur">
                <div className="font-display text-[clamp(1.7rem,6vw,2.6rem)] leading-none font-bold text-[var(--brass2)]">{hud.year}</div>
                <div className="text-[11px] tracking-wide text-[var(--muted)]">{hud.name}{hud.loops > 0 ? ` · Loop ${hud.loops + 1}` : ''}</div>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                <span className="rounded-full bg-black/55 border border-[var(--line)] px-3 py-1.5 text-sm">🔎 Clues {hud.clues}/7</span>
                <span className="rounded-full bg-black/55 border border-[var(--line)] px-3 py-1.5 text-sm">◆ {hud.frags}/10</span>
                <span className={`rounded-full bg-black/55 border px-3 py-1.5 text-sm ${hud.timer < 60 ? 'border-[var(--danger)] text-[var(--danger)]' : 'border-[var(--line)]'}`}>⏳ {mm}:{ss}</span>
                <span className="flex items-center gap-1.5 rounded-full bg-black/55 border border-[var(--line)] px-3 py-1.5 text-sm">
                  <Heart size={14} className={hud.sanity < 35 ? 'text-[var(--danger)]' : 'text-rose-300'} />
                  <span className="inline-block h-2 w-16 overflow-hidden rounded bg-white/15"><span className="block h-full rounded" style={{ width: `${hud.sanity}%`, background: hud.sanity < 35 ? 'var(--danger)' : '#e88ca0' }} /></span>
                  {hud.sanity}
                </span>
              </div>
              <div className="ml-auto flex gap-1.5 pt-1">
                <button aria-label="Journal" className={btn} onClick={() => go(screen === 'journal' ? 'playing' : 'journal')}><BookOpen size={16} /><span className="hidden sm:inline">Journal</span></button>
                <button aria-label="Hint" className={btn} onClick={() => say(`💡 ${HINTS[Math.min(6, Math.floor(gRef.current.pz / CL))]}`, 6000)}><Lightbulb size={16} /><span className="hidden sm:inline">Hint</span></button>
                <button aria-label={muted ? 'Unmute' : 'Mute'} className={btn} onClick={() => { const m = !muted; setMuted(m); audioRef.current.setMuted(m); }}>{muted ? <VolumeX size={16} /> : <Volume2 size={16} />}</button>
                <button aria-label="Pause" className={btn} onClick={() => go(screen === 'paused' ? 'playing' : 'paused')}><Pause size={16} /></button>
              </div>
            </div>
            <div className="mt-2 flex items-start gap-2">
              <p className="max-w-md rounded-xl bg-black/50 border border-[var(--line)] px-3 py-2 text-sm backdrop-blur [overflow-wrap:anywhere]">🎯 {hud.objective}</p>
              <div className="ml-auto flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[var(--line)] bg-black/55 backdrop-blur" title="Compass to your objective">
                <ArrowUp size={22} className="text-[var(--brass2)] transition-transform duration-150" style={{ transform: `rotate(${hud.bearing}rad)` }} />
              </div>
            </div>
            {hud.dark && <p className="mt-2 inline-block rounded-xl bg-black/70 border border-[var(--danger)] px-3 py-1.5 text-sm text-red-200">🌑 Lights out — sanity draining. It is in the aisle.</p>}
          </div>
        )}

        {/* interact prompt + mobile controls */}
        {screen === 'playing' && (
          <>
            {hud.prompt && (
              <button onClick={interact} className="pulse-glow absolute bottom-36 left-1/2 z-20 -translate-x-1/2 rounded-full border border-[var(--brass)] bg-black/70 px-4 py-2.5 text-sm sm:text-base text-[var(--ink)] backdrop-blur max-w-[92vw] [overflow-wrap:anywhere]">
                <span className="mr-2 rounded bg-[var(--brass)] px-1.5 py-0.5 font-bold text-black">E</span>{hud.prompt}
              </button>
            )}
            <div ref={joyBaseRef} className="absolute bottom-6 left-5 z-20 h-28 w-28 rounded-full border border-[var(--line)] bg-black/35 backdrop-blur touch-none sm:opacity-60"
              onPointerDown={ev => { (ev.target as HTMLElement).setPointerCapture(ev.pointerId); joyMove(ev); }}
              onPointerMove={ev => { if (ev.buttons) joyMove(ev); }} onPointerUp={joyEnd} onPointerCancel={joyEnd}>
              <div className="absolute left-1/2 top-1/2 h-12 w-12 rounded-full bg-[var(--brass)]/80 border border-[var(--brass2)]" style={{ transform: `translate(calc(-50% + ${joyKnob.x}px), calc(-50% + ${joyKnob.y}px))` }} />
            </div>
            <div className="absolute bottom-6 right-5 z-20 flex flex-col items-center gap-2">
              <button aria-label="Jump" className="flex h-14 w-14 items-center justify-center rounded-full border border-[var(--line)] bg-black/50 text-xl backdrop-blur active:scale-95"
                onClick={() => { const gg = gRef.current; if (gg.jumpY === 0) gg.vy = 3.4; }}>⬆</button>
              <button aria-label="Interact" className="flex h-[4.5rem] w-[4.5rem] items-center justify-center rounded-full border-2 border-[var(--brass)] bg-[var(--brass)]/85 text-2xl backdrop-blur active:scale-95" onClick={interact}>✋</button>
            </div>
          </>
        )}

        {/* toast */}
        {toast && screen !== 'start' && (
          <div className="fade-up pointer-events-none absolute bottom-40 sm:bottom-32 left-1/2 z-30 w-[min(34rem,92vw)] -translate-x-1/2 rounded-2xl border border-[var(--line)] bg-black/75 px-4 py-3 text-center text-sm sm:text-base backdrop-blur [overflow-wrap:anywhere]">{toast}</div>
        )}

        {/* START */}
        {screen === 'start' && (
          <div className="absolute inset-0 z-30 overflow-y-auto bg-gradient-to-b from-black/70 via-black/40 to-black/80 px-4 py-8">
            <div className="mx-auto flex min-h-full w-full max-w-2xl flex-col items-center justify-center text-center">
              <p className="flex items-center gap-2 text-sm tracking-[0.3em] text-[var(--brass2)]"><TrainFront size={18} /> RISE2KING</p>
              <h1 className="font-display mt-2 text-[clamp(2.2rem,9vw,4.2rem)] leading-tight font-bold">The Forgotten Train</h1>
              <p className="mt-4 max-w-xl text-base sm:text-lg text-[var(--ink)]/90 [overflow-wrap:anywhere]">
                You wake up inside a moving train with no passengers. Every compartment takes you to a different year —
                2026, 1999, 1975, 1947, 1920, 1885… and something older. Find the seven clues, keep your nerve when the
                lights die, and discover why the train never stops.
              </p>
              {pastJourneys !== null && pastJourneys > 0 && <p className="mt-3 text-sm text-[var(--muted)]">🚂 {pastJourneys} completed {pastJourneys === 1 ? 'journey' : 'journeys'} recorded on this train.</p>}
              <div className="mt-7 flex flex-wrap justify-center gap-3">
                <button onClick={startGame} className="flex items-center gap-2 rounded-full bg-[var(--brass)] px-7 py-3.5 text-lg font-bold text-black active:scale-95 transition"><Play size={20} /> Wake Up</button>
                <button onClick={() => setShowHow(s => !s)} className="flex items-center gap-2 rounded-full border border-[var(--line)] bg-black/55 px-6 py-3.5 text-lg active:scale-95 transition"><HelpCircle size={20} /> How to Play</button>
                <button aria-label={muted ? 'Unmute' : 'Mute'} onClick={() => { const m = !muted; setMuted(m); audioRef.current.setMuted(m); }} className="flex items-center gap-2 rounded-full border border-[var(--line)] bg-black/55 px-5 py-3.5 active:scale-95 transition">{muted ? <VolumeX size={20} /> : <Volume2 size={20} />}</button>
              </div>
              {showHow && (
                <div className="fade-up mt-6 w-full rounded-2xl border border-[var(--line)] bg-black/65 p-5 text-left text-sm sm:text-base backdrop-blur">
                  <ul className="space-y-2 [overflow-wrap:anywhere]">
                    <li>🚶 <b>Move:</b> WASD / arrow keys, or the on-screen joystick. <b>Look:</b> drag mouse or finger.</li>
                    <li>✋ <b>Interact:</b> E or F, tap the prompt, or the hand button. <b>Sprint:</b> Shift. <b>Jump:</b> Space.</li>
                    <li>🔎 Each coach hides one clue and a small puzzle. Collect the clue to unlock the door to the next year.</li>
                    <li>◆ 10 memory fragments are scattered through the train — walk through them to collect.</li>
                    <li>🌑 When the lights die, sanity drains and something stands in the aisle. Restore sanity at a 🏮 lamp.</li>
                    <li>⏳ If the loop timer ends — or your nerve breaks — you wake in 2026 again, but keep your clues.</li>
                    <li>📖 <b>Journal:</b> Tab / J or the button. 🧭 The compass arrow points to your objective.</li>
                  </ul>
                </div>
              )}
              <div className="mt-7 flex flex-wrap justify-center gap-1.5 text-xs sm:text-sm">
                {ERAS.map(e => <span key={e.year} className="rounded-full border border-[var(--line)] bg-black/50 px-3 py-1">{e.year}</span>)}
              </div>
            </div>
          </div>
        )}

        {/* PAUSE */}
        {screen === 'paused' && (
          <div className={modalWrap}><div className="flex min-h-full items-center justify-center"><div className={panel + ' text-center'}>
            <h2 className="font-display text-3xl font-bold">Paused</h2>
            <p className="mt-2 text-[var(--muted)]">The train, impossibly, waits with you. {hud.year} · Clues {hud.clues}/7 · ◆ {hud.frags}/10</p>
            <div className="mt-6 flex flex-col gap-2.5">
              <button className="rounded-full bg-[var(--brass)] py-3 font-bold text-black active:scale-95 transition" onClick={() => go('playing')}>Resume</button>
              <button className="rounded-full border border-[var(--line)] py-3 active:scale-95 transition" onClick={() => go('journal')}>Open Journal</button>
              <button className="rounded-full border border-[var(--line)] py-3 active:scale-95 transition" onClick={playAgain}>Restart the Loop</button>
            </div>
          </div></div></div>
        )}

        {/* CLUE POPUP */}
        {screen === 'clue' && (
          <div className={modalWrap}><div className="flex min-h-full items-center justify-center"><div className={panel}>
            <p className="text-sm tracking-widest text-[var(--brass2)]">CLUE {clueIdx + 1} OF 7 · {ERAS[clueIdx].year}</p>
            <h2 className="font-display mt-1 text-3xl font-bold">{CLUES[clueIdx].icon} {CLUES[clueIdx].title}</h2>
            <p className="mt-4 text-base leading-relaxed [overflow-wrap:anywhere]">{CLUES[clueIdx].text}</p>
            <div className="mt-4 rounded-xl border border-[var(--line)] bg-black/30 p-4">
              <p className="text-xs tracking-widest text-[var(--muted)]">DEDUCTION</p>
              <p className="mt-1 [overflow-wrap:anywhere]">{CLUES[clueIdx].deduction}</p>
            </div>
            <button className="mt-6 w-full rounded-full bg-[var(--brass)] py-3.5 font-bold text-black active:scale-95 transition"
              onClick={() => { go('playing'); say(clueIdx < 6 ? `🔓 Somewhere ahead, a lock turns. The door to ${ERAS[clueIdx + 1].year} is open.` : '🗝️ The golden key is yours. Face the control lever.'); }}>
              {clueIdx < 6 ? `Continue to ${ERAS[clueIdx + 1].year} →` : 'Face the Lever'}
            </button>
          </div></div></div>
        )}

        {/* JOURNAL */}
        {screen === 'journal' && (
          <div className={modalWrap}><div className="flex min-h-full items-center justify-center"><div className={panel}>
            <div className="flex items-start justify-between gap-3">
              <h2 className="font-display text-3xl font-bold">📖 Deduction Journal</h2>
              <button aria-label="Close journal" className="rounded-full border border-[var(--line)] p-2 active:scale-95" onClick={() => go('playing')}><X size={18} /></button>
            </div>
            <p className="mt-1 text-sm text-[var(--muted)]">Clues {hud.clues}/7 · Memory fragments ◆ {hud.frags}/10 · Loop {hud.loops + 1}</p>
            <div className="mt-4 space-y-2.5">
              {CLUES.map((c, k) => (
                <div key={c.title} className={`rounded-xl border p-3.5 ${g.clues[k] ? 'border-[var(--line)] bg-black/30' : 'border-white/10 bg-black/20 opacity-55'}`}>
                  <p className="font-semibold [overflow-wrap:anywhere]">{g.clues[k] ? `${c.icon} ${ERAS[k].year} — ${c.title}` : `❔ ${ERAS[k].year} — not yet found`}</p>
                  {g.clues[k] && <p className="mt-1 text-sm text-[var(--ink)]/85 [overflow-wrap:anywhere]">{c.deduction}</p>}
                </div>
              ))}
            </div>
            <div className="mt-4 rounded-xl border border-[var(--brass)]/50 bg-[var(--brass)]/10 p-4">
              <p className="text-xs tracking-widest text-[var(--brass2)]">CURRENT THEORY</p>
              <p className="mt-1 [overflow-wrap:anywhere]">{theory}</p>
            </div>
            <button className="mt-5 w-full rounded-full bg-[var(--brass)] py-3 font-bold text-black active:scale-95 transition" onClick={() => go('playing')}>Back to the Train</button>
          </div></div></div>
        )}

        {/* CODE */}
        {screen === 'code' && (
          <div className={modalWrap}><div className="flex min-h-full items-center justify-center"><div className={panel + ' text-center'}>
            <KeyRound className="mx-auto text-[var(--brass2)]" size={36} />
            <h2 className="font-display mt-2 text-3xl font-bold">The Locked Suitcase</h2>
            <p className="mt-2 text-[var(--muted)]">A four-digit combination. Scratched beneath the lock: <i>“the year everything changed.”</i></p>
            <input value={code} onChange={e => setCode(e.target.value.replace(/[^0-9]/g, '').slice(0, 4))} inputMode="numeric" placeholder="••••"
              className="mt-5 w-44 rounded-xl border border-[var(--line)] bg-black/40 px-4 py-3 text-center text-3xl tracking-[0.4em] text-[var(--ink)] outline-none focus:border-[var(--brass)]"
              onKeyDown={e => { if (e.key === 'Enter') submitCode(); }} autoFocus />
            {codeErr && <p className="mt-3 text-sm text-[var(--danger)] [overflow-wrap:anywhere]">{codeErr}</p>}
            <div className="mt-6 flex gap-2.5">
              <button className="flex-1 rounded-full border border-[var(--line)] py-3 active:scale-95 transition" onClick={() => go('playing')}>Step Back</button>
              <button className="flex-1 rounded-full bg-[var(--brass)] py-3 font-bold text-black active:scale-95 transition" onClick={submitCode}>Try the Lock</button>
            </div>
          </div></div></div>
        )}

        {/* FINAL CHOICE */}
        {screen === 'choice' && (
          <div className={modalWrap}><div className="flex min-h-full items-center justify-center"><div className={panel}>
            <p className="text-center text-sm tracking-widest text-[var(--brass2)]">THE ENGINE · TIMELESS</p>
            <h2 className="font-display mt-1 text-center text-3xl font-bold">Why does the train never stop?</h2>
            <p className="mt-3 text-center [overflow-wrap:anywhere]">Now you know: it carries every year so nothing is lost, and it needs a king to hold the years together. The golden key turns. Three futures wait. Clues {hud.clues}/7 · ◆ {hud.frags}/10.</p>
            <div className="mt-6 space-y-2.5">
              <button className="w-full rounded-2xl border border-[var(--danger)]/60 bg-[var(--danger)]/10 p-4 text-left active:scale-[0.98] transition" onClick={() => chooseEnding('brake')}>
                <span className="font-display text-xl font-bold">🛑 Pull the Emergency Brake</span>
                <span className="mt-0.5 block text-sm text-[var(--ink)]/80">Stop the train. Free every soul it carries — whatever it costs the years.</span>
              </button>
              <button className="w-full rounded-2xl border border-[var(--brass)]/60 bg-[var(--brass)]/10 p-4 text-left active:scale-[0.98] transition" onClick={() => chooseEnding('conductor')}>
                <span className="font-display text-xl font-bold">👑 Become the Conductor</span>
                <span className="mt-0.5 block text-sm text-[var(--ink)]/80">Take the crown of Rise2King. The train continues — and you rule it.</span>
              </button>
              <button className="w-full rounded-2xl border border-[var(--teal)]/70 bg-[var(--teal)]/15 p-4 text-left active:scale-[0.98] transition" onClick={() => chooseEnding('door')}>
                <span className="font-display text-xl font-bold">🚪 Open the Golden Door</span>
                <span className="mt-0.5 block text-sm text-[var(--ink)]/80">Return to your own year and leave the mystery rolling without you.</span>
              </button>
              <button className="w-full rounded-full border border-[var(--line)] py-2.5 text-sm active:scale-95 transition" onClick={() => go('playing')}>Not yet — step back</button>
            </div>
          </div></div></div>
        )}

        {/* ENDING */}
        {screen === 'ending' && (
          <div className={modalWrap}><div className="flex min-h-full items-center justify-center"><div className={panel + ' text-center'}>
            <div className="text-6xl">{ENDINGS[ending].icon}</div>
            <h2 className="font-display mt-2 text-[clamp(1.8rem,7vw,2.6rem)] font-bold leading-tight">{ENDINGS[ending].title}</h2>
            <p className="mt-4 text-left leading-relaxed [overflow-wrap:anywhere]">{ENDINGS[ending].text}</p>
            <div className="mt-5 flex flex-wrap justify-center gap-1.5 text-sm">
              <span className="rounded-full border border-[var(--line)] bg-black/30 px-3 py-1.5">🔎 Clues {hud.clues}/7</span>
              <span className="rounded-full border border-[var(--line)] bg-black/30 px-3 py-1.5">◆ Fragments {hud.frags}/10</span>
              <span className="rounded-full border border-[var(--line)] bg-black/30 px-3 py-1.5">🔁 Loops {hud.loops + 1}</span>
              {pastJourneys !== null && pastJourneys > 0 && <span className="rounded-full border border-[var(--line)] bg-black/30 px-3 py-1.5">🚂 {pastJourneys} journeys recorded</span>}
            </div>
            {hud.frags === 10 && <p className="mt-3 flex items-center justify-center gap-1.5 text-[var(--brass2)]"><Sparkles size={16} /> Every memory recovered. You remember your name.</p>}
            <button className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-[var(--brass)] py-3.5 font-bold text-black active:scale-95 transition" onClick={playAgain}>
              <RotateCcw size={18} /> Play Again — Wake Up
            </button>
            <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-[var(--muted)]"><Compass size={13} /> Three endings wait aboard. <Clock size={13} /> The train is patient. <Crown size={13} /> <Flame size={13} /> <DoorOpen size={13} /></p>
          </div></div></div>
        )}
      </div>
    </div>
  );
}
