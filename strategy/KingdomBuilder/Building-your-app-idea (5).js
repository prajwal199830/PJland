const BUILDINGS={
 house:{icon:"🏠",name:"House",cost:{wood:20},desc:"+5 People capacity"},
 farm:{icon:"🌾",name:"Farm",cost:{wood:15},desc:"+12 Food / day"},
 lumber:{icon:"🪓",name:"Lumber Camp",cost:{gold:20},desc:"+10 Wood / day"},
 quarry:{icon:"⛏️",name:"Quarry",cost:{wood:30,gold:20},desc:"+8 Stone / day"},
 market:{icon:"🏪",name:"Market",cost:{wood:40,stone:10},desc:"+15 Gold / day"},
 barracks:{icon:"🏯",name:"Barracks",cost:{wood:50,stone:30},desc:"Train cheaper, +Defense"},
 castle:{icon:"🏰",name:"Castle",cost:{stone:100,wood:50,gold:100},desc:"+Defense, +Happiness, Empire symbol"},
 temple:{icon:"⛩️",name:"Temple",cost:{stone:40,gold:40},desc:"+10 Happiness"}
};

let s=JSON.parse(localStorage.getItem("kingdomBuilder")||"null")||newGame();
function newGame(){return{day:1,gold:100,wood:80,stone:20,food:60,pop:10,soldiers:2,land:1,happy:70,
buildings:{house:2,farm:1,lumber:0,quarry:0,market:0,barracks:0,castle:0,temple:0},dark:false,sound:true}}
const $=id=>document.getElementById(id);
function popCap(){return 10+s.buildings.house*5}
function defense(){return s.soldiers*2+s.buildings.castle*30+s.buildings.barracks*10}
function rank(){let score=s.land*20+s.buildings.castle*50+Object.values(s.buildings).reduce((a,b)=>a+b,0)*5;
return score>=250?"Empire 👑":score>=150?"Kingdom 🏰":score>=80?"Town 🏘️":score>=40?"Village 🏡":"Tiny Village 🏕️"}
function costText(c){return Object.entries(c).map(([k,v])=>`${v} ${k}`).join(", ")}
function canPay(c){return Object.entries(c).every(([k,v])=>s[k]>=v)}
function pay(c){Object.entries(c).forEach(([k,v])=>s[k]-=v)}
function msg(t){$("message").textContent=t}
function beep(ok){if(!s.sound)return;try{let c=new AudioContext(),o=c.createOscillator(),g=c.createGain();
o.frequency.value=ok?760:200;o.connect(g);g.connect(c.destination);g.gain.value=.08;o.start();o.stop(c.currentTime+.18)}catch(e){}}
function save(){localStorage.setItem("kingdomBuilder",JSON.stringify(s));render()}

function render(){
 ["day","gold","wood","stone","food","pop","soldiers","land","happy"].forEach(k=>$(k).textContent=Math.floor(s[k]));
 $("popCap").textContent=popCap();$("titleRank").textContent=rank();
 document.body.classList.toggle("dark",s.dark);$("soundBtn").textContent=s.sound?"🔊":"🔇";

 let view="";
 Object.entries(s.buildings).forEach(([k,n])=>{view+=BUILDINGS[k].icon.repeat(Math.min(n,12))});
 view+="👥".repeat(Math.min(5,Math.floor(s.pop/10)))+"⚔️".repeat(Math.min(8,s.soldiers));
 $("kingdomView").textContent=view||"🏕️ 🌲🌲";

 $("buildGrid").innerHTML="";
 Object.entries(BUILDINGS).forEach(([key,b])=>{
  let btn=document.createElement("button");btn.className="build";btn.disabled=!canPay(b.cost);
  btn.innerHTML=`${b.icon} ${b.name} <b>x${s.buildings[key]}</b><small>Cost: ${costText(b.cost)}<br>${b.desc}</small>`;
  btn.onclick=()=>build(key);$("buildGrid").appendChild(btn);
 });

 let goals=[
  [s.buildings.house>=5,"Build 5 Houses"],[s.buildings.farm>=3,"Build 3 Farms"],
  [s.buildings.market>=1,"Build a Market"],[s.soldiers>=20,"Train 20 Soldiers"],
  [s.buildings.castle>=1,"Build a Castle"],[s.land>=5,"Expand to 5 Land"],
  [s.pop>=50,"Reach 50 People"],[rank().includes("Empire"),"Become an Empire 👑"]
 ];
 $("goals").innerHTML=goals.map(g=>`${g[0]?"✅":"⬜"} ${g[1]}`).join("<br>");
}
function build(key){let b=BUILDINGS[key];if(!canPay(b.cost))return msg("Not enough resources!");
 pay(b.cost);s.buildings[key]++;
 if(key==="temple"||key==="castle")s.happy=Math.min(100,s.happy+10);
 msg(`Built ${b.icon} ${b.name}!`);beep(true);save()}

function nextDay(){
 s.day++;
 let goldIn=5+s.buildings.market*15+s.land*3;
 let woodIn=5+s.buildings.lumber*10;
 let stoneIn=s.buildings.quarry*8;
 let foodIn=s.buildings.farm*12;
 let foodEat=Math.ceil(s.pop/2)+s.soldiers;
 s.gold+=goldIn;s.wood+=woodIn;s.stone+=stoneIn;s.food+=foodIn-foodEat;

 let event="";
 if(s.food<0){s.food=0;s.happy-=15;s.pop=Math.max(5,s.pop-2);event=" ⚠️ Food shortage! People are unhappy."}
 else if(s.pop<popCap()&&s.happy>=50){let born=Math.min(popCap()-s.pop,1+Math.floor(s.happy/30));s.pop+=born;event=` 👶 +${born} people joined.`}

 // Enemy attack chance increases with land/day
 if(s.day>5&&Math.random()<0.22){
   let enemy=5+s.day+Math.floor(Math.random()*15)+s.land*3;
   if(defense()>=enemy){let loot=20+enemy;s.gold+=loot;event+=` ⚔️ Enemy attacked (power ${enemy})! You won and looted ${loot} gold.`;beep(true)}
   else{let lostGold=Math.min(s.gold,30+enemy),lostSoldiers=Math.min(s.soldiers,3);
     s.gold-=lostGold;s.soldiers-=lostSoldiers;s.happy=Math.max(0,s.happy-10);
     event+=` 💥 Enemy attacked (power ${enemy}, your defense ${defense()})! Lost ${lostGold} gold and ${lostSoldiers} soldiers.`;beep(false)}
 }
 if(Math.random()<0.15){let bonus=pickBonus();event+=bonus}
 s.happy=Math.max(0,Math.min(100,s.happy+(s.buildings.temple>0?1:-1)));
 msg(`Day ${s.day}: +${goldIn} gold, +${woodIn} wood, +${stoneIn} stone, food ${foodIn-foodEat>=0?"+":""}${foodIn-foodEat}.${event}`);
 save();
}
function pickBonus(){
 let r=Math.random();
 if(r<.33){s.gold+=40;return " 🎁 Trader gave 40 gold!"}
 if(r<.66){s.wood+=30;return " 🌲 Found 30 wood in forest!"}
 s.food+=30;return " 🌾 Great harvest! +30 food!";
}
function train(n){
 let discount=s.buildings.barracks>0?0.8:1;
 let cost={gold:Math.floor((n===5?90:20)*discount),food:n===5?45:10};
 if(s.pop<=n)return msg("Not enough people to train. Build houses first.");
 if(!canPay(cost))return msg("Need "+costText(cost));
 pay(cost);s.pop-=n;s.soldiers+=n;msg(`Trained ${n} soldier(s)! Defense now ${defense()}.`);beep(true);save();
}
$("nextDayBtn").onclick=nextDay;
$("trainBtn").onclick=()=>train(1);
$("train5Btn").onclick=()=>train(5);
$("expandBtn").onclick=()=>{
 if(s.gold<50||s.soldiers<10)return msg("Expand needs 50 gold and 10 soldiers.");
 s.gold-=50;s.soldiers-=5;s.land++;s.wood+=30;s.food+=20;
 msg(`🗺️ New territory conquered! Land ${s.land}. 5 soldiers stay to guard it. +30 wood, +20 food.`);beep(true);save();
};
$("taxBtn").onclick=()=>{
 let tax=10+Math.floor(s.pop/2);s.gold+=tax;s.happy=Math.max(0,s.happy-8);
 msg(`Collected ${tax} gold tax. Happiness -8.`);save();
};
$("resetBtn").onclick=()=>{if(confirm("Start new kingdom?")){s=newGame();msg("New tiny village started!");save()}};
$("darkBtn").onclick=()=>{s.dark=!s.dark;save()};
$("soundBtn").onclick=()=>{s.sound=!s.sound;save()};
render();