// ---- clubs: averages from logged shots, and the editor for each player's bag ----
const clubOf=(h,p,i)=>CLUBS.find(c=>c.id===(S.clb||{})[h+'-'+p+'-'+i]);
// full shots only: a lost ball, or anything started within 40 yd of the pin, says nothing about how far a club goes
function clubStats(p){const by=new Map();
 for(let h=0;h<18;h++){let from=geo(h).tee;rec(h,p).s.forEach((to,i)=>{const c=clubOf(h,p,i);if(c&&!to[2]&&dist(from,geo(h).pin)>=40){const q=shot(h,from,to);if(!by.has(c.id))by.set(c.id,[]);by.get(c.id).push(q)}from=to})}
 return CLUBS.filter(c=>by.has(c.id)).map(c=>{const a=by.get(c.id),n=a.length,mean=l=>Math.round(l.reduce((x,q)=>x+q,0)/l.length),R=a.filter(q=>q.off>=5).map(q=>q.off),L=a.filter(q=>q.off<=-5).map(q=>-q.off),ok=n-R.length-L.length;
  const miss=R.length>L.length&&R.length>ok?`${mean(R)} right`:L.length>R.length&&L.length>ok?`${mean(L)} left`:ok>=R.length+L.length?'on line':'both sides';
  return{id:c.id,name:c.name,n,avg:mean(a.map(q=>q.yd)),max:Math.max(...a.map(q=>q.yd)),miss}})}
// this round's averages, worked out again only when something has been logged
let avgAt=-1,avgs={};function roundAvg(p,id){if(avgAt!==saves){avgAt=saves;avgs={}}return(avgs[p]=avgs[p]||Object.fromEntries(clubStats(p).map(c=>[c.id,c])))[id]}
function clubTable(p){const a=clubStats(p);return a.length?`<h3 style="font-size:15px;margin:10px 0 2px">By club</h3><table><tr><th>Club</th><th>Shots</th><th>Average</th><th>Suggested</th><th>Longest</th><th>Usual miss</th></tr>${a.map(c=>`<tr><td>${c.name}</td><td>${c.n}</td><td><b>${c.avg}</b></td><td>${inBag(p,c.id)||'–'}</td><td>${c.max}</td><td>${c.miss}</td></tr>`).join('')}</table><small>Yards. Leaves out lost balls and shots from inside 40 yd.</small>`:''}
const clubLines=p=>clubStats(p).map(c=>`${c.name}: ${c.n} shot${c.n>1?'s':''}, average ${c.avg}${inBag(p,c.id)?' (suggested '+inBag(p,c.id)+')':''}, longest ${c.max}, ${c.miss}`).join('\n');
let bagP=0;const inBag=(p,id)=>{const v=((S.bag||{})[p]||{})[id];return v===undefined?defYd(p,id):v};
function setBag(p,id,v){S.bag=S.bag||{};S.bag[p]=S.bag[p]||{};if(v===defYd(p,id))delete S.bag[p][id];else S.bag[p][id]=v}
function bagSay(t){$('bagmsg').textContent=t}
function bagEdit(){
 const l=$('baglist');l.innerHTML='';CLUBS.forEach(c=>{const lab=document.createElement('label'),i=document.createElement('input');{const s=document.createElement('span'),a=roundAvg(bagP,c.id);s.textContent=c.name;if(a){const m=document.createElement('small');m.style.cssText='display:block;font-weight:700;color:'+(a.avg<inBag(bagP,c.id)-5?'#ffd27a':'#9fe5b0');m.textContent=`avg ${a.avg} (${a.n})`;s.append(m)}lab.append(s)}lab.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:6px;min-width:0';
  i.type='number';i.inputMode='numeric';i.min=0;i.max=350;i.id='bag-'+c.id;i.value=inBag(bagP,c.id)||'';i.placeholder=typical(c.id,hcpOf(bagP));i.style.cssText='width:76px;font-size:16px';
  i.onchange=()=>{let v=i.value.trim()===''?0:Math.round(+i.value);if(!Number.isFinite(v)||v<0)v=0;
   if(!v&&CLUBS.filter(x=>x.id!==c.id&&inBag(bagP,x.id)>0).length<2){bagSay('Keep at least two clubs in the bag');i.value=inBag(bagP,c.id)||'';return}
   const q=v?Math.max(10,Math.min(350,v)):0;bagSay(q!==v?'Yardages can be 10 to 350':q?'':c.name+' is out of the bag');i.value=q||'';setBag(bagP,c.id,q);save();render()};
  lab.append(i);l.append(lab)});
 const a=clubStats(bagP).filter(c=>c.n>=3);$('bagavg').disabled=!a.length;$('bagavg').style.opacity=a.length?'':'.5';$('bagavgt').textContent=a.length?'From your shots: '+a.map(c=>`${c.name} ${c.avg}`).join(', '):'Log 3 or more shots with a club to use your own average'}
$('bagavg').onclick=()=>{const a=clubStats(bagP).filter(c=>c.n>=3);if(!a.length)return;a.forEach(c=>setBag(bagP,c.id,Math.max(10,Math.min(350,c.avg))));save();render();bagEdit();bagSay(`Updated ${a.length} club${a.length>1?'s':''}`)};
$('bagreset').onclick=()=>{if(S.bag)delete S.bag[bagP];save();render();bagEdit();bagSay('Back to the yardages for handicap '+hcpOf(bagP))};
// ---- profile: name, then handicap, then the yardages that handicap suggests ----
const isMine=()=>NET&&NET.me!=null,shown=n=>n==='Me'?'':n;
function profile(p=isMine()?NET.me:S.p,step=1){bagP=p;tab('prof');[1,2,3].forEach(k=>$('prof'+k).hidden=k!==step);
 const w=$('profwho');w.innerHTML='';w.hidden=isMine();S.n.forEach((n,q)=>{if(!IN().includes(q))return;const b=document.createElement('button');b.textContent=n;b.className=q===p?'on':'';b.onclick=()=>profile(q);w.append(b)});
 if(step===1){$('profname').value=shown(S.n[p]);const h=(S.hcp||{})[p];$('profhcp').value=Number.isFinite(h)?h:'';$('profmsg').textContent=''}
 if(step===2){const own=Object.keys((S.bag||{})[p]||{}).length;$('proft').textContent=`${S.n[p]==='Me'?'Your':S.n[p]+"'s"} yardages`;$('profd').textContent=`Typical for a ${hcpOf(p)} handicap, roll included. Change any that are different, and clear any club not in the bag.`;bagSay(own?`${own} club${own>1?'s are':' is'} set by hand and kept`:'');bagEdit()}
 if(step===3){const next=isMine()?undefined:IN().find(q=>!(S.prof||{})[q]);$('proft3').textContent=`${S.n[p]==='Me'?'You are':S.n[p]+' is'} set up`;$('profnext').hidden=next===undefined;if(next!==undefined){$('profnext').textContent='Set up '+S.n[next];$('profnext').onclick=()=>profile(next)}}
 scrollTo(0,0)}
$('profgo').onclick=()=>{const n=$('profname').value.trim().slice(0,20),t=$('profhcp').value.trim(),h=Math.round(parseFloat(t.replace(',','.'))*10)/10;if(t&&!(h>=0&&h<=54)){$('profmsg').textContent='Handicap should be 0 to 54';return}
 if(n)S.n[bagP]=n;S.hcp=S.hcp||{};if(t)S.hcp[bagP]=h;else delete S.hcp[bagP];save();names();if(NET){note();famText()}profile(bagP,2)};
$('profback').onclick=()=>profile(bagP,1);
$('profsave').onclick=()=>{(S.prof=S.prof||{})[bagP]=1;save();if(isMine())tab(false);else profile(bagP,3)};
$('profplay').onclick=()=>tab(false);$('tProf').onclick=()=>profile();
$('profskip').onclick=()=>{S.skip=1;save();tab(false)};
