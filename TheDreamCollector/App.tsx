import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Play, Pause, Volume2, VolumeX, Sparkles, Moon, RotateCcw, Home, Star, Heart, Compass, Crown, KeyRound } from 'lucide-react';

/* ================= types ================= */
type Mode = 'start'|'playing'|'paused'|'intro'|'memory'|'gameover'|'choice'|'ending';
interface Plat { x:number;z:number;w:number;d:number;y:number;h:number;c:string;kind?:string;phase?:number;ceil?:boolean }
interface Decor { x:number;z:number;y:number;kind:string;c:string;s:number;label?:string }
interface Enemy { x:number;z:number;y:number;bx:number;bz:number;range:number;axis:'x'|'z';speed:number;type:string;phase:number }
interface Switch { id:string;x:number;z:number;y:number;label:string;kind:'puzzle'|'flip'|'orb' }
interface Frag { x:number;z:number;y:number }
interface Level {
  name:string;person:string;physics:string;desc:string;story:string;memoryName:string;
  sky:[string,string];grav:number;jump:number;speed:number;scale:number[];
  plats:Plat[];decors:Decor[];enemies:Enemy[];switches:Switch[];frags:Frag[];
  memory:{x:number;z:number;y:number};gate:{x:number;z:number;w:number;d:number}|null;
  start:{x:number;z:number};currents:{x:number;z:number;w:number;d:number;fx:number;fz:number}[];
  objectivePuzzle:string;portalColor:string;
}
const P=(x:number,z:number,w:number,d:number,y:number,c:string,kind?:string,phase?:number):Plat=>({x,z,w,d,y,h:kind==='water'?0.4:1,c,kind,phase});
const C=(x:number,z:number,w:number,d:number,y:number,c:string):Plat=>({x,z,w,d,y,h:1,c,kind:'ceil',ceil:true});
const D=(x:number,z:number,kind:string,c:string,s=1,y=0,label?:string):Decor=>({x,z,y,kind,c,s,label});
const E=(x:number,z:number,type:string,axis:'x'|'z'='x',range=3,speed=0.7,y=0):Enemy=>({x,z,y,bx:x,bz:z,range,axis,speed,type,phase:Math.random()*6});

/* memory island + bridge shared skeleton (gate blocks the bridge) */
function memoryIsland(c:string,bridge:string):Plat[]{
  return [P(0,-11.5,3.4,4,0.4,bridge,'bridge'),P(0,-15,7,5,1.2,c),P(0,-13.2,3,1.4,0.8,c)];
}
const GATE={x:0,z:-10.2,w:3.6,d:0.8};

const LEVELS:Level[]=[
{ name:"Milo's Toy Dream",person:'Child Milo',physics:'Bouncy',portalColor:'#ff8fab',
  desc:'Everything in Milo\u2019s dream bounces. Giant blocks, a teddy the size of a house, and toy robots that have forgotten how to play nicely.',
  story:'Milo remembers now: the afternoon he built a tower taller than himself, and his sister caught it \u2014 and him \u2014 when it fell. He laughs in his sleep.',
  memoryName:'Memory Star',sky:['#3a2a7a','#ff9ecb'],grav:18,jump:11,speed:6.4,scale:[523,587,659,784,880,1047],
  objectivePuzzle:'Press the 2 big toy buttons to open the block gate',
  plats:[P(0,2,30,26,0,'#7c5cbf'),P(-9,-4,6,6,1,'#ff8fab'),P(-9,-4,4,4,2,'#ffd166'),P(9,-3,6,6,1,'#4cc9f0'),P(9,-3,4,4,2.2,'#7bf1d3'),
    P(-5,6,3,3,0.25,'#ff5d8f','bounce'),P(6,7,3,3,0.25,'#ff5d8f','bounce'),P(0,-6,4,3,1.4,'#f72585'),
    P(-13,4,4,4,1.6,'#ffd166'),P(13,5,4,4,1.8,'#b388ff'),...memoryIsland('#8e6cc8','#ff8fab')],
  decors:[D(-12,-8,'teddy','#c98a5e',2.2),D(-13,9,'block','#ff5d8f',1.6),D(13,-8,'block','#4cc9f0',1.8),D(12,10,'ball','#ffd166',1.2),
    D(-6,11,'block','#7bf1d3',1.2),D(7,-8,'star','#ffd166',1,2.4),D(-14,-1,'ball','#ff8fab',1),D(14,0,'teddy','#a9714b',1.4)],
  enemies:[E(-5,-1,'robot','x',4,0.8),E(6,2,'robot','z',4,0.7),E(0,9,'robot','x',6,0.6)],
  switches:[{id:'b1',x:-9,z:-4,y:2,label:'Toy Button',kind:'puzzle'},{id:'b2',x:9,z:-3,y:2.2,label:'Toy Button',kind:'puzzle'}],
  frags:[{x:-13,z:4,y:2.6},{x:13,z:5,y:2.8},{x:0,z:-6,y:2.6}],
  memory:{x:0,z:-15,y:2.4},gate:GATE,start:{x:0,z:11},currents:[] },

{ name:"The Old Sailor's Ocean Dream",person:'Old Sailor',physics:'Float',portalColor:'#4cc9f0',
  desc:'The sea hangs in the sky here and gravity has gone soft as foam. Drift between islands, ride the currents, and mind the jellies.',
  story:'The sailor remembers the night the lighthouse found him through the storm \u2014 and the voice on the shore that never stopped calling his name.',
  memoryName:'Memory Compass',sky:['#062a5e','#1b7f9e'],grav:7,jump:6.8,speed:5.6,scale:[392,440,494,587,659,784],
  objectivePuzzle:'Light the 2 harbour buoys to open the tide gate',
  plats:[P(0,10,12,8,0,'#e8d8a8'),P(-8,3,7,7,0.4,'#e8d8a8'),P(8,3,7,7,0.4,'#dfc98f'),P(-8,-5,7,7,0.9,'#e8d8a8'),P(8,-5,7,7,0.9,'#dfc98f'),
    P(0,-2,6,6,0.6,'#efe0b0'),P(0,4.5,3,4,0.3,'#b08968','bridge'),P(-4,-1,3,4,0.6,'#b08968','bridge'),P(4,-1,3,4,0.6,'#b08968','bridge'),
    P(-13,-9,5,5,1.6,'#e8d8a8'),P(13,-9,5,5,1.6,'#e8d8a8'),P(0,-8,5,4,0.8,'#efe0b0'),
    P(0,0,44,44,-2.4,'#0b5e7a','water'),...memoryIsland('#e8d8a8','#b08968')],
  decors:[D(-11,8,'boat','#b08968',1.6,-0.6),D(11,-2,'boat','#8d6e63',1.4,-0.6),D(-8,5,'tree','#2a9d8f',1.4,0.4),D(9,-7,'tree','#2a9d8f',1.2,0.9),
    D(0,12,'lamp','#ffd166',1.2),D(-14,-12,'cloud','#dff6ff',1.6,4),D(14,-13,'cloud','#dff6ff',1.4,5),D(5,9,'shell','#ffb4a2',0.9),D(-5,-8,'shell','#ffc8dd',0.9,0.9)],
  enemies:[E(-4,6,'jelly','x',3,0.6,1.6),E(5,-3,'jelly','z',3,0.5,1.8),E(0,-6,'jelly','x',4,0.55,2)],
  switches:[{id:'buoy1',x:-8,z:-5,y:0.9,label:'Harbour Buoy',kind:'puzzle'},{id:'buoy2',x:8,z:-5,y:0.9,label:'Harbour Buoy',kind:'puzzle'}],
  frags:[{x:-13,z:-9,y:2.8},{x:13,z:-9,y:2.8},{x:0,z:-2,y:2.2}],
  memory:{x:0,z:-15,y:2.4},gate:GATE,start:{x:0,z:11},
  currents:[{x:0,z:0,w:9,d:12,fx:0,fz:-3.2},{x:-8,z:-1,w:7,d:8,fx:2.6,fz:0}] },

{ name:"Aria's Music Dream",person:'Dancer Aria',physics:'Rhythm',portalColor:'#c77dff',
  desc:'Aria\u2019s dream keeps time. Violet platforms hold on one beat, gold on the next \u2014 cross on the rhythm or fall through the silence.',
  story:'Aria remembers her first recital: one wrong note, then her mother\u2019s laugh from the front row turning the mistake into the best part of the song.',
  memoryName:'Memory Song',sky:['#2b1055','#7b2cbf'],grav:22,jump:9.4,speed:6.2,scale:[440,523,587,659,784,880],
  objectivePuzzle:'Ring the 3 note bells to open the stave gate',
  plats:[P(0,7,30,16,0,'#4a2a7a'),P(-10,0,5,5,1,'#5e35b1'),P(10,0,5,5,1,'#5e35b1'),P(0,3,5,4,1.2,'#6a3fb5'),
    P(-4,-4,4,4,0.8,'#9d4edd','rhythm',0),P(0,-6,4,4,1,'#ffb703','rhythm',1),P(4,-4,4,4,0.8,'#9d4edd','rhythm',0),
    P(-9,-7,4,4,1.4,'#ffb703','rhythm',1),P(9,-7,4,4,1.4,'#9d4edd','rhythm',0),P(0,-8.6,4,3,0.6,'#6a3fb5'),
    P(-13,9,4,4,1.8,'#7b2cbf'),P(13,9,4,4,1.8,'#7b2cbf'),
    P(0,-11.5,3.4,4,0.8,'#9d4edd','rhythm',0),P(0,-15,7,5,1.2,'#5e35b1'),P(0,-13.2,3,1.4,0.9,'#ffb703','rhythm',1)],
  decors:[D(-12,-3,'note','#ff8fab',1.8,1),D(12,-3,'note','#ffd166',1.8,1),D(-6,11,'note','#7bf1d3',1.3),D(6,11,'note','#4cc9f0',1.3),
    D(0,-17,'star','#ffd166',1.6,4),D(-14,4,'crystal','#c77dff',1.4),D(14,4,'crystal','#ff8fab',1.4)],
  enemies:[E(-6,6,'note','x',4,0.9,1),E(6,6,'note','x',4,0.9,1),E(0,-1,'note','z',2.5,0.8,1.6)],
  switches:[{id:'n1',x:-10,z:0,y:1,label:'Note Bell',kind:'puzzle'},{id:'n2',x:10,z:0,y:1,label:'Note Bell',kind:'puzzle'},{id:'n3',x:0,z:3,y:1.2,label:'Note Bell',kind:'puzzle'}],
  frags:[{x:-13,z:9,y:3},{x:13,z:9,y:3},{x:-9,z:-7,y:2.6}],
  memory:{x:0,z:-15,y:2.4},gate:GATE,start:{x:0,z:12},currents:[] },

{ name:"The Inventor's Gravity Dream",person:'Inventor',physics:'Gravity Flip',portalColor:'#7bf1d3',
  desc:'The Inventor built a dream where down is a suggestion. Flip gravity at the brass switches, walk the ceiling, and reach the master gear.',
  story:'The Inventor remembers the machine that failed forty-one times \u2014 and the friend who brought tea on the forty-second, the night it finally sang.',
  memoryName:'Memory Gear',sky:['#0d2b2e','#14665a'],grav:22,jump:9.4,speed:6.2,scale:[330,392,440,494,587,659],
  objectivePuzzle:'Flip gravity, walk the ceiling, and turn the Master Gear',
  plats:[P(0,2,30,26,0,'#37505c'),P(-10,-2,5,5,1,'#4a6b7a'),P(10,-2,5,5,1,'#4a6b7a'),P(0,6,6,4,0.8,'#527a8a'),
    C(0,4,26,18,8,'#2c4450'),C(-9,-6,8,6,8,'#33505e'),C(9,-6,8,6,8,'#33505e'),C(0,-7,7,5,8,'#3d6070'),
    P(-13,9,4,4,1.8,'#4a6b7a'),P(13,9,4,4,1.8,'#4a6b7a'),...memoryIsland('#41606e','#c9a227')],
  decors:[D(-13,-8,'gear','#c9a227',2,1),D(13,-8,'gear','#8ecae6',1.7,1),D(-7,11,'gear','#7bf1d3',1.2),D(7,11,'crystal','#ffd166',1.2),
    D(0,-17,'gear','#ffd166',1.8,3.5),D(-14,2,'lamp','#7bf1d3',1.2),D(14,2,'lamp','#7bf1d3',1.2)],
  enemies:[E(-6,2,'gearbot','x',4,0.7),E(6,8,'gearbot','x',4,0.7),E(0,-5,'gearbot','x',5,0.6)],
  switches:[{id:'flip1',x:0,z:10,y:0,label:'Gravity Switch',kind:'flip'},
    {id:'gear',x:0,z:-7,y:8,label:'Master Gear (ceiling)',kind:'puzzle'},
    {id:'flip2',x:5,z:-7,y:8,label:'Gravity Switch (ceiling)',kind:'flip'}],
  frags:[{x:-13,z:9,y:3},{x:13,z:9,y:3},{x:-9,z:-6,y:6.8}],
  memory:{x:0,z:-15,y:2.4},gate:GATE,start:{x:0,z:12},currents:[] },

{ name:"The Lost King's Nightmare",person:'Lost King',physics:'Nightmare',portalColor:'#ffd166',
  desc:'The Thief keeps the Crown Memory here, in a castle that forgot the sun. Your lantern holds the dark back. Gather 3 light orbs to break the Thief.',
  story:'The King remembers: he was never loved for the crown. He was loved for the winter he opened the castle stores and ate last, like everyone else.',
  memoryName:'Crown Memory',sky:['#05030f','#1c1440'],grav:24,jump:9.4,speed:6.6,scale:[262,311,349,392,466,523],
  objectivePuzzle:'Collect 3 light orbs to defeat the Nightmare Thief',
  plats:[P(0,2,30,26,0,'#2a2440'),P(-10,-3,5,5,1,'#38304f'),P(10,-3,5,5,1,'#38304f'),P(0,5,6,4,0.8,'#453b63'),
    P(-13,8,4,4,1.8,'#38304f'),P(13,8,4,4,1.8,'#38304f'),P(-6,-8,4,3,0.6,'#453b63'),P(6,-8,4,3,0.6,'#453b63'),
    ...memoryIsland('#332b4d','#8a6d2f')],
  decors:[D(-13,-9,'pillar','#4a4066',2.4),D(13,-9,'pillar','#4a4066',2.4),D(-13,3,'pillar','#3d3457',2),D(13,3,'pillar','#3d3457',2),
    D(-5,11,'torch','#ff9e4f',1.2),D(5,11,'torch','#ff9e4f',1.2),D(0,-17.5,'throne','#8a6d2f',2,1.2),D(-4,-15,'mirror','#a8dadc',1.4,1.2),D(4,-15,'mirror','#a8dadc',1.4,1.2)],
  enemies:[E(-7,4,'shadow','x',4,0.9),E(7,4,'shadow','x',4,0.9),E(0,-4,'shadow','x',6,0.8)],
  switches:[{id:'orb1',x:-10,z:-3,y:1,label:'Light Orb',kind:'orb'},{id:'orb2',x:10,z:-3,y:1,label:'Light Orb',kind:'orb'},{id:'orb3',x:0,z:5,y:0.8,label:'Light Orb',kind:'orb'}],
  frags:[{x:-13,z:8,y:3},{x:13,z:8,y:3},{x:0,z:-8,y:2}],
  memory:{x:0,z:-15,y:2.4},gate:GATE,start:{x:0,z:12},currents:[] },
];

const HUB:Level={ name:'Dream Observatory',person:'',physics:'Calm',portalColor:'#ffd166',
  desc:'',story:'',memoryName:'',sky:['#160f3d','#4a2a7a'],grav:22,jump:9.4,speed:6.4,scale:[523,659,784],
  objectivePuzzle:'Walk to a glowing dream door and press F',
  plats:[P(0,1,34,28,0,'#3d2b6e'),P(0,-8,30,5,0.5,'#4c3790'),P(0,2,6,6,0.4,'#5a439e'),P(-13,8,5,5,1,'#4c3790'),P(13,8,5,5,1,'#4c3790')],
  decors:[D(-15,-4,'telescope','#c9a227',1.8,0.5),D(15,-4,'bed','#ff8fab',1.6,0.5),D(-14,11,'lamp','#ffd166',1.3),D(14,11,'lamp','#ffd166',1.3),
    D(-8,12,'crystal','#7bf1d3',1.2),D(8,12,'crystal','#c77dff',1.2),D(0,14,'star','#ffd166',1.4,3)],
  enemies:[],switches:[],frags:[],memory:{x:0,z:2,y:1.6},gate:null,start:{x:0,z:10},currents:[] };
const PORTALS=LEVELS.map((l,i)=>({x:(i-2)*6.4,z:-8.6,level:i}));
const ENDINGS=[
 {id:'return',title:'Return All Memories',icon:'🌅',text:'You open the jar beneath the observatory dome and five lights rise like slow fireworks, each finding its sleeper. Milo laughs. A sailor weeps with relief. Aria hums. The Inventor reaches for her tools. And somewhere, an old king stands a little straighter \u2014 remembering he was loved, he can finally lay the crown down. The Nightmare Thief, with nothing left to steal, shrinks to a shadow no bigger than a bad dream, and is gone by morning.'},
 {id:'king',title:"Keep the King's Memory",icon:'👑',text:'Four lights drift home. The fifth \u2014 warm, golden, heavy \u2014 you press to your own chest. Suddenly you remember a throne, a winter, a kingdom that loved you. By dawn the castle gates stand open and the court bows to a face they half-recognise. You are king now, Rise2King fulfilled \u2014 but some nights, in the mirror, an old man\u2019s eyes look back, still searching for what you kept.'},
 {id:'destroy',title:'Destroy the Nightmare Jar',icon:'🔮',text:'You hurl the jar against the observatory stones. It does not break like glass \u2014 it breaks like a held breath. Every stolen memory, including ones the Thief took long before tonight, bursts free at once. Across the sleeping city people wake mid-sentence, remembering names, faces, songs. The Thief screams as its hoard unmakes it. You will have to collect dreams the slow way now: by listening.'},
];

/* ================= helpers ================= */
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
const dist2=(ax:number,az:number,bx:number,bz:number)=>Math.hypot(ax-bx,az-bz);
function shade(hex:string,f:number){const n=parseInt(hex.slice(1),16);const r=clamp(((n>>16)&255)*f,0,255)|0,g=clamp(((n>>8)&255)*f,0,255)|0,b=clamp((n&255)*f,0,255)|0;return `rgb(${r},${g},${b})`;}

export default function App(){
  const canvasRef=useRef<HTMLCanvasElement>(null);
  const [mode,setMode]=useState<Mode>('start');
  const [levelIdx,setLevelIdx]=useState(-1);
  const [completed,setCompleted]=useState<boolean[]>([false,false,false,false,false]);
  const [fragCounts,setFragCounts]=useState<number[]>([0,0,0,0,0]);
  const [muted,setMuted]=useState(false);
  const [message,setMessage]=useState('');
  const [ending,setEnding]=useState<typeof ENDINGS[0]|null>(null);
  const [hud,setHud]=useState({stability:100,objective:'',prompt:'',compass:0,target:'',gateOpen:false,switches:0,totalSwitches:0});
  const [joyKnob,setJoyKnob]=useState({x:0,y:0});

  const modeRef=useRef<Mode>('start'); modeRef.current=mode;
  const levelRef=useRef(-1);
  const completedRef=useRef(completed); completedRef.current=completed;
  const fragRef=useRef(fragCounts); fragRef.current=fragCounts;
  const mutedRef=useRef(false); mutedRef.current=muted;
  const player=useRef({x:0,y:0,z:10,vy:0,grounded:true,face:1,moving:false,invuln:0,walk:0});
  const yaw=useRef(0);
  const keys=useRef<Set<string>>(new Set());
  const joy=useRef({x:0,y:0});
  const sprintRef=useRef(false);
  const jumpQueued=useRef(false);
  const gravDir=useRef(-1);
  const stability=useRef(100);
  const switchesDone=useRef<Set<string>>(new Set());
  const fragsTaken=useRef<Set<number>>(new Set());
  const gateOpen=useRef(false);
  const boss=useRef({x:0,z:-7,y:0,active:true});
  const enemiesState=useRef<Enemy[]>([]);
  const timeRef=useRef(0);
  const lastHurt=useRef(0);
  const audioRef=useRef<AudioContext|null>(null);
  const progressId=useRef<string|null>(null);
  const idemKey=useRef('dream-progress-'+Math.random().toString(36).slice(2));
  const msgTimer=useRef<any>(null);

  const level=levelIdx===-1?HUB:LEVELS[levelIdx];
  const memCount=completed.filter(Boolean).length;
  const fragTotal=fragCounts.reduce((a,b)=>a+b,0);

  const say=useCallback((t:string)=>{setMessage(t);clearTimeout(msgTimer.current);msgTimer.current=setTimeout(()=>setMessage(''),3400);},[]);

  /* ---------- persistence (shared records) ---------- */
  const saveProgress=useCallback(async(comp:boolean[],frags:number[],end:string|null)=>{
    try{
      const value={completed:comp,fragments:frags,ending:end};
      if(progressId.current){
        await fetch("actions",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({action:"records.replace",args:{collection:"dream_progress",id:progressId.current,value}})});
      }else{
        const r=await fetch("actions",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({action:"records.create",args:{collection:"dream_progress",value,idempotency_key:idemKey.current}})});
        const j=await r.json(); if(r.ok&&j.data?.id) progressId.current=j.data.id;
      }
    }catch{/* API unavailable in preview: game continues in-memory */}
  },[]);
  useEffect(()=>{ (async()=>{
    try{
      const r=await fetch("actions",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({action:"records.list",args:{collection:"dream_progress",limit:1}})});
      const j=await r.json();
      const rec=j?.data?.records?.[0];
      if(r.ok&&rec){ progressId.current=rec.id;
        if(Array.isArray(rec.value?.completed)) setCompleted([0,1,2,3,4].map(i=>!!rec.value.completed[i]));
        if(Array.isArray(rec.value?.fragments)) setFragCounts([0,1,2,3,4].map(i=>clamp(rec.value.fragments[i]||0,0,3)));
      }
    }catch{/* offline preview */}
  })(); },[]);

  /* ---------- audio ---------- */
  const tone=useCallback((freq:number,dur=0.35,vol=0.12,type:OscillatorType='sine',delay=0)=>{
    if(mutedRef.current) return;
    try{
      if(!audioRef.current) audioRef.current=new (window.AudioContext||(window as any).webkitAudioContext)();
      const ac=audioRef.current; if(ac.state==='suspended') ac.resume();
      const o=ac.createOscillator(),g=ac.createGain(); o.type=type; o.frequency.value=freq;
      const t=ac.currentTime+delay; g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(vol,t+0.02);
      g.gain.exponentialRampToValueAtTime(0.0001,t+dur); o.connect(g).connect(ac.destination); o.start(t); o.stop(t+dur+0.05);
    }catch{}
  },[]);
  const chime=useCallback((step=0)=>{const s=(levelRef.current===-1?HUB:LEVELS[levelRef.current]).scale; tone(s[clamp(step,0,s.length-1)],0.5,0.12); tone(s[clamp(step,0,s.length-1)]*2,0.35,0.04,'sine',0.03);},[tone]);
  const arpeggio=useCallback(()=>{[0,1,2,3,4].forEach((i)=>{const s=(levelRef.current===-1?HUB:LEVELS[levelRef.current]).scale; tone(s[i%s.length],0.6,0.11,'sine',i*0.11);});},[tone]);

  /* ---------- level flow ---------- */
  const loadLevel=useCallback((idx:number,showIntro:boolean)=>{
    levelRef.current=idx; setLevelIdx(idx);
    const lv=idx===-1?HUB:LEVELS[idx];
    player.current={x:lv.start.x,y:0.2,z:lv.start.z,vy:0,grounded:false,face:1,moving:false,invuln:0,walk:0};
    yaw.current=0; gravDir.current=-1; stability.current=100;
    switchesDone.current=new Set(); fragsTaken.current=new Set(); gateOpen.current=false;
    enemiesState.current=lv.enemies.map(e=>({...e}));
    boss.current={x:0,z:-6.5,y:0,active:idx===4};
    setMode(showIntro&&idx>=0?'intro':'playing');
  },[]);

  const objectiveFor=useCallback(():string=>{
    const idx=levelRef.current;
    if(idx===-1){
      if(completedRef.current.every(Boolean)) return 'All 5 memories recovered — place them on the pedestal (centre) and choose';
      const next=completedRef.current.findIndex(c=>!c);
      return `Enter ${LEVELS[next].person}\u2019s dream door and press F`;
    }
    const lv=LEVELS[idx];
    if(gateOpen.current) return `The way is open — collect the ${lv.memoryName} (F)`;
    return lv.objectivePuzzle+`  (${switchesDone.current.size}/${lv.switches.filter(s=>s.kind!=='flip').length})`;
  },[]);

  const nearestInteract=useCallback(():{label:string;act:()=>void;tx:number;tz:number}|null=>{
    const p=player.current, idx=levelRef.current;
    if(idx===-1){
      if(completedRef.current.every(Boolean)&&dist2(p.x,p.z,0,2)<3.2)
        return {label:'Place the memories',tx:0,tz:2,act:()=>setMode('choice')};
      for(const portal of PORTALS){
        if(dist2(p.x,p.z,portal.x,portal.z)<2.6){
          const locked=portal.level>0&&!completedRef.current[portal.level-1];
          return {label:locked?`${LEVELS[portal.level].person} — locked (finish the dream before)`: `Enter ${LEVELS[portal.level].person}\u2019s dream`,
            tx:portal.x,tz:portal.z,act:()=>{
              if(locked){say('This door is sealed. Recover the previous memory first.');tone(196,0.4,0.1,'triangle');return;}
              arpeggio(); loadLevel(portal.level,true);
            }};
        }
      }
      return null;
    }
    const lv=LEVELS[idx];
    if(dist2(p.x,p.z,lv.memory.x,lv.memory.z)<2.6&&Math.abs(p.y-lv.memory.y)<2.6){
      return {label:gateOpen.current?`Collect the ${lv.memoryName}`:`${lv.memoryName} — sealed by the puzzle`,tx:lv.memory.x,tz:lv.memory.z,act:()=>{
        if(!gateOpen.current){say('The memory is sealed. Finish the puzzle first.');tone(196,0.4,0.1,'triangle');return;}
        const comp=[...completedRef.current]; comp[idx]=true; setCompleted(comp); completedRef.current=comp;
        saveProgress(comp,fragRef.current,null); arpeggio(); setMode('memory');
      }};
    }
    let best:Switch|null=null,bd=2.6;
    for(const s of lv.switches){
      if(s.kind==='orb') continue;
      if(s.kind==='puzzle'&&switchesDone.current.has(s.id)) continue;
      const d=dist2(p.x,p.z,s.x,s.z);
      if(d<bd&&Math.abs(p.y-s.y)<2.8){bd=d;best=s;}
    }
    if(best){ const s=best;
      return {label:s.kind==='flip'?'Flip gravity':s.label,tx:s.x,tz:s.z,act:()=>{
        if(s.kind==='flip'){ gravDir.current*=-1; player.current.vy=0; player.current.grounded=false;
          say(gravDir.current===1?'Gravity flipped — the ceiling is your floor now.':'Gravity restored.');
          tone(330,0.3,0.1,'triangle'); tone(660,0.4,0.1,'sine',0.12); return; }
        switchesDone.current.add(s.id); chime(switchesDone.current.size);
        const need=lv.switches.filter(x=>x.kind==='puzzle').length;
        if(switchesDone.current.size>=need){ gateOpen.current=true; say('The gate dissolves into light! The memory is reachable.'); arpeggio(); }
        else say(`${s.label} awakened (${switchesDone.current.size}/${need}).`);
      }};
    }
    return null;
  },[arpeggio,chime,loadLevel,say,saveProgress,tone]);

  const interact=useCallback(()=>{ if(modeRef.current!=='playing')return; const n=nearestInteract(); if(n)n.act(); },[nearestInteract]);

  /* ---------- keyboard ---------- */
  useEffect(()=>{
    const down=(e:KeyboardEvent)=>{
      const k=e.key.toLowerCase();
      if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k)) e.preventDefault();
      if(k===' '&&!e.repeat) jumpQueued.current=true;
      if(k==='f'&&!e.repeat) interact();
      if(k==='m') setMuted(m=>!m);
      if((k==='p'||k==='escape')&&!e.repeat){
        if(modeRef.current==='playing') setMode('paused');
        else if(modeRef.current==='paused') setMode('playing');
      }
      keys.current.add(k);
    };
    const up=(e:KeyboardEvent)=>keys.current.delete(e.key.toLowerCase());
    window.addEventListener('keydown',down); window.addEventListener('keyup',up);
    return ()=>{window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);};
  },[interact]);

  /* ================= game loop + renderer ================= */
  useEffect(()=>{
    const canvas=canvasRef.current!; const ctx=canvas.getContext('2d')!;
    let raf=0,last=performance.now(),hudTick=0;
    const resize=()=>{const dpr=Math.min(2,window.devicePixelRatio||1);canvas.width=canvas.clientWidth*dpr;canvas.height=canvas.clientHeight*dpr;};
    resize(); window.addEventListener('resize',resize);

    const respawn=(hurt:boolean)=>{
      const lv=levelRef.current===-1?HUB:LEVELS[levelRef.current];
      if(hurt){ stability.current-=15; lastHurt.current=timeRef.current; tone(160,0.4,0.12,'triangle');
        if(stability.current<=0){stability.current=0;setMode('gameover');return;}
        say('You fell out of the dream\u2026 stability -15'); }
      player.current.x=lv.start.x;player.current.z=lv.start.z;player.current.y=0.4;player.current.vy=0;gravDir.current=-1;
    };
    const damage=(fromX:number,fromZ:number)=>{
      const p=player.current; if(p.invuln>0)return;
      p.invuln=1.6; stability.current-=15; lastHurt.current=timeRef.current; tone(140,0.35,0.14,'sawtooth');
      const d=Math.max(0.4,dist2(p.x,p.z,fromX,fromZ)); p.x+=(p.x-fromX)/d*1.6; p.z+=(p.z-fromZ)/d*1.6; p.vy=4;
      say('A nightmare touched you! Stability -15');
      if(stability.current<=0){stability.current=0;setMode('gameover');}
    };

    const step=(dt:number)=>{
      const idx=levelRef.current, lv=idx===-1?HUB:LEVELS[idx], p=player.current, t=timeRef.current;
      /* input */
      let ix=joy.current.x, iy=joy.current.y;
      if(keys.current.has('a')||keys.current.has('arrowleft'))ix-=1;
      if(keys.current.has('d')||keys.current.has('arrowright'))ix+=1;
      if(keys.current.has('w')||keys.current.has('arrowup'))iy+=1;
      if(keys.current.has('s')||keys.current.has('arrowdown'))iy-=1;
      const len=Math.hypot(ix,iy); if(len>1){ix/=len;iy/=len;}
      const sy=Math.sin(yaw.current),cy=Math.cos(yaw.current);
      const fx=-sy,fz=-cy,rx=cy,rz=-sy;
      const sprint=keys.current.has('shift')||sprintRef.current;
      const spd=lv.speed*(sprint?1.55:1)*(p.grounded?1:0.92);
      const mx=(fx*iy+rx*ix)*spd, mz=(fz*iy+rz*ix)*spd;
      p.moving=len>0.12;
      if(p.moving){p.walk+=dt*(sprint?13:9); if(Math.abs(ix)>0.15)p.face=ix>0?1:-1;}
      p.x=clamp(p.x+mx*dt,-19,19); p.z=clamp(p.z+mz*dt,-20,17);
      /* currents */
      for(const c of lv.currents) if(Math.abs(p.x-c.x)<c.w/2&&Math.abs(p.z-c.z)<c.d/2){p.x+=c.fx*dt;p.z+=c.fz*dt;}
      /* gate blocker */
      if(lv.gate&&!gateOpen.current){
        const g=lv.gate;
        if(Math.abs(p.x-g.x)<g.w/2+0.4&&Math.abs(p.z-g.z)<g.d/2+0.4&&p.y<9){
          p.z=g.z+(p.z>=g.z?g.d/2+0.45:-(g.d/2+0.45));
        }
      }
      /* jump + gravity */
      if(jumpQueued.current){ jumpQueued.current=false;
        if(p.grounded){p.vy=-gravDir.current*lv.jump;p.grounded=false;tone(500+Math.random()*80,0.18,0.05,'sine');} }
      const prevY=p.y;
      p.vy+=gravDir.current*lv.grav*dt; p.vy=clamp(p.vy,-22,22);
      p.y+=p.vy*dt;
      /* platform collision */
      const beat=Math.floor(t*1.15)%2;
      let landed=false;
      for(const pl of lv.plats){
        if(pl.kind==='water')continue;
        if(pl.kind?.startsWith('rhythm')&&pl.phase!==beat)continue;
        if(Math.abs(p.x-pl.x)>pl.w/2+0.25||Math.abs(p.z-pl.z)>pl.d/2+0.25)continue;
        if(!pl.ceil&&gravDir.current===-1){
          if(p.vy<=0&&prevY>=pl.y-0.35&&p.y<=pl.y){
            if(pl.kind==='bounce'){p.y=pl.y;p.vy=17.5;p.grounded=false;landed=true;tone(700,0.3,0.12);tone(1050,0.35,0.08,'sine',0.07);say('BOING!');break;}
            p.y=pl.y;p.vy=0;p.grounded=true;landed=true;
          } else if(p.grounded&&Math.abs(pl.y-p.y)<0.75&&pl.y>=p.y-0.1){p.y=pl.y;landed=true;}
        }
        if(gravDir.current===1){
          const bottom=pl.ceil?pl.y:pl.y-pl.h;
          if(p.vy>=0&&prevY<=bottom+0.35&&p.y>=bottom){p.y=bottom;p.vy=0;p.grounded=true;landed=true;}
          else if(p.grounded&&Math.abs(bottom-p.y)<0.75){p.y=bottom;landed=true;}
        }
      }
      if(!landed&&((gravDir.current===-1&&p.vy<0)||(gravDir.current===1&&p.vy>0)))p.grounded=false;
      if(p.y<-7||p.y>26)respawn(idx>=0);
      if(p.invuln>0)p.invuln-=dt;
      if(idx>=0&&stability.current<100&&t-lastHurt.current>6)stability.current=Math.min(100,stability.current+dt*2.5);
      /* enemies */
      for(const e of enemiesState.current){
        const off=Math.sin(t*e.speed+e.phase)*e.range;
        e.x=e.bx+(e.axis==='x'?off:0); e.z=e.bz+(e.axis==='z'?off:0);
        if(dist2(p.x,p.z,e.x,e.z)<0.95&&Math.abs(p.y-e.y)<1.7)damage(e.x,e.z);
      }
      /* boss */
      if(idx===4&&boss.current.active){
        const b=boss.current,d=dist2(p.x,p.z,b.x,b.z);
        if(d<17&&d>0.8){const bs=2.1+switchesDone.current.size*0.45;b.x+=(p.x-b.x)/d*bs*dt;b.z+=(p.z-b.z)/d*bs*dt;}
        if(d<1.3&&Math.abs(p.y-b.y)<2)damage(b.x,b.z);
      }
      /* fragments + orbs */
      if(idx>=0){
        lv.frags.forEach((f,i)=>{
          if(!fragsTaken.current.has(i)&&dist2(p.x,p.z,f.x,f.z)<1.15&&Math.abs(p.y+1-f.y)<1.9){
            fragsTaken.current.add(i); chime(2+fragsTaken.current.size);
            const fc=[...fragRef.current]; fc[idx]=Math.max(fc[idx],fragsTaken.current.size);
            setFragCounts(fc); fragRef.current=fc; saveProgress(completedRef.current,fc,null);
            say(`Memory fragment recovered (${fragsTaken.current.size}/3 in this dream)`);
          }
        });
        for(const s of lv.switches) if(s.kind==='orb'&&!switchesDone.current.has(s.id)
          &&dist2(p.x,p.z,s.x,s.z)<1.3&&Math.abs(p.y-s.y)<2.2){
          switchesDone.current.add(s.id); chime(switchesDone.current.size+1);
          if(switchesDone.current.size>=3){gateOpen.current=true;boss.current.active=false;
            say('The light orbs shatter the Nightmare Thief! The throne gate opens.');arpeggio();}
          else say(`Light orb gathered (${switchesDone.current.size}/3) — the Thief recoils!`);
        }
      }
    };

    /* ---------- rendering ---------- */
    const render=()=>{
      const W=canvas.width,H=canvas.height; if(!W)return;
      const idx=levelRef.current, lv=idx===-1?HUB:LEVELS[idx], p=player.current, t=timeRef.current;
      const g=ctx.createLinearGradient(0,0,0,H); g.addColorStop(0,lv.sky[0]); g.addColorStop(1,lv.sky[1]);
      ctx.fillStyle=g; ctx.fillRect(0,0,W,H);
      /* stars + moon */
      ctx.fillStyle='rgba(255,255,255,0.85)';
      for(let i=0;i<90;i++){const sx=((i*137.5)%100)/100*W, syy=((i*89.3)%55)/100*H, tw=0.5+0.5*Math.sin(t*2+i);
        ctx.globalAlpha=0.25+0.6*tw; ctx.beginPath();ctx.arc(sx,syy,(i%3)*0.7+0.8,0,7);ctx.fill();}
      ctx.globalAlpha=1;
      const moonX=W*0.82,moonY=H*0.14,moonR=Math.min(W,H)*0.055;
      const mg=ctx.createRadialGradient(moonX,moonY,moonR*0.3,moonX,moonY,moonR*3);
      mg.addColorStop(0,'rgba(255,241,196,0.9)');mg.addColorStop(0.35,'rgba(255,241,196,0.25)');mg.addColorStop(1,'rgba(255,241,196,0)');
      ctx.fillStyle=mg;ctx.beginPath();ctx.arc(moonX,moonY,moonR*3,0,7);ctx.fill();
      ctx.fillStyle='#fff3c4';ctx.beginPath();ctx.arc(moonX,moonY,moonR,0,7);ctx.fill();
      ctx.fillStyle=lv.sky[0];ctx.beginPath();ctx.arc(moonX-moonR*0.45,moonY-moonR*0.2,moonR*0.82,0,7);ctx.fill();

      const sy=Math.sin(yaw.current),cy=Math.cos(yaw.current);
      const fx=-sy,fz=-cy,rx=cy,rz=-sy;
      const camX=p.x-fx*13.5, camZ=p.z-fz*13.5, camY=p.y+1;
      const focal=H*0.95, cx=W/2, cyy=H*0.52;
      const proj=(x:number,y:number,z:number)=>{
        const dx=x-camX,dz=z-camZ;
        const depth=dx*fx+dz*fz, side=dx*rx+dz*rz;
        if(depth<0.6)return null;
        return {x:cx+side/depth*focal, y:cyy-((y-camY)-depth*0.42)/depth*focal, s:focal/depth, depth};
      };
      type Item={depth:number;draw:()=>void};
      const items:Item[]=[];
      const beat=Math.floor(t*1.15)%2, beatFrac=(t*1.15)%1;

      const drawPlat=(pl:Plat)=>{
        const top=pl.ceil?pl.y+pl.h:pl.y, bot=pl.ceil?pl.y:pl.y-pl.h;
        const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>({x:pl.x+a*pl.w/2,z:pl.z+b*pl.d/2}));
        const tc=corners.map(c=>proj(c.x,top,c.z)), bc=corners.map(c=>proj(c.x,bot,c.z));
        if(tc.some(c=>!c)||bc.some(c=>!c))return;
        const rhythm=pl.kind?.startsWith('rhythm');
        const active=!rhythm||pl.phase===beat;
        ctx.globalAlpha=rhythm?(active?(beatFrac>0.82?0.55:0.96):0.14):(pl.kind==='water'?0.88:1);
        /* sides */
        for(let i=0;i<4;i++){const j=(i+1)%4;
          const nx=i===0?0:i===1?1:i===2?0:-1, nz=i===0?-1:i===1?0:i===2?1:0;
          if(nx*-fx+nz*-fz<=0.02&&!pl.ceil)continue;
          if(nx*-fx+nz*-fz<=0.02&&pl.ceil)continue;
          ctx.fillStyle=shade(pl.c,i%2?0.62:0.48);
          ctx.beginPath();ctx.moveTo(tc[i]!.x,tc[i]!.y);ctx.lineTo(tc[j]!.x,tc[j]!.y);ctx.lineTo(bc[j]!.x,bc[j]!.y);ctx.lineTo(bc[i]!.x,bc[i]!.y);ctx.closePath();ctx.fill();
        }
        /* top (or underside for ceiling) */
        const face=pl.ceil?bc:tc;
        ctx.fillStyle=pl.kind==='bounce'?'#ff5d8f':shade(pl.c,pl.ceil?0.8:1.08);
        ctx.beginPath();face.forEach((c,i)=>i?ctx.lineTo(c!.x,c!.y):ctx.moveTo(c!.x,c!.y));ctx.closePath();ctx.fill();
        ctx.strokeStyle='rgba(255,255,255,0.22)';ctx.lineWidth=Math.max(1,tc[0]!.s*0.02);ctx.stroke();
        if(pl.kind==='bounce'){const c=proj(pl.x,pl.y+0.05,pl.z);if(c){ctx.strokeStyle='#fff';ctx.lineWidth=Math.max(2,c.s*0.06);
          ctx.beginPath();ctx.ellipse(c.x,c.y,c.s*0.8,c.s*0.3,0,0,7);ctx.stroke();
          ctx.beginPath();ctx.ellipse(c.x,c.y,c.s*0.45,c.s*0.17,0,0,7);ctx.stroke();}}
        if(pl.kind==='water'){ctx.strokeStyle='rgba(180,240,255,0.35)';ctx.lineWidth=2;
          for(let i=0;i<7;i++){const c=proj(pl.x-14+i*4.5+Math.sin(t+i)*0.7,pl.y+0.05,pl.z-8+((i*5)%16));
            if(c){ctx.beginPath();ctx.ellipse(c.x,c.y,c.s*1.1,c.s*0.28,0,0,Math.PI);ctx.stroke();}}}
        ctx.globalAlpha=1;
      };
      for(const pl of lv.plats){const c=proj(pl.x,pl.y,pl.z);if(c)items.push({depth:c.depth+ (pl.kind==='water'?30:0),draw:()=>drawPlat(pl)});}
      /* currents arrows */
      for(const cu of lv.currents){const c=proj(cu.x,0.9,cu.z);if(c)items.push({depth:c.depth,draw:()=>{
        ctx.save();ctx.translate(c.x,c.y);ctx.fillStyle='rgba(160,240,255,0.75)';
        const ang=Math.atan2(cu.fx,-cu.fz)+yaw.current;ctx.rotate(ang);
        for(let i=-1;i<=1;i++){const off=((t*1.4+i*0.33)%1)*c.s*2.4-c.s*1.2;
          ctx.beginPath();ctx.moveTo(0,off-c.s*0.5);ctx.lineTo(c.s*0.4,off);ctx.lineTo(-c.s*0.4,off);ctx.closePath();ctx.fill();}
        ctx.restore();}});}

      const billboard=(x:number,y:number,z:number,fn:(s:number)=>void,extra=0)=>{
        const c=proj(x,y,z); if(!c)return;
        items.push({depth:c.depth+extra,draw:()=>{ctx.save();ctx.translate(c.x,c.y);fn(c.s);ctx.restore();}});
      };
      const label=(txt:string,s:number,dy:number,color='#fff',size=0.34)=>{
        ctx.font=`800 ${Math.max(11,s*size)}px Nunito,sans-serif`;ctx.textAlign='center';
        ctx.fillStyle='rgba(10,6,30,0.55)';const w=ctx.measureText(txt).width+14;
        ctx.beginPath();(ctx as any).roundRect(-w/2,dy-s*size*0.85,w,s*size*1.5,8);ctx.fill();
        ctx.fillStyle=color;ctx.fillText(txt,0,dy+s*size*0.32);
      };
      const glowOrb=(s:number,r:number,color:string,pulse=1)=>{
        const gr=ctx.createRadialGradient(0,0,r*s*0.2,0,0,r*s*2.6*pulse);
        gr.addColorStop(0,'#ffffff');gr.addColorStop(0.3,color);gr.addColorStop(1,'rgba(255,255,255,0)');
        ctx.fillStyle=gr;ctx.beginPath();ctx.arc(0,0,r*s*2.6*pulse,0,7);ctx.fill();
        ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(0,0,r*s*0.55,0,7);ctx.fill();
      };

      /* decor */
      for(const d of lv.decors) billboard(d.x,d.y,d.z,(s)=>{
        const u=s*d.s; ctx.fillStyle=d.c; ctx.strokeStyle=d.c;
        switch(d.kind){
          case 'block': ctx.fillRect(-u*0.7,-u*1.4,u*1.4,u*1.4);ctx.strokeStyle='rgba(255,255,255,.7)';ctx.lineWidth=u*0.07;ctx.strokeRect(-u*0.45,-u*1.15,u*0.9,u*0.9);break;
          case 'ball': ctx.beginPath();ctx.arc(0,-u*0.7,u*0.7,0,7);ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=u*0.09;ctx.beginPath();ctx.arc(0,-u*0.7,u*0.45,0.4,2.6);ctx.stroke();break;
          case 'teddy': ctx.beginPath();ctx.ellipse(0,-u*0.8,u*0.75,u*0.85,0,0,7);ctx.fill();
            ctx.beginPath();ctx.arc(0,-u*1.95,u*0.55,0,7);ctx.fill();
            ctx.beginPath();ctx.arc(-u*0.5,-u*2.4,u*0.24,0,7);ctx.arc(u*0.5,-u*2.4,u*0.24,0,7);ctx.fill();
            ctx.fillStyle='#f2d5b8';ctx.beginPath();ctx.ellipse(0,-u*0.75,u*0.42,u*0.5,0,0,7);ctx.fill();
            ctx.beginPath();ctx.ellipse(0,-u*1.8,u*0.28,u*0.2,0,0,7);ctx.fill();
            ctx.fillStyle='#2b1a12';ctx.beginPath();ctx.arc(-u*0.2,-u*2.05,u*0.07,0,7);ctx.arc(u*0.2,-u*2.05,u*0.07,0,7);ctx.fill();break;
          case 'tree': ctx.fillStyle='#7a4a2b';ctx.fillRect(-u*0.09,-u*0.9,u*0.18,u*0.9);ctx.fillStyle=d.c;
            for(let i=0;i<3;i++){ctx.beginPath();ctx.arc((i-1)*u*0.4,-u*(1.25+ (i===1?0.35:0)),u*0.55,0,7);ctx.fill();}break;
          case 'boat': ctx.fillStyle='#8d5a33';ctx.beginPath();ctx.moveTo(-u*1.3,-u*0.5);ctx.lineTo(u*1.3,-u*0.5);ctx.lineTo(u*0.85,0);ctx.lineTo(-u*0.85,0);ctx.closePath();ctx.fill();
            ctx.strokeStyle='#5d3a1a';ctx.lineWidth=u*0.08;ctx.beginPath();ctx.moveTo(0,-u*0.5);ctx.lineTo(0,-u*2.3);ctx.stroke();
            ctx.fillStyle='#fff7e0';ctx.beginPath();ctx.moveTo(0,-u*2.3);ctx.lineTo(u*1.05,-u*0.65);ctx.lineTo(0,-u*0.65);ctx.closePath();ctx.fill();
            ctx.fillStyle='#ffd166';ctx.beginPath();ctx.moveTo(0,-u*2.3);ctx.lineTo(-u*0.8,-u*0.7);ctx.lineTo(0,-u*0.7);ctx.closePath();ctx.fill();break;
          case 'shell': ctx.beginPath();ctx.arc(0,0,u*0.55,Math.PI,0);ctx.fill();ctx.strokeStyle='rgba(255,255,255,.8)';ctx.lineWidth=u*0.06;
            for(let i=-2;i<=2;i++){ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(i*u*0.24,-u*0.5);ctx.stroke();}break;
          case 'note': ctx.save();ctx.rotate(Math.sin(t*2+d.x)*0.12);ctx.beginPath();ctx.ellipse(0,-u*0.25,u*0.42,u*0.3,-0.4,0,7);ctx.fill();
            ctx.fillRect(u*0.34,-u*1.7,u*0.11,u*1.45);ctx.beginPath();ctx.moveTo(u*0.34,-u*1.7);ctx.quadraticCurveTo(u*1.05,-u*1.45,u*0.8,-u*0.8);ctx.quadraticCurveTo(u*0.62,-u*1.25,u*0.34,-u*1.3);ctx.fill();ctx.restore();break;
          case 'gear': ctx.save();ctx.translate(0,-u*0.95);ctx.rotate(t*0.5*(d.x>0?-1:1));
            for(let i=0;i<8;i++){ctx.rotate(Math.PI/4);ctx.fillRect(-u*0.13,-u*1.0,u*0.26,u*0.42);}
            ctx.beginPath();ctx.arc(0,0,u*0.78,0,7);ctx.fill();ctx.globalCompositeOperation='destination-out';
            ctx.beginPath();ctx.arc(0,0,u*0.34,0,7);ctx.fill();ctx.globalCompositeOperation='source-over';ctx.restore();break;
          case 'pillar': ctx.fillRect(-u*0.42,-u*2.6,u*0.84,u*2.6);ctx.fillRect(-u*0.6,-u*2.85,u*1.2,u*0.28);ctx.fillRect(-u*0.6,-u*0.28,u*1.2,u*0.28);
            ctx.fillStyle='rgba(0,0,0,0.25)';ctx.fillRect(-u*0.14,-u*2.6,u*0.12,u*2.6);ctx.fillRect(u*0.14,-u*2.6,u*0.12,u*2.6);break;
          case 'torch': case 'lamp': ctx.fillStyle='#5d4a2f';ctx.fillRect(-u*0.07,-u*1.3,u*0.14,u*1.3);
            {const fl=1+Math.sin(t*9+d.x)*0.15;const gr=ctx.createRadialGradient(0,-u*1.55,2,0,-u*1.55,u*1.1*fl);
            gr.addColorStop(0,'rgba(255,230,160,0.95)');gr.addColorStop(0.4,d.c);gr.addColorStop(1,'rgba(255,150,50,0)');
            ctx.fillStyle=gr;ctx.beginPath();ctx.arc(0,-u*1.55,u*1.1*fl,0,7);ctx.fill();}break;
          case 'crystal': ctx.globalAlpha=0.9;ctx.beginPath();ctx.moveTo(0,-u*1.9);ctx.lineTo(u*0.5,-u*0.5);ctx.lineTo(u*0.25,0);ctx.lineTo(-u*0.3,0);ctx.lineTo(-u*0.55,-u*0.7);ctx.closePath();ctx.fill();
            ctx.fillStyle='rgba(255,255,255,.55)';ctx.beginPath();ctx.moveTo(0,-u*1.9);ctx.lineTo(u*0.18,-u*0.6);ctx.lineTo(-u*0.1,-u*0.6);ctx.closePath();ctx.fill();ctx.globalAlpha=1;break;
          case 'cloud': ctx.fillStyle='rgba(230,248,255,0.85)';
            for(let i=0;i<3;i++){ctx.beginPath();ctx.ellipse((i-1)*u*0.75,-u*0.3,u*0.8,u*0.42,0,0,7);ctx.fill();}break;
          case 'star': ctx.save();ctx.translate(0,-u*0.6+Math.sin(t*2+d.x)*u*0.12);ctx.rotate(t*0.8);
            ctx.beginPath();for(let i=0;i<10;i++){const r=i%2?u*0.32:u*0.75,a=i*Math.PI/5-Math.PI/2;ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r);}ctx.closePath();ctx.fill();ctx.restore();break;
          case 'telescope': ctx.save();ctx.rotate(-0.6);ctx.fillStyle='#c9a227';ctx.fillRect(-u*0.22,-u*2.1,u*0.44,u*1.7);
            ctx.fillStyle='#8a6d2f';ctx.fillRect(-u*0.3,-u*2.25,u*0.6,u*0.3);ctx.restore();
            ctx.strokeStyle='#6b543a';ctx.lineWidth=u*0.09;ctx.beginPath();ctx.moveTo(0,-u*0.9);ctx.lineTo(-u*0.6,0);ctx.moveTo(0,-u*0.9);ctx.lineTo(u*0.6,0);ctx.stroke();break;
          case 'bed': ctx.fillStyle='#6b4a8a';ctx.fillRect(-u*1.3,-u*0.55,u*2.6,u*0.55);ctx.fillStyle=d.c;ctx.fillRect(-u*1.3,-u*0.85,u*2.6,u*0.4);
            ctx.fillStyle='#fff';ctx.fillRect(-u*1.2,-u*1.0,u*0.8,u*0.32);ctx.fillStyle='#54386e';ctx.fillRect(-u*1.45,-u*1.7,u*0.25,u*1.7);break;
          case 'throne': ctx.fillStyle='#4a3566';ctx.fillRect(-u*0.85,-u*2.5,u*1.7,u*2.5);ctx.fillStyle=d.c;
            ctx.beginPath();ctx.moveTo(-u*0.85,-u*2.5);ctx.lineTo(-u*0.5,-u*3.15);ctx.lineTo(-u*0.15,-u*2.6);ctx.lineTo(u*0.2,-u*3.25);ctx.lineTo(u*0.55,-u*2.6);ctx.lineTo(u*0.85,-u*3.15);ctx.lineTo(u*0.85,-u*2.5);ctx.closePath();ctx.fill();
            ctx.fillStyle='#7b1e3b';ctx.fillRect(-u*0.6,-u*1.1,u*1.2,u*0.85);break;
          case 'mirror': ctx.strokeStyle=d.c;ctx.lineWidth=u*0.13;ctx.beginPath();ctx.ellipse(0,-u*1.35,u*0.62,u*1.05,0,0,7);ctx.stroke();
            ctx.fillStyle='rgba(190,240,255,0.4)';ctx.beginPath();ctx.ellipse(0,-u*1.35,u*0.55,u*0.97,0,0,7);ctx.fill();
            ctx.strokeStyle='rgba(255,255,255,0.8)';ctx.lineWidth=u*0.07;ctx.beginPath();ctx.moveTo(-u*0.3,-u*1.9);ctx.lineTo(u*0.15,-u*0.9);ctx.stroke();break;
          default: ctx.beginPath();ctx.arc(0,-u*0.6,u*0.6,0,7);ctx.fill();
        }
      });

      /* hub portals + pedestal */
      if(idx===-1){
        for(const portal of PORTALS){
          const lv2=LEVELS[portal.level], locked=portal.level>0&&!completedRef.current[portal.level-1], done=completedRef.current[portal.level];
          billboard(portal.x,0.5,portal.z,(s)=>{
            const u=s;
            ctx.fillStyle=shade(lv2.portalColor,0.55);
            ctx.fillRect(-u*1.25,-u*3.6,u*0.42,u*3.6);ctx.fillRect(u*0.83,-u*3.6,u*0.42,u*3.6);
            ctx.beginPath();ctx.arc(0,-u*3.55,u*1.28,Math.PI,0);ctx.lineTo(u*1.28,-u*3.2);ctx.lineTo(-u*1.28,-u*3.2);ctx.closePath();ctx.fill();
            const gr=ctx.createRadialGradient(0,-u*1.9,4,0,-u*1.9,u*1.7);
            gr.addColorStop(0,locked?'rgba(90,90,120,0.9)':'rgba(255,255,255,0.95)');
            gr.addColorStop(0.45,locked?'rgba(60,60,90,0.85)':lv2.portalColor);
            gr.addColorStop(1,'rgba(20,10,50,0.15)');
            ctx.fillStyle=gr;ctx.beginPath();ctx.ellipse(0,-u*1.85,u*0.88,u*1.75,0,0,7);ctx.fill();
            if(!locked){ctx.strokeStyle='rgba(255,255,255,0.75)';ctx.lineWidth=Math.max(1.5,u*0.05);
              for(let i=0;i<3;i++){ctx.beginPath();ctx.arc(0,-u*1.85,u*(0.35+i*0.24),t*1.6+i*2,t*1.6+i*2+3.6);ctx.stroke();}}
            /* portrait face */
            ctx.fillStyle='#ffe0bd';ctx.beginPath();ctx.arc(0,-u*4.35,u*0.52,0,7);ctx.fill();
            ctx.fillStyle=lv2.portalColor;ctx.beginPath();ctx.arc(0,-u*4.62,u*0.54,Math.PI,0);ctx.fill();
            if(portal.level===4){ctx.fillStyle='#ffd166';ctx.beginPath();
              ctx.moveTo(-u*0.45,-u*4.95);ctx.lineTo(-u*0.3,-u*5.45);ctx.lineTo(-u*0.05,-u*5.0);ctx.lineTo(u*0.18,-u*5.55);ctx.lineTo(u*0.38,-u*5.0);ctx.lineTo(u*0.5,-u*5.4);ctx.lineTo(u*0.48,-u*4.9);ctx.closePath();ctx.fill();}
            ctx.fillStyle='#2b1a3a';ctx.beginPath();ctx.arc(-u*0.18,-u*4.35,u*0.06,0,7);ctx.arc(u*0.18,-u*4.35,u*0.06,0,7);ctx.fill();
            ctx.strokeStyle='#2b1a3a';ctx.lineWidth=Math.max(1.2,u*0.045);
            ctx.beginPath();ctx.arc(0,-u*4.22,u*0.18,0.25,Math.PI-0.25);ctx.stroke();
            label(`${lv2.person}${done?'  ✓':locked?'  🔒':''}`,s,-u*5.95,done?'#7bf1d3':'#ffffff',0.4);
            label(lv2.physics,s,u*0.45,'#ffe9a8',0.32);
          });
        }
        billboard(0,0.4,2,(s)=>{
          ctx.fillStyle='#6a4fa3';ctx.fillRect(-s*0.9,-s*1.15,s*1.8,s*1.15);
          ctx.fillStyle='#8a6fd0';ctx.fillRect(-s*1.1,-s*1.35,s*2.2,s*0.25);
          LEVELS.forEach((l,i)=>{ctx.save();ctx.translate((i-2)*s*0.42,-s*1.75-Math.sin(t*2+i)*s*0.07);
            if(completedRef.current[i])glowOrb(s,0.17,l.portalColor);else{ctx.fillStyle='rgba(255,255,255,0.22)';ctx.beginPath();ctx.arc(0,0,s*0.15,0,7);ctx.fill();}
            ctx.restore();});
          if(completedRef.current.every(Boolean))label('Place the memories (F)',s,-s*2.6,'#ffd166',0.42);
          else label('Memory Pedestal',s,-s*2.6,'#e6dcff',0.36);
        });
      }

      /* gate */
      if(lv.gate&&!gateOpen.current){
        const g=lv.gate;
        billboard(g.x,0.4,g.z,(s)=>{
          ctx.fillStyle='rgba(160,120,255,0.20)';ctx.fillRect(-s*1.8,-s*3.4,s*3.6,s*3.4);
          ctx.strokeStyle=lv.portalColor;ctx.lineWidth=Math.max(2,s*0.09);
          for(let i=-3;i<=3;i++){ctx.beginPath();ctx.moveTo(i*s*0.5,-s*3.4);ctx.lineTo(i*s*0.5,0);ctx.stroke();}
          ctx.beginPath();ctx.moveTo(-s*1.9,-s*3.4);ctx.lineTo(s*1.9,-s*3.4);ctx.stroke();
          ctx.fillStyle='#ffd166';ctx.beginPath();ctx.arc(0,-s*1.8,s*0.34,0,7);ctx.fill();
          ctx.fillStyle='#4a3200';ctx.beginPath();ctx.arc(0,-s*1.88,s*0.11,0,7);ctx.fill();ctx.fillRect(-s*0.05,-s*1.88,s*0.1,s*0.26);
        });
      }
      /* switches */
      for(const sw of lv.switches){
        const done=switchesDone.current.has(sw.id);
        billboard(sw.x,sw.y,sw.z,(s)=>{
          if(sw.kind==='orb'){ if(done)return; ctx.save();ctx.translate(0,-s*1.1+Math.sin(t*3+sw.x)*s*0.15);glowOrb(s,0.34,'#ffe9a8',1+Math.sin(t*4)*0.12);ctx.restore();
            label('Light Orb',s,-s*2.1,'#ffe9a8',0.34); return; }
          const flip=sw.kind==='flip';
          const baseY=flip&&sw.y>4?0:0;
          ctx.save(); if(sw.y>4)ctx.scale(1,-1);
          ctx.fillStyle='#54406e';ctx.fillRect(-s*0.42,-s*0.85+baseY,s*0.84,s*0.85);
          ctx.fillStyle=done?'#7bf1d3':(flip?'#7bf1d3':lv.portalColor);
          const press=done?s*0.1:Math.sin(t*3+sw.x)*s*0.03;
          ctx.beginPath();ctx.ellipse(0,-s*0.92+press,s*0.4,s*0.2,0,0,7);ctx.fill();
          ctx.strokeStyle='rgba(255,255,255,0.85)';ctx.lineWidth=Math.max(1.5,s*0.045);ctx.stroke();
          if(flip){ctx.fillStyle='#eafffa';ctx.font=`800 ${Math.max(12,s*0.55)}px Nunito`;ctx.textAlign='center';ctx.fillText('⇅',0,-s*1.45);}
          ctx.restore();
          if(!done)label(sw.label,s,sw.y>4?s*1.9:-s*1.85,done?'#7bf1d3':'#ffffff',0.32);
          else label('✓',s,-s*1.7,'#7bf1d3',0.5);
        });
      }
      /* fragments */
      lv.frags.forEach((f,i)=>{ if(fragsTaken.current.has(i))return;
        billboard(f.x,f.y+Math.sin(t*2.4+i*2)*0.18,f.z,(s)=>{
          ctx.save();ctx.rotate(t*2+i);ctx.fillStyle='#aef3ff';
          ctx.beginPath();ctx.moveTo(0,-s*0.42);ctx.lineTo(s*0.2,0);ctx.lineTo(0,s*0.42);ctx.lineTo(-s*0.2,0);ctx.closePath();ctx.fill();
          ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(0,0,s*0.1,0,7);ctx.fill();ctx.restore();
        });});
      /* memory */
      if(idx>=0) billboard(lv.memory.x,lv.memory.y+Math.sin(t*2)*0.2,lv.memory.z,(s)=>{
        ctx.save();ctx.rotate(t*0.7);ctx.strokeStyle=lv.portalColor;ctx.lineWidth=Math.max(2,s*0.06);
        ctx.beginPath();ctx.ellipse(0,0,s*0.95,s*0.34,0,0,7);ctx.stroke();ctx.restore();
        glowOrb(s,0.5,lv.portalColor,1+Math.sin(t*3)*0.1);
        label(lv.memoryName,s,-s*1.55,'#ffffff',0.4);
      });
      /* enemies */
      for(const e of enemiesState.current) billboard(e.x,e.y,e.z,(s)=>{
        const bob=Math.sin(t*4+e.phase)*s*0.08; ctx.translate(0,bob);
        if(e.type==='robot'||e.type==='gearbot'){
          ctx.fillStyle=e.type==='robot'?'#90a4ae':'#5f7d8c';ctx.fillRect(-s*0.45,-s*1.15,s*0.9,s*0.85);
          ctx.fillStyle='#cfd8dc';ctx.fillRect(-s*0.36,-s*1.75,s*0.72,s*0.62);
          ctx.strokeStyle='#78909c';ctx.lineWidth=s*0.06;ctx.beginPath();ctx.moveTo(0,-s*1.75);ctx.lineTo(0,-s*2.1);ctx.stroke();
          ctx.fillStyle='#ff5252';ctx.beginPath();ctx.arc(0,-s*2.16,s*0.11,0,7);ctx.fill();
          ctx.beginPath();ctx.arc(-s*0.17,-s*1.45,s*0.09,0,7);ctx.arc(s*0.17,-s*1.45,s*0.09,0,7);ctx.fill();
          ctx.fillStyle='#546e7a';const st=Math.sin(t*8+e.phase)*s*0.16;
          ctx.fillRect(-s*0.38+st,-s*0.32,s*0.24,s*0.32);ctx.fillRect(s*0.14-st,-s*0.32,s*0.24,s*0.32);
          if(e.type==='gearbot'){ctx.save();ctx.translate(0,-s*0.72);ctx.rotate(t*3);ctx.fillStyle='#c9a227';
            for(let i=0;i<6;i++){ctx.rotate(Math.PI/3);ctx.fillRect(-s*0.05,-s*0.34,s*0.1,s*0.18);}
            ctx.beginPath();ctx.arc(0,0,s*0.24,0,7);ctx.fill();ctx.restore();}
        }else if(e.type==='jelly'){
          ctx.fillStyle='rgba(255,143,171,0.85)';ctx.beginPath();ctx.arc(0,-s*1.15,s*0.58,Math.PI,0);ctx.quadraticCurveTo(0,-s*0.75,-s*0.58,-s*1.15);ctx.fill();
          ctx.strokeStyle='rgba(255,143,171,0.9)';ctx.lineWidth=s*0.09;
          for(let i=-2;i<=2;i++){ctx.beginPath();ctx.moveTo(i*s*0.24,-s*0.95);
            ctx.quadraticCurveTo(i*s*0.24+Math.sin(t*5+i)*s*0.16,-s*0.5,i*s*0.24,-s*0.12);ctx.stroke();}
          ctx.fillStyle='#5b1030';ctx.beginPath();ctx.arc(-s*0.2,-s*1.3,s*0.07,0,7);ctx.arc(s*0.2,-s*1.3,s*0.07,0,7);ctx.fill();
        }else if(e.type==='note'){
          ctx.fillStyle='#2b1055';ctx.save();ctx.rotate(Math.sin(t*3+e.phase)*0.2);
          ctx.beginPath();ctx.ellipse(0,-s*0.55,s*0.48,s*0.35,-0.4,0,7);ctx.fill();
          ctx.fillRect(s*0.38,-s*1.95,s*0.13,s*1.4);
          ctx.beginPath();ctx.moveTo(s*0.38,-s*1.95);ctx.quadraticCurveTo(s*1.15,-s*1.7,s*0.9,-s*1.0);ctx.quadraticCurveTo(s*0.68,-s*1.45,s*0.38,-s*1.5);ctx.fill();ctx.restore();
          ctx.fillStyle='#ff5252';ctx.beginPath();ctx.arc(-s*0.14,-s*0.62,s*0.08,0,7);ctx.arc(s*0.16,-s*0.55,s*0.08,0,7);ctx.fill();
        }else{ /* shadow */
          ctx.fillStyle='rgba(8,4,24,0.92)';
          ctx.beginPath();ctx.moveTo(-s*0.55,0);ctx.quadraticCurveTo(-s*0.7,-s*1.5,0,-s*1.85);
          ctx.quadraticCurveTo(s*0.7,-s*1.5,s*0.55,0);
          for(let i=0;i<4;i++)ctx.lineTo(s*(0.4-i*0.27),-s*(0.14+((i%2)*0.14)));
          ctx.closePath();ctx.fill();
          ctx.fillStyle='#ff3b5c';ctx.shadowColor='#ff3b5c';ctx.shadowBlur=s*0.25;
          ctx.beginPath();ctx.arc(-s*0.2,-s*1.35,s*0.09,0,7);ctx.arc(s*0.2,-s*1.35,s*0.09,0,7);ctx.fill();ctx.shadowBlur=0;
        }
      });
      /* boss */
      if(idx===4&&boss.current.active) billboard(boss.current.x,0,boss.current.z,(s)=>{
        const u=s*1.55;
        ctx.fillStyle='rgba(5,2,18,0.96)';
        ctx.beginPath();ctx.moveTo(-u*0.7,0);ctx.quadraticCurveTo(-u*0.95,-u*1.9,0,-u*2.35);
        ctx.quadraticCurveTo(u*0.95,-u*1.9,u*0.7,0);
        for(let i=0;i<5;i++)ctx.lineTo(u*(0.55-i*0.27),-u*(0.16+((i%2)*0.16)));
        ctx.closePath();ctx.fill();
        ctx.strokeStyle='rgba(160,120,255,0.6)';ctx.lineWidth=u*0.05;ctx.stroke();
        ctx.fillStyle='#ffd166';ctx.beginPath();
        ctx.moveTo(-u*0.4,-u*2.25);ctx.lineTo(-u*0.28,-u*2.75);ctx.lineTo(-u*0.02,-u*2.35);ctx.lineTo(u*0.2,-u*2.85);ctx.lineTo(u*0.4,-u*2.3);ctx.lineTo(u*0.52,-u*2.7);ctx.lineTo(u*0.5,-u*2.18);ctx.closePath();ctx.fill();
        ctx.fillStyle='#ff3b5c';ctx.shadowColor='#ff3b5c';ctx.shadowBlur=u*0.35;
        ctx.beginPath();ctx.arc(-u*0.24,-u*1.8,u*0.11,0,7);ctx.arc(u*0.24,-u*1.8,u*0.11,0,7);ctx.fill();ctx.shadowBlur=0;
        ctx.strokeStyle='rgba(255,255,255,0.85)';ctx.lineWidth=u*0.06;
        ctx.beginPath();ctx.arc(0,-u*1.42,u*0.3,0.3,Math.PI-0.3);ctx.stroke();
        /* stolen memory sack */
        ctx.fillStyle='#3a2a5e';ctx.beginPath();ctx.ellipse(u*0.85,-u*0.75,u*0.42,u*0.55,0.3,0,7);ctx.fill();
        ctx.save();ctx.translate(u*0.85,-u*0.8);glowOrb(u,0.16,'#ffd166');ctx.restore();
        label('THE NIGHTMARE THIEF',s,-u*3.25,'#ff8fab',0.42);
      });
      /* player */
      billboard(p.x,p.y,p.z,(s)=>{
        if(p.invuln>0&&Math.floor(t*12)%2===0)ctx.globalAlpha=0.35;
        ctx.save(); if(gravDir.current===1)ctx.scale(1,-1);
        /* shadow */
        ctx.fillStyle='rgba(0,0,0,0.3)';ctx.beginPath();ctx.ellipse(0,s*0.04,s*0.5,s*0.16,0,0,7);ctx.fill();
        const swing=p.moving?Math.sin(p.walk)*s*0.22:0;
        const bob=p.moving?Math.abs(Math.sin(p.walk))*s*0.07:Math.sin(t*2.4)*s*0.03;
        ctx.translate(0,-bob);
        /* legs */
        ctx.fillStyle='#3a2a6e';
        ctx.fillRect(-s*0.3+swing,-s*0.62,s*0.24,s*0.62);
        ctx.fillRect(s*0.08-swing,-s*0.62,s*0.24,s*0.62);
        ctx.fillStyle='#ffd166';
        ctx.fillRect(-s*0.33+swing,-s*0.13,s*0.32,s*0.13);
        ctx.fillRect(s*0.05-swing,-s*0.13,s*0.32,s*0.13);
        /* glowing jar backpack */
        ctx.save();ctx.translate(-p.face*s*0.52,-s*1.28);glowOrb(s,0.3,'#ffd166',1+Math.sin(t*3.4)*0.1);
        ctx.strokeStyle='rgba(255,255,255,0.9)';ctx.lineWidth=s*0.05;
        ctx.beginPath();ctx.ellipse(0,0,s*0.3,s*0.4,0,0,7);ctx.stroke();
        ctx.fillStyle='#c9a227';ctx.fillRect(-s*0.16,-s*0.52,s*0.32,s*0.14);ctx.restore();
        /* body coat */
        ctx.fillStyle='#5b3df0';ctx.beginPath();
        ctx.moveTo(-s*0.46,-s*0.55);ctx.quadraticCurveTo(-s*0.52,-s*1.55,0,-s*1.62);
        ctx.quadraticCurveTo(s*0.52,-s*1.55,s*0.46,-s*0.55);ctx.closePath();ctx.fill();
        ctx.fillStyle='#7b5cff';ctx.fillRect(-s*0.08,-s*1.58,s*0.16,s*1.0);
        ctx.fillStyle='#ffd166';ctx.beginPath();ctx.arc(0,-s*1.3,s*0.09,0,7);ctx.fill();
        /* arms */
        ctx.strokeStyle='#5b3df0';ctx.lineWidth=s*0.2;ctx.lineCap='round';
        ctx.beginPath();ctx.moveTo(-s*0.44,-s*1.42);ctx.lineTo(-s*0.62,-s*0.85-swing*0.7);ctx.stroke();
        ctx.beginPath();ctx.moveTo(s*0.44,-s*1.42);ctx.lineTo(s*0.62,-s*0.85+swing*0.7);ctx.stroke();
        /* lantern in hand (nightmare) */
        if(idx===4){ctx.save();ctx.translate(s*0.66,-s*0.72+swing*0.7);glowOrb(s,0.2,'#ffb703');ctx.restore();}
        /* head */
        ctx.fillStyle='#ffe0bd';ctx.beginPath();ctx.arc(0,-s*2.0,s*0.42,0,7);ctx.fill();
        ctx.fillStyle='#3a2364';ctx.beginPath();ctx.arc(0,-s*2.16,s*0.44,Math.PI*0.95,Math.PI*2.05);ctx.fill();
        ctx.beginPath();ctx.ellipse(p.face*s*0.3,-s*2.32,s*0.3,s*0.16,p.face*0.4,0,7);ctx.fill();
        /* collector hat brim + star */
        ctx.fillStyle='#2c1a5e';ctx.beginPath();ctx.ellipse(0,-s*2.34,s*0.62,s*0.15,0,0,7);ctx.fill();
        ctx.fillStyle='#ffd166';ctx.save();ctx.translate(s*0.34,-s*2.42);ctx.rotate(t*1.5);
        ctx.beginPath();for(let i=0;i<10;i++){const r=i%2?s*0.06:s*0.15,a=i*Math.PI/5;ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r);}ctx.closePath();ctx.fill();ctx.restore();
        ctx.fillStyle='#2b1a3a';
        ctx.beginPath();ctx.arc(-s*0.15+p.face*s*0.05,-s*2.0,s*0.055,0,7);ctx.arc(s*0.15+p.face*s*0.05,-s*2.0,s*0.055,0,7);ctx.fill();
        ctx.strokeStyle='#2b1a3a';ctx.lineWidth=s*0.04;
        ctx.beginPath();ctx.arc(p.face*s*0.05,-s*1.88,s*0.13,0.3,Math.PI-0.3);ctx.stroke();
        ctx.fillStyle='rgba(255,143,171,0.65)';
        ctx.beginPath();ctx.arc(-s*0.28,-s*1.88,s*0.09,0,7);ctx.arc(s*0.28,-s*1.88,s*0.09,0,7);ctx.fill();
        ctx.restore(); ctx.globalAlpha=1;
      },-0.01);

      items.sort((a,b)=>b.depth-a.depth).forEach(i=>i.draw());

      /* nightmare darkness with lantern hole */
      if(idx===4){
        const pc=proj(p.x,p.y+1.2,p.z);
        if(pc){const r=Math.min(W,H)*0.42;
          const dg=ctx.createRadialGradient(pc.x,pc.y,r*0.25,pc.x,pc.y,r*1.5);
          dg.addColorStop(0,'rgba(2,0,10,0)');dg.addColorStop(0.55,'rgba(2,0,10,0.35)');dg.addColorStop(1,'rgba(2,0,10,0.88)');
          ctx.fillStyle=dg;ctx.fillRect(0,0,W,H);}
      }
      if(idx===1){ctx.fillStyle='rgba(120,220,255,0.10)';ctx.fillRect(0,0,W,H);
        ctx.fillStyle='rgba(220,250,255,0.7)';
        for(let i=0;i<26;i++){const bx=((i*173)%100)/100*W, by=H-(((t*22+i*67)%(H*0.9)));
          ctx.beginPath();ctx.arc(bx,by,2+(i%4),0,7);ctx.strokeStyle='rgba(220,250,255,0.5)';ctx.stroke();}}
      /* vignette */
      const vg=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*0.45,W/2,H/2,Math.max(W,H)*0.75);
      vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(5,2,20,0.45)');
      ctx.fillStyle=vg;ctx.fillRect(0,0,W,H);
    };

    const frame=(now:number)=>{
      const dt=Math.min(0.045,(now-last)/1000); last=now;
      if(modeRef.current==='playing'){timeRef.current+=dt;step(dt);}
      else timeRef.current+=dt*0.35;
      render();
      hudTick+=dt;
      if(hudTick>0.12){hudTick=0;
        const idx=levelRef.current,p=player.current;
        let tx=0,tz=0,target='';
        if(idx===-1){ if(completedRef.current.every(Boolean)){tx=0;tz=2;target='Pedestal';}
          else{const n=completedRef.current.findIndex(c=>!c);tx=PORTALS[n].x;tz=PORTALS[n].z;target=LEVELS[n].person;} }
        else{const lv=LEVELS[idx];
          if(gateOpen.current){tx=lv.memory.x;tz=lv.memory.z;target=lv.memoryName;}
          else{const s=lv.switches.find(s=>s.kind!=='flip'&&!switchesDone.current.has(s.id));
            if(s){tx=s.x;tz=s.z;target=s.label;}else{tx=lv.memory.x;tz=lv.memory.z;target=lv.memoryName;}}}
        const ang=Math.atan2(tx-p.x,-(tz-p.z))+yaw.current;
        const near=modeRef.current==='playing'?nearestInteract():null;
        setHud({stability:Math.round(stability.current),objective:objectiveFor(),
          prompt:near?near.label:'',compass:ang*180/Math.PI,target,
          gateOpen:gateOpen.current,switches:switchesDone.current.size,
          totalSwitches:idx===-1?0:LEVELS[idx].switches.filter(s=>s.kind!=='flip').length});
      }
      raf=requestAnimationFrame(frame);
    };
    raf=requestAnimationFrame(frame);
    return ()=>{cancelAnimationFrame(raf);window.removeEventListener('resize',resize);};
  },[arpeggio,chime,nearestInteract,objectiveFor,say,saveProgress,tone]);

  /* camera drag */
  const dragRef=useRef<{id:number;x:number}|null>(null);
  const onPointerDown=(e:React.PointerEvent)=>{dragRef.current={id:e.pointerId,x:e.clientX};};
  const onPointerMove=(e:React.PointerEvent)=>{const d=dragRef.current;if(!d||d.id!==e.pointerId)return;
    yaw.current-=(e.clientX-d.x)*0.006;d.x=e.clientX;};
  const onPointerUp=()=>{dragRef.current=null;};

  const startGame=()=>{tone(659,0.4,0.1);loadLevel(-1,false);
    say(completed.every(Boolean)?'All memories recovered — the pedestal awaits your choice.':'Walk to a dream door and press F. Milo\u2019s dream is first.');};
  const playAgain=()=>{const comp=[false,false,false,false,false],fc=[0,0,0,0,0];
    setCompleted(comp);completedRef.current=comp;setFragCounts(fc);fragRef.current=fc;setEnding(null);
    saveProgress(comp,fc,null);loadLevel(-1,false);};
  const chooseEnding=(e:typeof ENDINGS[0])=>{setEnding(e);setMode('ending');arpeggio();
    saveProgress(completedRef.current,fragRef.current,e.id);};

  const overlay=(children:React.ReactNode)=>(
    <div className="fixed inset-0 z-40 overflow-y-auto bg-[#0d0826]/72 backdrop-blur-[3px] pt-[max(1rem,var(--safe-area-inset-top))] pb-6 px-3">
      <div className="min-h-full flex items-center justify-center">{children}</div>
    </div>);
  const card="pop-in w-full max-w-lg rounded-3xl border border-white/20 bg-[var(--surface)]/95 p-6 sm:p-8 shadow-[0_24px_70px_rgba(0,0,0,0.55)] text-center";
  const btn="inline-flex items-center justify-center gap-2 rounded-full bg-[var(--gold)] px-6 py-3 font-extrabold text-[#3a2700] shadow-lg transition hover:scale-[1.03] active:scale-95";
  const btnGhost="inline-flex items-center justify-center gap-2 rounded-full border border-white/30 bg-white/10 px-5 py-2.5 font-bold text-white transition hover:bg-white/20 active:scale-95";

  return (
    <div data-safe-area-inset-root className="relative h-[100dvh] w-full overflow-x-clip bg-[#120c2e]"
      style={{boxSizing:'border-box',paddingTop:'var(--safe-area-inset-top)'}}>
      <div className="relative h-full w-full overflow-hidden">
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full"
          onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerLeave={onPointerUp}/>

        {/* HUD */}
        {mode!=='start'&&(
        <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-3 sm:p-4">
          <div className="flex items-start justify-between gap-2">
            <div className="rounded-2xl bg-black/40 px-3 py-2 backdrop-blur-sm">
              <div className="flex items-center gap-1.5" aria-label={`Memories ${memCount} of 5`}>
                {LEVELS.map((l,i)=>(
                  <span key={i} title={l.person} className="flex h-7 w-7 items-center justify-center rounded-full border text-[13px]"
                    style={{borderColor:l.portalColor,background:completed[i]?l.portalColor:'rgba(255,255,255,0.08)',color:completed[i]?'#241b4d':'#fff'}}>
                    {completed[i]?'✓':'✦'}</span>))}
                <span className="ml-1 font-extrabold text-white">{memCount}/5</span>
              </div>
              <div className="mt-1.5 flex items-center gap-2 text-[13px] font-bold text-[#aef3ff]">
                <Star size={14}/> Fragments {fragTotal}/15
                <span className="text-white/50">·</span>
                <Heart size={14} className="text-[#ff8fab]"/>
                <span className="h-2.5 w-20 overflow-hidden rounded-full bg-white/20 sm:w-28">
                  <span className="block h-full rounded-full transition-all" style={{width:`${hud.stability}%`,background:hud.stability>35?'#7bf1d3':'#ff5d8f'}}/>
                </span>
                <span className="text-white">{hud.stability}</span>
              </div>
            </div>
            <div className="hidden max-w-[42%] rounded-2xl bg-black/40 px-4 py-2 text-center backdrop-blur-sm sm:block">
              <h1 className="font-display text-base font-bold leading-tight text-white lg:text-xl">{level.name}</h1>
              <div className="text-[12px] font-extrabold uppercase tracking-widest" style={{color:level.portalColor}}>
                Physics · {level.physics}{levelIdx===4&&boss.current.active?' · Thief awake':''}
              </div>
            </div>
            <div className="flex items-start gap-2">
              <div className="flex flex-col items-center rounded-2xl bg-black/40 px-2.5 py-2 backdrop-blur-sm" title={hud.target}>
                <span className="relative flex h-10 w-10 items-center justify-center rounded-full border border-white/30">
                  <Compass size={15} className="absolute text-white/40"/>
                  <span className="block text-[17px] leading-none text-[var(--gold)] transition-transform duration-150"
                    style={{transform:`rotate(${hud.compass}deg)`}}>➤</span>
                </span>
                <span className="mt-0.5 max-w-[76px] truncate text-[10px] font-bold text-white/85">{hud.target}</span>
              </div>
              <div className="pointer-events-auto flex flex-col gap-2">
                <button aria-label="Pause" onClick={()=>mode==='playing'?setMode('paused'):mode==='paused'&&setMode('playing')}
                  className="rounded-full bg-black/45 p-2.5 text-white backdrop-blur-sm transition hover:bg-black/65 active:scale-90">
                  {mode==='paused'?<Play size={19}/>:<Pause size={19}/>}</button>
                <button aria-label={muted?'Unmute':'Mute'} onClick={()=>setMuted(m=>!m)}
                  className="rounded-full bg-black/45 p-2.5 text-white backdrop-blur-sm transition hover:bg-black/65 active:scale-90">
                  {muted?<VolumeX size={19}/>:<Volume2 size={19}/>}</button>
              </div>
            </div>
          </div>

          <div className="sm:hidden -mt-1 self-center rounded-full bg-black/40 px-3 py-1 text-center backdrop-blur-sm">
            <span className="font-display text-[13px] font-bold text-white">{level.name}</span>
            <span className="ml-2 text-[11px] font-extrabold uppercase tracking-wider" style={{color:level.portalColor}}>{level.physics}</span>
          </div>

          <div className="flex items-end justify-between gap-2">
            {/* joystick (mobile) */}
            <div className="pointer-events-auto relative h-28 w-28 shrink-0 touch-none rounded-full border border-white/25 bg-black/30 backdrop-blur-sm sm:hidden"
              onPointerDown={(e)=>{(e.target as HTMLElement).setPointerCapture(e.pointerId);}}
              onPointerMove={(e)=>{if(e.buttons!==1)return;const r=(e.currentTarget as HTMLElement).getBoundingClientRect();
                let dx=(e.clientX-r.left-r.width/2)/(r.width/2),dy=(e.clientY-r.top-r.height/2)/(r.height/2);
                const l=Math.hypot(dx,dy);if(l>1){dx/=l;dy/=l;}
                joy.current={x:dx,y:-dy};setJoyKnob({x:dx*34,y:dy*34});}}
              onPointerUp={()=>{joy.current={x:0,y:0};setJoyKnob({x:0,y:0});}}
              onPointerCancel={()=>{joy.current={x:0,y:0};setJoyKnob({x:0,y:0});}}>
              <span className="absolute left-1/2 top-1/2 h-12 w-12 rounded-full bg-white/35 shadow"
                style={{transform:`translate(calc(-50% + ${joyKnob.x}px), calc(-50% + ${joyKnob.y}px))`}}/>
            </div>
            <div className="hidden w-28 sm:block"/>
            <div className="min-w-0 flex-1 px-1 text-center">
              {message&&<div className="pop-in mx-auto mb-2 w-fit max-w-full rounded-full bg-[#ffd166] px-4 py-1.5 text-[13px] font-extrabold text-[#3a2700] shadow [overflow-wrap:anywhere]">{message}</div>}
              {hud.prompt&&mode==='playing'&&(
                <div className="mx-auto mb-2 w-fit max-w-full rounded-full bg-white px-4 py-1.5 text-[13px] font-extrabold text-[#241b4d] shadow [overflow-wrap:anywhere]">
                  <span className="mr-1.5 hidden rounded bg-[#241b4d] px-1.5 py-0.5 text-[11px] text-white sm:inline">F</span>{hud.prompt}
                </div>)}
              <div className="mx-auto w-fit max-w-full rounded-2xl bg-black/45 px-4 py-2 text-[13px] font-bold leading-snug text-white backdrop-blur-sm [overflow-wrap:anywhere] sm:text-sm">
                🎯 {hud.objective}
              </div>
              <div className="mt-1.5 hidden text-[11px] font-semibold text-white/60 sm:block">WASD move · Space jump · Shift sprint · F interact · Drag mouse: camera · P pause</div>
            </div>
            <div className="pointer-events-auto flex shrink-0 flex-col items-center gap-2 sm:hidden">
              <button aria-label="Interact" onClick={interact}
                className="flex h-16 w-16 items-center justify-center rounded-full bg-[var(--gold)] text-[15px] font-black text-[#3a2700] shadow-lg active:scale-90">USE</button>
              <div className="flex gap-2">
                <button aria-label="Sprint" onPointerDown={()=>sprintRef.current=true} onPointerUp={()=>sprintRef.current=false} onPointerLeave={()=>sprintRef.current=false}
                  className="flex h-12 w-12 items-center justify-center rounded-full bg-white/25 text-[11px] font-black text-white backdrop-blur-sm active:scale-90">RUN</button>
                <button aria-label="Jump" onPointerDown={()=>{jumpQueued.current=true;}}
                  className="flex h-12 w-12 items-center justify-center rounded-full bg-[#7bf1d3] text-[11px] font-black text-[#06352a] shadow active:scale-90">JUMP</button>
              </div>
            </div>
            <div className="hidden w-28 sm:block"/>
          </div>
        </div>)}

        {/* START */}
        {mode==='start'&&overlay(
          <div className={card}>
            <div className="floaty text-5xl">🌙</div>
            <div className="mt-1 text-[12px] font-extrabold uppercase tracking-[0.3em] text-[var(--gold)]">Rise2King</div>
            <h1 className="font-display mt-1 text-3xl font-bold leading-tight text-white sm:text-4xl">The Dream Collector</h1>
            <p className="mt-3 text-[15px] leading-relaxed text-[var(--muted)]">
              A <b className="text-[#ff8fab]">Nightmare Thief</b> has stolen five precious memories — from a child, a sailor,
              a dancer, an inventor, and a lost king. Slip through their dream doors, master each dream\u2019s strange physics,
              and fill your glowing jar before the Thief comes for yours.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-1.5">
              {LEVELS.map((l,i)=>(
                <span key={i} className="rounded-full border px-2.5 py-1 text-[12px] font-bold"
                  style={{borderColor:l.portalColor,color:l.portalColor,background:completed[i]?'rgba(123,241,211,0.15)':'transparent'}}>
                  {completed[i]?'✓ ':''}{l.person} · {l.physics}</span>))}
            </div>
            <div className="mx-auto mt-4 grid max-w-sm grid-cols-2 gap-x-4 gap-y-1 text-left text-[13px] font-semibold text-white/85">
              <span>🚶 WASD / joystick</span><span>Move</span>
              <span>⬆️ Space / JUMP</span><span>Jump (physics varies!)</span>
              <span>✋ F / USE</span><span>Doors, switches, memories</span>
              <span>🏃 Shift / RUN</span><span>Sprint</span>
              <span>🖱️ Drag</span><span>Camera</span>
              <span>💗 Stability</span><span>Enemies &amp; falls hurt</span>
            </div>
            <button className={`${btn} mt-6 text-lg`} onClick={startGame}>
              <Moon size={20}/> {memCount>0?`Continue — ${memCount}/5 memories`:'Enter the Dream Observatory'}
            </button>
            {memCount>0&&<div className="mt-3"><button className={btnGhost} onClick={playAgain}><RotateCcw size={16}/> Start over</button></div>}
          </div>)}

        {/* DREAM INTRO */}
        {mode==='intro'&&levelIdx>=0&&overlay(
          <div className={card}>
            <div className="text-4xl">{['🧸','🌊','🎵','⚙️','👑'][levelIdx]}</div>
            <h2 className="font-display mt-2 text-2xl font-bold text-white sm:text-3xl">{level.name}</h2>
            <div className="mt-2 inline-block rounded-full px-3 py-1 text-[12px] font-extrabold uppercase tracking-widest"
              style={{background:level.portalColor,color:'#241b4d'}}>Physics · {level.physics}</div>
            <p className="mt-3 text-[15px] leading-relaxed text-[var(--muted)]">{level.desc}</p>
            <p className="mt-3 rounded-2xl bg-black/30 px-4 py-2.5 text-sm font-bold text-white">🎯 {level.objectivePuzzle}, then collect the {level.memoryName}. 3 fragments hide here too.</p>
            <button className={`${btn} mt-5`} onClick={()=>{setMode('playing');chime(0);}}><Sparkles size={18}/> Begin the dream</button>
          </div>)}

        {/* MEMORY RECOVERED */}
        {mode==='memory'&&levelIdx>=0&&overlay(
          <div className={card}>
            <div className="floaty text-5xl">✨</div>
            <h2 className="font-display mt-2 text-2xl font-bold text-white sm:text-3xl">{level.memoryName} Recovered!</h2>
            <p className="mt-1 font-bold" style={{color:level.portalColor}}>{memCount}/5 memories in your jar</p>
            <p className="mt-3 text-[15px] italic leading-relaxed text-[var(--muted)]">{level.story}</p>
            <button className={`${btn} mt-5`} onClick={()=>{loadLevel(-1,false);
              say(memCount>=5?'All five memories! Place them on the pedestal.':`The next door glows: ${LEVELS[completed.findIndex(c=>!c)]?.person||''}`);}}>
              <Home size={18}/> Return to the Observatory</button>
          </div>)}

        {/* PAUSE */}
        {mode==='paused'&&overlay(
          <div className={card}>
            <h2 className="font-display text-3xl font-bold text-white">Paused</h2>
            <p className="mt-1 text-sm font-semibold text-[var(--muted)]">{level.name} · {memCount}/5 memories · {fragTotal}/15 fragments</p>
            <div className="mt-5 flex flex-col items-center gap-2.5">
              <button className={btn} onClick={()=>setMode('playing')}><Play size={18}/> Keep dreaming</button>
              {levelIdx>=0&&<button className={btnGhost} onClick={()=>loadLevel(levelIdx,true)}><RotateCcw size={16}/> Restart this dream</button>}
              {levelIdx>=0&&<button className={btnGhost} onClick={()=>loadLevel(-1,false)}><Home size={16}/> Wake to the Observatory</button>}
              <button className={btnGhost} onClick={()=>setMuted(m=>!m)}>{muted?<VolumeX size={16}/>:<Volume2 size={16}/>} {muted?'Sound off':'Sound on'}</button>
            </div>
          </div>)}

        {/* GAME OVER */}
        {mode==='gameover'&&overlay(
          <div className={card}>
            <div className="text-5xl">💤</div>
            <h2 className="font-display mt-2 text-3xl font-bold text-white">The dream slipped away…</h2>
            <p className="mt-2 text-[15px] text-[var(--muted)]">Your stability faded and you woke with a gasp. The memory is still in there, waiting. Fragments you found stay found.</p>
            <div className="mt-5 flex flex-wrap justify-center gap-2.5">
              <button className={btn} onClick={()=>loadLevel(levelIdx,true)}><RotateCcw size={18}/> Retry the dream</button>
              <button className={btnGhost} onClick={()=>loadLevel(-1,false)}><Home size={16}/> Observatory</button>
            </div>
          </div>)}

        {/* ENDING CHOICE */}
        {mode==='choice'&&overlay(
          <div className={`${card} max-w-xl`}>
            <div className="text-5xl">🔮</div>
            <h2 className="font-display mt-2 text-2xl font-bold text-white sm:text-3xl">Five memories. One choice.</h2>
            <p className="mt-2 text-[15px] text-[var(--muted)]">The jar hums against your back. The King\u2019s memory burns brightest of all. What will the Dream Collector do?</p>
            <div className="mt-5 flex flex-col gap-2.5 text-left">
              {ENDINGS.map(e=>(
                <button key={e.id} onClick={()=>chooseEnding(e)}
                  className="flex items-center gap-3 rounded-2xl border border-white/20 bg-white/8 px-4 py-3.5 font-extrabold text-white transition hover:border-[var(--gold)] hover:bg-white/15 active:scale-[0.98]">
                  <span className="text-2xl">{e.icon}</span>{e.title}
                  {e.id==='king'&&<Crown size={17} className="ml-auto text-[var(--gold)]"/>}
                  {e.id==='return'&&<KeyRound size={17} className="ml-auto text-[var(--mint)]"/>}
                </button>))}
            </div>
            <button className={`${btnGhost} mt-4`} onClick={()=>setMode('playing')}>Not yet — keep walking</button>
          </div>)}

        {/* ENDING */}
        {mode==='ending'&&ending&&overlay(
          <div className={`${card} max-w-xl`}>
            <div className="floaty text-6xl">{ending.icon}</div>
            <div className="mt-1 text-[12px] font-extrabold uppercase tracking-[0.3em] text-[var(--gold)]">Ending</div>
            <h2 className="font-display mt-1 text-3xl font-bold text-white">{ending.title}</h2>
            <p className="mt-3 text-left text-[15px] leading-relaxed text-[var(--muted)]">{ending.text}</p>
            <p className="mt-4 rounded-2xl bg-black/30 px-4 py-2.5 text-sm font-bold text-white">
              ✦ {memCount}/5 memories · ◆ {fragTotal}/15 fragments{fragTotal===15?' — every last shard of every dream. True Dream Collector!':''}
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2.5">
              <button className={btn} onClick={playAgain}><RotateCcw size={18}/> Play again</button>
              <button className={btnGhost} onClick={()=>{setMode('choice');}}>Choose a different ending</button>
            </div>
          </div>)}
      </div>
    </div>
  );
}
