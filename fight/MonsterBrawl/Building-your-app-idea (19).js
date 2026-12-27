const MONSTERS=[
 {name:"Goblin Rex",icon:"👹",hp:120,power:11,agility:7,unlock:1},
 {name:"Slime King",icon:"🟢👑",hp:150,power:10,agility:5,unlock:1},
 {name:"Vampire Bat",icon:"🦇",hp:110,power:13,agility:10,unlock:2},
 {name:"Stone Golem",icon:"🗿",hp:190,power:15,agility:3,unlock:3},
 {name:"Dragon Pup",icon:"🐲",hp:160,power:17,agility:7,unlock:4},
 {name:"Shadow Demon",icon:"😈",hp:180,power:20,agility:9,unlock:6}
];
const ABILITIES=[
 {name:"Fire Breath",icon:"🔥",damage:28,desc:"Burn damage"},
 {name:"Ice Freeze",icon:"❄️",damage:20,desc:"Freeze enemy turn"},
 {name:"Poison Claws",icon:"☠️",damage:22,desc:"Poison over time"},
 {name:"Lightning Roar",icon:"⚡",damage:32,desc:"High damage"},
 {name:"Heal Roar",icon:"💚",damage:12,desc:"Damage + heal yourself"}
];
const ENEMIES=[
 {name:"Wild Slime",icon:"🟢",hp:105,power:9,agility:5,boss:false},
 {name:"Cave Spider",icon:"🕷️",hp:125,power:12,agility:8,boss:false},
 {name:"Zombie Wolf",icon:"🐺",hp:145,power:14,agility:7,boss:false},
 {name:"🔥 BOSS: Lava Beast",icon:"🌋👹",hp:220,power:17,agility:5,boss:true},
 {name:"Ghost Hydra",icon:"👻🐍",hp:200,power:18,agility:8,boss:false},
 {name:"Vampire Lord",icon:"🧛",hp:240,power:20,agility:9,boss:false},
 {name:"👑 FINAL BOSS: Beast King",icon:"🦁👑",hp:340,power:24,agility:8,boss:true}
];
let s=JSON.parse(localStorage.getItem("monsterBrawl")||"null")||
 {bones:60,wins:0,stage:1,monster:0,ability:0,strengthLv:1,agilityLv:1,healthLv:1,sound:true};
let playerHp,enemyHp,rage=0,guarding=false,dodging=false,busy=false,poison=0,frozen=false;
const $=id=>document.getElementById(id);
function monster(){return MONSTERS[s.monster]}
function ability(){return ABILITIES[s.ability]}
function foe(){return ENEMIES[Math.min(s.stage-1,6)]}
function maxHp(){return monster().hp+(s.healthLv-1)*20}
function msg(t){$("message").textContent=t}
function beep(f=180){if(!s.sound)return;try{let c=new AudioContext(),o=c.createOscillator(),g=c.createGain();
o.type="sawtooth";o.frequency.value=f;o.connect(g);g.connect(c.destination);g.gain.value=.05;o.start();o.stop(c.currentTime+.2)}catch(e){}}
function save(){localStorage.setItem("monsterBrawl",JSON.stringify(s));render()}
function startFight(){
 playerHp=maxHp();enemyHp=foe().hp;rage=0;guarding=dodging=busy=false;poison=0;frozen=false;
 $("nextBtn").classList.add("hidden");
 msg(foe().boss?`⚠️ BOSS BATTLE: ${foe().name}!`:`👾 VS ${foe().name}! Win bones to upgrade.`);
 render();
}
function render(){
 $("bones").textContent=s.bones;$("wins").textContent=s.wins;$("stage").textContent=s.stage;
 $("soundBtn").textContent=s.sound?"🔊":"🔇";
 $("strengthLv").textContent=s.strengthLv;$("agilityLv").textContent=s.agilityLv;$("healthLv").textContent=s.healthLv;

 $("monsters").innerHTML="";
 MONSTERS.forEach((m,i)=>{
  let unlocked=s.stage>=m.unlock||s.wins>=m.unlock-1;
  let b=document.createElement("button");
  b.className="card"+(i===s.monster?" selected":"");b.disabled=!unlocked;
  b.innerHTML=`<span>${unlocked?m.icon:"🔒"}</span>${m.name}<small>${unlocked?`HP ${m.hp} • POW ${m.power}<br>AGI ${m.agility}`:"Unlock at Stage "+m.unlock}</small>`;
  b.onclick=()=>{s.monster=i;save();startFight()};
  $("monsters").appendChild(b);
 });
 $("abilities").innerHTML="";
 ABILITIES.forEach((a,i)=>{
  let b=document.createElement("button");
  b.className="card"+(i===s.ability?" selected":"");
  b.innerHTML=`<span>${a.icon}</span>${a.name}<small>${a.desc}</small>`;
  b.onclick=()=>{s.ability=i;save();msg("Ability equipped: "+a.icon+" "+a.name)};
  $("abilities").appendChild(b);
 });

 $("playerName").textContent=monster().icon+" "+monster().name;
 $("enemyName").textContent=foe().icon+" "+foe().name;
 $("player").textContent=monster().icon;$("enemy").textContent=foe().icon;
 $("playerHp").style.width=Math.max(0,playerHp/maxHp()*100)+"%";
 $("enemyHp").style.width=Math.max(0,enemyHp/foe().hp*100)+"%";
 $("playerHpText").textContent=Math.max(0,Math.ceil(playerHp))+" HP";
 $("enemyHpText").textContent=Math.max(0,Math.ceil(enemyHp))+" HP";
 $("rage").textContent=Math.floor(rage);
 $("ladder").innerHTML=ENEMIES.map((e,i)=>
  `${i+1<s.stage?"✅ Defeated":i+1===s.stage?"⚔️ Current":"🔒 Locked"} — ${e.icon} ${e.name} (HP ${e.hp})${e.boss?" ⭐ BOSS":""}`
 ).join("<br>");
 let over=playerHp<=0||enemyHp<=0;
 ["clawBtn","biteBtn","guardBtn","dodgeBtn","specialBtn"].forEach(id=>$(id).disabled=busy||over);
}
function effect(t){$("effect").textContent=t;setTimeout(()=>$("effect").textContent="",720)}
function animate(id,cls){let e=$(id);e.classList.remove(cls);void e.offsetWidth;e.classList.add(cls)}

function attack(type){
 if(busy||playerHp<=0||enemyHp<=0)return;
 let dmg=0,label="";
 if(type==="claw"){dmg=monster().power+s.strengthLv*3+Math.random()*6;label="🐾 CLAW!";rage+=15}
 if(type==="bite"){dmg=monster().power+6+s.strengthLv*3+Math.random()*8;label="🦷 BITE!";rage+=18}
 if(type==="special"){
  if(rage<50){msg("🔥 Need 50 rage for "+ability().icon+" "+ability().name);return}
  dmg=ability().damage+s.strengthLv*4;label=ability().icon+" "+ability().name+"!";rage-=50;beep(650);
  if(ability().name==="Ice Freeze")frozen=true;
  if(ability().name==="Poison Claws")poison=3;
  if(ability().name==="Heal Roar"){playerHp=Math.min(maxHp(),playerHp+35);label+=" 💚 +35 HP"}
 }
 // Agility = critical chance
 if(Math.random()*10<monster().agility+s.agilityLv-5){dmg*=1.6;label+=" ⚡ CRITICAL!"}
 enemyHp-=dmg;rage=Math.min(100,rage);busy=true;guarding=dodging=false;
 animate("player","attack");animate("enemy","hit");effect(label);beep(160);
 msg(`You hit ${foe().name} for ${Math.floor(dmg)} damage!`);
 render();setTimeout(enemyTurn,650);
}
function defensive(type){
 if(busy)return;busy=true;
 if(type==="guard"){guarding=true;effect("🛡️ GUARD");msg("Guarding! Damage reduced, rage builds faster.")}
 if(type==="dodge"){dodging=true;animate("player","dodge");effect("💨 DODGE");msg("You dodge! Agility helps avoid attack.")}
 rage=Math.min(100,rage+12);render();setTimeout(enemyTurn,600);
}
function enemyTurn(){
 if(enemyHp<=0)return win();
 if(poison>0){enemyHp-=12;poison--;effect("☠️ POISON -12");msg("Poison damages "+foe().name+"!");render();
  if(enemyHp<=0)return win();}
 if(frozen){frozen=false;effect("❄️ FROZEN!");msg(foe().name+" is frozen and loses turn!");busy=false;render();return}
 let f=foe();
 if(dodging&&Math.random()*10<monster().agility+s.agilityLv){
  effect("💨 DODGED!");msg("You dodged "+f.name+"! Rage +15");
  rage=Math.min(100,rage+15);dodging=false;busy=false;render();return;
 }
 if(Math.random()*10>f.agility+3){msg(f.name+" missed!");busy=false;render();return}
 let dmg=f.power+Math.random()*9;
 if(f.boss&&Math.random()<.25){dmg*=1.7;effect("🌋 BOSS SPECIAL!")}
 if(guarding)dmg*=0.35;
 playerHp-=dmg;rage=Math.min(100,rage+(guarding?20:12));
 animate("enemy","attack");animate("player","hit");
 if(!effect.textContent)effect(guarding?"🛡️ BLOCKED":"💥 HIT!");
 beep(90);
 msg(`${f.name} hits you for ${Math.floor(dmg)} damage!`);
 guarding=dodging=false;busy=false;
 if(playerHp<=0){
  msg("💀 Your monster fainted vs "+f.name+". Upgrade and retry.");
  $("nextBtn").textContent="🔁 Heal & Retry";$("nextBtn").classList.remove("hidden");
 }
 render();
}
function win(){
 s.wins++;busy=false;
 let reward=(foe().boss?90:35)+s.stage*10;s.bones+=reward;
 effect("🏆 VICTORY!");
 if(s.stage>=7){
  msg(`👑 BEAST CHAMPION! You defeated the Beast King! +${reward} 🦴 bones`);
  $("nextBtn").textContent="🏆 Play Championship Again";
 }else{
  let nextMonster=MONSTERS.find(m=>m.unlock===s.stage+1);
  msg(`🏆 ${foe().name} defeated! +${reward} 🦴 bones.${nextMonster?" 🔓 Unlocked "+nextMonster.icon+" "+nextMonster.name+"!":""}`);
  $("nextBtn").textContent=ENEMIES[s.stage].boss?"⚠️ Boss Battle Next":"👾 Next Beast";
 }
 $("nextBtn").classList.remove("hidden");beep(880);save();
}
function upgrade(stat){
 if(s.bones<30){msg("🦴 Need 30 bones! Win fights to earn bones.");return}
 s.bones-=30;s[stat]++;msg("⬆️ Upgrade complete!");beep(760);save();startFight();
}
$("upStrength").onclick=()=>upgrade("strengthLv");
$("upAgility").onclick=()=>upgrade("agilityLv");
$("upHealth").onclick=()=>upgrade("healthLv");
$("clawBtn").onclick=()=>attack("claw");
$("biteBtn").onclick=()=>attack("bite");
$("specialBtn").onclick=()=>attack("special");
$("guardBtn").onclick=()=>defensive("guard");
$("dodgeBtn").onclick=()=>defensive("dodge");
$("nextBtn").onclick=()=>{if(enemyHp<=0)s.stage=s.stage>=7?1:s.stage+1;save();startFight()};
$("resetBtn").onclick=()=>{if(confirm("Reset monster and championship?")){
 s={bones:60,wins:0,stage:1,monster:0,ability:0,strengthLv:1,agilityLv:1,healthLv:1,sound:s.sound};save();startFight()}};
$("soundBtn").onclick=()=>{s.sound=!s.sound;save()};
document.addEventListener("keydown",e=>{
 let k=e.key.toLowerCase();
 if(k==="j")attack("claw");if(k==="k")attack("bite");
 if(k==="l")defensive("guard");if(k==="d")defensive("dodge");
 if(k===" "){e.preventDefault();attack("special")}
});
startFight();