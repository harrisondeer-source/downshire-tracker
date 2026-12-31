// ---- shared rounds: every phone keeps its own copy and swaps changes through Supabase ----
const NKEY='downshire-net';let NET=null,rounds=[];
try{const o=JSON.parse(localStorage.getItem(NKEY))||{};NET=o.net||null;rounds=o.rounds||[]}catch(e){}
const CANSHARE=!!SB.url&&window.self===window.top;if(!CANSHARE)NET=null;
let netState='',busyNet=false,lastOk=0;
const keepNet=()=>{if(CANSHARE)try{localStorage.setItem(NKEY,JSON.stringify({net:NET,rounds}))}catch(e){}};
async function rpc(fn,body){const c=new AbortController(),t=setTimeout(()=>c.abort(),12000);
 try{const r=await fetch(SB.url+'/rest/v1/rpc/'+fn,{method:'POST',headers:{apikey:SB.key,'Content-Type':'application/json'},body:JSON.stringify(body||{}),signal:c.signal});if(!r.ok)throw new Error('server '+r.status);return await r.json()}finally{clearTimeout(t)}}
// the round as small pieces: one per player per hole, so two people never overwrite each other
// plans travel as l:[[shot, x, z, club]], up to the next shot. It is left out until there is one, so records without plans stay as they were
const planIds=()=>{const ids=new Set(Object.keys(S.d));for(const k in S.plan||{})if(S.plan[k])ids.add(k.split('-').slice(0,2).join('-'));if(NET)for(const k in NET.base)if(k[0]==='d'&&sentPlan(k))ids.add(k.slice(2));return ids};
// already sent with a plan, or cut off while sending: an emptied list has to go too
const sentPlan=k=>!!NET&&k in NET.base&&(NET.base[k]===null||NET.base[k].includes('"l":'));
function pieces(){const o={};for(const k of planIds()){const D=S.d[k]||{s:[],pen:0,putts:null},n=D.s.length,t=[],c=[],l=[];for(let i=0;i<=n;i++){const q=(S.plan||{})[k+'-'+i];if(q&&q.q)l.push([i,+q.q[0].toFixed(1),+q.q[1].toFixed(1),q.c||null])}for(let i=0;i<n;i++){t.push((S.sty||{})[k+'-'+i]||null);c.push((S.clb||{})[k+'-'+i]||null)}if(S.d[k]||l.length||sentPlan('d:'+k))o['d:'+k]=JSON.stringify({d:D,t,c,...(l.length||sentPlan('d:'+k)?{l}:{})})}
 S.n.forEach((n,p)=>o['n:'+p]=JSON.stringify({n,h:(S.hcp||{})[p]??null,b:(S.bag||{})[p]||{},s:(S.prof||{})[p]?1:0}));o.out=JSON.stringify(S.out||[]);return o}
const goodRec=d=>d&&Array.isArray(d.s)&&d.s.length<60&&d.s.every(q=>Array.isArray(q)&&Number.isFinite(q[0])&&Number.isFinite(q[1]))&&Number.isFinite(d.pen)&&(d.putts===null||Number.isFinite(d.putts));
function putPiece(k,v){if(k[0]==='n'){const p=+k[2];if(typeof v==='string')v={n:v};if(!v||typeof v.n!=='string')return;S.n[p]=v.n.slice(0,20);S.hcp=S.hcp||{};S.bag=S.bag||{};S.prof=S.prof||{};
  if(Number.isFinite(v.h)&&v.h>=0&&v.h<=54)S.hcp[p]=v.h;else delete S.hcp[p];const b={};for(const c of CLUBS){const y=v.b&&v.b[c.id];if(y===0||Number.isInteger(y)&&y>=10&&y<=350)b[c.id]=y}S.bag[p]=b;if(v.s)S.prof[p]=1;else delete S.prof[p]}else if(k==='out'){if(Array.isArray(v)&&v.length<4)S.out=v.filter(p=>[0,1,2,3].includes(p))}
 else if(v&&goodRec(v.d)){const id=k.slice(2);S.d[id]=v.d;S.sty=S.sty||{};for(const x in S.sty)if(x.startsWith(id+'-'))delete S.sty[x];(v.t||[]).forEach((n,i)=>{if(SHAPE_OK(n))S.sty[id+'-'+i]=n});S.clb=S.clb||{};for(const x in S.clb)if(x.startsWith(id+'-'))delete S.clb[x];(v.c||[]).forEach((n,i)=>{if(CLUBS.some(c=>c.id===n))S.clb[id+'-'+i]=n});
  // a phone on an older version sends no list at all: keep the plans we have
  if(Array.isArray(v.l)){S.plan=S.plan||{};for(const x in S.plan)if(x.startsWith(id+'-'))delete S.plan[x];for(const e of v.l.slice(0,60)){if(!Array.isArray(e))continue;const[i,x,z,c]=e;if(Number.isInteger(i)&&i>=0&&i<=v.d.s.length&&Number.isFinite(x)&&Number.isFinite(z)&&Math.abs(x)<3000&&Math.abs(z)<3000)S.plan[id+'-'+i]={q:[x,z],c:CLUBS.some(k=>k.id===c)?c:null}}}}}
const SHAPE_OK=n=>typeof n==='string'&&/^[A-Z][a-z ]{2,24}$/.test(n);
// a phone updated from before profiles existed: its bare names are not news, so don't send them over someone's profile
if(NET)S.n.forEach((n,p)=>{if(NET.base['n:'+p]===JSON.stringify(n)&&!(S.prof||{})[p]){NET.base['n:'+p]=pieces()['n:'+p];NET.since=0}});
const waiting=()=>{if(!NET)return[];const now=pieces();return Object.keys(now).filter(k=>now[k]!==NET.base[k])};
async function swap(){if(!NET||busyNet)return;busyNet=true;const net=NET;
 try{const now=pieces(),dirty=waiting();
  for(let i=0;i<dirty.length;i+=40){const part=dirty.slice(i,i+40);part.forEach(k=>net.base[k]=null);keepNet();if(!await rpc('round_push',{p_code:net.code,p_items:part.map(k=>({k,v:JSON.parse(now[k])}))}))throw new Error('gone');if(NET!==net)return;part.forEach(k=>net.base[k]=now[k])}
  if(!(G3&&G3.busy())){const r=await rpc('round_pull',{p_code:net.code,p_since:net.since});if(NET!==net)return;if(!r)throw new Error('gone');
   if(!(G3&&G3.busy())){const mine=new Set(waiting());let ch=0,here=false;for(const{k,v}of r.items){const t=JSON.stringify(v);if(mine.has(k))continue;const cur=pieces()[k];if(cur!==undefined&&JSON.stringify(sorted(JSON.parse(cur)))===JSON.stringify(sorted(v))){continue}putPiece(k,v);const nw=pieces()[k];if(nw!==undefined)net.base[k]=nw;ch++;if(k.startsWith('d:'+S.h+'-'))here=true}
    net.since=r.seq;if(ch){if(NET.me==null&&picked==null)S.p=turn();save();render(true);names();if(!$('rep').hidden)report();if(here)onward()}}}
  lastOk=Date.now();netState='ok'}
 catch(e){netState=e.message==='gone'?'gone':'off'}finally{busyNet=false;keepNet();famText()}}
// Postgres stores object keys in its own order, so compare in a fixed one
const sorted=v=>Array.isArray(v)?v.map(sorted):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,sorted(v[k])])):v;
// when the last player's score arrives, move on like a single phone does
function onward(){const h=S.h;if(h<17&&rec(h,NET.me??0).putts!=null&&IN().every(p=>rec(h,p).putts!=null))setTimeout(()=>{if(S.h===h&&NET&&!(G3&&G3.busy()))go(1)},1500)}
const cleanCode=t=>(String(t).split('#join-').pop()||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,8);
const note=()=>{if(!NET)return;rounds=[{code:NET.code,me:NET.me,date:NET.date},...rounds.filter(r=>r.code!==NET.code)].slice(0,60)};
const logged=()=>Object.values(S.d).reduce((n,r)=>n+r.s.length,0);
const today=()=>new Date().toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
function say(t){$('fammsg').textContent=t}
async function startRound(){say('Starting…');try{const code=await rpc('round_new');NET={code,since:0,base:{},me:null,date:today()};note();keepNet();say('');swap();famText()}catch(e){say('Could not reach the server. Check your signal and try again')}}
let sure='';
async function joinRound(t,date){const code=cleanCode(t);if(code.length!==8){say('The code has 8 letters and numbers');return}
 if(!NET&&logged()&&sure!==code){sure=code;say(`This phone has ${logged()} shot${logged()===1?'':'s'} from its own round. Tap Join again to replace them`);return}
 say('Joining…');try{const r=await rpc('round_pull',{p_code:code,p_since:0});if(!r){say('No round with that code');return}
  const old=rounds.find(x=>x.code===code);if(!NET)try{localStorage.setItem('downshire-before-join',JSON.stringify(S))}catch(e){}
  S.d={};S.sty={};S.plan={};S.gw={};S.clb={};S.hist=[];S.out=[];S.h=0;S.last='';NET={code,since:r.seq,base:{},me:old?old.me:null,date:date||old&&old.date||today()};
  r.items.forEach(i=>putPiece(i.k,i.v));NET.base=pieces();note();sure='';S.p=turn();save();keepNet();names();render();say('');netState='ok';lastOk=Date.now();famText()}catch(e){say('Could not reach the server. Check your signal and try again')}}
function leave(){const n=waiting().length;if(n&&sure!=='leave'){sure='leave';say(`${n} change${n===1?'':'s'} not sent yet. Tap Leave again to go anyway`);return}sure='';note();NET=null;S.gw={};S.clb={};S.d={};S.sty={};S.plan={};S.hist=[];S.last='';S.h=0;S.p=turn();save();keepNet();render();say('You have left. The round is still in the list below');famText()}
const link=()=>location.origin+location.pathname+'#join-'+NET.code;
const btn=(t,f,on)=>{const b=document.createElement('button');b.textContent=t;b.onclick=f;if(on)b.className='on';return b};
function famText(){if(!CANSHARE)return;const w=waiting().length;$('famoff').hidden=!!NET;$('famon').hidden=!NET;$('reset').hidden=!!NET;
 $('tFam').textContent=NET?(netState==='off'||netState==='gone'?'Family !':'Family ●'):'Family';
 if(NET){$('famcode').textContent=NET.code;$('famstate').textContent=netState==='gone'?'This round no longer exists on the server':netState==='off'?`No connection. ${w} change${w===1?'':'s'} saved on this phone, waiting to send`:w?'Sending…':lastOk?'Everyone is up to date':'Connecting…';
  const m=$('famme');m.innerHTML='';S.n.forEach((n,p)=>m.append(btn(n,()=>{NET.me=NET.me===p?null:p;picked=null;S.p=turn();note();keepNet();render();famText();if(NET.me!=null&&!(S.prof||{})[NET.me])profile(NET.me)},NET.me===p)));$('famask').textContent=NET.me==null?'Who are you? Tap your name':'This phone logs for '+S.n[NET.me]}
 const l=$('famold');l.innerHTML='';rounds.filter(r=>!NET||r.code!==NET.code).forEach(r=>l.append(btn(`${r.date} · ${r.code}`,()=>{if(NET&&waiting().length){say('Wait until your changes are sent');return}joinRound(r.code,r.date)})));$('famoldt').hidden=!l.children.length}
function names(){document.querySelectorAll('#names input').forEach((i,p)=>{if(document.activeElement!==i)i.value=S.n[p]});if(typeof relabel==='function')relabel()}
if(CANSHARE){$('tFam').hidden=false;$('famhome').hidden=navigator.standalone!==false;$('tFam').onclick=()=>{tab('fam');famText()};$('famstart').onclick=startRound;$('famjoin').onclick=()=>joinRound($('famin').value);$('famleave').onclick=leave;
 $('famshare').onclick=()=>{const u=link();if(navigator.share)navigator.share({title:'Downshire round',text:'Join our round. Code '+NET.code,url:u}).catch(()=>{});else navigator.clipboard.writeText(u).then(()=>say('Link copied')).catch(()=>say(u))};
 const hash=()=>{if(!location.hash.startsWith('#join-'))return;const c=cleanCode(location.hash);history.replaceState(null,'',location.pathname);if(NET&&NET.code===c)return;tab('fam');$('famin').value=c;if(NET){say('You are already in a round. Leave it first, then join '+c);famText();return}famText();joinRound(c)};
 addEventListener('hashchange',hash);setTimeout(hash,0);setInterval(()=>{if(NET&&!document.hidden)swap()},4000);addEventListener('online',swap);document.addEventListener('visibilitychange',()=>{if(!document.hidden)swap()});famText()}
// tell a phone that has been left open when there is a newer version, rather than letting it run an old one
const checkVer=()=>{if(window.self===window.top&&location.protocol==='https:'&&!document.hidden)fetch('version.txt?'+Date.now(),{cache:'no-store'}).then(r=>r.ok?r.text():'').then(t=>{if(t.trim()&&t.trim()!==VER)$('newver').hidden=false}).catch(()=>{})};
$('newver').onclick=()=>{save();location.reload()};$('ver').textContent='Version '+VER;setTimeout(checkVer,3000);setInterval(checkVer,120000);document.addEventListener('visibilitychange',checkVer);
if('serviceWorker'in navigator&&window.self===window.top&&isSecureContext)navigator.serviceWorker.register('sw.js').catch(()=>{});
