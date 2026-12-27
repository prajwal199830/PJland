const ROOMS={
 hall:{icon:"🏚️🪞",name:"Entrance Hall",desc:"Mirrors cover every wall. Your reflection entered half a second after you.",item:null,clue:"📜 Note: 'Real reflection copies you. Fake reflection watches you.'"},
 library:{icon:"📚🪞",name:"Mirror Library",desc:"Books in mirror have different titles. One book exists only in reflection.",item:"shard",clue:"📖 Mirror-book: 'Words reversed in mirror must be spoken true to open hidden doors.'",puzzle:"ESCAPE"},
 bedroom:{icon:"🛏️🪞",name:"Bedroom",desc:"In mirror, someone sleeps in bed. In real room, bed is empty... but warm.",item:"shard",clue:"🛏️ Under pillow: Photo of you sleeping in this room. Date: tomorrow."},
 bathroom:{icon:"🛁🪞",name:"Bathroom",desc:"Foggy mirror. Writing appears by itself: 'BEHIND YOU'. You turn. Nobody. Mirror-you didn't turn.",item:null,clue:"✍️ Mirror writing changes: 'One of us is fake. Find real reflection in Ballroom.'",fake:true},
 ballroom:{icon:"💃🪞",name:"Ballroom of Mirrors",desc:"Hundreds of reflections dance. You are standing still. Only one reflection stands still with you.",item:"shard",clue:null,fake:true},
 nursery:{icon:"🧸🪞",name:"Nursery",desc:"Toys face the mirror, not the room. A music box plays backwards.",item:"shard",clue:"🧸 Doll whisper: 'Hidden room behind library mirror. Say the reversed word.'",puzzle:"MIRROR"},
 hidden:{icon:"🚪👁️",name:"Hidden Room",desc:"A room that exists only in mirrors. A door with 4 shard-shaped holes waits here.",item:"ending",clue:"👁️ Wall writing: 'Place 4 Mirror Shards to rebuild true mirror and leave.'",hiddenRoom:true},
 attic:{icon:"🕯️🪞",name:"Attic",desc:"Covered mirrors. One cover moves like breathing. Under it, your reflection is older.",item:null,clue:"🕯️ Old letter: 'House traps you when timer reaches 100%. Every wrong reflection feeds it.'",puzzle:"TRUTH"}
};
let s=JSON.parse(localStorage.getItem("mirrorHouse")||"null")||newGame();
let pendingFake=false,pendingPuzzle=null;
function newGame(){return{room:"hall",sanity:100,timer:0,shards:0,inventory:[],searched:[],mirrored:[],hiddenFound:false,sound:true,over:false}}
const $=id=>document.getElementById(id);
function msg(t){$("message").textContent=t}
function log(t){$("log").innerHTML="• "+t+"<br>"+$("log").innerHTML}
function beep(freq=240){if(!s.sound)return;try{let c=new AudioContext(),o=c.createOscillator(),g=c.createGain();
o.type="sine";o.frequency.value=freq;o.connect(g);g.connect(c.destination);g.gain.value=.06;o.start();o.stop(c.currentTime+.4)}catch(e){}}
function save(){localStorage.setItem("mirrorHouse",JSON.stringify(s));render()}
function advanceTimer(n){s.timer=Math.min(100,s.timer+n)}

function render(){
 $("timer").textContent=Math.floor(s.timer);
 $("sanity").textContent=Math.max(0,Math.floor(s.sanity));
 $("shards").textContent=s.shards;
 $("soundBtn").textContent=s.sound?"🔊":"🔇";
 let r=ROOMS[s.room];
 $("scene").textContent=r.icon;$("roomName").textContent=r.name;$("roomDesc").textContent=r.desc;

 $("rooms").innerHTML="";
 Object.entries(ROOMS).forEach(([key,room])=>{
  if(room.hiddenRoom&&!s.hiddenFound)return;
  let b=document.createElement("button");
  b.className="roomBtn"+(key===s.room?" current":"")+(room.hiddenRoom?" hiddenRoom":"");
  b.innerHTML=`${room.icon} ${room.name}<small>${key===s.room?"You are here":room.hiddenRoom?"Hidden room found!":"Go here"}</small>`;
  b.disabled=key===s.room||s.over||pendingFake||!!pendingPuzzle;
  b.onclick=()=>moveTo(key);
  $("rooms").appendChild(b);
 });
 $("inventory").innerHTML=s.inventory.length?s.inventory.map(i=>"• "+i).join("<br>"):"Empty — find 4 🪞 Mirror Shards";
 $("mirrorBtn").disabled=s.over||pendingFake||!!pendingPuzzle;
 $("searchBtn").disabled=s.over||pendingFake||!!pendingPuzzle;
}
function moveTo(key){
 s.room=key;advanceTimer(4);s.sanity-=2;
 msg("You enter "+ROOMS[key].name+"... your reflection follows late.");
 if(key==="hidden")return tryEnding();
 checkDeath();save();
}
$("searchBtn").onclick=()=>{
 let room=ROOMS[s.room];advanceTimer(3);
 if(s.searched.includes(s.room)){msg("Nothing new. In mirror, you are still searching...");s.sanity-=4;checkDeath();save();return}
 s.searched.push(s.room);
 let found=[];
 if(room.clue&&!s.inventory.includes(room.clue)){s.inventory.push(room.clue);found.push("clue")}
 if(room.item==="shard"){s.shards++;found.push("🪞 Mirror Shard ("+s.shards+"/4)");beep(760)}
 msg(found.length?"Found: "+found.join(", "):"You find only your reflection, watching.");
 if(found.length)log(ROOMS[s.room].name+": Found "+found.join(", "));
 checkDeath();save();
};
$("mirrorBtn").onclick=()=>{
 let room=ROOMS[s.room];advanceTimer(3);
 if(room.fake&&!s.mirrored.includes(s.room))return startFakeTest();
 if(room.puzzle&&!s.mirrored.includes(s.room))return startPuzzle(room.puzzle);
 if(s.mirrored.includes(s.room)){msg("Mirror shows normal you now. It blinks when you don't.");s.sanity-=5}
 else{
  s.mirrored.push(s.room);
  let visions=[
   "🪞 Mirror shows room 100 years ago. A family stares at you from inside.",
   "🪞 Mirror-you mouths: 'Don't trust the smiling one.'",
   "🪞 Mirror shows hidden door behind you. Real wall has no door... yet.",
   "🪞 In mirror, house is on fire. You feel heat on your back."
  ];
  let v=visions[Math.floor(Math.random()*visions.length)];
  msg(v);log(v);s.sanity-=6;beep(140);
 }
 checkDeath();save();
};

// Fake reflection test
function startFakeTest(){
 pendingFake=true;
 $("fakeBox").classList.remove("hidden");
 let correct=Math.floor(Math.random()*3);
 let options=[
  "🙋 Reflection raises LEFT hand, blinks with you",
  "🙋‍♂️ Reflection raises RIGHT hand, smiles",
  "🧍 Reflection stands still, watches you"
 ];
 // Shuffle but track correct text (first option is real: mirror copies left as left in puzzle logic clue)
 options.sort(()=>Math.random()-.5);
 $("fakeText").textContent="You raise your LEFT hand and blink. Three reflections appear. Real one copies you exactly. Fake ones smile or watch.";
 $("fakeChoices").innerHTML="";
 options.forEach(text=>{
  let b=document.createElement("button");b.textContent=text;
  b.onclick=()=>resolveFake(text.includes("LEFT"));
  $("fakeChoices").appendChild(b);
 });
 msg("👁️ Identify the REAL reflection!");beep(90);render();
}
function resolveFake(isReal){
 pendingFake=false;$("fakeBox").classList.add("hidden");
 s.mirrored.push(s.room);
 if(isReal){
  s.sanity=Math.min(100,s.sanity+10);
  if(s.shards<4&&!s.searched.includes(s.room+"_fake")){
   s.searched.push(s.room+"_fake");s.shards++;
   msg("✅ Real reflection! It hands you 🪞 Mirror Shard ("+s.shards+"/4). Sanity +10");
  }else msg("✅ Real reflection! Fake ones crack and vanish. Sanity +10");
  log("Identified real reflection in "+ROOMS[s.room].name);beep(720);
 }else{
  s.sanity-=22;advanceTimer(12);
  document.body.classList.add("shake");setTimeout(()=>document.body.classList.remove("shake"),450);
  msg("❌ FAKE REFLECTION! It steps OUT of mirror wearing your smile. Sanity -22, House traps faster!");
  log("Chose fake reflection in "+ROOMS[s.room].name);beep(70);
 }
 checkDeath();save();
}

// Reversed word puzzle
function startPuzzle(word){
 pendingPuzzle=word;
 $("reversedWord").textContent=word;
 $("puzzleInput").value="";
 $("puzzleBox").classList.remove("hidden");
 msg("🪞 Mirror shows reversed word. Type the real word.");render();
}
$("puzzleBtn").onclick=()=>{
 let ans=$("puzzleInput").value.trim().toUpperCase();
 if(ans===pendingPuzzle){
  s.mirrored.push(s.room);
  if(pendingPuzzle==="MIRROR"||pendingPuzzle==="ESCAPE"){
   if(!s.hiddenFound){s.hiddenFound=true;msg("🚪 Hidden Room revealed behind mirror! Go to Hidden Room when you have 4 shards.");log("Hidden Room discovered!")}
   else msg("✅ Correct word! Mirror ripples like water.");
  }else msg("✅ Correct! Old reflection nods and fades peacefully. Sanity +10"),s.sanity=Math.min(100,s.sanity+10);
  beep(800);
 }else{
  s.sanity-=15;advanceTimer(8);
  msg("❌ Wrong word! Mirror-you laughs with your voice. Sanity -15");beep(100);
 }
 pendingPuzzle=null;$("puzzleBox").classList.add("hidden");
 checkDeath();save();
};
$("closePuzzleBtn").onclick=()=>{pendingPuzzle=null;$("puzzleBox").classList.add("hidden");save()};

function tryEnding(){
 if(s.shards>=4){
  s.over=true;
  msg(s.sanity>=50?
   "🏆 TRUE ENDING: 4 shards rebuild true mirror. You step through and wake outside mansion at dawn. Behind you, fake-you waves from window... then cracks.":
   "🌅 ESCAPE ENDING: You escape through true mirror, but sometimes your reflection still smiles first.");
  log("Escaped Mirror House with "+s.shards+" shards.");beep(880);
 }else{
  msg("🚪 Door needs 4 Mirror Shards. You have "+s.shards+"/4. Search rooms, solve mirror puzzles, pass fake-reflection tests.");
 }
 save();
}
function checkDeath(){
 if(s.timer>=100&&!s.over){s.over=true;pendingFake=false;pendingPuzzle=null;
  $("fakeBox").classList.add("hidden");$("puzzleBox").classList.add("hidden");
  msg("🪞 HOUSE TRAPPED YOU FOREVER. Now you are a reflection, watching next visitor enter... Restart to try again.");beep(60)}
 if(s.sanity<=0&&!s.over){s.over=true;s.sanity=0;
  msg("🧠 Sanity broken. You can't tell which side of mirror you are on anymore.")}
}
$("resetBtn").onclick=()=>{if(confirm("Enter Mirror House again?")){s=newGame();pendingFake=false;pendingPuzzle=null;
 $("fakeBox").classList.add("hidden");$("puzzleBox").classList.add("hidden");$("log").innerHTML="";
 msg("Look into mirrors carefully.");log("Entered Mirror House.");save()}};
$("soundBtn").onclick=()=>{s.sound=!s.sound;save()};
if(!$("log").innerHTML)log("Entered Mirror House. Reflection entered late.");
render();