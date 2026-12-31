// ---- report: one card per hole, oldest at the top, newest at the bottom ----
const relPar=n=>n===0?'level':n>0?'+'+n:String(n),scoreWord=(s,par)=>s===1?'hole in one':({'-3':'albatross','-2':'eagle','-1':'birdie',0:'par',1:'bogey',2:'double bogey',3:'triple bogey'})[s-par]||relPar(s-par);
const playedBy=h=>[0,1,2,3].filter(p=>{const r=rec(h,p);return r.s.length||r.putts!=null});
// in the order they were played: a round that starts on the 10th ends on the 9th
function playedHoles(){const st=((S.hist||[])[0]||[0])[0];return[...Array(18).keys()].filter(h=>playedBy(h).length).sort((a,b)=>(a-st+18)%18-(b-st+18)%18)}
const allShots=(h,p)=>{let from=geo(h).tee;return rec(h,p).s.map((to,i)=>{const q=shot(h,from,to[2]||to),c=clubOf(h,p,i);from=to;return`${c?c.name+' ':''}${q.yd} yd (${side(q.off)}${to[2]?', lost':''})`}).join(', ')};
function totals(holes){return IN().concat((S.out||[]).filter(p=>holes.some(h=>rec(h,p).s.length))).map(p=>{const d=holes.filter(h=>rec(h,p).putts!=null);return{p,n:d.length,s:d.reduce((t,h)=>t+score(rec(h,p)),0),par:d.reduce((t,h)=>t+PAR[h],0),putts:d.reduce((t,h)=>t+rec(h,p).putts,0)}}).filter(t=>holes.some(h=>playedBy(h).includes(t.p)))}
// strokes so far on a hole nobody has finished yet
const soFar=(h,p)=>{const x=rec(h,p);return x.s.length+x.pen};
let repSig='',guess=new Set();
// a ball on the green, or within 10 yd of it, with no putts entered counts as two putts, in the report only: the hole stays open in play and a real number replaces it
function report(){guess=new Set();for(let h=0;h<18;h++)for(let p=0;p<4;p++){const x=S.d[h+'-'+p],q=x&&x.s.at(-1);if(q&&x.putts==null&&!q[2]&&(inside(q,geo(h).green)||edged(q,geo(h).green)<=10)){guess.add(h+'-'+p);x.putts=2}}
 try{buildReport()}finally{guess.forEach(k=>{S.d[k].putts=null})}}
function buildReport(){const out=$('out'),holes=playedHoles(),sig=JSON.stringify([S.d,S.n,S.clb,S.plan,S.out,S.bag,S.hcp]);if(sig===repSig&&out.children.length)return;repSig=sig;
 const open=out.querySelector('details[open]')!=null;out.innerHTML='';text='Downshire report\n';
 if(!holes.length){out.textContent='No shots logged yet. Each hole will show up here once someone has hit a shot.';return}
 const add=(par,tag,t,css)=>{const e=document.createElement(tag);if(t!=null)e.textContent=t;if(css)e.style.cssText=css;par.append(e);return e};
 // the numbers, out of the way at the top
 const det=add(out,'details');det.open=open;add(det,'summary','Clubs, plans and every shot','padding:12px 0');
 S.n.forEach((n,p)=>{const mine=holes.filter(h=>playedBy(h).includes(p));if(!mine.length)return;add(det,'h2',n,'color:'+COL[p]);
  const tee=mine.filter(h=>PAR[h]>3&&rec(h,p).s.length).map(h=>{const q=rec(h,p).s[0];return shot(h,geo(h).tee,q[2]||q)});
  if(tee.length)add(det,'p',`Tee shots on par 4s and 5s: average ${Math.round(tee.reduce((t,q)=>t+q.yd,0)/tee.length)} yd, ${tee.filter(q=>q.off>=5).length} right, ${tee.filter(q=>q.off<=-5).length} left, ${tee.filter(q=>Math.abs(q.off)<5).length} on line.`);
  const box=add(det,'div');box.innerHTML=clubTable(p)+planTable(p);
  mine.forEach(h=>add(det,'p',`${h+1}: ${allShots(h,p)}${rec(h,p).pen?', +'+rec(h,p).pen+' penalty':''}`,'margin:4px 0;font-size:14px'))});
 holes.forEach((h,i)=>{const a=add(out,'article',null,'border-top:1px solid #2f6b4f;padding:18px 0 10px;margin-top:14px'),ps=playedBy(h);
  add(a,'h2',`Hole ${h+1}`,'margin:0;font-size:24px');add(a,'small',`Par ${PAR[h]} · ${Y[h]} yd`);
  add(a,'div',null,'margin:10px 0').innerHTML=holeMap(h);text+=`\nHole ${h+1}, par ${PAR[h]}, ${Y[h]} yd\n`;
  ps.forEach(p=>{const sc=score(rec(h,p)),d=add(a,'section',null,`border-left:4px solid ${COL[p]};padding:2px 0 2px 12px;margin:14px 0`),top=add(d,'div',null,'display:flex;justify-content:space-between;gap:10px;font-weight:700;font-size:17px');
   add(top,'span',S.n[p]);add(top,'span',sc==null?'still playing':`${sc} · ${scoreWord(sc,PAR[h])}${guess.has(h+'-'+p)?' (2 putts?)':''}`,'white-space:nowrap');const st=story(h,p);add(d,'p',st,'margin:4px 0;line-height:1.45');text+=`${S.n[p]}${sc==null?'':', '+sc+' ('+scoreWord(sc,PAR[h])+')'}: ${st}\n`});
  // putts and the running total, best first; the hole score is already above
  const t=totals(holes.slice(0,i+1)).sort((x,y)=>!x.n-!y.n||(x.s-x.par)-(y.s-y.par)||x.s-y.s);if(t.length){const tb=add(a,'table'),row=(l,tag)=>{const r=add(tb,'tr');l.forEach((v,k)=>add(r,tag,v,(k?'text-align:right;':'')+'font-size:15px'));return r};row(['','Putts','Total','To par'],'th');
   t.forEach(x=>{const r=rec(h,x.p),sc=score(r);const e=row([S.n[x.p]+(x.n&&x.n<i+1?` (${x.n} hole${x.n>1?'s':''})`:''),sc==null?'–':r.putts+(guess.has(h+'-'+x.p)?'?':''),x.n?x.s:'–',x.n?relPar(x.s-x.par):'–'],'td');e.firstChild.style.color=COL[x.p];e.children[2].style.fontWeight=700});
   text+=`Running total: ${t.filter(x=>x.n).map(x=>`${S.n[x.p]} ${x.s} (${relPar(x.s-x.par)})`).join(', ')}\n`}});
 // scorecard last, because the page opens at the bottom: score on each hole, running total beside it
 const pl=totals(holes).map(t=>t.p).sort();if(pl.length){add(out,'h2','Scorecard','margin:0 0 4px;border-top:1px solid #2f6b4f;padding-top:18px');const tb=add(out,'table'),hd=add(tb,'tr');add(hd,'th','Hole');add(hd,'th','Par');pl.forEach(p=>add(hd,'th',S.n[p],'overflow-wrap:anywhere;color:'+COL[p]));
  const run={};let par=0;holes.forEach(h=>{const r=add(tb,'tr');add(r,'td',h+1);add(r,'td',PAR[h]);par+=PAR[h];pl.forEach(p=>{const sc=score(rec(h,p)),c=add(r,'td');const gs=guess.has(h+'-'+p);if(sc==null){const n=soFar(h,p);c.textContent=n?n+'*':'–';if(n)c.style.color='#9fc5ad';return}run[p]=(run[p]||0)+sc;add(c,'b',sc+(gs?'?':''));add(c,'span',' '+run[p],'color:#9fc5ad;font-size:12px')})});
  const T=totals(holes),f=add(tb,'tr');add(f,'th','Total');add(f,'th',par);pl.forEach(p=>{const t=T.find(x=>x.p===p);add(f,'th',t.n?`${t.s} (${relPar(t.s-t.par)})`:'–')});text+=`\nTotals after ${holes.length} hole${holes.length>1?'s':''}: ${T.filter(t=>t.n).map(t=>`${S.n[t.p]} ${t.s} (${relPar(t.s-t.par)}${t.n<holes.length?', '+t.n+' played':''})`).join(', ')}\n`;const u=add(tb,'tr');add(u,'td','Putts');add(u,'td','');pl.forEach(p=>add(u,'td',T.find(x=>x.p===p).putts));add(out,'small','Bold is the hole, small is the running total.'+(pl.some(p=>holes.some(h=>score(rec(h,p))==null&&soFar(h,p)))?' * is strokes so far: tap Finish hole on that hole to count it.':'')+(guess.size?' ? is two putts assumed, because the ball was on or near the green.':''))}
 S.n.forEach((n,p)=>{const cl=clubLines(p);if(cl)text+=`\n${n} by club (yards)\n${cl}\n${planText(p)}`})}
const repEnd=()=>requestAnimationFrame(()=>requestAnimationFrame(()=>scrollTo(0,document.documentElement.scrollHeight)));
