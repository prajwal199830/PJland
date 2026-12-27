const STAGES=[
 {name:"Dune Sprint",icon:"🏜️",distance:3600,time:55,unlock:0},
 {name:"Canyon Run",icon:"🏜️🪨",distance:5200,time:70,unlock:1},
 {name:"Sandstorm Valley",icon:"🌪️🏜️",distance:7000,time:85,unlock:2}
];
let s=JSON.parse(localStorage.getItem("desertRally")||"null")||
 {coins:0,best:null,stage:0,unlocked:0,sound:true};
const $=id=>document.getElementById(id);
const cv=$("game"),ctx=cv.getContext("2d");
let running=false,paused=false,keys={},frame=0,lastTime=0;
let player,obstacles,coinsArr,distance,speed,hp,raceCoins,roadOffset,curve;
let elapsed,timeLeft,checkpoint,driftScore,drifting,weather,weatherTimer,wind;

function stage(){return STAGES[s.stage]}
function msg(t){$("message").textContent=t}
function beep(f=400){if(!s.sound)return;try{let c=new AudioContext(),o=c.createOscillator(),g=c.createGain();
o.type="sawtooth";o.frequency.value=f;o.connect(g);g.connect(c.destination);g.gain.value=.03;o.start();o.stop(c.currentTime+.12)}catch(e){}}
function save(){localStorage.setItem("desertRally",JSON.stringify(s));renderStages();updateHud()}

function renderStages(){
 $("coins").textContent=s.coins;
 $("best").textContent=s.best?s.best.toFixed(1)+"s":"--";
 $("soundBtn").textContent=s.sound?"🔊":"🔇";
 $("stages").innerHTML="";
 STAGES.forEach((st,i)=>{
  let unlocked=s.unlocked>=st.unlock;
  let b=document.createElement("button");
  b.className="card"+(i===s.stage?" selected":"");b.disabled=!unlocked;
  b.innerHTML=`<span>${unlocked?st.icon:"🔒"}</span>${st.name}<small>${unlocked?st.distance+"m • "+st.time+"s trial":"Finish previous stage"}</small>`;
  b.onclick=()=>{s.stage=i;save();reset();msg("Stage: "+st.icon+" "+st.name)};
  $("stages").appendChild(b);
 });
}
function reset(){
 player={x:cv.width/2-26,y:cv.height-105,w:52,h:76,angle:0};
 obstacles=[];coinsArr=[];distance=0;speed=0;hp=100;raceCoins=0;
 roadOffset=0;curve=0;frame=0;elapsed=0;timeLeft=stage().time;
 checkpoint=0;driftScore=0;drifting=false;
 weather="clear";weatherTimer=420;wind=0;
 updateHud();draw();
}
function updateHud(){
 $("time").textContent=(elapsed||0).toFixed(1);
 $("checkpoint").textContent=checkpoint||0;
 $("speed").textContent=Math.floor((speed||0)*17);
 $("hp").textContent=Math.max(0,Math.ceil(hp??100));
 $("timeLeft").textContent=Math.max(0,timeLeft??stage().time).toFixed(0);
 $("driftScore").textContent=Math.floor(driftScore||0);
 $("weather").textContent=
  weather==="sandstorm"?"🌪️ SANDSTORM!":
  weather==="windy"?"💨 Windy":"☀️ Clear";
}
function start(){
 if(running&&paused){paused=false;lastTime=performance.now();msg("▶️ Resumed!");requestAnimationFrame(loop);return}
 reset();running=true;paused=false;lastTime=performance.now();
 msg("🏁 GO! "+stage().name+" — reach checkpoints for +time!");
 beep(880);requestAnimationFrame(loop);
}
function spawn(){
 if(frame%58===0){
  const icons=["🪨","🌵","🛢️","🦂","🐪"];
  obstacles.push({x:62+Math.random()*(cv.width-165),y:-60,w:44,h:44,
   icon:icons[Math.floor(Math.random()*icons.length)]});
 }
 if(frame%44===0){
  coinsArr.push({x:66+Math.random()*(cv.width-132),y:-40,w:32,h:32,icon:"🪙"});
 }
}
function loop(now){
 if(!running||paused)return;
 let dt=Math.min(.05,(now-lastTime)/1000);lastTime=now;
 frame++;elapsed+=dt;timeLeft-=dt;
 if(timeLeft<=0)return gameOver(false,"⏰ Time up!");

 // Dynamic weather changes
 weatherTimer--;
 if(weatherTimer<=0){
  weatherTimer=360+Math.random()*360;
  let r=Math.random()+(s.stage*.12); // later stages stormier
  weather=r>.78?"sandstorm":r>.48?"windy":"clear";
  wind=weather==="clear"?0:(Math.random()<.5?-1:1)*(weather==="sandstorm"?2.2:1.1);
  msg(weather==="sandstorm"?"🌪️ SANDSTORM! Low visibility, wind pushing car!":
      weather==="windy"?"💨 Wind picking up!":"☀️ Weather clear!");
  beep(weather==="sandstorm"?160:520);
 }

 let gas=keys["arrowup"]||keys["w"]||keys.gas;
 let brake=keys["arrowdown"]||keys["s"]||keys.brake;
 drifting=(keys["shift"]||keys[" "]||keys.drift)&&speed>5&&
  (keys["arrowleft"]||keys["arrowright"]||keys["a"]||keys["d"]||keys.left||keys.right);

 if(gas)speed=Math.min(11,speed+.08);
 else if(brake)speed=Math.max(0,speed-.22);
 else speed=Math.max(3.2,speed-.035);
 if(drifting){speed=Math.max(4,speed-.045);driftScore+=speed*.55}

 // Changing terrain: road curves, curve pushes car outward
 curve=Math.sin(distance*.0022)*1.7+Math.sin(distance*.0007)*1.2;
 distance+=speed*.72;
 roadOffset=(roadOffset+speed*2.2)%72;

 let steer=(drifting?6.2:4.1);
 player.angle=0;
 if(keys["arrowleft"]||keys["a"]||keys.left){player.x-=steer;player.angle=drifting?-.55:-.22}
 if(keys["arrowright"]||keys["d"]||keys.right){player.x+=steer;player.angle=drifting?.55:.22}
 player.x+=curve*speed*.14; // centrifugal push in curves
 player.x+=wind*(weather==="sandstorm"?1:.6);
 // Off-road sand slows + damages slightly
 if(player.x<42||player.x>cv.width-42-player.w){
  speed=Math.max(2.5,speed-.08);
  if(frame%45===0)msg("🏜️ Deep sand! Get back on track!");
 }
 player.x=Math.max(14,Math.min(cv.width-14-player.w,player.x));

 // Rally checkpoints every 1/8 distance
 let nextCheckpoint=(checkpoint+1)*stage().distance/8;
 if(distance>=nextCheckpoint&&checkpoint<8){
  checkpoint++;timeLeft+=9;raceCoins+=25;
  msg(`🚩 CHECKPOINT ${checkpoint}/8! +9s, +25 🪙`);beep(980);
 }
 if(distance>=stage().distance)return finish();

 spawn();
 obstacles.forEach(o=>{o.y+=speed*1.55;o.x-=curve*1.1});
 coinsArr.forEach(c=>c.y+=speed*1.55);
 obstacles=obstacles.filter(o=>{
  if(hit(player,o)){
   if(drifting&&Math.random()<.4){msg("🌀 Drift dodged obstacle! +score");driftScore+=40;return false}
   hp-=22;speed=Math.max(2,speed-3.2);
   msg("💥 Hit "+o.icon+"! Brake before obstacles!");beep(90);
   if(navigator.vibrate)navigator.vibrate(120);
   return false;
  }
  return o.y<cv.height+70;
 });
 coinsArr=coinsArr.filter(c=>{
  if(hit(player,c)){raceCoins+=10;beep(1000);return false}
  return c.y<cv.height+60;
 });
 if(hp<=0)return gameOver(false,"💀 Car wrecked in desert!");

 updateHud();draw();
 requestAnimationFrame(loop);
}
function hit(a,b){return a.x<b.x+b.w-9&&a.x+a.w>b.x+9&&a.y<b.y+b.h-9&&a.y+a.h>b.y+9}
function finish(){
 running=false;
 let driftBonus=Math.floor(driftScore/8);
 let earned=raceCoins+driftBonus+Math.floor(timeLeft)*3;
 s.coins+=earned;
 let newBest=!s.best||elapsed<s.best;
 if(newBest)s.best=elapsed;
 if(s.stage<2)s.unlocked=Math.max(s.unlocked,s.stage+1);
 msg(`🏆 FINISH ${elapsed.toFixed(1)}s! Drift bonus ${driftBonus} 🪙, total +${earned} 🪙${newBest?" • ⏱️ NEW BEST TIME!":""}${s.stage<2?" • 🔓 Next stage unlocked!":""}`);
 beep(1100);save();draw();
}
function gameOver(won,reason){
 running=false;
 let earned=raceCoins+Math.floor(driftScore/10);
 s.coins+=earned;
 msg(`${reason} Distance ${Math.floor(distance)}m, checkpoint ${checkpoint}/8, +${earned} 🪙`);
 beep(130);save();draw();
}
function draw(){
 // Desert
 ctx.fillStyle=weather==="sandstorm"?"#d9a45b":"#edc27a";
 ctx.fillRect(0,0,cv.width,cv.height);
 ctx.font="36px Arial";ctx.textAlign="center";
 ctx.fillText(weather==="sandstorm"?"🌪️":"☀️",cv.width-42,44);
 ctx.font="44px Arial";
 for(let y=-40;y<cv.height;y+=104){
  let yy=y+(roadOffset*.9)%104;
  ctx.fillText("🌵",22,yy);ctx.fillText("🏜️",cv.width-24,yy+40);
 }
 // Curving dirt track
 ctx.fillStyle="#b07a3f";
 ctx.beginPath();
 for(let y=0;y<=cv.height;y+=16){
  let bend=Math.sin((distance+(cv.height-y))*.0022)*34;
  ctx.lineTo(58+bend,y);
 }
 for(let y=cv.height;y>=0;y-=16){
  let bend=Math.sin((distance+(cv.height-y))*.0022)*34;
  ctx.lineTo(cv.width-58+bend,y);
 }
 ctx.closePath();ctx.fill();
 // Track edges + center dashes
 ctx.fillStyle="#fff3e0";
 for(let y=-72;y<cv.height;y+=72){
  let bend=Math.sin((distance+(cv.height-y))*.0022)*34;
  ctx.fillRect(cv.width/2+bend-3,y+roadOffset,6,38);
 }
 // Next checkpoint banner
 let cpDist=(checkpoint+1)*stage().distance/8-distance;
 if(running&&cpDist<420&&checkpoint<8){
  let y=cv.height-105-cpDist*1.25;
  ctx.font="bold 24px Arial";ctx.fillStyle="#b71c1c";
  ctx.fillText("🚩 CHECKPOINT 🚩",cv.width/2,y);
  ctx.fillRect(58,y+8,cv.width-116,5);
 }
 ctx.font="32px Arial";
 coinsArr.forEach(c=>ctx.fillText(c.icon,c.x+16,c.y+28));
 ctx.font="42px Arial";
 obstacles.forEach(o=>ctx.fillText(o.icon,o.x+22,o.y+38));

 // Drift smoke
 if(drifting){ctx.font="36px Arial";ctx.fillText("💨💨",player.x+26,player.y+player.h+18)}
 // Player rally car with drift angle
 ctx.save();
 ctx.translate(player.x+26,player.y+38);ctx.rotate(player.angle||0);
 ctx.font="56px Arial";ctx.fillText("🚙",0,20);
 ctx.restore();

 // Sandstorm overlay: low visibility
 if(weather==="sandstorm"){
  ctx.fillStyle="rgba(217,164,91,.55)";ctx.fillRect(0,0,cv.width,cv.height);
  ctx.font="28px Arial";
  for(let i=0;i<14;i++){
   let x=((frame*9+i*73)%(cv.width+80))-40;
   let y=(i*47+frame*3)%cv.height;
   ctx.fillText("〰️",x,y);
  }
  ctx.fillStyle="#5d3500";ctx.font="bold 22px Arial";
  ctx.fillText("🌪️ SANDSTORM",cv.width/2,34);
 }
 if(!running){
  ctx.fillStyle="#000a";ctx.fillRect(0,cv.height/2-55,cv.width,110);
  ctx.fillStyle="#ffca28";ctx.font="bold 29px Arial";
  ctx.fillText("🏜️ DESERT RALLY",cv.width/2,cv.height/2-8);
  ctx.fillStyle="#fff";ctx.font="18px Arial";
  ctx.fillText("Press START RALLY",cv.width/2,cv.height/2+28);
 }
}
document.addEventListener("keydown",e=>{
 keys[e.key.toLowerCase()]=true;
 if(e.key.startsWith("Arrow")||e.key===" ")e.preventDefault();
});
document.addEventListener("keyup",e=>keys[e.key.toLowerCase()]=false);
function hold(id,key){
 let b=$(id);
 b.addEventListener("pointerdown",e=>{e.preventDefault();keys[key]=true});
 ["pointerup","pointerleave","pointercancel"].forEach(ev=>b.addEventListener(ev,()=>keys[key]=false));
}
hold("leftBtn","left");hold("rightBtn","right");
hold("gasBtn","gas");hold("brakeBtn","brake");hold("driftBtn","drift");
let touchX=null;
cv.addEventListener("touchstart",e=>touchX=e.touches[0].clientX,{passive:true});
cv.addEventListener("touchmove",e=>{
 if(touchX===null||!running)return;
 let x=e.touches[0].clientX;
 player.x+=(x-touchX)*1.5;touchX=x;
 player.x=Math.max(14,Math.min(cv.width-14-player.w,player.x));
},{passive:true});

$("startBtn").onclick=start;
$("pauseBtn").onclick=()=>{
 if(!running)return;paused=!paused;
 msg(paused?"⏸️ Paused. Press START to resume.":"▶️ Resumed!");
 if(!paused){lastTime=performance.now();requestAnimationFrame(loop)}
};
$("soundBtn").onclick=()=>{s.sound=!s.sound;save()};
renderStages();reset();