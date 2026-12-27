const HIDDEN=[
["ELPPA","【entity-APPLE¦canonical_name=APPLE】",["APLEP","PEPLA","ALPPE"],"A fruit 🍎"],
["KOOB","BOOK",["BOKO","OBKO","KOOBY"],"You read it 📚"],
["LEPHANT E".replace(" ",""),"ELEPHANT",["ELEPHENT","ELPHANT","ELEFANT"],"Big animal 🐘"],
["RAINBOW letters: WOBNIAR","RAINBOW",["RAINBWO","RANIBOW","RAINOBW"],"Colours in sky 🌈"],
["Find animal hidden: C A T E R P I L L A R starts with?","CAT",["DOG","PIG","HEN"],"First 3 letters"],
["Find word hidden in: SUNFLOWER","SUN",["MOON","STAR","RAIN"],"First 3 letters"],
["Find word hidden in: BUTTERFLY","BUTTER",["MILK","CHEESE","BREAD"],"First 6 letters"],
["TEACHER letters: REHCAET","TEACHER",["TEACHRE","TEECHER","TEACER"],"In school"],
["COMPUTER letters: RETUPMOC","COMPUTER",["COMPUTRE","COMPUER","COMPTER"],"💻"],
["MYSTERY letters: YRETSYM","MYSTERY",["MYSTREY","MYSTARY","MISTERY"],"Detective case"],
["Find colour in: GREENHOUSE","GREEN",["BLUE","RED","PINK"],"First 5 letters"],
["LIBRARY letters: YRARBIL","LIBRARY",["LIBRERY","LIBARY","LIBRRAY"],"Books place"]
];

const CROSSWORD=[
["Clue: Opposite of hot (4 letters)","COLD",["WARM","FIRE","HEAT"],"❄️"],
["Clue: Animal that says meow (3)","CAT",["DOG","COW","PIG"],"🐱"],
["Clue: We see with these (4)","EYES",["EARS","NOSE","HAND"],"👀"],
["Clue: Planet we live on (5)","EARTH",["MARS","VENUS","MOON"],"🌍"],
["Clue: King of jungle (4)","LION",["TIGER","BEAR","WOLF"],"🦁"],
["Clue: Yellow fruit monkeys love (6)","BANANA",["APPLE","MANGO","GRAPE"],"🍌"],
["Clue: Vehicle that flies (5)","PLANE",["TRAIN","BOAT","CYCLE"],"✈️"],
["Clue: Opposite of day (5)","NIGHT",["LIGHT","MORNING","EVENING"],"🌙"],
["Clue: Water falling from sky (4)","RAIN",["SNOW","WIND","FOG"],"🌧️"],
["Clue: Person who teaches (7)","TEACHER",["DOCTOR","DRIVER","FARMER"],"👩‍🏫"],
["Clue: Frozen water (3)","ICE",["FIRE","STEAM","SAND"],"🧊"],
["Clue: Biggest ocean (7)","PACIFIC",["ATLANTIC","INDIAN","ARCTIC"],"🌊"]
];

const SPELLING=[
["Choose correct spelling:","BECAUSE",["BECUASE","BECOUSE","BECAUSEE"],"Because..."],
["Choose correct spelling:","FRIEND",["FREIND","FRIENND","FREND"],"👫"],
["Choose correct spelling:","SCHOOL",["SCHOOLL","SHCOOL","SCOOL"],"🏫"],
["Choose correct spelling:","BEAUTIFUL",["BEAUTIFULL","BEUTIFUL","BEAUTIFULY"],"Pretty"],
["Choose correct spelling:","TOMORROW",["TOMOROW","TOMMORROW","TOMORROWW"],"Next day"],
["Choose correct spelling:","DIFFERENT",["DIFERENT","DIFFRENT","DIFFERENTT"],"Not same"],
["Choose correct spelling:","IMPORTANT",["IMPORTENT","IMPOTANT","IMPORTANTY"],"Very needed"],
["Choose correct spelling:","QUESTION",["QUESION","QUESTIONN","QESTION"],"❓"],
["Choose correct spelling:","ANIMAL",["ANIMEL","ANIMALY","ANNIMAL"],"🐶"],
["Choose correct spelling:","FAMILY",["FAMLY","FAMILLY","FAMILEY"],"👨‍👩‍👧"]
];

const GRAMMAR=[
["She ___ to school every day.","goes",["go","going","gone"],"She/He/It + s"],
["I ___ a student.","am",["is","are","be"],"I am"],
["They ___ playing football.","are",["is","am","be"],"They are"],
["Yesterday we ___ to market.","went",["go","goes","going"],"Past of go"],
["He has ___ apple.","an",["a","the a","one a"],"Vowel sound"],
["This is ___ book. (my)","my",["me","I","mine book"],"Possessive"],
["___ is your name?","What",["Where","When","Who book"],"Asking name"],
["The cat is ___ the table. (below)","under",["over top","between two","behinds"],"Position"],
["She is taller ___ me.","than",["then","to","from"],"Comparison"],
["I have lived here ___ 2020.","since",["for","from ago","at"],"Since + year"],
["Choose correct sentence:","He doesn't like tea.",["He don't likes tea.","He doesn't likes tea.","He not like tea."],"Doesn't + base verb"],
["Choose correct sentence:","We were happy.",["We was happy.","We is happy.","We be happy."],"We were"]
];

const VOCAB=[
["Synonym of HAPPY","Joyful",["Sad","Angry","Tired"],"Same meaning"],
["Antonym of BIG","Small",["Large","Huge","Tall"],"Opposite"],
["Meaning of BRAVE","Not afraid",["Shy","Weak","Slow"],"🦁"],
["Synonym of FAST","Quick",["Slow","Late","Weak"],"Speed"],
["Antonym of BEGIN","End",["Start","Open","First"],"Opposite"],
["Meaning of ANCIENT","Very old",["New","Young","Fast"],"History"],
["Synonym of SMART","Intelligent",["Foolish","Lazy","Weak"],"Brain"],
["Antonym of HOT","Cold",["Warm","Fire","Sun"],"❄️"],
["Meaning of GENEROUS","Happy to share",["Selfish","Angry","Proud"],"Giving"],
["Synonym of BEAUTIFUL","Pretty",["Ugly","Dirty","Plain"],"Look"],
["Antonym of EASY","Difficult",["Simple","Soft","Light"],"Hard"],
["Meaning of CURIOUS","Wanting to know",["Bored","Sleepy","Angry"],"Detective quality"]
];

const CASES=[
["🍎","Missing Apple"],["📚","Lost Book"],["🐱","Cat Mystery"],["🌈","Rainbow Code"],
["🏫","School Secret"],["💻","Computer Hack"],["🔐","Locked Room"],["🌙","Night Clue"],
["🦁","Jungle Case"],["✈️","Flying Letter"],["🧊","Ice Mystery"],["👑","Final Case"]
];

let save=JSON.parse(localStorage.getItem("wordDetective")||'{"score":0,"correctTotal":0,"dark":false,"sound":true}');
let mode="mixed",timePerQ=25,questions=[],index=0,correct=0,lives=3,streak=0,timer,timeLeft=25,answered=false;
const $=id=>document.getElementById(id),shuffle=a=>[...a].sort(()=>Math.random()-.5),pick=a=>a[Math.floor(Math.random()*a.length)];

function solved(){return Math.min(12,Math.floor(save.correctTotal/3))}
function rank(){let c=save.correctTotal;return c>=30?"Chief":c>=20?"Inspector":c>=10?"Detective":"Rookie"}
function saveGame(){localStorage.setItem("wordDetective",JSON.stringify(save));render()}
function beep(ok){if(!save.sound)return;try{let c=new AudioContext(),o=c.createOscillator(),g=c.createGain();
o.frequency.value=ok?880:220;o.connect(g);g.connect(c.destination);g.gain.value=.1;o.start();o.stop(c.currentTime+.2)}catch(e){}}
function render(){$("score").textContent=save.score;$("rank").textContent=rank();$("caseCount").textContent=solved();
$("caseGrid").innerHTML=CASES.map((c,i)=>{let u=i<solved();
return `<div class="case ${u?"":"locked"}"><span>${u?c[0]:"🔒"}</span>${u?c[1]:"Case "+(i+1)}</div>`}).join("");
document.body.classList.toggle("dark",save.dark);$("soundBtn").textContent=save.sound?"🔊":"🔇"}

function fromList(list,visual,label){let e=pick(list);
return{clue:e[0],v:visual,q:label,a:e[1],options:shuffle([e[1],...e[2]]),h:e[3]}}
function makeQ(type){
 if(type==="hidden")return fromList(HIDDEN,"🔍","Find / unscramble the word:");
 if(type==="crossword")return fromList(CROSSWORD,"🧩","Crossword mystery:");
 if(type==="spelling")return fromList(SPELLING,"✏️","Spelling case:");
 if(type==="grammar")return fromList(GRAMMAR,"📚","Grammar case:");
 if(type==="vocab")return fromList(VOCAB,"💡","Vocabulary case:");
 return makeQ(pick(["hidden","crossword","spelling","grammar","vocab"]));
}
function show(id){document.querySelectorAll(".screen").forEach(s=>s.classList.remove("active"));$(id).classList.add("active")}
function start(m){mode=m;index=0;correct=0;lives=3;streak=0;questions=[];
 let seen=new Set();
 while(questions.length<10){let q=makeQ(m);
  if(!seen.has(q.clue)){seen.add(q.clue);questions.push(q)}}
 show("game");next(true)}

function next(first){if(!first)index++;if(index>=questions.length||lives<=0)return end();
 answered=false;let q=questions[index];
 $("qInfo").textContent=`Clue ${index+1}/${questions.length}`;
 $("lives").textContent=lives;$("streak").textContent=streak;
 $("progressBar").style.width=index/questions.length*100+"%";
 $("visual").textContent=q.v;$("clueBox").textContent=q.clue;
 $("question").textContent=q.q;$("hint").textContent="Hint: "+q.h;$("feedback").textContent="";
 $("nextBtn").classList.add("hidden");$("options").innerHTML="";
 q.options.forEach(o=>{let b=document.createElement("button");b.className="option";b.textContent=o;
  b.onclick=()=>answer(b,q);$("options").appendChild(b)});
 timeLeft=timePerQ;$("timer").textContent="⏱️ "+timeLeft;clearInterval(timer);
 timer=setInterval(()=>{timeLeft--;$("timer").textContent="⏱️ "+timeLeft;
  if(timeLeft<=0){clearInterval(timer);answer(null,q)}},1000)}

function answer(btn,q){if(answered)return;answered=true;clearInterval(timer);
 let before=solved(),ok=btn&&btn.textContent===q.a;
 document.querySelectorAll(".option").forEach(b=>{b.disabled=true;if(b.textContent===q.a)b.classList.add("correct")});
 if(ok){correct++;streak++;save.correctTotal++;let pts=10+streak*2+timeLeft;save.score+=pts;
  let after=solved();
  $("feedback").textContent="✅ Case clue solved! +"+pts+" points"
   +(after>before?` • Solved ${CASES[after-1][0]} ${CASES[after-1][1]}`:"");beep(true)}
 else{lives--;streak=0;if(btn)btn.classList.add("wrong");
  $("feedback").textContent="❌ Correct answer: "+q.a;beep(false)}
 saveGame();$("nextBtn").classList.remove("hidden")}

function end(){clearInterval(timer);saveGame();show("result");
 $("resultTitle").textContent=correct>=8?"🕵️ Chief Detective!":correct>=5?"🔎 Great Detective!":"📁 Keep Investigating!";
 $("resultText").textContent=`Correct ${correct}/${questions.length} • Score ${save.score} • Rank ${rank()} • Cases solved ${solved()}/12`}

document.querySelectorAll(".mode").forEach(b=>b.onclick=()=>start(b.dataset.mode));
document.querySelectorAll(".diff").forEach(b=>b.onclick=()=>{timePerQ=+b.dataset.diff;
document.querySelectorAll(".diff").forEach(x=>x.classList.remove("active"));b.classList.add("active")});
$("nextBtn").onclick=()=>next();
$("quitBtn").onclick=()=>{clearInterval(timer);show("home")};
$("againBtn").onclick=()=>start(mode);$("homeBtn").onclick=()=>show("home");
$("resetBtn").onclick=()=>{if(confirm("Reset progress?")){save.score=0;save.correctTotal=0;saveGame()}};
$("darkBtn").onclick=()=>{save.dark=!save.dark;saveGame()};
$("soundBtn").onclick=()=>{save.sound=!save.sound;saveGame()};
render();