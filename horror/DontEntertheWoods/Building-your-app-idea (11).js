const SIZE=7;
let s,flashOn=true;
function randomPos(exclude=[]){
 let x,y;
 do{x=Math.floor(Math.random()*SIZE);y=Math.floor(Math.random()*SIZE)}
 while(exclude.some(p=>p.x===x&&p.y===y)||(x===0&&y===6));
 return{x,y};
}
function newGame(){
 let items={},used=[{x:0,y:6}];
 ["key","fuel","wrench","battery1","battery2","medicine","battery3"].forEach(name=>{
  let p=randomPos(used);used.push(p);items[name]={...p,taken:false};
 });
 let creature=randomPos(used);
 return{player:{x:0,y:6},car:{x:0,y:6},creature,items,inventory:[],
 health:100,battery:100,darkness:0,moves:0,sound:true,over:false,hidden:false,seen:["0,6"]};
}
s=JSON.parse(localStorage.getItem("dontEnterWoods")||"null")||newGame();
const $=id=>document.getElementById(id);
const ITEM_ICON={key:"🔑",fuel:"⛽",wrench:"🔧",battery1:"🔋",battery2:"🔋",battery3:"🔋",medicine:"💊"};
const ITEM_NAME={key:"🔑 Car Key",fuel:"⛽ Fuel Can",wrench:"🔧 Wrench"};
function has(i){return s.inventory.includes(i)}
function msg(t){$("message").textContent=t}
function beep(freq=180,dur=.3){if(!s.sound)return;try{let c=new AudioContext(),o=c.createOscillator(),g=c.createGain();
o.type="sine";o.frequency.value=freq;o.connect(g);g.connect(c.destination);g.gain.value=.06;o.start();o.stop(c.currentTime+dur)}catch(e){}}
function save(){localStorage.setItem("dontEnterWoods",JSON.stringify(s));render()}
function dist(a,b){return Math.abs(a.x-b.x)+Math.abs(a.y-b.y)}

function visible(x,y){
 let d=dist(s.player,{x,y});
 let radius=flashOn&&s.battery>0?2:1;
 return d<=radius||s.seen.includes(x+","+y)&&d<=3;
}
function render(){
 $("darkness").textContent=Math.min(100,Math.floor(s.darkness));
 $("health").textContent=Math.max(0,Math.floor(s.health));
 $("battery").textContent=Math.max(0,Math.floor(s.battery));
 $("soundBtn").textContent=s.sound?"🔊":"🔇";
 $("flashBtn").textContent="🔦 Flashlight: "+(flashOn?"ON":"OFF");

 let forest=$("forest");forest.innerHTML="";
 for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){
  let div=document.createElement("div");div.className="tile";
  let isPlayer=s.player.x===x&&s.player.y===y;
  let isCreature=s.creature.x===x&&s.creature.y===y;
  let isCar=s.car.x===x&&s.car.y===y;
  let itemName=Object.keys(s.items).find(k=>!s.items[k].taken&&s.items[k].x===x&&s.items[k].y===y);

  if(isPlayer){div.classList.add("player");div.textContent=s.hidden?"🫣":"🧍"}
  else if(!visible(x,y)){div.classList.add("fog");div.textContent="🌫️"}
  else{
   div.classList.add("seen");
   if(isCreature){div.classList.add("creature");div.textContent="👁️"}
   else if(isCar)div.textContent="🚗";
   else if(itemName)div.textContent=ITEM_ICON[itemName];
   else div.textContent=(x+y)%3===0?"🌲":(x+y)%3===1?"🌳":"🍂";
  }
  forest.appendChild(div);
 }
 let need=["key","fuel","wrench"].filter(i=>!has(i));
 $("inventory").innerHTML=
  (s.inventory.length?s.inventory.map(i=>ITEM_NAME[i]).join(" • "):"Empty")+
  (need.length?`<br><small>Still need: ${need.map(i=>ITEM_NAME[i]).join(", ")} → then return to 🚗 bottom-left</small>`
             :"<br><b>✅ All parts found! Return to 🚗 car (bottom-left) to escape!</b>");
}

function soundHintText(){
 // Hint towards nearest needed item
 let targets=Object.entries(s.items)
  .filter(([k,v])=>!v.taken&&["key","fuel","wrench"].includes(k))
  .map(([k,v])=>({k,...v,d:dist(s.player,v)}))
  .sort((a,b)=>a.d-b.d);
 if(!targets.length)return "👂 You hear your car alarm... return to 🚗";
 let t=targets[0],dir="";
 if(t.y<s.player.y)dir+="North ⬆️ ";if(t.y>s.player.y)dir+="South ⬇️ ";
 if(t.x<s.player.x)dir+="West ⬅️";if(t.x>s.player.x)dir+="East ➡️";
 let volume=t.d<=1?"🔊 VERY LOUD":t.d<=3?"🔉 Getting louder":"🔈 Faint";
 return `👂 Mysterious metallic sound ${volume}... from ${dir||"here"} (${t.d} steps)`;
}
$("listenBtn").onclick=()=>{
 $("soundHint").textContent=soundHintText();
 beep(520,.18);setTimeout(()=>beep(520,.18),250);
 msg("You stop and listen to the woods...");
};

function move(dx,dy){
 if(s.over)return;
 let nx=s.player.x+dx,ny=s.player.y+dy;
 if(nx<0||ny<0||nx>=SIZE||ny>=SIZE)return msg("🌲 Dense trees block you.");
 s.player.x=nx;s.player.y=ny;s.moves++;s.hidden=false;
 s.darkness=Math.min(100,s.darkness+2.2);
 if(flashOn)s.battery=Math.max(0,s.battery-4);
 if(s.battery<=0){flashOn=false;msg("🔦 Battery dead! Fog closes in. Find 🔋");}
 if(!s.seen.includes(nx+","+ny))s.seen.push(nx+","+ny);

 // Pick up item
 let found=Object.keys(s.items).find(k=>!s.items[k].taken&&s.items[k].x===nx&&s.items[k].y===ny);
 if(found){
  s.items[found].taken=true;
  if(found.startsWith("battery")){s.battery=Math.min(100,s.battery+50);msg("🔋 Battery found! Flashlight +50%");beep(700)}
  else if(found==="medicine"){s.health=Math.min(100,s.health+35);msg("💊 Medicine found! Health +35");beep(700)}
  else{s.inventory.push(found);msg(`✅ Found ${ITEM_NAME[found]}!`);beep(820)}
 }else{
  msg(s.darkness>75?"🌑 Darkness is almost complete... hurry!":"🌫️ Fog moves between trees. Something watches...");
 }
 $("soundHint").textContent=soundHintText();

 // Win check
 if(nx===s.car.x&&ny===s.car.y&&has("key")&&has("fuel")&&has("wrench")){
  s.over=true;msg("🚗 Engine starts! You escape the woods as eyes watch from fog... 🏆 YOU SURVIVED!");
  beep(880,.5);save();return;
 }
 creatureTurn();
 checkDeath();save();
}
function creatureTurn(){
 if(s.over)return;
 let d=dist(s.creature,s.player);
 // Creature hears flashlight / movement; hiding reduces chase
 let chaseChance=s.hidden?0.25:flashOn?0.85:0.55;
 if(Math.random()<chaseChance){
  // Move 1 step towards player (sometimes 2 when darkness high)
  let steps=s.darkness>70&&Math.random()<.4?2:1;
  for(let i=0;i<steps;i++){
   if(s.creature.x<s.player.x)s.creature.x++;
   else if(s.creature.x>s.player.x)s.creature.x--;
   else if(s.creature.y<s.player.y)s.creature.y++;
   else if(s.creature.y>s.player.y)s.creature.y++;
  }
 }
 d=dist(s.creature,s.player);
 if(d===0){
  if(s.hidden&&Math.random()<.6){msg("🫣 Creature passes inches from you... it didn't see you!")}
  else{
   s.health-=30;document.body.classList.add("shake");
   setTimeout(()=>document.body.classList.remove("shake"),450);
   msg("👁️ CREATURE ATTACKED YOU! Health -30. Run!");
   beep(70,.6);
   // Creature retreats after attack
   let p=randomPos([s.player]);s.creature=p;
  }
 }else if(d===1){
  msg("👁️ Breathing... right next to you in the fog!");
  beep(90,.5);
 }
 if(s.darkness>=100){s.health-=10;msg("🌑 Complete darkness! Health draining. Escape NOW!")}
}
function checkDeath(){
 if(s.health<=0){s.over=true;s.health=0;
  msg("💀 Darkness took you. The woods keep another soul... Restart to try again.");beep(60,.8)}
}
document.querySelectorAll("[data-move]").forEach(b=>b.onclick=()=>{
 let m=b.dataset.move;
 move(m==="left"?-1:m==="right"?1:0,m==="up"?-1:m==="down"?1:0);
});
document.addEventListener("keydown",e=>{
 let k=e.key.toLowerCase();
 if(k==="arrowup"||k==="w")move(0,-1);
 if(k==="arrowdown"||k==="s")move(0,1);
 if(k==="arrowleft"||k==="a")move(-1,0);
 if(k==="arrowright"||k==="d")move(1,0);
});
$("flashBtn").onclick=()=>{
 if(s.battery<=0)return msg("🔦 No battery! Find 🔋 in fog.");
 flashOn=!flashOn;
 msg(flashOn?"🔦 Flashlight ON: see further, but creature sees you.":"🔦 Flashlight OFF: harder to see, creature less likely to chase.");
 save();
};
$("hideBtn").onclick=()=>{
 s.hidden=true;s.darkness=Math.min(100,s.darkness+3);
 msg("🫣 You hide in bushes. Creature may pass, but darkness grows...");
 creatureTurn();checkDeath();save();
};
$("resetBtn").onclick=()=>{if(confirm("Enter the woods again?")){s=newGame();flashOn=true;
 msg("🚗 Find 🔑 ⛽ 🔧, then return to car.");$("soundHint").textContent=soundHintText();save()}};
$("soundBtn").onclick=()=>{s.sound=!s.sound;save()};
$("soundHint").textContent=soundHintText();
render();