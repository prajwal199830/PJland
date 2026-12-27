const CHARACTERS=[
 {name:"Turbo Tom",icon:"😎🏎️",speed:8,handling:7},
 {name:"Princess Pop",icon:"👸🏎️",speed:7,handling:9},
 {name:"Robot Rex",icon:"🤖🏎️",speed:9,handling:6},
 {name:"Panda Pip",icon:"🐼🏎️",speed:7,handling:8},
 {name:"Dragon Dash",icon:"🐲🏎️",speed:10,handling:6},
 {name:"Cat Comet",icon:"🐱🏎️",speed:8,handling:10}
];
const TRACKS=[
 {name:"🌈 Rainbow Circuit",bg:"#66bb6a",road:"#78909c"},
 {name:"🏖️ Beach Circuit",bg:"#ffe082",road:"#a1887f"},
 {name:"🌋 Volcano Circuit",bg:"#4e342e",road:"#616161"}
];
const RIVALS=[
 {name:"Rival Ruby",icon:"🦊🏎️",base:6.2},
 {name:"Rival Bruno",icon:"🐻🏎️",base:6.5},
 {name:"Rival Zara",icon:"🦄🏎️",base:6.8}
];
let s=JSON.parse(localStorage.getItem("turboKart")||"null")||
 {coins:0,cup:1,race:1,points:0,character:0,sound:true,
  rivalPoints:[0,0,0]};
const $=id=>document.getElementById(id);
const cv=$("game"),ctx=cv.getContext("2d");
const LANES=[82,165,248,331];
let running=false,paused=false,keys={},frame=0;
let player,rivals,boxes,traps,coinsArr,progress,lap,speed,roadOffset;
let powerUp=null,boostTimer=0,shieldTimer=0,spinTimer=0,raceCoins=0,finished=false;

function character(){return CHARACTERS[s.character]}
function track(){return TRACKS[(s.race-1)%3]}
function msg(t){$("message").textContent=t}
function beep(f=500){if(!s.sound)return;try{let c=new AudioContext(),o=c.createOscillator(),g=c.createGain();
o.type="square";o.frequency.value=f;o.connect(g);g.connect(c.destination);g.gain.value=.035;o.start();o.stop(c.currentTime+.12)}catch(e){}}
function save(){localStorage.setItem("turboKart",JSON.stringify(s));renderCharacters();updateHud()}

function renderCharacters(){
 $("coins").textContent=s.coins;$("cup").textContent=s.cup;$("race").textContent=s.race;
 $("points").textContent=s.points;$("soundBtn").textContent=s.sound?"🔊":"🔇";
 $("characters").innerHTML="";
 CHARACTERS.forEach((c,i)=>{
  let b=document.createElement("button");
  b.className="card"+(i===s.character?" selected":"");
  b.innerHTML=`<span>${c.icon}</span>${c.name}<small>Speed ${c.speed}<br>Handling ${c.handling}</small>`;
  b.onclick=()=>{s.character=i;save();reset();msg("Selected "+c.icon+" "+c.name)};
  $("characters").appendChild(b);
 });
 let rows=[{name:"You ("+character().name+")",pts:s.points},
  ...RIVALS.map((r,i)=>({name:r.icon+" "+r.name,pts:s.rivalPoints[i]}))];
 rows.sort((a,b)=>b.pts-a.pts);
 $("standings").innerHTML=rows.map((r,i)=>`${["🥇","🥈","🥉","4️⃣"][i]} ${r.name} — ${r.pts} pts`).join("<br>")+
  `<br><small>Current track: ${track().name} • Cup ${s.cup}, Race ${s.race}/3</small>`;
}
function reset(){
 player={x:LANES[1]-26,y:cv.height-105,w:52,h:72};
 rivals=RIVALS.map((r,i)=>({...r,lane:i===1?3:i,x:LANES[i===1?3:i]-26,
  y:cv.height-190-i*55,progress:40+i*35,spin:0}));
 boxes=[];traps=[];coinsArr=[];
 progress=0;lap=1;speed=0;roadOffset=0;frame=0;
 powerUp=null;boostTimer=shieldTimer=spinTimer=0;raceCoins=0;finished=false;
 updateHud();draw();
}
function position(){
 let ahead=rivals.filter(r=>r.progress>progress).length;
 return ahead+1;
}
function updateHud(){
 $("lap").textContent=Math.min(3,lap||1);
 $("position").textContent=position();
 $("speed").textContent=Math.floor((speed||0)*16);
 $("power").textContent=powerUp?powerUp.icon+" "+powerUp.name:"None";
 $("shield").textContent=shieldTimer>0?"🛡️ ON":"OFF";
}
function start(){
 if(running&&paused){paused=false;msg("▶️ Resumed!");requestAnimationFrame(loop);return}
 reset();running=true;paused=false;
 msg("🏁 GO! "+track().name+" — 3 laps!");
 beep(880);requestAnimationFrame(loop);
}
function spawn(){
 if(frame%85===0){
  let lane=Math.floor(Math.random()*4);
  boxes.push({x:LANES[lane]-19,y:-45,w:38,h:38,icon:"🎁"});
 }
 if(frame%64===0){
  let lane=Math.floor(Math.random()*4);
  let shortcut=Math.random()<.14;
  traps.push({x:LANES[lane]-19,y:-45,w:38,h:38,
   icon:shortcut?"🌈":Math.random()<.6?"🍌":"🛢️",shortcut});
 }
 if(frame%46===0){
  let lane=Math.floor(Math.random()*4);
  coinsArr.push({x:LANES[lane]-16,y:-40,w:32,h:32,icon:"🪙"});
 }
}
function loop(){
 if(!running||paused)return;
 frame++;
 let gas=keys["arrowup"]||keys["w"]||keys.gas;
 let top=character().speed+(boostTimer>0?5:0);
 if(spinTimer>0){spinTimer--;speed=Math.max(1,speed-.25)}
 else if(gas)speed=Math.min(top,speed+.09);
 else speed=Math.max(3.5,speed-.05);
 if(boostTimer>0)boostTimer--;
 if(shieldTimer>0)shieldTimer--;

 progress+=speed*.62;
 let newLap=Math.floor(progress/900)+1;
 if(newLap!==lap&&newLap<=3){lap=newLap;msg("🏁 Lap "+lap+"/3!");beep(760)}
 if(progress>=2700&&!finished)return finishRace();

 roadOffset=(roadOffset+speed*2.2)%72;
 let steer=2.6+character().handling*.55;
 if(spinTimer<=0){
  if(keys["arrowleft"]||keys["a"]||keys.left)player.x-=steer;
  if(keys["arrowright"]||keys["d"]||keys.right)player.x+=steer;
 }
 player.x=Math.max(38,Math.min(cv.width-38-player.w,player.x));

 // Rivals race ahead/behind based on progress difference
 rivals.forEach((r,i)=>{
  let rubberBand=(progress-r.progress)*.0012; // keep race close
  let rSpeed=r.base+s.cup*.35+Math.sin(frame*.02+i)*.5+rubberBand;
  if(r.spin>0){r.spin--;rSpeed=1.5}
  r.progress+=rSpeed*.62;
  if(frame%110===i*30)r.lane=Math.max(0,Math.min(3,r.lane+(Math.random()<.5?-1:1)));
  r.x+=(LANES[r.lane]-26-r.x)*.04;
  r.y=cv.height-105-(r.progress-progress)*2.2;
 });
 spawn();
 boxes.forEach(b=>b.y+=speed*1.5);
 traps.forEach(t=>t.y+=speed*1.5);
 coinsArr.forEach(c=>c.y+=speed*1.5);

 boxes=boxes.filter(b=>{
  if(hit(player,b)&&!powerUp){
   const powers=[
    {name:"Boost",icon:"🚀"},{name:"Shield",icon:"🛡️"},
    {name:"Banana",icon:"🍌"},{name:"Star",icon:"⭐"}];
   powerUp=powers[Math.floor(Math.random()*powers.length)];
   msg("🎁 Got "+powerUp.icon+" "+powerUp.name+"! Press SPACE / USE");
   beep(950);return false;
  }
  return b.y<cv.height+60;
 });
 traps=traps.filter(t=>{
  if(hit(player,t)){
   if(t.shortcut){
    progress+=260;boostTimer=90;
    msg("🌈 SECRET SHORTCUT! Big jump ahead + boost!");beep(1100);
   }else if(shieldTimer>0){
    shieldTimer=0;msg("🛡️ Shield blocked the trap!");beep(700);
   }else{
    spinTimer=75;msg(t.icon+" Trap! You spin out!");beep(120);
    if(navigator.vibrate)navigator.vibrate(120);
   }
   return false;
  }
  return t.y<cv.height+60;
 });
 coinsArr=coinsArr.filter(c=>{
  if(hit(player,c)){raceCoins+=10;beep(1000);return false}
  return c.y<cv.height+60;
 });

 updateHud();draw();
 requestAnimationFrame(loop);
}
function hit(a,b){return a.x<b.x+b.w-8&&a.x+a.w>b.x+8&&a.y<b.y+b.h-8&&a.y+a.h>b.y+8}
function usePower(){
 if(!running||!powerUp)return;
 if(powerUp.name==="Boost"){boostTimer=130;msg("🚀 SPEED BOOST!")}
 if(powerUp.name==="Shield"){shieldTimer=420;msg("🛡️ Shield ON! Traps blocked.")}
 if(powerUp.name==="Star"){boostTimer=170;shieldTimer=300;msg("⭐ STAR POWER! Boost + Shield!")}
 if(powerUp.name==="Banana"){
  // Drop banana: nearest rival ahead spins
  let ahead=rivals.filter(r=>r.progress>progress).sort((a,b)=>a.progress-b.progress)[0];
  if(ahead){ahead.spin=110;msg("🍌 Banana hit "+ahead.name+"!")}
  else msg("🍌 Banana dropped behind you!");
 }
 beep(820);powerUp=null;updateHud();
}
function finishRace(){
 finished=true;running=false;
 let pos=position();
 let pts=[10,7,4,2][pos-1];
 s.points+=pts;
 // Rival points by their order
 let order=[...rivals].sort((a,b)=>b.progress-a.progress);
 order.forEach((r,i)=>{
  let idx=RIVALS.findIndex(x=>x.name===r.name);
  let rivalPos=i+1+(r.progress>progress?0:1);
  s.rivalPoints[idx]+=[10,7,4,2][Math.min(3,rivalPos-1)];
 });
 let earned=raceCoins+pts*8;s.coins+=earned;
 let cupDone=s.race>=3;
 if(cupDone){
  let champion=s.points>=Math.max(...s.rivalPoints);
  msg(`${["🥇","🥈","🥉","4️⃣"][pos-1]} Finished P${pos}! +${pts} pts, +${earned} 🪙. `+
   (champion?"🏆 CHAMPIONSHIP CUP WON! Next cup harder!":"Cup over. Try again for trophy!"));
  s.cup++;s.race=1;s.points=0;s.rivalPoints=[0,0,0];
 }else{
  msg(`${["🥇","🥈","🥉","4️⃣"][pos-1]} Finished P${pos}! +${pts} pts, +${earned} 🪙. Next race: ${TRACKS[s.race].name}`);
  s.race++;
 }
 beep(980);save();draw();
}
function draw(){
 ctx.fillStyle=track().bg;ctx.fillRect(0,0,cv.width,cv.height);
 ctx.font="34px Arial";ctx.textAlign="center";
 for(let y=-40;y<cv.height;y+=92){
  let yy=y+(roadOffset*1.1)%92;
  ctx.fillText(s.race===2?"🌴":s.race===3?"🌋":"🌈",19,yy);
  ctx.fillText(s.race===2?"🏖️":s.race===3?"🔥":"🎈",cv.width-19,yy);
 }
 ctx.fillStyle=track().road;ctx.fillRect(38,0,cv.width-76,cv.height);
 // Rainbow borders
 ["#f44336","#ff9800","#ffeb3b","#4caf50","#2196f3"].forEach((c,i)=>{
  ctx.fillStyle=c;
  for(let y=-40;y<cv.height;y+=40){
   ctx.fillRect(38,y+roadOffset%40+i*0,6,20);
   ctx.fillRect(cv.width-44,y+roadOffset%40,6,20);
  }
 });
 ctx.fillStyle="#fff";
 [124,207,290].forEach(x=>{
  for(let y=-72;y<cv.height;y+=72)ctx.fillRect(x,y+roadOffset,5,40);
 });
 ctx.font="bold 18px Arial";ctx.fillStyle="#fff";
 ctx.fillText(track().name,cv.width/2,28);

 ctx.font="32px Arial";
 coinsArr.forEach(c=>ctx.fillText(c.icon,c.x+16,c.y+28));
 ctx.font="38px Arial";
 boxes.forEach(b=>ctx.fillText(b.icon,b.x+19,b.y+34));
 traps.forEach(t=>ctx.fillText(t.icon,t.x+19,t.y+34));

 // Rivals
 ctx.font="48px Arial";
 rivals.forEach(r=>{
  if(r.y>-80&&r.y<cv.height+40)
   ctx.fillText(r.spin>0?"💫":r.icon,r.x+26,r.y+50);
 });
 // Player
 if(shieldTimer>0){ctx.font="72px Arial";ctx.fillText("🫧",player.x+26,player.y+58)}
 if(boostTimer>0){ctx.font="36px Arial";ctx.fillText("🔥",player.x+26,player.y+player.h+22)}
 ctx.font="52px Arial";
 ctx.fillText(spinTimer>0?"💫🏎️":character().icon,player.x+26,player.y+56);

 if(!running){
  ctx.fillStyle="#000a";ctx.fillRect(0,cv.height/2-55,cv.width,110);
  ctx.fillStyle="#ffeb3b";ctx.font="bold 30px Arial";
  ctx.fillText("🏎️ TURBO KART",cv.width/2,cv.height/2-8);
  ctx.fillStyle="#fff";ctx.font="18px Arial";
  ctx.fillText("Press START RACE",cv.width/2,cv.height/2+28);
 }
}
document.addEventListener("keydown",e=>{
 keys[e.key.toLowerCase()]=true;
 if(e.key.startsWith("Arrow")||e.key===" ")e.preventDefault();
 if(e.key===" ")usePower();
});
document.addEventListener("keyup",e=>keys[e.key.toLowerCase()]=false);
function hold(id,key){
 let b=$(id);
 b.addEventListener("pointerdown",e=>{e.preventDefault();keys[key]=true});
 ["pointerup","pointerleave","pointercancel"].forEach(ev=>b.addEventListener(ev,()=>keys[key]=false));
}
hold("leftBtn","left");hold("rightBtn","right");hold("gasBtn","gas");
$("powerBtn").onclick=usePower;
let touchX=null;
cv.addEventListener("touchstart",e=>touchX=e.touches[0].clientX,{passive:true});
cv.addEventListener("touchmove",e=>{
 if(touchX===null||!running)return;
 let x=e.touches[0].clientX;
 player.x+=(x-touchX)*1.5;touchX=x;
 player.x=Math.max(38,Math.min(cv.width-38-player.w,player.x));
},{passive:true});

$("startBtn").onclick=start;
$("pauseBtn").onclick=()=>{
 if(!running)return;paused=!paused;
 msg(paused?"⏸️ Paused. Press START to resume.":"▶️ Resumed!");
 if(!paused)requestAnimationFrame(loop);
};
$("soundBtn").onclick=()=>{s.sound=!s.sound;save()};
renderCharacters();reset();