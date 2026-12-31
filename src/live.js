// ---- live distances: GPS, the planning ball, and the dotted line while you drag ----
const live={on:false,fix:null,err:'',watch:null,past:[],tri:false,mid:null,key:'',drag:null,aim:null,drop:null};
// Claude shows artifacts in a frame that blocks location, so GPS is offered only when the page is opened at its own secure address
const CANGPS=window.self===window.top&&window.isSecureContext&&'geolocation'in navigator;
const ballAt=()=>rec().s.at(-1)||geo(S.h).tee;
const greenFrom=f=>{const G=geo(S.h),d=G.green.map(g=>dist(f,g));return{f:Math.round(Math.min(...d)),m:Math.round(dist(f,G.pin)),b:Math.round(Math.max(...d))}};
const offHole=q=>{const G=geo(S.h);return Math.min(lined(q,G.line),edged(q,G.green))};
// standing still: average the last few seconds, best fixes counting most. Walking: use the newest fix
function gotFix(p){const c=p.coords,t=p.timestamp;live.err='';live.past=live.past.filter(f=>t-f.t<6000);live.past.push({q:gpsToMap(c.latitude,c.longitude),a:Math.max(1,c.accuracy),t});
 const last=live.past.at(-1),near=live.past.filter(f=>dist(f.q,last.q)*.9144<Math.max(4,last.a)),use=c.speed>.7?[last]:near;let w=0,x=0,z=0;
 for(const f of use){const k=1/(f.a*f.a);w+=k;x+=f.q[0]*k;z+=f.q[1]*k}
 live.fix={q:[x/w,z/w],acc:Math.round(last.a/.9144),t:Date.now()};liveText();if(G3)G3.draw()}
function gpsFail(e){if(e.code===1){live.on=false;if(live.watch!=null)navigator.geolocation.clearWatch(live.watch);live.watch=null;
  live.err=`<details><summary><b>Location is blocked, so finger spots are used.</b> How to turn it on</summary>iPhone: Settings › Privacy & Security › Location Services. Turn it on, then open Safari Websites, choose While Using and turn on Precise Location. Come back, reload the page and tap GPS<br><small>Error 1: ${String(e.message||'denied').replace(/[<&]/g,'')}</small></details>`}
 else if(!live.fix)live.err=(e.code===3?'Still looking. Go outside or near a window and leave this open':'Your phone cannot find its position yet. Check Location Services is on, then try outside')+`<br><small>Error ${e.code}</small>`;liveText()}
function gpsOn(on){live.on=on;if(live.watch!=null)navigator.geolocation.clearWatch(live.watch);live.watch=null;live.fix=null;live.past=[];live.err='';
 if(on)live.watch=navigator.geolocation.watchPosition(gotFix,gpsFail,{enableHighAccuracy:true,maximumAge:0,timeout:20000});
 // a rough position from Wi-Fi or masts comes quicker than GPS, and works indoors
 if(on)navigator.geolocation.getCurrentPosition(p=>{if(live.on&&!live.fix)gotFix(p)},()=>{},{enableHighAccuracy:false,maximumAge:60000,timeout:15000});
 liveText();if(G3)G3.draw()}
function liveText(){$('gps').textContent=live.on?'GPS on':'GPS';$('gps').classList.toggle('on',live.on);let t=live.err;
 const f=live.fix,age=f?Math.round((Date.now()-f.t)/1000):0,far=f?offHole(f.q):0,rough=f&&f.acc>50,ok=f&&!rough&&far<150,done=rec().putts!=null;
 if(live.on&&!f&&!t)t='Finding you…';
 if(rough&&far-f.acc<150)t=`Rough position only, to about ${f.acc} yd. Waiting for GPS`;else if(f&&!ok)t=far>1760?`You're ${(far/1760).toFixed(1)} miles from this hole`:`You're ${Math.round(far)} yd from this hole. Check the hole number`;
 if(ok){const g=greenFrom(f.q);t=`<b class="big">${g.m}</b> to middle · front <b>${g.f}</b> · back <b>${g.b}</b> <small>${age>20?`${age} s old`:`±${f.acc} yd${f.acc>12?', signal weak':''}`}</small>`}
 if(live.shown!==t){live.shown=t;$('gpsinfo').innerHTML=t}$('gpsinfo').hidden=!t;$('here').hidden=!ok||done||age>30||rec().s.length&&onGreen(S.h,rec().s.at(-1))||waits().some(k=>spot(k).p===S.p);fixText();$('say').classList.toggle('gpsok',!!ok);{const done2=rec().putts!=null,n=S.n[S.p];$('hint').textContent=done2?'':`Drag ${n==='Me'?'your':n+"'s"} ball to where it finished`;$('hint').hidden=done2||!$('here').hidden||!$('puttbox').hidden||$('fixes').children.length>0}$('here').textContent=S.n[S.p]==='Me'?'My ball is here':S.n[S.p]+"'s ball is here"}
// a phone standing still can stop sending positions, so ask again, and say when the reading is old
setInterval(()=>{if(!live.on)return;if(live.fix&&Date.now()-live.fix.t>8000)navigator.geolocation.getCurrentPosition(gotFix,()=>{},{enableHighAccuracy:true,maximumAge:0,timeout:9000});liveText()},5000);
$('gps').hidden=!CANGPS;$('gps').onclick=()=>gpsOn(!live.on);
// log the shot where you are standing, instead of dragging
$('here').onclick=()=>{const f=live.fix;if(!f||rec().putts!=null)return;if(Date.now()-f.t>30000){live.err='';live.shown='';$('gpsinfo').textContent='That position is old. Wait a moment';return}
 if(dist(f.q,ballAt())<=2){live.shown='';$('gpsinfo').textContent='That is where the last shot was logged';return}commit(f.q.map(v=>+v.toFixed(1)));club.gps=club.ask;club.show=0;render()};
// where a ball finished: the finger spot, or where you stand once you reach it. S.gw lists shots waiting for GPS
const spot=k=>{const[h,p,i]=k.split('-').map(Number),r=rec(h,p);return{h,p,i,r,q:r.s[i],from:i?r.s[i-1]:geo(h).tee}};
const gpsGood=()=>live.fix&&live.fix.acc<=20&&Date.now()-live.fix.t<30000&&offHole(live.fix.q)<150;
function moveBall(k){const x=spot(k);if(!x.q||x.q[2]||x.h!==S.h||!gpsGood())return false;const q=live.fix.q.map(v=>+v.toFixed(1));(S.hist=S.hist||[]).push([x.h,x.p,'move',x.i,x.q,(S.gw||{})[k]?1:0]);x.r.s[x.i]=q;if(S.sty&&Math.abs(dist(x.from,q)-dist(x.from,x.q))>.12*dist(x.from,q))delete S.sty[k];if(S.gw)delete S.gw[k];
 const v=shot(x.h,x.from,q);S.last=`${S.n[x.p]}: ${v.yd} yd by GPS, ${side(v.off)}`+(cmp(k)?'. '+cmpText(k):'');picked=null;S.p=turn();save();render();return true}
const waits=()=>Object.keys(S.gw||{}).filter(k=>{const x=spot(k);return x.h===S.h&&x.q&&!x.q[2]&&x.r.putts==null});
// finger or GPS is only a choice until Log shot is tapped, so nothing starts, asks or moves while the bar is open. The last choice is remembered
function askSpot(){const k=club.ask,gpsPick=!!S.useG;$('askgps').hidden=!CANGPS||club.gps===k;$('useF').className=gpsPick?'':'on';$('useG').className=gpsPick?'on':'';$('useF').setAttribute('aria-pressed',!gpsPick);$('useG').setAttribute('aria-pressed',gpsPick)}
$('useF').onclick=()=>{S.useG=0;save();askSpot()};$('useG').onclick=()=>{S.useG=1;save();askSpot()};
function logShot(){const k=club.ask;askDone();if(!k||!(S.gw||{})[k]){render();return}
 // already standing at the ball: take it now, otherwise the button under the map waits for you
 if(gpsGood()&&dist(live.fix.q,spot(k).from)>25)moveBall(k);else{render();if(!live.on)gpsOn(true)}}
function fixText(){const w=waits(),own=x=>S.n[x.p]==='Me'?'My':S.n[x.p]+"'s",box=$('fixes'),good=gpsGood();
 const last=S.d[S.h+'-'+S.p],k=last&&last.s.length?S.h+'-'+S.p+'-'+(last.s.length-1):null,list=w.map(k=>[k,1]);if(live.on&&good&&k&&!w.length&&last.putts==null&&!last.s.at(-1)[2]&&!onGreen(S.h,last.s.at(-1))&&dist(live.fix.q,last.s.at(-1))>5)list.push([k,0]);
 const sig=JSON.stringify([list,good,S.n,live.on]);if(box.dataset.k===sig)return;box.dataset.k=sig;box.innerHTML='';
 for(const[k,wait]of list){const x=spot(k),b=document.createElement('button');b.textContent=wait?(good?`${own(x)} ball finished here`:`${own(x)} ball: ${live.on?'waiting for GPS':'tap to use GPS'}`):`Move ${own(x).replace('My','my')} last ball to here`;if(wait&&good)b.style.cssText='background:#2f8cff;color:#fff;font-weight:700';
  b.onclick=()=>{if(!live.on){gpsOn(true);return}if(!gpsGood()){liveText();return}if(dist(live.fix.q,x.from)<=2){$('gpsinfo').hidden=false;live.shown='';$('gpsinfo').textContent='You are still where the shot was hit from. Walk to the ball, then tap';return}moveBall(k)};box.append(b)}}
// planning a shot: the yellow ball is where you mean it to land. Nothing counts until a real shot is logged
const planNow=()=>(S.plan||{})[shotKey()];
function triPoint(){const G=geo(S.h),from=ballAt(),k=shotKey();if(live.key!==k||!live.mid){live.key=k;const old=planNow(),L=G.line,D=dist(from,G.pin),top=bag(S.p).find(c=>onTee()||c.id!=='D')||bag(S.p)[0];let c=0,m=G.pin;
  for(let i=1;i<L.length-1;i++){c+=dist(L[i-1],L[i]);if(D>plen(L)-c+30){m=L[i];break}}
  const d=dist(from,m),t=Math.min(1,top.yd/(d||1));live.mid=old?old.q.slice():[from[0]+(m[0]-from[0])*t,from[1]+(m[1]-from[1])*t];club.pick=old?old.c:null;club.key=k}return live.mid}
// turning the wheel in a plan sends the yellow ball that club's distance, on the same line
function planClub(id){const f=ballAt(),m=triPoint(),c=bag(S.p).find(c=>c.id===id),d=dist(f,m)||1;if(c)live.mid=[f[0]+(m[0]-f[0])*c.yd/d,f[1]+(m[1]-f[1])*c.yd/d]}
$('tri').onclick=()=>{if(live.tri){triOff();render();return}if(rec().putts!=null)return;if(club.ask)askDone();live.tri=true;live.mid=null;triPoint();$('tri').hidden=true;$('plan').hidden=false;if(G3)G3.setFree(false);render()};
$('plsave').onclick=()=>{(S.plan=S.plan||{})[shotKey()]={q:triPoint().map(v=>+v.toFixed(1)),c:clubNow()};triOff();save();render()};
$('plclear').onclick=()=>{if(S.plan)delete S.plan[shotKey()];triOff();save();render()};
const triOff=()=>{if(live.tri)club.pick=null;live.tri=false;live.mid=null;$('tri').hidden=false;$('plan').hidden=true};
// drawn over the 3D view after every frame; at(p) turns a map point into screen pixels, or null if it is behind the camera
function overlay(at,w,h){let s='';const pill=(x,y,t)=>`<g transform="translate(${Math.max(30,Math.min(w-30,x))} ${Math.max(18,Math.min(h-18,y))})"><rect x="-27" y="-15" width="54" height="30" rx="15" fill="#000c"/><text text-anchor="middle" y="6" fill="#fff" font-size="17" font-weight="700">${t}</text></g>`;
 if(live.drop&&live.drop.q&&rec(S.h,live.drop.p).s[live.drop.i]){const d=live.drop,w0=at(rec(S.h,d.p).s[d.i]),b=at(d.q),c=at(geo(S.h).pin);if(w0)s+=`<path d="M${w0[0]-8} ${w0[1]-8}l16 16m0-16l-16 16" stroke="#000" stroke-width="7"/><path d="M${w0[0]-8} ${w0[1]-8}l16 16m0-16l-16 16" stroke="#ff6b5e" stroke-width="4"/>`;
  if(b&&c)s+=`<path d="M${b}L${c}" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-dasharray="0 9"/>`;if(b)s+=`<circle cx="${b[0]}" cy="${b[1]}" r="21" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="6"/><circle cx="${b[0]}" cy="${b[1]}" r="11" fill="${COL[d.p]}" stroke="#000" stroke-width="2"/>`+pill(b[0]+(b[0]>w-110?-52:52),b[1],Math.round(dist(d.q,geo(S.h).pin)))}
 const dots=(u,v,col='#fff')=>u&&v?`<path d="M${u}L${v}" stroke="#000" stroke-opacity=".5" stroke-width="5" stroke-linecap="round" stroke-dasharray="0 9"/><path d="M${u}L${v}" stroke="${col}" stroke-width="3" stroke-linecap="round" stroke-dasharray="0 9"/>`:'',yellow=(b,on)=>`<circle cx="${b[0]}" cy="${b[1]}" r="${on?19:11}" fill="none" stroke="#ffe14a" stroke-opacity=".55" stroke-width="${on?7:3}"/><circle cx="${b[0]}" cy="${b[1]}" r="${on?11:4}" fill="#ffe14a" stroke="#000" stroke-width="2"/>`;
 if(live.tri&&rec().putts==null){const f=ballAt(),m=triPoint(),p=geo(S.h).pin,b=at(m),c=at(p);$('plt').textContent=`${clubName(clubNow())}, ${Math.round(dist(f,m))} yd`;$('plt2').textContent=dist(m,p)<4?'to the middle of the green':`leaves ${Math.round(dist(m,p))} to the pin`;
  if(b){s+=dots(b,c,'#ffe14a')+yellow(b,true)}}
 else{const w=club.ask&&(S.plan||{})[club.ask]||!club.ask&&planNow(),b=w&&at(w.q);if(b){const f=club.ask?spot(club.ask).from:ballAt();s+=yellow(b,false)+pill(b[0],b[1]-28,`${w.c||''} ${Math.round(dist(f,w.q))}`)}}
 // dragging a shot: dotted from where it lands to the hole
 if(!live.tri&&live.aim&&dist(live.aim,ballAt())>2){const b=at(live.aim),c=at(geo(S.h).pin);
  s+=dots(b,c);if(b)s+=`<text x="${Math.max(44,Math.min(w-(G3?170:90),b[0]+14))}" y="${Math.max(60,Math.min(h-12,b[1]+6))}" fill="#fff" stroke="#000" stroke-width="4" stroke-linejoin="round" paint-order="stroke" font-size="17" font-weight="700">${Math.round(dist(live.aim,geo(S.h).pin))} left</text>`}
 if(live.fix){const q=live.fix.q,a=at(q),e=at([q[0]+live.fix.acc,q[1]]);if(a){const r=e?Math.max(12,Math.min(90,Math.hypot(e[0]-a[0],e[1]-a[1]))):12;s+=`<circle cx="${a[0]}" cy="${a[1]}" r="${r}" fill="#2f8cff" fill-opacity=".22"/><circle cx="${a[0]}" cy="${a[1]}" r="8" fill="#2f8cff" stroke="#fff" stroke-width="3"/>`}}
 $('ovl').innerHTML=s;wheel();const c=$('view').classList;c.toggle('aim',!!live.aim);c.toggle('bar',!!(club.ask||live.drop));c.toggle('free',!!(G3&&G3.isFree&&G3.isFree()))}
