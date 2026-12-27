let s=JSON.parse(localStorage.getItem("trafficOutlaws")||"null")||
 {coins:100,best:0,engineLv:1,handlingLv:1,armorLv:1,sound:true};
const $=id=>document.getElementById(id);
const cv=$("game"),ctx=cv.getContext("2d");
const LANES=[82,165,248,331]; // 4 lanes, x centers
let running=false,paused=false,keys={},frame=0;
let player,traffic,items,distance,speed,hp,raceCoins,nearMiss,roadOffset,spawnRate;

function msg(t){$("message").textContent=t}
function beep(f=400){if(!s.sound)return;try{let c=new AudioContext(),o=c.createOscillator(),g=c.createGain();
o.type="square";o.frequency.value=f;o.connect(g);g.connect(c.destination);g.gain.value=.035;o.start();o.stop(c.currentTime+.12)}catch(e){}}
function cost(lv){return lv*60}
function save(){localStorage.setItem("trafficOutlaws",JSON.stringify(s));renderUpgrades();updateHud()}

function renderUpgrades(){
 $("coins").textContent=s.coins;$("best").textContent=s.best;
 $("soundBtn").textContent=s.sound?"🔊":"🔇";
 $("engineLv").textContent=s.engineLv;$("handlingLv").textContent=s.handlingLv;$("armorLv").textContent=s.armorLv;
 $("engineCost").textContent=cost(s.engineLv)+" 🪙";
 $("handlingCost").textContent=cost(s.handlingLv)+" 🪙";
 $("armorCost").textContent=cost(s.armorLv)+" 🪙";
}
function reset(){
 player={x:LANES[1]-26,y:cv.height-105,w:52,h:76};
 traffic=[];items=[];distance=0;speed=5;hp=100+(s.armorLv-1)*20;
 raceCoins=0;nearMiss=0;roadOffset=0;frame=0;spawnRate=58;
 updateHud();draw();
}
function maxHp(){return 100+(s.armorLv-1)*20}
function updateHud(){
 $("distance").textContent=Math.floor(distance||0);
 $("speed").textContent=Math.floor((speed||0)*18);
 $("hp").textContent=Math.max(0,Math.ceil((hp??100)/maxHp()*100));
 $("raceCoins").textContent=raceCoins||0;
 $("nearMiss").textContent=nearMiss||0;
 let stars=distance<500?1:distance<1200?2:distance<2200?3:distance<3500?4:5;
 $("heat").textContent="⭐".repeat(stars);
}
function start(){
 if(running&&paused){paused=false;msg("▶️ Resumed!");requestAnimationFrame(loop);return}
 reset();running=true;paused=false;
 msg("🚨 GO! Escape the highway traffic!");
 beep(880);requestAnimationFrame(loop);
}
function spawn(){
 // Increasingly difficult: more traffic, faster, lane changers
 spawnRate=Math.max(26,58-distance/70);
 if(frame%Math.floor(spawnRate)===0){
  const icons=["🚗","🚙","🚕","🚚","🚌","🚐"];
  let lane=Math.floor(Math.random()*4);
  // Avoid spawning directly on another car in same lane
  if(!traffic.some(t=>t.lane===lane&&t.y<90)){
   traffic.push({lane,x:LANES[lane]-26,y:-90,w:52,h:76,
    icon:icons[Math.floor(Math.random()*icons.length)],
    speed:2+Math.random()*2.5,
    changer:distance>800&&Math.random()<.3, // changes lane
    passed:false});
  }
 }
 if(frame%42===0){
  let lane=Math.floor(Math.random()*4);
  items.push({x:LANES[lane]-17,y:-40,w:34,h:34,icon:"🪙"});
 }
}
function loop(){
 if(!running||paused)return;
 frame++;
 // Engine upgrade = higher top speed + acceleration
 let topSpeed=8+s.engineLv*1.1+distance/1400;
 if(keys["arrowup"]||keys["w"]||keys.gas)speed=Math.min(topSpeed,speed+.07);
 else if(keys["arrowdown"]||keys["s"]||keys.brake)speed=Math.max(3,speed-.14);
 else speed+= (6.5-speed)*.01; // cruise speed
 distance+=speed*.6;
 roadOffset=(roadOffset+speed*2.2)%72;

 // Handling upgrade = faster steering
 let steer=3.2+s.handlingLv*.75;
 if(keys["arrowleft"]||keys["a"]||keys.left)player.x-=steer;
 if(keys["arrowright"]||keys["d"]||keys.right)player.x+=steer;
 player.x=Math.max(38,Math.min(cv.width-38-player.w,player.x));

 spawn();
 traffic.forEach(t=>{
  t.y+=(speed-t.speed)*1.45+2; // relative speed
  if(t.changer&&t.y>80&&t.y<300&&frame%70===0){
   t.lane=Math.max(0,Math.min(3,t.lane+(Math.random()<.5?-1:1)));
  }
  let targetX=LANES[t.lane]-26;
  t.x+=(targetX-t.x)*.045; // smooth lane change
  // Near miss bonus
  if(!t.passed&&t.y>player.y+player.h){
   t.passed=true;
   if(Math.abs((t.x+t.w/2)-(player.x+player.w/2))<82&&speed>7){
    nearMiss++;raceCoins+=15;msg("😤 NEAR MISS! +15 🪙");beep(1000);
   }
  }
 });
 items.forEach(i=>i.y+=speed*1.5);

 traffic=traffic.filter(t=>{
  if(hit(player,t)){
   hp-=34;speed=Math.max(3,speed-3);
   msg("💥 CRASH into traffic! Car damaged!");beep(90);
   if(navigator.vibrate)navigator.vibrate(130);
   return false;
  }
  return t.y<cv.height+110;
 });
 items=items.filter(i=>{
  if(hit(player,i)){raceCoins+=10;beep(950);return false}
  return i.y<cv.height+60;
 });

 if(hp<=0)return gameOver();
 if(distance>0&&Math.floor(distance)%1000<2&&frame%60===0)
  msg("🚨 "+Math.floor(distance)+"m! Highway getting busier!");
 updateHud();draw();
 requestAnimationFrame(loop);
}
function hit(a,b){return a.x<b.x+b.w-10&&a.x+a.w>b.x+10&&a.y<b.y+b.h-10&&a.y+a.h>b.y+10}
function gameOver(){
 running=false;
 let earned=raceCoins+Math.floor(distance/25);
 s.coins+=earned;
 let newBest=distance>s.best;
 if(newBest)s.best=Math.floor(distance);
 msg(`🚓 Busted / wrecked at ${Math.floor(distance)}m! +${earned} 🪙${newBest?" • 🏆 NEW BEST DISTANCE!":" • Best: "+s.best+"m"}`);
 beep(130);save();draw();
}
function draw(){
 // Highway surroundings
 ctx.fillStyle="#2e7d32";ctx.fillRect(0,0,cv.width,cv.height);
 ctx.font="34px Arial";ctx.textAlign="center";
 for(let y=-40;y<cv.height;y+=92){
  let yy=y+(roadOffset*1.1)%92;
  ctx.fillText("🌲",19,yy);ctx.fillText("🌳",cv.width-19,yy);
 }
 // Road
 ctx.fillStyle="#37474f";ctx.fillRect(38,0,cv.width-76,cv.height);
 ctx.fillStyle="#ffca28";ctx.fillRect(38,0,5,cv.height);ctx.fillRect(cv.width-43,0,5,cv.height);
 // Lane lines
 ctx.fillStyle="#fff";
 [124,207,290].forEach(x=>{
  for(let y=-72;y<cv.height;y+=72)ctx.fillRect(x,y+roadOffset,5,40);
 });
 // Coins
 ctx.font="32px Arial";
 items.forEach(i=>ctx.fillText(i.icon,i.x+17,i.y+30));
 // Traffic
 ctx.font="54px Arial";
 traffic.forEach(t=>ctx.fillText(t.icon,t.x+t.w/2,t.y+58));
 // Player (outlaw car)
 if(running&&(keys["arrowup"]||keys.gas)){ctx.font="34px Arial";ctx.fillText("🔥",player.x+26,player.y+player.h+24)}
 ctx.font="58px Arial";
 ctx.fillText("🏎️",player.x+player.w/2,player.y+60);
 // Police heat flash at high distance
 if(running&&distance>1200&&frame%50<25){
  ctx.font="30px Arial";ctx.fillText("🚓",34,cv.height-18);ctx.fillText("🚓",cv.width-34,cv.height-18);
 }
 if(!running){
  ctx.fillStyle="#000a";ctx.fillRect(0,cv.height/2-55,cv.width,110);
  ctx.fillStyle="#ffca28";ctx.font="bold 29px Arial";
  ctx.fillText("🚓 TRAFFIC OUTLAWS",cv.width/2,cv.height/2-8);
  ctx.fillStyle="#fff";ctx.font="18px Arial";
  ctx.fillText("Press START ESCAPE",cv.width/2,cv.height/2+28);
 }
}
function upgrade(stat){
 let c=cost(s[stat]);
 if(s.coins<c){msg("🪙 Need "+c+" coins! Race and collect coins first.");return}
 s.coins-=c;s[stat]++;
 msg("⬆️ Upgrade complete! Level "+s[stat]);beep(760);save();reset();
}
$("upEngine").onclick=()=>upgrade("engineLv");
$("upHandling").onclick=()=>upgrade("handlingLv");
$("upArmor").onclick=()=>upgrade("armorLv");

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
hold("leftBtn","left");hold("rightBtn","right");hold("gasBtn","gas");hold("brakeBtn","brake");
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
renderUpgrades();reset();