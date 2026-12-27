import { useEffect, useRef, useState, useCallback } from 'react';
import { Play, Pause, Volume2, VolumeX, Sprout, Droplets, Heart, Timer, Navigation, RotateCcw, Trophy, Wind, Sparkles, TreePine, ChevronUp, Hand, FastForward } from 'lucide-react';

/* ============================== world data ============================== */
type Island = { id:number; name:string; sub:string; x:number; z:number; r:number; y:number; top:string; top2:string; side:string; theme:string };
const ISLANDS: Island[] = [
  { id:0, name:'Starting Meadow', sub:'Where the last guardian woke', x:0,   z:38,  r:13, y:0, top:'#6fbf5e', top2:'#4e9a48', side:'#7a5a3d', theme:'meadow' },
  { id:1, name:'Ancient Tree Isle', sub:'Heart of Rise2King',        x:0,   z:0,   r:17, y:1, top:'#7fae5c', top2:'#5c8a45', side:'#6e5138', theme:'ancient' },
  { id:2, name:'Crystal Isle', sub:'Songs frozen in violet stone',   x:-40, z:-16, r:12, y:4, top:'#7d9bb5', top2:'#5d7f9c', side:'#55496e', theme:'crystal' },
  { id:3, name:'Mushroom Isle', sub:'The soft, spongy wilds',        x:40,  z:-14, r:12, y:3, top:'#5fae7a', top2:'#41855c', side:'#6b4a35', theme:'mushroom' },
  { id:4, name:'Ruin Isle', sub:'First King’s fallen hall',          x:-38, z:24,  r:11, y:5, top:'#9aa06b', top2:'#7c8452', side:'#6d6250', theme:'ruin' },
  { id:5, name:'Waterfall Isle', sub:'Where the sky pours down',     x:38,  z:26,  r:12, y:5, top:'#63b58a', top2:'#45916b', side:'#5d5a48', theme:'waterfall' },
  { id:6, name:'Windmill Isle', sub:'It still turns for no one',     x:-68, z:-44, r:12, y:9, top:'#86b95e', top2:'#649647', side:'#74563a', theme:'windmill' },
  { id:7, name:'Stone Isle', sub:'Already petrified… almost',        x:68,  z:-46, r:12, y:8, top:'#8d8d94', top2:'#6f6f78', side:'#55555e', theme:'stone' },
];
const BRIDGES: [number, number][] = [[0,1],[1,2],[1,3],[2,6],[3,7],[0,4],[0,5]];
type Seed = { id:number; island:number; x:number; z:number; y:number; title:string; text:string };
const SEEDS: Seed[] = [
  { id:0, island:0, x:-7, z:32, y:1.2, title:'Seed of Beginnings', text:'“The First King planted hope before he built a single wall.”' },
  { id:1, island:2, x:-34, z:-21, y:10.2, title:'Seed of Song', text:'Crystal chimes remember the coronation hymn of Rise2King.' },
  { id:2, island:3, x:46, z:-9, y:4.2, title:'Seed of Spores', text:'Even the smallest cap in the forest bows to the Ancient Tree.' },
  { id:3, island:4, x:-43, z:19, y:11.2, title:'Seed of the First King', text:'Beneath his ruined hall, the First King buried this seed himself.' },
  { id:4, island:5, x:45, z:31, y:11.2, title:'Seed of Rain', text:'The waterfall carried this seed down from the clouds — and back up again.' },
  { id:5, island:6, x:-62, z:-50, y:15.2, title:'Seed of Winds', text:'The windmill turned for a hundred years to keep this seed breathing.' },
  { id:6, island:7, x:73, z:-41, y:9.2, title:'Seed of Stone', text:'The curse took the island, but it could not take this.' },
];
const PADS = [
  { x:-40, z:-16, y:4 }, { x:-38, z:24, y:5 }, { x:38, z:26, y:5 }, { x:-68, z:-44, y:9 },
  { x:0, z:14, y:1 }, { x:40, z:-14, y:3 },
];
const PLATFORMS = [ // floating seed platforms above pad islands
  { x:-34, z:-21, r:3.4, y:9 }, { x:-43, z:19, r:3.4, y:10 }, { x:45, z:31, r:3.4, y:10 }, { x:-62, z:-50, r:3.4, y:14 },
];
const CRUMBLE = [ { x:-14, z:44, r:2.6, y:2 }, { x:-22, z:40, r:2.6, y:3.4 }, { x:-29, z:33, r:2.6, y:4.6 } ];
const ORBS: {x:number;z:number;y:number}[] = [
  {x:5,z:30,y:1.4},{x:-4,z:45,y:1.4},{x:8,z:8,y:2.4},{x:-10,z:-6,y:2.4},{x:0,z:-13,y:2.4},
  {x:-20,z:-8,y:4.4},{x:20,z:-7,y:3.6},{x:-46,z:-10,y:5.4},{x:34,z:-20,y:4.4},{x:-32,z:30,y:6.4},
  {x:32,z:20,y:6.4},{x:-74,z:-38,y:10.4},{x:62,z:-52,y:9.4},{x:-14,z:44,y:3.4},{x:-22,z:40,y:4.8},
];
const THORNS = [ {x:44,z:-18,r:3,y:3},{x:-35,z:28,r:3,y:5},{x:64,z:-42,r:3,y:8} ];
const WINDZONES = [ {x:-58,z:-34,r:11,fx:-7,fz:-4},{x:30,z:16,r:10,fx:6,fz:-3} ];

function rng(seed:number){ let s=seed*9301+49297; return ()=>{ s=(s*9301+49297)%233280; return s/233280; }; }
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
const dist2=(ax:number,az:number,bx:number,bz:number)=>Math.hypot(ax-bx,az-bz);
function segDist(px:number,pz:number,ax:number,az:number,bx:number,bz:number){
  const dx=bx-ax,dz=bz-az; const t=clamp(((px-ax)*dx+(pz-az)*dz)/(dx*dx+dz*dz),0,1);
  return { d:dist2(px,pz,ax+dx*t,az+dz*t), t };
}

/* ============================== records ============================== */
type WinRecord={time:number;orbs:number;rank:string};
async function api(action:string,args:Record<string,unknown>){
  const r=await fetch("actions",{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action,args})});
  const j=await r.json().catch(()=>({}));
  if(!r.ok||j.error) throw new Error(j.error||'records unavailable');
  return j.data;
}

/* ============================== game state ============================== */
type Phase='menu'|'playing'|'paused'|'restoring'|'over'|'win';
interface G {
  px:number;py:number;pz:number;vy:number;vx:number;vz:number;face:number;grounded:boolean;jumps:number;
  yaw:number;pitch:number;health:number;time:number;seeds:Set<number>;orbs:Set<number>;
  checkpoint:number;island:number;hurtCd:number;thornCd:number;restoreT:number;shake:number;
  crumbleT:number[];crumbleGone:number[];trail:{x:number;y:number;z:number;life:number}[];
  parts:{x:number;y:number;z:number;vx:number;vy:number;vz:number;life:number;c:string;s:number}[];
  golems:{cx:number;cz:number;y:number;r:number;sp:number;ph:number;x:number;z:number}[];
  savedWin:boolean; glide:boolean;
}
function freshGame():G{
  return { px:0,py:0,pz:44,vy:0,vx:0,vz:0,face:Math.PI,grounded:true,jumps:0,yaw:Math.PI,pitch:0.42,
    health:100,time:0,seeds:new Set(),orbs:new Set(),checkpoint:0,island:0,hurtCd:0,thornCd:0,restoreT:0,shake:0,
    crumbleT:[0,0,0],crumbleGone:[0,0,0],trail:[],parts:[],savedWin:false,glide:false,
    golems:[{cx:68,cz:-46,y:8,r:6,sp:.45,ph:0,x:74,z:-46},{cx:-38,cz:24,y:5,r:5,sp:.55,ph:2,x:-33,z:24},{cx:-40,cz:-16,y:4,r:5,sp:.5,ph:4,x:-35,z:-16}] };
}

export default function App(){
  const canvasRef=useRef<HTMLCanvasElement>(null);
  const gRef=useRef<G>(freshGame());
  const keysRef=useRef<Set<string>>(new Set());
  const joyRef=useRef<{x:number;y:number;active:boolean}>({x:0,y:0,active:false});
  const btnRef=useRef<{jump:boolean;glide:boolean;sprint:boolean}>({jump:false,glide:false,sprint:false});
  const phaseRef=useRef<Phase>('menu');
  const audioRef=useRef<{ctx:AudioContext;master:GainNode}|null>(null);
  const [phase,setPhaseState]=useState<Phase>('menu');
  const [muted,setMuted]=useState(false);
  const mutedRef=useRef(false);
  const [hud,setHud]=useState({seeds:0,orbs:0,health:100,time:0,island:'Starting Meadow',objective:'Find the 7 Lost Seeds',compass:0,nearTree:false,glide:false});
  const [toast,setToast]=useState<{title:string;text:string;key:number}|null>(null);
  const [islandToast,setIslandToast]=useState<{name:string;sub:string;key:number}|null>(null);
  const [wins,setWins]=useState<WinRecord[]>([]);
  const [finalStats,setFinalStats]=useState({time:0,orbs:0,rank:'Forest Guardian'});
  const toastTimer=useRef<number>(0);

  const setPhase=(p:Phase)=>{ phaseRef.current=p; setPhaseState(p); };
  const showToast=useCallback((title:string,text:string)=>{
    setToast({title,text,key:Date.now()});
    window.clearTimeout(toastTimer.current);
    toastTimer.current=window.setTimeout(()=>setToast(null),5200);
  },[]);

  /* ---------- audio ---------- */
  const ensureAudio=()=>{
    if(audioRef.current) { audioRef.current.ctx.resume().catch(()=>{}); return; }
    try{
      const ctx=new AudioContext(); const master=ctx.createGain(); master.gain.value=mutedRef.current?0:0.5; master.connect(ctx.destination);
      audioRef.current={ctx,master};
      // gentle wind: filtered noise
      const len=ctx.sampleRate*2, buf=ctx.createBuffer(1,len,ctx.sampleRate), d=buf.getChannelData(0);
      for(let i=0;i<len;i++) d[i]=(Math.random()*2-1)*0.25;
      const src=ctx.createBufferSource(); src.buffer=buf; src.loop=true;
      const f=ctx.createBiquadFilter(); f.type='lowpass'; f.frequency.value=420;
      const wg=ctx.createGain(); wg.gain.value=0.05;
      const lfo=ctx.createOscillator(); lfo.frequency.value=0.13; const lg=ctx.createGain(); lg.gain.value=0.03;
      lfo.connect(lg); lg.connect(wg.gain);
      src.connect(f); f.connect(wg); wg.connect(master); src.start(); lfo.start();
    }catch{ /* no audio */ }
  };
  const tone=(freq:number,dur=0.35,type:OscillatorType='sine',vol=0.16,delay=0)=>{
    const a=audioRef.current; if(!a) return;
    const t=a.ctx.currentTime+delay, o=a.ctx.createOscillator(), gn=a.ctx.createGain();
    o.type=type; o.frequency.setValueAtTime(freq,t);
    gn.gain.setValueAtTime(0,t); gn.gain.linearRampToValueAtTime(vol,t+0.02); gn.gain.exponentialRampToValueAtTime(0.0001,t+dur);
    o.connect(gn); gn.connect(a.master); o.start(t); o.stop(t+dur+0.05);
  };
  const sfx={
    jump:()=>tone(420,0.18,'sine',0.08),
    dbl:()=>{tone(660,0.2,'sine',0.09);tone(880,0.25,'sine',0.07,0.07);},
    pad:()=>{tone(300,0.4,'triangle',0.14);tone(720,0.45,'sine',0.12,0.08);},
    orb:()=>tone(1180,0.3,'sine',0.1),
    seed:()=>{[523,659,784,1046].forEach((f,i)=>tone(f,0.6,'triangle',0.14,i*0.11));},
    hurt:()=>tone(140,0.3,'sawtooth',0.1),
    bird:()=>{tone(1900+Math.random()*600,0.14,'sine',0.035);tone(2300,0.12,'sine',0.03,0.16);},
    win:()=>{[392,523,659,784,1046,1318].forEach((f,i)=>tone(f,1.1,'triangle',0.15,i*0.16));},
  };
  const toggleMute=()=>{ const m=!muted; setMuted(m); mutedRef.current=m; if(audioRef.current) audioRef.current.master.gain.value=m?0:0.5; };

  /* ---------- records ---------- */
  const loadWins=useCallback(async()=>{
    try{
      const data=await api("records.list",{collection:'last-tree-wins'});
      const recs=(data?.records||[]).map((r:any)=>r.value as WinRecord).filter((v:any)=>typeof v?.time==='number');
      recs.sort((a:WinRecord,b:WinRecord)=>a.time-b.time);
      setWins(recs.slice(0,5));
    }catch{ /* preview without backend */ }
  },[]);
  useEffect(()=>{ loadWins(); },[loadWins]);

  /* ---------- ground ---------- */
  const groundAt=(g:G,x:number,z:number)=>{
    let best=-Infinity, isl=-1;
    for(const i of ISLANDS){ if(dist2(x,z,i.x,i.z)<i.r && i.y>best){ best=i.y; isl=i.id; } }
    for(const [a,b] of BRIDGES){
      const A=ISLANDS[a],B=ISLANDS[b]; const {d,t}=segDist(x,z,A.x,A.z,B.x,B.z);
      if(d<1.9){ const y=A.y+(B.y-A.y)*t+Math.sin(t*Math.PI)*0.7; if(y>best){best=y;isl=-2;} }
    }
    for(const p of PLATFORMS){ if(dist2(x,z,p.x,p.z)<p.r && p.y>best){best=p.y;isl=-3;} }
    CRUMBLE.forEach((p,i)=>{ if(g.crumbleGone[i]<=0 && dist2(x,z,p.x,p.z)<p.r && p.y>best){best=p.y;isl=-4-i;} });
    return {y:best,isl};
  };

  const burst=(g:G,x:number,y:number,z:number,c:string,n=26,sp=5)=>{
    for(let i=0;i<n;i++){ const a=Math.random()*Math.PI*2,e=Math.random()*Math.PI-Math.PI/2;
      g.parts.push({x,y,z,vx:Math.cos(a)*Math.cos(e)*sp,vy:Math.abs(Math.sin(e))*sp+2,vz:Math.sin(a)*Math.cos(e)*sp,life:1.4+Math.random(),c,s:2+Math.random()*3}); }
  };

  const startGame=()=>{
    ensureAudio();
    gRef.current=freshGame();
    setPhase('playing');
    setIslandToast({name:'Starting Meadow',sub:'Where the last guardian woke',key:Date.now()});
    showToast('The forest is turning to stone','Cross the bridge to the Ancient Tree, then hunt the 7 Lost Seeds. Follow the golden compass arrow.');
    tone(523,0.5,'triangle',0.12); tone(784,0.6,'triangle',0.1,0.14);
  };

  const doJump=useCallback(()=>{
    const g=gRef.current; if(phaseRef.current!=='playing') return;
    if(g.grounded){ g.vy=11.5; g.grounded=false; g.jumps=1; sfx.jump(); }
    else if(g.jumps<2){ g.vy=10.5; g.jumps=2; sfx.dbl(); burst(g,g.px,g.py+0.3,g.pz,'#a8e063',10,2.5); }
  },[]);

  const doInteract=useCallback(()=>{
    const g=gRef.current; if(phaseRef.current!=='playing') return;
    const dTree=dist2(g.px,g.pz,0,0);
    if(dTree<7){
      if(g.seeds.size>=7){
        setPhase('restoring'); g.restoreT=0; sfx.win();
        burst(g,0,10,0,'#ffd76a',90,9); burst(g,0,14,0,'#8fe388',70,7);
      } else {
        showToast('The Ancient Tree whispers…',`“Bring me all 7 Lost Seeds, little guardian. You carry ${g.seeds.size}.”`);
        tone(330,0.7,'triangle',0.1);
      }
      return;
    }
    // interact near a seed also collects (generous)
    for(const s of SEEDS){ if(!g.seeds.has(s.id)&&dist2(g.px,g.pz,s.x,s.z)<4&&Math.abs(g.py+1-s.y)<4){ collectSeed(g,s); return; } }
    showToast('Nothing to plant here','Stand beside the Ancient Tree and press F / Restore once you hold all 7 seeds.');
  },[showToast]);

  const collectSeed=(g:G,s:Seed)=>{
    if(g.seeds.has(s.id)) return;
    g.seeds.add(s.id); g.health=clamp(g.health+14,0,100); sfx.seed();
    burst(g,s.x,s.y,s.z,'#ffd76a',40,6); burst(g,s.x,s.y,s.z,'#7be382',30,4);
    showToast(`🌱 ${s.title}  (${g.seeds.size}/7)`, s.text+'  Forest health restored.');
    if(g.seeds.size>=7) window.setTimeout(()=>showToast('All 7 Lost Seeds found!','Return to the Ancient Tree at the heart of the isles and press F to restore it.'),5400);
  };

  /* ---------- keyboard ---------- */
  useEffect(()=>{
    const down=(e:KeyboardEvent)=>{
      const k=e.key.toLowerCase();
      if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k)) e.preventDefault();
      if(k===' '&&!keysRef.current.has(' ')) doJump();
      if(k==='f'||k==='enter') doInteract();
      if(k==='p'||k==='escape'){ if(phaseRef.current==='playing') setPhase('paused'); else if(phaseRef.current==='paused') setPhase('playing'); }
      keysRef.current.add(k);
    };
    const up=(e:KeyboardEvent)=>keysRef.current.delete(e.key.toLowerCase());
    window.addEventListener('keydown',down); window.addEventListener('keyup',up);
    return ()=>{ window.removeEventListener('keydown',down); window.removeEventListener('keyup',up); };
  },[doJump,doInteract]);

  /* ---------- main loop + renderer ---------- */
  useEffect(()=>{
    const canvas=canvasRef.current!; const ctx=canvas.getContext('2d')!;
    let raf=0,last=performance.now(),hudT=0,birdT=4;
    const resize=()=>{ const dpr=Math.min(2,window.devicePixelRatio||1);
      canvas.width=window.innerWidth*dpr; canvas.height=window.innerHeight*dpr;
      canvas.style.width=window.innerWidth+'px'; canvas.style.height=window.innerHeight+'px'; };
    resize(); window.addEventListener('resize',resize);

    const step=(dt:number)=>{
      const g=gRef.current, ph=phaseRef.current;
      if(ph==='restoring'){
        g.restoreT+=dt; g.yaw+=dt*0.35;
        if(Math.random()<0.5) burst(g,(Math.random()-0.5)*16,8+Math.random()*10,(Math.random()-0.5)*16,Math.random()<0.5?'#ffd76a':'#8fe388',8,3);
        if(g.restoreT>4.2){
          const rank=g.time<150&&g.orbs.size>=10?'Legendary Forest Guardian':g.time<230?'Forest Guardian':'Guardian of the Grove';
          setFinalStats({time:Math.floor(g.time),orbs:g.orbs.size,rank});
          setPhase('win');
          if(!g.savedWin){ g.savedWin=true;
            api("records.create",{collection:'last-tree-wins',value:{time:Math.floor(g.time),orbs:g.orbs.size,rank}})
              .then(()=>loadWins()).catch(()=>{});
          }
        }
      }
      if(ph!=='playing'){ updateParticles(g,dt); return; }
      g.time+=dt; g.health-=dt*(100/270);
      if(g.health<=0){ g.health=0; setPhase('over'); tone(196,1.2,'triangle',0.14); return; }
      birdT-=dt; if(birdT<0){ birdT=5+Math.random()*7; if(g.health>25) sfx.bird(); }

      // input direction (camera-relative)
      const keys=keysRef.current;
      let ix=0,iz=0;
      if(keys.has('w')||keys.has('arrowup')) iz+=1;
      if(keys.has('s')||keys.has('arrowdown')) iz-=1;
      if(keys.has('a')||keys.has('arrowleft')) ix-=1;
      if(keys.has('d')||keys.has('arrowright')) ix+=1;
      if(joyRef.current.active){ ix+=joyRef.current.x; iz+=-joyRef.current.y; }
      const mag=Math.hypot(ix,iz); if(mag>1){ix/=mag;iz/=mag;}
      const sprint=keys.has('shift')||keys.has('e')||btnRef.current.sprint;
      const speed=sprint?15.5:10;
      const fx=Math.sin(g.yaw),fz=Math.cos(g.yaw);       // camera forward on ground
      const rx=-fz,rz=fx;                                 // right
      const tx=(fx*iz+rx*ix)*speed, tz=(fz*iz+rz*ix)*speed;
      const blend=g.grounded?1-Math.pow(0.0001,dt):1-Math.pow(0.02,dt);
      g.vx+=(tx-g.vx)*blend; g.vz+=(tz-g.vz)*blend;
      if(mag>0.1) g.face=Math.atan2(tx,tz);

      // wind zones
      for(const w of WINDZONES){ if(dist2(g.px,g.pz,w.x,w.z)<w.r){ g.vx+=w.fx*dt*2.2; g.vz+=w.fz*dt*2.2;
        if(Math.random()<0.35) g.parts.push({x:g.px+(Math.random()-0.5)*8,y:g.py+Math.random()*3,z:g.pz+(Math.random()-0.5)*8,vx:w.fx,vy:0.4,vz:w.fz,life:0.8,c:'rgba(255,255,255,0.8)',s:2}); } }

      // gravity / glide
      const wantGlide=(keys.has(' ')||btnRef.current.glide)&&!g.grounded&&g.vy<1;
      g.glide=!!wantGlide;
      g.vy-=26*dt;
      if(g.glide) g.vy=Math.max(g.vy,-2.1);
      g.px+=g.vx*dt; g.pz+=g.vz*dt; g.py+=g.vy*dt;

      const gr=groundAt(g,g.px,g.pz);
      if(gr.y>-Infinity&&g.py<=gr.y&&g.vy<=0.5){
        if(!g.grounded&&g.vy<-14) burst(g,g.px,gr.y+0.2,g.pz,'#ffffff',8,2);
        g.py=gr.y; g.vy=0; g.grounded=true; g.jumps=0;
        if(gr.isl>=0){
          if(gr.isl!==g.island){ g.island=gr.isl; const isl=ISLANDS[gr.isl];
            setIslandToast({name:isl.name,sub:isl.sub,key:Date.now()}); }
          g.checkpoint=gr.isl;
        }
        if(gr.isl<=-4){ const i=-4-gr.isl; g.crumbleT[i]+=dt;
          if(g.crumbleT[i]>1.1){ g.crumbleGone[i]=3.5; g.crumbleT[i]=0; g.grounded=false; showToast('Crumbling stone!','Those old platforms only hold for a moment — keep moving.'); } }
        // jump pads
        for(const p of PADS){ if(dist2(g.px,g.pz,p.x,p.z)<1.9&&Math.abs(g.py-p.y)<1.2){
          g.vy=19.5; g.grounded=false; g.jumps=1; sfx.pad(); burst(g,p.x,p.y+0.4,p.z,'#aee7ff',22,4);
          showToast('Wind gust!','Steer in the air — hold Space to glide with your leaf cape.'); break; } }
      } else if(g.py>gr.y+0.05){ g.grounded=false; }
      CRUMBLE.forEach((_,i)=>{ if(g.crumbleGone[i]>0) g.crumbleGone[i]-=dt; });

      // fall -> respawn
      if(g.py<-20){
        const c=ISLANDS[g.checkpoint];
        g.px=c.x; g.pz=c.z+(c.id===1?11:6); g.py=c.y+1; g.vx=g.vz=g.vy=0; g.health=clamp(g.health-6,0,100); g.shake=0.5;
        showToast('The wind catches you…',`You wake on ${c.name}. The curse creeps closer (−6 forest health).`);
        sfx.hurt(); burst(g,g.px,g.py+1,g.pz,'#ffd76a',24,4);
      }

      // collect seeds / orbs
      for(const s of SEEDS){ if(!g.seeds.has(s.id)&&dist2(g.px,g.pz,s.x,s.z)<2.4&&Math.abs(g.py+1.1-s.y)<2.6) collectSeed(g,s); }
      ORBS.forEach((o,i)=>{ if(!g.orbs.has(i)&&dist2(g.px,g.pz,o.x,o.z)<2.1&&Math.abs(g.py+1.1-o.y)<2.6){
        g.orbs.add(i); g.health=clamp(g.health+1.5,0,100); sfx.orb(); burst(g,o.x,o.y,o.z,'#bfefff',14,3); } });

      // golems
      g.hurtCd-=dt; g.thornCd-=dt; g.shake=Math.max(0,g.shake-dt);
      for(const go of g.golems){
        const t=g.time*go.sp+go.ph; go.x=go.cx+Math.cos(t)*go.r; go.z=go.cz+Math.sin(t)*go.r;
        if(g.hurtCd<=0&&dist2(g.px,g.pz,go.x,go.z)<2.3&&Math.abs(g.py-go.y)<3){
          const a=Math.atan2(g.px-go.x,g.pz-go.z);
          g.vx=Math.sin(a)*17; g.vz=Math.cos(a)*17; g.vy=8; g.grounded=false; g.hurtCd=1.4; g.shake=0.6;
          g.health=clamp(g.health-4,0,100); sfx.hurt(); burst(g,g.px,g.py+1,g.pz,'#c9c9d4',18,4);
          showToast('A stone golem swats you away!','The petrified guardians no longer know friend from foe.');
        }
      }
      for(const th of THORNS){ if(g.thornCd<=0&&dist2(g.px,g.pz,th.x,th.z)<th.r&&Math.abs(g.py-th.y)<2){
        g.thornCd=1.2; g.health=clamp(g.health-3,0,100); g.vy=7; g.grounded=false; sfx.hurt();
        showToast('Cursed thorns!','Jump or glide over the black vines.'); } }

      // trail
      g.trail.push({x:g.px,y:g.py+1,z:g.pz,life:0.55});
      if(g.trail.length>26) g.trail.shift();
      updateParticles(g,dt);
    };
    const updateParticles=(g:G,dt:number)=>{
      g.trail.forEach(t=>t.life-=dt); g.trail=g.trail.filter(t=>t.life>0);
      g.parts.forEach(p=>{ p.life-=dt; p.x+=p.vx*dt; p.z+=p.vz*dt; p.y+=p.vy*dt; p.vy-=3.5*dt; });
      g.parts=g.parts.filter(p=>p.life>0).slice(-420);
    };

    /* ---------------- renderer ---------------- */
    const render=(now:number)=>{
      const g=gRef.current, W=canvas.width,H=canvas.height;
      const bloom=phaseRef.current==='restoring'?clamp(g.restoreT/3.5,0,1):phaseRef.current==='win'?1:0;
      const vitality=clamp(g.seeds.size/7,0,1)*0.65+bloom*0.35;
      const grey=clamp(1-g.health/100,0,1)*(1-bloom);
      // sky
      const sky=ctx.createLinearGradient(0,0,0,H);
      if(bloom>0.4){ sky.addColorStop(0,'#7ec8e3');sky.addColorStop(0.55,'#cdeac0');sky.addColorStop(1,'#fff3c4'); }
      else { sky.addColorStop(0,'#2e2150');sky.addColorStop(0.42,'#7a3b69');sky.addColorStop(0.72,'#e2703a');sky.addColorStop(1,'#f7b267'); }
      ctx.fillStyle=sky; ctx.fillRect(0,0,W,H);
      // sun
      const sunX=W*0.72,sunY=H*(0.34-bloom*0.12),sunR=H*0.075;
      const sg=ctx.createRadialGradient(sunX,sunY,0,sunX,sunY,sunR*4);
      sg.addColorStop(0,'rgba(255,236,180,0.95)');sg.addColorStop(0.25,'rgba(255,190,110,0.55)');sg.addColorStop(1,'rgba(255,170,90,0)');
      ctx.fillStyle=sg; ctx.beginPath(); ctx.arc(sunX,sunY,sunR*4,0,7); ctx.fill();
      ctx.fillStyle='#ffeec2'; ctx.beginPath(); ctx.arc(sunX,sunY,sunR,0,7); ctx.fill();
      // stars fading
      if(bloom<0.5){ ctx.fillStyle='rgba(255,255,255,0.7)'; const r=rng(7);
        for(let i=0;i<70;i++){ const x=r()*W,y=r()*H*0.4; ctx.globalAlpha=(0.25+r()*0.6)*(1-bloom*2); ctx.fillRect(x,y,2,2);} ctx.globalAlpha=1; }

      // camera
      const menuOrbit=phaseRef.current==='menu';
      const camYaw=menuOrbit? now*0.00007 : g.yaw;
      const focus=menuOrbit?{x:0,y:6,z:0}:phaseRef.current==='restoring'||phaseRef.current==='win'?{x:0,y:7,z:0}:{x:g.px,y:g.py+1.6,z:g.pz};
      const camDist=menuOrbit?46:phaseRef.current==='restoring'?34:17.5;
      const pitch=menuOrbit?0.34:g.pitch;
      const shx=g.shake>0?(Math.random()-0.5)*g.shake*1.4:0, shy=g.shake>0?(Math.random()-0.5)*g.shake*1.4:0;
      const cam={ x:focus.x-Math.sin(camYaw)*Math.cos(pitch)*camDist+shx,
                  y:focus.y+Math.sin(pitch)*camDist+shy,
                  z:focus.z-Math.cos(camYaw)*Math.cos(pitch)*camDist };
      const fwd=norm(focus.x-cam.x,focus.y-cam.y,focus.z-cam.z);
      const right=norm(fwd.z,0,-fwd.x); // approx right = fwd × up flipped sign-checked below
      const rgt={x:-right.x,y:0,z:-right.z};
      const up={ x:rgt.y*fwd.z-rgt.z*fwd.y, y:rgt.z*fwd.x-rgt.x*fwd.z, z:rgt.x*fwd.y-rgt.y*fwd.x };
      const focal=H*0.95;
      const proj=(x:number,y:number,z:number)=>{
        const dx=x-cam.x,dy=y-cam.y,dz=z-cam.z;
        const cz=dx*fwd.x+dy*fwd.y+dz*fwd.z;
        if(cz<0.6) return null;
        const cx=dx*rgt.x+dy*rgt.y+dz*rgt.z, cy=dx*up.x+dy*up.y+dz*up.z;
        return { x:W/2+cx*focal/cz, y:H/2-cy*focal/cz, d:cz, s:focal/cz };
      };
      function norm(x:number,y:number,z:number){ const l=Math.hypot(x,y,z)||1; return {x:x/l,y:y/l,z:z/l}; }
      const poly=(pts:({x:number;y:number}|null)[],fill:string)=>{
        if(pts.some(p=>!p)) return; ctx.fillStyle=fill; ctx.beginPath();
        pts.forEach((p,i)=> i?ctx.lineTo(p!.x,p!.y):ctx.moveTo(p!.x,p!.y)); ctx.closePath(); ctx.fill();
      };
      const circle=(p:{x:number;y:number;s:number}|null,r:number,fill:string)=>{
        if(!p) return; ctx.fillStyle=fill; ctx.beginPath(); ctx.arc(p.x,p.y,Math.max(0.6,r*p.s),0,7); ctx.fill();
      };
      const mixGrey=(hex:string,amt:number)=>{
        const n=parseInt(hex.slice(1),16); let r=(n>>16)&255,gr=(n>>8)&255,b=n&255;
        const lum=(r+gr+b)/3; r+=(lum-r)*amt; gr+=(lum-gr)*amt; b+=(lum-b)*amt;
        return `rgb(${r|0},${gr|0},${b|0})`;
      };

      // clouds below
      const cr=rng(31);
      for(let i=0;i<26;i++){
        const cx=(cr()-0.5)*220, cz=(cr()-0.5)*220, cy=-16-cr()*10;
        const p=proj(cx+Math.sin(now*0.00005+i)*3,cy,cz); if(!p) continue;
        ctx.fillStyle=bloom>0.4?'rgba(255,255,255,0.85)':'rgba(255,214,190,0.55)';
        for(let k=0;k<4;k++){ ctx.beginPath(); ctx.ellipse(p.x+(k-1.5)*p.s*3.2,p.y+Math.sin(k*2+i)*p.s*0.5,p.s*(4.5-k*0.6),p.s*1.5,0,0,7); ctx.fill(); }
      }
      // distant isles
      const dr=rng(53);
      for(let i=0;i<10;i++){ const a=dr()*Math.PI*2,d=130+dr()*70;
        const p=proj(Math.cos(a)*d,-4+dr()*22,Math.sin(a)*d); if(!p) continue;
        ctx.fillStyle='rgba(70,50,90,0.45)';
        ctx.beginPath(); ctx.ellipse(p.x,p.y,p.s*9,p.s*2,0,0,7); ctx.fill();
        ctx.beginPath(); ctx.moveTo(p.x-p.s*8,p.y); ctx.lineTo(p.x+p.s*8,p.y); ctx.lineTo(p.x,p.y+p.s*9); ctx.closePath(); ctx.fill();
      }

      type Draw={d:number;fn:()=>void};
      const draws:Draw[]=[];
      const add=(x:number,y:number,z:number,fn:()=>void)=>{ const p=proj(x,y,z); draws.push({d:p?p.d:999,fn}); };

      // islands (base layer, far first)
      const islSorted=[...ISLANDS].map(i=>({i,p:proj(i.x,i.y,i.z)})).sort((a,b)=>(b.p?.d||0)-(a.p?.d||0));
      for(const {i} of islSorted){
        const greyAmt=i.theme==='stone'?0.75-grey*0.2-bloom*0.75:grey*0.55;
        // side cone
        const topPts:({x:number;y:number}|null)[]=[], N=26;
        for(let k=0;k<N;k++){ const a=k/N*Math.PI*2; topPts.push(proj(i.x+Math.cos(a)*i.r,i.y,i.z+Math.sin(a)*i.r)); }
        const tip=proj(i.x,i.y-i.r*0.85,i.z);
        for(let k=0;k<N;k++){ const a=topPts[k],b=topPts[(k+1)%N];
          if(a&&b&&tip) poly([a,b,tip],mixGrey(i.side,greyAmt+(k%2?0.12:0))); }
        // top
        const topFill=i.theme==='stone'&&bloom>0.5?'#6fbf5e':mixGrey(i.top,greyAmt);
        poly(topPts,topFill);
        const inner:({x:number;y:number}|null)[]=[];
        for(let k=0;k<N;k++){ const a=k/N*Math.PI*2; inner.push(proj(i.x+Math.cos(a)*i.r*0.72,i.y+0.03,i.z+Math.sin(a)*i.r*0.72)); }
        poly(inner,i.theme==='stone'&&bloom>0.5?'#57a84b':mixGrey(i.top2,greyAmt));
        // rim highlight
        ctx.strokeStyle='rgba(255,240,200,0.35)'; ctx.lineWidth=Math.max(1,H*0.002);
        ctx.beginPath(); topPts.forEach((p,k)=>{ if(p) k?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y); }); ctx.closePath(); ctx.stroke();
      }
      // bridges
      for(const [a,b] of BRIDGES){
        const A=ISLANDS[a],B=ISLANDS[b];
        const dirx=B.x-A.x,dirz=B.z-A.z,len=Math.hypot(dirx,dirz),ux=dirx/len,uz=dirz/len,px=-uz,pz=ux;
        const steps=Math.floor(len/1.5);
        for(let s=0;s<=steps;s++){
          const t=s/steps, cx=A.x+dirx*t, cz=A.z+dirz*t, cy=A.y+(B.y-A.y)*t+Math.sin(t*Math.PI)*0.7;
          if(dist2(cx,cz,A.x,A.z)<A.r-1.5||dist2(cx,cz,B.x,B.z)<B.r-1.5) continue;
          add(cx,cy,cz,()=>{
            poly([proj(cx+px*1.7,cy,cz+pz*1.7),proj(cx-px*1.7,cy,cz-pz*1.7),
                  proj(cx-ux*0.65-px*1.7,cy-0.12,cz-uz*0.65-pz*1.7),proj(cx-ux*0.65+px*1.7,cy-0.12,cz-uz*0.65+pz*1.7)],
                  s%2?'#8a623d':'#9c7147');
            // rope posts
            if(s%4===0){ for(const side of [1,-1]){ const b1=proj(cx+px*1.7*side,cy,cz+pz*1.7*side),t1=proj(cx+px*1.7*side,cy+1.1,cz+pz*1.7*side);
              if(b1&&t1){ ctx.strokeStyle='#5d4028'; ctx.lineWidth=Math.max(1.5,b1.s*0.14); ctx.beginPath(); ctx.moveTo(b1.x,b1.y); ctx.lineTo(t1.x,t1.y); ctx.stroke(); } } }
          });
        }
      }
      // floating platforms + crumble
      const drawPlatform=(x:number,y:number,z:number,r:number,c:string,shakeIt=false)=>{
        add(x,y,z,()=>{ const ox=shakeIt?(Math.random()-0.5)*0.18:0;
          const pts:({x:number;y:number}|null)[]=[];
          for(let k=0;k<14;k++){ const a=k/14*Math.PI*2; pts.push(proj(x+ox+Math.cos(a)*r,y,z+Math.sin(a)*r)); }
          const tip=proj(x+ox,y-r*0.9,z);
          for(let k=0;k<14;k++) poly([pts[k],pts[(k+1)%14],tip],'#6e5138');
          poly(pts,c);
        });
      };
      PLATFORMS.forEach(p=>drawPlatform(p.x,p.y,p.z,p.r,mixGrey('#7fae5c',grey*0.5)));
      CRUMBLE.forEach((p,i)=>{ if(g.crumbleGone[i]<=0) drawPlatform(p.x,p.y,p.z,p.r,'#a39a86',g.crumbleT[i]>0.15); });

      // jump pads
      for(const p of PADS) add(p.x,p.y,p.z,()=>{
        const pulse=1+Math.sin(now*0.006)*0.15, c=proj(p.x,p.y+0.15,p.z);
        if(!c) return;
        ctx.fillStyle='rgba(140,225,255,0.35)'; ctx.beginPath(); ctx.ellipse(c.x,c.y,c.s*2.1*pulse,c.s*0.8*pulse,0,0,7); ctx.fill();
        ctx.fillStyle='#bdefff'; ctx.beginPath(); ctx.ellipse(c.x,c.y,c.s*1.25,c.s*0.48,0,0,7); ctx.fill();
        // rising rings
        for(let k=0;k<3;k++){ const h=((now*0.0012+k/3)%1)*3.2, rp=proj(p.x,p.y+0.3+h,p.z); if(rp){
          ctx.strokeStyle=`rgba(190,240,255,${0.75-h*0.2})`; ctx.lineWidth=Math.max(1.5,rp.s*0.09);
          ctx.beginPath(); ctx.ellipse(rp.x,rp.y,rp.s*(1.5-h*0.25),rp.s*0.5,0,0,7); ctx.stroke(); } }
        const ic=proj(p.x,p.y+1.6+Math.sin(now*0.004)*0.25,p.z);
        if(ic){ ctx.fillStyle='#eaf9ff'; ctx.font=`900 ${Math.max(12,ic.s*1.1)}px Nunito`; ctx.textAlign='center'; ctx.fillText('≋',ic.x,ic.y); }
      });

      // thorns
      for(const th of THORNS) add(th.x,th.y,th.z,()=>{
        const r=rng(th.x*10+th.z);
        for(let k=0;k<16;k++){ const a=r()*Math.PI*2,d=r()*th.r;
          const b=proj(th.x+Math.cos(a)*d,th.y,th.z+Math.sin(a)*d), t=proj(th.x+Math.cos(a)*d+(r()-0.5),th.y+1+r()*1.1,th.z+Math.sin(a)*d);
          if(b&&t){ ctx.strokeStyle='#2a2130'; ctx.lineWidth=Math.max(1.5,b.s*0.16); ctx.beginPath(); ctx.moveTo(b.x,b.y);
            ctx.quadraticCurveTo((b.x+t.x)/2+b.s*0.3,(b.y+t.y)/2,t.x,t.y); ctx.stroke();
            ctx.fillStyle='#8e3b5e'; ctx.beginPath(); ctx.arc(t.x,t.y,Math.max(1.5,b.s*0.13),0,7); ctx.fill(); } }
      });

      /* ---- props per island ---- */
      const tree=(x:number,y:number,z:number,s:number,leaf:string,dead=false)=>{
        add(x,y,z,()=>{
          const b=proj(x,y,z),t=proj(x,y+2.6*s,z); if(!b||!t) return;
          ctx.strokeStyle='#5d4028'; ctx.lineWidth=Math.max(2,b.s*0.32*s); ctx.lineCap='round';
          ctx.beginPath(); ctx.moveTo(b.x,b.y); ctx.lineTo(t.x,t.y); ctx.stroke();
          ctx.lineWidth=Math.max(1.2,b.s*0.15*s);
          for(const dir of [-1,1]){ const br=proj(x+dir*1.1*s,y+3.4*s,z); if(br){ ctx.beginPath(); ctx.moveTo(t.x,t.y); ctx.lineTo(br.x,br.y); ctx.stroke(); } }
          if(!dead){ const cols=[leaf,'#4e9a48','#7cc46a'];
            [[0,4.1,0,1.55],[-1,3.4,0,1.05],[1,3.5,0,1.1],[0,3.3,0.6,1]].forEach((c,i)=>{
              circle(proj(x+c[0]*s,y+c[1]*s,z+c[2]*s),c[3]*s,mixGrey(cols[i%3],grey*0.6)); });
          }
        });
      };
      const rock=(x:number,y:number,z:number,s:number,c='#8d8d94')=>add(x,y,z,()=>{
        poly([proj(x-s,y,z),proj(x-s*0.3,y+s*1.1,z),proj(x+s*0.7,y+s*0.8,z),proj(x+s,y,z)],mixGrey(c,grey*0.3));
        poly([proj(x-s*0.3,y+s*1.1,z),proj(x+s*0.7,y+s*0.8,z),proj(x+s*0.2,y+s*0.35,z)],mixGrey('#a8a8b0',grey*0.3));
      });
      const flowers=(isl:Island,n:number,seed:number)=>{
        const r=rng(seed);
        for(let k=0;k<n;k++){ const a=r()*Math.PI*2,d=2+r()*(isl.r-3.5),x=isl.x+Math.cos(a)*d,z=isl.z+Math.sin(a)*d;
          const col=['#ff8fb3','#ffd76a','#c39bff','#ffffff'][k%4];
          add(x,isl.y,z,()=>{ const p=proj(x,isl.y+0.32,z); if(!p) return;
            ctx.fillStyle=grey>0.6&&bloom<0.5?'#9a9a92':col;
            for(let pt=0;pt<4;pt++){ ctx.beginPath(); ctx.arc(p.x+Math.cos(pt*1.57)*p.s*0.14,p.y+Math.sin(pt*1.57)*p.s*0.14,Math.max(1.2,p.s*0.13),0,7); ctx.fill(); }
            ctx.fillStyle='#fff3b0'; ctx.beginPath(); ctx.arc(p.x,p.y,Math.max(1,p.s*0.1),0,7); ctx.fill(); });
        }
      };
      const grass=(isl:Island,seed:number)=>{
        const r=rng(seed);
        for(let k=0;k<26;k++){ const a=r()*Math.PI*2,d=r()*(isl.r-1.5),x=isl.x+Math.cos(a)*d,z=isl.z+Math.sin(a)*d;
          add(x,isl.y,z,()=>{ const b=proj(x,isl.y,z); if(!b) return;
            ctx.strokeStyle=mixGrey('#3f8a3e',grey*0.65); ctx.lineWidth=Math.max(1,b.s*0.07);
            for(let bl=-1;bl<=1;bl++){ const t=proj(x+bl*0.22,isl.y+0.55,z); if(t){ ctx.beginPath(); ctx.moveTo(b.x,b.y); ctx.lineTo(t.x,t.y); ctx.stroke(); } } });
        }
      };

      for(const isl of ISLANDS){
        if(isl.theme!=='stone') grass(isl,isl.id*17+3);
        const r=rng(isl.id*101+9);
        if(isl.theme==='meadow'){ flowers(isl,16,5); tree(6,0,43,1.15,'#57a84b'); tree(-8,0,44,0.95,'#6fbf5e'); rock(9,0,34,1.1); rock(-10,0,38,0.8);
          // little guardian hut
          add(7,0,44,()=>{ poly([proj(5.2,0,44),proj(8.8,0,44),proj(8.8,2.2,44),proj(5.2,2.2,44)],'#a67c52');
            poly([proj(4.8,2.2,44),proj(9.2,2.2,44),proj(7,3.8,44)],'#7a4a35');
            const w=proj(7,1.3,43.9); if(w){ ctx.fillStyle='#ffd76a'; ctx.fillRect(w.x-w.s*0.3,w.y-w.s*0.35,w.s*0.6,w.s*0.7);} });
        }
        if(isl.theme==='ancient'){ flowers(isl,20,11); tree(-12,1,-7,1.2,'#57a84b',vitality<0.2); tree(12,1,6,1.05,'#6fbf5e',vitality<0.35);
          tree(11,1,-9,0.9,'#4e9a48',vitality<0.5); rock(-13,1,5,1.2); rock(6,1,13,0.9);
          // stone circle
          for(let k=0;k<8;k++){ const a=k/8*Math.PI*2; rock(Math.cos(a)*6.5,1,Math.sin(a)*6.5,0.75,'#9a958a'); }
        }
        if(isl.theme==='crystal'){ for(let k=0;k<9;k++){ const a=r()*Math.PI*2,d=3+r()*7.5,x=isl.x+Math.cos(a)*d,z=isl.z+Math.sin(a)*d,h=1.6+r()*3;
            add(x,isl.y,z,()=>{ poly([proj(x-0.7,isl.y,z),proj(x,isl.y+h,z),proj(x+0.7,isl.y,z)],k%2?'rgba(167,139,250,0.9)':'rgba(125,211,252,0.9)');
              poly([proj(x,isl.y+h,z),proj(x+0.7,isl.y,z),proj(x+0.15,isl.y,z)],'rgba(255,255,255,0.55)'); }); }
          tree(-47,4,-11,0.85,'#5d8a9c',true); flowers(isl,6,21); }
        if(isl.theme==='mushroom'){ for(let k=0;k<10;k++){ const a=r()*Math.PI*2,d=2.5+r()*8,x=isl.x+Math.cos(a)*d,z=isl.z+Math.sin(a)*d,s=0.7+r()*1.5;
            add(x,isl.y,z,()=>{ const b=proj(x,isl.y,z),t=proj(x,isl.y+1.3*s,z); if(!b||!t) return;
              ctx.strokeStyle='#f3e5cf'; ctx.lineWidth=Math.max(2,b.s*0.42*s); ctx.lineCap='round';
              ctx.beginPath(); ctx.moveTo(b.x,b.y); ctx.lineTo(t.x,t.y); ctx.stroke();
              ctx.fillStyle=k%3?'#e2554f':'#9b6dd6'; ctx.beginPath(); ctx.ellipse(t.x,t.y,t.s*1.05*s,t.s*0.55*s,0,Math.PI,0); ctx.fill();
              ctx.fillStyle='rgba(255,255,255,0.85)';
              [[-0.45,-0.28],[0.3,-0.4],[0.05,-0.15]].forEach(o=>{ ctx.beginPath(); ctx.arc(t.x+o[0]*t.s*s,t.y+o[1]*t.s*s,Math.max(1.2,t.s*0.13*s),0,7); ctx.fill(); }); }); }
          flowers(isl,10,31); tree(33,3,-8,1,'#41855c'); }
        if(isl.theme==='ruin'){ for(let k=0;k<6;k++){ const a=k/6*Math.PI*2,x=isl.x+Math.cos(a)*6.5,z=isl.z+Math.sin(a)*6.5,h=k%2?3.2:5;
            add(x,isl.y,z,()=>{ poly([proj(x-0.65,isl.y,z),proj(x+0.65,isl.y,z),proj(x+0.55,isl.y+h,z),proj(x-0.55,isl.y+h,z)],'#b8b0a0');
              poly([proj(x-0.85,isl.y+h,z),proj(x+0.85,isl.y+h,z),proj(x+0.7,isl.y+h+0.5,z),proj(x-0.7,isl.y+h+0.5,z)],'#9a9282'); }); }
          rock(-31,5,29,1.4,'#a39a86'); rock(-44,5,28,1,'#a39a86'); tree(-33,5,18,0.9,'#7c8452',true); flowers(isl,7,41); }
        if(isl.theme==='waterfall'){ tree(31,5,20,1.1,'#45916b'); tree(44,5,21,0.95,'#63b58a'); flowers(isl,14,51); rock(33,5,32,1.1);
          // pond + falls off the south edge
          add(38,5,33,()=>{ const p=proj(38,5.06,32); if(p){ ctx.fillStyle='rgba(125,211,252,0.8)';
            ctx.beginPath(); ctx.ellipse(p.x,p.y,p.s*4.2,p.s*1.5,0,0,7); ctx.fill(); } });
          add(38,0,40,()=>{ const top=proj(35,5,36.5),top2=proj(41,5,36.5),bot=proj(39.5,-15,39),bot2=proj(36.5,-15,39);
            if(top&&top2&&bot&&bot2){ const grd=ctx.createLinearGradient(0,top.y,0,bot.y);
              grd.addColorStop(0,'rgba(190,240,255,0.85)'); grd.addColorStop(1,'rgba(125,211,252,0.05)');
              poly([top,top2,bot,bot2],grd as unknown as string);
              ctx.strokeStyle='rgba(255,255,255,0.65)'; ctx.lineWidth=Math.max(1.5,top.s*0.1);
              for(let k=0;k<4;k++){ const off=((now*0.00045+k/4)%1);
                const a=proj(35.8+k*1.5,5-off*19,36.8+off*2),b=proj(35.8+k*1.5,3.4-off*19,36.9+off*2);
                if(a&&b){ ctx.beginPath(); ctx.moveTo(a.x,a.y); ctx.lineTo(b.x,b.y); ctx.stroke(); } } } });
        }
        if(isl.theme==='windmill'){ flowers(isl,12,61); tree(-75,9,-50,1,'#649647'); rock(-61,9,-38,0.9);
          add(-70,9,-46,()=>{ // tower + rotating blades
            poly([proj(-71.8,9,-46),proj(-68.2,9,-46),proj(-69,16.5,-46),proj(-71,16.5,-46)],'#c9b18c');
            poly([proj(-71.4,16.5,-46),proj(-68.6,16.5,-46),proj(-70,18.6,-46)],'#8a4a35');
            const hub=proj(-70,15.6,-44.6); if(!hub) return;
            ctx.strokeStyle='#f3e5cf'; ctx.lineCap='round';
            for(let k=0;k<4;k++){ const a=now*0.0009+k*Math.PI/2;
              const ex=hub.x+Math.cos(a)*hub.s*3.6, ey=hub.y+Math.sin(a)*hub.s*3.6;
              ctx.lineWidth=Math.max(2,hub.s*0.34); ctx.beginPath(); ctx.moveTo(hub.x,hub.y); ctx.lineTo(ex,ey); ctx.stroke();
              ctx.fillStyle='rgba(255,247,230,0.9)'; ctx.beginPath();
              ctx.ellipse((hub.x+ex)/2+Math.cos(a+1.57)*hub.s*0.5,(hub.y+ey)/2+Math.sin(a+1.57)*hub.s*0.5,hub.s*0.55,hub.s*1.15,a,0,7); ctx.fill(); }
            ctx.fillStyle='#7a4a35'; ctx.beginPath(); ctx.arc(hub.x,hub.y,Math.max(2,hub.s*0.32),0,7); ctx.fill();
            const w=proj(-70,12,-44.9); if(w){ ctx.fillStyle='#ffd76a'; ctx.fillRect(w.x-w.s*0.28,w.y-w.s*0.35,w.s*0.56,w.s*0.7); }
          });
        }
        if(isl.theme==='stone'){ for(let k=0;k<7;k++){ const a=r()*Math.PI*2,d=3+r()*7.5;
            tree(isl.x+Math.cos(a)*d,isl.y,isl.z+Math.sin(a)*d,0.8+r()*0.5,'#8d8d94',bloom<0.6); }
          rock(62,8,-40,1.5); rock(74,8,-52,1.2); if(bloom>0.4) flowers(isl,14,71); }
      }

      /* ---- Ancient Tree ---- */
      add(0,1,0,()=>{
        const sway=Math.sin(now*0.0006)*0.35;
        const base=proj(0,1,0); if(!base) return;
        // glow when restored / many seeds
        if(vitality>0.15){ const c=proj(0,11,0); if(c){ const grd=ctx.createRadialGradient(c.x,c.y,0,c.x,c.y,c.s*13);
          grd.addColorStop(0,`rgba(255,225,140,${0.34*vitality})`); grd.addColorStop(1,'rgba(255,225,140,0)');
          ctx.fillStyle=grd; ctx.beginPath(); ctx.arc(c.x,c.y,c.s*13,0,7); ctx.fill(); } }
        // roots + trunk
        for(const dir of [-1,-0.45,0.45,1]){ const rp=proj(dir*3.6,1,1.2); if(rp){ ctx.strokeStyle=mixGrey('#6b4a30',grey*0.5);
          ctx.lineWidth=Math.max(2,base.s*0.55); ctx.lineCap='round'; ctx.beginPath(); ctx.moveTo(base.x,base.y-base.s*1.2);
          ctx.quadraticCurveTo((base.x+rp.x)/2,base.y-base.s*0.2,rp.x,rp.y); ctx.stroke(); } }
        poly([proj(-1.9,1,0),proj(1.9,1,0),proj(1.05+sway*0.3,9.5,0),proj(-1.05+sway*0.3,9.5,0)],mixGrey('#7a5638',grey*0.55));
        poly([proj(0.2,1,0),proj(1.9,1,0),proj(1.05+sway*0.3,9.5,0),proj(0.35+sway*0.3,9.5,0)],mixGrey('#5f4129',grey*0.55));
        // face hollow
        const hollow=proj(sway*0.15,5.4,1.15);
        if(hollow){ ctx.fillStyle=vitality>0.4?'#ffd76a':'#2e2118'; ctx.beginPath();
          ctx.ellipse(hollow.x,hollow.y,hollow.s*0.55,hollow.s*0.85,0,0,7); ctx.fill();
          if(vitality>0.4){ ctx.fillStyle='#fff3b0'; ctx.beginPath(); ctx.arc(hollow.x,hollow.y,hollow.s*0.26,0,7); ctx.fill(); } }
        // branches
        const branchEnds:[number,number][]=[[-6.5,13.5],[-3.5,15.5],[0,16.5],[3.8,15.2],[6.8,13.2],[-5,11.5],[5.4,11.2]];
        ctx.strokeStyle=mixGrey('#6b4a30',grey*0.55); ctx.lineCap='round';
        for(const [bx,by] of branchEnds){ const s=proj(sway*0.3,9.2,0),e=proj(bx+sway,by,0),m=proj(bx*0.55+sway*0.6,(9.2+by)/2+0.8,0);
          if(s&&e&&m){ ctx.lineWidth=Math.max(2,base.s*0.42); ctx.beginPath(); ctx.moveTo(s.x,s.y);
            ctx.quadraticCurveTo(m.x,m.y,e.x,e.y); ctx.stroke(); } }
        // canopy grows with seeds
        const leafN=Math.round(vitality*46);
        const lr=rng(99);
        for(let k=0;k<leafN;k++){ const a=lr()*Math.PI*2,d=lr()*7.2;
          const lx=Math.cos(a)*d+sway, ly=13.8+Math.sin(a)*d*0.34+lr()*2.4, lz=Math.sin(a*2)*2.4;
          circle(proj(lx,ly,lz),1.5+lr()*1.5,['#57a84b','#6fbf5e','#8fd06a','#3f8a3e'][k%4]); }
        // glowing flowers
        const fr=rng(123);
        const flowerN=Math.round(vitality*30);
        for(let k=0;k<flowerN;k++){ const a=fr()*Math.PI*2,d=fr()*7;
          const p=proj(Math.cos(a)*d+sway,13.4+Math.sin(a)*d*0.32+fr()*2.6,2.2); if(!p) continue;
          ctx.fillStyle=k%3?'#ffd76a':'#ff9ec4'; ctx.beginPath(); ctx.arc(p.x,p.y,Math.max(1.6,p.s*0.2),0,7); ctx.fill();
          ctx.fillStyle='rgba(255,240,180,0.5)'; ctx.beginPath(); ctx.arc(p.x,p.y,Math.max(3,p.s*0.42),0,7); ctx.fill(); }
        // hanging lantern seeds returned
        for(let k=0;k<g.seeds.size;k++){ const a=k/7*Math.PI*2;
          const p=proj(Math.cos(a)*5.4,10.6+Math.sin(now*0.002+k)*0.25,Math.sin(a)*5.4); if(!p) continue;
          ctx.fillStyle='#ffe9a3'; ctx.beginPath(); ctx.arc(p.x,p.y,Math.max(2,p.s*0.3),0,7); ctx.fill();
          ctx.fillStyle='rgba(255,215,106,0.4)'; ctx.beginPath(); ctx.arc(p.x,p.y,Math.max(4,p.s*0.7),0,7); ctx.fill(); }
      });

      // golems
      for(const go of g.golems) add(go.x,go.y,go.z,()=>{
        const bob=Math.abs(Math.sin(now*0.006+go.ph))*0.35;
        poly([proj(go.x-1.05,go.y+bob,go.z),proj(go.x+1.05,go.y+bob,go.z),proj(go.x+0.85,go.y+2.5+bob,go.z),proj(go.x-0.85,go.y+2.5+bob,go.z)],'#7d7d88');
        poly([proj(go.x-0.62,go.y+2.5+bob,go.z),proj(go.x+0.62,go.y+2.5+bob,go.z),proj(go.x+0.5,go.y+3.6+bob,go.z),proj(go.x-0.5,go.y+3.6+bob,go.z)],'#94949f');
        for(const dir of [-1,1]){ const sh=proj(go.x+dir*1.35,go.y+2.2+bob,go.z), hd=proj(go.x+dir*1.7,go.y+0.9+bob+(dir>0?bob:-bob),go.z);
          if(sh&&hd){ ctx.strokeStyle='#6a6a74'; ctx.lineWidth=Math.max(3,sh.s*0.55); ctx.lineCap='round';
            ctx.beginPath(); ctx.moveTo(sh.x,sh.y); ctx.lineTo(hd.x,hd.y); ctx.stroke(); } }
        for(const dir of [-0.28,0.28]){ const e=proj(go.x+dir,go.y+3.15+bob,go.z+0.55);
          if(e){ ctx.fillStyle=bloom>0.5?'#8fe388':'#ff5a4e'; ctx.beginPath(); ctx.arc(e.x,e.y,Math.max(1.6,e.s*0.13),0,7); ctx.fill(); } }
        // moss when healed
        if(bloom>0.3) circle(proj(go.x,go.y+3.7+bob,go.z),0.55,'#57a84b');
      });

      // orbs
      ORBS.forEach((o,i)=>{ if(g.orbs.has(i)) return;
        add(o.x,o.y,o.z,()=>{ const p=proj(o.x,o.y+Math.sin(now*0.003+i)*0.3,o.z); if(!p) return;
          ctx.fillStyle='rgba(160,225,255,0.4)'; ctx.beginPath(); ctx.arc(p.x,p.y,Math.max(4,p.s*0.62),0,7); ctx.fill();
          ctx.fillStyle='#dff6ff'; ctx.beginPath(); ctx.arc(p.x,p.y,Math.max(2,p.s*0.3),0,7); ctx.fill(); }); });

      // seeds
      for(const s of SEEDS){ if(g.seeds.has(s.id)) continue;
        add(s.x,s.y,s.z,()=>{ const bobY=s.y+Math.sin(now*0.0032+s.id)*0.35, p=proj(s.x,bobY,s.z); if(!p) return;
          // beacon pillar
          const top=proj(s.x,bobY+9,s.z);
          if(top){ const grd=ctx.createLinearGradient(0,top.y,0,p.y);
            grd.addColorStop(0,'rgba(255,215,106,0)'); grd.addColorStop(1,'rgba(255,215,106,0.4)');
            ctx.fillStyle=grd; ctx.fillRect(p.x-p.s*0.32,top.y,p.s*0.64,p.y-top.y); }
          ctx.fillStyle='rgba(255,215,106,0.45)'; ctx.beginPath(); ctx.arc(p.x,p.y,Math.max(6,p.s*1.05),0,7); ctx.fill();
          // seed body
          ctx.save(); ctx.translate(p.x,p.y); ctx.rotate(Math.sin(now*0.002+s.id)*0.25);
          ctx.fillStyle='#f2b544'; ctx.beginPath(); ctx.ellipse(0,0,Math.max(3,p.s*0.42),Math.max(4,p.s*0.58),0,0,7); ctx.fill();
          ctx.fillStyle='#ffe9a3'; ctx.beginPath(); ctx.ellipse(-p.s*0.13,-p.s*0.16,Math.max(1.4,p.s*0.16),Math.max(2,p.s*0.28),-0.4,0,7); ctx.fill();
          // sprout leaves
          ctx.fillStyle='#57d977';
          ctx.beginPath(); ctx.ellipse(-p.s*0.34,-p.s*0.72,Math.max(2,p.s*0.34),Math.max(1.2,p.s*0.17),-0.7,0,7); ctx.fill();
          ctx.beginPath(); ctx.ellipse(p.s*0.34,-p.s*0.72,Math.max(2,p.s*0.34),Math.max(1.2,p.s*0.17),0.7,0,7); ctx.fill();
          ctx.restore();
        }); }

      // player trail
      for(const t of g.trail) add(t.x,t.y,t.z,()=>{ const p=proj(t.x,t.y,t.z); if(p){
        ctx.fillStyle=`rgba(255,225,150,${t.life*0.55})`; ctx.beginPath(); ctx.arc(p.x,p.y,Math.max(1.5,p.s*0.3*t.life),0,7); ctx.fill(); } });

      // player guardian
      if(phaseRef.current!=='menu') add(g.px,g.py,g.pz,()=>{
        const hurt=g.hurtCd>0.9;
        const bob=g.grounded&&Math.hypot(g.vx,g.vz)>1?Math.abs(Math.sin(now*0.014))*0.16:0;
        const feet=proj(g.px,g.py+bob,g.pz); if(!feet) return;
        // shadow
        const gr=groundAt(g,g.px,g.pz);
        if(gr.y>-Infinity){ const sh=proj(g.px,gr.y+0.06,g.pz); if(sh){ ctx.fillStyle='rgba(20,30,20,0.32)';
          ctx.beginPath(); ctx.ellipse(sh.x,sh.y,sh.s*0.62,sh.s*0.22,0,0,7); ctx.fill(); } }
        // cape (behind, opposite facing)
        const bx=g.px-Math.sin(g.face)*0.55, bz=g.pz-Math.cos(g.face)*0.55;
        const flutter=Math.sin(now*0.012)*0.18;
        poly([proj(g.px,g.py+1.75+bob,g.pz),proj(bx-0.5,g.py+0.25+bob+flutter,bz),proj(bx+0.15,g.py+0.05+bob,bz+0.3),proj(bx+0.55,g.py+0.3+bob-flutter,bz)],
             hurt?'#e2554f':'#2e7d6b');
        if(g.glide){ // leaf glider wings
          for(const dir of [-1,1]){ const wx=g.px+Math.cos(g.face)*dir*1.7, wz=g.pz-Math.sin(g.face)*dir*1.7;
            poly([proj(g.px,g.py+1.7,g.pz),proj(wx,g.py+2.05+flutter,wz),proj(wx*0.96+g.px*0.04,g.py+1.15,wz*0.96+g.pz*0.04)],'rgba(111,191,94,0.92)'); } }
        // robe body
        poly([proj(g.px-0.52,g.py+0.08+bob,g.pz),proj(g.px+0.52,g.py+0.08+bob,g.pz),
              proj(g.px+0.34,g.py+1.55+bob,g.pz),proj(g.px-0.34,g.py+1.55+bob,g.pz)],hurt?'#f0f0f0':'#fff3d6');
        poly([proj(g.px-0.52,g.py+0.08+bob,g.pz),proj(g.px,g.py+0.08+bob,g.pz),
              proj(g.px,g.py+1.55+bob,g.pz),proj(g.px-0.34,g.py+1.55+bob,g.pz)],'#f2d492');
        // sash
        const sash=proj(g.px,g.py+1.05+bob,g.pz+0.1);
        if(sash){ ctx.fillStyle='#57b368'; ctx.fillRect(sash.x-sash.s*0.36,sash.y-sash.s*0.1,sash.s*0.72,sash.s*0.2); }
        // head + hood + glow
        const head=proj(g.px,g.py+1.95+bob,g.pz); if(!head) return;
        ctx.fillStyle='rgba(255,230,160,0.4)'; ctx.beginPath(); ctx.arc(head.x,head.y,Math.max(5,head.s*0.85),0,7); ctx.fill();
        ctx.fillStyle='#3f9a6b'; ctx.beginPath(); ctx.arc(head.x,head.y,Math.max(3,head.s*0.46),Math.PI*0.95,Math.PI*2.05); ctx.fill();
        ctx.fillStyle='#ffe3c2'; ctx.beginPath(); ctx.arc(head.x,head.y+head.s*0.06,Math.max(2.4,head.s*0.36),0,7); ctx.fill();
        ctx.fillStyle='#2b2118';
        for(const dir of [-1,1]){ ctx.beginPath(); ctx.arc(head.x+dir*head.s*0.14,head.y+head.s*0.04,Math.max(1,head.s*0.055),0,7); ctx.fill(); }
        // sprout on hood
        ctx.fillStyle='#7be382';
        ctx.beginPath(); ctx.ellipse(head.x-head.s*0.16,head.y-head.s*0.52,Math.max(1.6,head.s*0.2),Math.max(1,head.s*0.1),-0.7,0,7); ctx.fill();
        ctx.beginPath(); ctx.ellipse(head.x+head.s*0.16,head.y-head.s*0.52,Math.max(1.6,head.s*0.2),Math.max(1,head.s*0.1),0.7,0,7); ctx.fill();
        // lantern staff
        const hand=proj(g.px+0.62,g.py+1.25+bob,g.pz), lamp=proj(g.px+0.72,g.py+2.15+bob+Math.sin(now*0.005)*0.08,g.pz);
        if(hand&&lamp){ ctx.strokeStyle='#7a5638'; ctx.lineWidth=Math.max(1.6,hand.s*0.09);
          ctx.beginPath(); ctx.moveTo(proj(g.px+0.55,g.py+0.15+bob,g.pz)?.x||hand.x,proj(g.px+0.55,g.py+0.15+bob,g.pz)?.y||hand.y);
          ctx.lineTo(lamp.x,lamp.y); ctx.stroke();
          ctx.fillStyle='rgba(255,215,106,0.45)'; ctx.beginPath(); ctx.arc(lamp.x,lamp.y,Math.max(4,lamp.s*0.55),0,7); ctx.fill();
          ctx.fillStyle='#ffd76a'; ctx.beginPath(); ctx.arc(lamp.x,lamp.y,Math.max(2,lamp.s*0.24),0,7); ctx.fill(); }
      });

      // particles
      for(const p of g.parts) add(p.x,p.y,p.z,()=>{ const pr=proj(p.x,p.y,p.z); if(pr){
        ctx.globalAlpha=clamp(p.life,0,1); ctx.fillStyle=p.c;
        ctx.beginPath(); ctx.arc(pr.x,pr.y,Math.max(1,p.s*pr.s*0.14),0,7); ctx.fill(); ctx.globalAlpha=1; } });
      // ambient fireflies / falling leaves
      const ar=rng(77);
      for(let k=0;k<26;k++){ const x=g.px+(ar()-0.5)*56, z=g.pz+(ar()-0.5)*56;
        const y=2+ar()*9+Math.sin(now*0.001+k*1.7)*1.1;
        add(x,y,z,()=>{ const p=proj(x,y,z); if(p){ ctx.fillStyle=bloom>0.4?'rgba(140,230,140,0.85)':'rgba(255,230,160,0.8)';
          ctx.beginPath(); ctx.arc(p.x,p.y,Math.max(1.2,p.s*0.09),0,7); ctx.fill(); } }); }

      draws.sort((a,b)=>b.d-a.d).forEach(d=>d.fn());

      // restore white bloom flash
      if(phaseRef.current==='restoring'){ const a=Math.sin(clamp(g.restoreT/4.2,0,1)*Math.PI)*0.35;
        ctx.fillStyle=`rgba(255,250,220,${a})`; ctx.fillRect(0,0,W,H); }
      // low-health vignette
      if(phaseRef.current==='playing'&&g.health<28){ const grd=ctx.createRadialGradient(W/2,H/2,H*0.35,W/2,H/2,H*0.85);
        grd.addColorStop(0,'rgba(90,90,100,0)'); grd.addColorStop(1,`rgba(70,70,85,${0.55-g.health*0.012})`);
        ctx.fillStyle=grd; ctx.fillRect(0,0,W,H); }
    };

    const loop=(now:number)=>{
      const dt=clamp((now-last)/1000,0,0.05); last=now;
      step(dt); render(now);
      hudT-=dt;
      if(hudT<=0){ hudT=0.12; const g=gRef.current;
        let target:{x:number;z:number}|null=null;
        if(g.seeds.size>=7) target={x:0,z:0};
        else { let bd=1e9; for(const s of SEEDS){ if(g.seeds.has(s.id)) continue;
          const d=dist2(g.px,g.pz,s.x,s.z); if(d<bd){bd=d;target=s;} } }
        let compass=0;
        if(target){ const ang=Math.atan2(target.x-g.px,target.z-g.pz); compass=ang-g.yaw; }
        setHud({ seeds:g.seeds.size, orbs:g.orbs.size, health:Math.ceil(g.health), time:Math.floor(g.time),
          island:ISLANDS[g.island].name, compass, glide:g.glide,
          nearTree:dist2(g.px,g.pz,0,0)<7,
          objective:g.seeds.size>=7?'Return to the Ancient Tree — press F to Restore!':`Find the Lost Seeds (${g.seeds.size}/7) — follow the golden arrow` });
      }
      raf=requestAnimationFrame(loop);
    };
    raf=requestAnimationFrame(loop);
    return ()=>{ cancelAnimationFrame(raf); window.removeEventListener('resize',resize); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[]);

  /* ---------- pointer: camera drag + joystick ---------- */
  const dragRef=useRef<{id:number;x:number;y:number}|null>(null);
  const onCanvasDown=(e:React.PointerEvent)=>{ dragRef.current={id:e.pointerId,x:e.clientX,y:e.clientY}; };
  const onCanvasMove=(e:React.PointerEvent)=>{
    const d=dragRef.current; if(!d||d.id!==e.pointerId) return;
    const g=gRef.current;
    g.yaw-=(e.clientX-d.x)*0.0052;
    g.pitch=clamp(g.pitch+(e.clientY-d.y)*0.004,0.08,1.05);
    d.x=e.clientX; d.y=e.clientY;
  };
  const joyBaseRef=useRef<HTMLDivElement>(null);
  const [joyKnob,setJoyKnob]=useState({x:0,y:0});
  const joyMove=(e:React.PointerEvent)=>{
    const el=joyBaseRef.current; if(!el) return;
    const r=el.getBoundingClientRect(), cx=r.left+r.width/2, cy=r.top+r.height/2;
    let dx=(e.clientX-cx)/(r.width/2), dy=(e.clientY-cy)/(r.height/2);
    const m=Math.hypot(dx,dy); if(m>1){dx/=m;dy/=m;}
    joyRef.current={x:dx,y:dy,active:true}; setJoyKnob({x:dx*34,y:dy*34});
  };
  const joyEnd=()=>{ joyRef.current={x:0,y:0,active:false}; setJoyKnob({x:0,y:0}); };
  const fmt=(s:number)=>`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;

  const btnHold=(key:'glide'|'sprint')=>({
    onPointerDown:(e:React.PointerEvent)=>{ e.preventDefault(); btnRef.current[key]=true; },
    onPointerUp:()=>{ btnRef.current[key]=false; },
    onPointerLeave:()=>{ btnRef.current[key]=false; },
    onPointerCancel:()=>{ btnRef.current[key]=false; },
  });

  return (
    <div data-safe-area-inset-root className="fixed inset-0 overflow-x-clip select-none"
      style={{boxSizing:'border-box',paddingTop:'var(--safe-area-inset-top)',background:'#2e2150',touchAction:'none'}}>
      <canvas ref={canvasRef} className="absolute inset-0 block"
        onPointerDown={onCanvasDown} onPointerMove={onCanvasMove}
        onPointerUp={()=>{dragRef.current=null;}} onPointerCancel={()=>{dragRef.current=null;}} />

      {/* ---------- HUD ---------- */}
      {(phase==='playing'||phase==='paused'||phase==='restoring')&&(
        <>
          <div className="absolute left-2 right-2 top-[max(0.5rem,var(--safe-area-inset-top))] sm:left-4 sm:right-4 flex items-start justify-between gap-2 pointer-events-none">
            <div className="rounded-2xl px-3 py-2 backdrop-blur-md" style={{background:'var(--surface)',border:'1px solid var(--line)'}}>
              <div className="flex items-center gap-3 text-sm font-black sm:text-base">
                <span className="flex items-center gap-1"><Sprout size={18} className="text-[#7be382]"/> {hud.seeds}/7</span>
                <span className="flex items-center gap-1"><Droplets size={17} className="text-[#9fdcff]"/> {hud.orbs}/15</span>
                <span className="hidden sm:flex items-center gap-1"><Timer size={16}/> {fmt(hud.time)}</span>
              </div>
              <div className="mt-1.5 w-40 sm:w-52">
                <div className="flex justify-between text-[10px] font-black uppercase tracking-wider opacity-90">
                  <span className="flex items-center gap-1"><Heart size={11} className="text-[#ff9ec4]"/> Forest health</span><span>{hud.health}%</span>
                </div>
                <div className="h-2.5 rounded-full bg-black/50 overflow-hidden mt-0.5">
                  <div className="h-full rounded-full transition-all duration-300"
                    style={{width:`${hud.health}%`,background:hud.health>45?'linear-gradient(90deg,#57b368,#a8e063)':hud.health>22?'linear-gradient(90deg,#f2b544,#ffd76a)':'linear-gradient(90deg,#e2554f,#ff8a5c)'}}/>
                </div>
              </div>
            </div>
            <div className="flex flex-col items-end gap-2 pointer-events-auto">
              <div className="flex gap-2">
                <button aria-label={muted?'Unmute sound':'Mute sound'} onClick={toggleMute}
                  className="rounded-full p-2.5 backdrop-blur-md text-[#fff7e6]" style={{background:'var(--surface)',border:'1px solid var(--line)'}}>
                  {muted?<VolumeX size={19}/>:<Volume2 size={19}/>}
                </button>
                <button aria-label={phase==='paused'?'Resume game':'Pause game'}
                  onClick={()=>setPhase(phase==='paused'?'playing':'paused')}
                  className="rounded-full p-2.5 backdrop-blur-md text-[#fff7e6]" style={{background:'var(--surface)',border:'1px solid var(--line)'}}>
                  {phase==='paused'?<Play size={19}/>:<Pause size={19}/>}
                </button>
              </div>
              <div className="rounded-2xl px-3 py-2 backdrop-blur-md flex items-center gap-2" style={{background:'var(--surface)',border:'1px solid var(--line)'}}>
                <div style={{transform:`rotate(${hud.compass}rad)`}} className="text-[#ffd76a]"><Navigation size={22} fill="#ffd76a"/></div>
                <div className="text-[11px] font-black leading-tight max-w-[9.5rem] sm:max-w-[13rem]">
                  {hud.seeds>=7?'🌳 Ancient Tree':'🌱 Nearest seed'}
                  <div className="opacity-80 font-bold">{hud.objective}</div>
                </div>
              </div>
            </div>
          </div>

          {islandToast&&phase==='playing'&&(
            <div key={islandToast.key} className="anim-toast absolute left-1/2 top-[19%] -translate-x-1/2 text-center pointer-events-none px-4 w-full">
              <div className="font-display text-3xl sm:text-4xl font-black drop-shadow-[0_2px_10px_rgba(0,0,0,0.65)]">{islandToast.name}</div>
              <div className="text-sm font-bold opacity-90 drop-shadow-[0_1px_6px_rgba(0,0,0,0.8)]">{islandToast.sub}</div>
            </div>
          )}
          {toast&&(
            <div key={toast.key} className="anim-toast absolute left-1/2 bottom-32 sm:bottom-24 -translate-x-1/2 w-[min(92vw,30rem)] pointer-events-none">
              <div className="rounded-2xl px-4 py-3 text-center backdrop-blur-md shadow-2xl" style={{background:'rgba(20,38,30,0.88)',border:'1px solid rgba(255,215,106,0.45)'}}>
                <div className="font-display font-black text-[#ffd76a]">{toast.title}</div>
                <div className="text-sm font-bold leading-snug mt-0.5">{toast.text}</div>
              </div>
            </div>
          )}
          {hud.glide&&<div className="absolute left-1/2 top-[30%] -translate-x-1/2 pointer-events-none text-sm font-black drop-shadow-[0_1px_6px_rgba(0,0,0,0.8)] flex items-center gap-1"><Wind size={16}/> Leaf gliding…</div>}

          {/* restore prompt */}
          {phase==='playing'&&hud.nearTree&&(
            <button onClick={doInteract}
              className={`absolute left-1/2 bottom-36 sm:bottom-28 -translate-x-1/2 rounded-full px-6 py-3 font-black text-base shadow-2xl ${hud.seeds>=7?'anim-pulse-glow':''}`}
              style={{background:hud.seeds>=7?'linear-gradient(180deg,#ffd76a,#f2b544)':'rgba(20,38,30,0.88)',color:hud.seeds>=7?'#3a2a08':'#fff7e6',border:'1px solid rgba(255,215,106,0.6)'}}>
              {hud.seeds>=7?'🌳 Restore the Ancient Tree (F)':`🌱 The Tree needs ${7-hud.seeds} more seed${7-hud.seeds===1?'':'s'} (F)`}
            </button>
          )}
          {phase==='restoring'&&(
            <div className="absolute left-1/2 top-[16%] -translate-x-1/2 text-center pointer-events-none px-4 w-full">
              <div className="font-display text-4xl sm:text-5xl font-black text-[#fff3c4] drop-shadow-[0_2px_14px_rgba(0,0,0,0.6)]">The Ancient Tree blooms!</div>
            </div>
          )}

          {/* mobile controls */}
          {phase==='playing'&&(
            <>
              <div ref={joyBaseRef} aria-label="Move joystick"
                className="absolute left-4 bottom-6 h-32 w-32 rounded-full backdrop-blur-sm sm:opacity-70"
                style={{background:'rgba(20,38,30,0.35)',border:'2px solid rgba(255,247,230,0.35)',touchAction:'none'}}
                onPointerDown={(e)=>{ (e.target as HTMLElement).setPointerCapture(e.pointerId); joyMove(e); }}
                onPointerMove={(e)=>{ if(joyRef.current.active) joyMove(e); }}
                onPointerUp={joyEnd} onPointerCancel={joyEnd}>
                <div className="absolute left-1/2 top-1/2 h-14 w-14 rounded-full shadow-xl flex items-center justify-center"
                  style={{transform:`translate(calc(-50% + ${joyKnob.x}px), calc(-50% + ${joyKnob.y}px))`,background:'rgba(255,247,230,0.92)',color:'#2e7d6b'}}>
                  <Sprout size={26}/>
                </div>
              </div>
              <div className="absolute right-3 bottom-6 flex items-end gap-2">
                <div className="flex flex-col gap-2">
                  <button aria-label="Sprint (hold)" {...btnHold('sprint')}
                    className="h-14 w-14 rounded-full font-black text-[10px] backdrop-blur-md flex flex-col items-center justify-center"
                    style={{background:'rgba(20,38,30,0.55)',border:'2px solid rgba(255,247,230,0.4)'}}><FastForward size={20}/>SPRINT</button>
                  <button aria-label="Interact" onPointerDown={(e)=>{e.preventDefault();doInteract();}}
                    className="h-14 w-14 rounded-full font-black text-[10px] backdrop-blur-md flex flex-col items-center justify-center"
                    style={{background:'rgba(242,181,68,0.85)',border:'2px solid rgba(255,247,230,0.6)',color:'#3a2a08'}}><Hand size={20}/>USE</button>
                </div>
                <div className="flex flex-col gap-2">
                  <button aria-label="Glide (hold)" {...btnHold('glide')}
                    className="h-14 w-14 rounded-full font-black text-[10px] backdrop-blur-md flex flex-col items-center justify-center"
                    style={{background:'rgba(87,179,104,0.8)',border:'2px solid rgba(255,247,230,0.5)'}}><Wind size={20}/>GLIDE</button>
                  <button aria-label="Jump" onPointerDown={(e)=>{e.preventDefault();doJump();}}
                    className="h-[4.5rem] w-[4.5rem] rounded-full font-black text-[11px] shadow-2xl flex flex-col items-center justify-center"
                    style={{background:'linear-gradient(180deg,#ffd76a,#f2b544)',border:'2px solid rgba(255,247,230,0.7)',color:'#3a2a08'}}><ChevronUp size={26}/>JUMP</button>
                </div>
              </div>
              <div className="absolute bottom-1.5 left-1/2 -translate-x-1/2 text-[11px] font-bold opacity-80 drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)] whitespace-nowrap hidden md:block">
                WASD move · drag mouse to look · Space jump ×2, hold to glide · Shift sprint · F interact
              </div>
            </>
          )}
        </>
      )}

      {/* ---------- pause ---------- */}
      {phase==='paused'&&(
        <Overlay>
          <h2 className="font-display text-4xl font-black">Paused</h2>
          <p className="font-bold opacity-90 mt-1">The wind holds its breath…</p>
          <div className="mt-5 flex flex-col gap-2.5 w-64">
            <BigButton onClick={()=>setPhase('playing')}><Play size={20}/> Keep exploring</BigButton>
            <GhostButton onClick={startGame}><RotateCcw size={18}/> Restart adventure</GhostButton>
            <GhostButton onClick={()=>setPhase('menu')}><TreePine size={18}/> Back to title</GhostButton>
          </div>
          <HowTo/>
        </Overlay>
      )}

      {/* ---------- menu ---------- */}
      {phase==='menu'&&(
        <div className="absolute inset-0 overflow-y-auto" style={{background:'linear-gradient(180deg,rgba(30,18,48,0.25),rgba(20,16,36,0.55))'}}>
          <div className="min-h-full flex flex-col items-center justify-center px-4 py-8 text-center">
            <div className="text-xs font-black uppercase tracking-[0.35em] text-[#ffd76a] drop-shadow">Rise2King</div>
            <h1 className="font-display font-black leading-[0.95] mt-1 drop-shadow-[0_4px_24px_rgba(0,0,0,0.7)]"
              style={{fontSize:'clamp(3rem,11vw,6.5rem)'}}>The Last Tree</h1>
            <p className="mt-3 max-w-xl font-bold text-[15px] sm:text-lg leading-snug drop-shadow-[0_1px_8px_rgba(0,0,0,0.9)]">
              A magical forest is dying, island by island, turning to stone. You are its last little guardian.
              Cross the sky-bridges, recover the <span className="text-[#ffd76a]">7 Lost Seeds</span>, and wake the Ancient Tree
              planted by the First King — before the curse takes everything.
            </p>
            <button onClick={startGame}
              className="anim-floaty mt-6 rounded-full px-10 py-4 text-xl font-black shadow-2xl flex items-center gap-2"
              style={{background:'linear-gradient(180deg,#8fe388,#57b368)',color:'#12301c',border:'2px solid rgba(255,255,255,0.65)'}}>
              <Play size={24} fill="#12301c"/> Begin the Journey
            </button>
            <button onClick={toggleMute} className="mt-3 rounded-full px-4 py-2 text-sm font-black backdrop-blur-md flex items-center gap-2"
              style={{background:'var(--surface)',border:'1px solid var(--line)'}}>
              {muted?<VolumeX size={16}/>:<Volume2 size={16}/>} Sound {muted?'off':'on'}
            </button>
            <div className="mt-6 grid gap-3 sm:grid-cols-2 w-full max-w-2xl text-left">
              <div className="rounded-3xl p-4 backdrop-blur-md" style={{background:'var(--surface)',border:'1px solid var(--line)'}}>
                <div className="font-display font-black text-lg text-[#ffd76a] flex items-center gap-2"><Sparkles size={18}/> How to play</div>
                <HowTo compact/>
              </div>
              <div className="rounded-3xl p-4 backdrop-blur-md" style={{background:'var(--surface)',border:'1px solid var(--line)'}}>
                <div className="font-display font-black text-lg text-[#ffd76a] flex items-center gap-2"><Trophy size={18}/> Guardians who restored the Tree</div>
                {wins.length===0
                  ? <p className="text-sm font-bold opacity-85 mt-2">No guardian has bloomed the Tree yet. Be the first.</p>
                  : <ul className="mt-2 space-y-1.5 text-sm font-bold">
                      {wins.map((w,i)=>(<li key={i} className="flex justify-between gap-2">
                        <span>{['🥇','🥈','🥉','🌿','🌿'][i]} {w.rank}</span>
                        <span className="opacity-90">{fmt(w.time)} · 💧{w.orbs}</span></li>))}
                    </ul>}
                <p className="text-xs font-bold opacity-75 mt-3">Seeds refill forest health. Light orbs are optional glory. Golems, thorns and long falls feed the curse.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ---------- game over ---------- */}
      {phase==='over'&&(
        <Overlay>
          <div className="text-6xl">🗿</div>
          <h2 className="font-display text-4xl sm:text-5xl font-black mt-2">The forest turned to stone</h2>
          <p className="font-bold opacity-90 mt-2 max-w-md">The curse reached the Ancient Tree’s heart. But seeds remember spring — and so do you. You found {hud.seeds}/7 seeds and {hud.orbs} light orbs.</p>
          <div className="mt-6 flex flex-col gap-2.5 w-64">
            <BigButton onClick={startGame}><RotateCcw size={20}/> Try again, guardian</BigButton>
            <GhostButton onClick={()=>setPhase('menu')}><TreePine size={18}/> Back to title</GhostButton>
          </div>
        </Overlay>
      )}

      {/* ---------- win ---------- */}
      {phase==='win'&&(
        <Overlay>
          <div className="text-6xl anim-floaty">🌳</div>
          <h2 className="font-display text-4xl sm:text-5xl font-black mt-2 text-[#c8f2b8]">Spring returns to Rise2King!</h2>
          <p className="font-bold opacity-95 mt-2 max-w-md">The Ancient Tree blooms, stone softens back into soil, and every island breathes again. The First King would be proud.</p>
          <div className="mt-5 grid grid-cols-3 gap-2.5 w-full max-w-md">
            <Stat label="Time" value={fmt(finalStats.time)}/>
            <Stat label="Light orbs" value={`${finalStats.orbs}/15`}/>
            <Stat label="Seeds" value="7/7"/>
          </div>
          <div className="mt-3 rounded-full px-5 py-2 font-black flex items-center gap-2" style={{background:'rgba(242,181,68,0.9)',color:'#3a2a08'}}>
            <Trophy size={18}/> Rank: {finalStats.rank}
          </div>
          {wins.length>0&&(
            <div className="mt-4 text-sm font-bold opacity-90">
              Fastest restorations: {wins.map(w=>fmt(w.time)).join(' · ')}
            </div>
          )}
          <div className="mt-6 flex flex-col gap-2.5 w-64">
            <BigButton onClick={startGame}><Play size={20}/> Play again</BigButton>
            <GhostButton onClick={()=>setPhase('menu')}><TreePine size={18}/> Back to title</GhostButton>
          </div>
        </Overlay>
      )}
    </div>
  );
}

function Overlay({children}:{children:React.ReactNode}){
  return (
    <div className="fixed inset-0 overflow-y-auto pt-[max(1rem,var(--safe-area-inset-top))] pb-6"
      style={{background:'rgba(18,24,20,0.55)',backdropFilter:'blur(3px)'}}>
      <div className="min-h-full flex items-center justify-center px-4">
        <div className="flex flex-col items-center text-center max-w-lg w-full py-4">{children}</div>
      </div>
    </div>
  );
}
function BigButton({children,onClick}:{children:React.ReactNode;onClick:()=>void}){
  return <button onClick={onClick} className="rounded-full px-6 py-3.5 font-black text-lg shadow-2xl flex items-center justify-center gap-2 w-full"
    style={{background:'linear-gradient(180deg,#8fe388,#57b368)',color:'#12301c',border:'2px solid rgba(255,255,255,0.6)'}}>{children}</button>;
}
function GhostButton({children,onClick}:{children:React.ReactNode;onClick:()=>void}){
  return <button onClick={onClick} className="rounded-full px-6 py-3 font-black backdrop-blur-md flex items-center justify-center gap-2 w-full"
    style={{background:'var(--surface)',border:'1px solid var(--line)',color:'#fff7e6'}}>{children}</button>;
}
function Stat({label,value}:{label:string;value:string}){
  return <div className="rounded-2xl px-3 py-3 backdrop-blur-md" style={{background:'var(--surface)',border:'1px solid var(--line)'}}>
    <div className="font-display text-2xl font-black">{value}</div>
    <div className="text-[11px] font-black uppercase tracking-wider opacity-80">{label}</div></div>;
}
function HowTo({compact=false}:{compact?:boolean}){
  const rows:[string,string][]=[
    ['🕹️ Move','WASD / arrows, or the left joystick'],
    ['👀 Look','Drag mouse / finger on the sky'],
    ['🍃 Jump & glide','Space (×2 for double jump), hold Space in air to glide · JUMP / GLIDE buttons'],
    ['💨 Sprint','Hold Shift or E · SPRINT button'],
    ['🌱 Interact','F near the Ancient Tree · USE button'],
    ['≋ Wind gusts','Step on glowing pads to launch to high seed platforms'],
  ];
  return <ul className={`${compact?'mt-2':'mt-5 text-left'} space-y-1.5 text-sm font-bold`}>
    {rows.map(([k,v])=>(<li key={k} className="flex gap-2"><span className="shrink-0 w-32">{k}</span><span className="opacity-85">{v}</span></li>))}
  </ul>;
}
