const PLACES={
 platform:{icon:"🚉🌑",name:"Midnight Platform",desc:"The last train arrives with no driver. Your ticket has no destination. Only a date from 10 years ago.",clue:null},
 coachA:{icon:"💺",name:"Coach A – Empty Seats",desc:"Warm seats, half-eaten food, bags left behind. Passengers were here minutes ago.",clue:"🎒 Bag: Family photo. Everyone's faces are scratched out except a small girl."},
 coachB:{icon:"🧳",name:"Coach B – Luggage",desc:"Suitcases stacked to the ceiling. One suitcase is breathing slowly.",clue:"🧳 Suitcase tag: 'If train stops at your station, DO NOT get down. It is not your station.'"},
 dining:{icon:"🍽️",name:"Dining Car",desc:"Plates set for 7 people. 6 chairs pushed back. 1 chair still rocking.",clue:"🍽️ Menu: Today's special — 'Passenger No. 7'. Your seat number is 7."},
 sleeper:{icon:"🛏️",name:"Sleeper Coach",desc:"Curtains closed. Behind one curtain, someone whispers your name in your own voice.",clue:"📓 Diary: 'Day 100 on train. Stations repeat. Conductor collects tickets... and memories.'"},
 conductor:{icon:"🎩",name:"Conductor Cabin",desc:"Uniform hanging without a body inside it. Ticket punch on desk, still warm.",clue:"🎟️ Old tickets: Every ticket punched with same date. One ticket has YOUR name, punched 100 times."},
 engine:{icon:"🚂🔥",name:"Engine Room",desc:"No driver. Controls move by themselves. A lever is labelled: 'FINAL STATION'.",clue:"⚙️ Note on lever: 'Pull only with 5+ clues and a true memory, or train takes a passenger instead.'"}
};
const STATIONS=["Midnight Platform","Your Home Station?","Hospital Station","School Station","Graveyard Halt","Midnight Platform Again","Station With No Name","YOUR FINAL STATION"];
let s=JSON.parse(localStorage.getItem("lastTrain")||"null")||newGame();
let pendingChoice=null;
function newGame(){return{place:"platform",station:1,passengers:6,sanity:100,clues:[],searched:[],choices:[],sound:true,over:false,loop:0}}
const $=id=>document.getElementById(id);
function msg(t){$("message").textContent=t}
function log(t){$("log").innerHTML="• "+t+"<br>"+$("log").innerHTML}
function beep(freq=220){if(!s.sound)return;try{let c=new AudioContext(),o=c.createOscillator(),g=c.createGain();
o.type="sine";o.frequency.value=freq;o.connect(g);g.connect(c.destination);g.gain.value=.06;o.start();o.stop(c.currentTime+.4)}catch(e){}}
function save(){localStorage.setItem("lastTrain",JSON.stringify(s));render()}

function render(){
 $("clock").textContent=s.station>=8?"12:13":"12:0"+Math.min(9,s.station-1);
 $("station").textContent=s.station;$("passengers").textContent=s.passengers;
 $("sanity").textContent=Math.max(0,Math.floor(s.sanity));
 $("soundBtn").textContent=s.sound?"🔊":"🔇";
 let p=PLACES[s.place];
 $("scene").textContent=p.icon;$("placeName").textContent=p.name;$("placeDesc").textContent=p.desc;

 $("compartments").innerHTML="";
 Object.entries(PLACES).forEach(([key,place])=>{
  if(key==="platform")return;
  let b=document.createElement("button");
  b.className="compBtn"+(key===s.place?" current":"");
  b.innerHTML=`${place.icon} ${place.name}<small>${s.searched.includes(key)?"Searched ✓":key===s.place?"You are here":"Explore"}</small>`;
  b.disabled=key===s.place||s.over||!!pendingChoice;
  b.onclick=()=>{s.place=key;s.sanity-=3;msg("You enter "+place.name+"...");beep(160);checkDeath();save()};
  $("compartments").appendChild(b);
 });
 $("clueCount").textContent=`(${s.clues.length}/6)`;
 $("clues").innerHTML=s.clues.length?s.clues.map(c=>"• "+c).join("<br>"):"No clues yet. Search compartments.";
 $("searchBtn").disabled=s.over||!!pendingChoice||s.place==="platform";
 $("nextStationBtn").disabled=s.over||!!pendingChoice;
 if(s.place==="platform")$("searchBtn").textContent="🚂 Board Train First (choose compartment)";
 else $("searchBtn").textContent="🔍 Search Belongings";
}

$("searchBtn").onclick=()=>{
 let place=PLACES[s.place];
 if(s.searched.includes(s.place)){msg("Nothing new. But a passenger's phone rings inside a bag... it shows YOUR number.");s.sanity-=5;save();return}
 s.searched.push(s.place);
 if(place.clue&&!s.clues.includes(place.clue)){
  s.clues.push(place.clue);msg("🔎 Clue found! ("+s.clues.length+"/6)");log(place.clue);beep(700);
 }else msg("You search... only dust and old tickets.");
 if(s.place==="sleeper"){s.sanity-=12;msg("🛏️ Voice behind curtain stops when you open it. Empty bed, warm. Sanity -12");beep(90)}
 checkDeath();save();
};

const CHOICES=[
 {title:"👧 Small Girl in Coach A",text:"A girl holds the scratched family photo. 'Please don't let conductor punch my ticket.'",
  a:"🤝 Hide her ticket",b:"🎩 Call conductor",
  doA(){s.choices.push("savedGirl");s.sanity+=10;return "You hide her ticket. She smiles: 'Then I'll hide yours at final station.'"},
  doB(){s.passengers--;s.sanity-=15;return "Conductor appears from nowhere, punches ticket. Girl vanishes. Passengers -1."}},
 {title:"📱 Ringing Phone",text:"A missing passenger's phone rings. Caller ID: 'YOU — 10 YEARS AGO'",
  a:"📞 Answer call",b:"🔇 Ignore it",
  doA(){s.choices.push("answered");s.sanity-=10;
   if(!s.clues.includes("📞 Call: Your younger self warns: 'Don't pull lever alone. Remember who you are.'"))
    s.clues.push("📞 Call: Your younger self warns: 'Don't pull lever alone. Remember who you are.'");
   return "Your younger voice: 'You boarded to escape that night. Remember?' Clue added."},
  doB(){return "Phone stops. Then every phone in coach rings once together."}},
 {title:"🚪 Station Looks Like Home",text:"Outside window: your home, lights on. Someone waves from door. It looks exactly like you.",
  a:"🏠 Get down here",b:"🚂 Stay on train",
  doA(){s.sanity-=20;s.loop++;return "You step out... and wake up back in Coach A. It was not home. Loop +1, Sanity -20."},
  doB(){s.choices.push("stayed");return "You stay. The waving figure's smile stretches too wide as train leaves."}},
 {title:"🎩 Conductor Appears",text:"Tall conductor, face in shadow: 'Ticket please. Or a memory instead.'",
  a:"🎟️ Give ticket",b:"🧠 Give a memory",
  doA(){s.choices.push("gaveTicket");return "He punches ticket 101st time. 'One more station,' he whispers."},
  doB(){s.sanity-=18;s.choices.push("gaveMemory");return "You forget someone you love. His face becomes a little more like yours."}},
 {title:"🧳 Breathing Suitcase",text:"Suitcase in Coach B is now unzipping itself from inside.",
  a:"🔓 Open it",b:"🏃 Leave coach",
  doA(){s.sanity-=15;
   if(!s.clues.includes("🧳 Inside suitcase: Conductor uniform with your name tag."))
    s.clues.push("🧳 Inside suitcase: Conductor uniform with your name tag.");
   return "Inside: conductor uniform... with YOUR name tag. Clue added. Sanity -15."},
  doB(){s.place="coachA";return "You run to Coach A. Behind you, zipper sound stops."}}
];

$("nextStationBtn").onclick=()=>{
 if(s.place==="platform"){msg("Choose a compartment first to board train.");return}
 s.station++;
 // Passenger disappears most stations
 if(s.station<=7&&Math.random()<0.75&&s.passengers>1){
  s.passengers--;document.body.classList.add("shake");
  setTimeout(()=>document.body.classList.remove("shake"),450);
  log(`Station ${s.station}: ${STATIONS[s.station-1]} — a passenger disappeared. ${s.passengers} left.`);
  msg(`🚉 ${STATIONS[s.station-1]}... lights flicker. A passenger is gone!`);
  beep(80);
 }else{
  log(`Station ${s.station}: ${STATIONS[Math.min(s.station-1,7)]}`);
  msg(`🚉 Arriving: ${STATIONS[Math.min(s.station-1,7)]}`);
 }
 s.sanity-=5;

 if(s.station>=8)return finalStation();
 // Choice event at stations 2-6
 let idx=s.station-2;
 if(idx>=0&&idx<CHOICES.length)showChoice(CHOICES[idx]);
 checkDeath();save();
};
function showChoice(choice){
 pendingChoice=choice;
 $("choiceTitle").textContent=choice.title;
 $("choiceText").textContent=choice.text;
 $("choiceABtn").textContent=choice.a;
 $("choiceBBtn").textContent=choice.b;
 $("choiceBox").classList.remove("hidden");render();
}
function resolveChoice(which){
 if(!pendingChoice)return;
 let result=which==="A"?pendingChoice.doA():pendingChoice.doB();
 log(pendingChoice.title+" — "+result);msg(result);
 pendingChoice=null;$("choiceBox").classList.add("hidden");
 checkDeath();save();
}
$("choiceABtn").onclick=()=>resolveChoice("A");
$("choiceBBtn").onclick=()=>resolveChoice("B");

function finalStation(){
 s.place="engine";s.over=true;
 let good=s.clues.length>=5&&s.choices.includes("savedGirl");
 let medium=s.clues.length>=4;
 if(good){
  msg("🏆 TRUE ENDING: Girl returns your hidden ticket. You pull FINAL STATION lever remembering who you are. Train stops. Dawn. You step out free — passengers return as memories fade.");
  log("🏆 Escaped endless railway with true ending.");
 }else if(medium){
  msg("🌅 ESCAPE ENDING: You pull lever with enough clues. Train stops, but conductor now wears your face. Somewhere, another midnight train departs...");
  log("🌅 Escaped, but at a cost.");
 }else{
  msg("💀 LOOP ENDING: Without enough clues, lever takes you instead. You wake up on Midnight Platform. Ticket punched again. Find 5+ clues & save the girl for true ending.");
  log("💀 Trapped in endless railway loop.");
 }
 beep(good?880:70);save();
}
function checkDeath(){
 if(s.sanity<=0&&!s.over){s.over=true;s.sanity=0;
  msg("🧠 Sanity broken. You become a passenger who disappears at next station... Restart to try again.");beep(60)}
 if(s.passengers<=0&&!s.over){s.over=true;msg("👥 All passengers gone. Conductor turns to you: 'Last passenger.'")}
}
$("resetBtn").onclick=()=>{if(confirm("Board last train again?")){s=newGame();pendingChoice=null;
 $("choiceBox").classList.add("hidden");$("log").innerHTML="";
 msg("Board the train and explore compartments.");log("Midnight. Last train arrives.");save()}};
$("soundBtn").onclick=()=>{s.sound=!s.sound;save()};
if(!$("log").innerHTML)log("Midnight. Last train arrives with no driver.");
render();