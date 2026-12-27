const ARMORS=[
 {name:"Steel Armor",icon:"🤖",hp:130,defense:5,speed:5,color:"Grey"},
 {name:"Titan Armor",icon:"🦾🤖",hp:170,defense:10,speed:3,color:"Heavy"},
 {name:"Speed Armor",icon:"🚀🤖",hp:110,defense:3,speed:10,color:"Light"},
 {name:"Energy Armor",icon:"⚡🤖",hp:140,defense:7,speed:7,color:"Plasma"}
];
const WEAPONS=[
 {name:"Laser Gun",icon:"🔫",damage:14,unlock:1,special:"🔴 Laser Barrage"},
 {name:"Missile Pod",icon:"🚀",damage:20,unlock:2,special:"🚀 Missile Rain"},
 {name:"Plasma Cannon",icon:"💥",damage:26,unlock:3,special:"💥 Plasma Nova"},
 {name:"Railgun",icon:"⚡🔫",damage:34,unlock:5,special:"⚡ Railgun Piercer"}
];
const ENEMIES=[
 {name:"Scrap Bot",icon:"🦾",hp:110,power:10,speed:5},
 {name:"Tank Mech",icon:"🛡️🤖",hp:160,power:13,speed:4},
 {name:"Spider Mech",icon:"🕷️🤖",hp:140,power:15,speed:8},
 {name:"Flying Drone X",icon:"🛸",hp:150,power:17,speed:9},
 {name:"Titan Destroyer",icon:"🦖🤖",hp:230,power:20,speed:6},
 {name:"OMEGA CORE",icon:"👑🤖",hp:320,power:24,speed:8}
];
let s=JSON.parse(localStorage.getItem("mechWarriors")||"null")||
 {scrap:60,wins:0,stage:1,armor:0,weapon:0,speedLv:1,strengthLv:1,defenseLv:1,sound:true};
let playerHp,enemyHp,energy=0,blocking=false,dodging=false,busy=false;
const $=id=>document.getElementById(id);
function armor(){return ARMORS[s.armor]}
function weapon(){return WEAPONS[s.weapon]}
function foe(){return ENEMIES[Math.min(s.stage-1,5)]}
function maxHp(){return armor().hp+(s.defenseLv-1)*15}
function msg(t){$("message").textContent=t}
function beep(f=300){if(!s.sound)return;try{let c=new AudioContext(),o=c.createOscillator(),g=c.createGain();
o.type="sawtooth";o.frequency.value=f;o.connect(g);g.connect(c.destination);g.gain.value=.04;o.start();o.stop(c.currentTime+.18)}catch(e){}}
function save(){localStorage.setItem("mechWarriors",JSON.stringify(s));render()}
function startFight(){
 playerHp=maxHp();enemyHp=foe().hp;energy=0;blocking=dodging=busy=false;
 $("nextBtn").classList.add("hidden");
 msg(`🤖 VS ${foe().name}! Win scrap to upgrade.`);
 render();
}
function render(){
 $("scrap").textContent=s.scrap;$("wins").textContent=s.wins;$("stage").textContent=s.stage;
 $("soundBtn").textContent=s.sound?"🔊":"🔇";
 $("speedLv").textContent=s.speedLv;$("strengthLv").textContent=s.strengthLv;$("defenseLv").textContent=s.defenseLv;

 $("armors").innerHTML="";
 ARMORS.forEach((a,i)=>{
  let b=document.createElement("button");
  b.className="card"+(i===s.armor?" selected":"");
  b.innerHTML=`<span>${a.icon}</span>${a.name}<small>HP ${a.hp} • DEF ${a.defense}<br>SPD ${a.speed} • ${a.color}</small>`;
  b.onclick=()=>{s.armor=i;save();startFight()};
  $("armors").appendChild(b);
 });
 $("weapons").innerHTML="";
 WEAPONS.forEach((w,i)=>{
  let unlocked=s.stage>=w.unlock||s.wins>=w.unlock-1;
  let b=document.createElement("button");
  b.className="card"+(i===s.weapon?" selected":"");
  b.disabled=!unlocked;
  b.innerHTML=`<span>${unlocked?w.icon:"🔒"}</span>${w.name}<small>${unlocked?`DMG ${w.damage}<br>${w.special}`:"Unlock at Stage "+w.unlock}</small>`;
  b.onclick=()=>{s.weapon=i;save();msg("Equipped "+w.name)};
  $("weapons").appendChild(b);
 });

 $("playerName").textContent=armor().icon+" Your Mech";
 $("enemyName").textContent=foe().icon+" "+foe().name;
 $("player").textContent=armor().icon;$("enemy").textContent=foe().icon;
 $("playerHp").style.width=Math.max(0,playerHp/maxHp()*100)+"%";
 $("enemyHp").style.width=Math.max(0,enemyHp/foe().hp*100)+"%";
 $("playerHpText").textContent=Math.max(0,Math.ceil(playerHp))+" HP";
 $("enemyHpText").textContent=Math.max(0,Math.ceil(enemyHp))+" HP";
 $("energy").textContent=Math.floor(energy);
 $("ladder").innerHTML=ENEMIES.map((e,i)=>
  `${i+1<s.stage?"✅ Destroyed":i+1===s.stage?"⚔️ Current":"🔒 Locked"} — ${e.icon} ${e.name} (HP ${e.hp})`
 ).join("<br>");
 let over=playerHp<=0||enemyHp<=0;
 ["punchBtn","weaponBtn","shieldBtn","dodgeBtn","specialBtn"].forEach(id=>$(id).disabled=busy||over);
}
function effect(t){$("effect").textContent=t;setTimeout(()=>$("effect").textContent="",700)}
function animate(id,cls){let e=$(id);e.classList.remove(cls);void e.offsetWidth;e.classList.add(cls)}

function attack(type){
 if(busy||playerHp<=0||enemyHp<=0)return;
 let dmg=0,label="";
 if(type==="punch"){dmg=10+s.strengthLv*3+Math.random()*6;label="🦾 MECH PUNCH!";energy+=14}
 if(type==="weapon"){dmg=weapon().damage+s.strengthLv*2+Math.random()*8;label=weapon().icon+" FIRE!";energy+=18}
 if(type==="special"){
  if(energy<50){msg("🔋 Need 50 energy for "+weapon().special);return}
  dmg=weapon().damage+30+s.strengthLv*4;label=weapon().special+"!";energy-=50;beep(700);
 }
 // Speed = critical chance
 if(Math.random()*10<armor().speed+s.speedLv-4){dmg*=1.6;label+=" ⚡ CRITICAL!"}
 enemyHp-=dmg;energy=Math.min(100,energy);busy=true;blocking=dodging=false;
 animate("player","attack");animate("enemy","hit");effect(label);beep(220);
 msg(`You hit ${foe().name} for ${Math.floor(dmg)} damage!`);
 render();setTimeout(enemyTurn,650);
}
function defensive(type){
 if(busy)return;busy=true;
 if(type==="shield"){blocking=true;effect("🛡️ SHIELD");msg("Energy shield up! Damage greatly reduced.")}
 if(type==="dodge"){dodging=true;animate("player","dodge");effect("🚀 DODGE");msg("Thruster dodge! Speed helps avoid attack.")}
 energy=Math.min(100,energy+10);render();setTimeout(enemyTurn,600);
}
function enemyTurn(){
 if(enemyHp<=0)return win();
 let f=foe();
 if(dodging&&Math.random()*10<armor().speed+s.speedLv){
  effect("🚀 DODGED!");msg("You dodged "+f.name+"! Energy +15");
  energy=Math.min(100,energy+15);dodging=false;busy=false;render();return;
 }
 if(Math.random()*10>f.speed+3){msg(f.name+" missed!");busy=false;render();return}
 let dmg=f.power+Math.random()*9;
 if(blocking)dmg=Math.max(2,dmg-armor().defense-s.defenseLv*4-8);
 else dmg=Math.max(3,dmg-armor().defense-s.defenseLv*2);
 playerHp-=dmg;energy=Math.min(100,energy+12);
 animate("enemy","attack");animate("player","hit");effect(blocking?"🛡️ BLOCKED":"💥 HIT!");beep(110);
 msg(`${f.name} hits you for ${Math.floor(dmg)} damage!`);
 blocking=dodging=false;busy=false;
 if(playerHp<=0){
  msg("💀 Mech destroyed by "+f.name+". Upgrade defense/strength and retry.");
  $("nextBtn").textContent="🔁 Repair & Retry";$("nextBtn").classList.remove("hidden");
 }
 render();
}
function win(){
 s.wins++;busy=false;
 let reward=30+s.stage*15;s.scrap+=reward;
 effect("🏆 DESTROYED!");
 if(s.stage>=6){
  msg(`👑 OMEGA CORE DESTROYED! You are Mech Champion! +${reward} 🔩 scrap`);
  $("nextBtn").textContent="🏆 Play Again";
 }else{
  let nextWeapon=WEAPONS.find(w=>w.unlock===s.stage+1);
  msg(`🏆 ${foe().name} destroyed! +${reward} 🔩 scrap.${nextWeapon?" 🔓 Unlocked "+nextWeapon.name+"!":""}`);
  $("nextBtn").textContent="🤖 Next Machine";
 }
 $("nextBtn").classList.remove("hidden");beep(880);save();
}
function upgrade(stat){
 if(s.scrap<30){msg("🔩 Need 30 scrap! Win fights to earn scrap.");return}
 s.scrap-=30;s[stat]++;
 msg("⬆️ Upgrade complete! Stats increased.");beep(760);save();startFight();
}
$("upSpeed").onclick=()=>upgrade("speedLv");
$("upStrength").onclick=()=>upgrade("strengthLv");
$("upDefense").onclick=()=>upgrade("defenseLv");
$("punchBtn").onclick=()=>attack("punch");
$("weaponBtn").onclick=()=>attack("weapon");
$("specialBtn").onclick=()=>attack("special");
$("shieldBtn").onclick=()=>defensive("shield");
$("dodgeBtn").onclick=()=>defensive("dodge");
$("nextBtn").onclick=()=>{if(enemyHp<=0)s.stage=s.stage>=6?1:s.stage+1;save();startFight()};
$("resetBtn").onclick=()=>{if(confirm("Reset robot and progress?")){
 s={scrap:60,wins:0,stage:1,armor:0,weapon:0,speedLv:1,strengthLv:1,defenseLv:1,sound:s.sound};save();startFight()}};
$("soundBtn").onclick=()=>{s.sound=!s.sound;save()};
document.addEventListener("keydown",e=>{
 let k=e.key.toLowerCase();
 if(k==="j")attack("punch");if(k==="k")attack("weapon");
 if(k==="l")defensive("shield");if(k==="d")defensive("dodge");
 if(k===" "){e.preventDefault();attack("special")}
});
startFight();