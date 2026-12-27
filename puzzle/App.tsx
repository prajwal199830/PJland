import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, RotateCcw, Moon, Sun, Trophy, Flag, Lightbulb, Play, Pause, Eraser } from "lucide-react";

/* ---------- types & persistence ---------- */
type GameId = "g2048"|"memory"|"sudoku"|"mines"|"sliding"|"word"|"simon"|"hanoi"|"lights"|"blocks";
type Progress = { gameId: GameId; wins: number; plays: number; best: number | null };
type Result = { win: boolean; value?: number; lowerBetter?: boolean };

async function api(action: string, args: any) {
  const res = await fetch("actions", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action, args }) });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.error) throw new Error(json.error || `Request failed (${res.status})`);
  return json.data;
}

const GAMES: { id: GameId; name: string; emoji: string; desc: string; grad: string; bestLabel: (v:number)=>string }[] = [
  { id:"g2048", name:"2048 Merge", emoji:"🔢", desc:"Slide & merge tiles to 2048", grad:"linear-gradient(135deg,#f59e0b,#ef4444)", bestLabel:v=>`Best ${v} pts` },
  { id:"memory", name:"Memory Match", emoji:"🧠", desc:"Flip cards, find all 8 pairs", grad:"linear-gradient(135deg,#ec4899,#8b5cf6)", bestLabel:v=>`Best ${v} moves` },
  { id:"sudoku", name:"Sudoku Quest", emoji:"🔷", desc:"Fill 1–9 in every row & box", grad:"linear-gradient(135deg,#06b6d4,#3b82f6)", bestLabel:v=>`Best ${fmtTime(v)}` },
  { id:"mines", name:"Minesweeper", emoji:"💣", desc:"Clear the field, dodge 10 mines", grad:"linear-gradient(135deg,#64748b,#1e293b)", bestLabel:v=>`Best ${fmtTime(v)}` },
  { id:"sliding", name:"Sliding Puzzle", emoji:"🧩", desc:"Order the tiles 1 to 8", grad:"linear-gradient(135deg,#22c55e,#14b8a6)", bestLabel:v=>`Best ${v} moves` },
  { id:"word", name:"Word Guess", emoji:"🔤", desc:"Guess the word, 6 strikes", grad:"linear-gradient(135deg,#f97316,#eab308)", bestLabel:v=>`Best ${v} wrong` },
  { id:"simon", name:"Simon Says", emoji:"🎵", desc:"Watch the pads, repeat the tune", grad:"linear-gradient(135deg,#a855f7,#ec4899)", bestLabel:v=>`Best level ${v}` },
  { id:"hanoi", name:"Tower of Hanoi", emoji:"🗼", desc:"Move 4 disks to the last peg", grad:"linear-gradient(135deg,#0ea5e9,#6366f1)", bestLabel:v=>`Best ${v} moves` },
  { id:"lights", name:"Lights Out", emoji:"💡", desc:"Turn every light off", grad:"linear-gradient(135deg,#eab308,#f97316)", bestLabel:v=>`Best ${v} moves` },
  { id:"blocks", name:"Block Drop", emoji:"🧱", desc:"Stack blocks, clear lines", grad:"linear-gradient(135deg,#ef4444,#a855f7)", bestLabel:v=>`Best ${v} pts` },
];

function fmtTime(s:number){ return `${Math.floor(s/60)}:${String(s%60).padStart(2,"0")}`; }
function shuffle<T>(a:T[]):T[]{ const x=[...a]; for(let i=x.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[x[i],x[j]]=[x[j],x[i]];} return x; }
function useTimer(running:boolean){
  const [sec,setSec]=useState(0);
  useEffect(()=>{ if(!running) return; const t=setInterval(()=>setSec(s=>s+1),1000); return ()=>clearInterval(t); },[running]);
  return sec;
}

/* ---------- shared UI ---------- */
function Stats({items}:{items:[string,string|number][]}){
  return <div className="flex flex-wrap justify-center gap-2 mb-4">
    {items.map(([k,v])=><div key={k} className="rounded-2xl px-3 py-1.5 text-center bg-[var(--surface)] border border-[var(--line)] min-w-[76px]">
      <div className="text-[11px] uppercase tracking-wide text-[var(--muted)] font-bold">{k}</div>
      <div className="font-black text-lg leading-tight">{v}</div></div>)}
  </div>;
}
function Banner({win,text}:{win:boolean;text:string}){
  return <div className="pop relative overflow-hidden text-center rounded-3xl px-4 py-4 mb-4 font-black text-lg border-2"
    style={{borderColor:win?"var(--good)":"var(--bad)",background:win?"rgba(46,230,168,.15)":"rgba(255,93,122,.15)"}}>
    {win && <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 flex justify-around text-base">
      {["🎉","⭐","🎊","✨","🎉"].map((e,i)=><span key={i} style={{animation:`confetti 1.4s ${i*0.15}s ease-in infinite`}}>{e}</span>)}</span>}
    {text}
  </div>;
}
const btnCls="rounded-2xl px-4 py-2.5 font-extrabold bg-[var(--surface2)] border border-[var(--line)] text-[var(--ink)] inline-flex items-center gap-2 justify-center";
const primaryCls="rounded-2xl px-5 py-2.5 font-black text-[#2a1e5c] inline-flex items-center gap-2 justify-center";
function useReport(onResult:(r:Result)=>void){
  const done=useRef(false);
  return useCallback((r:Result)=>{ if(done.current) return; done.current=true; onResult(r); },[onResult]);
}

/* ---------- 1. 2048 ---------- */
function Game2048({onResult}:{onResult:(r:Result)=>void}){
  const report=useReport(onResult);
  const [board,setBoard]=useState<number[]>(()=>{ let b=Array(16).fill(0); b=addTile(addTile(b)); return b; });
  const [score,setScore]=useState(0); const [over,setOver]=useState(false); const [won,setWon]=useState(false);
  const touch=useRef<{x:number;y:number}|null>(null);
  function addTile(b:number[]){ const empty=b.map((v,i)=>v? -1:i).filter(i=>i>=0); if(!empty.length) return b;
    const n=[...b]; n[empty[Math.floor(Math.random()*empty.length)]]=Math.random()<0.9?2:4; return n; }
  const move=useCallback((dir:string)=>{
    if(over) return;
    const lines:number[][]=[];
    for(let i=0;i<4;i++){
      if(dir==="left") lines.push([i*4,i*4+1,i*4+2,i*4+3]);
      if(dir==="right") lines.push([i*4+3,i*4+2,i*4+1,i*4]);
      if(dir==="up") lines.push([i,i+4,i+8,i+12]);
      if(dir==="down") lines.push([i+12,i+8,i+4,i]);
    }
    const nb=Array(16).fill(0); let gained=0;
    for(const line of lines){
      const vals=line.map(i=>board[i]).filter(v=>v);
      const out:number[]=[];
      for(let i=0;i<vals.length;i++){ if(vals[i]===vals[i+1]){ out.push(vals[i]*2); gained+=vals[i]*2; i++; } else out.push(vals[i]); }
      line.forEach((idx,k)=>{ nb[idx]=out[k]||0; });
    }
    if(nb.every((v,i)=>v===board[i])) return;
    const withTile=addTile(nb); const ns=score+gained;
    setBoard(withTile); setScore(ns);
    const hasMove=withTile.some(v=>!v)||withTile.some((v,i)=> (i%4<3&&v===withTile[i+1])||(i<12&&v===withTile[i+4]));
    if(withTile.includes(2048)&&!won){ setWon(true); report({win:true,value:ns}); }
    else if(!hasMove){ setOver(true); report({win:false,value:ns}); }
  },[board,score,over,won,report]);
  useEffect(()=>{ const h=(e:KeyboardEvent)=>{ const m:Record<string,string>={ArrowLeft:"left",ArrowRight:"right",ArrowUp:"up",ArrowDown:"down"};
    if(m[e.key]){ e.preventDefault(); move(m[e.key]); } };
    window.addEventListener("keydown",h); return ()=>window.removeEventListener("keydown",h); },[move]);
  const colors:Record<number,string>={2:"#eee4da",4:"#ede0c8",8:"#f2b179",16:"#f59563",32:"#f67c5f",64:"#f65e3b",128:"#edcf72",256:"#edcc61",512:"#edc850",1024:"#edc53f",2048:"#eab308"};
  return <div>
    <Stats items={[["Score",score],["Best tile",Math.max(...board)]]}/>
    {won&&!over&&<Banner win text="🏆 You made 2048! Keep merging for a bigger score."/>}
    {over&&<Banner win={won} text={won?`🏆 Game over — final score ${score}`:`💥 No moves left — score ${score}. Hit Restart!`}/>}
    <div className="grid grid-cols-4 gap-2 max-w-[360px] mx-auto p-2 rounded-3xl bg-[var(--surface)] border border-[var(--line)] touch-none select-none"
      onTouchStart={e=>{touch.current={x:e.touches[0].clientX,y:e.touches[0].clientY};}}
      onTouchEnd={e=>{ if(!touch.current) return; const dx=e.changedTouches[0].clientX-touch.current.x, dy=e.changedTouches[0].clientY-touch.current.y;
        if(Math.max(Math.abs(dx),Math.abs(dy))>24) move(Math.abs(dx)>Math.abs(dy)?(dx>0?"right":"left"):(dy>0?"down":"up")); touch.current=null; }}>
      {board.map((v,i)=><div key={i} className={`aspect-square rounded-2xl flex items-center justify-center font-black ${v?"pop":""}`}
        style={{background:v?(colors[v]||"#a855f7"):"var(--cell)",color:v<=4?"#776e65":"#fff",fontSize:"clamp(18px,6vw,30px)"}}>{v||""}</div>)}
    </div>
    <p className="text-center text-sm text-[var(--muted)] mt-3">Arrow keys, swipe, or tap:</p>
    <div className="grid grid-cols-3 gap-2 w-[168px] mx-auto mt-2">
      <span/><button aria-label="Move up" className={btnCls} onClick={()=>move("up")}>⬆️</button><span/>
      <button aria-label="Move left" className={btnCls} onClick={()=>move("left")}>⬅️</button>
      <button aria-label="Move down" className={btnCls} onClick={()=>move("down")}>⬇️</button>
      <button aria-label="Move right" className={btnCls} onClick={()=>move("right")}>➡️</button>
    </div>
  </div>;
}

/* ---------- 2. Memory ---------- */
function Memory({onResult}:{onResult:(r:Result)=>void}){
  const report=useReport(onResult);
  const [cards]=useState(()=>shuffle(["🍎","🚀","🐶","🌈","⚽","🎸","🍕","🦋"].flatMap(e=>[e,e])));
  const [flipped,setFlipped]=useState<number[]>([]); const [matched,setMatched]=useState<Set<number>>(new Set());
  const [moves,setMoves]=useState(0); const [started,setStarted]=useState(false);
  const won=matched.size===16; const sec=useTimer(started&&!won);
  useEffect(()=>{ if(won) report({win:true,value:moves,lowerBetter:true}); },[won,moves,report]);
  function flip(i:number){
    if(flipped.includes(i)||matched.has(i)||flipped.length===2) return;
    setStarted(true); const nf=[...flipped,i]; setFlipped(nf);
    if(nf.length===2){ setMoves(m=>m+1);
      if(cards[nf[0]]===cards[nf[1]]){ setMatched(new Set([...matched,...nf])); setFlipped([]); }
      else setTimeout(()=>setFlipped([]),750);
    }
  }
  return <div>
    <Stats items={[["Moves",moves],["Pairs",`${matched.size/2}/8`],["Time",fmtTime(sec)]]}/>
    {won&&<Banner win text={`🎉 All pairs found in ${moves} moves and ${fmtTime(sec)}!`}/>}
    <div className="grid grid-cols-4 gap-2 max-w-[360px] mx-auto">
      {cards.map((e,i)=>{ const up=flipped.includes(i)||matched.has(i);
        return <button key={i} aria-label={up?`Card ${e}`:"Hidden card"} onClick={()=>flip(i)}
          className="aspect-square rounded-2xl text-4xl flex items-center justify-center border-2"
          style={{background:matched.has(i)?"rgba(46,230,168,.25)":up?"var(--surface2)":"linear-gradient(135deg,#ec4899,#8b5cf6)",borderColor:matched.has(i)?"var(--good)":"transparent"}}>
          {up?<span className="pop">{e}</span>:<span className="text-white/80 text-2xl font-black">?</span>}</button>; })}
    </div>
  </div>;
}

/* ---------- 3. Sudoku ---------- */
function genSudoku(){
  const digits=shuffle([1,2,3,4,5,6,7,8,9]);
  const bandOrder=shuffle([0,1,2]);
  const rows=bandOrder.flatMap(b=>shuffle([0,1,2]).map(r=>b*3+r));
  const cols=shuffle([0,1,2]).flatMap(b=>shuffle([0,1,2]).map(c=>b*3+c));
  const sol=rows.flatMap(r=>cols.map(c=>digits[(r*3+Math.floor(r/3)+c)%9]));
  const blanks=new Set(shuffle([...Array(81).keys()]).slice(0,42));
  return { sol, given:sol.map((v,i)=>blanks.has(i)?0:v) };
}
function Sudoku({onResult}:{onResult:(r:Result)=>void}){
  const report=useReport(onResult);
  const [{sol,given}]=useState(genSudoku);
  const [vals,setVals]=useState<number[]>(given); const [sel,setSel]=useState<number|null>(null);
  const [mistakes,setMistakes]=useState(0); const [hints,setHints]=useState(3);
  const won=vals.every((v,i)=>v===sol[i]); const sec=useTimer(!won);
  useEffect(()=>{ if(won) report({win:true,value:sec,lowerBetter:true}); },[won]); // eslint-disable-line
  function place(n:number){
    if(sel===null||given[sel]||won) return;
    if(vals[sel]===n) return;
    const nv=[...vals]; nv[sel]=n; setVals(nv);
    if(n!==0&&n!==sol[sel]) setMistakes(m=>m+1);
  }
  function hint(){
    if(hints<=0||won) return;
    let idx=(sel!==null&&!given[sel]&&vals[sel]!==sol[sel])?sel:vals.findIndex((v,i)=>v!==sol[i]);
    if(idx<0) return;
    const nv=[...vals]; nv[idx]=sol[idx]; setVals(nv); setSel(idx); setHints(h=>h-1);
  }
  useEffect(()=>{ const h=(e:KeyboardEvent)=>{ if(/^[1-9]$/.test(e.key)) place(Number(e.key));
    if(e.key==="Backspace"||e.key==="Delete") place(0); };
    window.addEventListener("keydown",h); return ()=>window.removeEventListener("keydown",h); });
  return <div>
    <Stats items={[["Mistakes",mistakes],["Hints left",hints],["Time",fmtTime(sec)]]}/>
    {won&&<Banner win text={`🎉 Sudoku solved in ${fmtTime(sec)} with ${mistakes} mistakes!`}/>}
    <div className="grid grid-cols-9 max-w-[378px] mx-auto rounded-2xl overflow-hidden border-2 border-[var(--line)] bg-[var(--surface)]">
      {vals.map((v,i)=>{ const r=Math.floor(i/9),c=i%9; const wrong=v&&v!==sol[i];
        const same=sel!==null&&vals[sel]&&v===vals[sel];
        return <button key={i} aria-label={`Row ${r+1} column ${c+1}${v?` value ${v}`:" empty"}`} onClick={()=>setSel(i)}
          className="aspect-square flex items-center justify-center font-extrabold text-[clamp(14px,4.5vw,20px)]"
          style={{background:sel===i?"var(--accent)":same?"var(--surface2)":"transparent",
            color:wrong?"var(--bad)":given[i]?"var(--ink)":"#38bdf8",
            borderRight:c%3===2&&c<8?"2px solid var(--line)":"1px solid var(--line)",
            borderBottom:r%3===2&&r<8?"2px solid var(--line)":"1px solid var(--line)"}}>{v||""}</button>; })}
    </div>
    <div className="grid grid-cols-9 gap-1.5 max-w-[378px] mx-auto mt-4">
      {[1,2,3,4,5,6,7,8,9].map(n=><button key={n} className="rounded-xl py-2.5 font-black bg-[var(--surface2)] border border-[var(--line)]" onClick={()=>place(n)}>{n}</button>)}
    </div>
    <div className="flex justify-center gap-2 mt-3">
      <button className={btnCls} onClick={()=>place(0)}><Eraser size={18}/> Erase</button>
      <button className={btnCls} onClick={hint} disabled={hints<=0}><Lightbulb size={18}/> Hint ({hints})</button>
    </div>
    <p className="text-center text-sm text-[var(--muted)] mt-3">Tap a square, then a number. Blue numbers are yours; red ones are wrong.</p>
  </div>;
}

/* ---------- 4. Minesweeper ---------- */
type MineCell={mine:boolean;revealed:boolean;flagged:boolean;count:number};
function Mines({onResult}:{onResult:(r:Result)=>void}){
  const report=useReport(onResult);
  const [cells,setCells]=useState<MineCell[]>(()=>Array.from({length:81},()=>({mine:false,revealed:false,flagged:false,count:0})));
  const [placed,setPlaced]=useState(false); const [flagMode,setFlagMode]=useState(false);
  const [status,setStatus]=useState<"play"|"won"|"lost">("play");
  const sec=useTimer(placed&&status==="play");
  const flags=cells.filter(c=>c.flagged).length;
  const neighbors=(i:number)=>{ const r=Math.floor(i/9),c=i%9,out:number[]=[];
    for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++){ const nr=r+dr,nc=c+dc;
      if(nr>=0&&nr<9&&nc>=0&&nc<9&&!(dr===0&&dc===0)) out.push(nr*9+nc); } return out; };
  function click(i:number){
    if(status!=="play") return;
    if(flagMode){ if(cells[i].revealed) return;
      setCells(cs=>cs.map((c,k)=>k===i?{...c,flagged:!c.flagged}:c)); return; }
    if(cells[i].flagged||cells[i].revealed) return;
    let cs=cells.map(c=>({...c}));
    if(!placed){
      const safe=new Set([i,...neighbors(i)]);
      const spots=shuffle([...Array(81).keys()].filter(k=>!safe.has(k))).slice(0,10);
      spots.forEach(k=>{cs[k].mine=true;});
      cs.forEach((c,k)=>{ c.count=neighbors(k).filter(n=>cs[n].mine).length; });
      setPlaced(true);
    }
    if(cs[i].mine){ cs.forEach(c=>{ if(c.mine) c.revealed=true; }); setCells(cs); setStatus("lost"); report({win:false}); return; }
    const stack=[i];
    while(stack.length){ const k=stack.pop()!; if(cs[k].revealed||cs[k].flagged) continue; cs[k].revealed=true;
      if(cs[k].count===0) neighbors(k).forEach(n=>{ if(!cs[n].revealed) stack.push(n); }); }
    setCells(cs);
    if(cs.filter(c=>c.revealed&&!c.mine).length===71){ setStatus("won"); report({win:true,value:sec,lowerBetter:true}); }
  }
  const numColors=["","#38bdf8","#2ee6a8","#ff5d7a","#a78bfa","#fbbf24","#2dd4bf","#f472b6","#94a3b8"];
  return <div>
    <Stats items={[["Mines left",10-flags],["Time",fmtTime(sec)],["Status",status==="play"?"😀":status==="won"?"😎":"💥"]]}/>
    {status==="won"&&<Banner win text={`🎉 Field cleared in ${fmtTime(sec)}!`}/>}
    {status==="lost"&&<Banner win={false} text="💥 Boom! That was a mine. Hit Restart to try again."/>}
    <div className="flex justify-center mb-3">
      <button className={btnCls} aria-pressed={flagMode} style={flagMode?{background:"var(--accent)",color:"#2a1e5c"}:{}} onClick={()=>setFlagMode(f=>!f)}>
        <Flag size={18}/> Flag mode {flagMode?"ON":"OFF"}</button>
    </div>
    <div className="grid grid-cols-9 gap-1 max-w-[360px] mx-auto">
      {cells.map((c,i)=><button key={i} aria-label={c.revealed?(c.mine?"Mine":`Number ${c.count}`):c.flagged?"Flagged square":"Hidden square"}
        onClick={()=>click(i)}
        onContextMenu={e=>{e.preventDefault(); if(status==="play"&&!c.revealed) setCells(cs=>cs.map((x,k)=>k===i?{...x,flagged:!x.flagged}:x));}}
        className="aspect-square rounded-lg font-black text-[clamp(12px,4vw,17px)] flex items-center justify-center border"
        style={{background:c.revealed?(c.mine?"#ef4444":"var(--cell)"):"var(--surface2)",borderColor:"var(--line)",color:numColors[c.count]}}>
        {c.revealed?(c.mine?"💣":c.count||""):c.flagged?"🚩":""}</button>)}
    </div>
    <p className="text-center text-sm text-[var(--muted)] mt-3">Numbers count nearby mines. First tap is always safe.</p>
  </div>;
}

/* ---------- 5. Sliding ---------- */
function Sliding({onResult}:{onResult:(r:Result)=>void}){
  const report=useReport(onResult);
  const [tiles,setTiles]=useState<number[]>(()=>{ let t=[1,2,3,4,5,6,7,8,0];
    for(let k=0;k<120;k++){ const z=t.indexOf(0),r=Math.floor(z/3),c=z%3;
      const opts=[r>0?z-3:-1,r<2?z+3:-1,c>0?z-1:-1,c<2?z+1:-1].filter(x=>x>=0);
      const pick=opts[Math.floor(Math.random()*opts.length)]; [t[z],t[pick]]=[t[pick],t[z]]; }
    if(t.every((v,i)=>v===(i+1)%9)) [t[7],t[8]]=[t[8],t[7]];
    return t; });
  const [moves,setMoves]=useState(0);
  const won=moves>0&&tiles.every((v,i)=>v===(i+1)%9);
  useEffect(()=>{ if(won) report({win:true,value:moves,lowerBetter:true}); },[won,moves,report]);
  function tap(i:number){
    if(won) return; const z=tiles.indexOf(0);
    if(Math.abs(Math.floor(i/3)-Math.floor(z/3))+Math.abs(i%3-z%3)!==1) return;
    const t=[...tiles]; [t[z],t[i]]=[t[i],t[z]]; setTiles(t); setMoves(m=>m+1);
  }
  const grads=["","linear-gradient(135deg,#f59e0b,#ef4444)","linear-gradient(135deg,#ec4899,#8b5cf6)","linear-gradient(135deg,#06b6d4,#3b82f6)","linear-gradient(135deg,#22c55e,#14b8a6)","linear-gradient(135deg,#f97316,#eab308)","linear-gradient(135deg,#a855f7,#ec4899)","linear-gradient(135deg,#0ea5e9,#6366f1)","linear-gradient(135deg,#84cc16,#22c55e)"];
  return <div>
    <Stats items={[["Moves",moves],["Goal","1 → 8"]]}/>
    {won&&<Banner win text={`🎉 Solved in ${moves} moves!`}/>}
    <div className="grid grid-cols-3 gap-2 max-w-[300px] mx-auto p-2 rounded-3xl bg-[var(--surface)] border border-[var(--line)]">
      {tiles.map((v,i)=><button key={i} aria-label={v?`Tile ${v}`:"Empty space"} onClick={()=>tap(i)}
        className="aspect-square rounded-2xl text-4xl font-black text-white flex items-center justify-center"
        style={{background:v?grads[v]:"var(--cell)",boxShadow:v?"0 4px 0 rgba(0,0,0,.25)":"none"}}>{v||""}</button>)}
    </div>
    <p className="text-center text-sm text-[var(--muted)] mt-3">Tap a tile next to the empty space to slide it.</p>
  </div>;
}

/* ---------- 6. Word Guess ---------- */
const WORDS:[string,string][]=[["ELEPHANT","Animal 🐘"],["PENGUIN","Animal 🐧"],["GIRAFFE","Animal 🦒"],["OCTOPUS","Animal 🐙"],["BUTTERFLY","Animal 🦋"],["PIZZA","Food 🍕"],["BANANA","Food 🍌"],["CHOCOLATE","Food 🍫"],["PANCAKE","Food 🥞"],["AVOCADO","Food 🥑"],["RAINBOW","Nature 🌈"],["VOLCANO","Nature 🌋"],["WATERFALL","Nature 💧"],["MOUNTAIN","Nature ⛰️"],["GUITAR","Music 🎸"],["PIANO","Music 🎹"],["TRUMPET","Music 🎺"],["ROCKET","Space 🚀"],["PLANET","Space 🪐"],["TELESCOPE","Space 🔭"],["CASTLE","Place 🏰"],["PYRAMID","Place 🔺"],["LIBRARY","Place 📚"],["BICYCLE","Thing 🚲"],["UMBRELLA","Thing ☂️"],["COMPUTER","Thing 💻"],["TREASURE","Thing 💎"],["DRAGON","Fantasy 🐉"],["WIZARD","Fantasy 🧙"],["UNICORN","Fantasy 🦄"]];
function WordGuess({onResult}:{onResult:(r:Result)=>void}){
  const report=useReport(onResult);
  const [[word,cat]]=useState(()=>WORDS[Math.floor(Math.random()*WORDS.length)]);
  const [guessed,setGuessed]=useState<Set<string>>(new Set());
  const wrong=[...guessed].filter(l=>!word.includes(l)).length;
  const won=word.split("").every(l=>guessed.has(l)); const lost=wrong>=6;
  useEffect(()=>{ if(won) report({win:true,value:wrong,lowerBetter:true}); if(lost) report({win:false}); },[won,lost]); // eslint-disable-line
  useEffect(()=>{ const h=(e:KeyboardEvent)=>{ const l=e.key.toUpperCase(); if(/^[A-Z]$/.test(l)) guess(l); };
    window.addEventListener("keydown",h); return ()=>window.removeEventListener("keydown",h); });
  function guess(l:string){ if(won||lost||guessed.has(l)) return; setGuessed(new Set([...guessed,l])); }
  const parts=["😵","🫥","👕","👖","🦶","🦶"];
  return <div>
    <Stats items={[["Category",cat],["Wrong",`${wrong}/6`]]}/>
    {won&&<Banner win text={`🎉 You got it — ${word}!`}/>}
    {lost&&<Banner win={false} text={`💥 Out of guesses! The word was ${word}.`}/>}
    <div className="text-center text-5xl my-2 h-14" aria-label={`${wrong} wrong guesses`}>
      {wrong===0?"🙂":parts.slice(0,wrong).join("")}
      <span className="text-2xl align-middle">{"❤️".repeat(6-wrong)}{"🖤".repeat(wrong)}</span>
    </div>
    <div className="flex flex-wrap justify-center gap-1.5 my-4">
      {word.split("").map((l,i)=><div key={i} className="w-9 h-12 rounded-xl bg-[var(--surface)] border-b-4 flex items-center justify-center text-2xl font-black"
        style={{borderColor:"var(--accent)",color:lost&&!guessed.has(l)?"var(--bad)":"var(--ink)"}}>{guessed.has(l)||lost?l:""}</div>)}
    </div>
    <div className="flex flex-wrap justify-center gap-1.5 max-w-[420px] mx-auto">
      {"ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").map(l=>{ const used=guessed.has(l), good=word.includes(l);
        return <button key={l} disabled={used||won||lost} onClick={()=>guess(l)}
          className="w-10 h-11 rounded-xl font-black border border-[var(--line)]"
          style={{background:used?(good?"rgba(46,230,168,.3)":"rgba(255,93,122,.3)"):"var(--surface2)",opacity:used?.75:1}}>{l}</button>; })}
    </div>
  </div>;
}

/* ---------- 7. Simon ---------- */
function Simon({onResult}:{onResult:(r:Result)=>void}){
  const report=useReport(onResult);
  const pads=[{c:"#22c55e",f:329.63,e:"🟢"},{c:"#ef4444",f:261.63,e:"🔴"},{c:"#eab308",f:392,e:"🟡"},{c:"#3b82f6",f:440,e:"🔵"}];
  const [seq,setSeq]=useState<number[]>([]); const [phase,setPhase]=useState<"idle"|"watch"|"input"|"over">("idle");
  const [flash,setFlash]=useState<number|null>(null); const [inputIdx,setInputIdx]=useState(0);
  const timers=useRef<number[]>([]); const audio=useRef<AudioContext|null>(null);
  useEffect(()=>()=>{ timers.current.forEach(clearTimeout); },[]);
  function beep(i:number){ try{ audio.current=audio.current||new (window.AudioContext||(window as any).webkitAudioContext)();
    const ctx=audio.current,o=ctx.createOscillator(),g=ctx.createGain();
    o.frequency.value=pads[i].f; o.type="sine"; g.gain.setValueAtTime(.18,ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+.35);
    o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime+.36); }catch{} }
  function play(s:number[]){
    setPhase("watch"); setInputIdx(0);
    s.forEach((p,k)=>{ timers.current.push(window.setTimeout(()=>{ setFlash(p); beep(p); },600+k*620));
      timers.current.push(window.setTimeout(()=>setFlash(null),600+k*620+420)); });
    timers.current.push(window.setTimeout(()=>setPhase("input"),600+s.length*620));
  }
  function start(){ const s=[Math.floor(Math.random()*4)]; setSeq(s); play(s); }
  function press(i:number){
    if(phase!=="input") return;
    setFlash(i); beep(i); timers.current.push(window.setTimeout(()=>setFlash(null),250));
    if(i!==seq[inputIdx]){ setPhase("over"); report({win:seq.length>=10,value:seq.length}); return; }
    if(inputIdx+1===seq.length){ const ns=[...seq,Math.floor(Math.random()*4)]; setSeq(ns);
      timers.current.push(window.setTimeout(()=>play(ns),800)); setPhase("watch"); }
    else setInputIdx(inputIdx+1);
  }
  return <div>
    <Stats items={[["Level",seq.length||"—"],["Score",Math.max(0,seq.length-1)],["Turn",phase==="watch"?"👀 Watch":phase==="input"?"👆 Your turn":phase==="over"?"💥 Over":"Ready"]]}/>
    {phase==="over"&&<Banner win={seq.length>=10} text={seq.length>=10?`🏆 Amazing — you reached level ${seq.length}!`:`💥 Wrong pad! You reached level ${seq.length}.`}/>}
    <div className="grid grid-cols-2 gap-3 max-w-[320px] mx-auto">
      {pads.map((p,i)=><button key={i} aria-label={`Pad ${i+1}`} onClick={()=>press(i)}
        className="aspect-square rounded-[2rem] text-4xl flex items-center justify-center border-4 transition-all"
        style={{background:p.c,opacity:flash===i?1:.45,borderColor:flash===i?"#fff":"transparent",transform:flash===i?"scale(1.05)":"scale(1)",boxShadow:flash===i?`0 0 34px ${p.c}`:"none"}}>{p.e}</button>)}
    </div>
    {(phase==="idle"||phase==="over")&&<div className="text-center mt-5">
      <button className={primaryCls} style={{background:"var(--accent)"}} onClick={start}><Play size={18}/> {phase==="over"?"Play again":"Start"}</button></div>}
    <p className="text-center text-sm text-[var(--muted)] mt-3">Reach level 10 to win the crown 👑</p>
  </div>;
}

/* ---------- 8. Hanoi ---------- */
function Hanoi({onResult}:{onResult:(r:Result)=>void}){
  const report=useReport(onResult);
  const [pegs,setPegs]=useState<number[][]>([[4,3,2,1],[],[]]);
  const [sel,setSel]=useState<number|null>(null); const [moves,setMoves]=useState(0); const [msg,setMsg]=useState("");
  const won=pegs[2].length===4;
  useEffect(()=>{ if(won) report({win:true,value:moves,lowerBetter:true}); },[won,moves,report]);
  function tap(p:number){
    if(won) return;
    if(sel===null){ if(pegs[p].length){ setSel(p); setMsg(""); } return; }
    if(sel===p){ setSel(null); return; }
    const disk=pegs[sel][pegs[sel].length-1]; const top=pegs[p][pegs[p].length-1];
    if(top!==undefined&&top<disk){ setMsg("🚫 Can't put a bigger disk on a smaller one!"); setSel(null); return; }
    const np=pegs.map(x=>[...x]); np[sel].pop(); np[p].push(disk);
    setPegs(np); setSel(null); setMoves(m=>m+1); setMsg("");
  }
  const diskColors=["","#ef4444","#f59e0b","#22c55e","#3b82f6"];
  return <div>
    <Stats items={[["Moves",moves],["Perfect",15],["Goal","Peg C 🎯"]]}/>
    {won&&<Banner win text={`🎉 Tower moved in ${moves} moves${moves===15?" — perfect game! ⭐":"!"}`}/>}
    {msg&&<p className="text-center font-bold mb-3" style={{color:"var(--bad)"}}>{msg}</p>}
    <div className="grid grid-cols-3 gap-2 max-w-[420px] mx-auto">
      {pegs.map((peg,p)=><button key={p} aria-label={`Peg ${"ABC"[p]} with ${peg.length} disks`} onClick={()=>tap(p)}
        className="relative h-48 rounded-3xl border-2 flex flex-col-reverse items-center justify-start pb-3 gap-1"
        style={{background:sel===p?"var(--surface2)":"var(--surface)",borderColor:sel===p?"var(--accent)":"var(--line)"}}>
        <span aria-hidden className="absolute left-1/2 -translate-x-1/2 top-4 bottom-3 w-2 rounded-full bg-[var(--line)]"/>
        {peg.map((d,k)=>{ const lifted=sel===p&&k===peg.length-1;
          return <span key={d} className="relative z-10 h-8 rounded-full flex items-center justify-center text-white font-black text-sm transition-transform"
            style={{width:`${34+d*15}%`,background:diskColors[d],transform:lifted?"translateY(-14px)":"none",boxShadow:lifted?"0 8px 16px rgba(0,0,0,.35)":"none"}}>{d}</span>; })}
        <span className="absolute top-1.5 font-black text-[var(--muted)]">{"ABC"[p]}{p===2?" 🎯":""}</span>
      </button>)}
    </div>
    <p className="text-center text-sm text-[var(--muted)] mt-3">Tap a peg to pick up its top disk, tap another to drop it.</p>
  </div>;
}

/* ---------- 9. Lights Out ---------- */
function Lights({onResult}:{onResult:(r:Result)=>void}){
  const report=useReport(onResult);
  const [grid,setGrid]=useState<boolean[]>(()=>{
    for(let attempt=0;attempt<50;attempt++){
      const g=Array(25).fill(false);
      for(let k=0;k<12;k++){ const i=Math.floor(Math.random()*25);
        [i,i-5,i+5,...(i%5>0?[i-1]:[]),...(i%5<4?[i+1]:[])].forEach(j=>{ if(j>=0&&j<25) g[j]=!g[j]; }); }
      if(g.some(Boolean)) return g;
    }
    const g=Array(25).fill(false); g[12]=true; return g;
  });
  const [moves,setMoves]=useState(0);
  const lit=grid.filter(Boolean).length; const won=moves>0&&lit===0;
  useEffect(()=>{ if(won) report({win:true,value:moves,lowerBetter:true}); },[won,moves,report]);
  function tap(i:number){
    if(won) return;
    const g=[...grid];
    [i,i-5,i+5,...(i%5>0?[i-1]:[]),...(i%5<4?[i+1]:[])].forEach(j=>{ if(j>=0&&j<25) g[j]=!g[j]; });
    setGrid(g); setMoves(m=>m+1);
  }
  return <div>
    <Stats items={[["Moves",moves],["Lights on",lit]]}/>
    {won&&<Banner win text={`🎉 All lights out in ${moves} moves!`}/>}
    <div className="grid grid-cols-5 gap-2 max-w-[340px] mx-auto p-3 rounded-3xl bg-[var(--surface)] border border-[var(--line)]">
      {grid.map((on,i)=><button key={i} aria-label={on?"Light on":"Light off"} onClick={()=>tap(i)}
        className="aspect-square rounded-2xl text-2xl flex items-center justify-center transition-all"
        style={{background:on?"radial-gradient(circle,#fde68a,#f59e0b)":"var(--cell)",boxShadow:on?"0 0 18px #f59e0b":"inset 0 2px 6px rgba(0,0,0,.3)"}}>{on?"💡":""}</button>)}
    </div>
    <p className="text-center text-sm text-[var(--muted)] mt-3">Tapping flips that light and its neighbors.</p>
  </div>;
}

/* ---------- 10. Block Drop ---------- */
const PIECES:{shape:number[][];color:string}[]=[
  {shape:[[1,1,1,1]],color:"#22d3ee"},{shape:[[1,1],[1,1]],color:"#facc15"},
  {shape:[[0,1,0],[1,1,1]],color:"#a855f7"},{shape:[[0,1,1],[1,1,0]],color:"#22c55e"},
  {shape:[[1,1,0],[0,1,1]],color:"#ef4444"},{shape:[[1,0,0],[1,1,1]],color:"#3b82f6"},
  {shape:[[0,0,1],[1,1,1]],color:"#f97316"},
];
type BlockState={board:(string|null)[][];piece:{shape:number[][];x:number;y:number;color:string}|null;score:number;lines:number;over:boolean;started:boolean;paused:boolean};
const emptyBoard=()=>Array.from({length:16},()=>Array(10).fill(null));
function spawnPiece(){ const p=PIECES[Math.floor(Math.random()*PIECES.length)];
  return {shape:p.shape.map(r=>[...r]),color:p.color,x:Math.floor((10-p.shape[0].length)/2),y:0}; }
function collides(board:(string|null)[][],shape:number[][],x:number,y:number){
  return shape.some((row,dy)=>row.some((v,dx)=>v&&(x+dx<0||x+dx>=10||y+dy>=16||(y+dy>=0&&board[y+dy][x+dx]))));
}
function lockPiece(s:BlockState):BlockState{
  if(!s.piece) return s;
  const board=s.board.map(r=>[...r]);
  s.piece.shape.forEach((row,dy)=>row.forEach((v,dx)=>{ if(v&&s.piece!.y+dy>=0) board[s.piece!.y+dy][s.piece!.x+dx]=s.piece!.color; }));
  const kept=board.filter(r=>r.some(c=>!c)); const cleared=16-kept.length;
  while(kept.length<16) kept.unshift(Array(10).fill(null));
  const level=Math.floor(s.lines/10)+1;
  const piece=spawnPiece();
  const over=collides(kept,piece.shape,piece.x,piece.y);
  return {...s,board:kept,piece:over?null:piece,lines:s.lines+cleared,score:s.score+[0,100,300,500,800][cleared]*level,over};
}
function Blocks({onResult}:{onResult:(r:Result)=>void}){
  const report=useReport(onResult);
  const [s,setS]=useState<BlockState>({board:emptyBoard(),piece:null,score:0,lines:0,over:false,started:false,paused:false});
  const level=Math.floor(s.lines/10)+1;
  useEffect(()=>{ if(s.over) report({win:false,value:s.score}); },[s.over]); // eslint-disable-line
  const act=useCallback((a:string)=>{
    setS(prev=>{
      if(a==="start") return {board:emptyBoard(),piece:spawnPiece(),score:0,lines:0,over:false,started:true,paused:false};
      if(!prev.started||prev.over||!prev.piece) return prev;
      if(a==="pause") return {...prev,paused:!prev.paused};
      if(prev.paused) return prev;
      const p=prev.piece;
      if(a==="left"&&!collides(prev.board,p.shape,p.x-1,p.y)) return {...prev,piece:{...p,x:p.x-1}};
      if(a==="right"&&!collides(prev.board,p.shape,p.x+1,p.y)) return {...prev,piece:{...p,x:p.x+1}};
      if(a==="down") return collides(prev.board,p.shape,p.x,p.y+1)?lockPiece(prev):{...prev,piece:{...p,y:p.y+1},score:prev.score+1};
      if(a==="tick") return collides(prev.board,p.shape,p.x,p.y+1)?lockPiece(prev):{...prev,piece:{...p,y:p.y+1}};
      if(a==="drop"){ let y=p.y; while(!collides(prev.board,p.shape,p.x,y+1)) y++;
        return lockPiece({...prev,piece:{...p,y},score:prev.score+(y-p.y)*2}); }
      if(a==="rotate"){ const rot=p.shape[0].map((_,i)=>p.shape.map(r=>r[i]).reverse());
        for(const kick of [0,-1,1,-2,2]) if(!collides(prev.board,rot,p.x+kick,p.y)) return {...prev,piece:{...p,shape:rot,x:p.x+kick}}; }
      return prev;
    });
  },[]);
  useEffect(()=>{ if(!s.started||s.over||s.paused) return;
    const t=setInterval(()=>act("tick"),Math.max(120,650-(level-1)*55)); return ()=>clearInterval(t); },[s.started,s.over,s.paused,level,act]);
  useEffect(()=>{ const h=(e:KeyboardEvent)=>{ const m:Record<string,string>={ArrowLeft:"left",ArrowRight:"right",ArrowDown:"down",ArrowUp:"rotate"," ":"drop"};
    if(m[e.key]){ e.preventDefault(); act(m[e.key]); } };
    window.addEventListener("keydown",h); return ()=>window.removeEventListener("keydown",h); },[act]);
  const display=s.board.map(r=>[...r]);
  if(s.piece) s.piece.shape.forEach((row,dy)=>row.forEach((v,dx)=>{ if(v&&s.piece!.y+dy>=0) display[s.piece!.y+dy][s.piece!.x+dx]=s.piece!.color; }));
  return <div>
    <Stats items={[["Score",s.score],["Lines",s.lines],["Level",level]]}/>
    {s.over&&<Banner win={false} text={`🧱 Stacked out! Score ${s.score} · ${s.lines} lines cleared.`}/>}
    <div className="relative max-w-[280px] mx-auto">
      <div className="grid grid-cols-10 gap-[2px] p-2 rounded-3xl bg-[var(--surface)] border border-[var(--line)]">
        {display.flatMap((row,y)=>row.map((c,x)=><div key={`${x}-${y}`} className="aspect-square rounded-[4px]"
          style={{background:c||"var(--cell)",boxShadow:c?"inset 0 -3px 0 rgba(0,0,0,.25)":"none"}}/>))}
      </div>
      {(!s.started||s.paused)&&<div className="absolute inset-0 flex items-center justify-center rounded-3xl" style={{background:"rgba(10,6,30,.55)"}}>
        <button className={primaryCls} style={{background:"var(--accent)"}} onClick={()=>act(s.paused?"pause":"start")}>
          <Play size={18}/> {s.paused?"Resume":"Start dropping"}</button></div>}
    </div>
    <div className="flex justify-center gap-2 mt-4 flex-wrap">
      <button aria-label="Move left" className={btnCls+" !px-4 !py-3 text-xl"} onClick={()=>act("left")}>⬅️</button>
      <button aria-label="Move right" className={btnCls+" !px-4 !py-3 text-xl"} onClick={()=>act("right")}>➡️</button>
      <button aria-label="Move down" className={btnCls+" !px-4 !py-3 text-xl"} onClick={()=>act("down")}>⬇️</button>
      <button aria-label="Rotate" className={btnCls+" !px-4 !py-3 text-xl"} onClick={()=>act("rotate")}>🔄</button>
      <button aria-label="Drop" className={btnCls+" !px-4 !py-3 text-xl"} onClick={()=>act("drop")}>⏬</button>
      {s.started&&!s.over&&<button aria-label={s.paused?"Resume":"Pause"} className={btnCls+" !px-4 !py-3"} onClick={()=>act("pause")}>{s.paused?<Play size={20}/>:<Pause size={20}/>}</button>}
    </div>
    <p className="text-center text-sm text-[var(--muted)] mt-3">Arrows move · ↑ rotates · Space drops. Speed rises each level.</p>
  </div>;
}

/* ---------- App ---------- */
export default function App(){
  const [dark,setDark]=useState(true);
  const [current,setCurrent]=useState<GameId|null>(null);
  const [session,setSession]=useState(0);
  const [progress,setProgress]=useState<Record<string,Progress>>({});
  const [loadError,setLoadError]=useState(false);
  const [saveError,setSaveError]=useState("");
  const recordIds=useRef<Record<string,string>>({});
  const progressRef=useRef<Record<string,Progress>>({});

  useEffect(()=>{ (async()=>{
    try{
      const data=await api("records.list",{collection:"progress"});
      const map:Record<string,Progress>={};
      for(const rec of data.records||[]){
        const v=rec.value as Progress;
        if(v&&v.gameId){ map[v.gameId]={gameId:v.gameId,wins:v.wins||0,plays:v.plays||0,best:v.best??null}; recordIds.current[v.gameId]=rec.id; }
      }
      progressRef.current=map; setProgress(map);
    }catch{ setLoadError(true); }
  })(); },[]);

  const saveResult=useCallback(async(gameId:GameId,r:Result)=>{
    const prev=progressRef.current[gameId]||{gameId,wins:0,plays:0,best:null};
    let best=prev.best;
    if(r.value!==undefined&&(r.win||!r.lowerBetter)){
      if(best===null) best=r.value;
      else best=r.lowerBetter?Math.min(best,r.value):Math.max(best,r.value);
    }
    const next:Progress={gameId,wins:prev.wins+(r.win?1:0),plays:prev.plays+1,best};
    try{
      const id=recordIds.current[gameId];
      if(id){ await api("records.replace",{collection:"progress",id,value:next}); }
      else{
        const rec=await api("records.create",{collection:"progress",value:next,idempotency_key:`${gameId}-${Date.now()}-${Math.random().toString(36).slice(2)}`});
        if(rec&&rec.id) recordIds.current[gameId]=rec.id;
      }
      progressRef.current={...progressRef.current,[gameId]:next};
      setProgress(progressRef.current); setSaveError("");
    }catch{ setSaveError("Progress couldn't be saved right now."); }
  },[]);

  const game=GAMES.find(g=>g.id===current);
  const totalWins=Object.values(progress).reduce((a,p)=>a+p.wins,0);
  const renderGame=()=>{
    if(!current) return null;
    const onResult=(r:Result)=>saveResult(current,r);
    switch(current){
      case "g2048": return <Game2048 onResult={onResult}/>;
      case "memory": return <Memory onResult={onResult}/>;
      case "sudoku": return <Sudoku onResult={onResult}/>;
      case "mines": return <Mines onResult={onResult}/>;
      case "sliding": return <Sliding onResult={onResult}/>;
      case "word": return <WordGuess onResult={onResult}/>;
      case "simon": return <Simon onResult={onResult}/>;
      case "hanoi": return <Hanoi onResult={onResult}/>;
      case "lights": return <Lights onResult={onResult}/>;
      case "blocks": return <Blocks onResult={onResult}/>;
    }
  };

  return (
    <div data-safe-area-inset-root className={dark?"":"arcade-light"}
      style={{boxSizing:"border-box",paddingTop:"var(--safe-area-inset-top)",minHeight:"100dvh",
        background:"linear-gradient(180deg,var(--bg),var(--bg2))",color:"var(--ink)"}}>
      <div className="max-w-3xl mx-auto px-4 pb-10 overflow-x-clip">
        <header className="flex items-center justify-between gap-3 py-4">
          <div className="font-black tracking-wide text-sm uppercase text-[var(--muted)]">👑 Rise2King Puzzle Arcade</div>
          <button className={btnCls+" !px-3 !py-2"} aria-label={dark?"Switch to light mode":"Switch to dark mode"} onClick={()=>setDark(d=>!d)}>
            {dark?<Sun size={18}/>:<Moon size={18}/>} {dark?"Light":"Dark"}
          </button>
        </header>

        {!game ? <>
          <div className="text-center mb-5">
            <div className="text-6xl floaty" aria-hidden>🕹️</div>
            <h1 className="text-[clamp(30px,8vw,46px)] font-black leading-tight">10 Puzzle Games</h1>
            {totalWins>0&&<p className="font-extrabold mt-1" style={{color:"var(--accent)"}}><Trophy size={18} className="inline -mt-1"/> {totalWins} total win{totalWins===1?"":"s"} saved</p>}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {GAMES.map(g=>{ const p=progress[g.id];
              return <button key={g.id} onClick={()=>{setCurrent(g.id);setSession(s=>s+1);}}
                className="text-left rounded-3xl p-4 bg-[var(--surface)] border border-[var(--line)] shadow-lg">
                <span className="w-14 h-14 rounded-2xl flex items-center justify-center text-3xl mb-3" style={{background:g.grad}}>{g.emoji}</span>
                <span className="block font-black text-[clamp(15px,4vw,19px)] leading-tight">{g.name}</span>
                <span className="block text-[13px] text-[var(--muted)] mt-1 leading-snug">{g.desc}</span>
                {p&&(p.wins>0||p.best!==null)&&<span className="block mt-2 text-[12px] font-extrabold" style={{color:"var(--accent)"}}>
                  {p.wins>0?`🏆 ${p.wins} win${p.wins===1?"":"s"}`:""}{p.wins>0&&p.best!==null?" · ":""}{p.best!==null?g.bestLabel(p.best):""}
                </span>}
              </button>; })}
          </div>
          {loadError&&<p className="text-center text-sm text-[var(--muted)] mt-5">Saved progress is unavailable right now — games still play.</p>}
          {saveError&&<p className="text-center text-sm mt-3" style={{color:"var(--bad)"}}>{saveError}</p>}
        </> : <>
          <div className="flex items-center justify-between gap-2 mb-4 flex-wrap">
            <button className={btnCls} onClick={()=>setCurrent(null)}><ArrowLeft size={18}/> All games</button>
            <button className={btnCls} onClick={()=>setSession(s=>s+1)}><RotateCcw size={18}/> Restart</button>
          </div>
          <h1 className="text-center text-[clamp(26px,7vw,38px)] font-black mb-1">{game.emoji} {game.name}</h1>
          <p className="text-center text-[var(--muted)] mb-5">{game.desc}</p>
          <div key={`${current}-${session}`}>{renderGame()}</div>
          {saveError&&<p className="text-center text-sm mt-4" style={{color:"var(--bad)"}}>{saveError}</p>}
        </>}
      </div>
    </div>
  );
}
