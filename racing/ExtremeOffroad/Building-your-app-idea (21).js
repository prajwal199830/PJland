const VEHICLES=[
 {name:"Neon Bike",icon:"🏍️",speed:7,handling:8,unlock:0},
 {name:"Cyber Car",icon:"🏎️",speed:8,handling:7,unlock:0},
 {name:"Hover Racer",icon:"🛸",speed:9,handling:8,unlock:500},
 {name:"Plasma Jet",icon:"🚀",speed:11,handling:6,unlock:1200},
 {name:"Quantum X",icon:"⚡🏎️",speed:13,handling:9,unlock:2500}
];
let s=JSON.parse(localStorage.getItem("neonRush")||"null")||{coins:0,best:0,vehicle:1,sound:true};
const $=id=>document.getElementById(id);
const cv=$("game"),ctx=cv.getContext("2d");
let running=false,paused=false,keys={},frame=0;
let player,obstacles,items,distance,speedKmh,hp,nitro,raceCoins,roadOffset,zone;

function vehicle(){return VEHICLES[s.vehicle]}
function msg(t){$("message").textContent=t}
function beep(f=400){if(!s.sound)return;try{let c=new AudioContext(),o=c.createOscillator(),g=c.createGain();
o.type="square";o.frequency.value=f;o.connect(g);g.connect(c.destination);g.gain.value=.035;o.start();o.stop(c.currentTime+.12)}catch(e){}}
function save(){localStorage.setItem("neonRush",JSON.stringify(s));renderGarage();updateHud()}

function renderGarage(){
 $("coins").textContent=s.coins;$("best").textContent=s.best;
 $("soundBtn").textContent=s.sound?"🔊":"🔇";
 $("vehicles").innerHTML="";
 VEHICLES.forEach((v,i)=>{
  let unlocked=s.best>=v.unlock;
  let b=document.createElement("button");
  b.className="card"+(i===s.vehicle?" selected":"");b.disabled=!unlocked;
  b.innerHTML=`<span>${unlocked?v.icon:"🔒"}</span>${v.name}<small>${unlocked?`Speed ${v.speed} • Handling ${v.handling}`:"Unlock at "+v.unlock+"m best"}</small>`;
  b.onclick=()=>{s.vehicle=i;save();reset();msg("Selected "+v.icon+" "+v.name)};
  $("vehicles").appendChild(b);
 });
}
function reset(){
 player={x:cv.width/2-26,y:cv.height-95,w:52,h:72};
 obstacles=[];items=[];distance=0;hp=100;nitro=50;raceCoins=0;
 roadOffset=0;frame=0;zone="🌃 Neon City";
 updateHud();draw();
}
function updateHud(){
 $("distance").textContent=Math.floor(distance||0);
 $("speed").textContent=Math.floor(speedKmh||0);
 $("hp").textContent=Math.max(0,Math.ceil(hp??100));
 $("raceCoins").textContent=raceCoins||0;
 $("nitro").textContent=Math.floor(nitro??50);
 $("nitroFill").style.width=(nitro??50)+"%";
}
function start(){
 if(running&&paused){paused=false;msg("▶️ Resumed!");return}
 reset();running=true;paused=false;
 msg("🏁 GO! Dodge obstacles, collect coins!");
 beep(880);requestAnimationFrame(loop);
}
function spawn(){
 // Moving obstacles
 if(frame%52===0){
  const icons=["🚧","🚗","🛸","🛢️","🚙"];
  obstacles.push({x:55+Math.random()*(cv.width-150),y:-70,w:48,h:48,
   icon:icons[Math.floor(Math.random()*icons.length)],
   vx:(Math.random()-.5)*2.4}); // moving sideways
 }
 if(frame%38===0){
  let type=Math.random()<.72?"coin":"nitro";
  items.push({x:60+Math.random()*(cv.width-120),y:-40,w:34,h:34,type,
   icon:type==="coin"?"🪙":"⚡"});
 }
}
function loop(){
 if(!running||paused)return;
 frame++;
 let boosting=(keys[" "]||keys["arrowup"]||keys["w"]||keys.nitro)&&nitro>0;
 let baseSpeed=vehicle().speed+distance/900; // gets faster
 let speed=baseSpeed+(boosting?6:0);
 if(boosting)nitro=Math.max(0,nitro-.55);
 else nitro=Math.min(100,nitro+.06);
 speedKmh=speed*22;
 distance+=speed*.55;
 roadOffset=(roadOffset+speed*2)%70;

 // Zones: city -> tunnel -> dangerous track
 zone=distance<600?"🌃 Neon City":distance<1400?"🚇 Neon Tunnel":"🌋 Danger Track";

 // Steering
 let steer=vehicle().handling*.75;
 if(keys["arrowleft"]||keys["a"]||keys.left)player.x-=steer;
 if(keys["arrowright"]||keys["d"]||keys.right)player.x+=steer;
 player.x=Math.max(42,Math.min(cv.width-42-player.w,player.x));

 spawn();
 obstacles.forEach(o=>{o.y+=speed*1.55;o.x+=o.vx;
  if(o.x<48||o.x>cv.width-95)o.vx*=-1;});
 items.forEach(i=>i.y+=speed*1.55);

 // Collisions
 obstacles=obstacles.filter(o=>{
  if(hit(player,o)){hp-=24;nitro=Math.max(0,nitro-15);effectCrash();return false}
  return o.y<cv.height+80;
 });
 items=items.filter(i=>{
  if(hit(player,i)){
   if(i.type==="coin"){raceCoins+=10;beep(950)}else{nitro=Math.min(100,nitro+35);beep(700);msg("⚡ Nitro +35!")}
   return false;
  }
  return i.y<cv.height+60;
 });

 if(hp<=0)return gameOver();
 updateHud();draw();
 requestAnimationFrame(loop);
}
function hit(a,b){return a.x<b.x+b.w-8&&a.x+a.w>b.x+8&&a.y<b.y+b.h-8&&a.y+a.h>b.y+8}
function effectCrash(){msg("💥 CRASH! Hull -24%");beep(90);
 if(navigator.vibrate)navigator.vibrate(120)}
function gameOver(){
 running=false;speedKmh=0;
 let earned=raceCoins+Math.floor(distance/20);
 s.coins+=earned;
 let newBest=distance>s.best;
 if(newBest)s.best=Math.floor(distance);
 let unlocked=VEHICLES.filter(v=>v.unlock>0&&s.best>=v.unlock).pop();
 msg(`💀 Race over! ${Math.floor(distance)}m • +${earned} 🪙 coins${newBest?" • 🏆 NEW BEST!":""}${unlocked?" • Unlocked check garage!":""}`);
 beep(140);save();draw();
}
function draw(){
 // Background by zone
 ctx.fillStyle=zone.includes("Tunnel")?"#0a0a18":zone.includes("Danger")?"#1a0505":"#070722";
 ctx.fillRect(0,0,cv.width,cv.height);
 ctx.font="30px Arial";ctx.textAlign="center";
 ctx.fillText(zone,cv.width/2,36);
 // Side neon buildings / tunnel lights
 ctx.font="34px Arial";
 for(let y=-40;y<cv.height;y+=86){
  let yy=y+ (roadOffset*1.2)%86;
  ctx.fillText(zone.includes("Tunnel")?"💡":"🏙️",20,yy);
  ctx.fillText(zone.includes("Tunnel")?"💡":"🌃",cv.width-20,yy);
 }
 // Road
 ctx.fillStyle="#151528";ctx.fillRect(42,0,cv.width-84,cv.height);
 ctx.fillStyle="#ff40ff";ctx.fillRect(42,0,5,cv.height);ctx.fillRect(cv.width-47,0,5,cv.height);
 ctx.fillStyle="#00e5ff";ctx.fillRect(52,0,3,cv.height);ctx.fillRect(cv.width-55,0,3,cv.height);
 // Lane lines
 ctx.fillStyle="#fff";
 [cv.width/3,cv.width*2/3].forEach(x=>{
  for(let y=-70;y<cv.height;y+=70)ctx.fillRect(x-3,y+roadOffset,6,38);
 });
 // Items & obstacles
 ctx.font="38px Arial";
 items.forEach(i=>ctx.fillText(i.icon,i.x+i.w/2,i.y+34));
 ctx.font="46px Arial";
 obstacles.forEach(o=>ctx.fillText(o.icon,o.x+o.w/2,o.y+42));
 // Nitro flame
 let boosting=running&&(keys[" "]||keys["arrowup"]||keys.nitro)&&nitro>0;
 if(boosting){ctx.font="42px Arial";ctx.fillText("🔥",player.x+player.w/2,player.y+player.h+28)}
 // Player
 ctx.font="58px Arial";
 ctx.fillText(vehicle().icon,player.x+player.w/2,player.y+56);
 if(!running){
  ctx.fillStyle="#000a";ctx.fillRect(0,cv.height/2-55,cv.width,110);
  ctx.fillStyle="#ffca28";ctx.font="bold 30px Arial";
  ctx.fillText("🏎️ NEON RUSH",cv.width/2,cv.height/2-8);
  ctx.fillStyle="#fff";ctx.font="18px Arial";
  ctx.fillText("Press START RACE",cv.width/2,cv.height/2+28);
 }
}
// Controls
document.addEventListener("keydown",e=>{
 keys[e.key.toLowerCase()]=true;
 if([" ","arrowup","arrowleft","arrowright"].includes(e.key.toLowerCase()))e.preventDefault();
});
document.addEventListener("keyup",e=>keys[e.key.toLowerCase()]=false);
function hold(id,key){
 let b=$(id);
 b.addEventListener("pointerdown",e=>{e.preventDefault();keys[key]=true});
 ["pointerup","pointerleave","pointercancel"].forEach(ev=>b.addEventListener(ev,()=>keys[key]=false));
}
hold("leftBtn","left");hold("rightBtn","right");hold("nitroBtn","nitro");
// Swipe steering
let touchX=null;
cv.addEventListener("touchstart",e=>touchX=e.touches[0].clientX,{passive:true});
cv.addEventListener("touchmove",e=>{
 if(touchX===null||!running)return;
 let x=e.touches[0].clientX;
 player.x+=(x-touchX)*1.4;touchX=x;
 player.x=Math.max(42,Math.min(cv.width-42-player.w,player.x));
},{passive:true});

$("startBtn").onclick=start;
$("pauseBtn").onclick=()=>{
 if(!running)return;paused=!paused;
 msg(paused?"⏸️ Paused. Press START to resume.":"▶️ Resumed!");
 if(!paused)requestAnimationFrame(loop);
};
$("soundBtn").onclick=()=>{s.sound=!s.sound;save()};
renderGarage();reset();