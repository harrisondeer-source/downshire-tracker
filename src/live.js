// ---- live distances: GPS, the planning ball, and the dotted line while you drag ----
const live={on:false,fix:null,err:'',watch:null,past:[],tri:false,mid:null,key:'',drag:null,aim:null};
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
  live.err=`<b>Your phone is blocking location for this page.</b><br>iPhone: Settings › Privacy & Security › Location Services. Turn it on, then open Safari Websites, choose While Using and turn on Precise Location. Come back, reload the page and tap GPS<br><small>Error 1: ${String(e.message||'denied').replace(/[<&]/g,'')}</small>`}
 else if(!live.fix)live.err=(e.code===3?'Still looking. Go outside or near a window and leave this open':'Your phone cannot find its position yet. Check Location Services is on, then try outside')+`<br><small>Error ${e.code}</small>`;liveText()}
function gpsOn(on){live.on=on;if(live.watch!=null)navigator.geolocation.clearWatch(live.watch);live.watch=null;live.fix=null;live.past=[];live.err='';
 if(on)live.watch=navigator.geolocation.watchPosition(gotFix,gpsFail,{enableHighAccuracy:true,maximumAge:0,timeout:20000});
 // a rough position from Wi-Fi or masts comes quicker than GPS, and works indoors
 if(on)navigator.geolocation.getCurrentPosition(p=>{if(live.on&&!live.fix)gotFix(p)},()=>{},{enableHighAccuracy:false,maximumAge:60000,timeout:15000});
 liveText();if(G3)G3.draw()}
function liveText(){$('gps').textContent=live.on?'GPS on':'GPS';$('gps').className=live.on?'on':'';let t=live.err;
 const f=live.fix,age=f?Math.round((Date.now()-f.t)/1000):0,far=f?offHole(f.q):0,rough=f&&f.acc>50,ok=f&&!rough&&far<150,done=rec().putts!=null;
 if(live.on&&!f&&!t)t='Finding you…';
 if(rough&&far-f.acc<150)t=`Rough position only, to about ${f.acc} yd. Waiting for GPS`;else if(f&&!ok)t=far>1760?`You're ${(far/1760).toFixed(1)} miles from this hole`:`You're ${Math.round(far)} yd from this hole. Check the hole number`;
 if(ok){const g=greenFrom(f.q);t=`<b class="big">${g.m}</b> to middle · front <b>${g.f}</b> · back <b>${g.b}</b><br><small>From where you stand, ${age>20?`but this position is ${age} seconds old. Waiting for signal`:`accurate to about ${f.acc} yd${f.acc>12?'. Wait for a better signal':''}`}</small>`}
 $('gpsinfo').innerHTML=t;$('gpsinfo').hidden=!t;$('here').hidden=!ok||done||age>30;$('here').textContent=S.n[S.p]==='Me'?'My ball is here':S.n[S.p]+"'s ball is here"}
// a phone standing still can stop sending positions, so ask again, and say when the reading is old
setInterval(()=>{if(!live.on)return;if(live.fix&&Date.now()-live.fix.t>8000)navigator.geolocation.getCurrentPosition(gotFix,()=>{},{enableHighAccuracy:true,maximumAge:0,timeout:9000});liveText()},5000);
$('gps').hidden=!CANGPS;$('gps').onclick=()=>gpsOn(!live.on);
// log the shot where you are standing, instead of dragging
$('here').onclick=()=>{const f=live.fix;if(!f||rec().putts!=null)return;if(Date.now()-f.t>30000){live.err='';$('gpsinfo').textContent='That position is old. Wait a moment';return}
 if(dist(f.q,ballAt())<=2){$('gpsinfo').textContent='That is where the last shot was logged';return}commit(f.q.map(v=>+v.toFixed(1)));render()};
// planning ball: how far to a spot, and how far it leaves
function triPoint(){const h=S.h,G=geo(h),from=ballAt(),k=h+'-'+S.p+'-'+rec().s.length;if(live.key!==k||!live.mid){live.key=k;const L=G.line,D=dist(from,G.pin);let c=0,m=null;
  for(let i=1;i<L.length-1;i++){c+=dist(L[i-1],L[i]);if(D>plen(L)-c+30){m=L[i];break}}live.mid=m||[(from[0]+G.pin[0])/2,(from[1]+G.pin[1])/2]}return live.mid}
$('tri').onclick=()=>{live.tri=!live.tri;live.mid=null;$('tri').className=live.tri?'on':'';top3=live.tri;$('topv').textContent=top3?'3D view':'Top view';if(G3)G3.setFree(false);render()};
const triOff=()=>{live.tri=false;live.mid=null;$('tri').className=''};
// drawn over the 3D view after every frame; at(p) turns a map point into screen pixels, or null if it is behind the camera
function overlay(at,w,h){let s='';const pill=(x,y,t)=>`<g transform="translate(${Math.max(30,Math.min(w-30,x))} ${Math.max(18,Math.min(h-18,y))})"><rect x="-27" y="-15" width="54" height="30" rx="15" fill="#000c"/><text text-anchor="middle" y="6" fill="#fff" font-size="17" font-weight="700">${t}</text></g>`;
 if(live.tri&&!rec().putts){const f=ballAt(),m=triPoint(),p=geo(S.h).pin,a=at(f),b=at(m),c=at(p);
  if(a&&b&&c){s+=`<path d="M${a}L${b}L${c}" fill="none" stroke="#000" stroke-opacity=".45" stroke-width="5"/><path d="M${a}L${b}L${c}" fill="none" stroke="#ffe14a" stroke-width="2.5"/><circle cx="${b[0]}" cy="${b[1]}" r="21" fill="none" stroke="#ffe14a" stroke-opacity=".5" stroke-width="7"/><circle cx="${b[0]}" cy="${b[1]}" r="12" fill="#ffe14a" stroke="#000" stroke-width="2"/>`;
   const off=(u,v)=>[(u[0]+v[0])/2+38,(u[1]+v[1])/2];s+=pill(...off(a,b),Math.round(dist(f,m)))+pill(...off(b,c),Math.round(dist(m,p)))}}
 // dragging a shot: dotted from where it lands to the hole
 if(live.aim&&dist(live.aim,ballAt())>2){const b=at(live.aim),c=at(geo(S.h).pin),dots=(u,v)=>u&&v?`<path d="M${u}L${v}" stroke="#000" stroke-opacity=".5" stroke-width="5" stroke-linecap="round" stroke-dasharray="0 9"/><path d="M${u}L${v}" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-dasharray="0 9"/>`:'';
  s+=dots(b,c);if(b)s+=`<text x="${Math.max(44,Math.min(w-90,b[0]+14))}" y="${Math.max(60,Math.min(h-12,b[1]+6))}" fill="#fff" stroke="#000" stroke-width="4" stroke-linejoin="round" paint-order="stroke" font-size="17" font-weight="700">${Math.round(dist(live.aim,geo(S.h).pin))} left</text>`}
 if(live.fix){const q=live.fix.q,a=at(q),e=at([q[0]+live.fix.acc,q[1]]);if(a){const r=e?Math.max(12,Math.min(90,Math.hypot(e[0]-a[0],e[1]-a[1]))):12;s+=`<circle cx="${a[0]}" cy="${a[1]}" r="${r}" fill="#2f8cff" fill-opacity=".22"/><circle cx="${a[0]}" cy="${a[1]}" r="8" fill="#2f8cff" stroke="#fff" stroke-width="3"/>`}}
 $('ovl').innerHTML=s}
