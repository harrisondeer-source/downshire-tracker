// ---- the story of a hole: a few plain sentences per player, built only from what was logged ----
const lieBox=new Map();
function lieNear(l,q,m){let b=lieBox.get(l);if(!b){const x=l.map(p=>p[0]),y=l.map(p=>p[1]);lieBox.set(l,b=[Math.min(...x),Math.max(...x),Math.min(...y),Math.max(...y)])}
 return q[0]>=b[0]-m&&q[0]<=b[1]+m&&q[1]>=b[2]-m&&q[1]<=b[3]+m&&(inside(q,l)||m>0&&edged(q,l)<=m)}
// where a ball is lying. `on` is the hole number (1 to 18) when it is on somebody else's fairway, green or sand
function lie(h,q){const G=geo(h);if(lieNear(G.green,q,0))return{k:'green'};
 for(let o=0;o<18;o++){const n=(h+o)%18;if(geo(n).bunk.some(b=>lieNear(b,q,.7)))return{k:'bunker',...(n===h?{}:{on:n+1})}}
 for(let n=0;n<18;n++)if(geo(n).water.some(w=>lieNear(w,q,0)))return{k:'water'};
 if(lieNear(G.green,q,4))return{k:'fringe'};
 if(dist(q,G.tee)<8)return{k:'tee'};
 if(G.fws.some(f=>lieNear(f,q,1)))return{k:'fairway'};
 for(let n=0;n<18;n++)if(n!==h){const B=geo(n);if(lieNear(B.green,q,0))return{k:'green',on:n+1};if(B.fws.some(f=>lieNear(f,q,0)))return{k:'fairway',on:n+1}}
 for(let n=0;n<18;n++)for(const a of geo(n).trees)if(a[2]!=='f'&&a[2]!=='s'&&Math.abs(a[0]-q[0])<7&&Math.abs(a[1]-q[1])<7&&Math.hypot(a[0]-q[0],a[1]-q[1])<Math.min(7,a[3]*.32))return{k:'trees'};
 return{k:'rough'}}
const STORY={
 ace:['A hole in one. {N} can stop now.','Hole in one. No notes.','One shot, in the hole. The bar is that way.'],
 holed:['{N} holed {it} and left the putter in the bag.','{It} went in. No putter required.','{It} dropped, which saves on putting.','{N} holed out with {it}. Lovely stuff.'],
 lost:['{It} was lost, so it was back to play another.','{It} is still out there somewhere. {N} played again from the same spot.','{It} was lost, and the replay came with a penalty.','{N} lost {it} and reloaded.','A lost ball with {it}, then the same shot again.'],
 lostdrop:['{It} was lost, so {N} took a drop.','{N} lost {it} and dropped another, {l} yards from the pin.','A lost ball with {it}, and a drop {l} yards out.','{It} was not found. A drop, a penalty, and on.'],
 wetdrop:['{It} found the water. {N} took a drop {l} yards out.','{It} went for a swim, so out came another ball for the drop.','Water for {it}, then a drop {l} yards from the pin.'],
 wet:['{It} found the water, and it was back to play another.','{It} went for a swim. {N} played again from the same spot.','{N} put {it} in the water and reloaded.','Water for {it}, then the same shot again.'],
 lostN:['{n} balls went missing or wet on this one.','{n} balls down before this hole was finished with.','{n} balls gone. A generous donation to the course.'],
 water:['{It} found the water.','{It} went for a swim.','{N} put {it} in the water.','{It} finished wet.'],
 sandout:['{It} found {b}, but it came out first time{to}.','{It} went into {b} and {N} got out at the first go{to}.','Sand for {it}, then out in one{to}.','{N} visited {b} with {it} and left promptly{to}.'],
 sandstay:['{It} found {b} and it took {n} shots to get out.','{N} put {it} in {b}, then needed {n} goes to leave.','{It} went into {b}. {n2} shots later, daylight.','It took {n} shots to escape {b} after {it} went in.'],
 sandin:['{It} found {b}, and there is still work to do in there.','{It} went into {b} and is not out yet, despite an attempt.'],
 sandnow:['{It} is sitting in {b}.','{It} found {b}. Rake at the ready.','The next one is out of {b}, courtesy of {it}.'],
 sandend:['{It} finished in {b}.','{It} found {b}.','{N} put {it} in {b}.'],
 other:['{It} finished on the {o}, which is a different hole.','{It} ended up on the {o}. Wrong hole.','{N} sent {it} onto the {o}.','{It} paid a visit to the {o}.','{N} played part of this one from the {o}, thanks to {it}.'],
 top:['{It} was planned at {a} and topped {b}.','{N} planned {a} with {it} and topped it {b}.','{It} was topped: {b} yards of a planned {a}.','Plan: {a}. Result: a topped {b} with {it}.'],
 duff:['{It} was planned at {a} and duffed {b}.','{N} planned {a} with {it} and duffed it {b}.','Plan: {a}. Result: a duffed {b} with {it}.','{It} was duffed: {b} yards of a planned {a}.'],
 chunk:['{It} was chunked, {b} yards of a planned {a}.','{N} planned {a} with {it} and chunked it {b}.','{It} was chunky: planned {a}, went {b}.','Plan: {a}. Result: a chunked {b} with {it}.'],
 thin:['{It} was thinned {b} yards when {a} was the plan.','{N} planned {a} with {it} and thinned it {b}.','{It} came out thin and went {b}, not the planned {a}.'],
 flier:['{It} was a flier: {b} yards against a planned {a}.','{N} planned {a} with {it} and got {b} out of it.'],
 plan:['{It} went where it was planned, {g}.','{N} called {it} and hit it, {g}.','{It} did as it was told, finishing {g}.','Planned {a} with {it}, hit {b}. As advertised.'],
 over:['{It} went over the green, {l} yards past the pin.','{It} was too much: over the back, {l} yards from the pin.','{N} flew past the target with {it}, {l} yards beyond the pin.','{It} finished over the green, {l} yards past the flag.'],
 fairoff:['From the fairway, {it} went {o} yards {s} into the {w}.','{N} had the fairway, then sent {it} {o} yards {s} into the {w}.','Nicely placed on the fairway, until {it} went {o} yards {s} into the {w}.','{It} left the fairway for the {w}, {o} yards {s}.','A good fairway lie went begging: {it} finished {o} yards {s} in the {w}.'],
 teeoff:['{It} finished {o} yards {s}, in the {w}.','{N} sent {it} {o} yards {s} into the {w}.','{It} went exploring, {o} yards {s} in the {w}.','{It} was {o} yards {s} of the line, in the {w}.'],
 wide:['{It} drifted {o} yards {s}, into the {w}.','{It} finished {o} yards {s} in the {w}.','{N} missed {o} yards {s} with {it}, into the {w}.'],
 stub:['{It} went {b} yards. Not the plan, presumably.','{It} travelled {b} yards, which is not many.','{N} got {b} yards out of {it}.','{b} yards was all {it} managed.'],
 nudge:['{It} moved it {b} yards.','{It} only went {b} yards.','{N} advanced the ball {b} yards with {it}.','Just {b} yards came of {it}.'],
 long:['{It} went {b} yards, {x} past the usual number.','{N} got hold of {it}: {b} yards, {x} more than usual.','{b} yards with {it}, {x} more than that club is meant to go.','{It} was a proper one, {b} yards.'],
 close:['{It} finished about {l} from the pin.','{N} put {it} about {l} from the flag.','{It} was a beauty, about {l} from the pin.','{It} stopped about {l} away. Very tidy.','About {l} from the pin with {it}. More of those.'],
 updown:['Up and down from {d} yards.','A chip and a putt from {d} yards tidied it up.','{N} got up and down from {d} yards.','Missed the green, saved it from {d} yards with one putt.'],
 sandsave:['Out of the sand and in with one putt.','{N} got up and down out of the sand.','Bunker, one putt, no harm done.'],
 bomb:['The first putt went in from about {d} yards.','{N} holed a putt of about {d} yards.','One putt, from about {d} yards. Outrageous.','Then in from about {d} yards with the putter.'],
 one:['One putt finished it.','{N} needed one putt.','Just the one putt.','A single putt did the job.'],
 three:['Three putts, unfortunately.','{N} took three putts.','Three putts, and the less said the better.','The green asked for three putts.','Three putts to finish.'],
 many:['{n} putts. Moving on.','{N} took {n2} putts.','{n} putts, which is plenty.'],
 gir:['On the green in {n}, as the card intended.','{N} was on the green in regulation.','Green reached in {n}, right on schedule.','On in {n}, by the book.'],
 fair:['{It} found the fairway, {b} yards out.','{It} went {b} yards down the fairway.','{N} hit the fairway with {it}.','Fairway found with {it}, {b} yards.'],
 plain:['{It} went {b} yards and left {l}.','{b} yards with {it}, leaving {l}.','{N} hit {it} {b} yards, with {l} left.','{It} covered {b} yards, {l} to go.'],
 pen:['{n} on the card too.','Add {n2}.','{n} went on as well.'],
 good:['{p}{S}: {v}. Very good.','{p}{S}, a {v}, and well earned.','{p}{S}: {v}. Drinks are on somebody else.'],
 par:['{p}Par {v}.','{p}A par, thank you very much.','{p}In for par.','{p}Par, and on to the next.','{p}{V} for a par.'],
 bogey:['{p}Bogey {v}.','{p}A bogey, no great harm.','{p}{V} for a bogey.','{p}In for a bogey {v}.','{p}One over, bogey.'],
 dbl:['{p}Double bogey {v}.','{p}{V}, a double.','{p}A double bogey, {v}.','{p}In for a double.','{p}{V} for a double bogey.'],
 big:['{p}{V} on the card, {o} over.','{p}{O} over, with {v}.','{p}That made {v}, {o} over, and best left here.','{p}{V}. Onwards.','{p}{O} over, {v} in all.'],
 going:['{G} so far, {l} yards from the pin, {w}.','{G} played, {l} yards still to go, {w}.','Now {w} after {g}, {l} yards out.'],
 ongreen:['On the green after {g}, putts to come.','{G} to reach the green. Putter next.','Putting next, after {g}.']};
const storyMemo=new Map();
function story(h,p){const r=rec(h,p),who=String(S.n[p]||'').trim()||'Player '+(p+1),you=who==='Me';if(!r.s.length)return r.putts==null?'':`${r.putts+r.pen} on the card, with no shots logged.`;
 const key=JSON.stringify([who,r,r.s.map((_,i)=>[(S.clb||{})[h+'-'+p+'-'+i],(S.plan||{})[h+'-'+p+'-'+i]]),(S.bag||{})[p],(S.hcp||{})[p]]),was=storyMemo.get(h+'-'+p);if(was&&was[0]===key)return was[1];
 const t=storyWrite(h,p,r,who,you);storyMemo.set(h+'-'+p,[key,t]);return t}
function storyWrite(h,p,r,who,you){const G=geo(h),par=PAR[h],done=r.putts!=null,F=[],N=['no','one','two','three','four','five','six','seven','eight','nine','ten'],num=n=>N[n]||String(n),cap=s=>s?s[0].toUpperCase()+s.slice(1):s,yd=n=>n===1?'a yard':n+' yards';
 const th=n=>n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th'),ords=['','second','third','fourth','fifth','sixth','seventh','eighth','ninth','tenth'],B=bag(p),lostN=r.s.filter(q=>q[2]).length;
 // s[i][2] is where a lost ball went; s[i] itself is then the replay spot or the drop
 const X=r.s.map((q,i)=>{const from=i?r.s[i-1]:G.tee,to=q[2]||q,k=h+'-'+p+'-'+i,club=(S.clb||{})[k],v=shot(h,from,to);return{i,k,from,to,lost:!!q[2],drop:!!q[2]&&dist(q,from)>1,rest:Math.round(dist(q,G.pin)),club,d:v.yd,off:v.off,left:Math.round(dist(to,G.pin)),was:Math.round(dist(from,G.pin)),lie:lie(h,to)}});
 X.forEach((x,i)=>{const b=X[i-1];x.start=!i?{k:'tee'}:!b.lost?b.lie:b.drop?lie(h,r.s[i-1]):b.start});
 const last=X.at(-1),side=x=>x.off>0?'right':'left',wood=l=>l.k==='trees'?'trees':'rough',cn=x=>clubName(x.club).toLowerCase(),drops=X.some(x=>x.drop);
 const it=x=>!x.i?(x.club==='D'&&par>3?'the drive':'the tee shot'):!lostN&&!r.pen&&ords[x.i]&&(x.i%2||!cn(x))?`the ${ords[x.i]} shot`:cn(x)?`the ${cn(x)} from ${x.was}`:`the shot from ${yd(x.was)}`;
 const add=(rank,i,g,v={},uses=[i])=>F.push({rank,i,g,v:{...(X[i]?{it:it(X[i])}:{}),...v},uses});
 const sand=l=>l.on?`a bunker on the ${th(l.on)}`:'a bunker',holedOut=done&&r.putts===0&&!last.lost;
 if(holedOut){if(X.length===1&&!r.pen)add(100,0,'ace');else if(last.start.k!=='green'||last.start.on)add(98,last.i,'holed')}
 if(lostN>1)add(97,X.findIndex(x=>x.lost),'lostN',{n:cap(num(lostN))},X.filter(x=>x.lost).map(x=>x.i));
 const past=x=>{const u=[G.pin[0]-x.from[0],G.pin[1]-x.from[1]],n=Math.hypot(...u)||1,al=q=>((q[0]-x.from[0])*u[0]+(q[1]-x.from[1])*u[1])/n,ac=Math.abs((x.to[0]-x.from[0])*u[1]-(x.to[1]-x.from[1])*u[0])/n;return x.was>=25&&al(x.to)>Math.max(...G.green.map(al))&&ac<20&&x.left<70};
 for(const x of X){const i=x.i,L=x.lie;if(holedOut&&x===last)continue;
  if(x.lost){if(lostN===1)add(95,i,(L.k==='water'?'wet':'lost')+(x.drop?'drop':''),{l:x.rest});continue}
  const c=cmp(x.k),s=c&&strike(x.k),usual=x.club?(B.find(b=>b.id===x.club)||{}).yd:0;
  if(L.k==='water')add(88,i,'water');
  else if(L.k==='bunker'&&x.start.k!=='bunker'){let j=i+1;while(j<X.length&&!X[j].lost&&X[j].lie.k==='bunker'&&dist(X[j].to,x.to)<45)j++;const out=X[j],n=j-i,uses=[];for(let k=i;k<=Math.min(j,X.length-1);k++)uses.push(k);
   if(out&&!out.lost&&!(holedOut&&out===last)){if(n===1)add(85,i,'sandout',{b:sand(L),to:out.lie.k==='green'&&!out.lie.on?' and onto the green':''},uses);else add(92,i,'sandstay',{b:sand(L),n:num(n),n2:cap(num(n))},uses)}
   else if(out||done)add(85,i,'sandend',{b:sand(L)});else if(n===1)add(85,i,'sandnow',{b:sand(L)},uses);else add(90,i,'sandin',{b:sand(L)},uses)}
  else if(L.on)add(86,i,'other',{o:th(L.on)+' '+L.k});
  if(s&&['top','duff','chunk','thin','flier'].includes(s.kind)&&Math.abs(c.plan-c.act)>8)add({top:84,duff:83,chunk:79,thin:64,flier:55}[s.kind],i,s.kind,{a:c.plan,b:c.act});
  else if(c&&c.gap<=Math.max(6,c.plan*.05)&&c.plan>=30)add(54,i,'plan',{a:c.plan,b:c.act,g:c.gap<1?'right on the spot':`within ${yd(c.gap)} of the spot`});
  if(['rough','trees','fringe'].includes(L.k)&&!L.on&&past(x))add(78,i,'over',{l:x.left});
  if(L.k==='rough'||L.k==='trees'){const o=Math.abs(x.off),v={o,s:side(x),w:wood(L)};if(x.start.k==='fairway'&&!x.start.on&&o>=20)add(74+Math.min(6,o/12)+(L.k==='trees'?2:0),i,'fairoff',v);else if(!i&&o>=25)add(66+Math.min(8,o/12),i,'teeoff',v);else if(i&&o>=28)add(60+Math.min(6,o/15),i,'wide',v)}
  if(!c&&usual){if(!i&&par>3&&x.d<usual*.5)add(76,i,'stub',{b:x.d});else if(i&&x.was>70&&x.d<.35*Math.min(usual,x.was))add(63,i,'nudge',{b:x.d})}
  if(usual&&!i&&par>3&&x.d>=usual*1.12&&x.d-usual>=12)add(69,i,'long',{b:x.d,x:x.d-usual});
  if(L.k==='green'&&!L.on&&x.was>=40&&x.left<=9)add(x.left<=3?82:x.left<=5?77:52,i,'close',{l:x.left<=1?'a yard':x.left+' yards'});
  if(L.k==='fairway'&&!L.on&&!i&&par>3)add(26,i,'fair',{b:x.d});
  add(i?10:15,i,'plain',{b:x.d,l:x.left})}
 if(done){const P=r.putts,on=last.lie.k==='green'&&!last.lie.on&&!last.lost,chip=on&&last.i>0&&last.was<=45&&!last.start.on&&last.start.k!=='green',strokes=X.length+r.pen;
  if(P===1&&on&&last.left>=8)add(83,99,'bomb',{d:last.left});
  else if(P===1&&chip)add(...(last.start.k==='bunker'?[81,99,'sandsave']:[72,99,'updown',{d:last.was}]));
  else if(P===1)add(46,99,'one');else if(P===3)add(79,99,'three');else if(P>3)add(90,99,'many',{n:cap(num(P)),n2:num(P)});
  if(on&&strokes===par-2&&P)add(44,98,'gir',{n:num(strokes)})}
 // a drop can cost one or two, so only call out extra penalties when nothing was dropped
 const extra=r.pen-lostN;if(extra>0&&!drops){const t=extra===1?'a penalty shot':num(extra)+' penalty shots';add(58,97,'pen',{n:cap(t),n2:t})}
 F.sort((a,b)=>b.rank-a.rank);
 let seed=0;for(const q of r.s)seed=(seed*31+Math.round(Math.abs(q[0]*7+q[1]*3)))%9973;
 let named=false;const say=(g,i,v)=>{let l=STORY[g];const has=t=>t.includes('{N}');if(named&&!you){const q=l.filter(t=>!has(t));if(q.length)l=q}
  let a=h*7+p*3+Math.min(i,20)+seed%2;for(const ch of g)a+=ch.charCodeAt(0);let t=l[a%l.length];if(has(t))named=true;
  if(you)t=t.replace('{N} was','{N} were');
  // "you" is lower case unless it opens a sentence
  t=t.replace(/(^|[.!?:] )?\{(\w+)\}/g,(m,b,k)=>(b||'')+(k==='N'?(you?(b!==undefined?'You':'you'):who):k==='It'?cap(v.it):v[k]??''));return cap(t)};
 const pick=[],used=new Set(),groups=new Set();for(const f of F){if(pick.length>=3||f.rank<44&&pick.length>=1||f.uses.some(u=>used.has(u))||groups.has(f.g)||f.g==='gir'&&pick.length>1)continue;pick.push(f);groups.add(f.g);f.uses.forEach(u=>used.add(u))}
 pick.sort((a,b)=>a.i-b.i);const o=pick.map(f=>[f,say(f.g,f.i,f.v)]);let tail='';
 if(done){const v=score(r),d=v-par,pt=['one','three','many','bomb','updown','sandsave'].some(g=>groups.has(g))||!r.putts?'':cap(num(r.putts))+` putt${r.putts===1?'':'s'}. `;
  if(!groups.has('ace'))tail=say(d<0?'good':['par','bogey','dbl'][d]||'big',50,{p:pt,v:num(v),V:cap(num(v)),S:{'-1':'Birdie','-2':'Eagle','-3':'Albatross'}[d]||cap(num(-d))+' under',o:num(d),O:cap(num(d))})}
 else{const n=X.length+r.pen,g=`${num(n)} stroke${n===1?'':'s'}`,q=r.s.at(-1),l=last.lost?lie(h,q):last.lie,w={green:`on the ${th(l.on||0)} green`,fringe:'on the fringe',fairway:l.on?`on the ${th(l.on)} fairway`:'on the fairway',rough:'in the rough',bunker:'in '+sand(l),water:'in the water',trees:'in the trees',tee:'back on the tee'}[l.k];
  tail=l.k==='green'&&!l.on?say('ongreen',50,{g,G:cap(g)}):say('going',50,{g,G:cap(g),l:Math.round(dist(q,G.pin)),w})}
 // keep it short: drop the least interesting sentence first
 const join=()=>[...o.map(x=>x[1]),tail].filter(Boolean).join(' ');while(join().length>300&&o.length>1){let m=0;o.forEach((x,i)=>{if(x[0].rank<o[m][0].rank)m=i});o.splice(m,1)}
 return join()}
