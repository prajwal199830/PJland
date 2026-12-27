const PLANET_DATA=[
["Terra Prime","🌍",50,50,"home",0],["Pyros","🔥",18,22,"resource",25],
["Aquara","🌊",82,20,"resource",30],["Verdania","🌿",28,78,"resource",35],
["Frostion","❄️",72,78,"resource",40],["Zyphos","🪐",12,52,"enemy",45],
["Krylon","☄️",88,52,"enemy",60],["Nebulon","🌌",38,18,"resource",55],
["Obsidia","🌑",62,34,"enemy",80],["Auroria","✨",45,86,"resource",70],
["Vex Prime","👽",90,88,"enemy",110],["Galactica Core","👑",58,62,"enemy",150]
];
let s=JSON.parse(localStorage.getItem("galaxyCommander")||"null")||newGame();
let selected=0;
function newGame(){return{cycle:1,credits:180,fuel:120,alloys:70,energy:60,fleet:30,light:false,sound:true,
planets:PLANET_DATA.map((p,i)=>({name:p[0],icon:p[1],x:p[2],y:p[3],type:p[4],power:p[5],
discovered:i===0,owned:i===0,station:false,mined:0}))}}
const $=id=>document.getElementById(id);
function ownedCount(){return s.planets.filter(p=>p.owned).length}
function stationCount(){return s.planets.filter(p=>p.station).length}
function rank(){let n=ownedCount();return n>=12?"Galaxy Emperor 👑":n>=9?"Galaxy Commander 🌌":n>=6?"Star Lord ⭐":n>=3?"Captain 🚀":"Explorer 🔭"}
function msg(t){$("message").textContent=t}
function beep(ok){if(!s.sound)return;try{let c=new AudioContext(),o=c.createOscillator(),g=c.createGain();
o.frequency.value=ok?820:190;o.connect(g);g.connect(c.destination);g.gain.value=.07;o.start();o.stop(c.currentTime+.18)}catch(e){}}
function canPay(c){return Object.entries(c).every(([k,v])=>s[k]>=v)}
function pay(c){Object.entries(c).forEach(([k,v])=>s[k]-=v)}
function save(){localStorage.setItem("galaxyCommander",JSON.stringify(s));render()}

function render(){
 ["cycle","credits","fuel","alloys","energy","fleet"].forEach(k=>$(k).textContent=Math.floor(s[k]));
 $("owned").textContent=ownedCount();$("stations").textContent=stationCount();$("rank").textContent=rank();
 document.body.classList.toggle("light",s.light);$("soundBtn").textContent=s.sound?"🔊":"🔇";

 $("galaxy").innerHTML="";
 s.planets.forEach((p,i)=>{
  let b=document.createElement("button");
  b.className="planet"+(i===selected?" selected":"")+(p.owned?" owned":p.discovered&&p.type==="enemy"?" enemy":"");
  b.style.left=p.x+"%";b.style.top=p.y+"%";
  b.innerHTML=`${p.discovered?p.icon:"❓"}<small>${p.discovered?p.name:"Unknown"}${p.station?" 🛸":""}${p.owned?" ✅":""}</small>`;
  b.onclick=()=>{selected=i;render()};
  $("galaxy").appendChild(b);
 });

 let p=s.planets[selected];
 $("planetName").textContent=p.discovered?`${p.icon} ${p.name}`:"❓ Unknown Planet";
 $("planetInfo").textContent=!p.discovered?"Not discovered yet. Send probes to reveal it.":
  p.owned?`Your planet ${p.station?"with Space Station 🛸":""}. Produces resources every cycle. Mine for extra.`:
  p.type==="enemy"?`⚠️ Enemy controlled. Enemy fleet power: ${p.power}. Your fleet: ${s.fleet}. Attack only if stronger!`:
  `Resource planet. Enemy/defense power: ${p.power}. Colonize peacefully or attack.`;

 $("discoverBtn").disabled=p.discovered;
 $("colonizeBtn").disabled=!p.discovered||p.owned||p.type==="enemy";
 $("battleBtn").disabled=!p.discovered||p.owned;
 $("stationBtn").disabled=!p.owned||p.station;
 $("mineBtn").disabled=!p.owned;

 let goals=[
  [s.planets.filter(p=>p.discovered).length>=6,"Discover 6 planets"],
  [ownedCount()>=4,"Control 4 planets"],[stationCount()>=2,"Build 2 Space Stations"],
  [s.fleet>=120,"Reach 120 Fleet Power"],[ownedCount()>=8,"Control 8 planets"],
  [ownedCount()>=12,"Conquer all 12 planets 👑"]
 ];
 $("goals").innerHTML=goals.map(g=>`${g[0]?"✅":"⬜"} ${g[1]}`).join("<br>");
}

$("discoverBtn").onclick=()=>{
 let p=s.planets[selected];
 if(!canPay({fuel:15}))return msg("❌ Need 15 fuel. Buy fuel below.");
 pay({fuel:15});p.discovered=true;
 msg(`🔭 Discovered ${p.icon} ${p.name}! ${p.type==="enemy"?"Enemy fleet power "+p.power:"Resource planet, power "+p.power}`);
 beep(true);save();
};
$("colonizeBtn").onclick=()=>{
 let p=s.planets[selected],cost={credits:50,fuel:20};
 if(!canPay(cost))return msg("❌ Need 50 credits and 20 fuel.");
 pay(cost);p.owned=true;s.credits+=20;
 msg(`🪐 Colonized ${p.name}! It will produce resources every cycle.`);beep(true);save();
};
$("battleBtn").onclick=()=>{
 let p=s.planets[selected];
 if(!canPay({fuel:25}))return msg("❌ Fleet movement needs 25 fuel.");
 pay({fuel:25});
 let luck=Math.floor(Math.random()*31)-10; // -10 to +20
 let attack=s.fleet+luck;
 if(attack>=p.power){
  let loss=Math.floor(p.power/4);s.fleet=Math.max(5,s.fleet-loss);p.owned=true;
  let loot=40+p.power;s.credits+=loot;s.alloys+=20;
  msg(`⚔️ Victory at ${p.name}! Attack ${attack} vs ${p.power}. Lost ${loss} fleet, looted ${loot} credits.`);
  beep(true);
 }else{
  let loss=Math.floor(s.fleet*0.35);s.fleet=Math.max(5,s.fleet-loss);
  msg(`💥 Defeat at ${p.name}! Attack ${attack} vs ${p.power}. Lost ${loss} fleet. Build warships and retry.`);
  beep(false);
 }
 if(ownedCount()>=12)msg("👑 GALAXY CONQUERED! You are Galaxy Emperor!");
 save();
};
$("stationBtn").onclick=()=>{
 let p=s.planets[selected],cost={credits:80,alloys:40};
 if(!canPay(cost))return msg("❌ Need 80 credits and 40 alloys.");
 pay(cost);p.station=true;s.fleet+=15;
 msg(`🛸 Space Station built at ${p.name}! +15 fleet defense, more income per cycle.`);beep(true);save();
};
$("mineBtn").onclick=()=>{
 let p=s.planets[selected];
 if(!canPay({fuel:10}))return msg("❌ Need 10 fuel to mine.");
 pay({fuel:10});p.mined++;
 let alloys=15+Math.floor(Math.random()*20),credits=10+Math.floor(Math.random()*25);
 s.alloys+=alloys;s.credits+=credits;
 msg(`⛏️ Mined ${p.name}: +${alloys} alloys, +${credits} credits.`);beep(true);save();
};
$("buildShipBtn").onclick=()=>{
 let cost={credits:60,alloys:30,energy:20};
 if(!canPay(cost))return msg("❌ Need 60 credits, 30 alloys, 20 energy.");
 pay(cost);s.fleet+=25;msg(`🛰️ Warship built! Fleet Power now ${s.fleet}.`);beep(true);save();
};
$("refuelBtn").onclick=()=>{
 if(!canPay({credits:40}))return msg("❌ Need 40 credits.");
 pay({credits:40});s.fuel+=50;msg("⛽ +50 fuel loaded.");save();
};
$("nextCycleBtn").onclick=()=>{
 s.cycle++;
 let n=ownedCount(),st=stationCount();
 let credits=n*18+st*25,alloys=n*8,energy=n*10+st*10,fuel=st*12;
 s.credits+=credits;s.alloys+=alloys;s.energy+=energy;s.fuel+=fuel;

 let event="";
 if(Math.random()<0.22){
  let r=Math.random();
  if(r<.33){s.credits+=60;event=" 🎁 Space trader paid 60 credits!"}
  else if(r<.66){s.fuel=Math.max(0,s.fuel-20);event=" ☄️ Asteroid storm! Lost 20 fuel."}
  else{s.energy+=40;event=" ☀️ Solar flare captured! +40 energy."}
 }
 // Enemy counterattack on owned non-home planet
 let targets=s.planets.filter((p,i)=>p.owned&&i!==0);
 if(s.cycle>4&&targets.length&&Math.random()<0.18){
  let target=targets[Math.floor(Math.random()*targets.length)];
  let enemy=30+s.cycle*4;
  if(s.fleet>=enemy){s.credits+=50;event+=` ⚔️ Enemy attacked ${target.name} and was defeated! +50 credits.`}
  else{target.owned=false;target.station=false;event+=` 💥 Enemy recaptured ${target.name}! Build fleet and take it back.`}
 }
 msg(`Cycle ${s.cycle}: +${credits} credits, +${alloys} alloys, +${energy} energy, +${fuel} fuel.${event}`);
 save();
};
$("resetBtn").onclick=()=>{if(confirm("Start new galaxy?")){s=newGame();selected=0;msg("New galaxy started, Commander!");save()}};
$("darkBtn").onclick=()=>{s.light=!s.light;save()};
$("soundBtn").onclick=()=>{s.sound=!s.sound;save()};
render();