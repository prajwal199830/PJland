const WEAPONS=[
 {name:"Knight Sword",icon:"🗡️",damage:12,speed:8,defense:6,special:"⚔️ Holy Slash"},
 {name:"War Axe",icon:"🪓",damage:18,speed:5,defense:4,special:"🪓 Skull Splitter"},
 {name:"Rapier",icon:"🤺",damage:10,speed:10,defense:5,special:"🌪️ Thousand Thrusts"},
 {name:"War Hammer",icon:"🔨",damage:20,speed:4,defense:7,special:"💥 Earthquake Smash"},
 {name:"Twin Daggers",icon:"🔪",damage:11,speed:10,defense:3,special:"🌀 Blade Dance"},
 {name:"Spear & Shield",icon:"🛡️",damage:13,speed:7,defense:10,special:"🛡️ Shield Charge"}
];
const ENEMIES=[
 {name:"Squire Tom",icon:"🧑‍🌾⚔️",hp:100,power:9,style:"balanced",desc:"Balanced fighter"},
 {name:"Berserker Borg",icon:"🦍🪓",hp:140,power:16,style:"aggressive",desc:"Aggressive: heavy damage, rarely blocks"},
 {name:"Duelist Vera",icon:"🤺",hp:110,power:11,style:"fast",desc:"Fast: often dodges your attacks"},
 {name:"Shield Knight",icon:"🛡️⚔️",hp:160,power:12,style:"defensive",desc:"Defensive: blocks often, parry her"},
 {name:"Assassin Shade",icon:"🥷🔪",hp:120,power:15,style:"tricky",desc:"Tricky: critical hits from shadows"},
 {name:"Champion King",icon:"👑⚔️",hp:220,power:18,style:"champion",desc:"Champion: fast + strong + blocks"}
];
let s=JSON.parse(localStorage.getItem("bladeMasters")||"null")||{wins:0,round:1,weapon:0,sound:true};
let playerHp,enemyHp,stamina,energy,blocking=false,parryReady=false,dodging=false,busy=false;
const $=id=>document.getElementById(id);
function weapon(){return WEAPONS[s.weapon]}
function foe(){return ENEMIES[Math.min(s.round-1,5)]}
function msg(t){$("message").textContent=t}
function beep(f=300){if(!s.sound)return;try{let c=new AudioContext(),o=c.createOscillator(),g=c.createGain();
o.type="triangle";o.frequency.value=f;o.connect(g);g.connect(c.destination);g.gain.value=.06;o.start();o.stop(c.currentTime+.18)}catch(e){}}
function save(){localStorage.setItem("bladeMasters",JSON.stringify(s));render()}
function startFight(){
 playerHp=130;enemyHp=foe().hp;stamina=100;energy=0;
 blocking=parryReady=dodging=busy=false;
 $("nextBtn").classList.add("hidden");
 msg(`🏟️ Round ${s.round}: VS ${foe().name} — ${foe().desc}`);
 render();
}
function render(){
 $("wins").textContent=s.wins;$("round").textContent=s.round;
 $("soundBtn").textContent=s.sound?"🔊":"🔇";
 $("weapons").innerHTML="";
 WEAPONS.forEach((w,i)=>{
  let b=document.createElement("button");
  b.className="weaponCard"+(i===s.weapon?" selected":"");
  b.innerHTML=`<span>${w.icon}</span>${w.name}<small>DMG ${w.damage} • SPD ${w.speed}<br>DEF ${w.defense}<br>${w.special}</small>`;
  b.onclick=()=>{s.weapon=i;save();startFight()};
  $("weapons").appendChild(b);
 });
 $("enemyName").textContent=foe().name;
 $("player").textContent="🤺"+weapon().icon;
 $("enemy").textContent=foe().icon;
 $("playerHp").style.width=Math.max(0,playerHp/130*100)+"%";
 $("enemyHp").style.width=Math.max(0,enemyHp/foe().hp*100)+"%";
 $("playerHpText").textContent=Math.max(0,Math.ceil(playerHp))+" HP";
 $("enemyHpText").textContent=Math.max(0,Math.ceil(enemyHp))+" HP";
 $("stamina").textContent=Math.floor(stamina);$("energy").textContent=Math.floor(energy);
 $("ladder").innerHTML=ENEMIES.map((e,i)=>
  `${i+1<s.round?"✅ Defeated":i+1===s.round?"⚔️ Current":"🔒 Locked"} — ${e.icon} ${e.name} <small>(${e.desc})</small>`
 ).join("<br>");
 let over=playerHp<=0||enemyHp<=0;
 ["slashBtn","heavyBtn","shieldBtn","dodgeBtn","parryBtn","specialBtn"].forEach(id=>$(id).disabled=busy||over);
 $("parryBtn").textContent=parryReady?"✨ PARRY READY!":"✨ Parry";
}
function effect(t){$("effect").textContent=t;setTimeout(()=>$("effect").textContent="",700)}
function animate(id,cls){let e=$(id);e.classList.remove(cls);void e.offsetWidth;e.classList.add(cls)}

function attack(type){
 if(busy||playerHp<=0||enemyHp<=0)return;
 let cost=type==="heavy"?30:type==="slash"?15:0;
 if(stamina<cost){msg("😮‍💨 Not enough stamina! Block/Dodge to recover stamina.");return}
 let dmg=0,label="";
 if(type==="slash"){dmg=weapon().damage+Math.random()*6;label="🗡️ SLASH!";energy+=14}
 if(type==="heavy"){dmg=weapon().damage+14+Math.random()*10;label="⚔️ HEAVY!";energy+=20}
 if(type==="special"){
  if(energy<50){msg("✨ Need 50 energy for "+weapon().special);return}
  dmg=weapon().damage+30+Math.random()*15;label=weapon().special+"!";energy-=50;beep(700);
 }
 stamina-=cost;
 // Enemy style defense
 let f=foe();
 if(f.style==="fast"&&Math.random()<.35){effect("💨 DODGED!");msg(f.name+" dodged your attack! Use Parry timing / Special.");busy=true;render();setTimeout(enemyTurn,650);return}
 if((f.style==="defensive"||f.style==="champion")&&Math.random()<.35){
  dmg*=0.3;label+=" 🛡️ BLOCKED";parryReady=true;
  msg(f.name+" blocked! Your next Parry will counter strongly.");
 }
 enemyHp-=dmg;energy=Math.min(100,energy);
 busy=true;blocking=dodging=false;
 animate("player","attack");animate("enemy","hit");effect(label);beep(520);
 msg(`You hit ${f.name} for ${Math.floor(dmg)} damage!`);
 render();setTimeout(enemyTurn,650);
}
function defensive(type){
 if(busy)return;
 busy=true;
 if(type==="shield"){blocking=true;stamina=Math.min(100,stamina+18);effect("🛡️ SHIELD");msg("Shield up! Damage reduced, stamina +18.")}
 if(type==="dodge"){dodging=true;stamina=Math.max(0,stamina-10);animate("player","dodge");effect("💨 DODGE");msg("You dodge sideways...")}
 if(type==="parry"){
  if(parryReady){
   // Instant counter damage
   let dmg=weapon().damage+20;enemyHp-=dmg;parryReady=false;energy=Math.min(100,energy+25);
   animate("player","attack");animate("enemy","hit");effect("✨ PARRY COUNTER!");
   msg(`Perfect parry counter! ${Math.floor(dmg)} damage!`);beep(900);
   render();setTimeout(enemyTurn,650);return;
  }
  blocking=true;effect("✨ PARRY STANCE");msg("Parry stance: if enemy attacks, you counter automatically.");
  s._parryStance=true;
 }
 energy=Math.min(100,energy+8);render();setTimeout(enemyTurn,600);
}
function enemyTurn(){
 if(enemyHp<=0)return win();
 let f=foe(),hitChance=.75;
 if(f.style==="aggressive")hitChance=.9;
 if(f.style==="defensive")hitChance=.6;
 if(Math.random()>hitChance){msg(f.name+" missed!");busy=false;stamina=Math.min(100,stamina+10);render();return}

 if(dodging&&Math.random()<.75){
  effect("💨 DODGED!");msg("You dodged "+f.name+"'s attack! Energy +15");
  energy=Math.min(100,energy+15);dodging=false;busy=false;render();return;
 }
 let dmg=f.power+Math.random()*8;
 if(f.style==="tricky"&&Math.random()<.3){dmg*=1.8;effect("🔪 CRITICAL!")}
 if(s._parryStance){
  let counter=weapon().damage+14;enemyHp-=counter;
  effect("✨ PARRIED!");msg(`You parried and countered for ${Math.floor(counter)} damage!`);
  s._parryStance=false;blocking=false;busy=false;beep(900);
  if(enemyHp<=0)return win();
  render();return;
 }
 if(blocking){dmg=Math.max(1,dmg-weapon().defense-8);effect("🛡️ BLOCKED");parryReady=true}
 else effect("💥 HIT!");
 playerHp-=dmg;energy=Math.min(100,energy+10);stamina=Math.min(100,stamina+8);
 animate("enemy","attack");animate("player","hit");beep(140);
 msg(`${f.name} hits you for ${Math.floor(dmg)} damage!${blocking?" Press Parry to counter!":""}`);
 blocking=dodging=false;busy=false;
 if(playerHp<=0){
  msg("💀 Defeated by "+f.name+". Retry or change weapon.");
  $("nextBtn").textContent="🔁 Retry Fight";$("nextBtn").classList.remove("hidden");
 }
 render();
}
function win(){
 s.wins++;busy=false;effect("🏆 VICTORY!");
 if(s.round>=6){
  msg("👑 TOURNAMENT CHAMPION! You are the Blade Master of the Sword Arena!");
  $("nextBtn").textContent="🏆 Play Tournament Again";
 }else{
  msg("🏆 Victory over "+foe().name+"! Next tournament opponent unlocked.");
  $("nextBtn").textContent="🏟️ Next Tournament Fight";
 }
 $("nextBtn").classList.remove("hidden");beep(880);save();
}
$("slashBtn").onclick=()=>attack("slash");
$("heavyBtn").onclick=()=>attack("heavy");
$("specialBtn").onclick=()=>attack("special");
$("shieldBtn").onclick=()=>defensive("shield");
$("dodgeBtn").onclick=()=>defensive("dodge");
$("parryBtn").onclick=()=>defensive("parry");
$("nextBtn").onclick=()=>{if(enemyHp<=0)s.round=s.round>=6?1:s.round+1;save();startFight()};
$("resetBtn").onclick=()=>{if(confirm("Restart tournament?")){s={wins:0,round:1,weapon:s.weapon,sound:s.sound};save();startFight()}};
$("soundBtn").onclick=()=>{s.sound=!s.sound;save()};
document.addEventListener("keydown",e=>{
 let k=e.key.toLowerCase();
 if(k==="j")attack("slash");if(k==="k")attack("heavy");
 if(k==="l")defensive("shield");if(k==="d")defensive("dodge");
 if(k==="p")defensive("parry");
 if(k===" "){e.preventDefault();attack("special")}
});
startFight();