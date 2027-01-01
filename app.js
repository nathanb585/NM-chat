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