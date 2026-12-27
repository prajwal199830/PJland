const FIGHTERS=[
 {name:"Ryu Shadow",icon:"🥋",hp:110,power:10,speed:7,special:"🔥 Hadou Blast"},
 {name:"Ninja Kai",icon:"🥷",hp:95,power:9,speed:10,special:"🌪️ Shadow Spin"},
 {name:"Dragon Li",icon:"🐉",hp:120,power:12,speed:6,special:"🐲 Dragon Fist"},
 {name:"Volt Zara",icon:"⚡",hp:100,power:11,speed:9,special:"⚡ Thunder Kick"},
 {name:"Iron Bruno",icon:"🦍",hp:150,power:14,speed:4,special:"💥 Earthquake Slam"},
 {name:"Ice Yuki",icon:"❄️",hp:105,power:11,speed:8,special:"❄️ Frozen Combo"},
 {name:"Skull Rex",icon:"💀",hp:130,power:13,speed:7,special:"☠️ Death Strike"},
 {name:"King Akira",icon:"👑",hp:170,power:16,speed:8,special:"👑 Ultimate Clash"}
];
let s=JSON.parse(localStorage.getItem("shadowWarriors")||"null")||{wins:0,stage:1,selected:0,sound:true};
let playerHp,enemyHp,energy=0,combo=0,blocking=false,counterReady=false,busy=false;
const $=id=>document.getElementById(id);
function me(){return FIGHTERS[s.selected]}
function foe(){return FIGHTERS[Math.min(s.stage-1,7)]}
function msg(t){$("message").textContent=t}
function beep(f=200){if(!s.sound)return;try{let c=new AudioContext(),o=c.createOscillator(),g=c.createGain();
o.type="square";o.frequency.value=f;o.connect(g);g.connect(c.destination);g.gain.value=.04;o.start();o.stop(c.currentTime+.15)}catch(e){}}
function save(){localStorage.setItem("shadowWarriors",JSON.stringify(s));render()}
function startFight(){
 playerHp=me().hp;enemyHp=foe().hp+ (s.stage-1)*8;
 energy=0;combo=0;blocking=false;counterReady=false;busy=false;
 $("nextBtn").classList.add("hidden");
 msg(`⚔️ ${me().name} VS ${foe().name} — Fight!`);
 render();
}
function render(){
 $("wins").textContent=s.wins;$("stage").textContent=s.stage;
 $("soundBtn").textContent=s.sound?"🔊":"🔇";
 $("fighters").innerHTML="";
 FIGHTERS.forEach((f,i)=>{
  let b=document.createElement("button");
  b.className="fighterCard"+(i===s.selected?" selected":"");
  b.innerHTML=`<span>${f.icon}</span>${f.name}<small>HP ${f.hp} • POW ${f.power}<br>SPD ${f.speed}</small>`;
  b.onclick=()=>{s.selected=i;save();startFight()};
  $("fighters").appendChild(b);
 });
 $("playerName").textContent=me().icon+" "+me().name;
 $("enemyName").textContent=foe().icon+" "+foe().name;
 $("player").textContent=me().icon;$("enemy").textContent=foe().icon;
 $("playerHp").style.width=Math.max(0,playerHp/me().hp*100)+"%";
 $("enemyHp").style.width=Math.max(0,enemyHp/(foe().hp+(s.stage-1)*8)*100)+"%";
 $("playerHpText").textContent=Math.max(0,Math.ceil(playerHp))+" HP";
 $("enemyHpText").textContent=Math.max(0,Math.ceil(enemyHp))+" HP";
 $("energy").textContent=Math.floor(energy);$("combo").textContent="x"+combo;
 $("ladder").innerHTML=FIGHTERS.map((f,i)=>
  `${i+1<s.stage?"✅ Defeated":i+1===s.stage?"⚔️ Current":"🔒 Locked"} — ${f.icon} ${f.name}`
 ).join("<br>");
 let over=playerHp<=0||enemyHp<=0;
 ["punchBtn","kickBtn","blockBtn","counterBtn","specialBtn"].forEach(id=>$(id).disabled=busy||over);
 $("counterBtn").textContent=counterReady?"↩️ COUNTER NOW!":"↩️ Counter";
}
function effect(t){$("effect").textContent=t;setTimeout(()=>$("effect").textContent="",700)}
function animate(id,cls){let e=$(id);e.classList.remove(cls);void e.offsetWidth;e.classList.add(cls)}

function attack(type){
 if(busy||playerHp<=0||enemyHp<=0)return;
 let dmg=0,label="";
 if(type==="punch"){dmg=me().power+Math.random()*6;label="👊 POW!";energy+=12;combo++}
 if(type==="kick"){dmg=me().power+5+Math.random()*8;label="🦵 BAM!";energy+=16;combo++}
 if(type==="counter"){
  if(!counterReady){msg("↩️ Counter only works after you Block an enemy attack!");return}
  dmg=me().power+16+Math.random()*10;label="↩️ COUNTER!";energy+=20;combo+=2;counterReady=false;
 }
 if(type==="special"){
  if(energy<50){msg("⚡ Need 50 energy for "+me().special);return}
  dmg=me().power+26+combo*3+Math.random()*12;label=me().special+"!";energy-=50;combo=0;beep(650);
 }
 if(combo>=3&&type!=="special"){dmg*=1.3;label+=" 🔥 COMBO x"+combo}
 enemyHp-=dmg;energy=Math.min(100,energy);
 busy=true;blocking=false;
 animate("player","attack");animate("enemy","hit");effect(label);beep(170);
 msg(`You hit ${foe().name} for ${Math.floor(dmg)} damage!`);
 render();setTimeout(enemyTurn,650);
}
function enemyTurn(){
 if(enemyHp<=0)return win();
 let f=foe();
 // Faster enemy = higher hit chance
 if(Math.random()*10>f.speed+2){
  msg(f.name+" missed! Combo continues!");busy=false;render();return;
 }
 let dmg=f.power+Math.random()*8+(s.stage-1)*1.5;
 if(blocking){
  dmg*=0.2;counterReady=true;effect("🛡️ BLOCKED!");
  msg("Blocked! Now press ↩️ COUNTER for big damage!");
 }else{
  combo=0;effect("💥 HIT!");
  msg(`${f.name} hits you for ${Math.floor(dmg)} damage! Combo reset.`);
 }
 playerHp-=dmg;energy=Math.min(100,energy+10);
 animate("enemy","attack");animate("player","hit");beep(90);
 blocking=false;busy=false;
 if(playerHp<=0){
  msg("💀 K.O.! You lost to "+f.name+". Retry or choose another fighter.");
  $("nextBtn").textContent="🔁 Retry Fight";$("nextBtn").classList.remove("hidden");
 }
 render();
}
function win(){
 s.wins++;busy=false;effect("🏆 K.O.!");
 if(s.stage>=8){
  msg("👑 ULTIMATE CHAMPION! You defeated all 8 Shadow Warriors!");
  $("nextBtn").textContent="🏆 Play Again";
 }else{
  msg("🏆 K.O.! "+foe().name+" defeated! Stronger opponent unlocked.");
  $("nextBtn").textContent="⚔️ Next Opponent";
 }
 $("nextBtn").classList.remove("hidden");beep(880);save();
}
$("punchBtn").onclick=()=>attack("punch");
$("kickBtn").onclick=()=>attack("kick");
$("counterBtn").onclick=()=>attack("counter");
$("specialBtn").onclick=()=>attack("special");
$("blockBtn").onclick=()=>{
 if(busy)return;blocking=true;busy=true;energy=Math.min(100,energy+8);
 effect("🛡️ BLOCK");msg("You block... wait for enemy attack, then Counter!");render();
 setTimeout(enemyTurn,600);
};
$("nextBtn").onclick=()=>{
 if(enemyHp<=0)s.stage=s.stage>=8?1:s.stage+1;
 save();startFight();
};
$("resetBtn").onclick=()=>{if(confirm("Restart championship?")){s={wins:0,stage:1,selected:s.selected,sound:s.sound};save();startFight()}};
$("soundBtn").onclick=()=>{s.sound=!s.sound;save()};
document.addEventListener("keydown",e=>{
 let k=e.key.toLowerCase();
 if(k==="j")attack("punch");if(k==="k")attack("kick");
 if(k==="l")$("blockBtn").click();if(k==="c")attack("counter");
 if(k===" "){e.preventDefault();attack("special")}
});
startFight();