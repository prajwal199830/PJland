const ROOMS={
 ward:{icon:"🛏️",name:"Ward Room",desc:"You wake up on a cold hospital bed. Your name tag says: PATIENT 13.",item:"battery",doc:"Admission Form: Patient admitted on the 13th. Ward 7. He kept asking for Room 13."},
 corridor:{icon:"🚪",name:"Dark Corridor",desc:"Wheelchair marks on the floor. One wheelchair slowly turns by itself.",item:null,doc:null},
 reception:{icon:"🛎️",name:"Reception",desc:"Old register open. Last entry is written in red ink.",item:"brassKey",doc:"Register: 7 deaths reported that night. All files moved to Doctor's Office safe."},
 pharmacy:{icon:"💊",name:"Pharmacy",desc:"Broken bottles everywhere. Something scratched inside the cabinet.",item:"medicine",doc:"Prescription: Patient 13 must NEVER be given the blue medicine."},
 xray:{icon:"🩻",name:"X-Ray Room",desc:"An X-ray glows on the wall. The skeleton has an extra shadow behind it.",item:"battery",doc:"X-Ray Report: Foreign object inside chest... shaped like a small key."},
 morgue:{icon:"⚰️",name:"Morgue",desc:"Cold drawers. One drawer is open. From inside, knocking... knock... knock...",item:"ironKey",doc:"Death Certificate: Patient 13 died at 3:13 AM. Body missing next morning."},
 office:{icon:"🗄️",name:"Doctor's Office",desc:"A locked safe sits under the desk. Medical records are inside.",item:"safe",doc:"Doctor Note: Safe code = admission date + ward number + deaths. Example format: DDWD"},
 operation:{icon:"🔪",name:"Operation Theatre",desc:"Surgical light flickers. On the table, a note written backwards.",item:"medicine",doc:"Operation Note: We removed something from Patient 13. It is still beating in Room 13."},
 room13:{icon:"🚪👁️",name:"ROOM 13",desc:"The door has no handle. Only a keyhole shaped like an eye.",item:"ending",doc:null,locked:"goldKey"}
};
let s=JSON.parse(localStorage.getItem("room13")||"null")||newGame();
let flashOn=true,patientHere=false;
function newGame(){return{room:"ward",health:100,sanity:100,battery:100,inventory:[],docs:[],searched:[],moves:0,sound:true,over:false,safeOpened:false}}
const $=id=>document.getElementById(id);
function has(item){return s.inventory.includes(item)}
function msg(t){$("message").textContent=t}
function beep(freq=220){if(!s.sound)return;try{let c=new AudioContext(),o=c.createOscillator(),g=c.createGain();
o.type="sawtooth";o.frequency.value=freq;o.connect(g);g.connect(c.destination);g.gain.value=.04;o.start();o.stop(c.currentTime+.35)}catch(e){}}
function save(){localStorage.setItem("room13",JSON.stringify(s));render()}

const ITEM_NAMES={brassKey:"🗝️ Brass Key",ironKey:"🔑 Iron Key",goldKey:"👁️ Eye Key",medicine:"💊 Medicine",battery:"🔋 Battery"};

function render(){
 $("health").textContent=Math.max(0,Math.floor(s.health));
 $("sanity").textContent=Math.max(0,Math.floor(s.sanity));
 $("battery").textContent=Math.max(0,Math.floor(s.battery));
 $("soundBtn").textContent=s.sound?"🔊":"🔇";
 let room=ROOMS[s.room];
 $("scene").textContent=patientHere?"👤":room.icon;
 $("roomName").textContent=room.name;
 $("roomDesc").textContent=room.desc;
 $("flashBtn").textContent="🔦 Flashlight: "+(flashOn?"ON":"OFF");
 document.body.classList.toggle("flashOff",!flashOn||s.battery<=0);

 $("rooms").innerHTML="";
 Object.entries(ROOMS).forEach(([key,r])=>{
  let locked=r.locked&&!has(r.locked);
  let b=document.createElement("button");
  b.className="roomBtn"+(key===s.room?" current":"")+(locked?" locked":"");
  b.innerHTML=`${locked?"🔒":r.icon} ${r.name}<small>${key===s.room?"You are here":locked?"Needs Eye Key":"Go here"}</small>`;
  b.disabled=key===s.room||s.over||patientHere;
  b.onclick=()=>moveTo(key);
  $("rooms").appendChild(b);
 });

 $("inventory").innerHTML=s.inventory.length?
  s.inventory.map(i=>ITEM_NAMES[i]||i).join(" &nbsp; • &nbsp; "):"Empty";
 $("docCount").textContent=`(${s.docs.length}/7)`;
 $("documents").innerHTML=s.docs.length?s.docs.map(d=>"📄 "+d).join("<br>"):"No documents yet. Search rooms.";
 $("searchBtn").disabled=s.over||patientHere;
 $("patientBox").classList.toggle("hidden",!patientHere);
}
function moveTo(key){
 let r=ROOMS[key];
 if(r.locked&&!has(r.locked)){msg("🔒 Room 13 is locked. You need the Eye Key from the safe.");beep(140);return}
 s.room=key;s.moves++;
 if(flashOn)s.battery=Math.max(0,s.battery-6);
 else s.sanity=Math.max(0,s.sanity-8);
 if(s.battery<=0){flashOn=false;s.sanity-=10;msg("🔦 Battery dead! Darkness is eating your sanity. Find batteries.")}
 else msg("You enter "+r.name+"...");
 if(key==="room13")return ending();
 // Patient appears randomly after few moves
 if(s.moves>3&&Math.random()<0.28)triggerPatient();
 checkDeath();save();
}
$("searchBtn").onclick=()=>{
 let room=ROOMS[s.room];
 if(flashOn)s.battery=Math.max(0,s.battery-4);else s.sanity-=6;
 if(s.searched.includes(s.room)){msg("Nothing else here... except the feeling of being watched.");save();return}
 s.searched.push(s.room);
 let found=[];
 if(room.doc&&!s.docs.includes(room.doc)){s.docs.push(room.doc);found.push("📄 Document")}
 if(room.item==="safe"){
  if(!s.safeOpened){$("puzzleBox").classList.remove("hidden");msg("🔐 Found the safe! Solve the medical-record code.");save();return}
 }else if(room.item&&room.item!=="ending"){
  if(room.item==="battery"){s.battery=Math.min(100,s.battery+50);found.push("🔋 Battery +50%")}
  else if(room.item==="medicine"){s.health=Math.min(100,s.health+30);found.push("💊 Medicine +30 HP")}
  else if(!has(room.item)){s.inventory.push(room.item);found.push(ITEM_NAMES[room.item])}
 }
 msg(found.length?"Found: "+found.join(", "):"You found nothing... but heard whispering behind you.");
 if(s.room==="morgue"){s.sanity-=15;msg("⚰️ The drawer slams shut by itself! Sanity -15. Found: "+found.join(", "));beep(90)}
 if(Math.random()<0.18&&s.moves>2)triggerPatient();
 checkDeath();save();
};
// Safe code: 13 (date) + 7 (ward) + 7 (deaths) = 1377
$("codeBtn").onclick=()=>{
 if($("codeInput").value==="1377"){
  s.safeOpened=true;
  if(!has("goldKey"))s.inventory.push("goldKey");
  $("puzzleBox").classList.add("hidden");
  msg("✅ Safe opened! Got 👁️ Eye Key. Now go to ROOM 13... if you dare.");
  beep(660);
 }else{
  s.sanity-=10;document.body.classList.add("shake");
  setTimeout(()=>document.body.classList.remove("shake"),450);
  msg("❌ Wrong code! Alarm whisper: '13... ward... deaths...' Sanity -10");
  beep(120);
 }
 checkDeath();save();
};
$("closePuzzleBtn").onclick=()=>$("puzzleBox").classList.add("hidden");

function triggerPatient(){
 patientHere=true;beep(80);
 $("patientText").textContent="A tall patient stands in the doorway, head tilted. He whispers: 'You took my bed... Patient 13.'";
 msg("👤 THE MYSTERIOUS PATIENT FOUND YOU!");
}
function resolvePatient(action){
 patientHere=false;
 if(action==="run"){
  if(Math.random()<.65){s.room="corridor";s.sanity-=10;msg("🏃 You escaped to corridor! Sanity -10")}
  else{s.health-=25;s.sanity-=15;msg("💥 He grabbed you! Health -25, Sanity -15")}
 }else if(action==="hide"){
  if(!flashOn||Math.random()<.6){msg("🫣 He walks past... dragging something. You survived.")}
  else{s.health-=20;msg("👁️ He saw your flashlight! Health -20")}
 }else if(action==="flash"){
  if(flashOn&&s.battery>=15){s.battery-=15;msg("🔦 He screams and vanishes! Battery -15%");beep(900)}
  else{s.health-=25;msg("🔦 Flashlight too weak! He attacks. Health -25")}
 }
 checkDeath();save();
}
$("runBtn").onclick=()=>resolvePatient("run");
$("hidePatientBtn").onclick=()=>resolvePatient("hide");
$("flashPatientBtn").onclick=()=>resolvePatient("flash");
$("hideBtn").onclick=()=>{flashOn=false;s.sanity=Math.max(0,s.sanity-5);msg("🫣 You hide in darkness. Flashlight OFF, sanity -5, but patient less likely to find you.");save()};
$("flashBtn").onclick=()=>{if(s.battery<=0)return msg("🔦 No battery! Search rooms for 🔋");flashOn=!flashOn;save()};

function ending(){
 s.over=true;
 msg(s.docs.length>=5?
  "👁️ SECRET REVEALED: You ARE Patient 13. The beating heart in Room 13 is yours. You lock the door from inside... 🏆 TRUE ENDING":
  "🚪 You entered Room 13 without knowing the truth. The door closes. Now YOU are the mysterious patient... 💀 BAD ENDING (Find 5+ documents for true ending)");
 beep(70);save();
}
function checkDeath(){
 if(s.health<=0||s.sanity<=0){
  s.over=true;patientHere=false;
  msg(s.health<=0?"💀 The patient caught you. You are now part of the hospital.":"🧠 Your sanity broke. You sit in Room 13, whispering forever.");
 }
}
$("resetBtn").onclick=()=>{if(confirm("Restart hospital nightmare?")){s=newGame();flashOn=true;patientHere=false;
 $("puzzleBox").classList.add("hidden");msg("You wake up again... Search the Ward Room.");save()}};
$("soundBtn").onclick=()=>{s.sound=!s.sound;save()};
render();