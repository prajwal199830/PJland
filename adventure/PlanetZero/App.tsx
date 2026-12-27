import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Apple, BookOpen, Crown, Droplets, Gem, Heart, Home, Pause, Play, Radio,
  Rocket, ShieldAlert, Sparkles, TriangleAlert, Volume2, VolumeX, Wrench,
  Wind, Zap, X, RotateCcw, ChevronUp, Hand, Check, Signal,
} from 'lucide-react';

/* ============================== data ============================== */
type Vec = { x: number; z: number };
type ItemKind = 'crystal' | 'scrap' | 'water';
type Item = { id: string; kind: ItemKind; x: number; z: number };
type Screen = 'start' | 'playing' | 'paused' | 'dialogue' | 'journal' | 'clue' | 'decode' | 'choice' | 'gameover' | 'ending';

const ITEMS: Item[] = [
  ...[[4,-4],[-6,-9],[9,7],[-11,5],[18,-18],[-20,-38]].map((p,i)=>({id:`scrap${i}`,kind:'scrap' as ItemKind,x:p[0],z:p[1]})),
  ...[[12,-12],[-14,-16],[20,-28],[-28,-31],[6,-38],[34,-48],[-12,-55],[16,-72],[-24,-70],[4,-79]].map((p,i)=>({id:`crystal${i}`,kind:'crystal' as ItemKind,x:p[0],z:p[1]})),
  ...[[-20,-20],[-26,-26],[29,-17],[-8,-62],[22,-57]].map((p,i)=>({id:`water${i}`,kind:'water' as ItemKind,x:p[0],z:p[1]})),
];
const LAKES: (Vec & { r: number })[] = [{x:-23,z:-23,r:7},{x:31,z:-16,r:6},{x:-10,z:-64,r:6}];
const TOXIC: Vec[] = [{x:-4,z:-30},{x:16,z:-42},{x:-18,z:-48},{x:8,z:-58},{x:-30,z:-52}];
const SHIP: Vec = { x: 0, z: 2 };
const TOWER: Vec = { x: 0, z: -86 };
const RUINS: Vec = { x: 24, z: -62 };

const LOGS = [
  { id:'log0', x:19, z:-54, title:'Data Log 1 — Arrival', text:'Colony ship Meridian, year 2149. We made landfall on a violet world. The soil sings at night. We named it Planet Zero — the place where Earth starts again.' },
  { id:'log1', x:29, z:-60, title:'Data Log 2 — The Change', text:'The air rewrote us slowly. Children born here hear the crystals. Their eyes catch teal light. We stopped fearing it. We started listening.' },
  { id:'log2', x:24, z:-68, title:'Data Log 3 — The Creatures', text:'Zib, Luma, Ora — that is what the children call them, and what they call themselves. They are not animals. They are our grandchildren, changed by this world into new shapes.' },
  { id:'log3', x:14, z:-64, title:'Data Log 4 — The Signal', text:'Earth stopped answering a century ago. So we built the tower to keep calling: we are here, we survived, do not send ships blindly — the air will change you too.' },
  { id:'log4', x:5, z:-77, title:'Data Log 5 — The Warning', text:'If you read this, traveller: the signal is not a trap and not a treasure. It is a warning and an invitation. Choose what Earth hears next. Choose well.' },
];

type Creature = {
  id:string; name:string; species:string; x:number; z:number; color:string;
  intro:string; sequence:{glyph:string;label:string}[]; clue:string;
  options:{label:string; correct:boolean; reply:string}[]; word:string; gift:string;
};
const CREATURES: Creature[] = [
  { id:'zib', name:'Zib', species:'small blob', x:-17, z:-27, color:'#2ee6c8',
    intro:'A round teal blob bounces toward you, pats its belly, then points at you with a hopeful squeak.',
    sequence:[{glyph:'●',label:'food'},{glyph:'♥',label:'friend'}],
    clue:'Journal: ● means food. ♥ means friend. Zib is asking, not threatening.',
    options:[
      {label:'Offer a ration and share it',correct:true,reply:'Zib splits the ration in two and pushes half back to you. Sharing is the whole sentence.'},
      {label:'Wave your arms to scare it off',correct:false,reply:'Zib deflates sadly. That read as danger, not dinner.'},
      {label:'Point at the sky and say “home”',correct:false,reply:'Zib looks up, confused. Home is not what it asked about.'},
    ], word:'ZIB-LO — “share-food, be-friend”', gift:'Zib gifts you a Water Sample from the glowing lake.' },
  { id:'luma', name:'Luma', species:'tall deer-like grazer', x:28, z:-34, color:'#c99aff',
    intro:'A tall violet deer-like creature stamps one hoof, ears flat, staring at the toxic plants behind you.',
    sequence:[{glyph:'▲',label:'danger'},{glyph:'⌂',label:'home'}],
    clue:'Journal: ▲ means danger. ⌂ means home. Luma wants its herd safe.',
    options:[
      {label:'Offer it an Energy Crystal',correct:false,reply:'Luma shies from the bright crystal. Food and gifts are not the message.'},
      {label:'Walk the safe path and guide it home',correct:true,reply:'Luma follows your safe line past the toxic plants, then bows its long neck to you.'},
      {label:'Shout loudly to warn everything',correct:false,reply:'The herd scatters. Noise reads as danger here.'},
    ], word:'LU-MAH — “danger behind, home ahead”', gift:'Luma shakes an Energy Crystal loose from its antlers for you.' },
  { id:'ora', name:'Ora', species:'floating jelly', x:11, z:-70, color:'#ff8fc7',
    intro:'A floating jelly drifts down, pulsing in a rhythm — the same rhythm as the signal from the tower.',
    sequence:[{glyph:'⌂',label:'home'},{glyph:'✦',label:'signal / star'}],
    clue:'Journal: ⌂ means home. ✦ is new — it matches the tower signal. Ora is singing homeward.',
    options:[
      {label:'Hide behind a ruin pillar',correct:false,reply:'Ora dims. Hiding reads as refusal.'},
      {label:'Hold up a piece of Metal Scrap',correct:false,reply:'Ora circles the scrap politely, then pulses the rhythm again, slower.'},
      {label:'Hum the signal rhythm back',correct:true,reply:'Ora lights up like a lantern and harmonises. You just answered a hundred-year-old call.'},
    ], word:'O-RA — “home is calling / we still sing”', gift:'Ora drifts toward the ruins, lighting the way to the last data logs.' },
];

const ENDINGS: Record<string,{title:string;text:string}> = {
  warn:{title:'Ending — The Warning Sent',text:'You aim the tower at Earth and send the truth: a colony survived, changed, and asks to be met — not rescued, not mined. Months later, a reply flickers back. It begins: “We hear you.”'},
  leave:{title:'Ending — Leaving Planet Zero',text:'The repaired ship lifts through violet cloud, twin moons sliding past the canopy. Below, three small lights blink in rhythm. You carry their signal home in person.'},
  stay:{title:'Ending — Bridge of Planet Zero',text:'You power down the ship and plant its beacon beside the ruins. Zib rides your shoulder, Luma guards the path, Ora sings overhead. Not a king by conquest — a bridge, by trust. Rise, keeper of Planet Zero.'},
};

/* deterministic decor */
function seeded(n:number){ let s=n; return ()=>{ s=(s*16807)%2147483647; return (s-1)/2147483646; }; }
const rnd = seeded(4242);
const DECOR = Array.from({length:170},(_,i)=>{
  const a=rnd()*Math.PI*2, r=8+rnd()*86;
  return { id:i, x:Math.cos(a)*r, z:-42+Math.sin(a)*r*0.72, kind:i%5, s:0.6+rnd()*1.5, hue:rnd() };
}).filter(d=>Math.hypot(d.x-SHIP.x,d.z-SHIP.z)>9 && Math.hypot(d.x-TOWER.x,d.z-TOWER.z)>8);
const STARS = Array.from({length:160},()=>({x:rnd(),y:rnd()*0.5,s:rnd()*1.8+0.4,tw:rnd()*6.28}));
const COLLIDERS: (Vec&{r:number})[] = [
  {x:SHIP.x,z:SHIP.z,r:4.2},{x:TOWER.x,z:TOWER.z,r:3.4},
  {x:19,z:-60,r:1.4},{x:29,z:-60,r:1.4},{x:24,z:-66,r:1.4},
  ...DECOR.filter(d=>d.kind===3).slice(0,26).map(d=>({x:d.x,z:d.z,r:1.1*d.s})),
];

/* ============================== game state ============================== */
type GState = ReturnType<typeof freshState>;
function freshState(){
  return {
    px:0, pz:10, py:0, vy:0, yaw:0, face:Math.PI, walk:0, moving:false,
    health:100, oxygen:100, energy:100, trust:10,
    inv:{crystal:0,scrap:0,water:0} as Record<ItemKind,number>,
    got:{crystal:0,scrap:0,water:0} as Record<ItemKind,number>,
    taken:new Set<string>(), creaturesDone:new Set<string>(), logs:new Set<string>(),
    phase:0, oxygenFixed:false, translator:false, engine:false,
    pred:{x:-6,z:-46,a:0}, meteors:[] as {x:number;z:number;t:number;struck:boolean}[],
    meteorTimer:16, dmgCd:0, beepTimer:0, time:0, startedAt:Date.now(),
    decodeTarget:55+Math.floor(Math.random()*32), toast:'', toastT:0, shake:0,
    prompt:'', promptKind:'', promptId:'',
  };
}

async function api(action:string, args:Record<string,unknown>){
  const res = await fetch("actions",{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action,args})});
  const json = await res.json().catch(()=>({}));
  if(!res.ok || json.error) throw new Error(json.error || `Request failed (${res.status})`);
  return json.data;
}

const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
const dist=(x1:number,z1:number,x2:number,z2:number)=>Math.hypot(x2-x1,z2-z1);

export default function App(){
  const canvasRef=useRef<HTMLCanvasElement|null>(null);
  const gRef=useRef<GState>(freshState());
  const keysRef=useRef<Set<string>>(new Set());
  const joyRef=useRef<{x:number;y:number}>({x:0,y:0});
  const screenRef=useRef<Screen>('start');
  const audioRef=useRef<{ctx:AudioContext;master:GainNode}|null>(null);
  const savedEndingRef=useRef(false);

  const [screen,setScreenState]=useState<Screen>('start');
  const [hud,setHud]=useState(()=>snapshot(gRef.current));
  const [muted,setMuted]=useState(false);
  const mutedRef=useRef(false);
  const [creature,setCreature]=useState<Creature|null>(null);
  const [dialogueMsg,setDialogueMsg]=useState('');
  const [dialogueDone,setDialogueDone]=useState(false);
  const [clue,setClue]=useState<typeof LOGS[number]|null>(null);
  const [freq,setFreq]=useState(30);
  const [decodeMsg,setDecodeMsg]=useState('');
  const [ending,setEnding]=useState<string>('');
  const [endingSaved,setEndingSaved]=useState('');
  const [pastEndings,setPastEndings]=useState<string[]>([]);
  const [joyKnob,setJoyKnob]=useState({x:0,y:0});
  const [sprintTouch,setSprintTouch]=useState(false);
  const sprintTouchRef=useRef(false);

  const setScreen=useCallback((s:Screen)=>{ screenRef.current=s; setScreenState(s); },[]);

  function snapshot(g:GState){
    return { health:g.health,oxygen:g.oxygen,energy:g.energy,trust:g.trust,phase:g.phase,
      inv:{...g.inv},got:{...g.got},logs:g.logs.size,creatures:g.creaturesDone.size,
      oxygenFixed:g.oxygenFixed,translator:g.translator,engine:g.engine,
      prompt:g.prompt,toast:g.toastT>0?g.toast:'',yaw:g.yaw,
      signal:clamp(Math.round(100-dist(g.px,g.pz,TOWER.x,TOWER.z)*0.95),2,100),
      objective:objective(g), target:objectiveTarget(g), px:g.px, pz:g.pz };
  }
  function objective(g:GState):string{
    switch(g.phase){
      case 0: return g.inv.scrap>=3?'Return to the ship — repair the oxygen system (F)':`Wake up. Collect Metal Scrap ${Math.min(g.inv.scrap,3)}/3 to repair oxygen`;
      case 1: return g.inv.crystal>=4?'Return to the ship — power the translator (F)':`Explore. Collect Energy Crystals ${Math.min(g.inv.crystal,4)}/4 for the translator`;
      case 2: return `Meet the creatures and earn their trust (${g.creaturesDone.size}/3)`;
      case 3: return `Follow the signal to the ruins — recover data logs (${g.logs.size}/5)`;
      case 4: return 'Reach the signal tower and decode the transmission (F)';
      default: return g.engine?'Everything is ready. Interact with the ship and choose your ending (F)'
        :`Repair the engine at the ship — needs 3 Scrap, 3 Crystals, 3 Water (have ${g.inv.scrap}/${g.inv.crystal}/${g.inv.water})`;
    }
  }
  function nearestItem(g:GState,kind:ItemKind):Vec|null{
    let best:Item|null=null,bd=1e9;
    for(const it of ITEMS){ if(it.kind!==kind||g.taken.has(it.id))continue; const d=dist(g.px,g.pz,it.x,it.z); if(d<bd){bd=d;best=it;} }
    return best;
  }
  function objectiveTarget(g:GState):Vec{
    if(g.phase===0) return g.inv.scrap>=3?SHIP:(nearestItem(g,'scrap')||SHIP);
    if(g.phase===1) return g.inv.crystal>=4?SHIP:(nearestItem(g,'crystal')||SHIP);
    if(g.phase===2){ const c=CREATURES.find(c=>!g.creaturesDone.has(c.id)); return c||RUINS; }
    if(g.phase===3){ const l=LOGS.find(l=>!g.logs.has(l.id)); return l||TOWER; }
    if(g.phase===4) return TOWER;
    if(!g.engine){
      if(g.inv.scrap<3){const t=nearestItem(g,'scrap'); if(t)return t;}
      if(g.inv.crystal<3){const t=nearestItem(g,'crystal'); if(t)return t;}
      if(g.inv.water<3){const t=nearestItem(g,'water'); if(t)return t;}
    }
    return SHIP;
  }

  /* ---------- audio ---------- */
  const ensureAudio=useCallback(()=>{
    if(audioRef.current){ audioRef.current.ctx.resume().catch(()=>{}); return; }
    try{
      const ctx=new AudioContext();
      const master=ctx.createGain(); master.gain.value=mutedRef.current?0:0.5; master.connect(ctx.destination);
      const hum=ctx.createOscillator(); hum.type='sine'; hum.frequency.value=54;
      const hum2=ctx.createOscillator(); hum2.type='triangle'; hum2.frequency.value=108.5;
      const hg=ctx.createGain(); hg.gain.value=0.035;
      hum.connect(hg); hum2.connect(hg); hg.connect(master); hum.start(); hum2.start();
      audioRef.current={ctx,master};
    }catch{ /* audio unavailable */ }
  },[]);
  const beep=useCallback((f:number,dur=0.12,type:OscillatorType='sine',vol=0.12)=>{
    const a=audioRef.current; if(!a||mutedRef.current) return;
    try{
      const o=a.ctx.createOscillator(), gn=a.ctx.createGain();
      o.type=type; o.frequency.value=f;
      gn.gain.setValueAtTime(vol,a.ctx.currentTime);
      gn.gain.exponentialRampToValueAtTime(0.001,a.ctx.currentTime+dur);
      o.connect(gn); gn.connect(a.master); o.start(); o.stop(a.ctx.currentTime+dur);
    }catch{ /* ignore */ }
  },[]);
  const toggleMute=()=>{ const m=!muted; setMuted(m); mutedRef.current=m;
    if(audioRef.current) audioRef.current.master.gain.value=m?0:0.5; };

  const toast=(g:GState,msg:string)=>{ g.toast=msg; g.toastT=4.5; };

  /* ---------- past endings (shared records) ---------- */
  useEffect(()=>{
    api("records.list",{collection:'planet_zero_endings',limit:50})
      .then((data:any)=>{ const recs=data?.records||[]; setPastEndings(recs.map((r:any)=>String(r.value?.endingTitle||r.value?.ending||'Unknown ending'))); })
      .catch(()=>{ /* preview without backend */ });
  },[]);

  /* ---------- interaction ---------- */
  const interact=useCallback(()=>{
    const g=gRef.current; if(screenRef.current!=='playing') return;
    ensureAudio();
    const kind=g.promptKind, id=g.promptId;
    if(!kind) return;
    if(kind==='item'){
      const it=ITEMS.find(i=>i.id===id); if(!it||g.taken.has(id))return;
      g.taken.add(id); g.inv[it.kind]++; g.got[it.kind]++;
      if(it.kind==='water'){ g.oxygen=clamp(g.oxygen+22,0,100); }
      beep(it.kind==='crystal'?1180:it.kind==='water'?720:440,0.16,'sine',0.14);
      toast(g, it.kind==='crystal'?`Energy Crystal collected (${g.got.crystal}/10)`
        : it.kind==='scrap'?`Metal Scrap collected (${g.got.scrap}/6)`
        : `Water Sample collected (${g.got.water}/5) · Oxygen +22`);
    } else if(kind==='log'){
      const log=LOGS.find(l=>l.id===id); if(!log)return;
      if(!g.logs.has(id)){ g.logs.add(id); beep(880,0.25,'triangle',0.14);
        if(g.phase===3&&g.logs.size>=5){ g.phase=4; } }
      setClue(log); setScreen('clue');
    } else if(kind==='creature'){
      const c=CREATURES.find(c=>c.id===id); if(!c)return;
      if(!g.translator){ toast(g,`${c.name} makes sounds you cannot understand yet. The translator needs power.`); beep(220,0.2,'square',0.06); return; }
      if(g.creaturesDone.has(id)){ toast(g,`${c.name} trusts you. ${c.id==='zib'?'Zib bounces along behind you.':'It watches you warmly.'}`); beep(980,0.14); return; }
      setCreature(c); setDialogueMsg(''); setDialogueDone(false); setScreen('dialogue'); beep(660,0.18,'triangle',0.1);
    } else if(kind==='ship'){
      g.oxygen=clamp(g.oxygen+45,0,100); g.health=clamp(g.health+25,0,100);
      if(g.phase===0){
        if(g.inv.scrap>=3){ g.inv.scrap-=3; g.oxygenFixed=true; g.phase=1; beep(520,0.3,'triangle',0.16); setTimeout(()=>beep(780,0.3,'triangle',0.16),140);
          toast(g,'Oxygen system repaired. Now find 4 Energy Crystals for the translator.'); }
        else toast(g,`Oxygen system needs 3 Metal Scrap (have ${g.inv.scrap}). Ship refilled your suit a little.`);
      } else if(g.phase===1){
        if(g.inv.crystal>=4){ g.inv.crystal-=4; g.translator=true; g.phase=2; beep(880,0.35,'sine',0.16);
          toast(g,'Translator online. Journal updated (J). Go meet the creatures.'); }
        else toast(g,`Translator needs 4 Energy Crystals (have ${g.inv.crystal}).`);
      } else if(g.phase===5&&!g.engine){
        if(g.inv.scrap>=3&&g.inv.crystal>=3&&g.inv.water>=3){
          g.inv.scrap-=3; g.inv.crystal-=3; g.inv.water-=3; g.engine=true;
          beep(440,0.4,'triangle',0.16); setTimeout(()=>beep(660,0.4,'triangle',0.16),180); setTimeout(()=>beep(990,0.5,'triangle',0.16),380);
          toast(g,'Engine repaired. The ship can fly. Interact again to choose your ending.');
        } else toast(g,`Engine needs 3 Scrap, 3 Crystals, 3 Water (have ${g.inv.scrap}/${g.inv.crystal}/${g.inv.water}).`);
      } else if(g.phase===5&&g.engine){
        setScreen('choice'); beep(740,0.25,'triangle',0.12);
      } else toast(g,'Ship systems hum. Oxygen and health topped up.');
    } else if(kind==='tower'){
      if(g.phase<4){ toast(g,g.phase<3?'The tower signal is locked behind patterns you do not understand yet.':'Recover all 5 data logs first — the ruins hold the decoding key.'); beep(240,0.2,'square',0.06); }
      else if(g.phase===4){ setDecodeMsg(''); setScreen('decode'); beep(1040,0.2,'sine',0.1); }
      else toast(g,'The tower sings your decoded reply pattern into the dark.');
    }
    setHud(snapshot(g));
  },[ensureAudio,beep,setScreen]);

  const answerCreature=(opt:Creature['options'][number])=>{
    const g=gRef.current; if(!creature)return;
    if(opt.correct){
      g.creaturesDone.add(creature.id); g.trust=clamp(g.trust+25,0,100);
      if(creature.id==='zib'){ g.inv.water++; g.got.water=Math.min(5,g.got.water+1); }
      if(creature.id==='luma'){ g.inv.crystal++; g.got.crystal=Math.min(10,g.got.crystal+1); }
      setDialogueMsg(`${opt.reply} ${creature.gift} Trust +25. Journal learned: ${creature.word}`);
      setDialogueDone(true); beep(880,0.25,'sine',0.14); setTimeout(()=>beep(1320,0.3,'sine',0.12),150);
      if(g.creaturesDone.size>=3&&g.phase===2){ g.phase=g.logs.size>=5?4:3; }
    } else {
      g.trust=clamp(g.trust-8,0,100);
      setDialogueMsg(`${opt.reply} Trust −8. Hint: ${creature.clue}`);
      beep(196,0.3,'square',0.07);
    }
    setHud(snapshot(g));
  };

  const tryDecode=()=>{
    const g=gRef.current; const diff=Math.abs(freq-g.decodeTarget);
    if(diff<=4){
      g.phase=5; beep(1046,0.4,'sine',0.16); setTimeout(()=>beep(1568,0.5,'sine',0.14),200);
      toast(g,'Signal decoded: “WE ARE THE CHILDREN OF EARTH. DO NOT COME BLIND.” Repair the engine, then choose.');
      setScreen('playing');
    } else {
      setDecodeMsg(diff<12?'Very close — the waveforms nearly overlap. Nudge the frequency.':'No lock. Compare the two waveforms and slide toward the match.');
      beep(220,0.2,'square',0.06);
    }
    setHud(snapshot(g));
  };

  const chooseEnding=(key:string)=>{
    const g=gRef.current; setEnding(key); setScreen('ending'); beep(784,0.5,'triangle',0.15);
    if(!savedEndingRef.current){
      savedEndingRef.current=true;
      const minutes=Math.max(1,Math.round((Date.now()-g.startedAt)/60000));
      api("records.create",{collection:'planet_zero_endings',value:{
        ending:key, endingTitle:ENDINGS[key].title, trust:g.trust, logs:g.logs.size,
        crystals:g.got.crystal, minutes, finishedAt:new Date().toISOString(),
      }}).then(()=>{ setEndingSaved('Expedition recorded in the shared log.'); setPastEndings(p=>[ENDINGS[key].title,...p]); })
        .catch(()=>setEndingSaved(''));
    }
  };

  const restart=(toPlaying:boolean)=>{
    gRef.current=freshState(); savedEndingRef.current=false;
    setCreature(null); setClue(null); setEnding(''); setEndingSaved(''); setFreq(30);
    setHud(snapshot(gRef.current)); setScreen(toPlaying?'playing':'start');
    if(toPlaying) ensureAudio();
  };
  const respawn=()=>{
    const g=gRef.current; g.px=0; g.pz=10; g.py=0; g.vy=0; g.health=70; g.oxygen=85; g.trust=clamp(g.trust-5,0,100);
    g.pred={x:-6,z:-46,a:0}; g.meteors=[]; setScreen('playing'); toast(g,'You wake beside the ship. The planet gave you another chance. Trust −5.');
    setHud(snapshot(g));
  };

  /* ---------- keyboard ---------- */
  useEffect(()=>{
    const down=(e:KeyboardEvent)=>{
      const k=e.key.toLowerCase();
      if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k)) e.preventDefault();
      keysRef.current.add(k);
      if(k==='f') interact();
      if(k==='j'){ if(screenRef.current==='playing')setScreen('journal'); else if(screenRef.current==='journal')setScreen('playing'); }
      if(k==='p'||k==='escape'){
        if(screenRef.current==='playing')setScreen('paused');
        else if(screenRef.current==='paused'||screenRef.current==='journal')setScreen('playing');
      }
      if(k==='m') toggleMute();
      if(k===' '&&screenRef.current==='playing'){ const g=gRef.current; if(g.py<=0.01){ g.vy=6.2; beep(500,0.1,'sine',0.05);} }
    };
    const up=(e:KeyboardEvent)=>keysRef.current.delete(e.key.toLowerCase());
    window.addEventListener('keydown',down); window.addEventListener('keyup',up);
    return ()=>{ window.removeEventListener('keydown',down); window.removeEventListener('keyup',up); };
  },[interact,beep,setScreen,muted]);

  /* ---------- main loop + renderer ---------- */
  useEffect(()=>{
    let raf=0; let last=performance.now(); let hudT=0;
    const loop=(now:number)=>{
      raf=requestAnimationFrame(loop);
      const dt=Math.min(0.05,(now-last)/1000); last=now;
      const g=gRef.current;
      if(screenRef.current==='playing') update(g,dt);
      else { g.time+=dt; if(g.toastT>0)g.toastT-=dt; }
      draw(g);
      hudT+=dt; if(hudT>0.12){ hudT=0; setHud(snapshot(g)); }
    };
    raf=requestAnimationFrame(loop);
    return ()=>cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[beep]);

  function update(g:GState,dt:number){
    g.time+=dt; if(g.toastT>0)g.toastT-=dt; if(g.dmgCd>0)g.dmgCd-=dt; if(g.shake>0)g.shake-=dt*2;
    const keys=keysRef.current;
    let ix=joyRef.current.x, iz=joyRef.current.y;
    if(keys.has('w')||keys.has('arrowup'))iz-=1;
    if(keys.has('s')||keys.has('arrowdown'))iz+=1;
    if(keys.has('a')||keys.has('arrowleft'))ix-=1;
    if(keys.has('d')||keys.has('arrowright'))ix+=1;
    if(keys.has('q'))g.yaw-=1.9*dt;
    if(keys.has('e'))g.yaw+=1.9*dt;
    const mag=Math.hypot(ix,iz);
    const sprint=(keys.has('shift')||sprintTouchRef.current)&&g.energy>2&&mag>0.1;
    const speed=sprint?13.5:8;
    g.moving=mag>0.12;
    if(g.moving){
      const nx=ix/Math.max(1,mag), nz=iz/Math.max(1,mag);
      const fx=Math.sin(g.yaw), fz=-Math.cos(g.yaw), rx=Math.cos(g.yaw), rz=Math.sin(g.yaw);
      const mx=(fx*-nz+rx*nx), mz=(fz*-nz+rz*nx);
      g.px+=mx*speed*dt; g.pz+=mz*speed*dt;
      g.face=Math.atan2(mx,-mz); g.walk+=dt*(sprint?13:9);
      if(sprint)g.energy=clamp(g.energy-16*dt,0,100);
    }
    if(!sprint)g.energy=clamp(g.energy+11*dt,0,100);
    // low-gravity jump
    if(g.py>0||g.vy>0){ g.py+=g.vy*dt; g.vy-=7.5*dt; if(g.py<=0){g.py=0;g.vy=0;} }
    // bounds + collisions
    const bd=Math.hypot(g.px,g.pz+42);
    if(bd>92){ g.px*=(92/bd); g.pz=-42+(g.pz+42)*(92/bd); }
    for(const c of COLLIDERS){
      const d=dist(g.px,g.pz,c.x,c.z);
      if(d<c.r&&d>0.001){ g.px=c.x+(g.px-c.x)/d*c.r; g.pz=c.z+(g.pz-c.z)/d*c.r; }
    }
    // oxygen / health
    const nearShip=dist(g.px,g.pz,SHIP.x,SHIP.z)<11;
    const lowO2Zone=g.pz<-52;
    if(nearShip){ g.oxygen=clamp(g.oxygen+14*dt,0,100); g.health=clamp(g.health+3*dt,0,100); }
    else g.oxygen=clamp(g.oxygen-(g.oxygenFixed?0.32:0.6)*dt-(lowO2Zone?0.55*dt:0),0,100);
    if(g.oxygen<=0){ g.health-=4.5*dt; if(Math.random()<dt*0.7)toast(g,'Oxygen empty! Get back to the ship or find a Water Sample.'); }
    // toxic plants
    for(const t of TOXIC){
      if(dist(g.px,g.pz,t.x,t.z)<2.4&&g.py<1){
        g.health-=7*dt; g.oxygen=clamp(g.oxygen-3*dt,0,100);
        if(Math.random()<dt*0.8)toast(g,'Toxic spores! Move away from the pink plants.');
      }
    }
    // predator
    const p=g.pred; const pd=dist(g.px,g.pz,p.x,p.z);
    if(pd<15&&g.phase>=1){
      const a=Math.atan2(g.px-p.x,g.pz-p.z); p.a=a;
      p.x+=Math.sin(a)*6.4*dt; p.z+=Math.cos(a)*6.4*dt;
      if(pd<2.1&&g.dmgCd<=0){ g.health-=13; g.dmgCd=1.4; g.shake=1; beep(140,0.3,'sawtooth',0.14);
        toast(g,'The predator lunges! Sprint (Shift) or jump away.'); }
    } else {
      p.a+=dt*0.35; p.x=-6+Math.cos(p.a)*13; p.z=-46+Math.sin(p.a)*9;
    }
    // meteors
    if(g.phase>=1){
      g.meteorTimer-=dt;
      if(g.meteorTimer<=0){ g.meteorTimer=17+Math.random()*8;
        for(let i=0;i<3;i++)g.meteors.push({x:g.px+(Math.random()-0.5)*22,z:g.pz+(Math.random()-0.5)*22,t:2.1,struck:false});
        toast(g,'Meteor shower incoming — leave the red rings!'); beep(320,0.35,'square',0.08);
      }
    }
    for(const m of g.meteors){
      m.t-=dt;
      if(m.t<=0&&!m.struck){ m.struck=true; beep(90,0.5,'sawtooth',0.16); g.shake=Math.max(g.shake,0.6);
        if(dist(g.px,g.pz,m.x,m.z)<3.2&&g.py<1.2){ g.health-=18; toast(g,'Meteor impact! Health −18.'); } }
    }
    g.meteors=g.meteors.filter(m=>m.t>-0.7);
    // scanner beeps
    if(g.phase>=3){
      const strength=clamp(100-dist(g.px,g.pz,TOWER.x,TOWER.z)*0.95,2,100);
      g.beepTimer-=dt;
      if(g.beepTimer<=0){ g.beepTimer=clamp(1.7-strength/70,0.28,1.7); beep(900+strength*5,0.07,'sine',0.045); }
    }
    if(g.health<=0){ g.health=0; setScreen('gameover'); beep(160,0.8,'sawtooth',0.12); }
    // nearest interactable
    computePrompt(g);
  }

  function computePrompt(g:GState){
    let best=''; let kind=''; let id=''; let bd=1e9;
    const consider=(x:number,z:number,r:number,label:string,k:string,i:string)=>{
      const d=dist(g.px,g.pz,x,z); if(d<r&&d<bd){bd=d;best=label;kind=k;id=i;}
    };
    for(const it of ITEMS) if(!g.taken.has(it.id))
      consider(it.x,it.z,3.6,it.kind==='crystal'?'Collect Energy Crystal':it.kind==='scrap'?'Collect Metal Scrap':'Collect Water Sample','item',it.id);
    for(const l of LOGS) consider(l.x,l.z,3.8,g.logs.has(l.id)?'Replay data log':'Recover data log','log',l.id);
    for(const c of CREATURES) consider(c.x,c.z,4.4,g.creaturesDone.has(c.id)?`Greet ${c.name}`:`Talk to ${c.name} (${c.species})`,'creature',c.id);
    consider(SHIP.x,SHIP.z,7.5,'Use the crashed ship','ship','ship');
    consider(TOWER.x,TOWER.z,7,'Use the signal tower','tower','tower');
    g.prompt=best; g.promptKind=kind; g.promptId=id;
  }

  /* ---------- canvas renderer (procedural 3D projection) ---------- */
  function draw(g:GState){
    const canvas=canvasRef.current; if(!canvas)return;
    const parent=canvas.parentElement; if(!parent)return;
    const W=parent.clientWidth,H=parent.clientHeight; if(W<10||H<10)return;
    const dpr=Math.min(2,window.devicePixelRatio||1);
    if(canvas.width!==Math.round(W*dpr)||canvas.height!==Math.round(H*dpr)){canvas.width=W*dpr;canvas.height=H*dpr;}
    const ctx=canvas.getContext('2d'); if(!ctx)return;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    const t=g.time;
    const shakeX=g.shake>0?(Math.random()-0.5)*8*g.shake:0;
    const horizon=H*0.42;
    // sky
    const sky=ctx.createLinearGradient(0,0,0,horizon*1.4);
    sky.addColorStop(0,'#120826'); sky.addColorStop(0.6,'#33135e'); sky.addColorStop(1,'#6d2a7a');
    ctx.fillStyle=sky; ctx.fillRect(0,0,W,horizon+2);
    // stars
    for(const s of STARS){
      const x=(((s.x-g.yaw*0.06)%1)+1)%1*W, y=s.y*H;
      ctx.globalAlpha=0.45+0.55*Math.abs(Math.sin(t*1.4+s.tw));
      ctx.fillStyle='#e9e2ff'; ctx.beginPath(); ctx.arc(x,y,s.s,0,6.29); ctx.fill();
    }
    ctx.globalAlpha=1;
    // twin moons
    const moon=(fx:number,fy:number,r:number,c:string)=>{
      const x=(((fx-g.yaw*0.045)%1.3)+1.3)%1.3*W-W*0.15, y=fy*H;
      const gr=ctx.createRadialGradient(x-r*0.3,y-r*0.3,r*0.2,x,y,r);
      gr.addColorStop(0,'#ffffff'); gr.addColorStop(1,c);
      ctx.fillStyle=gr; ctx.beginPath(); ctx.arc(x,y,r,0,6.29); ctx.fill();
      ctx.fillStyle='rgba(90,60,140,.35)';
      ctx.beginPath(); ctx.arc(x+r*0.25,y+r*0.15,r*0.18,0,6.29); ctx.fill();
      ctx.beginPath(); ctx.arc(x-r*0.3,y+r*0.35,r*0.12,0,6.29); ctx.fill();
    };
    moon(0.78,0.14,Math.min(46,W*0.07),'#b7a6e8');
    moon(0.9,0.24,Math.min(26,W*0.04),'#8fe8d8');
    // mountains
    ctx.fillStyle='#2a1450'; ctx.beginPath(); ctx.moveTo(0,horizon);
    for(let x=0;x<=W;x+=24){
      const n=Math.sin((x/W*9)+g.yaw*2.2)*0.5+Math.sin((x/W*23)+g.yaw*5)*0.3;
      ctx.lineTo(x,horizon-26-Math.abs(n)*64);
    }
    ctx.lineTo(W,horizon); ctx.closePath(); ctx.fill();
    // ground
    const gr2=ctx.createLinearGradient(0,horizon,0,H);
    gr2.addColorStop(0,'#4a1e6e'); gr2.addColorStop(0.45,'#34155c'); gr2.addColorStop(1,'#1c0b3d');
    ctx.fillStyle=gr2; ctx.fillRect(0,horizon,W,H-horizon);

    // camera
    const fx=Math.sin(g.yaw), fz=-Math.cos(g.yaw), rx=Math.cos(g.yaw), rz=Math.sin(g.yaw);
    const camX=g.px-fx*10.5, camZ=g.pz-fz*10.5, camH=6.2+g.py*0.55;
    const focal=H*0.95;
    const proj=(x:number,z:number,h=0)=>{
      const dx=x-camX, dz=z-camZ;
      const cz=dx*fx+dz*fz, cx=dx*rx+dz*rz;
      if(cz<0.6)return null;
      return { x:W/2+shakeX+(cx/cz)*focal, y:horizon+((camH-h)/cz)*focal, s:focal/cz, z:cz };
    };
    // ground grid dots
    ctx.fillStyle='rgba(46,230,200,.20)';
    const gx0=Math.round(g.px/6)*6, gz0=Math.round(g.pz/6)*6;
    for(let i=-8;i<=8;i++)for(let j=-10;j<=4;j++){
      const p=proj(gx0+i*6,gz0+j*6); if(!p||p.y>H)continue;
      ctx.beginPath(); ctx.ellipse(p.x,p.y,Math.max(1,p.s*0.14),Math.max(0.5,p.s*0.05),0,0,6.29); ctx.fill();
    }
    // lakes
    for(const lake of LAKES){
      const p=proj(lake.x,lake.z); if(!p)continue;
      const w=lake.r*p.s, h=w*0.26;
      const lg=ctx.createRadialGradient(p.x,p.y,2,p.x,p.y,w);
      lg.addColorStop(0,'rgba(120,255,235,.85)'); lg.addColorStop(0.7,'rgba(30,180,200,.55)'); lg.addColorStop(1,'rgba(30,120,200,0)');
      ctx.fillStyle=lg; ctx.beginPath(); ctx.ellipse(p.x,p.y,w,h,0,0,6.29); ctx.fill();
      ctx.strokeStyle='rgba(180,255,245,.5)'; ctx.lineWidth=Math.max(1,p.s*0.04);
      ctx.beginPath(); ctx.ellipse(p.x,p.y,w*(0.55+0.08*Math.sin(t*2)),h*0.55,0,0,6.29); ctx.stroke();
    }
    // meteor warning rings
    for(const m of g.meteors){
      const p=proj(m.x,m.z); if(!p)continue;
      ctx.strokeStyle=m.struck?'rgba(255,160,60,.9)':'rgba(255,60,80,.95)';
      ctx.lineWidth=3; ctx.beginPath();
      ctx.ellipse(p.x,p.y,3.2*p.s,3.2*p.s*0.3,0,0,6.29); ctx.stroke();
      if(!m.struck){ ctx.fillStyle='rgba(255,60,80,.18)'; ctx.beginPath(); ctx.ellipse(p.x,p.y,3.2*p.s,3.2*p.s*0.3,0,0,6.29); ctx.fill(); }
      else { ctx.fillStyle='rgba(255,190,90,.85)'; ctx.beginPath(); ctx.arc(p.x,p.y-p.s*1.2,p.s*1.1,0,6.29); ctx.fill(); }
    }
    // objective beacon
    const target=objectiveTarget(g);
    const bp=proj(target.x,target.z);
    if(bp&&screenRef.current!=='start'){
      const bg=ctx.createLinearGradient(0,bp.y-bp.s*9,0,bp.y);
      bg.addColorStop(0,'rgba(255,200,87,0)'); bg.addColorStop(1,'rgba(255,200,87,.55)');
      ctx.fillStyle=bg; const bw=Math.max(3,bp.s*0.5);
      ctx.fillRect(bp.x-bw/2,bp.y-bp.s*9,bw,bp.s*9);
      ctx.fillStyle='#ffc857'; ctx.save(); ctx.translate(bp.x,bp.y-bp.s*9.4+Math.sin(t*3)*4); ctx.rotate(Math.PI/4);
      const ds=Math.max(5,bp.s*0.4); ctx.fillRect(-ds/2,-ds/2,ds,ds); ctx.restore();
    }

    type Ent={z:number;fn:()=>void};
    const ents:Ent[]=[];
    const add=(x:number,z:number,fn:(p:{x:number;y:number;s:number})=>void,h=0)=>{
      const p=proj(x,z,h); if(!p||p.z>150)return;
      ents.push({z:p.z,fn:()=>fn(p)});
    };
    const shadow=(p:{x:number;y:number;s:number},w:number)=>{
      ctx.fillStyle='rgba(8,2,24,.45)'; ctx.beginPath();
      ctx.ellipse(p.x,p.y,w*p.s,w*p.s*0.26,0,0,6.29); ctx.fill();
    };
    // decor
    for(const d of DECOR){
      add(d.x,d.z,(p)=>{
        const s=p.s*d.s;
        if(d.kind===0){ // glowing plant
          ctx.strokeStyle='#1e8f7a'; ctx.lineWidth=Math.max(1.5,s*0.09);
          ctx.beginPath(); ctx.moveTo(p.x,p.y); ctx.quadraticCurveTo(p.x+s*0.3,p.y-s*1.1,p.x+Math.sin(t*2+d.id)*s*0.25,p.y-s*1.7); ctx.stroke();
          ctx.fillStyle=d.hue>0.5?'#2ee6c8':'#ff8fc7';
          ctx.shadowColor=ctx.fillStyle as string; ctx.shadowBlur=12;
          ctx.beginPath(); ctx.arc(p.x+Math.sin(t*2+d.id)*s*0.25,p.y-s*1.8,s*0.3,0,6.29); ctx.fill(); ctx.shadowBlur=0;
        } else if(d.kind===1){ // crystal cluster
          ctx.fillStyle='rgba(120,90,255,.9)'; ctx.shadowColor='#9d6bff'; ctx.shadowBlur=10;
          for(const [ox,hh] of [[-0.4,1.2],[0,1.9],[0.45,1.0]] as const){
            ctx.beginPath(); ctx.moveTo(p.x+ox*s-s*0.28,p.y); ctx.lineTo(p.x+ox*s,p.y-hh*s); ctx.lineTo(p.x+ox*s+s*0.28,p.y); ctx.closePath(); ctx.fill();
          }
          ctx.shadowBlur=0;
        } else if(d.kind===2){ // mushroom tree
          ctx.fillStyle='#5b3a9e'; ctx.fillRect(p.x-s*0.14,p.y-s*1.6,s*0.28,s*1.6);
          ctx.fillStyle=d.hue>0.5?'#7a3fd1':'#1fae9c';
          ctx.beginPath(); ctx.ellipse(p.x,p.y-s*1.75,s*1.05,s*0.42,0,Math.PI,0); ctx.fill();
          ctx.fillStyle='rgba(255,255,255,.75)';
          ctx.beginPath(); ctx.arc(p.x-s*0.4,p.y-s*1.95,s*0.12,0,6.29); ctx.arc(p.x+s*0.35,p.y-s*2.05,s*0.1,0,6.29); ctx.fill();
        } else if(d.kind===3){ // rock
          shadow(p,1.1*d.s);
          ctx.fillStyle='#4b3480'; ctx.beginPath();
          ctx.moveTo(p.x-s*1.1,p.y); ctx.lineTo(p.x-s*0.6,p.y-s*1.3); ctx.lineTo(p.x+s*0.3,p.y-s*1.7);
          ctx.lineTo(p.x+s*1.1,p.y-s*0.5); ctx.lineTo(p.x+s*0.9,p.y); ctx.closePath(); ctx.fill();
          ctx.fillStyle='rgba(180,150,255,.35)'; ctx.beginPath();
          ctx.moveTo(p.x-s*0.6,p.y-s*1.3); ctx.lineTo(p.x+s*0.3,p.y-s*1.7); ctx.lineTo(p.x+s*0.2,p.y-s*0.7); ctx.closePath(); ctx.fill();
        } else { // floating rock
          const fy=p.y-s*4.2+Math.sin(t*0.9+d.id*1.7)*s*0.35;
          ctx.fillStyle='#5a4196'; ctx.beginPath();
          ctx.moveTo(p.x-s*0.9,fy); ctx.lineTo(p.x+s*0.9,fy); ctx.lineTo(p.x+s*0.25,fy+s*1.1); ctx.lineTo(p.x-s*0.3,fy+s*0.8);
          ctx.closePath(); ctx.fill();
          ctx.fillStyle='#2ee6c8'; ctx.shadowColor='#2ee6c8'; ctx.shadowBlur=8;
          ctx.beginPath(); ctx.arc(p.x,fy+s*1.15,s*0.12,0,6.29); ctx.fill(); ctx.shadowBlur=0;
        }
      });
    }
    // toxic plants
    for(const tp of TOXIC) add(tp.x,tp.z,(p)=>{
      const s=p.s; shadow(p,1.2);
      ctx.strokeStyle='#a12b5e'; ctx.lineWidth=Math.max(2,s*0.14);
      for(let i=-2;i<=2;i++){ ctx.beginPath(); ctx.moveTo(p.x,p.y);
        ctx.quadraticCurveTo(p.x+i*s*0.5,p.y-s*1.2,p.x+i*s*0.75+Math.sin(t*3+i)*s*0.12,p.y-s*2); ctx.stroke(); }
      ctx.fillStyle='#ff5fa2'; ctx.shadowColor='#ff5fa2'; ctx.shadowBlur=14;
      ctx.beginPath(); ctx.arc(p.x,p.y-s*2.15,s*0.42,0,6.29); ctx.fill(); ctx.shadowBlur=0;
      ctx.fillStyle='rgba(255,120,180,.5)';
      for(let i=0;i<4;i++){ const a=t*1.5+i*1.7; ctx.beginPath();
        ctx.arc(p.x+Math.cos(a)*s*0.9,p.y-s*2.2+Math.sin(a*2)*s*0.3,s*0.1,0,6.29); ctx.fill(); }
    });
    // items
    for(const it of ITEMS){
      if(g.taken.has(it.id))continue;
      add(it.x,it.z,(p)=>{
        const s=p.s, bob=Math.sin(t*3+it.x)*s*0.16;
        shadow(p,0.55);
        ctx.strokeStyle='rgba(255,255,255,.35)'; ctx.lineWidth=1.5;
        ctx.beginPath(); ctx.ellipse(p.x,p.y,s*0.75,s*0.22,0,0,6.29); ctx.stroke();
        if(it.kind==='crystal'){
          ctx.fillStyle='#54f2ff'; ctx.shadowColor='#54f2ff'; ctx.shadowBlur=18;
          ctx.beginPath(); ctx.moveTo(p.x,p.y-s*1.9+bob); ctx.lineTo(p.x+s*0.42,p.y-s*0.9+bob);
          ctx.lineTo(p.x,p.y-s*0.25+bob); ctx.lineTo(p.x-s*0.42,p.y-s*0.9+bob); ctx.closePath(); ctx.fill();
          ctx.fillStyle='rgba(255,255,255,.85)';
          ctx.beginPath(); ctx.moveTo(p.x,p.y-s*1.9+bob); ctx.lineTo(p.x+s*0.18,p.y-s*0.95+bob); ctx.lineTo(p.x,p.y-s*0.6+bob); ctx.closePath(); ctx.fill();
        } else if(it.kind==='scrap'){
          ctx.fillStyle='#c8ccd8'; ctx.shadowColor='#ffc857'; ctx.shadowBlur=8;
          ctx.save(); ctx.translate(p.x,p.y-s*0.55+bob); ctx.rotate(0.35);
          ctx.fillRect(-s*0.55,-s*0.32,s*1.1,s*0.64);
          ctx.fillStyle='#8a90a5'; ctx.fillRect(-s*0.55,-s*0.32,s*1.1,s*0.18);
          ctx.fillStyle='#ffc857'; ctx.beginPath(); ctx.arc(s*0.3,0,s*0.13,0,6.29); ctx.fill();
          ctx.restore();
        } else {
          ctx.strokeStyle='#1fae9c'; ctx.lineWidth=Math.max(2,s*0.12);
          ctx.beginPath(); ctx.moveTo(p.x,p.y); ctx.quadraticCurveTo(p.x+s*0.2,p.y-s*0.9,p.x,p.y-s*1.35+bob); ctx.stroke();
          ctx.fillStyle='#4dd8ff'; ctx.shadowColor='#4dd8ff'; ctx.shadowBlur=16;
          ctx.beginPath(); ctx.moveTo(p.x,p.y-s*2+bob);
          ctx.quadraticCurveTo(p.x+s*0.45,p.y-s*1.25+bob,p.x,p.y-s*1.05+bob);
          ctx.quadraticCurveTo(p.x-s*0.45,p.y-s*1.25+bob,p.x,p.y-s*2+bob); ctx.fill();
        }
        ctx.shadowBlur=0;
      });
    }
    // logs / holograms
    for(const l of LOGS) add(l.x,l.z,(p)=>{
      const s=p.s, got=g.logs.has(l.id);
      ctx.fillStyle='#3a2566'; ctx.fillRect(p.x-s*0.5,p.y-s*0.5,s, s*0.5);
      ctx.fillStyle=got?'rgba(46,230,200,.35)':'rgba(46,230,200,.85)';
      ctx.shadowColor='#2ee6c8'; ctx.shadowBlur=got?4:16;
      const hy=p.y-s*1.7+Math.sin(t*2.4+l.x)*s*0.12;
      ctx.fillRect(p.x-s*0.55,hy-s*0.7,s*1.1,s*1.3);
      ctx.shadowBlur=0; ctx.fillStyle='rgba(6,30,36,.9)';
      for(let i=0;i<3;i++)ctx.fillRect(p.x-s*0.38,hy-s*0.45+i*s*0.34,s*(0.76-i*0.14),s*0.13);
      if(!got){ ctx.fillStyle='#fff'; ctx.font=`700 ${Math.max(11,s*0.55)}px Rajdhani`; ctx.textAlign='center';
        ctx.fillText('LOG',p.x,hy-s*0.95); }
    });
    // ruins
    for(const [ox,oz,hh] of [[19,-60,6],[29,-60,7.5],[24,-66,5],[17,-65,4],[31,-65,4.6]] as const)
      add(ox,oz,(p)=>{
        const s=p.s; shadow(p,1.3);
        ctx.fillStyle='#6a55a8'; ctx.fillRect(p.x-s*0.65,p.y-hh*s,s*1.3,hh*s);
        ctx.fillStyle='#8570c4'; ctx.fillRect(p.x-s*0.85,p.y-hh*s-s*0.4,s*1.7,s*0.45);
        ctx.fillStyle='rgba(46,230,200,.8)';
        for(let i=0;i<3;i++)ctx.fillRect(p.x-s*0.3,p.y-hh*s+s*(0.8+i*1.1),s*0.6,s*0.16);
      });
    // ship
    add(SHIP.x,SHIP.z,(p)=>{
      const s=p.s; shadow(p,4.6);
      // smoke
      if(!g.engine)for(let i=0;i<6;i++){
        const ph=((t*0.35+i/6)%1);
        ctx.fillStyle=`rgba(190,180,220,${0.4*(1-ph)})`;
        ctx.beginPath(); ctx.arc(p.x+s*1.6+ph*s*1.6,p.y-s*3.4-ph*s*4.2,s*(0.5+ph*1.1),0,6.29); ctx.fill();
      }
      // wing
      ctx.fillStyle='#7a4fd0'; ctx.beginPath();
      ctx.moveTo(p.x-s*0.5,p.y-s*1.4); ctx.lineTo(p.x-s*4.4,p.y-s*0.4); ctx.lineTo(p.x-s*1.2,p.y-s*0.2); ctx.closePath(); ctx.fill();
      ctx.fillStyle='#5b36ad'; ctx.beginPath();
      ctx.moveTo(p.x+s*1.4,p.y-s*1.5); ctx.lineTo(p.x+s*4.6,p.y-s*2.6); ctx.lineTo(p.x+s*2.2,p.y-s*0.5); ctx.closePath(); ctx.fill();
      // hull tilted
      ctx.save(); ctx.translate(p.x,p.y-s*1.7); ctx.rotate(-0.16);
      const hg=ctx.createLinearGradient(0,-s*1.6,0,s*1.4);
      hg.addColorStop(0,'#f4f6ff'); hg.addColorStop(0.55,'#aeb8d8'); hg.addColorStop(1,'#6d779e');
      ctx.fillStyle=hg; ctx.beginPath(); ctx.ellipse(0,0,s*3.4,s*1.45,0,0,6.29); ctx.fill();
      ctx.fillStyle='#ff7a45'; ctx.fillRect(-s*3.35,-s*0.28,s*1.15,s*0.56);
      ctx.fillStyle='#123a4a'; ctx.beginPath(); ctx.ellipse(s*1.15,-s*0.55,s*1.05,s*0.62,-0.15,0,6.29); ctx.fill();
      ctx.fillStyle='rgba(120,240,255,.85)'; ctx.beginPath(); ctx.ellipse(s*1.45,-s*0.75,s*0.5,s*0.26,-0.3,0,6.29); ctx.fill();
      ctx.fillStyle='#2b2350'; ctx.font=`900 ${Math.max(10,s*0.5)}px Orbitron`; ctx.textAlign='center';
      ctx.fillText('R2K-1',-s*0.7,s*0.25);
      ctx.restore();
      // blinking light + ramp glow
      ctx.fillStyle=Math.sin(t*5)>0?'#ff5470':'#7a2436'; ctx.shadowColor='#ff5470'; ctx.shadowBlur=12;
      ctx.beginPath(); ctx.arc(p.x+s*2.9,p.y-s*2.7,s*0.2,0,6.29); ctx.fill(); ctx.shadowBlur=0;
      ctx.fillStyle='rgba(46,230,200,.28)'; ctx.beginPath();
      ctx.ellipse(p.x,p.y+s*0.15,s*3.2,s*0.7,0,0,6.29); ctx.fill();
    });
    // signal tower
    add(TOWER.x,TOWER.z,(p)=>{
      const s=p.s; shadow(p,3.4);
      ctx.strokeStyle='#8d76d6'; ctx.lineWidth=Math.max(2,s*0.22);
      ctx.beginPath(); ctx.moveTo(p.x-s*2.4,p.y); ctx.lineTo(p.x,p.y-s*17); ctx.lineTo(p.x+s*2.4,p.y); ctx.stroke();
      ctx.lineWidth=Math.max(1,s*0.1);
      for(let i=1;i<7;i++){ const yy=p.y-s*17*(i/7), ww=s*2.4*(1-i/7);
        ctx.beginPath(); ctx.moveTo(p.x-ww,yy); ctx.lineTo(p.x+ww,yy); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(p.x-ww,yy); ctx.lineTo(p.x+ww*(1-1/7),yy-s*17/7); ctx.stroke(); }
      // dish
      ctx.fillStyle='#cdbcf5'; ctx.beginPath(); ctx.ellipse(p.x+s*1.5,p.y-s*12.5,s*1.7,s*0.6,-0.6,0,6.29); ctx.fill();
      // pulsing signal rings
      for(let i=0;i<3;i++){ const ph=((t*0.5+i/3)%1);
        ctx.strokeStyle=`rgba(46,230,200,${0.75*(1-ph)})`; ctx.lineWidth=2.5;
        ctx.beginPath(); ctx.arc(p.x,p.y-s*17.4,s*(0.8+ph*5),0,6.29); ctx.stroke(); }
      ctx.fillStyle='#2ee6c8'; ctx.shadowColor='#2ee6c8'; ctx.shadowBlur=20;
      ctx.beginPath(); ctx.arc(p.x,p.y-s*17.4,s*0.55,0,6.29); ctx.fill(); ctx.shadowBlur=0;
    });
    // creatures
    for(const c of CREATURES){
      let cx=c.x, cz=c.z;
      if(c.id==='zib'&&g.creaturesDone.has('zib')){
        const bx=g.px-Math.sin(g.yaw)*2.6+Math.cos(g.yaw)*1.6, bz=g.pz+Math.cos(g.yaw)*2.6+Math.sin(g.yaw)*1.6;
        cx=bx; cz=bz;
      }
      add(cx,cz,(p)=>{
        const s=p.s, done=g.creaturesDone.has(c.id);
        shadow(p,c.id==='luma'?1.3:0.9);
        if(c.id==='zib'){
          const sq=1+Math.sin(t*6)*0.12, hop=Math.abs(Math.sin(t*3.2))*s*0.35;
          ctx.fillStyle='#2ee6c8'; ctx.shadowColor='#2ee6c8'; ctx.shadowBlur=14;
          ctx.beginPath(); ctx.ellipse(p.x,p.y-s*0.75-hop,s*0.85*sq,s*0.78/sq,0,0,6.29); ctx.fill(); ctx.shadowBlur=0;
          ctx.fillStyle='#0b2e33';
          ctx.beginPath(); ctx.arc(p.x-s*0.3,p.y-s*0.95-hop,s*0.13,0,6.29); ctx.arc(p.x+s*0.3,p.y-s*0.95-hop,s*0.13,0,6.29); ctx.fill();
          ctx.strokeStyle='#0b2e33'; ctx.lineWidth=Math.max(1.5,s*0.07);
          ctx.beginPath(); ctx.arc(p.x,p.y-s*0.68-hop,s*0.26,0.15*Math.PI,0.85*Math.PI); ctx.stroke();
          ctx.strokeStyle='#2ee6c8'; ctx.beginPath(); ctx.moveTo(p.x,p.y-s*1.5-hop);
          ctx.quadraticCurveTo(p.x+s*0.3,p.y-s*2-hop,p.x+s*0.5,p.y-s*2.15-hop); ctx.stroke();
          ctx.fillStyle='#ffc857'; ctx.beginPath(); ctx.arc(p.x+s*0.52,p.y-s*2.18-hop,s*0.16,0,6.29); ctx.fill();
        } else if(c.id==='luma'){
          const sway=Math.sin(t*1.6)*s*0.08;
          ctx.strokeStyle='#a983e8'; ctx.lineWidth=Math.max(2,s*0.17); ctx.lineCap='round';
          for(const lx of [-0.75,-0.4,0.45,0.8]){ ctx.beginPath(); ctx.moveTo(p.x+lx*s,p.y-s*2.1);
            ctx.lineTo(p.x+lx*s+Math.sin(t*2+lx*5)*s*0.08,p.y); ctx.stroke(); }
          ctx.fillStyle='#b18cff'; ctx.shadowColor='#9d6bff'; ctx.shadowBlur=12;
          ctx.beginPath(); ctx.ellipse(p.x,p.y-s*2.55,s*1.25,s*0.62,0,0,6.29); ctx.fill(); ctx.shadowBlur=0;
          ctx.strokeStyle='#b18cff'; ctx.lineWidth=Math.max(2.5,s*0.3);
          ctx.beginPath(); ctx.moveTo(p.x+s*1,p.y-s*2.8); ctx.quadraticCurveTo(p.x+s*1.55,p.y-s*3.9,p.x+s*1.5+sway,p.y-s*4.5); ctx.stroke();
          ctx.fillStyle='#c9aaff'; ctx.beginPath(); ctx.ellipse(p.x+s*1.62+sway,p.y-s*4.62,s*0.42,s*0.3,0.4,0,6.29); ctx.fill();
          ctx.strokeStyle='#54f2ff'; ctx.lineWidth=Math.max(1.5,s*0.09); ctx.shadowColor='#54f2ff'; ctx.shadowBlur=10;
          for(const dir of [-1,1]){ ctx.beginPath(); ctx.moveTo(p.x+s*1.5+sway,p.y-s*4.85);
            ctx.quadraticCurveTo(p.x+(1.5+dir*0.55)*s+sway,p.y-s*5.7,p.x+(1.5+dir*0.9)*s+sway,p.y-s*6.15); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(p.x+(1.5+dir*0.5)*s+sway,p.y-s*5.55);
            ctx.lineTo(p.x+(1.5+dir*0.95)*s+sway,p.y-s*5.75); ctx.stroke(); }
          ctx.shadowBlur=0; ctx.fillStyle='#1c0b3d';
          ctx.beginPath(); ctx.arc(p.x+s*1.78+sway,p.y-s*4.68,s*0.09,0,6.29); ctx.fill();
          ctx.fillStyle='rgba(255,255,255,.8)';
          for(const [ox,oy] of [[-0.6,-2.7],[0.1,-2.35],[0.55,-2.8]] as const){
            ctx.beginPath(); ctx.arc(p.x+ox*s,p.y+oy*s,s*0.13,0,6.29); ctx.fill(); }
        } else {
          const fy=p.y-s*2.6+Math.sin(t*1.8)*s*0.35;
          ctx.strokeStyle='rgba(255,143,199,.8)'; ctx.lineWidth=Math.max(1.5,s*0.1); ctx.lineCap='round';
          for(let i=-2;i<=2;i++){ ctx.beginPath(); ctx.moveTo(p.x+i*s*0.34,fy+s*0.25);
            ctx.quadraticCurveTo(p.x+i*s*0.34+Math.sin(t*3+i)*s*0.3,fy+s*1.3,p.x+i*s*0.3+Math.sin(t*3+i+1)*s*0.4,fy+s*2.2); ctx.stroke(); }
          const jg=ctx.createRadialGradient(p.x,fy-s*0.4,s*0.2,p.x,fy,s*1.15);
          jg.addColorStop(0,'rgba(255,220,245,.95)'); jg.addColorStop(1,'rgba(255,95,180,.55)');
          ctx.fillStyle=jg; ctx.shadowColor='#ff8fc7'; ctx.shadowBlur=22;
          ctx.beginPath(); ctx.ellipse(p.x,fy,s*1.05,s*0.85,0,Math.PI,0);
          ctx.quadraticCurveTo(p.x+s*0.6,fy+s*0.45,p.x,fy+s*0.3);
          ctx.quadraticCurveTo(p.x-s*0.6,fy+s*0.45,p.x-s*1.05,fy); ctx.fill(); ctx.shadowBlur=0;
          ctx.fillStyle='#3d0f2e';
          ctx.beginPath(); ctx.arc(p.x-s*0.32,fy-s*0.25,s*0.11,0,6.29); ctx.arc(p.x+s*0.32,fy-s*0.25,s*0.11,0,6.29); ctx.fill();
          ctx.fillStyle='#fff'; ctx.beginPath(); ctx.arc(p.x,fy-s*0.95,s*(0.16+0.05*Math.sin(t*4)),0,6.29); ctx.fill();
        }
        // name + trust heart
        ctx.font=`700 ${clamp(s*0.5,11,20)}px Rajdhani`; ctx.textAlign='center';
        ctx.fillStyle='rgba(10,4,28,.65)';
        const label=done?`${c.name} ♥`:`${c.name} ?`;
        const tw=ctx.measureText(label).width+14;
        const ly=p.y-(c.id==='luma'?s*6.7:c.id==='ora'?s*4.6:s*2.9);
        ctx.beginPath(); ctx.roundRect(p.x-tw/2,ly-13,tw,20,9); ctx.fill();
        ctx.fillStyle=done?'#2ee6c8':'#fff'; ctx.fillText(label,p.x,ly+2);
      });
    }
    // predator
    add(g.pred.x,g.pred.z,(p)=>{
      const s=p.s; shadow(p,1.6);
      const run=Math.sin(t*11)*s*0.22;
      ctx.strokeStyle='#241038'; ctx.lineWidth=Math.max(2.5,s*0.24); ctx.lineCap='round';
      for(const [lx,ph] of [[-0.9,0],[-0.45,3.1],[0.55,3.1],[0.95,0]] as const){
        ctx.beginPath(); ctx.moveTo(p.x+lx*s,p.y-s*1.15); ctx.lineTo(p.x+lx*s+Math.sin(t*11+ph)*s*0.3,p.y); ctx.stroke(); }
      ctx.fillStyle='#33154f'; ctx.beginPath(); ctx.ellipse(p.x,p.y-s*1.55+run*0.25,s*1.5,s*0.68,0,0,6.29); ctx.fill();
      // spikes
      ctx.fillStyle='#ff5470';
      for(let i=0;i<5;i++){ const sx=p.x+(-1+i*0.5)*s;
        ctx.beginPath(); ctx.moveTo(sx-s*0.18,p.y-s*2.05); ctx.lineTo(sx,p.y-s*2.75); ctx.lineTo(sx+s*0.18,p.y-s*2.05); ctx.closePath(); ctx.fill(); }
      ctx.fillStyle='#3f1c61'; ctx.beginPath(); ctx.ellipse(p.x+s*1.55,p.y-s*1.75,s*0.62,s*0.45,0.25,0,6.29); ctx.fill();
      ctx.fillStyle='#ff3355'; ctx.shadowColor='#ff3355'; ctx.shadowBlur=12;
      ctx.beginPath(); ctx.arc(p.x+s*1.72,p.y-s*1.9,s*0.12,0,6.29); ctx.fill(); ctx.shadowBlur=0;
      ctx.fillStyle='#fff';
      for(let i=0;i<3;i++){ ctx.beginPath(); const tx=p.x+s*(1.75+i*0.22);
        ctx.moveTo(tx,p.y-s*1.45); ctx.lineTo(tx+s*0.08,p.y-s*1.18); ctx.lineTo(tx+s*0.16,p.y-s*1.45); ctx.closePath(); ctx.fill(); }
      ctx.font=`700 ${clamp(s*0.45,10,17)}px Rajdhani`; ctx.textAlign='center'; ctx.fillStyle='#ff8fa5';
      ctx.fillText('PREDATOR',p.x,p.y-s*3.15);
    });

    ents.sort((a,b)=>b.z-a.z).forEach(e=>e.fn());

    /* player astronaut */
    const pp=proj(g.px,g.pz,g.py);
    if(pp){
      const s=pp.s*0.92, groundY=proj(g.px,g.pz,0)?.y??pp.y;
      ctx.fillStyle='rgba(8,2,24,.5)'; ctx.beginPath();
      ctx.ellipse(pp.x,groundY,s*(0.85-g.py*0.08),s*0.24,0,0,6.29); ctx.fill();
      const bob=g.moving?Math.abs(Math.sin(g.walk))*s*0.12:Math.sin(t*2)*s*0.04;
      const baseY=pp.y-bob;
      const legSwing=g.moving?Math.sin(g.walk)*s*0.42:0;
      ctx.lineCap='round';
      // legs
      ctx.strokeStyle='#dfe5f5'; ctx.lineWidth=s*0.34;
      ctx.beginPath(); ctx.moveTo(pp.x-s*0.24,baseY-s*1.15); ctx.lineTo(pp.x-s*0.3+legSwing,baseY-s*0.12); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(pp.x+s*0.24,baseY-s*1.15); ctx.lineTo(pp.x+s*0.3-legSwing,baseY-s*0.12); ctx.stroke();
      ctx.fillStyle='#ff7a45';
      ctx.beginPath(); ctx.ellipse(pp.x-s*0.3+legSwing,baseY-s*0.08,s*0.3,s*0.15,0,0,6.29); ctx.fill();
      ctx.beginPath(); ctx.ellipse(pp.x+s*0.3-legSwing,baseY-s*0.08,s*0.3,s*0.15,0,0,6.29); ctx.fill();
      // backpack (behind torso, visible third-person)
      ctx.fillStyle='#8a4fe0'; ctx.beginPath(); ctx.roundRect(pp.x-s*0.62,baseY-s*2.55,s*1.24,s*1.35,s*0.28); ctx.fill();
      ctx.fillStyle='#2ee6c8'; ctx.shadowColor='#2ee6c8'; ctx.shadowBlur=10;
      ctx.fillRect(pp.x-s*0.42,baseY-s*2.3,s*0.84,s*0.18); ctx.shadowBlur=0;
      ctx.fillStyle='#ffc857'; ctx.beginPath(); ctx.arc(pp.x+s*0.36,baseY-s*1.55,s*0.14,0,6.29); ctx.fill();
      ctx.fillStyle='#54f2ff'; ctx.beginPath(); ctx.arc(pp.x-s*0.36,baseY-s*1.55,s*0.14,0,6.29); ctx.fill();
      // arms
      ctx.strokeStyle='#eef1fb'; ctx.lineWidth=s*0.3;
      const armSwing=g.moving?Math.sin(g.walk)*s*0.35:Math.sin(t*2)*s*0.06;
      ctx.beginPath(); ctx.moveTo(pp.x-s*0.58,baseY-s*2.3); ctx.lineTo(pp.x-s*0.88,baseY-s*1.45-armSwing); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(pp.x+s*0.58,baseY-s*2.3); ctx.lineTo(pp.x+s*0.88,baseY-s*1.45+armSwing); ctx.stroke();
      ctx.fillStyle='#ff7a45';
      ctx.beginPath(); ctx.arc(pp.x-s*0.88,baseY-s*1.42-armSwing,s*0.2,0,6.29); ctx.fill();
      ctx.beginPath(); ctx.arc(pp.x+s*0.88,baseY-s*1.42+armSwing,s*0.2,0,6.29); ctx.fill();
      // torso sides
      ctx.fillStyle='#f4f6ff'; ctx.beginPath(); ctx.roundRect(pp.x-s*0.55,baseY-s*2.5,s*1.1,s*1.45,s*0.4); ctx.fill();
      ctx.fillStyle='#8a4fe0'; ctx.beginPath(); ctx.roundRect(pp.x-s*0.62,baseY-s*2.55,s*1.24,s*1.3,s*0.28); ctx.fill();
      ctx.fillStyle='#2ee6c8'; ctx.shadowColor='#2ee6c8'; ctx.shadowBlur=10;
      ctx.fillRect(pp.x-s*0.4,baseY-s*2.28,s*0.8,s*0.16); ctx.shadowBlur=0;
      ctx.fillStyle='#ffc857'; ctx.beginPath(); ctx.arc(pp.x+s*0.34,baseY-s*1.6,s*0.13,0,6.29); ctx.fill();
      ctx.fillStyle='#54f2ff'; ctx.beginPath(); ctx.arc(pp.x-s*0.34,baseY-s*1.6,s*0.13,0,6.29); ctx.fill();
      // helmet
      const hy=baseY-s*3.15;
      // helmet light beam
      const beam=ctx.createRadialGradient(pp.x,hy,4,pp.x,hy,s*3.4);
      beam.addColorStop(0,'rgba(255,240,190,.28)'); beam.addColorStop(1,'rgba(255,240,190,0)');
      ctx.fillStyle=beam; ctx.beginPath(); ctx.arc(pp.x,hy,s*3.4,0,6.29); ctx.fill();
      ctx.fillStyle='#f7f9ff'; ctx.beginPath(); ctx.arc(pp.x,hy,s*0.72,0,6.29); ctx.fill();
      ctx.fillStyle='#0e3d4d'; ctx.beginPath(); ctx.ellipse(pp.x,hy+s*0.05,s*0.52,s*0.46,0,0,6.29); ctx.fill();
      ctx.fillStyle='rgba(110,240,255,.75)'; ctx.beginPath(); ctx.ellipse(pp.x-s*0.16,hy-s*0.14,s*0.26,s*0.16,-0.5,0,6.29); ctx.fill();
      ctx.fillStyle='#fff7cf'; ctx.shadowColor='#ffe98a'; ctx.shadowBlur=16;
      ctx.beginPath(); ctx.arc(pp.x+s*0.66,hy-s*0.42,s*0.15,0,6.29); ctx.fill(); ctx.shadowBlur=0;
      // antenna
      ctx.strokeStyle='#cdd6f2'; ctx.lineWidth=Math.max(1.5,s*0.06);
      ctx.beginPath(); ctx.moveTo(pp.x-s*0.5,hy-s*0.5); ctx.lineTo(pp.x-s*0.85,hy-s*1.25); ctx.stroke();
      ctx.fillStyle=Math.sin(t*4)>0?'#ff5470':'#8a2b40';
      ctx.beginPath(); ctx.arc(pp.x-s*0.87,hy-s*1.3,s*0.11,0,6.29); ctx.fill();
    }
    // low oxygen vignette
    if(g.oxygen<28&&screenRef.current==='playing'){
      const vg=ctx.createRadialGradient(W/2,H/2,H*0.32,W/2,H/2,H*0.75);
      vg.addColorStop(0,'rgba(255,40,80,0)'); vg.addColorStop(1,`rgba(255,40,80,${0.32+0.14*Math.sin(t*6)})`);
      ctx.fillStyle=vg; ctx.fillRect(0,0,W,H);
    }
  }

  /* ---------- pointer camera + joystick ---------- */
  const dragRef=useRef<{id:number;x:number}|null>(null);
  const onCanvasDown=(e:React.PointerEvent)=>{ dragRef.current={id:e.pointerId,x:e.clientX}; };
  const onCanvasMove=(e:React.PointerEvent)=>{
    if(dragRef.current&&dragRef.current.id===e.pointerId){
      gRef.current.yaw+=(e.clientX-dragRef.current.x)*0.006;
      dragRef.current.x=e.clientX;
    }
  };
  const onCanvasUp=()=>{ dragRef.current=null; };
  const joyRefEl=useRef<HTMLDivElement|null>(null);
  const joyMove=(e:React.PointerEvent)=>{
    const el=joyRefEl.current; if(!el)return;
    const r=el.getBoundingClientRect();
    let dx=(e.clientX-(r.left+r.width/2))/(r.width/2);
    let dy=(e.clientY-(r.top+r.height/2))/(r.height/2);
    const m=Math.hypot(dx,dy); if(m>1){dx/=m;dy/=m;}
    joyRef.current={x:dx,y:dy}; setJoyKnob({x:dx*30,y:dy*30});
  };
  const joyEnd=()=>{ joyRef.current={x:0,y:0}; setJoyKnob({x:0,y:0}); };
  const jump=()=>{ const g=gRef.current; if(screenRef.current==='playing'&&g.py<=0.01){g.vy=6.2; beep(500,0.1,'sine',0.05);} };

  /* ---------- HUD helpers ---------- */
  const bar=(label:string,val:number,color:string,icon:React.ReactNode)=>{
    return (
      <div className="min-w-0">
        <div className="flex items-center gap-1 text-[11px] font-bold tracking-wider text-[var(--muted)]">{icon}{label}<span className="ml-auto text-white">{Math.round(val)}</span></div>
        <div className="h-2.5 rounded-full bg-black/55 border border-white/20 overflow-hidden">
          <div className="h-full rounded-full transition-all duration-200" style={{width:`${clamp(val,0,100)}%`,background:color}}/>
        </div>
      </div>
    );
  };
  const targetAngle=Math.atan2(hud.target.x-hud.px,-(hud.target.z-hud.pz));
  let relAngle=targetAngle-hud.yaw; while(relAngle>Math.PI)relAngle-=Math.PI*2; while(relAngle<-Math.PI)relAngle+=Math.PI*2;
  const targetDist=Math.round(dist(hud.px,hud.pz,hud.target.x,hud.target.z));
  const heading=((hud.yaw*180/Math.PI)%360+360)%360;
  const dirs=['N','NE','E','SE','S','SW','W','NW'];
  const journalWords=[
    '● = food · ▲ = danger · ♥ = friend · ⌂ = home · ✦ = signal/star',
    ...(hud.translator?['Translator online — creature speech renders as symbol sequences.']:[]),
    ...CREATURES.filter(c=>gRef.current.creaturesDone.has(c.id)).map(c=>c.word),
    ...(hud.logs>=3?['MERIDIAN — the Earth colony ship that founded Planet Zero.']:[]),
    ...(hud.logs>=5?['The signal = a warning and an invitation, sent for a hundred years.']:[]),
  ];
  const decodeDiff=Math.abs(freq-gRef.current.decodeTarget);
  const similarity=clamp(100-decodeDiff*1.6,0,100);

  const overlayCls='fixed inset-0 z-40 overflow-y-auto bg-black/60 backdrop-blur-[2px] pt-[max(1rem,var(--safe-area-inset-top))] pb-6 px-3';
  const panelCls='w-full max-w-lg rounded-3xl border border-[var(--teal)]/40 bg-[var(--surface)]/95 p-5 sm:p-7 shadow-[0_0_50px_rgba(46,230,200,.25)]';
  const btnPrimary='rounded-2xl bg-[var(--teal)] px-5 py-3 font-display font-bold text-[#06231f] hover:brightness-110 active:scale-[.98] transition';
  const btnGhost='rounded-2xl border border-white/25 bg-white/5 px-4 py-2.5 font-bold hover:bg-white/10 active:scale-[.98] transition';

  return (
    <div data-safe-area-inset-root="true" className="h-[100dvh] w-full overflow-x-clip bg-[var(--bg)]"
      style={{boxSizing:'border-box',paddingTop:'var(--safe-area-inset-top)'}}>
      <div className="relative h-full w-full overflow-hidden select-none">
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full cursor-grab active:cursor-grabbing"
          onPointerDown={onCanvasDown} onPointerMove={onCanvasMove} onPointerUp={onCanvasUp} onPointerCancel={onCanvasUp}/>

        {/* ===== HUD ===== */}
        {screen!=='start'&&(
          <>
            <div className="pointer-events-none absolute left-2 top-2 sm:left-4 sm:top-4 w-[168px] sm:w-[210px] rounded-2xl border border-white/15 bg-[#14092e]/78 p-3 backdrop-blur-sm space-y-2">
              {bar('OXYGEN',hud.oxygen,hud.oxygen<28?'#ff5470':'#2ee6c8',<Wind size={12}/>)}
              {bar('HEALTH',hud.health,'#ff5fa2',<Heart size={12}/>)}
              {bar('ENERGY',hud.energy,'#ffc857',<Zap size={12}/>)}
              <div className="flex items-center gap-2 pt-0.5 text-[13px] font-bold">
                <span className="flex items-center gap-1 text-cyan-300"><Gem size={15}/>{hud.inv.crystal}<span className="text-[10px] text-[var(--muted)]">{hud.got.crystal}/10</span></span>
                <span className="flex items-center gap-1 text-amber-300"><Wrench size={15}/>{hud.inv.scrap}<span className="text-[10px] text-[var(--muted)]">{hud.got.scrap}/6</span></span>
                <span className="flex items-center gap-1 text-sky-300"><Droplets size={15}/>{hud.inv.water}<span className="text-[10px] text-[var(--muted)]">{hud.got.water}/5</span></span>
              </div>
              <div className="flex items-center gap-3 text-[13px] font-bold">
                <span className="flex items-center gap-1 text-pink-300"><Heart size={14}/>Trust {Math.round(hud.trust)}</span>
                <span className="flex items-center gap-1 text-teal-300"><Signal size={14}/>{hud.signal}%</span>
              </div>
              <div className="h-1.5 rounded-full bg-black/55 overflow-hidden">
                <div className="h-full bg-[var(--teal)] transition-all" style={{width:`${hud.signal}%`}}/>
              </div>
            </div>

            {/* objective + compass */}
            <div className="pointer-events-none absolute left-1/2 top-2 sm:top-4 -translate-x-1/2 w-[min(92vw,560px)] px-1">
              <div className="rounded-2xl border border-[var(--amber)]/40 bg-[#14092e]/82 px-4 py-2 text-center backdrop-blur-sm">
                <div className="text-[10px] font-display tracking-[.25em] text-[var(--amber)]">OBJECTIVE {hud.phase+1}/6</div>
                <div className="font-bold leading-tight text-[15px] sm:text-lg [overflow-wrap:anywhere]">{hud.objective}</div>
                <div className="relative mx-auto mt-1.5 h-5 max-w-[320px] overflow-hidden rounded-full bg-black/45 text-[11px] font-display">
                  {dirs.map((d,i)=>{
                    let off=((i*45-heading+540)%360)-180;
                    if(Math.abs(off)>70)return null;
                    return <span key={d} className="absolute top-0.5 -translate-x-1/2 text-[var(--muted)]" style={{left:`${50+off*0.68}%`}}>{d}</span>;
                  })}
                  {Math.abs(relAngle)<1.25&&(
                    <span className="absolute top-0 -translate-x-1/2 text-[var(--amber)]" style={{left:`${50+(relAngle*180/Math.PI)*0.68}%`}}>◆</span>
                  )}
                  <span className="absolute left-1/2 top-0 -translate-x-1/2 text-white">|</span>
                </div>
                <div className="text-[12px] font-bold text-[var(--muted)]">◆ objective · {targetDist}m</div>
              </div>
            </div>

            {/* ship systems */}
            <div className="pointer-events-none absolute right-2 top-2 sm:right-4 sm:top-4 hidden md:block w-[190px] rounded-2xl border border-white/15 bg-[#14092e]/78 p-3 backdrop-blur-sm">
              <div className="font-display text-[11px] tracking-[.2em] text-[var(--muted)]">SHIP SYSTEMS</div>
              {([['Oxygen',hud.oxygenFixed],['Translator',hud.translator],['Engine',hud.engine]] as const).map(([n,ok])=>(
                <div key={n} className="mt-1.5 flex items-center gap-2 font-bold">
                  <span className={`flex h-5 w-5 items-center justify-center rounded-full ${ok?'bg-[var(--teal)] text-black':'border border-white/30 text-transparent'}`}><Check size={13}/></span>
                  <span className={ok?'text-[var(--teal)]':'text-white/80'}>{n}</span>
                </div>
              ))}
              <div className="mt-2 text-[13px] font-bold text-[var(--muted)]">Creatures {hud.creatures}/3 · Logs {hud.logs}/5</div>
            </div>

            {/* top-right buttons (mobile row below systems) */}
            <div className="absolute right-2 top-[52px] sm:right-4 md:top-auto md:bottom-4 flex gap-2">
              <button aria-label="Journal" onClick={()=>{ensureAudio();setScreen(screen==='journal'?'playing':'journal');}}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-[#14092e]/85 backdrop-blur hover:bg-[#241447]"><BookOpen size={19}/></button>
              <button aria-label={muted?'Unmute':'Mute'} onClick={toggleMute}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-[#14092e]/85 backdrop-blur hover:bg-[#241447]">{muted?<VolumeX size={19}/>:<Volume2 size={19}/>}</button>
              <button aria-label="Pause" onClick={()=>setScreen(screen==='paused'?'playing':'paused')}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-[#14092e]/85 backdrop-blur hover:bg-[#241447]">{screen==='paused'?<Play size={19}/>:<Pause size={19}/>}</button>
            </div>

            {/* toast */}
            {hud.toast&&screen==='playing'&&(
              <div className="pointer-events-none absolute bottom-36 sm:bottom-28 left-1/2 -translate-x-1/2 w-[min(92vw,520px)] rounded-2xl border border-[var(--teal)]/50 bg-[#0d2b33]/92 px-4 py-2.5 text-center font-bold leading-tight backdrop-blur [overflow-wrap:anywhere]">{hud.toast}</div>
            )}
            {hud.oxygen<28&&screen==='playing'&&(
              <div className="anim-warn pointer-events-none absolute left-1/2 top-[31%] -translate-x-1/2 flex items-center gap-2 rounded-full bg-[#4a0f22]/90 px-4 py-1.5 font-display text-sm font-bold text-rose-200">
                <TriangleAlert size={16}/> LOW OXYGEN
              </div>
            )}

            {/* interact prompt */}
            {screen==='playing'&&hud.prompt&&(
              <button onClick={interact}
                className="anim-glow absolute bottom-36 sm:bottom-24 left-1/2 -translate-x-1/2 flex items-center gap-2 rounded-full bg-[var(--teal)] px-5 py-3 font-display font-bold text-[#06231f] active:scale-95 transition whitespace-nowrap max-w-[94vw]">
                <Hand size={18}/><span className="hidden sm:inline">[F]</span><span className="truncate">{hud.prompt}</span>
              </button>
            )}

            {/* mobile controls */}
            {screen==='playing'&&(
              <>
                <div ref={joyRefEl}
                  className="absolute bottom-5 left-4 h-[118px] w-[118px] rounded-full border border-white/30 bg-white/5 backdrop-blur-sm touch-none sm:opacity-70"
                  onPointerDown={(e)=>{(e.target as HTMLElement).setPointerCapture(e.pointerId);joyMove(e);}}
                  onPointerMove={(e)=>{if(e.buttons)joyMove(e);}}
                  onPointerUp={joyEnd} onPointerCancel={joyEnd}>
                  <div className="absolute left-1/2 top-1/2 h-12 w-12 rounded-full bg-[var(--violet)]/80 border border-white/50"
                    style={{transform:`translate(calc(-50% + ${joyKnob.x}px), calc(-50% + ${joyKnob.y}px))`}}/>
                </div>
                <div className="absolute bottom-5 right-4 flex items-end gap-2.5">
                  <button aria-label="Toggle sprint" onClick={()=>{const v=!sprintTouch;sprintTouchRef.current=v;setSprintTouch(v);}}
                    className={`flex h-12 w-12 items-center justify-center rounded-full border backdrop-blur ${sprintTouch?'bg-[var(--amber)] text-black border-[var(--amber)]':'border-white/30 bg-[#14092e]/80'}`}><Zap size={20}/></button>
                  <button aria-label="Jump" onPointerDown={jump}
                    className="flex h-16 w-16 items-center justify-center rounded-full border border-white/30 bg-[#14092e]/85 backdrop-blur active:bg-[var(--violet)]"><ChevronUp size={30}/></button>
                  <button aria-label="Interact" onClick={interact}
                    className="flex h-16 w-16 items-center justify-center rounded-full bg-[var(--teal)] font-display text-xl font-black text-[#06231f] active:scale-95">F</button>
                </div>
              </>
            )}
            <div className="pointer-events-none absolute bottom-1.5 left-1/2 -translate-x-1/2 hidden lg:block text-[12px] font-semibold text-white/55 whitespace-nowrap">
              WASD move · drag mouse camera · Space jump · Shift sprint · F interact · J journal · P pause · M mute
            </div>
          </>
        )}

        {/* ===== START ===== */}
        {screen==='start'&&(
          <div className="absolute inset-0 z-30 overflow-y-auto bg-gradient-to-b from-black/35 via-transparent to-black/70">
            <div className="flex min-h-full flex-col items-center justify-end px-4 pb-8 pt-10 text-center">
              <div className="font-display text-[11px] sm:text-xs tracking-[.45em] text-[var(--teal)]">RISE2KING</div>
              <h1 className="font-display font-black leading-none text-[clamp(2.6rem,10vw,5.5rem)] drop-shadow-[0_0_30px_rgba(157,107,255,.8)]">
                PLANET <span className="text-[var(--teal)]">ZERO</span>
              </h1>
              <p className="mt-3 max-w-xl text-base sm:text-lg font-semibold leading-snug text-white/92 [overflow-wrap:anywhere]">
                Your ship crashed on an unknown world. Find resources, learn to speak with its strange creatures,
                and discover why this planet has been signalling Earth.
              </p>
              <button onClick={()=>{ensureAudio();beep(660,0.2,'triangle',0.14);setScreen('playing');}}
                className="anim-glow mt-5 flex items-center gap-2 rounded-full bg-[var(--teal)] px-8 py-4 font-display text-lg font-black text-[#06231f] hover:brightness-110 active:scale-95 transition">
                <Play size={22}/> BEGIN EXPEDITION
              </button>
              <div className="mt-5 grid max-w-2xl grid-cols-2 gap-2 text-left text-[13px] sm:text-sm font-semibold sm:grid-cols-4">
                {[['Move','WASD / joystick'],['Camera','Drag mouse / finger'],['Jump · Sprint','Space · Shift'],['Interact','F or tap prompt']].map(([a,b])=>(
                  <div key={a} className="rounded-xl border border-white/15 bg-[#14092e]/75 px-3 py-2 backdrop-blur">
                    <div className="font-display text-[10px] tracking-widest text-[var(--muted)]">{a.toUpperCase()}</div>{b}
                  </div>
                ))}
              </div>
              {pastEndings.length>0&&(
                <div className="mt-4 max-w-xl rounded-2xl border border-white/15 bg-[#14092e]/75 px-4 py-3 backdrop-blur">
                  <div className="font-display text-[10px] tracking-[.3em] text-[var(--amber)]">SHARED EXPEDITION LOG · {pastEndings.length} FINISHED</div>
                  <div className="mt-1 font-semibold text-white/85 [overflow-wrap:anywhere]">{pastEndings.slice(0,3).join('  ·  ')}</div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ===== PAUSE ===== */}
        {screen==='paused'&&(
          <div className={overlayCls}><div className="flex min-h-full items-center justify-center">
            <div className={panelCls+' text-center'}>
              <h2 className="font-display text-3xl font-black">Paused</h2>
              <p className="mt-2 font-semibold text-[var(--muted)]">{hud.objective}</p>
              <div className="mt-6 flex flex-col gap-2.5">
                <button className={btnPrimary} onClick={()=>setScreen('playing')}>Resume</button>
                <button className={btnGhost} onClick={()=>setScreen('journal')}>Translator journal</button>
                <button className={btnGhost} onClick={toggleMute}>{muted?'Unmute sound':'Mute sound'}</button>
                <button className={btnGhost} onClick={()=>restart(true)}><span className="inline-flex items-center gap-2"><RotateCcw size={16}/>Restart expedition</span></button>
              </div>
            </div>
          </div></div>
        )}

        {/* ===== JOURNAL ===== */}
        {screen==='journal'&&(
          <div className={overlayCls}><div className="flex min-h-full items-center justify-center">
            <div className={panelCls}>
              <div className="flex items-start justify-between gap-3">
                <h2 className="font-display text-2xl font-black flex items-center gap-2"><BookOpen className="text-[var(--teal)]"/>Translator Journal</h2>
                <button aria-label="Close journal" className="rounded-full border border-white/25 p-2 hover:bg-white/10" onClick={()=>setScreen('playing')}><X size={18}/></button>
              </div>
              <div className="mt-4 space-y-2">
                {journalWords.map((w,i)=>(
                  <div key={i} className="rounded-xl bg-white/5 border border-white/10 px-3.5 py-2.5 font-semibold leading-snug [overflow-wrap:anywhere]">{w}</div>
                ))}
              </div>
              <h3 className="mt-5 font-display text-sm tracking-widest text-[var(--muted)]">SHIP SYSTEMS</h3>
              <div className="mt-2 grid grid-cols-3 gap-2 text-center font-bold">
                {([['Oxygen',hud.oxygenFixed],['Translator',hud.translator],['Engine',hud.engine]] as const).map(([n,ok])=>(
                  <div key={n} className={`rounded-xl border px-2 py-2.5 ${ok?'border-[var(--teal)]/60 text-[var(--teal)] bg-[var(--teal)]/10':'border-white/15 text-white/60'}`}>{ok?'✓ ':'○ '}{n}</div>
                ))}
              </div>
              <h3 className="mt-5 font-display text-sm tracking-widest text-[var(--muted)]">CREATURES</h3>
              <div className="mt-2 space-y-1.5 font-semibold">
                {CREATURES.map(c=>(
                  <div key={c.id} className="flex justify-between gap-2 rounded-xl bg-white/5 px-3.5 py-2">
                    <span>{c.name} <span className="text-[var(--muted)]">· {c.species}</span></span>
                    <span>{gRef.current.creaturesDone.has(c.id)?'♥ trusted':'? unknown'}</span>
                  </div>
                ))}
              </div>
              <button className={btnPrimary+' mt-6 w-full'} onClick={()=>setScreen('playing')}>Back to exploring</button>
            </div>
          </div></div>
        )}

        {/* ===== DIALOGUE / COMMUNICATION PUZZLE ===== */}
        {screen==='dialogue'&&creature&&(
          <div className={overlayCls}><div className="flex min-h-full items-end sm:items-center justify-center">
            <div className={panelCls}>
              <div className="flex items-center gap-3">
                <div className="anim-floaty flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-2xl"
                  style={{background:creature.color+'33',border:`2px solid ${creature.color}`}}>
                  {creature.id==='zib'?'●':creature.id==='luma'?'♞':'✦'}
                </div>
                <div className="min-w-0">
                  <h2 className="font-display text-2xl font-black leading-none">{creature.name}</h2>
                  <div className="font-semibold text-[var(--muted)]">{creature.species} · Trust {Math.round(hud.trust)}</div>
                </div>
              </div>
              <p className="mt-3 font-semibold leading-snug [overflow-wrap:anywhere]">{creature.intro}</p>
              <div className="mt-4 flex items-center justify-center gap-2.5">
                {creature.sequence.map((s,i)=>(
                  <div key={i} className="flex items-center gap-2.5">
                    {i>0&&<span className="text-[var(--muted)] font-black">+</span>}
                    <div className="rounded-2xl border border-[var(--teal)]/50 bg-[var(--teal)]/10 px-4 py-2.5 text-center">
                      <div className="text-3xl leading-none">{s.glyph}</div>
                      <div className="mt-1 flex items-center justify-center gap-1 text-[12px] font-bold text-[var(--muted)]">
                        {s.label==='food'?<Apple size={12}/>:s.label==='danger'?<ShieldAlert size={12}/>:s.label==='friend'?<Heart size={12}/>:s.label==='home'?<Home size={12}/>:<Radio size={12}/>}
                        {s.label}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-center font-semibold text-[var(--amber)] [overflow-wrap:anywhere]">{creature.clue}</p>
              {dialogueMsg&&(
                <div className={`mt-3 rounded-2xl border px-4 py-3 font-semibold leading-snug [overflow-wrap:anywhere] ${dialogueDone?'border-[var(--teal)]/60 bg-[var(--teal)]/10':'border-rose-400/50 bg-rose-500/10'}`}>{dialogueMsg}</div>
              )}
              {!dialogueDone?(
                <div className="mt-4 flex flex-col gap-2.5">
                  <div className="font-display text-[11px] tracking-[.25em] text-[var(--muted)]">CHOOSE YOUR RESPONSE</div>
                  {creature.options.map((o,i)=>(
                    <button key={i} onClick={()=>answerCreature(o)}
                      className="rounded-2xl border border-white/20 bg-white/5 px-4 py-3 text-left font-bold hover:border-[var(--teal)] hover:bg-[var(--teal)]/10 active:scale-[.99] transition [overflow-wrap:anywhere]">
                      {String.fromCharCode(65+i)}. {o.label}
                    </button>
                  ))}
                  <button className="font-bold text-[var(--muted)] underline underline-offset-4 py-1" onClick={()=>setScreen('playing')}>Step back for now</button>
                </div>
              ):(
                <button className={btnPrimary+' mt-5 w-full'} onClick={()=>setScreen('playing')}>Continue exploring</button>
              )}
            </div>
          </div></div>
        )}

        {/* ===== CLUE POPUP ===== */}
        {screen==='clue'&&clue&&(
          <div className={overlayCls}><div className="flex min-h-full items-center justify-center">
            <div className={panelCls}>
              <div className="font-display text-[11px] tracking-[.3em] text-[var(--teal)]">RUINS HOLOGRAM · {hud.logs}/5 LOGS</div>
              <h2 className="mt-1.5 font-display text-2xl font-black leading-tight [overflow-wrap:anywhere]">{clue.title}</h2>
              <p className="mt-3 text-lg font-semibold leading-relaxed [overflow-wrap:anywhere]">{clue.text}</p>
              {hud.logs>=5&&<p className="mt-3 rounded-xl bg-[var(--amber)]/15 border border-[var(--amber)]/50 px-3.5 py-2.5 font-bold">You hold the decoding key. The signal tower is waiting.</p>}
              <button className={btnPrimary+' mt-6 w-full'} onClick={()=>setScreen('playing')}>Close log</button>
            </div>
          </div></div>
        )}

        {/* ===== DECODE PUZZLE ===== */}
        {screen==='decode'&&(
          <div className={overlayCls}><div className="flex min-h-full items-center justify-center">
            <div className={panelCls}>
              <h2 className="font-display text-2xl font-black flex items-center gap-2"><Radio className="text-[var(--teal)]"/>Decode the Signal</h2>
              <p className="mt-2 font-semibold text-[var(--muted)] leading-snug">Slide the frequency until your waveform matches the tower's pattern, then lock it.</p>
              <div className="mt-4 space-y-3">
                {([['TOWER SIGNAL',gRef.current.decodeTarget,'#2ee6c8'],['YOUR FREQUENCY',freq,'#ffc857']] as const).map(([label,val,color])=>(
                  <div key={label}>
                    <div className="font-display text-[10px] tracking-[.25em] text-[var(--muted)]">{label}</div>
                    <div className="mt-1 flex h-16 items-center gap-[2px] rounded-xl bg-black/50 px-2 overflow-hidden">
                      {Array.from({length:40},(_,i)=>{
                        const h=8+Math.abs(Math.sin(i*0.45+val*0.11))*44*(0.55+0.45*Math.sin(i*0.23+val*0.05));
                        return <div key={i} className="flex-1 rounded-full" style={{height:`${h}px`,background:color,opacity:0.9}}/>;
                      })}
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-4 flex items-center gap-3 font-display font-bold">
                <span className="text-[var(--muted)] text-sm">MATCH</span>
                <div className="h-3 flex-1 rounded-full bg-black/55 overflow-hidden">
                  <div className="h-full transition-all" style={{width:`${similarity}%`,background:similarity>92?'#2ee6c8':'#ffc857'}}/>
                </div>
                <span>{Math.round(similarity)}%</span>
              </div>
              <input aria-label="Frequency" type="range" min={0} max={100} value={freq}
                onChange={(e)=>{setFreq(Number(e.target.value)); beep(400+Number(e.target.value)*8,0.05,'sine',0.04);}}
                className="mt-4 w-full h-8 cursor-pointer"/>
              <div className="flex justify-between font-display text-xs text-[var(--muted)]"><span>0 Hz</span><span className="text-white text-base">{freq} Hz</span><span>100 Hz</span></div>
              {decodeMsg&&<div className="mt-3 rounded-xl border border-[var(--amber)]/50 bg-[var(--amber)]/10 px-3.5 py-2.5 font-bold [overflow-wrap:anywhere]">{decodeMsg}</div>}
              <div className="mt-5 flex gap-2.5">
                <button className={btnGhost+' flex-1'} onClick={()=>setScreen('playing')}>Step away</button>
                <button className={btnPrimary+' flex-[2]'} onClick={tryDecode}>Lock frequency</button>
              </div>
            </div>
          </div></div>
        )}

        {/* ===== FINAL CHOICE ===== */}
        {screen==='choice'&&(
          <div className={overlayCls}><div className="flex min-h-full items-center justify-center">
            <div className={panelCls+' max-w-2xl'}>
              <div className="text-center">
                <Sparkles className="mx-auto text-[var(--amber)]" size={30}/>
                <h2 className="mt-2 font-display text-3xl font-black">The Truth of Planet Zero</h2>
                <p className="mx-auto mt-2 max-w-lg font-semibold leading-snug text-white/90 [overflow-wrap:anywhere]">
                  The signal was never alien. A lost Earth colony survived here, changed by this world —
                  Zib, Luma and Ora are its descendants, calling home for a hundred years.
                  Your ship can fly. The tower can speak. What happens next is yours.
                </p>
              </div>
              <div className="mt-6 grid gap-3 sm:grid-cols-3">
                {([
                  ['warn',<Radio key="i" size={26}/>, 'Send a reply to Earth','Warn them, and tell them who is really calling.'],
                  ['leave',<Rocket key="i" size={26}/>, 'Leave Planet Zero','Fly the repaired ship home with the truth aboard.'],
                  ['stay',<Crown key="i" size={26}/>, 'Stay and become the bridge','Remain as keeper — Rise2King of Planet Zero.'],
                ] as const).map(([key,icon,title,text])=>(
                  <button key={key} onClick={()=>chooseEnding(key)}
                    className="rounded-3xl border border-white/20 bg-white/5 p-4 text-left hover:border-[var(--teal)] hover:bg-[var(--teal)]/10 active:scale-[.98] transition">
                    <span className="text-[var(--teal)]">{icon}</span>
                    <span className="mt-2 block font-display font-bold leading-tight [overflow-wrap:anywhere]">{title}</span>
                    <span className="mt-1 block text-sm font-semibold text-[var(--muted)] leading-snug [overflow-wrap:anywhere]">{text}</span>
                  </button>
                ))}
              </div>
              <button className="mt-4 w-full py-1 font-bold text-[var(--muted)] underline underline-offset-4" onClick={()=>setScreen('playing')}>Not yet — keep exploring</button>
            </div>
          </div></div>
        )}

        {/* ===== GAME OVER ===== */}
        {screen==='gameover'&&(
          <div className={overlayCls}><div className="flex min-h-full items-center justify-center">
            <div className={panelCls+' text-center'}>
              <ShieldAlert className="mx-auto text-rose-400" size={40}/>
              <h2 className="mt-2 font-display text-3xl font-black">Signal Lost</h2>
              <p className="mt-2 font-semibold text-[var(--muted)] leading-snug">You collapse under the violet sky… and wake to Zib nudging your helmet. The planet is not done with you.</p>
              <div className="mt-6 flex flex-col gap-2.5">
                <button className={btnPrimary} onClick={respawn}>Respawn at the ship</button>
                <button className={btnGhost} onClick={()=>restart(true)}>Restart expedition</button>
              </div>
            </div>
          </div></div>
        )}

        {/* ===== ENDING ===== */}
        {screen==='ending'&&ending&&(
          <div className={overlayCls}><div className="flex min-h-full items-center justify-center">
            <div className={panelCls+' text-center'}>
              <div className="text-[var(--amber)] flex justify-center">
                {ending==='warn'?<Radio size={42}/>:ending==='leave'?<Rocket size={42}/>:<Crown size={42}/>}
              </div>
              <h2 className="mt-3 font-display text-[clamp(1.5rem,6vw,2.2rem)] font-black leading-tight [overflow-wrap:anywhere]">{ENDINGS[ending].title}</h2>
              <p className="mx-auto mt-3 max-w-md text-lg font-semibold leading-relaxed [overflow-wrap:anywhere]">{ENDINGS[ending].text}</p>
              <div className="mx-auto mt-5 grid max-w-md grid-cols-4 gap-2 text-center">
                {([['Trust',Math.round(hud.trust)],['Logs',`${hud.logs}/5`],['Crystals',`${hud.got.crystal}/10`],['Creatures',`${hud.creatures}/3`]] as const).map(([n,v])=>(
                  <div key={n} className="rounded-xl bg-white/5 border border-white/10 px-1 py-2.5">
                    <div className="font-display font-black text-[var(--teal)]">{v}</div>
                    <div className="text-[11px] font-bold text-[var(--muted)]">{n}</div>
                  </div>
                ))}
              </div>
              {endingSaved&&<p className="mt-3 font-bold text-[var(--teal)]">{endingSaved}</p>}
              <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
                <button className={btnPrimary+' flex-1'} onClick={()=>restart(true)}>Play again</button>
                <button className={btnGhost+' flex-1'} onClick={()=>restart(false)}>Title screen</button>
              </div>
            </div>
          </div></div>
        )}
      </div>
    </div>
  );
}
