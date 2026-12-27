const DATA=[
["India","New Delhi","🇮🇳","Asia","Taj Mahal"],["Japan","Tokyo","🇯🇵","Asia","Mount Fuji"],
["China","Beijing","🇨🇳","Asia","Great Wall"],["Thailand","Bangkok","🇹🇭","Asia","Grand Palace"],
["Indonesia","Jakarta","🇮🇩","Asia","Borobudur"],["Malaysia","Kuala Lumpur","🇲🇾","Asia","Petronas Towers"],
["Singapore","Singapore","🇸🇬","Asia","Marina Bay Sands"],["South Korea","Seoul","🇰🇷","Asia","Gyeongbokgung Palace"],
["Nepal","Kathmandu","🇳🇵","Asia","Mount Everest"],["UAE","Abu Dhabi","🇦🇪","Asia","Burj Khalifa"],
["France","Paris","🇫🇷","Europe","Eiffel Tower"],["Germany","Berlin","🇩🇪","Europe","Brandenburg Gate"],
["Italy","Rome","🇮🇹","Europe","Colosseum"],["Spain","Madrid","🇪🇸","Europe","Sagrada Familia"],
["United Kingdom","London","🇬🇧","Europe","Big Ben"],["Netherlands","Amsterdam","🇳🇱","Europe","Amsterdam Canals"],
["Switzerland","Bern","🇨🇭","Europe","Matterhorn"],["Greece","Athens","🇬🇷","Europe","Acropolis"],
["Portugal","Lisbon","🇵🇹","Europe","Belem Tower"],["Sweden","Stockholm","🇸🇪","Europe","Gamla Stan"],
["USA","Washington, D.C.","🇺🇸","North America","Statue of Liberty"],["Canada","Ottawa","🇨🇦","North America","Niagara Falls"],
["Mexico","Mexico City","🇲🇽","North America","Chichen Itza"],["Brazil","Brasilia","🇧🇷","South America","Christ the Redeemer"],
["Argentina","Buenos Aires","🇦🇷","South America","Iguazu Falls"],["Peru","Lima","🇵🇪","South America","Machu Picchu"],
["Egypt","Cairo","🇪🇬","Africa","Pyramids of Giza"],["South Africa","Pretoria","🇿🇦","Africa","Table Mountain"],
["Kenya","Nairobi","🇰🇪","Africa","Maasai Mara"],["Morocco","Rabat","🇲🇦","Africa","Marrakech Medina"],
["Nigeria","Abuja","🇳🇬","Africa","Zuma Rock"],["Tanzania","Dodoma","🇹🇿","Africa","Mount Kilimanjaro"],
["Australia","Canberra","🇦🇺","Oceania","Sydney Opera House"],["New Zealand","Wellington","🇳🇿","Oceania","Milford Sound"],
["Russia","Moscow","🇷🇺","Europe","Red Square"],["Iceland","Reykjavik","🇮🇸","Europe","Blue Lagoon"],
["Ireland","Dublin","🇮🇪","Europe","Cliffs of Moher"],["Turkey","Ankara","🇹🇷","Asia","Hagia Sophia"],
["Vietnam","Hanoi","🇻🇳","Asia","Ha Long Bay"],["Philippines","Manila","🇵🇭","Asia","Chocolate Hills"]
].map(a=>({country:a[0],capital:a[1],flag:a[2],continent:a[3],landmark:a[4]}));

const EXTRA=[
["Which is the largest ocean?","🌊","Pacific Ocean",["Atlantic Ocean","Indian Ocean","Arctic Ocean"]],
["Ocean between Africa and Australia?","🌊","Indian Ocean",["Pacific Ocean","Atlantic Ocean","Arctic Ocean"]],
["Smallest ocean?","🧊","Arctic Ocean",["Indian Ocean","Atlantic Ocean","Pacific Ocean"]],
["Ocean between Americas and Europe/Africa?","🌊","Atlantic Ocean",["Pacific Ocean","Indian Ocean","Arctic Ocean"]],
["Sahara Desert is in which continent?","🏜️","Africa",["Asia","Australia","South America"]],
["Amazon Rainforest is in?","🌳","South America",["Africa","Asia","North America"]],
["Largest continent?","🗺️","Asia",["Africa","Europe","North America"]],
["Continent that is also a country?","🦘","Australia",["Africa","Europe","Antarctica"]],
["Mount Everest range?","🏔️","Himalayas",["Andes","Alps","Rockies"]],
["River through Egypt?","🏞️","Nile",["Amazon","Ganga","Danube"]]
];

let save=JSON.parse(localStorage.getItem("globeMaster")||'{"score":0,"level":1,"unlocked":[],"dark":false,"sound":true}');
let mode="mixed",timePerQ=20,questions=[],index=0,correct=0,lives=3,streak=0,timer,timeLeft,total=60,answered=false;
const $=id=>document.getElementById(id),shuffle=a=>[...a].sort(()=>Math.random()-.5),pick=a=>a[Math.floor(Math.random()*a.length)];
function saveGame(){localStorage.setItem("globeMaster",JSON.stringify(save));render()}
function beep(ok){if(!save.sound)return;let c=new AudioContext(),o=c.createOscillator(),g=c.createGain();
o.frequency.value=ok?880:220;o.connect(g);g.connect(c.destination);g.gain.value=.1;o.start();o.stop(c.currentTime+.2)}
function render(){$("score").textContent=save.score;$("level").textContent=save.level;$("unlocked").textContent=save.unlocked.length;
$("worldGrid").innerHTML=DATA.map(d=>{let u=save.unlocked.includes(d.country);
return `<div class="country ${u?"":"locked"}"><span>${u?d.flag:"🔒"}</span>${u?d.country:"???"}</div>`}).join("");
document.body.classList.toggle("dark",save.dark);$("soundBtn").textContent=save.sound?"🔊":"🔇"}
function opts(a,pool){return shuffle([a,...shuffle(pool.filter(x=>x!==a)).slice(0,3)])}
function makeQ(type){
 if(type==="ocean"||(type==="mixed"&&Math.random()<.15)){let e=pick(EXTRA);
  return{q:e[0],v:e[1],a:e[2],options:shuffle([e[2],...e[3]]),h:"Think about the world map",country:null}}
 let d=pick(DATA),t=(type==="mixed"||type==="timed")?pick(["capital","flag","landmark","continent","reverse"]):type;
 if(t==="capital")return{q:`Capital of ${d.country}?`,v:d.flag,a:d.capital,options:opts(d.capital,DATA.map(x=>x.capital)),h:d.continent,country:d.country};
 if(t==="reverse")return{q:`${d.capital} is capital of?`,v:"🏛️",a:d.country,options:opts(d.country,DATA.map(x=>x.country)),h:d.continent,country:d.country};
 if(t==="flag")return{q:"Which country's flag is this?",v:d.flag,a:d.country,options:opts(d.country,DATA.map(x=>x.country)),h:"Capital: "+d.capital,country:d.country};
 if(t==="landmark")return{q:`${d.landmark} is in which country?`,v:"🗼",a:d.country,options:opts(d.country,DATA.map(x=>x.country)),h:d.continent,country:d.country};
 return{q:`${d.country} is in which continent?`,v:d.flag,a:d.continent,options:opts(d.continent,[...new Set(DATA.map(x=>x.continent))]),h:"Capital: "+d.capital,country:d.country};
}
function show(id){document.querySelectorAll(".screen").forEach(s=>s.classList.remove("active"));$(id).classList.add("active")}
function start(m){mode=m;index=0;correct=0;lives=3;streak=0;total=60;questions=[];
 let seen=new Set(),count=m==="timed"?20:10;
 while(questions.length<count){let q=makeQ(m);if(!seen.has(q.q)){seen.add(q.q);questions.push(q)}}
 show("game");next(true);
 if(m==="timed"){clearInterval(timer);timer=setInterval(()=>{total--;$("timer").textContent="⏱️ "+total;if(total<=0)end()},1000)}}
function next(first){if(!first)index++;if(index>=questions.length||lives<=0)return end();
 answered=false;let q=questions[index];
 $("qInfo").textContent=`Question ${index+1}/${questions.length}`;$("lives").textContent=lives;$("streak").textContent=streak;
 $("progressBar").style.width=index/questions.length*100+"%";$("visual").textContent=q.v;
 $("question").textContent=q.q;$("hint").textContent="Hint: "+q.h;$("feedback").textContent="";
 $("nextBtn").classList.add("hidden");
 $("options").innerHTML=q.options.map(o=>`<button class="option">${o}</button>`).join("");
 document.querySelectorAll(".option").forEach(b=>b.onclick=()=>answer(b,q));
 if(mode!=="timed"){timeLeft=timePerQ;$("timer").textContent="⏱️ "+timeLeft;clearInterval(timer);
 timer=setInterval(()=>{timeLeft--;$("timer").textContent="⏱️ "+timeLeft;if(timeLeft<=0){clearInterval(timer);answer(null,q)}},1000)}}
function answer(btn,q){if(answered)return;answered=true;if(mode!=="timed")clearInterval(timer);
 let ok=btn&&btn.textContent===q.a;
 document.querySelectorAll(".option").forEach(b=>{b.disabled=true;if(b.textContent===q.a)b.classList.add("correct")});
 if(ok){correct++;streak++;let pts=10+streak*2+timeLeft;save.score+=pts;
  if(q.country&&!save.unlocked.includes(q.country))save.unlocked.push(q.country);
  $("feedback").textContent="✅ Correct! +"+pts+" points";beep(true)}
 else{lives--;streak=0;if(btn)btn.classList.add("wrong");
  $("feedback").textContent="❌ Correct answer: "+q.a;beep(false)}
 save.level=1+Math.floor(save.unlocked.length/8);saveGame();
 mode==="timed"?setTimeout(()=>next(),650):$("nextBtn").classList.remove("hidden")}
function end(){clearInterval(timer);saveGame();show("result");
 $("resultTitle").textContent=correct>=8?"🌍 Globe Master!":correct>=5?"🎉 Great Traveller!":"🧭 Keep Exploring!";
 $("resultText").textContent=`Correct ${correct}/${questions.length} • Score ${save.score} • Unlocked ${save.unlocked.length}/40 countries • Level ${save.level}`}
document.querySelectorAll(".mode").forEach(b=>b.onclick=()=>start(b.dataset.mode));
document.querySelectorAll(".diff").forEach(b=>b.onclick=()=>{timePerQ=+b.dataset.diff;
document.querySelectorAll(".diff").forEach(x=>x.classList.remove("active"));b.classList.add("active")});
$("nextBtn").onclick=()=>next();$("quitBtn").onclick=()=>{clearInterval(timer);show("home")};
$("againBtn").onclick=()=>start(mode);$("homeBtn").onclick=()=>show("home");
$("resetBtn").onclick=()=>{if(confirm("Reset progress?")){save.score=0;save.level=1;save.unlocked=[];saveGame()}};
$("darkBtn").onclick=()=>{save.dark=!save.dark;saveGame()};
$("soundBtn").onclick=()=>{save.sound=!save.sound;saveGame()};
render();