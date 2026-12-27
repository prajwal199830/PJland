const PLACES={
 control:{icon:"🏔️📡",name:"Control Room",desc:"Dead screens. Radio hisses with a pattern... someone is transmitting.",item:null,clue:"📋 Log: 'Day 3: Power failing. Do NOT answer voice outside. It learns voices.'"},
 lab:{icon:"🧪",name:"Abandoned Laboratory",desc:"Frozen samples cracked open from inside. Research notes scattered.",item:"fuse",clue:"🧪 Research: 'Signal from under ice repeats every 13 minutes. It is not human.'"},
 storage:{icon:"📦",name:"Storage Room",desc:"Food, fuel and batteries. Claw marks on inside of door.",item:"battery",clue:"📦 Note: 'Generator needs FUSE + FUEL. Heater drains battery fast.'"},
 medical:{icon:"🏥",name:"Medical Bay",desc:"Empty beds, restraints torn. Patient chart has your name.",item:"medicine",clue:"🏥 Chart: 'Subject hears voice outside. Subject is you. Date: tomorrow.'"},
 generator:{icon:"⚡",name:"Generator Room",desc:"Generator silent and frozen. Fuse slot empty, fuel tank dry.",item:"generator",clue:null},
 radioTower:{icon:"📡❄️",name:"Radio Tower (Outside)",desc:"-40°C wind cuts your skin. Footprints circle tower. Too large. Too many toes.",item:"antenna",clue:"📡 Antenna cable cut... from above. Something climbed it.",outside:true},
 fuelShed:{icon:"⛽❄️",name:"Fuel Shed (Outside)",desc:"Fuel cans buried in snow. In storm, a tall shape stands perfectly still, watching.",item:"fuel",clue:null,outside:true}
};
const SIGNALS=[
 {morse:"••• −−− •••",word:"SOS",meaning:"📻 Decoded SOS: Someone else is alive... or something learned SOS."},
 {morse:"•••• • •−•• •−−•",word:"HELP",meaning:"📻 Decoded HELP: Voice repeats HELP in YOUR voice."},
 {morse:"••• − •− −•−−",word:"STAY",meaning:"📻 Decoded STAY: 'STAY INSIDE. DO NOT OPEN.' Coordinates follow..."}
];
let s=JSON.parse(localStorage.getItem("signalLost")||"null")||newGame();
let heaterOn=false,pendingSignal=null,creatureHere=false;
function newGame(){return{place:"control",temp:-5,battery:80,health:100,power:false,inventory:[],searched:[],decoded:0,moves:0,sound:true,over:false}}
const $=id=>document.getElementById(id);
function has(i){return s.inventory.includes(i)}
function msg(t){$("message").textContent=t}
function log(t){$("log").innerHTML="• "+t+"<br>"+$("log").innerHTML}
function beep(freq=440,dur=.15){if(!s.sound)return;try{let c=new AudioContext(),o=c.createOscillator(),g=c.createGain();
o.type="sine";o.frequency.value=freq;o.connect(g);g.connect(c.destination);g.gain.value=.06;o.start();o.stop(c.currentTime+dur)}catch(e){}}
function save(){localStorage.setItem("signalLost",JSON.stringify(s));render()}

function render(){
 $("temp").textContent=Math.floor(s.temp);
 $("battery").textContent=Math.max(0,Math.floor(s.battery));
 $("power").textContent=s.power?"ON ✅":"OFF ❌";
 $("health").textContent=Math.max(0,Math.floor(s.health));
 $("soundBtn").textContent=s.sound?"🔊":"🔇";
 $("heaterBtn").textContent="🔥 Heater: "+(heaterOn?"ON":"OFF");
 let p=PLACES[s.place];
 $("scene").textContent=creatureHere?"👣🚪":p.icon;
 $("placeName").textContent=p.name;$("placeDesc").textContent=p.desc;

 $("places").innerHTML="";
 Object.entries(PLACES).forEach(([key,place])=>{
  let b=document.createElement("button");
  b.className="placeBtn"+(key===s.place?" current":"")+(place.outside?" outside":"");
  b.innerHTML=`${place.icon} ${place.name}<small>${key===s.place?"You are here":place.outside?"⚠️ Outside: freezing":"Go here"}</small>`;
  b.disabled=key===s.place||s.over||creatureHere||!!pendingSignal;
  b.onclick=()=>moveTo(key);
  $("places").appendChild(b);
 });
 $("signalCount").textContent=`(Signals ${s.decoded}/3)`;
 $("inventory").innerHTML=s.inventory.length?s.inventory.map(i=>"• "+i).join("<br>"):"Empty — find 🔌 Fuse, ⛽ Fuel, fix 📡 Antenna";
 $("searchBtn").disabled=s.over||creatureHere||!!pendingSignal;
 $("radioBtn").disabled=s.over||creatureHere||!!pendingSignal;
 $("creatureBox").classList.toggle("hidden",!creatureHere);
}
function tick(){
 s.moves++;
 // Temperature management
 if(heaterOn&&s.battery>0){s.temp=Math.min(18,s.temp+6);s.battery-=8}
 else if(s.power){s.temp=Math.min(10,s.temp+3)}
 else s.temp-=3;
 if(PLACES[s.place].outside)s.temp-=10;
 if(s.temp<=-20){s.health-=12;msg("🥶 Freezing! Health -12. Go inside / turn heater ON!")}
 if(s.battery<=0){heaterOn=false;s.battery=0}
}
function moveTo(key){
 s.place=key;tick();
 msg(PLACES[key].outside?"❄️ Outside! Temperature dropping fast. Search quickly and return!":"You enter "+PLACES[key].name);
 if(s.moves>4&&Math.random()<0.22)triggerCreature();
 checkDeath();save();
}
$("searchBtn").onclick=()=>{
 let place=PLACES[s.place];tick();
 if(place.item==="generator")return tryGenerator();
 if(s.searched.includes(s.place)){msg("Nothing else. Outside, snow crunches... step... step...");checkDeath();save();return}
 s.searched.push(s.place);
 let found=[];
 if(place.clue&&!s.inventory.includes(place.clue)){s.inventory.push(place.clue);found.push("clue")}
 if(place.item==="fuse"){s.inventory.push("🔌 Fuse");found.push("🔌 Fuse")}
 if(place.item==="fuel"){s.inventory.push("⛽ Fuel Can");found.push("⛽ Fuel Can")}
 if(place.item==="battery"){s.battery=Math.min(100,s.battery+50);found.push("🔋 Battery +50%")}
 if(place.item==="medicine"){s.health=Math.min(100,s.health+35);found.push("💊 Medicine +35 HP")}
 if(place.item==="antenna"){
  if(has("🔧 Antenna Fixed"))found.push("antenna already fixed");
  else{s.inventory.push("🔧 Antenna Fixed");found.push("🔧 Antenna Fixed");beep(700)}
 }
 msg(found.length?"Found: "+found.join(", "):"Nothing found...");
 if(found.length)log(place.name+": "+found.join(", "));
 if(place.outside&&Math.random()<0.35)triggerCreature();
 checkDeath();save();
};
function tryGenerator(){
 if(s.power){msg("⚡ Generator already running. Power ON, station warming.");save();return}
 if(has("🔌 Fuse")&&has("⛽ Fuel Can")){
  s.power=true;s.battery=100;s.temp=Math.max(s.temp,5);
  msg("⚡ GENERATOR RESTORED! Lights on, heater working, radio stronger. Now decode 3 signals + fix antenna!");
  log("⚡ Electricity restored!");beep(220,.4);setTimeout(()=>beep(440,.4),300);
 }else{
  let need=[];if(!has("🔌 Fuse"))need.push("🔌 Fuse (Laboratory)");
  if(!has("⛽ Fuel Can"))need.push("⛽ Fuel (Fuel Shed outside)");
  msg("⚡ Generator needs: "+need.join(" + "));
 }
 checkDeath();save();
}
$("heaterBtn").onclick=()=>{
 if(!heaterOn&&s.battery<=0)return msg("🔋 No battery for heater! Find battery in Storage or restore power.");
 heaterOn=!heaterOn;tick();
 msg(heaterOn?"🔥 Heater ON: temperature rising, battery draining.":"🔥 Heater OFF: battery saved, temperature falling.");
 checkDeath();save();
};

// Radio decode
$("radioBtn").onclick=()=>{
 if(s.decoded>=3)return tryRescue();
 if(!s.power&&s.battery<15)return msg("📻 Radio too weak. Restore power or charge battery.");
 pendingSignal=SIGNALS[s.decoded];
 $("morseText").textContent=pendingSignal.morse;
 $("decodeInput").value="";
 $("decodeBox").classList.remove("hidden");
 msg("📻 Strange transmission... decode Morse code.");beep(880,.12);
 setTimeout(()=>beep(880,.12),250);render();
};
$("decodeBtn").onclick=()=>{
 let ans=$("decodeInput").value.trim().toUpperCase();
 if(ans===pendingSignal.word){
  s.decoded++;
  if(!s.inventory.includes(pendingSignal.meaning))s.inventory.push(pendingSignal.meaning);
  msg(pendingSignal.meaning+" ("+s.decoded+"/3)");log(pendingSignal.meaning);beep(760,.3);
  pendingSignal=null;$("decodeBox").classList.add("hidden");
  if(s.decoded>=3)msg("📡 All signals decoded! Fix antenna (Radio Tower) + Power ON, then press Listen Radio to call rescue.");
 }else{
  s.health-=5;msg("❌ Wrong decode. Signal repeats louder... something outside repeats it too. Health -5");beep(120);
 }
 tick();checkDeath();save();
};
$("closeDecodeBtn").onclick=()=>{pendingSignal=null;$("decodeBox").classList.add("hidden");save()};
function tryRescue(){
 if(s.power&&has("🔧 Antenna Fixed")&&s.decoded>=3){
  s.over=true;
  msg(s.health>=50?
   "🏆 RESCUED: You transmit coordinates. Helicopter lights cut storm at dawn. Below, tall shape watches you leave... still wearing your voice.":
   "🌅 ESCAPE: Rescue arrives, but you keep hearing your voice outside every night since.");
  log("🏆 Rescue called successfully.");beep(880,.5);
 }else{
  let need=[];if(!s.power)need.push("⚡ Restore Power (Generator)");
  if(!has("🔧 Antenna Fixed"))need.push("🔧 Fix Antenna (search Radio Tower)");
  if(s.decoded<3)need.push("📻 Decode "+(3-s.decoded)+" more signals");
  msg("📡 Cannot call rescue yet. Need: "+need.join(", "));
 }
 save();
}

// Creature event
function triggerCreature(){
 creatureHere=true;beep(70,.6);
 msg("👣 Something is outside the door, using your voice...");
 log("👣 Creature at door.");
}
function resolveCreature(action){
 creatureHere=false;tick();
 if(action==="lock"){
  if(Math.random()<.7){msg("🔒 You stay silent. Scratching stops... footprints lead away. For now.")}
  else{s.health-=18;s.temp-=8;msg("💥 It slams door, cold rushes in! Health -18")}
 }else if(action==="light"){
  if(s.power||s.battery>=20){s.battery=Math.max(0,s.battery-15);msg("🔦 Floodlight! Tall shape recoils into storm. Battery -15%");beep(900)}
  else{s.health-=22;msg("🔦 No power for floodlight! It breaks window. Health -22")}
 }else if(action==="open"){
  s.health-=40;s.temp-=15;
  document.body.classList.add("shake");setTimeout(()=>document.body.classList.remove("shake"),450);
  msg("🚪 IT WAS NOT YOU. Health -40! You slam door as it smiles with too many teeth.");beep(60,.7);
 }
 checkDeath();save();
}
$("lockBtn").onclick=()=>resolveCreature("lock");
$("lightBtn").onclick=()=>resolveCreature("light");
$("openBtn").onclick=()=>resolveCreature("open");

function checkDeath(){
 if(s.health<=0&&!s.over){s.over=true;s.health=0;creatureHere=false;
  msg(s.temp<=-20?"🥶 You froze at station. Radio still transmits SOS... in your voice.":"💀 Signal lost forever. Station log ends here. Restart to try again.");beep(60,.8)}
}
$("resetBtn").onclick=()=>{if(confirm("Restart Arctic nightmare?")){s=newGame();heaterOn=false;pendingSignal=null;creatureHere=false;
 $("decodeBox").classList.add("hidden");$("log").innerHTML="";
 msg("Restore electricity, decode signal, call rescue.");log("Day 3: Communication stopped.");save()}};
$("soundBtn").onclick=()=>{s.sound=!s.sound;save()};
if(!$("log").innerHTML)log("Day 3: Communication stopped. Something moves outside.");
render();