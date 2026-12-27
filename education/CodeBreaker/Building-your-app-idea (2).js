const OUTPUT=[
["let x = 5;\nx = x + 3;\nprint(x);","8",["5","3","53"],"5 + 3"],
["print(2 + 3 * 2);","8",["10","12","7"],"Multiply first"],
["let name = 'Code';\nprint(name + ' Breaker');","Code Breaker",["CodeBreaker","name Breaker","Error"],"Join text"],
["for i = 1 to 3:\n  print(i);","1 2 3",["1 2","3 2 1","0 1 2"],"Loop 3 times"],
["if (10 > 5) print('Yes');\nelse print('No');","Yes",["No","10","Error"],"10 is bigger"],
["let a = [10,20,30];\nprint(a[1]);","20",["10","30","1"],"Index starts at 0"],
["print(10 % 3);","1",["3","0","10"],"Remainder"],
["let x = true;\nprint(!x);","false",["true","1","Error"],"NOT flips"],
["print('A'.length + 2);","3",["2","A2","1"],"Length is 1"],
["let score = 0;\nscore += 10;\nscore += 5;\nprint(score);","15",["10","5","0"],"Add both"],
["while count < 2 runs how many times?\ncount starts 0, +1 each time","2",["1","3","Infinite"],"0, then 1"],
["print(5 == '5') in loose logic / 5 === '5' strict?","Strict is false",["Both true","Both false","Error"],"Type matters in ==="]
];

const DEBUG=[
["print('Hello)\n// missing quote","print('Hello')",["print(Hello)","print('Hello'","Print('Hello')"],"Close the quote"],
["let x = 5\nif x > 3\n  print('Big')","Add brackets: if (x > 3)",["Remove x","Change 5 to text","Remove print"],"Condition needs ()"],
["for (i=0; i<5; i--)\n// loop never ends","Change i-- to i++",["Change i<5 to i>5","Remove i","Use print"],"Infinite loop bug"],
["let total = 10;\nprint(totla);","Fix spelling: total",["Change 10","Remove print","Add quote"],"Variable name typo"],
["if (score = 100)\n// checking score","Use score == 100",["Use score + 100","Remove if","Use print"],"= assigns, == compares"],
["let a = [1,2,3];\nprint(a[3]);","Use a[2] for last item",["Use a[4]","Use a[-3]","Remove print"],"Indexes 0,1,2"],
["function add(a,b){\n  a + b;\n}","Add return a + b;",["Add print only","Remove b","Rename add"],"Function must return"],
["let x = '5';\nprint(x + 1); // want 6","Convert: Number(x) + 1",["x - 1","'x' + 1","print(x)"],"Text + number joins"],
["password == '1234' gives access\nWhat is security bug?","Password is hard-coded / weak",["Too long","Uses ==","No bug"],"Never hard-code secrets"],
["let i = 0;\nwhile(i < 3){ print(i); }","Add i++ inside loop",["Remove while","Change 3 to 0","Add quote"],"Infinite loop"]
];

const ARRANGE=[
["Make tea program order?","1 Boil water → 2 Add tea → 3 Pour → 4 Drink",
["1 Drink → 2 Boil → 3 Pour → 4 Add tea","1 Pour → 2 Drink → 3 Boil → 4 Add tea","1 Add tea → 2 Drink → 3 Boil → 4 Pour"],"Real life order"],
["Login program order?","1 Enter password → 2 Check password → 3 Open dashboard",
["1 Open dashboard → 2 Enter → 3 Check","1 Check → 2 Dashboard → 3 Enter","1 Dashboard → 2 Check → 3 Enter"],"Check before open"],
["Correct loop order?","1 Start i=0 → 2 Check i<5 → 3 Run code → 4 i++",
["1 i++ → 2 Start → 3 Check → 4 Run","1 Run → 2 i++ → 3 Start → 4 Check","1 Check → 2 Run → 3 Start → 4 i++"],"For loop flow"],
["Game score order?","1 Start score=0 → 2 Player wins → 3 score+10 → 4 Show score",
["1 Show → 2 Win → 3 Start → 4 +10","1 +10 → 2 Show → 3 Win → 4 Start","1 Win → 2 Show → 3 +10 → 4 Start"],"Update before show"],
["Sort numbers idea?","1 Compare → 2 Swap if bigger → 3 Repeat",
["1 Repeat → 2 Delete → 3 Compare","1 Swap always → 2 Stop → 3 Compare","1 Print → 2 Compare → 3 Delete"],"Bubble sort"],
["Open file safely?","1 Check file exists → 2 Open → 3 Read → 4 Close",
["1 Read → 2 Close → 3 Open → 4 Check","1 Close → 2 Open → 3 Check → 4 Read","1 Open → 2 Close → 3 Read → 4 Check"],"Always close"]
];

const SEQUENCE=[
["2, 4, 6, 8, ?","10",["9","12","16"],"+2"],
["1, 2, 4, 8, 16, ?","32",["20","24","64"],"×2"],
["5, 10, 15, 20, ?","25",["21","30","40"],"+5"],
["100, 90, 80, 70, ?","60",["50","65","75"],"-10"],
["1, 1, 2, 3, 5, 8, ?","13",["10","11","21"],"Fibonacci: add previous two"],
["3, 6, 12, 24, ?","48",["30","36","72"],"×2"],
["A, C, E, G, ?","I",["H","J","F"],"Skip one letter"],
["1, 4, 9, 16, 25, ?","36",["30","32","49"],"Squares"],
["7, 14, 21, 28, ?","35",["32","42","29"],"Table of 7"],
["2, 3, 5, 7, 11, ?","13",["12","15","17"],"Prime numbers"],
["10, 9, 7, 4, ?","0",["1","2","3"],"Subtract 1,2,3,4"],
["1, 3, 6, 10, 15, ?","21",["18","20","25"],"Add 2,3,4,5,6"]
];

const TOOLS=[
["⌨️","Keyboard"],["🖱️","Mouse"],["💻","Laptop"],["🐛","Bug Spray"],
["🔍","Debugger"],["🧩","Logic Chip"],["🔐","Password Key"],["🛡️","Firewall"],
["🤖","AI Helper"],["🌐","Server"],["🚀","Deploy Rocket"],["👑","Expert Crown"]
];

let save=JSON.parse(localStorage.getItem("codeBreaker")||'{"score":0,"correctTotal":0,"dark":false,"sound":true}');
let mode="mixed",timePerQ=25,questions=[],index=0,correct=0,lives=3,streak=0,timer,timeLeft=25,total=60,answered=false;
const $=id=>document.getElementById(id),shuffle=a=>[...a].sort(()=>Math.random()-.5),pick=a=>a[Math.floor(Math.random()*a.length)];

function unlocked(){return Math.min(12,Math.floor(save.correctTotal/3))}
function rank(){let c=save.correctTotal;return c>=30?"Expert":c>=20?"Hacker":c>=10?"Coder":"Beginner"}
function saveGame(){localStorage.setItem("codeBreaker",JSON.stringify(save));render()}
function beep(ok){if(!save.sound)return;try{let c=new AudioContext(),o=c.createOscillator(),g=c.createGain();
o.frequency.value=ok?880:220;o.connect(g);g.connect(c.destination);g.gain.value=.1;o.start();o.stop(c.currentTime+.2)}catch(e){}}
function render(){$("score").textContent=save.score;$("rank").textContent=rank();$("toolCount").textContent=unlocked();
$("toolGrid").innerHTML=TOOLS.map((t,i)=>{let u=i<unlocked();
return `<div class="tool ${u?"":"locked"}"><span>${u?t[0]:"🔒"}</span>${u?t[1]:"Unlock at "+((i+1)*3)+" correct"}</div>`}).join("");
document.body.classList.toggle("dark",save.dark);$("soundBtn").textContent=save.sound?"🔊":"🔇"}

function fromList(list,visual,label){let e=pick(list);
return{code:e[0],v:visual,q:label,a:e[1],options:shuffle([e[1],...e[2]]),h:e[3]}}
function makeQ(type){
 if(type==="output")return fromList(OUTPUT,"▶️","What is the output?");
 if(type==="debug")return fromList(DEBUG,"🐛","How to fix this bug?");
 if(type==="arrange")return fromList(ARRANGE,"🧩","Choose correct order:");
 if(type==="sequence")return fromList(SEQUENCE,"🔢","Crack the sequence:");
 return makeQ(pick(["output","debug","arrange","sequence"]));
}
function show(id){document.querySelectorAll(".screen").forEach(s=>s.classList.remove("active"));$(id).classList.add("active")}
function start(m){mode=m;index=0;correct=0;lives=3;streak=0;total=60;questions=[];
 let seen=new Set(),count=m==="timed"?20:10;
 while(questions.length<count){let q=makeQ(m==="timed"?"mixed":m);
  if(!seen.has(q.code)){seen.add(q.code);questions.push(q)}}
 show("game");next(true);
 if(m==="timed"){clearInterval(timer);timer=setInterval(()=>{total--;$("timer").textContent="⏱️ "+total;if(total<=0)end()},1000)}}

function next(first){if(!first)index++;if(index>=questions.length||lives<=0)return end();
 answered=false;let q=questions[index];
 $("qInfo").textContent=`Mission ${index+1}/${questions.length}`;
 $("lives").textContent=lives;$("streak").textContent=streak;
 $("progressBar").style.width=index/questions.length*100+"%";
 $("visual").textContent=q.v;$("codeBox").textContent=q.code;
 $("question").textContent=q.q;$("hint").textContent="Hint: "+q.h;$("feedback").textContent="";
 $("nextBtn").classList.add("hidden");$("options").innerHTML="";
 q.options.forEach(o=>{let b=document.createElement("button");b.className="option";b.textContent=o;
  b.onclick=()=>answer(b,q);$("options").appendChild(b)});
 if(mode!=="timed"){timeLeft=timePerQ;$("timer").textContent="⏱️ "+timeLeft;clearInterval(timer);
  timer=setInterval(()=>{timeLeft--;$("timer").textContent="⏱️ "+timeLeft;
   if(timeLeft<=0){clearInterval(timer);answer(null,q)}},1000)}}

function answer(btn,q){if(answered)return;answered=true;if(mode!=="timed")clearInterval(timer);
 let before=unlocked(),ok=btn&&btn.textContent===q.a;
 document.querySelectorAll(".option").forEach(b=>{b.disabled=true;if(b.textContent===q.a)b.classList.add("correct")});
 if(ok){correct++;streak++;save.correctTotal++;let pts=10+streak*2+timeLeft;save.score+=pts;
  let after=unlocked();
  $("feedback").textContent="✅ Cracked! +"+pts+" points"+(after>before?` • Unlocked ${TOOLS[after-1][0]} ${TOOLS[after-1][1]}`:"");
  beep(true)}
 else{lives--;streak=0;if(btn)btn.classList.add("wrong");
  $("feedback").textContent="❌ Correct answer: "+q.a;beep(false)}
 saveGame();
 mode==="timed"?setTimeout(()=>next(),700):$("nextBtn").classList.remove("hidden")}

function end(){clearInterval(timer);saveGame();show("result");
 $("resultTitle").textContent=correct>=8?"👑 Expert Hacker!":correct>=5?"💻 Great Coder!":"🐛 Keep Debugging!";
 $("resultText").textContent=`Correct ${correct}/${questions.length} • Score ${save.score} • Rank ${rank()} • Tools ${unlocked()}/12 unlocked`}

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