const ELEMENTS=[
["H","Hydrogen"],["He","Helium"],["O","Oxygen"],["C","Carbon"],["N","Nitrogen"],
["Na","Sodium"],["Cl","Chlorine"],["Fe","Iron"],["Au","Gold"],["Ag","Silver"],
["Cu","Copper"],["Zn","Zinc"],["Ca","Calcium"],["K","Potassium"],["Al","Aluminium"],
["Si","Silicon"],["S","Sulfur"],["P","Phosphorus"],["Mg","Magnesium"],["Pb","Lead"]
];

const MIX=[
["H + H + O = ?","💧","Water (H₂O)",["Salt","Carbon dioxide","Oxygen gas"],"We drink it"],
["Na + Cl = ?","🧂","Salt (NaCl)",["Sugar","Water","Soda"],"Used in food"],
["C + O + O = ?","🌫️","Carbon dioxide (CO₂)",["Water","Methane","Oxygen"],"Plants absorb it"],
["C + H + H + H + H = ?","🔥","Methane (CH₄)",["CO₂","Salt","Ammonia"],"Natural gas"],
["N + H + H + H = ?","⚗️","Ammonia (NH₃)",["Water","Methane","Salt"],"Used in fertilizers"],
["Ca + C + O₃ = ?","🪨","Calcium carbonate",["Salt","Sugar","Rust"],"Found in limestone"],
["Fe + O + water = ?","🟠","Rust",["Gold","Salt","Glass"],"Iron turns orange-brown"],
["H + Cl = ?","🧪","Hydrochloric acid",["Water","Salt","Vinegar"],"Strong acid, in stomach"],
["Na + H + C + O₃ = ?","🍞","Baking soda",["Salt","Sugar","Soap"],"Makes cakes rise"],
["C₆H₁₂O₆ is?","🍬","Glucose / Sugar",["Salt","Protein","Fat"],"Plants make it"]
];

const EXPERIMENTS=[
["Ice is heated. What happens?","🧊","Melts into water",["Freezes more","Turns to gas directly","Becomes metal"],"Solid → Liquid"],
["Water is boiled at 100°C. It becomes?","♨️","Steam",["Ice","Salt","Oxygen only"],"Liquid → Gas"],
["Vinegar + Baking soda = ?","🫧","Bubbles of CO₂",["Ice","Fire","Magnet"],"Fizzing reaction"],
["Plant in sunlight makes food by?","🌱","Photosynthesis",["Respiration only","Evaporation","Gravity"],"Needs CO₂ + water"],
["Magnet attracts which metal best?","🧲","Iron",["Gold","Plastic","Wood"],"Magnetic material"],
["Oil and water mixed will?","🫗","Separate in layers",["Fully dissolve","Become salt","Freeze"],"Oil floats on water"],
["Red litmus in acid turns?","🧪","Red stays red / blue turns red",["Green","Black","Yellow"],"Acid test"],
["Which gas do we breathe in to live?","🫁","Oxygen",["CO₂","Nitrogen only","Helium"],"O₂"],
["Which gas do plants release?","🌳","Oxygen",["CO₂","Smoke","Hydrogen"],"During photosynthesis"],
["Salt dissolves faster in?","🧂","Hot water, stirred",["Cold still water","Oil","Ice"],"Heat + stirring helps"],
["Shadow is formed because light?","🔦","Travels straight and is blocked",["Bends around everything","Stops in air","Turns to sound"],"Opaque object"],
["Which is a conductor of electricity?","⚡","Copper wire",["Rubber","Wood","Plastic"],"Metals conduct"]
];

const PHYSICS=[
["Which force pulls objects to Earth?","🌍","Gravity",["Magnetism","Friction","Electricity"],"Newton"],
["Heavier and lighter ball dropped together (no air) will?","⚽","Land together",["Heavy first","Light first","Float"],"Gravity same for all"],
["Pushing a box harder makes it?","📦","Accelerate more",["Stop","Become lighter","Float"],"Force = mass × acceleration"],
["Friction helps us to?","👟","Walk without slipping",["Fly","See","Hear"],"Grip"],
["Speed = ?","🏎️","Distance ÷ Time",["Time ÷ Distance","Mass × Time","Force ÷ Area"],"km/h"],
["Which travels fastest?","💡","Light",["Sound","Car","Plane"],"300,000 km/s"],
["Sound cannot travel through?","🔇","Vacuum (empty space)",["Air","Water","Metal"],"Needs medium"],
["Rainbow is formed by light?","🌈","Refraction in water drops",["Reflection only","Gravity","Magnetism"],"Splitting colours"],
["Lever helps us to?","⚖️","Lift heavy load with less force",["Create energy","Stop time","Make gravity"],"Simple machine"],
["Unit of force is?","💪","Newton",["Joule","Watt","Volt"],"N"],
["Electric current unit is?","🔌","Ampere",["Volt","Ohm only","Watt"],"A"],
["Moon shines because it?","🌙","Reflects sunlight",["Makes own light","Burns","Is electric"],"No own light"]
];

const EQUIPMENT=[
["🥽","Safety Goggles"],["🧤","Lab Gloves"],["⚗️","Beaker"],["🧪","Test Tube"],
["🌡️","Thermometer"],["⚖️","Balance Scale"],["🔬","Microscope"],["🧲","Super Magnet"],
["🔭","Telescope"],["🤖","Lab Robot"],["🚀","Rocket Kit"],["🏆","Scientist Trophy"]
];

let save=JSON.parse(localStorage.getItem("scienceLab")||'{"score":0,"level":1,"correctTotal":0,"dark":false,"sound":true}');
let mode="mixed",timePerQ=20,questions=[],index=0,correct=0,lives=3,streak=0,timer,timeLeft=20,total=60,answered=false;
const $=id=>document.getElementById(id),shuffle=a=>[...a].sort(()=>Math.random()-.5),pick=a=>a[Math.floor(Math.random()*a.length)];

function unlockedCount(){return Math.min(12,Math.floor(save.correctTotal/3))}
function saveGame(){localStorage.setItem("scienceLab",JSON.stringify(save));render()}
function beep(ok){if(!save.sound)return;try{let c=new AudioContext(),o=c.createOscillator(),g=c.createGain();
o.frequency.value=ok?880:220;o.connect(g);g.connect(c.destination);g.gain.value=.1;o.start();o.stop(c.currentTime+.2)}catch(e){}}
function render(){$("score").textContent=save.score;$("level").textContent=save.level;$("equipCount").textContent=unlockedCount();
$("equipGrid").innerHTML=EQUIPMENT.map((e,i)=>{let u=i<unlockedCount();
return `<div class="equip ${u?"":"locked"}"><span>${u?e[0]:"🔒"}</span>${u?e[1]:"Unlock at "+((i+1)*3)+" correct"}</div>`}).join("");
document.body.classList.toggle("dark",save.dark);$("soundBtn").textContent=save.sound?"🔊":"🔇"}

function fromList(list){let e=pick(list);return{q:e[0],v:e[1],a:e[2],options:shuffle([e[2],...e[3]]),h:e[4]}}
function chemistryQ(){let e=pick(ELEMENTS);
 if(Math.random()<.5)return{q:`Element symbol "${e[0]}" is?`,v:"🧬",a:e[1],
  options:shuffle([e[1],...shuffle(ELEMENTS.filter(x=>x[1]!==e[1])).slice(0,3).map(x=>x[1])]),h:"Periodic table"};
 return{q:`Symbol of ${e[1]} is?`,v:"🧬",a:e[0],
  options:shuffle([e[0],...shuffle(ELEMENTS.filter(x=>x[0]!==e[0])).slice(0,3).map(x=>x[0])]),h:"Periodic table"}}

function makeQ(type){
 if(type==="experiment")return fromList(EXPERIMENTS);
 if(type==="chemistry")return chemistryQ();
 if(type==="mix")return fromList(MIX);
 if(type==="physics")return fromList(PHYSICS);
 return makeQ(pick(["experiment","chemistry","mix","physics"]));
}
function show(id){document.querySelectorAll(".screen").forEach(s=>s.classList.remove("active"));$(id).classList.add("active")}
function start(m){mode=m;index=0;correct=0;lives=3;streak=0;total=60;questions=[];
 let seen=new Set(),count=m==="timed"?20:10;
 while(questions.length<count){let q=makeQ(m==="timed"?"mixed":m);
  if(!seen.has(q.q)){seen.add(q.q);questions.push(q)}}
 show("game");next(true);
 if(m==="timed"){clearInterval(timer);timer=setInterval(()=>{total--;$("timer").textContent="⏱️ "+total;if(total<=0)end()},1000)}}

function next(first){if(!first)index++;if(index>=questions.length||lives<=0)return end();
 answered=false;let q=questions[index];
 $("qInfo").textContent=`Experiment ${index+1}/${questions.length}`;
 $("lives").textContent=lives;$("streak").textContent=streak;
 $("progressBar").style.width=index/questions.length*100+"%";
 $("visual").textContent=q.v;$("question").textContent=q.q;
 $("hint").textContent="Hint: "+q.h;$("feedback").textContent="";
 $("nextBtn").classList.add("hidden");
 $("options").innerHTML=q.options.map(o=>`<button class="option">${o}</button>`).join("");
 document.querySelectorAll(".option").forEach(b=>b.onclick=()=>answer(b,q));
 if(mode!=="timed"){timeLeft=timePerQ;$("timer").textContent="⏱️ "+timeLeft;clearInterval(timer);
  timer=setInterval(()=>{timeLeft--;$("timer").textContent="⏱️ "+timeLeft;
   if(timeLeft<=0){clearInterval(timer);answer(null,q)}},1000)}}

function answer(btn,q){if(answered)return;answered=true;if(mode!=="timed")clearInterval(timer);
 let before=unlockedCount(),ok=btn&&btn.textContent===q.a;
 document.querySelectorAll(".option").forEach(b=>{b.disabled=true;if(b.textContent===q.a)b.classList.add("correct")});
 if(ok){correct++;streak++;save.correctTotal++;let pts=10+streak*2+timeLeft;save.score+=pts;
  let after=unlockedCount();
  $("feedback").textContent="✅ Correct! +"+pts+" points"+(after>before?` • Unlocked ${EQUIPMENT[after-1][0]} ${EQUIPMENT[after-1][1]}`:"");
  beep(true)}
 else{lives--;streak=0;if(btn)btn.classList.add("wrong");
  $("feedback").textContent="❌ Correct answer: "+q.a;beep(false)}
 save.level=1+Math.floor(save.correctTotal/10);saveGame();
 mode==="timed"?setTimeout(()=>next(),700):$("nextBtn").classList.remove("hidden")}

function end(){clearInterval(timer);saveGame();show("result");
 $("resultTitle").textContent=correct>=8?"🔬 Master Scientist!":correct>=5?"🧪 Great Scientist!":"⚗️ Keep Experimenting!";
 $("resultText").textContent=`Correct ${correct}/${questions.length} • Score ${save.score} • Level ${save.level} • Equipment ${unlockedCount()}/12 unlocked`}

document.querySelectorAll(".mode").forEach(b=>b.onclick=()=>start(b.dataset.mode));
document.querySelectorAll(".diff").forEach(b=>b.onclick=()=>{timePerQ=+b.dataset.diff;
document.querySelectorAll(".diff").forEach(x=>x.classList.remove("active"));b.classList.add("active")});
$("nextBtn").onclick=()=>next();
$("quitBtn").onclick=()=>{clearInterval(timer);show("home")};
$("againBtn").onclick=()=>start(mode);$("homeBtn").onclick=()=>show("home");
$("resetBtn").onclick=()=>{if(confirm("Reset progress?")){save.score=0;save.level=1;save.correctTotal=0;saveGame()}};
$("darkBtn").onclick=()=>{save.dark=!save.dark;saveGame()};
$("soundBtn").onclick=()=>{save.sound=!save.sound;saveGame()};
render();