const JOBS=[
 {id:"food",icon:"🍞",name:"Gather Food"},
 {id:"water",icon:"💧",name:"Collect Water"},
 {id:"wood",icon:"🪵",name:"Chop Wood"},
 {id:"build",icon:"🏗️",name:"Build / Repair"},
 {id:"guard",icon:"🛡️",name:"Guard"},
 {id:"rest",icon:"💊",name:"Heal / Rest"}
];
let s=JSON.parse(localStorage.getItem("survivalNation")||"null")||newGame();
let halfRations=false,pendingEvent=null;
function newGame(){return{day:1,food:25,water:25,wood:20,medicine:3,shelters:1,morale:70,dark:false,sound:true,over:false,
survivors:[
 {name:"Arjun",icon:"🧑",skill:"Hunter",hp:100,job:"food"},
 {name:"Priya",icon:"👩",skill:"Doctor",hp:100,job:"rest"},
 {name:"Ravi",icon:"🧔",skill:"Builder",hp:100,job:"wood"},
 {name:"Sana",icon:"👧",skill:"Scout",hp:100,job:"water"},
 {name:"Kiran",icon:"👦",skill:"Guard",hp:100,job:"guard"}
]}}
const $=id=>document.getElementById(id);
const alive=()=>s.survivors.filter(x=>x.hp>0);
function defense(){return alive().filter(x=>x.job==="guard").length*15+s.shelters*10}
function msg(t){$("message").textContent=t}
function log(t){$("log").innerHTML=`Day ${s.day}: ${t}<br>`+$("log").innerHTML}
function beep(ok){if(!s.sound)return;try{let c=new AudioContext(),o=c.createOscillator(),g=c.createGain();
o.frequency.value=ok?760:190;o.connect(g);g.connect(c.destination);g.gain.value=.06;o.start();o.stop(c.currentTime+.16)}catch(e){}}
function save(){localStorage.setItem("survivalNation",JSON.stringify(s));render()}

function render(){
 ["day","food","water","wood","medicine","shelters","morale"].forEach(k=>$(k).textContent=Math.floor(s[k]));
 $("alive").textContent=alive().length;$("defense").textContent=defense();
 $("progressBar").style.width=(s.day/30*100)+"%";
 document.body.classList.toggle("dark",s.dark);$("soundBtn").textContent=s.sound?"🔊":"🔇";
 $("endDayBtn").disabled=s.over||!!pendingEvent;

 $("survivors").innerHTML="";
 s.survivors.forEach((p,i)=>{
  let job=JOBS.find(j=>j.id===p.job);
  let div=document.createElement("div");div.className="card"+(p.hp<=0?" dead":"");
  div.innerHTML=`<div class="avatar">${p.hp>0?p.icon:"💀"}</div><b>${p.name}</b><br>
   <small>${p.skill} • HP ${Math.max(0,Math.floor(p.hp))}/100</small>
   <div class="hpbar"><div style="width:${Math.max(0,p.hp)}%"></div></div>`;
  let btn=document.createElement("button");
  btn.textContent=p.hp>0?`${job.icon} ${job.name}`:"Dead";
  btn.disabled=p.hp<=0||s.over;
  btn.onclick=()=>{
   let idx=JOBS.findIndex(j=>j.id===p.job);
   p.job=JOBS[(idx+1)%JOBS.length].id;save();
  };
  div.appendChild(btn);$("survivors").appendChild(div);
 });
}

const EVENTS=[
 {title:"🧑 Stranger at Gate",text:"A hungry stranger asks to join. He may help, or may steal.",
  a:"✅ Let him join (-5 food)",b:"❌ Turn him away (-5 morale)",
  doA(){s.food=Math.max(0,s.food-5);
   if(Math.random()<.7){s.survivors.push({name:"Guest"+s.day,icon:"🧑‍🤝‍🧑",skill:"Helper",hp:80,job:"food"});return "Stranger joined your group!"}
   s.food=Math.max(0,s.food-10);return "Stranger stole 10 food and ran!"},
  doB(){s.morale-=5;return "You turned him away. Morale -5."}},
 {title:"🐺 Wolf Attack",text:"Wolves circle the camp at night!",
  a:"🛡️ Fight them",b:"🍞 Throw food to distract (-8 food)",
  doA(){if(defense()>=30){s.food+=12;return "Guards won! +12 food from hunt."}
   hurtRandom(25);return "Wolves injured a survivor! Need more guards/shelters."},
  doB(){s.food=Math.max(0,s.food-8);return "Wolves ate the food and left."}},
 {title:"🌧️ Heavy Rain",text:"Rain fills containers but damages shelter.",
  a:"💧 Collect rain (+20 water)",b:"🏠 Repair shelter (-10 wood)",
  doA(){s.water+=20;if(Math.random()<.5){hurtRandom(10);return "+20 water, but someone got sick in rain."}return "+20 water collected!"},
  doB(){s.wood=Math.max(0,s.wood-10);s.morale+=5;return "Shelter repaired. Morale +5."}},
 {title:"🤒 Sickness Spreads",text:"A survivor is very sick.",
  a:"💊 Use medicine (-1)",b:"🙏 Wait and hope",
  doA(){if(s.medicine>0){s.medicine--;healWeakest(35);return "Medicine worked. Weakest survivor healed."}
   hurtRandom(20);return "No medicine left! Survivor got worse."},
  doB(){if(Math.random()<.5){healWeakest(10);return "Luckily they recovered a little."}
   hurtRandom(30);return "Sickness got worse!"}},
 {title:"🎁 Abandoned Truck",text:"You found a truck with supplies. It may be trapped.",
  a:"🔍 Search truck",b:"🚶 Leave it safely",
  doA(){if(Math.random()<.65){s.food+=18;s.medicine+=2;return "Found +18 food, +2 medicine!"}
   hurtRandom(20);return "Trap! A survivor was injured."},
  doB(){return "You left safely. No risk, no reward."}},
 {title:"🔥 Fire in Camp",text:"Fire spreads near wood storage!",
  a:"💧 Use water (-15 water)",b:"🪵 Let wood burn (-20 wood)",
  doA(){s.water=Math.max(0,s.water-15);return "Fire stopped with water."},
  doB(){s.wood=Math.max(0,s.wood-20);s.morale-=5;return "Wood burned. Morale -5."}}
];
function hurtRandom(n){let a=alive();if(!a.length)return;
 let p=a[Math.floor(Math.random()*a.length)];p.hp-=n;log(`${p.name} lost ${n} HP.`)}
function healWeakest(n){let a=alive().sort((x,y)=>x.hp-y.hp);if(a[0])a[0].hp=Math.min(100,a[0].hp+n)}

function showEvent(){
 pendingEvent=EVENTS[Math.floor(Math.random()*EVENTS.length)];
 $("eventTitle").textContent=pendingEvent.title;
 $("eventText").textContent=pendingEvent.text;
 $("choiceABtn").textContent=pendingEvent.a;
 $("choiceBBtn").textContent=pendingEvent.b;
 $("eventBox").classList.remove("hidden");
 msg("⚠️ Difficult decision! Choose one option.");
 render();
}
function resolveEvent(choice){
 if(!pendingEvent)return;
 let result=choice==="A"?pendingEvent.doA():pendingEvent.doB();
 log(pendingEvent.title+" — "+result);msg(result);
 pendingEvent=null;$("eventBox").classList.add("hidden");
 checkDeaths();save();
}
$("choiceABtn").onclick=()=>resolveEvent("A");
$("choiceBBtn").onclick=()=>resolveEvent("B");

function checkDeaths(){
 s.survivors.forEach(p=>{
  if(p.hp<=0&&!p.deadLogged){p.hp=0;p.deadLogged=true;s.morale-=15;log(`💀 ${p.name} did not survive.`)}
 });
 s.morale=Math.max(0,Math.min(100,s.morale));
 if(alive().length===0){s.over=true;msg(`💀 No survivors left on Day ${s.day}. Reset to try again.`)}
}

$("endDayBtn").onclick=()=>{
 if(s.over||pendingEvent)return;
 let gains={food:0,water:0,wood:0};
 alive().forEach(p=>{
  let bonus=(p.skill==="Hunter"&&p.job==="food")||(p.skill==="Builder"&&p.job==="wood")||
            (p.skill==="Scout"&&p.job==="water")||(p.skill==="Guard"&&p.job==="guard")?3:0;
  if(p.job==="food")gains.food+=6+bonus+Math.floor(Math.random()*4);
  if(p.job==="water")gains.water+=6+bonus+Math.floor(Math.random()*4);
  if(p.job==="wood")gains.wood+=6+bonus+Math.floor(Math.random()*4);
  if(p.job==="build"){s.wood+=2;if(Math.random()<.25){s.medicine++;log(p.name+" found medicine while building.")}}
  if(p.job==="rest"){let heal=p.skill==="Doctor"?18:10;p.hp=Math.min(100,p.hp+heal)}
 });
 s.food+=gains.food;s.water+=gains.water;s.wood+=gains.wood;

 let need=alive().length;
 let eat=halfRations?Math.ceil(need/2):need;
 s.food-=eat;s.water-=eat;
 let problems=[];
 if(s.food<0){s.food=0;alive().forEach(p=>p.hp-=14);s.morale-=12;problems.push("🍞 Starvation! Everyone -14 HP")}
 if(s.water<0){s.water=0;alive().forEach(p=>p.hp-=16);s.morale-=12;problems.push("💧 No water! Everyone -16 HP")}
 if(halfRations){s.morale-=6;problems.push("Half rations: morale -6");halfRations=false}

 // Shelter capacity: 3 per shelter, others suffer at night
 let exposed=Math.max(0,alive().length-s.shelters*3);
 if(exposed>0){alive().slice(-exposed).forEach(p=>p.hp-=8);problems.push(`🏠 ${exposed} survivor(s) slept outside -8 HP`)}
 if(s.morale<30){alive().forEach(p=>p.hp-=5);problems.push("😞 Low morale! Everyone -5 HP")}
 else if(s.morale>70)alive().forEach(p=>p.hp=Math.min(100,p.hp+3));

 log(`Collected +${gains.food} food, +${gains.water} water, +${gains.wood} wood. Consumed ${eat} food/water. ${problems.join(" ")}`);
 checkDeaths();

 if(s.day>=30&&alive().length>0){
  s.over=true;
  msg(`🏆 YOU SURVIVED 30 DAYS! ${alive().length} survivor(s) alive. Morale ${Math.floor(s.morale)}%.`);
  log("🏆 Survival Nation victory!");beep(true);save();return;
 }
 s.day++;
 msg(problems.length?problems.join(" "):`Day ${s.day} begins. Keep everyone fed and sheltered.`);
 beep(problems.length===0);
 save();
 if(s.day%2===0&&Math.random()<0.75)showEvent();
};
$("shelterBtn").onclick=()=>{
 if(s.wood<30)return msg("❌ Need 30 wood for shelter. Assign Chop Wood jobs.");
 s.wood-=30;s.shelters++;s.morale=Math.min(100,s.morale+8);
 msg(`🏠 Shelter built! Now protects ${s.shelters*3} people.`);log("Built a shelter.");beep(true);save();
};
$("rationBtn").onclick=()=>{halfRations=true;msg("🍞 Half rations set for today. End Day to apply.");beep(true)};
$("resetBtn").onclick=()=>{if(confirm("Start new survival?")){s=newGame();pendingEvent=null;halfRations=false;
 $("eventBox").classList.add("hidden");$("log").innerHTML="";msg("Day 1: Assign jobs and survive 30 days.");save()}};
$("darkBtn").onclick=()=>{s.dark=!s.dark;save()};
$("soundBtn").onclick=()=>{s.sound=!s.sound;save()};
render();
if(!$("log").innerHTML)log("Group arrived with limited supplies. Survive 30 days.");