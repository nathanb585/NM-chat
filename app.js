import{initializeApp}from"https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import{getAuth,createUserWithEmailAndPassword,signInWithEmailAndPassword,onAuthStateChanged,signOut}from"https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import{getFirestore,doc,setDoc,getDoc,updateDoc,deleteDoc,collection,addDoc,query,where,orderBy,onSnapshot,serverTimestamp,getDocs}from"https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
const firebaseConfig={apiKey:"AIzaSyD2WO6Fxs4LKaJFiBdUBDsilE49V_P2oX4",authDomain:"nm-chat-835e1.firebaseapp.com",projectId:"nm-chat-835e1",storageBucket:"nm-chat-835e1.firebasestorage.app",messagingSenderId:"634809480739",appId:"1:634809480739:web:9f143a4ae38959574f2396"};
const app=initializeApp(firebaseConfig),auth=getAuth(app),db=getFirestore(app);
let me=null,myData={},chatId=null,other=null,chatData=null,unsub=null,unsub2=null,users={},chats=[],reqs=[],replyText="",rec=null,chunks=[];
const $=id=>document.getElementById(id),esc=s=>(s||"").replace(/</g,"&lt;");
const cleanU=s=>s.trim().toLowerCase().replace(/^@/,"").replace(/[^a-z0-9_.]/g,"");
const avHtml=(u,ring)=>`<div class="av ${ring?'statusRing':''}">${u?.photo?`<img src="${u.photo}">`:esc((u?.name||"?")[0].toUpperCase())}${u&&Date.now()-(u.lastSeen||0)<120000?'<div class="dot"></div>':''}</div>`;
const tm=t=>t?new Date(t).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}):"";
const pair=(a,b)=>[a,b].sort().join("_");
const friendIds=()=>reqs.filter(r=>r.status=="accepted").map(r=>r.members.find(x=>x!=me.uid));
const isFriend=id=>friendIds().includes(id);
async function usernameFree(u){let s=await getDocs(query(collection(db,"users"),where("username","==",u)));return s.empty||s.docs[0].id==me?.uid}
window.signup=async()=>{try{let u=cleanU($("username").value);
if(u.length<3)return $("err").innerText="Username must be 3+ letters";
let taken=await getDocs(query(collection(db,"users"),where("username","==",u)));
if(!taken.empty)return $("err").innerText="@"+u+" is already taken";
let r=await createUserWithEmailAndPassword(auth,$("email").value,$("pass").value);
await setDoc(doc(db,"users",r.user.uid),{name:$("name").value||u,username:u,about:"Hey there! I am using NM Chat",lastSeen:Date.now()});
}catch(e){$("err").innerText=e.message}};
window.login=async()=>{try{await signInWithEmailAndPassword(auth,$("email").value,$("pass").value)}catch(e){$("err").innerText=e.message}};
window.logout=()=>signOut(auth);
window.saveUsername=async(id)=>{let u=cleanU($(id).value);
if(u.length<3)return alert("Username must be 3+ letters");
if(!await usernameFree(u))return alert("@"+u+" is already taken");
await setDoc(doc(db,"users",me.uid),{username:u},{merge:true});alert("Saved @"+u+" ✅")};
onAuthStateChanged(auth,async u=>{
setTimeout(()=>$("loading").style.display="none",900);
if(!u){$("auth").style.display="block";$("home").style.display="none";$("setup").style.display="none";$("chat").style.display="none";$("out").innerText="";return}
me=u;$("auth").style.display="none";
let s=await getDoc(doc(db,"users",u.uid));
if(!s.exists())await setDoc(doc(db,"users",u.uid),{name:"NM User",about:"Hey there! I am using NM Chat",lastSeen:Date.now()});
$("out").innerHTML='<a href="#" onclick="logout()" style="color:#fff">Logout</a>';
setInterval(()=>setDoc(doc(db,"users",me.uid),{lastSeen:Date.now()},{merge:true}),20000);
setDoc(doc(db,"users",me.uid),{lastSeen:Date.now()},{merge:true});
onSnapshot(collection(db,"users"),snap=>{users={};snap.forEach(d=>users[d.id]=d.data());myData=users[me.uid]||{};
if(!myData.username){$("setup").style.display="block";$("home").style.display="none";return}
$("setup").style.display="none";
if($("chat").style.display!="flex")$("home").style.display="block";
$("hi").innerHTML="Hi, "+esc(myData.name)+" <small>@"+esc(myData.username)+"</small>";
$("myUser").innerText="@"+myData.username;
$("pname").value=myData.name||"";$("pusername").value=myData.username||"";$("pabout").value=myData.about||"";
$("myAv").innerHTML=myData.photo?`<img src="${myData.photo}">`:esc((myData.name||"?")[0].toUpperCase());
renderAll();});
onSnapshot(query(collection(db,"friendRequests"),where("members","array-contains",me.uid)),snap=>{reqs=[];snap.forEach(d=>reqs.push({id:d.id,...d.data()}));renderAll();});
onSnapshot(query(collection(db,"chats"),where("members","array-contains",me.uid)),snap=>{chats=[];snap.forEach(d=>chats.push({id:d.id,...d.data()}));chats.sort((a,b)=>(b.lastTime||0)-(a.lastTime||0));renderAll();});
onSnapshot(query(collection(db,"statuses"),orderBy("time","desc")),snap=>{let html="";snap.forEach(d=>{let s=d.data();
if(Date.now()-s.time<86400000&&(s.uid==me.uid||isFriend(s.uid))){html+=`<div class="user" onclick="viewSt('${d.id}')">${avHtml(users[s.uid],1)}<div><b>${esc(s.name)}</b><br><small>${tm(s.time)}</small></div></div>`;window["st_"+d.id]=s}});
$("statusList").innerHTML=html||"<p>No status from friends yet</p>";});
});
window.viewSt=id=>{let s=window["st_"+id];let v=$("viewStatus");v.style.display="flex";v.style.background=s.color;v.innerHTML=esc(s.text)+"<br><small style='color:#fff'>"+esc(s.name)+"</small>"};
window.tab=t=>{["chats","friends","status","profile"].forEach(x=>{$("p"+x[0].toUpperCase()+x.slice(1)).style.display=x==t?"block":"none";$("t"+x[0].toUpperCase()+x.slice(1)).className=x==t?"on":""})};
window.findUser=async()=>{let u=cleanU($("search").value);if(!u)return;
let s=await getDocs(query(collection(db,"users"),where("username","==",u)));
if(s.empty)return $("found").innerHTML="<p>No user @"+esc(u)+" found</p>";
let d=s.docs[0],user=d.data();if(d.id==me.uid)return $("found").innerHTML="<p>That's you 😄</p>";
let r=reqs.find(x=>x.members.includes(d.id));
let btn=isFriend(d.id)?`<button class="smallbtn green" onclick="openUser('${d.id}')">Chat</button>`:
r&&r.from==me.uid?`<button class="smallbtn grey">Request sent ⏳</button>`:
r?`<button class="smallbtn green" onclick="acceptReq('${r.id}')">Accept</button>`:
`<button class="smallbtn" onclick="sendReq('${d.id}')">Add Friend</button>`;
$("found").innerHTML=`<div class="user">${avHtml(user)}<div class="grow"><b>${esc(user.name)}</b><br><small>@${esc(user.username)}</small></div>${btn}</div>`;};
window.sendReq=async uid=>{await setDoc(doc(db,"friendRequests",pair(me.uid,uid)),{from:me.uid,to:uid,members:[me.uid,uid],status:"pending",time:Date.now()});$("found").innerHTML="<p>Request sent ⏳ Wait for them to accept.</p>"};
window.acceptReq=id=>updateDoc(doc(db,"friendRequests",id),{status:"accepted"});
window.declineReq=id=>deleteDoc(doc(db,"friendRequests",id));
function renderAll(){if(!me||!myData.username)return;renderChats();renderFriends();renderGroupMembers()}
window.renderChats=()=>{let html="";chats.forEach(c=>{
let isG=c.isGroup,oid=isG?null:c.members.find(x=>x!=me.uid);if(!isG&&!isFriend(oid))return;
let u=users[oid]||{},title=isG?c.name:(u.name||"User");
let unread=c.lastFrom&&c.lastFrom!=me.uid&&(c.lastTime||0)>((c.reads||{})[me.uid]||0);
html+=`<div class="user" onclick="openChat('${c.id}')">${isG?'<div class="av">👥</div>':avHtml(u)}
<div class="grow"><b>${esc(title)}</b> ${isG?"":"<small>@"+esc(u.username||"")+"</small>"}
<div class="ell"><small>${esc(c.lastText||"Tap to chat")}</small></div></div>
<div><small>${tm(c.lastTime)}</small>${unread?'<div class="badge">!</div>':''}</div></div>`});
$("list").innerHTML=html||"<p>No chats yet. Go to Friends, search a @username, send request.</p>";};
window.renderFriends=()=>{let incoming=reqs.filter(r=>r.status=="pending"&&r.to==me.uid);
$("reqBadge").innerText=incoming.length?"("+incoming.length+")":"";
$("requests").innerHTML=incoming.map(r=>{let u=users[r.from]||{};return `<div class="user">${avHtml(u)}
<div class="grow"><b>${esc(u.name)}</b><br><small>@${esc(u.username||"")}</small></div>
<button class="smallbtn green" onclick="acceptReq('${r.id}')">Accept</button>
<button class="smallbtn grey" onclick="declineReq('${r.id}')">✖</button></div>`}).join("")||"<p>No new requests</p>";
$("friendList").innerHTML=friendIds().map(id=>{let u=users[id]||{};return `<div class="user" onclick="openUser('${id}')">${avHtml(u)}
<div><b>${esc(u.name)}</b><br><small>@${esc(u.username||"")} • ${esc(u.about||"")}</small></div></div>`}).join("")||"<p>No friends yet</p>";};
window.renderGroupMembers=()=>{$("gmembers").innerHTML=friendIds().map(id=>`<label class="chk"><input type="checkbox" class="gm" value="${id}"> ${esc(users[id]?.name||"")} <small>@${esc(users[id]?.username||"")}</small></label>`).join("")||"<p>Add friends first</p>"};
window.showGroup=()=>$("groupBox").style.display=$("groupBox").style.display=="none"?"block":"none";
window.createGroup=async()=>{let mem=[...document.querySelectorAll(".gm:checked")].map(x=>x.value);
if(!$("gname").value||!mem.length)return alert("Add group name and pick friends");
let r=await addDoc(collection(db,"chats"),{isGroup:true,name:$("gname").value,members:[me.uid,...mem],lastText:"Group created",lastTime:Date.now(),lastFrom:me.uid,reads:{}});
$("groupBox").style.display="none";openChat(r.id)};
window.openUser=async uid=>{if(!isFriend(uid))return alert("You can chat only after your friend request is accepted");
let id=pair(me.uid,uid);await setDoc(doc(db,"chats",id),{isGroup:false,members:[me.uid,uid]},{merge:true});
if(!chats.find(c=>c.id==id))chats.push({id,isGroup:false,members:[me.uid,uid]});openChat(id)};
window.openChat=id=>{chatId=id;chatData=chats.find(c=>c.id==id)||{};
other=chatData.isGroup?null:(chatData.members||[]).find(x=>x!=me.uid);
if(other&&!isFriend(other))return alert("Not friends yet");
let u=users[other]||{};$("home").style.display="none";$("chat").style.display="flex";
$("who").innerText=chatData.isGroup?chatData.name:(u.name||"Chat");
$("av").innerHTML=chatData.isGroup?"👥":(u.photo?`<img src="${u.photo}">`:esc((u.name||"?")[0].toUpperCase()));
$("status").innerText=chatData.isGroup?(chatData.members||[]).map(x=>"@"+(users[x]?.username||"")).join(", "):
"@"+(u.username||"")+" • "+(Date.now()-(u.lastSeen||0)<120000?"online":"last seen "+tm(u.lastSeen));
setDoc(doc(db,"chats",chatId),{reads:{[me.uid]:Date.now()}},{merge:true});
if(unsub)unsub();if(unsub2)unsub2();
unsub=onSnapshot(query(collection(db,"chats",chatId,"messages"),orderBy("time")),snap=>{$("msgs").innerHTML="";
snap.forEach(d=>{let m=d.data(),mine=m.from==me.uid;
let body=m.deleted?"<i>🚫 Message deleted</i>":(m.image?`<img src="${m.image}">`:"")+(m.audio?`<audio controls src="${m.audio}"></audio>`:"")+esc(m.text);
$("msgs").innerHTML+=`<div class="${mine?'me':'them'}">
${chatData.isGroup&&!mine?`<small><b>${esc(users[m.from]?.name||"")}</b></small><br>`:""}
${m.reply?`<div class="quote">${esc(m.reply)}</div>`:""}${body}
<div class="time">${m.time?tm(m.time.toMillis()):""} ${mine?'✓✓':''}
<span class="act" onclick="setReply('${esc(m.text||'📷 Media').replace(/'/g,"")}')">↩️</span>
${mine&&!m.deleted?`<span class="act" onclick="delMsg('${d.id}')">🗑️</span>`:""}</div></div>`});
$("msgs").scrollTop=99999;setDoc(doc(db,"chats",chatId),{reads:{[me.uid]:Date.now()}},{merge:true});});
unsub2=onSnapshot(doc(db,"chats",chatId),s=>{chatData={id:chatId,...s.data()};
let ty=Object.entries(chatData.typing||{}).find(([k,v])=>k!=me.uid&&Date.now()-v<3000);
if(ty)$("status").innerText=(chatData.isGroup?(users[ty[0]]?.name+" "):"")+"typing...";});};
window.setReply=t=>{replyText=t;$("replyBar").style.display="block";$("replyBar").innerHTML="↩️ "+esc(t)+' <span onclick="clearReply()" style="float:right">✖</span>';$("text").focus()};
window.clearReply=()=>{replyText="";$("replyBar").style.display="none"};
window.delMsg=id=>updateDoc(doc(db,"chats",chatId,"messages",id),{deleted:true,text:"",image:"",audio:""});
window.typing=()=>setDoc(doc(db,"chats",chatId),{typing:{[me.uid]:Date.now()}},{merge:true});
window.back=()=>{$("chat").style.display="none";$("home").style.display="block";renderAll()};
async function pushMsg(data,preview){await addDoc(collection(db,"chats",chatId,"messages"),{...data,from:me.uid,reply:replyText,time:serverTimestamp()});
await setDoc(doc(db,"chats",chatId),{lastText:preview,lastTime:Date.now(),lastFrom:me.uid},{merge:true});clearReply();}
window.send=async()=>{if(!$("text").value.trim())return;let t=$("text").value;$("text").value="";await pushMsg({text:t},t)};
function shrink(file,size,cb){let img=new Image();img.onload=()=>{let c=document.createElement("canvas");
let r=Math.min(1,size/Math.max(img.width,img.height));c.width=img.width*r;c.height=img.height*r;
c.getContext("2d").drawImage(img,0,0,c.width,c.height);cb(c.toDataURL("image/jpeg",0.7))};img.src=URL.createObjectURL(file)}
window.sendPhoto=input=>{if(input.files[0])shrink(input.files[0],800,async d=>await pushMsg({text:"",image:d},"📷 Photo"))};
window.setPhoto=input=>{if(input.files[0])shrink(input.files[0],256,async d=>{await setDoc(doc(db,"users",me.uid),{photo:d},{merge:true});$("pok").innerText="Photo saved ✅"})};
window.saveProfile=async()=>{let u=cleanU($("pusername").value);
if(u.length<3||!await usernameFree(u))return $("pok").innerText="Username taken or too short";
await setDoc(doc(db,"users",me.uid),{name:$("pname").value,username:u,about:$("pabout").value},{merge:true});$("pok").innerText="Saved ✅"};
window.postStatus=async()=>{if(!$("stext").value.trim())return;
await addDoc(collection(db,"statuses"),{uid:me.uid,name:myData.name,text:$("stext").value,color:$("scolor").value,time:Date.now()});
$("stext").value="";alert("Status posted ✅")};
window.voice=async()=>{if(rec&&rec.state=="recording"){rec.stop();$("mic").innerText="🎤";return}
try{let stream=await navigator.mediaDevices.getUserMedia({audio:true});rec=new MediaRecorder(stream);chunks=[];
rec.ondataavailable=e=>chunks.push(e.data);
rec.onstop=()=>{stream.getTracks().forEach(t=>t.stop());let r=new FileReader();
r.onload=async()=>await pushMsg({text:"",audio:r.result},"🎤 Voice note");r.readAsDataURL(new Blob(chunks,{type:rec.mimeType}))};
rec.start();$("mic").innerText="⏹️";setTimeout(()=>{if(rec.state=="recording")voice()},60000);
}catch(e){alert("Allow microphone to send voice notes")}};
$("emoji").innerHTML="😀😂😍😎😭😡👍👎🙏🔥❤️💙🎉😴🤔👏💯✅".split(/(?=[\u{1F300}-\u{1FAFF}\u2600-\u27BF])/u).map(e=>`<span onclick="addEmoji('${e}')">${e}</span>`).join("");
window.toggleEmoji=()=>$("emoji").style.display=$("emoji").style.display=="block"?"none":"block";
window.addEmoji=e=>$("text").value+=e;
// Notifications
let seenChats={},firstSnap=true;
document.addEventListener('click',()=>{if('Notification' in window&&Notification.permission=='default')Notification.requestPermission()},{once:true});
onAuthStateChanged(auth,u=>{if(!u)return;
onSnapshot(query(collection(db,"chats"),where("members","array-contains",u.uid)),snap=>{
snap.forEach(d=>{let c=d.data();
if(!firstSnap&&c.lastFrom&&c.lastFrom!=u.uid&&(c.lastTime||0)>(seenChats[d.id]||0)&&chatId!=d.id){
let sender=c.isGroup?c.name:(users[c.lastFrom]?.name||"NM Chat");
if('Notification' in window&&Notification.permission=='granted'){
try{new Notification(sender,{body:c.lastText||"New message",icon:"file_000000000560920e96806ff9e1b7cfb3.png"})}catch(e){}
}
}
seenChats[d.id]=c.lastTime||0;});
firstSnap=false;});});