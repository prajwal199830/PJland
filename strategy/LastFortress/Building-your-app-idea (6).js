const canvas=document.getElementById("game"),ctx=canvas.getContext("2d");
const COLS=10,ROWS=6,CELL=80,PATH_ROW=2;
const TOWERS={
 arrow:{icon:"🏹",name:"Arrow",cost:50,range:150,damage:12,rate:450,color:"#8d6e63"},
 cannon:{icon:"💣",name:"Cannon",cost:100,range:140,damage:35,rate:1200,splash:70,color:"#37474f"},
 ice:{icon:"❄️",name:"Ice",cost:80,range:140,damage:5,rate:700,slow:0.45,color:"#29b6f6"},
 lightning:{icon:"⚡",name:"Lightning",cost:150,range:180,damage:55,rate:1000,color:"#fdd835"}
};
let gold=220,lives=20,wave=1,speed=1,selectedType="arrow",selectedTower=null;
let towers=[],enemies=[],bullets=[],spawnLeft=0,spawnTimer=0,waveActive=false,gameOver=false;
let sound=true,dark=false,lastTime=0;
const $=id=>document.getElementById(id);
function msg(t){$("message").textContent=t}
function beep(f=700){if(!sound)return;try{let c=new AudioContext(),o=c.createOscillator(),g=c.createGain();
o.frequency.value=f;o.connect(g);g.connect(c.destination);g.gain.value=.05;o.start();o.stop(c.currentTime+.12)}catch(e){}}
function updateUI(){$("gold").textContent=gold;$("lives").textContent=lives;$("wave").textContent=wave;
$("left").textContent=spawnLeft+enemies.length;
$("selectedInfo").textContent=selectedTower?
`${TOWERS[selectedTower.type].icon} ${TOWERS[selectedTower.type].name} Lv.${selectedTower.level} • Damage ${selectedTower.damage} • Upgrade cost ${upgradeCost(selectedTower)} gold`:
"No tower selected. Click a built tower to upgrade / sell it."}
function upgradeCost(t){return Math.floor(TOWERS[t.type].cost*0.8*t.level)}

document.querySelectorAll(".towerBtn").forEach(b=>b.onclick=()=>{
 selectedType=b.dataset.tower;selectedTower=null;
 document.querySelectorAll(".towerBtn").forEach(x=>x.classList.remove("selected"));
 b.classList.add("selected");msg(`Selected ${TOWERS[selectedType].icon} ${TOWERS[selectedType].name}. Click green tile to build.`);updateUI();
});

canvas.addEventListener("click",e=>{
 if(gameOver)return;
 let r=canvas.getBoundingClientRect();
 let x=(e.clientX-r.left)*canvas.width/r.width,y=(e.clientY-r.top)*canvas.height/r.height;
 let col=Math.floor(x/CELL),row=Math.floor(y/CELL);
 let existing=towers.find(t=>t.col===col&&t.row===row);
 if(existing){selectedTower=existing;msg("Tower selected. Upgrade or sell below.");updateUI();return}
 if(row===PATH_ROW)return msg("❌ Cannot build on enemy path!");
 let data=TOWERS[selectedType];
 if(gold<data.cost)return msg("❌ Not enough gold!");
 gold-=data.cost;
 towers.push({col,row,x:col*CELL+40,y:row*CELL+40,type:selectedType,level:1,
  damage:data.damage,range:data.range,rate:data.rate,lastShot:0});
 msg(`Built ${data.icon} ${data.name} Tower!`);beep(600);updateUI();
});

$("waveBtn").onclick=()=>{
 if(waveActive||gameOver)return;
 waveActive=true;spawnLeft=6+wave*2;spawnTimer=0;
 msg(`🌊 Wave ${wave} started! ${spawnLeft} enemies coming!`);beep(400);updateUI();
};
$("speedBtn").onclick=()=>{speed=speed===1?2:1;$("speedBtn").textContent="⏩ Speed x"+speed};
$("upgradeBtn").onclick=()=>{
 if(!selectedTower)return msg("Select a built tower first.");
 let cost=upgradeCost(selectedTower);
 if(gold<cost)return msg("❌ Not enough gold to upgrade.");
 gold-=cost;selectedTower.level++;selectedTower.damage=Math.floor(selectedTower.damage*1.6);
 selectedTower.range+=12;msg(`⬆️ Upgraded to Lv.${selectedTower.level}! Damage ${selectedTower.damage}`);beep(900);updateUI();
};
$("sellBtn").onclick=()=>{
 if(!selectedTower)return msg("Select a built tower first.");
 let refund=Math.floor(TOWERS[selectedTower.type].cost*0.6*selectedTower.level);
 gold+=refund;towers=towers.filter(t=>t!==selectedTower);selectedTower=null;
 msg(`Sold tower for ${refund} gold.`);updateUI();
};
$("resetBtn").onclick=()=>location.reload();
$("soundBtn").onclick=()=>{sound=!sound;$("soundBtn").textContent=sound?"🔊":"🔇"};
$("darkBtn").onclick=()=>{dark=!dark;document.body.classList.toggle("dark",dark)};

function spawnEnemy(){
 let hp=45+wave*28+Math.random()*20;
 let boss=wave%5===0&&spawnLeft===1;
 if(boss)hp*=6;
 enemies.push({x:-30,y:PATH_ROW*CELL+40,hp,maxHp:hp,
  speed:(boss?22:38+wave*2+Math.random()*12),slowUntil:0,slowFactor:1,
  reward:boss?150:12+wave,damage:boss?5:1,icon:boss?"👹":wave>8?"👺":wave>4?"🧟":"👾",boss});
}
function shoot(t,enemy,now){
 let d=TOWERS[t.type];
 bullets.push({x:t.x,y:t.y,target:enemy,speed:420,damage:t.damage,type:t.type,splash:d.splash||0});
 t.lastShot=now;
}
function hitEnemy(e,damage,type){
 e.hp-=damage;
 if(type==="ice"){e.slowFactor=TOWERS.ice.slow;e.slowUntil=performance.now()+1600}
}
function update(dt,now){
 if(waveActive&&spawnLeft>0){
  spawnTimer-=dt;
  if(spawnTimer<=0){spawnEnemy();spawnLeft--;spawnTimer=0.85;updateUI()}
 }
 enemies.forEach(e=>{
  let slow=now<e.slowUntil?e.slowFactor:1;
  e.x+=e.speed*slow*dt;
  if(e.x>canvas.width-35){e.hp=0;e.reached=true;lives-=e.damage;beep(180);
   msg(`💥 Enemy reached fortress! Lives ${lives}`)}
 });
 towers.forEach(t=>{
  if(now-t.lastShot<t.rate)return;
  let target=enemies.filter(e=>e.hp>0&&Math.hypot(e.x-t.x,e.y-t.y)<=t.range)
                    .sort((a,b)=>b.x-a.x)[0];
  if(target)shoot(t,target,now);
 });
 bullets.forEach(b=>{
  if(!b.target||b.target.hp<=0){b.dead=true;return}
  let dx=b.target.x-b.x,dy=b.target.y-b.y,dist=Math.hypot(dx,dy);
  if(dist<14){
   if(b.splash){enemies.forEach(e=>{if(Math.hypot(e.x-b.target.x,e.y-b.target.y)<=b.splash)hitEnemy(e,b.damage,b.type)})}
   else hitEnemy(b.target,b.damage,b.type);
   b.dead=true;
  }else{b.x+=dx/dist*b.speed*dt;b.y+=dy/dist*b.speed*dt}
 });
 bullets=bullets.filter(b=>!b.dead);
 enemies=enemies.filter(e=>{
  if(e.hp<=0&&!e.reached){gold+=e.reward;beep(850);return false}
  return e.hp>0;
 });
 if(waveActive&&spawnLeft===0&&enemies.length===0&&!gameOver){
  waveActive=false;let bonus=30+wave*5;gold+=bonus;
  if(wave>=15){gameOver=true;msg("👑 YOU WIN! Fortress saved for 15 waves!")}
  else{msg(`✅ Wave ${wave} cleared! Bonus ${bonus} gold. Build/upgrade, then start next wave.`);wave++}
 }
 if(lives<=0&&!gameOver){gameOver=true;lives=0;msg("💀 Fortress fallen on wave "+wave+"! Click Reset to try again.")}
 updateUI();
}
function draw(){
 ctx.clearRect(0,0,800,480);
 for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){
  ctx.fillStyle=r===PATH_ROW?"#bcaaa4":(r+c)%2?"#8bc34a":"#9ccc65";
  ctx.fillRect(c*CELL,r*CELL,CELL,CELL);
  ctx.strokeStyle="#00000022";ctx.strokeRect(c*CELL,r*CELL,CELL,CELL);
 }
 ctx.font="52px Arial";ctx.textAlign="center";ctx.textBaseline="middle";
 ctx.fillText("🏰",760,PATH_ROW*CELL+40);
 ctx.font="28px Arial";ctx.fillText("➡️",35,PATH_ROW*CELL+40);

 towers.forEach(t=>{
  if(t===selectedTower){ctx.beginPath();ctx.arc(t.x,t.y,t.range,0,Math.PI*2);
   ctx.fillStyle="#ffffff44";ctx.fill();ctx.strokeStyle="#fff";ctx.stroke()}
  ctx.fillStyle=TOWERS[t.type].color;ctx.beginPath();ctx.arc(t.x,t.y,30,0,Math.PI*2);ctx.fill();
  ctx.font="34px Arial";ctx.fillText(TOWERS[t.type].icon,t.x,t.y-2);
  ctx.fillStyle="#fff";ctx.font="bold 14px Arial";ctx.fillText("Lv."+t.level,t.x,t.y+24);
 });
 enemies.forEach(e=>{
  ctx.font=(e.boss?58:40)+"px Arial";ctx.fillText(e.icon,e.x,e.y);
  ctx.fillStyle="#333";ctx.fillRect(e.x-24,e.y-34,48,7);
  ctx.fillStyle="#e53935";ctx.fillRect(e.x-24,e.y-34,48*Math.max(0,e.hp/e.maxHp),7);
 });
 bullets.forEach(b=>{ctx.fillStyle=b.type==="ice"?"#b3e5fc":b.type==="lightning"?"#ffeb3b":b.type==="cannon"?"#212121":"#fff";
  ctx.beginPath();ctx.arc(b.x,b.y,b.type==="cannon"?7:5,0,Math.PI*2);ctx.fill()});
 if(gameOver){ctx.fillStyle="#00000088";ctx.fillRect(0,0,800,480);
  ctx.fillStyle="#fff";ctx.font="bold 48px Arial";
  ctx.fillText(lives>0?"👑 YOU WIN!":"💀 FORTRESS FALLEN",400,240)}
}
function loop(now){
 let dt=Math.min(0.05,(now-lastTime)/1000||0)*speed;lastTime=now;
 if(!gameOver)update(dt,now);
 draw();requestAnimationFrame(loop);
}
updateUI();requestAnimationFrame(loop);