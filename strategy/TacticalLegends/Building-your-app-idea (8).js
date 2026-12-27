const COLS=8,ROWS=6;
const TERRAIN=[
"........",".F..H.R.","..~~....",".R..F.H.","....~~..",".H.F...."
];
let mission=1,turn=1,score=0,selected=null,abilityMode=false,sound=true,dark=false,enemyTurn=false;
let heroes=[],enemies=[];
const $=id=>document.getElementById(id);
const dist=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
function terrainAt(x,y){return TERRAIN[y][x]}
function terrainName(t){return t==="F"?"🌲 Forest (+Defense)":t==="H"?"⛰️ Hill (+Damage)":t==="~"?"🌊 Water":t==="R"?"🪨 Rock":"Plain"}
function msg(t){$("message").textContent=t}
function log(t){$("log").innerHTML="• "+t+"<br>"+$("log").innerHTML}
function beep(ok){if(!sound)return;try{let c=new AudioContext(),o=c.createOscillator(),g=c.createGain();
o.frequency.value=ok?780:190;o.connect(g);g.connect(c.destination);g.gain.value=.06;o.start();o.stop(c.currentTime+.15)}catch(e){}}

function setupMission(){
 turn=1;selected=null;abilityMode=false;enemyTurn=false;
 heroes=[
  {id:"knight",icon:"🗡️",name:"Knight",x:0,y:1,hp:42,maxHp:42,move:3,range:1,damage:16,ability:"Shield Bash"},
  {id:"archer",icon:"🏹",name:"Archer",x:0,y:3,hp:28,maxHp:28,move:3,range:3,damage:12,ability:"Triple Shot"},
  {id:"mage",icon:"🔮",name:"Mage",x:1,y:5,hp:24,maxHp:24,move:2,range:2,damage:18,ability:"Fire Blast"},
  {id:"healer",icon:"💚",name:"Healer",x:0,y:5,hp:26,maxHp:26,move:3,range:2,damage:6,ability:"Heal All"}
 ];
 heroes.forEach(h=>{h.moved=false;h.acted=false;h.abilityUsed=false});
 let count=3+mission,icons=["👺","🧟","👹","🦹","🐺","👽","💀","🧌"];
 enemies=[];
 for(let i=0;i<count;i++){
  let x,y,tries=0;
  do{x=5+Math.floor(Math.random()*3);y=Math.floor(Math.random()*ROWS);tries++}
  while(tries<50&&(terrainAt(x,y)==="~"||terrainAt(x,y)==="R"||enemies.some(e=>e.x===x&&e.y===y)));
  let hp=24+mission*7+(i===count-1?18:0);
  enemies.push({icon:i===count-1?"👹":icons[i%icons.length],name:i===count-1?"Boss":"Enemy",
   x,y,hp,maxHp:hp,move:2,range:i%3===2?2:1,damage:7+mission*2});
 }
 $("log").innerHTML="";
 log(`Mission ${mission} started. Defeat ${enemies.length} enemies.`);
 msg(`🎯 Mission ${mission}: Select a hero. Blue = move, Red = attack.`);
 render();
}
function unitAt(x,y){return heroes.find(h=>h.hp>0&&h.x===x&&h.y===y)||enemies.find(e=>e.hp>0&&e.x===x&&e.y===y)}
function canMoveTo(h,x,y){
 if(x<0||y<0||x>=COLS||y>=ROWS||h.moved||h.acted)return false;
 if(Math.abs(x-h.x)+Math.abs(y-h.y)>h.move||(x===h.x&&y===h.y))return false;
 let t=terrainAt(x,y);if(t==="~"||t==="R")return false;
 return !unitAt(x,y);
}
function effectiveRange(h){return h.range+(terrainAt(h.x,h.y)==="H"?1:0)}
function canAttack(h,e){return !h.acted&&e.hp>0&&dist(h,e)<=effectiveRange(h)}

function render(){
 $("mission").textContent=mission;$("turn").textContent=turn;$("score").textContent=score;
 let board=$("board");board.innerHTML="";
 for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++){
  let t=terrainAt(x,y),btn=document.createElement("button");
  btn.className="tile "+(t==="F"?"forest":t==="H"?"hill":t==="~"?"water":t==="R"?"rock":"plain");
  let hero=heroes.find(h=>h.hp>0&&h.x===x&&h.y===y);
  let enemy=enemies.find(e=>e.hp>0&&e.x===x&&e.y===y);
  let terrainIcon=t==="F"?"🌲":t==="H"?"⛰️":t==="~"?"🌊":t==="R"?"🪨":"";
  if(selected&&canMoveTo(selected,x,y))btn.classList.add("move");
  if(selected&&enemy&&canAttack(selected,enemy))btn.classList.add("attack");
  if(hero&&hero===selected)btn.classList.add("selected");
  if(hero&&hero.acted)btn.classList.add("done");

  if(hero)btn.innerHTML=`${hero.icon}<small>${hero.name} ${hero.hp}/${hero.maxHp}</small>
   <div class="hpbar"><div style="width:${hero.hp/hero.maxHp*100}%"></div></div>`;
  else if(enemy)btn.innerHTML=`${enemy.icon}<small>${enemy.name} ${enemy.hp}/${enemy.maxHp}</small>
   <div class="hpbar enemyHp"><div style="width:${enemy.hp/enemy.maxHp*100}%"></div></div>`;
  else btn.innerHTML=terrainIcon;
  btn.title=terrainName(t);
  btn.onclick=()=>clickTile(x,y,hero,enemy);
  board.appendChild(btn);
 }
 if(selected){
  $("heroName").textContent=`${selected.icon} ${selected.name} — HP ${selected.hp}/${selected.maxHp}`;
  $("heroInfo").textContent=`Move ${selected.moved?"used":selected.move+" tiles"} • Range ${effectiveRange(selected)} • Damage ${selected.damage} • Terrain: ${terrainName(terrainAt(selected.x,selected.y))} • Ability: ${selected.ability}${selected.abilityUsed?" (used)":""}`;
  $("abilityBtn").disabled=selected.acted||selected.abilityUsed||enemyTurn;
  $("waitBtn").disabled=selected.acted||enemyTurn;
 }else{
  $("heroName").textContent="Select a Hero";
  $("abilityBtn").disabled=true;$("waitBtn").disabled=true;
 }
 $("endTurnBtn").disabled=enemyTurn;
}
function clickTile(x,y,hero,enemy){
 if(enemyTurn)return;
 if(hero&&!hero.acted){selected=hero;abilityMode=false;msg(`${hero.icon} ${hero.name} selected. Move blue / attack red.`);render();return}
 if(!selected)return msg("Select a hero first.");
 if(enemy&&canAttack(selected,enemy)){attack(selected,enemy);return}
 if(canMoveTo(selected,x,y)){
  selected.x=x;selected.y=y;selected.moved=true;
  msg(`${selected.icon} moved to ${terrainName(terrainAt(x,y))}. Now attack or Wait.`);
  log(`${selected.name} moved. ${terrainName(terrainAt(x,y))}`);
  beep(true);render();return;
 }
 msg("❌ Cannot move/attack there. Check blue/red tiles.");
}
function damageCalc(attacker,defender,base){
 let dmg=base;
 if(terrainAt(attacker.x,attacker.y)==="H")dmg+=4;
 if(terrainAt(defender.x,defender.y)==="F")dmg=Math.max(1,dmg-5);
 // Rock cover: defender next to rock
 let nearRock=[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>{
  let x=defender.x+dx,y=defender.y+dy;
  return x>=0&&y>=0&&x<COLS&&y<ROWS&&terrainAt(x,y)==="R"});
 if(nearRock)dmg=Math.max(1,dmg-3);
 return dmg;
}
function attack(hero,enemy){
 let dmg=damageCalc(hero,enemy,hero.damage);
 enemy.hp-=dmg;hero.acted=true;hero.moved=true;score+=dmg;
 log(`${hero.icon} ${hero.name} hit ${enemy.icon} for ${dmg}${enemy.hp<=0?" — defeated!":""}`);
 msg(enemy.hp<=0?`✅ ${enemy.name} defeated!`:`Hit for ${dmg}. Enemy HP ${enemy.hp}`);
 beep(true);selected=null;checkWin();render();
}
$("abilityBtn").onclick=()=>{
 if(!selected||selected.abilityUsed||selected.acted)return;
 let h=selected;h.abilityUsed=true;h.acted=true;h.moved=true;
 if(h.id==="knight"){
  enemies.filter(e=>e.hp>0&&dist(h,e)<=1).forEach(e=>e.hp-=22);
  log("🗡️ Shield Bash hit all adjacent enemies for 22!");
 }else if(h.id==="archer"){
  enemies.filter(e=>e.hp>0).sort((a,b)=>dist(h,a)-dist(h,b)).slice(0,3).forEach(e=>e.hp-=12);
  log("🏹 Triple Shot hit 3 nearest enemies!");
 }else if(h.id==="mage"){
  enemies.filter(e=>e.hp>0&&dist(h,e)<=3).forEach(e=>e.hp-=16);
  log("🔮 Fire Blast burned enemies in range!");
 }else if(h.id==="healer"){
  heroes.filter(x=>x.hp>0).forEach(x=>x.hp=Math.min(x.maxHp,x.hp+14));
  log("💚 Heal All restored 14 HP to team!");
 }
 score+=25;msg(`✨ ${h.ability} used!`);beep(true);selected=null;checkWin();render();
};
$("waitBtn").onclick=()=>{if(selected){selected.acted=true;selected.moved=true;log(selected.name+" waits.");selected=null;render()}};

function checkWin(){
 if(enemies.every(e=>e.hp<=0)){
  score+=200+mission*50;
  if(mission>=5){msg("👑 ALL MISSIONS COMPLETE! Tactical Legend! Score "+score);log("🏆 Campaign complete!")}
  else{mission++;msg(`🏆 Mission complete! Next Mission ${mission} starting...`);setTimeout(setupMission,1200)}
  return true;
 }
 if(heroes.every(h=>h.hp<=0)){msg("💀 Team defeated on Mission "+mission+". Reset Mission to retry.");return true}
 return false;
}
$("endTurnBtn").onclick=()=>{
 if(enemyTurn||checkWin())return;
 enemyTurn=true;selected=null;msg("👹 Enemy turn...");render();
 setTimeout(()=>{
  enemies.filter(e=>e.hp>0).forEach(enemy=>{
   let targets=heroes.filter(h=>h.hp>0).sort((a,b)=>dist(enemy,a)-dist(enemy,b));
   if(!targets.length)return;
   let target=targets[0];
   // Move towards target if out of range
   if(dist(enemy,target)>enemy.range){
    let best=null,bestDist=dist(enemy,target);
    for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++){
     if(Math.abs(x-enemy.x)+Math.abs(y-enemy.y)<=enemy.move&&!unitAt(x,y)
        &&terrainAt(x,y)!=="~"&&terrainAt(x,y)!=="R"&&dist({x,y},target)<bestDist){
      best={x,y};bestDist=dist({x,y},target);
     }
    }
    if(best){enemy.x=best.x;enemy.y=best.y}
   }
   target=heroes.filter(h=>h.hp>0).sort((a,b)=>dist(enemy,a)-dist(enemy,b))[0];
   if(target&&dist(enemy,target)<=enemy.range){
    let dmg=damageCalc(enemy,target,enemy.damage);
    target.hp-=dmg;log(`${enemy.icon} hit ${target.icon} ${target.name} for ${dmg}`);
   }
  });
  turn++;enemyTurn=false;
  heroes.forEach(h=>{h.moved=false;h.acted=false});
  if(!checkWin())msg(`🔄 Turn ${turn}: Your move, Commander.`);
  beep(false);render();
 },700);
};
$("resetBtn").onclick=setupMission;
$("soundBtn").onclick=()=>{sound=!sound;$("soundBtn").textContent=sound?"🔊":"🔇"};
$("darkBtn").onclick=()=>{dark=!dark;document.body.classList.toggle("dark",dark)};
setupMission();