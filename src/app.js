const $=i=>document.getElementById(i),KEY='downshire-v4',COL=['#ffffff','#ffd23f','#5ec8ff','#ff7a7a'];
let S={n:['Me','Dad','Uncle 1','Uncle 2'],h:0,p:0,d:{}},drag=null,zoom=false,G3=null,top3=false;
try{const o=JSON.parse(localStorage.getItem('downshire-v3')||localStorage.getItem('downshire-v2')||localStorage.getItem('downshire-v1'));if(o)S.n=o.n;S=Object.assign(S,JSON.parse(localStorage.getItem(KEY))||{})}catch(e){}
let saves=0;const save=()=>{saves++;try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
const rec=(h=S.h,p=S.p,make)=>{const k=h+'-'+p;if(!S.d[k]&&make)S.d[k]={s:[],pen:0,putts:null};return S.d[k]||{s:[],pen:0,putts:null}};
const geo=h=>hole(h),K=1;
// players in this round; S.out lists anyone not playing
const IN=()=>[0,1,2,3].filter(p=>!(S.out||[]).includes(p));
function shot(h,from,to){const G=geo(h),L=G.line;let aim=G.pin,c=0,off;for(let i=1;i<L.length-1;i++){c+=dist(L[i-1],L[i]);if(dist(from,G.pin)>plen(L)-c+30){aim=L[i];break}}
 const vx=aim[0]-from[0],vy=aim[1]-from[1],m=Math.hypot(vx,vy)||1;off=Math.round(((to[0]-from[0])*-vy+(to[1]-from[1])*vx)/m);
 // off the tee, left/right is measured from the hole's own line, so a drive round a corner is not a miss
 if(L.length>2&&dist(from,G.tee)<1){let b=1e9;for(let i=1;i<L.length;i++){const d=segd(to,L[i-1],L[i]);if(d<b){b=d;const ex=L[i][0]-L[i-1][0],ey=L[i][1]-L[i-1][1];off=Math.round(Math.sign((to[0]-L[i-1][0])*-ey+(to[1]-L[i-1][1])*ex)*d)}}}
 return{yd:Math.round(dist(from,to)),off,left:Math.round(dist(to,G.pin))}}
const side=o=>Math.abs(o)<5?'on line':Math.abs(o)+' yd '+(o>0?'right':'left');
const score=r=>r.putts==null?null:r.s.length+r.pen+r.putts;
function box(h,zoom){const G=geo(h),p=G.pin;if(zoom)return[p[0]-40,p[1]-45,80,90];const P=[...G.line,...G.green],x=P.map(p=>p[0]),y=P.map(p=>p[1]);const x0=Math.min(...x)-45,y0=Math.min(...y)-20;return[x0,y0,Math.max(...x)+45-x0,Math.max(...y)+22-y0]}
const poly=l=>l.map(p=>p[0]+','+p[1]).join(' ');
function draw(h,players,u){const G=geo(h),[px,py]=G.pin,area=(l,c)=>`<polygon points="${poly(l)}" fill="${c}"/>`,ln=(l,w,c)=>`<polyline points="${poly(l)}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
 let s=`<rect x="-900" y="-900" width="1800" height="1800" fill="#3f6128"/>`+G.fws.map(f=>area(f,'#6f9a3a')).join('')+G.xg.map(f=>area(f,'#86b44a')).join('')+area(G.green,'#97c757')+G.bunk.map(b=>area(b,'#e3c99c')).join('')+G.water.map(w=>area(w,'#46606a')).join('')+G.paths.map(p=>ln(p.pts,p.w,'#a58a7c')).join('')+G.ditches.map(d=>ln(d.pts,3,'#56747c')).join('');
 s+=G.trees.filter(t=>t[2]!=='f').map(t=>`<circle cx="${t[0]}" cy="${t[1]}" r="${t[3]*.27}" fill="#1f3d19"/>`).join('');
 for(const y of[100,150,200,250]){if(y>plen(G.line)-25)continue;const p=at(G.line,plen(G.line)-y);s+=`<circle cx="${p[0]}" cy="${p[1]}" r="${u*.8}" fill="#fff"/><text x="${p[0]+u*1.6}" y="${p[1]+u}" font-size="${u*3}" fill="#fff" stroke="#000" stroke-width="${u*.5}" paint-order="stroke">${y}</text>`}
 s+=`<path transform="translate(${px} ${py})" d="M0 0v${-9*u}l${6*u} ${2*u}l${-6*u} ${2*u}" stroke="#fff" stroke-width="${u*.6}" fill="#e4483b"/>`;
 players.forEach(p=>{const pts=[G.tee,...rec(h,p).s];if(drag&&p===S.p)pts.push(drag);
  s+=`<polyline points="${poly(pts)}" fill="none" stroke="${COL[p]}" stroke-width="${u*.5}" stroke-dasharray="${u} ${u*.7}"/>`;
  let[x,y]=pts[pts.length-1];if(pts.length===1)x+=(p-1.5)*3.4*u;
  s+=`<circle cx="${x}" cy="${y}" r="${(p===S.p?2:1.4)*u}" fill="${COL[p]}" stroke="#000" stroke-width="${u*.3}"/>`});
 return s}
function render(quiet){const h=S.h,m=$('map'),b=box(h,zoom);$('c3').hidden=!G3;m.toggleAttribute('hidden',!!G3);$('zoom').textContent=zoom?'Whole hole':'Zoom to green';
 $('hd').value=h;$('hn').textContent='Hole '+(h+1);$('hs').textContent=`Par ${PAR[h]} · ${Y[h]} yd`;
 $('chips').innerHTML='';S.n.forEach((n,p)=>{if(!IN().includes(p))return;const e=document.createElement('button'),sc=score(rec(h,p));const nm=document.createElement('span');nm.textContent=n;e.style.setProperty('--c',COL[p]);const dot=document.createElement('i');if(sc!=null){dot.className='sc';dot.textContent=sc}e.append(dot,nm);if(p===S.p){e.className='on';e.setAttribute('aria-current','true')}e.onclick=()=>{dropOff();S.p=p;picked=p;save();render()};$('chips').append(e)});
 if(G3){if(quiet&&G3.refresh())G3.draw();else G3.sync()}else{m.setAttribute('viewBox',b.join(' '));const r=m.getBoundingClientRect(),u=Math.max(b[2]/(r.width||360),b[3]/(r.height||450))*4;m.innerHTML=draw(h,IN(),u)}
 status();const x=rec();$('putts').value=x.putts??2}
const m=$('map');
function pt(e){const q=new DOMPoint(e.clientX,e.clientY).matrixTransform(m.getScreenCTM().inverse());return[q.x,q.y].map(v=>+v.toFixed(1))}
m.onpointerdown=e=>{if(rec().putts!=null)return;m.setPointerCapture(e.pointerId);drag=pt(e);render()};
m.onpointermove=e=>{if(drag){drag=pt(e);render()}};
m.onpointerup=e=>{if(!drag)return;const q=pt(e);drag=null;const last=rec().s.at(-1)||geo(S.h).tee;if(dist(q,last)>2)commit(q);render()};
m.onpointercancel=()=>{drag=null;render()};
for(let i=0;i<=8;i++)$('putts').add(new Option(i+(i===1?' putt':' putts'),i));
$('putts').onchange=()=>{const r=rec();if(r.putts!=null){r.putts=+$('putts').value;save();render()}};
$('done').onclick=()=>putt(+$('putts').value);
$('undo').onclick=()=>{club.ask=null;if(live.drop){dropOff();render();return}const a=(S.hist||[]).pop();if(!a)return;const[h,p,t]=a,r=rec(h,p,true);if(t==='putt')r.putts=null;else if(t==='pen')r.pen=Math.max(0,r.pen-1);else if(t==='move'){if(r.s[a[3]]){r.s[a[3]]=a[4];if(a[5])(S.gw=S.gw||{})[h+'-'+p+'-'+a[3]]=1}}else if(t==='lost'){const q=r.s.at(-1);if(q&&q[2]){r.s[r.s.length-1]=q[2];r.pen=Math.max(0,r.pen-(a[4]||1))}}else{r.s.pop();r.putts=null}S.h=h;S.p=p;S.last='';save();render()};
// a penalty belongs to whoever has just hit, unless another player's name has been tapped
let picked=null;
const penFor=()=>{if(picked!=null)return picked;const a=(S.hist||[]).filter(x=>x[0]===S.h).at(-1);return a&&a[2]!=='putt'?a[1]:S.p};
$('pen').onclick=()=>{const p=penFor();if(rec(S.h,p).putts!=null)return;rec(S.h,p,true).pen++;(S.hist=S.hist||[]).push([S.h,p,'pen']);S.last=S.n[p]+': penalty';save();render()};
// lost ball: play again from the same spot, or drop. s[i] becomes where the next shot is played from, with [2] where the ball was lost
$('lost').onclick=()=>{const p=penFor(),r=rec(S.h,p),q=r.s.at(-1);if(r.putts!=null||!q||q[2]){S.last=q&&q[2]?'Already dealt with. Undo to change it':'Log where it went first, then tap Lost ball';status();return}
 if(club.ask)askDone();triOff();live.drop={p,i:r.s.length-1,q:null,pen:1};dropBar();if(G3)G3.draw()};
const dropFrom=()=>{const d=live.drop;return d.i?rec(S.h,d.p).s[d.i-1]:geo(S.h).tee};
function dropBar(){const d=live.drop;$('drop').hidden=!d;$('tri').hidden=!!d;if(!d)return;const n=S.n[d.p]==='Me'?'Your':S.n[d.p]+"'s",pl=!!d.q;$('dropt').textContent=pl?'Drag the ball to where you will drop':n+' ball is lost';
 $('dropt2').textContent=pl?`${Math.round(dist(d.q,geo(S.h).pin))} yd to the pin, +${d.pen} penalty`:'How are you playing on?';$('dropask').hidden=pl;$('dropgo').hidden=!pl;$('dropre').textContent=(d.i?'Hit again from the same spot':'Re-tee')+', +1';$('dropgps').hidden=!live.on||!gpsGood()}
function dropEnd(q,pen){const d=live.drop,r=rec(S.h,d.p,true),was=r.s[d.i];if(!was)return;const lost=was.slice(0,2);r.s[d.i]=[+q[0].toFixed(2),+q[1].toFixed(2),lost];r.pen+=pen;if(S.gw)delete S.gw[S.h+'-'+d.p+'-'+d.i];(S.hist=S.hist||[]).push([S.h,d.p,'lost',d.i,pen]);
 const re=dist(q,dropFrom())<1;S.last=`${S.n[d.p]}: lost ball, +${pen}, ${re?(d.i?'playing again':'back to the tee'):'dropped '+Math.round(dist(q,geo(S.h).pin))+' yd out'}`;dropOff();picked=null;S.p=turn();save();render()}
function dropOff(){if(live.drop&&live.drop.top!=null){top3=live.drop.top;$('topv').textContent=top3?'3D view':'Top view'}live.drop=null;dropBar()}
$('dropre').onclick=()=>{const f=dropFrom();dropEnd([f[0]+.2,f[1]],1)};
const dropPick=pen=>{const d=live.drop;d.pen=pen;d.top=top3;d.q=rec(S.h,d.p).s[d.i].slice(0,2);S.p=picked=d.p;top3=true;$('topv').textContent='3D view';dropBar();if(G3)G3.setFree(false);render()};
$('drop1').onclick=()=>dropPick(1);$('drop2').onclick=()=>dropPick(2);$('dropno').onclick=()=>{dropOff();render()};
$('dropok').onclick=()=>dropEnd(live.drop.q,live.drop.pen);$('dropgps').onclick=()=>{if(gpsGood()){live.drop.q=live.fix.q.slice();dropBar();if(G3)G3.draw()}};$('dropback').onclick=()=>{dropOff();render()};
const go=d=>{if(club.ask)askDone();triOff();dropOff();picked=null;zoom=false;top3=false;$('topv').textContent='Top view';S.h=(S.h+d+18)%18;S.p=turn();S.last='';save();render();if(G3){G3.setFree(false);G3.fly()}};$('zoom').onclick=()=>{zoom=!zoom;render()};$('prev').onclick=()=>go(-1);$('next').onclick=()=>go(1);
PAR.forEach((p,i)=>$('hd').add(new Option(`Hole ${i+1} · par ${p} · ${Y[i]} yd`,i)));$('hd').onchange=()=>go(+$('hd').value-S.h);
const labs=[],relabel=()=>labs.forEach(f=>f());
S.n.forEach((n,p)=>{const w=document.createElement('div');w.className='row';const i=document.createElement('input');i.value=n;i.maxLength=20;i.setAttribute('aria-label','Player '+(p+1));i.style.margin='3px';i.oninput=()=>{S.n[p]=i.value;save();render()};i.onchange=()=>{if(i.value.trim()&&!(S.prof||{})[p])profile(p)};
 const b=document.createElement('button');const lab=()=>{const on=IN().includes(p);b.textContent=on?'Playing':'Not playing';b.className=on?'on':''};
 b.onclick=()=>{const on=IN().includes(p);if(on&&IN().length<2)return;S.out=on?[...(S.out||[]),p]:S.out.filter(x=>x!==p);picked=null;S.p=turn();lab();save();render()};lab();labs.push(lab);w.append(i,b);$('names').append(w)});
let armed=false;$('reset').onclick=()=>{if(!armed){armed=true;$('reset').textContent='Tap again to clear';return}armed=false;$('reset').textContent='Clear all shots';S.d={};S.plan={};S.gw={};S.clb={};S.hist=[];S.last='';S.h=0;S.p=IN()[0];save();render()};
let text='';
// planned shots against what happened: lost balls and plans not hit yet are left out
function planned(p){const a=[];for(let h=0;h<18;h++)rec(h,p).s.forEach((q,i)=>{const c=!q[2]&&cmp(h+'-'+p+'-'+i);if(c)a.push({...c,k:h+'-'+p+'-'+i})});return a}
function planSum(p){const all=planned(p);if(!all.length)return null;const mean=l=>Math.round(l.reduce((x,y)=>x+y,0)/l.length),
  lean=(l,up,down,none)=>{const U=l.filter(v=>v>=5),D=l.filter(v=>v<=-5),n=l.length-U.length-D.length;return U.length>D.length&&U.length>n?`${mean(U)} ${up}`:D.length>U.length&&D.length>n?`${-mean(D)} ${down}`:n>=U.length+D.length?none:'mixed'},
  row=(name,l)=>({name,n:l.length,gap:mean(l.map(c=>c.gap)),len:lean(l.map(c=>c.along),'long','short','right length'),dir:lean(l.map(c=>c.side),'right','left','on line')});
 return{all:row('All',all),clubs:CLUBS.map(c=>row(c.name,all.filter(x=>x.c===c.id))).filter(r=>r.n>=3)}}
const planLine=r=>`${r.n} planned shot${r.n>1?'s':''}, finishing ${r.gap} yd from the plan on average. Usually: ${r.len}, ${r.dir}.`;
function planTable(p){const s=planSum(p);return s?`<h3 style="font-size:15px;margin:10px 0 2px">Against your plans</h3><p style="margin:2px 0">${planLine(s.all)}</p>${s.clubs.length?`<table><tr><th>Club</th><th>Plans</th><th>Average gap</th><th>Length</th><th>Line</th></tr>${s.clubs.map(r=>`<tr><td>${r.name}</td><td>${r.n}</td><td>${r.gap}</td><td>${r.len}</td><td>${r.dir}</td></tr>`).join('')}</table>`:''}`:''}
const planText=p=>{const s=planSum(p);return s?`Against your plans (yards)\n${planLine(s.all)}\n${s.clubs.map(r=>`${r.name}: ${r.n} plans, average gap ${r.gap}, ${r.len}, ${r.dir}\n`).join('')}`:''};
function tab(r){$('sheet').hidden=true;$('hole').hidden=!!r;$('tPlay').hidden=!r;$('play').hidden=!!r;$('rep').hidden=r!==true;$('fam').hidden=r!=='fam';$('prof').hidden=r!=='prof';$('tProf').classList.toggle('on',r==='prof');$('tRep').classList.toggle('on',r===true);$('tFam').classList.toggle('on',r==='fam');if(r===true){report();repEnd()}else if(!r)render()}
$('tPlay').onclick=()=>tab(false);$('tRep').onclick=()=>tab(true);
$('copy').onclick=()=>{navigator.clipboard.writeText(text).then(()=>$('copy').textContent='Copied').catch(()=>$('copy').textContent='Copy blocked')};
// ---- turn order: everyone tees off, then furthest from the pin plays ----
const onGreen=(h,q)=>{const g=geo(h).green;return inside(q,g)||edged(q,g)<2};
// in a shared round this phone stays on its own player
function turn(){return NET&&NET.me!=null&&IN().includes(NET.me)?NET.me:nextUp()}
function nextUp(){const h=S.h,G=geo(h),open=IN().filter(p=>rec(h,p).putts==null);if(!open.length)return IN().includes(S.p)?S.p:IN()[0];
 const tee=open.find(p=>!rec(h,p).s.length);if(tee!=null)return tee;
 const key=p=>{const q=rec(h,p).s.at(-1);return dist(q,G.pin)};return open.sort((a,b)=>key(b)-key(a))[0]}
function commit(q){picked=null;const from=rec().s.at(-1)||geo(S.h).tee,v=shot(S.h,from,q),p=S.p,r=rec(S.h,p,true);logClub(S.h,p,r.s.length,v.yd);r.s.push(q);r.putts=null;(S.hist=S.hist||[]).push([S.h,p,'s']);{const k=S.h+'-'+p+'-'+(r.s.length-1);S.last=`${S.n[p]}: ${v.yd} yd, ${side(v.off)}`}S.p=turn();save();return{p,from}}
let lastPutt=0;
function putt(n){if(live.drop){S.last='Finish the lost ball first, or cancel it';status();return}if(Date.now()-lastPutt<900||rec().putts!=null)return;if(!rec().s.length){S.last='Log a shot for '+S.n[S.p]+' first';status();return}lastPutt=Date.now();picked=null;const h=S.h,r=rec(h,S.p,true);r.putts=n;(S.hist=S.hist||[]).push([h,S.p,'putt']);S.last=`${S.n[S.p]}: ${score(r)} on hole ${h+1}`;S.p=turn();save();render();
 if(IN().every(p=>rec(h,p).putts!=null)&&h<17)setTimeout(()=>{if(S.h===h&&IN().every(p=>rec(h,p).putts!=null))go(1)},1500)}
function status(){const h=S.h,r=rec(),G=geo(h),q=r.s.at(-1),n=S.n[S.p].replace(/</g,'&lt;'),all=IN().every(p=>rec(h,p).putts!=null);
 let t=all?`<b>Hole ${h+1} done.</b>`:`<b style="color:${COL[S.p]}">${n}${NET&&NET.me===S.p&&nextUp()!==S.p?'':' to play'}</b> · ${r.putts!=null?'finished in '+score(r):q?Math.round(dist(q,G.pin)*K)+' yd to pin':Y[h]+' yd on the card'}`;
  if(!all){const f=q||G.tee,d=G.green.map(g=>dist(f,g)),m=Math.round(dist(f,G.pin));if(m>25)t+=`<small class="grn"><br>Green: front ${Math.round(Math.min(...d))} · middle ${m} · back ${Math.round(Math.max(...d))}</small>`}
 {const nx=!all&&NET&&NET.me===S.p&&nextUp()!==S.p?'Next up: '+S.n[nextUp()]:'',l=[nx,S.last].filter(Boolean).join(' · ');if(l)t+=`<small class="last">${l.replace(/</g,'&lt;')}</small>`}
 $('pen').textContent='+1 penalty ('+S.n[penFor()]+')';
 $('info').innerHTML=t;
 // putts: offered once the ball is on the green, or when Finish is tapped
 const k=h+'-'+S.p,box=$('puttbox');if(puttsFor!==k)puttsFor='';const show=!all&&!!q&&r.putts==null&&(onGreen(h,q)||puttsFor===k);box.hidden=!show;
 if(show&&!box.children.length){const l=document.createElement('span');l.textContent='Putts';box.append(l);for(let i=0;i<6;i++){const b=document.createElement('button');b.textContent=i;b.setAttribute('aria-label',i+(i===1?' putt':' putts'));b.onclick=()=>{puttsFor='';putt(i)};box.append(b)}}
 $('finish').textContent=all?(h<17?'Next hole':'See the report'):'Finish hole';$('finish').className=all?'go':'';liveText()}
let puttsFor='';
$('finish').onclick=()=>{const h=S.h,q=rec().s.length;if(IN().every(p=>rec(h,p).putts!=null)){if(h<17)go(1);else tab(true);return}if(rec().putts!=null){S.last=S.n[S.p]+' has finished this hole. Undo to change it';status();return}if(!q||live.drop){putt(2);return}if(club.ask)askDone();puttsFor=h+'-'+S.p;status()};
const sheet=v=>{$('sheet').hidden=!v;if(v)$('moreno').focus()};
$('more').onclick=()=>{status();sheet(true)};$('moreno').onclick=()=>sheet(false);$('sheet').onclick=e=>{if(e.target===$('sheet'))sheet(false)};addEventListener('keydown',e=>{if(e.key==='Escape')sheet(false)});
for(const i of['lost','pen','done'])$(i).addEventListener('click',()=>sheet(false));
