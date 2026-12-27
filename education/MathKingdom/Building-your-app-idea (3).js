let save=JSON.parse(localStorage.getItem("mathKingdom")||'{"score":0,"correctTotal":0,"dark":false,"sound":true}');
let mode="mixed",difficulty="easy",questions=[],index=0,correct=0,lives=3,streak=0;
let timer,timeLeft=20,total=60,answered=false,bossHP=100,playerHP=100;
const $=id=>document.getElementById(id);
const shuffle=a=>[...a].sort(()=>Math.random()-.5);
const rand=(min,max)=>Math.floor(Math.random()*(max-min+1))+min;
const pick=a=>a[rand(0,a.length-1)];

function savedCount(){return Math.min(12,Math.floor(save.correctTotal/3))}
function level(){return 1+Math.floor(save.correctTotal/10)}
function saveGame(){localStorage.setItem("mathKingdom",JSON.stringify(save));render()}
function beep(ok){if(!save.sound)return;try{let c=new AudioContext(),o=c.createOscillator(),g=c.createGain();
o.frequency.value=ok?880:220;o.connect(g);g.connect(c.destination);g.gain.value=.1;o.start();o.stop(c.currentTime+.2)}catch(e){}}
function render(){$("score").textContent=save.score;$("level").textContent=level();$("saved").textContent=savedCount();
$("numberGrid").innerHTML=Array.from({length:12},(_,i)=>{
 let u=i<savedCount();return `<div class="num ${u?"":"locked"}">${u?i+1:"?"}</div>`}).join("");
document.body.classList.toggle("dark",save.dark);$("soundBtn").textContent=save.sound?"🔊":"🔇"}

function makeOptions(answer,step=1){
 let set=new Set([answer]);
 while(set.size<4){let wrong=answer+pick([-3,-2,-1,1,2,3,5,-5,10,-10])*step;
  if(wrong>=0)set.add(wrong)}
 return shuffle([...set].map(String));
}
function q(text,answer,hint,visual="🔢",step=1){
 return{q:text,a:String(answer),options:makeOptions(answer,step),h:hint,v:visual}}

function basicQ(){
 let max=difficulty==="easy"?20:difficulty==="medium"?100:500;
 let type=pick(["+","-","×"]);
 if(type==="+"){let a=rand(2,max),b=rand(2,max);return q(`${a} + ${b} = ?`,a+b,"Add both numbers","➕")}
 if(type==="-"){let a=rand(10,max),b=rand(1,a);return q(`${a} - ${b} = ?`,a-b,"Subtract","➖")}
 let m=difficulty==="easy"?10:difficulty==="medium"?15:25;
 let a=rand(2,m),b=rand(2,12);return q(`${a} × ${b} = ?`,a*b,"Multiplication table","✖️");
}
function fractionQ(){
 let type=pick(["half","quarter","percent","fractionOf"]);
 if(type==="half"){let a=pick([10,20,30,40,50,60,80,100]);return q(`1/2 of ${a} = ?`,a/2,"Divide by 2","🍰")}
 if(type==="quarter"){let a=pick([20,40,60,80,100,120]);return q(`1/4 of ${a} = ?`,a/4,"Divide by 4","🍕")}
 if(type==="percent"){let p=pick([10,20,25,50,75]);let a=pick([100,200,400]);
  return q(`${p}% of ${a} = ?`,a*p/100,`${p} out of every 100`,"💯")}
 let d=pick([3,4,5,10]);let a=d*rand(2,10);
 return q(`1/${d} of ${a} = ?`,a/d,`Divide by ${d}`,"🧩");
}
function mentalQ(){
 let type=pick(["double","square","missing","near"]);
 if(type==="double"){let a=rand(6,difficulty==="hard"?99:50);return q(`Double ${a} = ?`,a*2,"a + a","🧠")}
 if(type==="square"){let a=rand(2,difficulty==="hard"?20:12);return q(`${a}² = ?`,a*a,`${a} × ${a}`,"⬛")}
 if(type==="missing"){let a=rand(5,50),ans=rand(5,50);return q(`${a} + ? = ${a+ans}`,ans,"Subtract to find missing","❓")}
 let a=pick([99,199,49,999]),b=rand(10,80);return q(`${a} + ${b} = ?`,a+b,"Add round number, then minus 1","⚡");
}
function makeQ(type){
 if(type==="basic")return basicQ();
 if(type==="fraction")return fractionQ();
 if(type==="mental")return mentalQ();
 return makeQ(pick(["basic","fraction","mental"]));
}
function show(id){document.querySelectorAll(".screen").forEach(s=>s.classList.remove("active"));$(id).classList.add("active")}

function start(m){mode=m;index=0;correct=0;lives=3;streak=0;total=60;bossHP=100;playerHP=100;questions=[];
 let count=m==="boss"?15:m==="timed"?20:10,seen=new Set();
 while(questions.length<count){let qq=makeQ(m==="boss"||m==="timed"?"mixed":m);
  if(!seen.has(qq.q)){seen.add(qq.q);questions.push(qq)}}
 $("bossArea").classList.toggle("hidden",m!=="boss");updateBoss();
 show("game");next(true);
 if(m==="timed"){clearInterval(timer);timer=setInterval(()=>{total--;$("timer").textContent="⏱️ "+total;if(total<=0)end()},1000)}}

function updateBoss(){$("bossHp").style.width=Math.max(0,bossHP)+"%";
$("playerHp").style.width=Math.max(0,playerHP)+"%";
$("bossFace").textContent=bossHP>60?"🧙‍♂️":bossHP>30?"😠":"😵"}

function next(first){if(!first)index++;
 if(index>=questions.length||lives<=0||bossHP<=0||playerHP<=0)return end();
 answered=false;let qq=questions[index];
 $("qInfo").textContent=(mode==="boss"?"⚔️ Attack ":"Question ")+(index+1)+"/"+questions.length;
 $("lives").textContent=lives;$("streak").textContent=streak;
 $("progressBar").style.width=index/questions.length*100+"%";
 $("visual").textContent=mode==="boss"?"⚔️":qq.v;
 $("question").textContent=qq.q;$("hint").textContent="Hint: "+qq.h;$("feedback").textContent="";
 $("nextBtn").classList.add("hidden");$("options").innerHTML="";
 qq.options.forEach(o=>{let b=document.createElement("button");b.className="option";b.textContent=o;
  b.onclick=()=>answer(b,qq);$("options").appendChild(b)});
 if(mode!=="timed"){timeLeft=difficulty==="easy"?25:difficulty==="medium"?18:12;
  $("timer").textContent="⏱️ "+timeLeft;clearInterval(timer);
  timer=setInterval(()=>{timeLeft--;$("timer").textContent="⏱️ "+timeLeft;
   if(timeLeft<=0){clearInterval(timer);answer(null,qq)}},1000)}}

function answer(btn,qq){if(answered)return;answered=true;if(mode!=="timed")clearInterval(timer);
 let before=savedCount(),ok=btn&&btn.textContent===qq.a;
 document.querySelectorAll(".option").forEach(b=>{b.disabled=true;if(b.textContent===qq.a)b.classList.add("correct")});
 if(ok){correct++;streak++;save.correctTotal++;
  let pts=10+streak*2+timeLeft;save.score+=pts;
  if(mode==="boss"){bossHP-=20;updateBoss()}
  let after=savedCount();
  $("feedback").textContent=(mode==="boss"?"⚔️ Hit! Wizard -20 HP • ":"✅ Correct! ")+"+"+pts+" points"
   +(after>before?` • Saved number ${after}! 🔢`:"");beep(true)}
 else{lives--;streak=0;if(btn)btn.classList.add("wrong");
  if(mode==="boss"){playerHP-=25;updateBoss()}
  $("feedback").textContent=(mode==="boss"?"🧙 Wizard hits you! -25 HP • ":"❌ ")+"Answer: "+qq.a;beep(false)}
 saveGame();
 if(mode==="timed"||mode==="boss")setTimeout(()=>next(),800);
 else $("nextBtn").classList.remove("hidden")}

function end(){clearInterval(timer);saveGame();show("result");
 let won=mode==="boss"?bossHP<=0:correct>=Math.ceil(questions.length/2);
 $("resultIcon").textContent=won?"👑":"🧙‍♂️";
 $("resultTitle").textContent=mode==="boss"?(won?"Wizard Defeated!":"Wizard Wins..."):
  correct>=8?"👑 Math King/Queen!":correct>=5?"🏰 Kingdom Hero!":"🔢 Keep Practising!";
 $("resultText").textContent=`Correct ${correct}/${questions.length} • Score ${save.score} • Level ${level()} • Numbers saved ${savedCount()}/12`}

document.querySelectorAll(".mode").forEach(b=>b.onclick=()=>start(b.dataset.mode));
document.querySelectorAll(".diff").forEach(b=>b.onclick=()=>{difficulty=b.dataset.diff;
document.querySelectorAll(".diff").forEach(x=>x.classList.remove("active"));b.classList.add("active")});
$("nextBtn").onclick=()=>next();
$("quitBtn").onclick=()=>{clearInterval(timer);show("home")};
$("againBtn").onclick=()=>start(mode);$("homeBtn").onclick=()=>show("home");
$("resetBtn").onclick=()=>{if(confirm("Reset progress?")){save.score=0;save.correctTotal=0;saveGame()}};
$("darkBtn").onclick=()=>{save.dark=!save.dark;saveGame()};
$("soundBtn").onclick=()=>{save.sound=!save.sound;saveGame()};
render();