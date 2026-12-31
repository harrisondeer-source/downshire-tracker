// ---- the story of a hole: a few plain sentences per player, built only from what was logged, and only what the map and score table don't already say ----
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
// keep every list at 5, 6, 7 or 9 long: the picker then never gives two players on a hole, or one player on three holes running, the same wording
const STORY={
 ace:['Straight in with {c}, from {d} yards.','{C} from {d} yards, and nobody needed a putter.','In from {d} yards with {c}. Retire now.','One swing of {c} from {d} yards. That is the lot.','{C}, {d} yards, gone. Drinks are expensive tonight.','From {d} yards with {c}, in it went.'],
 holed:['{It} went in from {d} yards.','Holed from {d} yards with {c}, putter untouched.','{D} yards out, and {it} dropped.','{It} disappeared from {d} yards. Lovely stuff.','The putter stayed in the bag: {it} went in from {d} yards.','Finished in style from {d} yards with {c}.'],
 lost:['{It} is still out there somewhere. Back to the same spot for another.','No sign of {it}, so the same shot had to be played again.','{It} was never seen again. Reloaded from the same place.','One ball lighter after {it}, then the same shot again.','{It} was lost {w}, and the next came from the same spot.','A lost ball from {it}, and back to where it started.'],
 lostdrop:['{It} was lost {w}. The drop left {l} in.','No sign of {it}, so a drop {l} yards out.','{It} was not found, and play went on from a drop {l} yards away.','One ball lighter after {it}. Dropped with {l} to go.','{It} vanished {w}, so it was a drop at {l} yards.','A lost ball from {it}, then a drop {l} yards from the pin.'],
 wetdrop:['{It} found the water. Dropped {l} yards out.','{It} went for a swim, and the drop left {l} in.','Water for {it}, then a drop {l} yards from the pin.','A splash from {it}, and a drop with {l} to go.','{It} is at the bottom of the pond. The drop was {l} yards out.','Wet from {it}, then on from a drop {l} yards away.'],
 wet:['{It} found the water, so the same shot came round again.','{It} went for a swim. Reloaded from the same spot.','Water for {it}, then another go from the same place.','A splash from {it}, and back to where it started.','{It} is at the bottom of the pond. Same shot, take two.','Wet from {it}, and played again.'],
 lostN:['{n} balls went missing or wet here.','{n} balls down before this one was finished with.','{n} balls gone. A generous donation to the course.','It cost {m} balls to get round this hole.','{n} balls short of where it started.','{n} balls left behind for somebody to find.'],
 water:['{It} found the water.','{It} went for a swim.','A splash from {it}.','{It} finished wet.','Water for {it}.','{It} got its feet wet.'],
 sandout:['{It} found {b}, but it came out first time{to}.','Sand for {it}, then out in one{to}.','{It} went into {b}, and the escape was clean{to}.','A short visit to {b} after {it}: out at the first go{to}.','{It} rolled up in {b}. One swing and it was gone{to}.','{B} caught {it}, though not for long: out first time{to}.'],
 sandstay:['{It} found {b} and it took {n} shots to get out.','{B} caught {it} and kept it for {n} shots.','{It} went into {b}. {n2} swings later, daylight.','It took {n} shots to escape {b} after {it} went in.','{It} settled into {b}, and leaving took {n} attempts.','{n2} goes to get out of {b}, after {it} dropped in.'],
 sandin:['{It} found {b}, and there is still work to do in there.','{It} went into {b} and is not out yet, despite an attempt.','{B} caught {it} and has not let go.','Still in {b}, where {it} put it.','{It} went into {b}. The first go at leaving did not work.'],
 sandnow:['{It} is sitting in {b}.','{It} found {b}. Rake at the ready.','The next one is out of {b}, courtesy of {it}.','{B} caught {it}. Sand next.','A bunker shot is up next, after {it}.','{It} has found the beach.'],
 sandend:['{It} finished in {b}.','{It} found {b} at the end.','{B} caught {it}.','{It} ended up in {b}.','Last seen in {b}, after {it}.','Sand to finish, thanks to {it}.'],
 other:['{It} finished on the {o}, which is a different hole.','{It} ended up on the {o}. Wrong hole.','{It} paid a visit to the {o}.','Part of this hole was played from the {o}, thanks to {it}.','{It} turned up on the {o}, uninvited.','Hello to anyone on the {o}, where {it} came down.'],
 strike:['{It} was {v}: {b} yards of a planned {a}.','The plan with {it} was {a}. It was {v} and went {b}.','{a} was the plan for {it}, and it was {v}: {b}.','{It} was meant to go {a}. It got {v}, and went {b}.','{V}: {it} went {b} when {a} was wanted.','Planned {a}, {v} {b}. That was {it}.'],
 flier:['{It} was a flier, {x} yards beyond the plan.','{It} jumped: planned {a}, went {b}.','{x} yards more than planned out of {it}.','{It} came out hot, {x} past the planned {a}.','The plan for {it} was {a}. It had other ideas and went {b}.','{It} ran {x} yards past its plan.'],
 plan:['{It} went where it was planned, {g}.','{It} did as it was told, finishing {g}.','Planned {a} with {c}, and it finished {g}.','{It} was called and delivered, {g}.','{It} followed the plan, {g}. Suspicious.','The plan for {it} was {a}, and it finished {g}.'],
 over:['{It} went over the green, {l} yards past the pin.','{It} was too much: over the back, {l} yards from the pin.','{It} flew the target, {l} yards beyond the pin.','Over the back with {it}, {l} yards past the flag.','{It} had too much on it and left {l} coming back.','The green was not long enough for {it}: {l} yards past the pin.'],
 fairoff:['From the fairway, {it} went {o} yards {s} into the {w}.','Nicely placed on the fairway, until {it} went {o} yards {s} into the {w}.','{It} left a good fairway lie for the {w}, {o} yards {s}.','A good fairway lie went begging: {it} finished {o} yards {s} in the {w}.','The hard part was done, then {it} went {o} yards {s} into the {w}.','{It} swapped the fairway for the {w}, {o} yards {s}.'],
 teeoff:['{It} finished {o} yards {s}, in the {w}.','{It} went exploring, {o} yards {s} in the {w}.','{It} was {o} yards {s} of the line, in the {w}.','The {w} got {it}, {o} yards {s} of the line.','{o} yards {s} and into the {w} with {it}.','{It} missed by {o} yards {s} and settled in the {w}.'],
 row:['{It} went {s} again, the {n} running. This one was {o} yards off, in the {w}.','That is the {n} drive in a row to miss {s}, {o} yards this time.','{It} missed {s} by {o} yards, the {n} in a row. A theme is developing.','Another one {s}, {o} yards off line: the {n} drive running.','{o} yards {s} off the tee, and the {n} straight drive to go that way.','The {n} drive running to leak {s}, into the {w} by {o} yards.'],
 fairrow:['The {n} fairway in a row, with {l} left.','{It} found the {n} fairway running and left {l}.','Fairway again, the {n} in a row, {l} yards out.','That is {m} fairways running off the tee, this one leaving {l}.','{It} kept the run going: the {n} straight fairway.','Another fairway, the {n} on the trot, with {l} to go.'],
 wide:['{It} drifted {o} yards {s}, into the {w}.','{It} finished {o} yards {s} in the {w}.','{o} yards {s} with {it}, into the {w}.','{It} missed {s} by {o} yards and found the {w}.','{It} wandered {o} yards {s} into the {w}.','{It} strayed into the {w}, {o} yards {s}.'],
 stub:['{It} went {b} yards, against the usual {u}.','{It} was about {x} yards short of its usual self.','{b} yards from {it}, when {u} is normal.','{It} left {x} yards of its usual distance in the bag.','{u} is the usual for {it}. This one managed {b}.','{It} gave up {x} yards on its normal {u}.'],
 nudge:['{It} only moved it {b} yards, leaving {l}.','Not much came of {it}: {b} yards of a usual {u}.','{It} barely got going, with {l} still left after it.','{It} covered {b} yards. The usual is {u}.','{b} yards was all {it} managed, so {l} remained.','{It} went a short walk, leaving {l}.'],
 long:['{It} went {x} yards past the usual {u}.','A proper one: {it} beat its usual {u} by {x}.','{x} yards longer than normal with {it}.','{It} got hold of one, {x} beyond the usual {u}.','{u} is the usual for {it}. This was {x} more.','{It} found an extra {x} yards from somewhere.'],
 short:['{It} came up {x} yards shy of its usual {u}, leaving {l}.','{It} was {x} yards down on normal and stopped {l} short of the pin.','Not all of {it}: {x} less than usual, and {l} left.','{It} lost {x} yards somewhere, so {l} remained.','{u} is the usual for {it}. It fell {x} short of that.','{It} stopped {l} from the pin, {x} yards down on the usual.'],
 close:['{It} finished about {l} from the pin.','{It} was a beauty, about {l} from the pin.','{It} stopped about {l} away. Very tidy.','About {l} from the pin with {it}. More of those.','{It} was the pick of the shots, {l} from the flag.','{C} from {d} to about {l}. That will do.'],
 near:['Nearest the pin {grp}, about {l} away with {c}.','{It} finished {l} from the flag, the closest {grp}.','Closest {grp} off the tee, {l} from the pin.','{C} to {l}, and nobody in the group got nearer.','Best tee shot {grp}: {l} from the pin.','The nearest {grp}, {l} away, with {c}.'],
 longest:['Longest drive {grp}, by {x}.','{It} was the longest {grp}, {x} clear.','Nobody drove it further here. {X} in it.','First {grp} off the tee for distance, by {x}.','{It} went past the rest of the group, by {x} or more.','Won the long drive {grp} by {x}, leaving {l}.'],
 recover:['{It} went from the {f} to the green.','In trouble in the {f}, then onto the green with {c}.','A fine recovery: {f} to green with {it}.','{It} got out of the {f} and onto the green.','The {f} proved no obstacle to {it}, which found the green.','Rescued by {it}, from the {f} to the green.'],
 escape:['{It} got from the trees back to the fairway.','Out of the trees and onto the fairway with {c}.','A sensible exit: trees to fairway with {it}.','{It} found the way out of the trees, leaving {l}.','Back on the fairway from the trees, {l} yards out, thanks to {it}.','The trees let {it} go, back to the fairway.'],
 tidy:['Fairway, then green with {it}. The tidy way.','{It} found the green from the fairway, {l} from the pin.','No detours: fairway off the tee, green with {it}.','{It} turned a good drive into a {y} putt.','Straight up the middle, then {it} to {l}.','Tee to fairway to green, with {it} finishing {l} away.'],
 updown:['Up and down from {d} yards.','A chip from {d} yards and one putt tidied it up.','Missed the green, then saved it from {d} yards.','{D} yards away {f}, and down in two more.','A neat chip with {c} from {d} yards, and the putt went in.','Got away with missing the green: up and down from {d}.'],
 sandsave:['Out of the sand and straight in with the putt.','Up and down out of the sand.','Bunker, putt, no harm done.','A proper sand save.','The putt went in as well, for a sand save.','Sand to hole in two. Very smart.'],
 bomb:['The first putt went in from about {d} yards.','Holed a putt of about {d} yards.','In from about {d} yards with the putter. Outrageous.','The putter did the heavy lifting, from about {d} yards.','About {d} yards of green, and the first putt dropped.','A long one went in, roughly {d} yards.'],
 threeshort:['It took {n} putts from about {d}. Best not discussed.','About {d} from the pin, and still {n} putts away.','The green did the damage: {n} putts from about {d}.','{N2} putts from only {d} or so.','So close at {d}, yet {n} putts were needed.','From {d} away the putter needed {n} goes.'],
 threelong:['A long way from the pin on the green, about {d}, and it took {n} putts.','The first putt was about {d}, which explains the {n}.','{N2} putts, though the first was from about {d}.','Left a putt of about {d}, and paid for it with {n}.','About {d} to cover on the green, and {n} putts to do it.'],
 lag:['Getting down in two from about {d} yards was good work.','A long first putt, about {d} yards, and only one more after it.','About {d} yards from the pin on the green, and no fuss from there.','Good putting to finish: {d} yards covered in two.','The first putt was about {d} yards and left nothing silly.','Safely down in two from {d} yards.'],
 leave:['{It} found the fairway and left {l}, {r} range.','A good position off the tee: fairway, {l} out.','{It} split it nicely, leaving {l} for {a}.','Fairway with {it}, and {a} distance left at {l}.','{It} set up {l} from the short grass.','In good shape after {it}: on the fairway, {l} to go.'],
 work:['{It} did most of the work, leaving {l}.','The useful one was {it}, down to {l}.','{It} made up the ground, with {l} left after it.','Best of the bunch was {it}, which left {l}.','{It} was the one that got things moving, to {l}.','Progress came from {it}, down to {l} out.'],
 plain:['{It} finished {w}, {l} from the pin.','{L} left after {it}, {w}.','{It} came to rest {w} with {l} to go.','{W}, {l} out, after {it}.','{It} left {l}, {w}.','After {it}, {l} away and {w}.'],
 pen:['A penalty got in there too.','There was a penalty along the way.','A penalty did not help.','That includes a penalty.','And a penalty, for good measure.','Penalty trouble on the way round.'],
 going:['Now {w}, {l} from the pin.','{L} still to go, {w}.','Currently {w}, {l} out.','Next up: {l} to go, from {w2}.','Waiting {w}, with {l} left.','{L} out and {w}.'],
 ongreen:['On the green, about {l} from the pin.','Putter next, from about {l}.','Safely on the green, {l} or so away.','About {l} left, and it is all putting now.','A putt of about {l} is up next.','On the dance floor, about {l} away.']};
const storyMemo=new Map(),playing=()=>[0,1,2,3].filter(p=>!(S.out||[]).includes(p));
// wording changes from round to round: the dice come from the first shot of the round
function storySeed(){for(let h=0;h<18;h++)for(let p=0;p<4;p++){const q=rec(h,p).s[0];if(q)return Math.round(Math.abs((q[2]||q)[0]*7+(q[2]||q)[1]*3))%997}return 0}
function story(h,p){const r=rec(h,p);if(!r.s.length)return r.putts==null?'':'No shots were logged here, only the putts.';
 // anything the words can draw on: this group on this hole, and this player's earlier holes
 const seed=storySeed(),key=JSON.stringify([seed,p,S.out,[0,1,2,3].map(o=>[rec(h,o),(S.bag||{})[o],(S.hcp||{})[o]]),r.s.map((_,i)=>[(S.clb||{})[h+'-'+p+'-'+i],(S.plan||{})[h+'-'+p+'-'+i]]),[...Array(h).keys()].map(o=>rec(o,p).s[0]||0)]),was=storyMemo.get(h+'-'+p);if(was&&was[0]===key)return was[1];
 const t=storyWrite(h,p,r,seed);storyMemo.set(h+'-'+p,[key,t]);return t}
// how many holes running, up to this one, this player's drive did the same thing. Par 3s are passed over
function driveRun(h,p,test){let n=0;for(let o=h;o>=0;o--){if(PAR[o]===3)continue;const q=rec(o,p).s[0];if(!q||q[2]||!test(shot(o,geo(o).tee,q),q,o))break;n++}return n}
function storyWrite(h,p,r,seed){const G=geo(h),par=PAR[h],done=r.putts!=null,F=[],N=['no','one','two','three','four','five','six','seven','eight','nine','ten'],num=n=>N[n]||String(n),cap=s=>s?s[0].toUpperCase()+s.slice(1):s,yd=n=>n<=1?'a yard':n+' yards';
 const th=n=>n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th'),ords=['','second','third','fourth','fifth','sixth','seventh','eighth','ninth','tenth'],B=bag(p),lostN=r.s.filter(q=>q[2]).length;
 // s[i][2] is where a lost ball went; s[i] itself is then the replay spot or the drop
 const X=r.s.map((q,i)=>{const from=i?r.s[i-1]:G.tee,to=q[2]||q,k=h+'-'+p+'-'+i,club=(S.clb||{})[k],v=shot(h,from,to);return{i,k,from,to,lost:!!q[2],drop:!!q[2]&&dist(q,from)>1,rest:Math.round(dist(q,G.pin)),club,d:v.yd,off:v.off,left:Math.round(dist(to,G.pin)),was:Math.round(dist(from,G.pin)),lie:lie(h,to)}});
 X.forEach((x,i)=>{const b=X[i-1];x.start=!i?{k:'tee'}:!b.lost?b.lie:b.drop?lie(h,r.s[i-1]):b.start});
 const last=X.at(-1),side=x=>x.off>0?'right':'left',wood=l=>l.k==='trees'?'trees':'rough',cn=x=>clubName(x.club).toLowerCase(),drops=X.some(x=>x.drop);
 const it=x=>!x.i?(x.club==='D'&&par>3?'the drive':cn(x)?`the ${cn(x)} off the tee`:'the tee shot'):cn(x)?`the ${cn(x)} from ${x.was}`:!lostN&&!r.pen&&ords[x.i]?`the ${ords[x.i]} shot`:`the shot from ${yd(x.was)}`;
 const an=n=>/^(8|11|18|[aeiou])/i.test(n)?'an '+n:'a '+n,suits=d=>{const l=B.filter(c=>c.id!=='D');return l.length?l.reduce((a,c)=>Math.abs(c.yd-d)<Math.abs(a.yd-d)?c:a).name.toLowerCase():''};
 const where=l=>({green:`on the ${th(l.on||0)} green`,fringe:'on the fringe',fairway:l.on?`on the ${th(l.on)} fairway`:'on the fairway',rough:'in the rough',bunker:'in '+sand(l),water:'in the water',trees:'in the trees',tee:'back at the tee'})[l.k];
 const add=(rank,i,g,v={},uses=[i])=>F.push({rank,i,g,v:{...(X[i]?{it:it(X[i]),c:cn(X[i])?'the '+cn(X[i]):'a good one'}:{}),...v},uses});
 const sand=l=>l.on?`a bunker on the ${th(l.on)}`:'a bunker',holedOut=done&&r.putts===0&&!last.lost,isGreen=l=>l.k==='green'&&!l.on;
 if(holedOut){if(X.length===1&&!r.pen)add(100,0,'ace',{d:last.was});else if(!isGreen(last.start))add(98,last.i,'holed',{d:last.was,D:String(last.was)})}
 if(lostN>1)add(97,X.findIndex(x=>x.lost),'lostN',{n:cap(num(lostN)),m:num(lostN)},X.filter(x=>x.lost).map(x=>x.i));
 const past=x=>{const u=[G.pin[0]-x.from[0],G.pin[1]-x.from[1]],n=Math.hypot(...u)||1,al=q=>((q[0]-x.from[0])*u[0]+(q[1]-x.from[1])*u[1])/n,ac=Math.abs((x.to[0]-x.from[0])*u[1]-(x.to[1]-x.from[1])*u[0])/n;return x.was>=25&&al(x.to)>Math.max(...G.green.map(al))&&ac<20&&x.left<70};
 // the group on this hole, once everyone playing has hit from the tee
 const T=playing().map(o=>{const q=rec(h,o).s[0];return q&&{o,q,d:dist(G.tee,q),l:dist(q,G.pin)}}),all=T.length>1&&T.every(Boolean)&&T.some(t=>t.o===p),good=all?T.filter(t=>!t.q[2]):[],me=good.find(t=>t.o===p),grp='of the '+num(T.length);
 for(const x of X){const i=x.i,L=x.lie;if(holedOut&&x===last)continue;
  if(x.lost){if(lostN===1)add(95,i,(L.k==='water'?'wet':'lost')+(x.drop?'drop':''),{l:x.rest,w:L.k==='trees'?'in the trees':L.k==='rough'?'in the rough':'somewhere'});continue}
  const c=cmp(x.k),s=c&&strike(x.k),usual=x.club?(B.find(b=>b.id===x.club)||{}).yd:0,rough=L.k==='rough'||L.k==='trees';
  if(L.k==='water')add(88,i,'water');
  else if(L.k==='bunker'&&x.start.k!=='bunker'){let j=i+1;while(j<X.length&&!X[j].lost&&X[j].lie.k==='bunker'&&dist(X[j].to,x.to)<45)j++;const out=X[j],n=j-i,uses=[];for(let k=i;k<=Math.min(j,X.length-1);k++)uses.push(k);
   if(out&&!out.lost&&!(holedOut&&out===last)){if(n===1)add(85,i,'sandout',{b:sand(L),to:isGreen(out.lie)?` and finished ${yd(out.left)} from the pin`:out.lie.k==='fairway'&&!out.lie.on?', back to the fairway':''},uses);else add(92,i,'sandstay',{b:sand(L),n:num(n),n2:cap(num(n))},uses)}
   else if(out||done)add(85,i,'sandend',{b:sand(L)});else if(n===1)add(85,i,'sandnow',{b:sand(L)},uses);else add(90,i,'sandin',{b:sand(L)},uses)}
  else if(L.on)add(86,i,'other',{o:th(L.on)+' '+L.k});
  const sv={top:'topped',duff:'duffed',chunk:'chunked',thin:'thinned'};
  if(s&&sv[s.kind]&&Math.abs(c.plan-c.act)>8)add({top:84,duff:83,chunk:79,thin:64}[s.kind],i,'strike',{a:c.plan,b:c.act,v:sv[s.kind],V:cap(sv[s.kind])});
  else if(s&&s.kind==='flier'&&c.act-c.plan>8)add(57,i,'flier',{a:c.plan,b:c.act,x:c.act-c.plan});
  else if(c&&c.gap<=Math.max(6,c.plan*.05)&&c.plan>=30)add(62,i,'plan',{a:c.plan,g:c.gap<1?'right on the spot':`within ${yd(c.gap)} of the spot`});
  if(['rough','trees','fringe'].includes(L.k)&&!L.on&&past(x))add(78,i,'over',{l:x.left});
  if(rough){const o=Math.abs(x.off),v={o,s:side(x),w:wood(L)};
   if(x.start.k==='fairway'&&!x.start.on&&o>=20)add(74+Math.min(6,o/12)+(L.k==='trees'?2:0),i,'fairoff',v);
   else if(!i){const run=par>3&&o>=12?driveRun(h,p,q=>Math.abs(q.off)>=12&&side(q)===v.s):0;if(run>=3)add(81,i,'row',{...v,n:ords[run-1]||th(run)});else if(o>=25)add(66+Math.min(8,o/12),i,'teeoff',v)}
   else if(o>=28)add(60+Math.min(6,o/15),i,'wide',v)}
  if(!c&&usual){if(!i&&par>3&&x.d<usual*.5)add(76,i,'stub',{b:x.d,u:usual,x:usual-x.d});else if(i&&x.was>70&&x.d<.35*Math.min(usual,x.was))add(63,i,'nudge',{b:x.d,u:usual,l:x.left});
   else if((i||par>3)&&x.was>usual&&x.d<usual*.8&&usual-x.d>=12)add(47,i,'short',{u:usual,x:usual-x.d,l:x.left})}
  if(usual&&x.d>=usual*1.12&&x.d-usual>=12&&!rough&&(i||par>3))add(i?56:65,i,'long',{x:x.d-usual,u:usual});
  if(isGreen(L)){
   if(x.was>=40&&x.left<=9)add(x.left<=3?82:x.left<=5?77:58,i,'close',{l:yd(x.left),d:x.was});
   if((x.start.k==='trees'||x.start.k==='rough')&&x.was>=50&&!x.start.on)add(70,i,'recover',{f:x.start.k});
   else if(i===1&&par>3&&x.start.k==='fairway'&&!x.start.on)add(50,i,'tidy',{l:yd(x.left),y:x.left<=1?'one-yard':x.left+'-yard'},[0,1])}
  if(L.k==='fairway'&&!L.on){if(x.start.k==='trees'&&!x.start.on)add(59,i,'escape',{l:x.left});
   if(!i&&par>3){const run=driveRun(h,p,(q,b,o)=>geo(o).fws.some(f=>lieNear(f,b,1)));if(run>=3)add(61,i,'fairrow',{n:ords[run-1]||th(run),m:num(run),l:x.left});else if(x.left<=Math.max(...B.filter(c=>c.id!=='D').map(c=>c.yd),0)+8)add(36,i,'leave',{l:x.left,r:suits(x.left),a:an(suits(x.left))})}}
  if(i&&x.was>=120&&x.was-x.left>=.45*x.was&&!L.on&&L.k!=='water'&&L.k!=='bunker')add(34+(x.was-x.left)/x.was,i,'work',{l:x.left});
  if(where(L)&&!L.on)add(isGreen(L)?16:i?10:14,i,'plain',{l:yd(x.left),L:cap(yd(x.left)),w:isGreen(L)?'on the green':where(L),W:cap(isGreen(L)?'on the green':where(L))})}
 if(me&&par>3){const o=Math.max(...good.filter(t=>t!==me).map(t=>t.d),0),x=Math.round(me.d-o);if(o&&x>=5)add(x>=25?73:67,0,'longest',{grp,x:yd(x),X:cap(yd(x)),l:X[0].left})}
 if(me&&par===3&&isGreen(X[0].lie)&&good.every(t=>t===me||t.l>me.l+1))add(83,0,'near',{grp,l:yd(X[0].left)});
 if(done){const P=r.putts,on=isGreen(last.lie)&&!last.lost,chip=on&&last.i>0&&last.was<=30&&!last.start.on&&last.start.k!=='green';
  if(P===1&&on&&last.left>=8)add(84,99,'bomb',{d:last.left});
  else if(P===1&&chip)add(...(last.start.k==='bunker'?[81,99,'sandsave',{d:last.was,l:yd(last.left)}]:[82.5,99,'updown',{d:last.was,D:String(last.was),c:cn(last)?'the '+cn(last):'a wedge',f:where(last.start)||'in the rough'}]));
  else if(P>=3&&on&&last.left>0)add(last.left<=5?80+P:P>3?79:54,99,last.left<=9?'threeshort':'threelong',{n:num(P),N2:cap(num(P)),d:yd(last.left)});
  else if(P===2&&on&&last.left>=14)add(53,99,'lag',{d:last.left})}
 // a drop can cost one or two, so only mention extra penalties when nothing was dropped
 if(r.pen-lostN===1&&!drops)add(48,97,'pen');
 F.sort((a,b)=>b.rank-a.rank);
 const say=(g,v)=>{const l=STORY[g];let a=seed+p+4*h;if(!['strike'].includes(g))for(const ch of g)a+=ch.charCodeAt(0);
  let t=l[a%l.length];if(T.length===2&&(g==='near'||g==='longest'))for(const[x,y]of[['ongest','onger'],['losest','loser'],['earest','earer'],['Best','Better']])t=t.replace(x,y);
  return cap(t.replace(/\{(\w+)\}/g,(m,k)=>k==='It'?cap(v.it):k==='C'?cap(v.c):k==='B'?cap(v.b):v[k]??''))};
 const pick=[],used=new Set(),groups=new Set();for(const f of F){if(pick.length>=3||f.rank<44&&pick.length>=2||f.rank<20&&pick.length>=1||f.uses.some(u=>used.has(u))||groups.has(f.g))continue;
  // the last shot and the putting often tell the same distance: say it once
  if(f.i===last.i&&['close','tidy','plain','work'].includes(f.g)&&['threeshort','threelong','bomb','lag','updown'].some(g=>groups.has(g)))continue;
  // one club-against-its-usual remark, and one plain progress remark, is enough
  const kin={long:'u',short:'u',stub:'u',nudge:'u',leave:'w',work:'w',plain:'w'}[f.g];if(kin&&groups.has(kin))continue;if(kin)groups.add(kin);pick.push(f);groups.add(f.g);f.uses.forEach(u=>used.add(u))}
 pick.sort((a,b)=>a.i-b.i);const o=pick.map(f=>[f,say(f.g,f.v)]);let tail='';
 if(!done){const q=r.s.at(-1),l=last.lost?lie(h,q):last.lie,n=yd(Math.round(dist(q,G.pin)));
  // skip it when the last sentence already says where the ball is
  if(isGreen(l))tail=say('ongreen',{l:n});else if(!pick.some(f=>f.i===last.i&&['sandnow','sandin','sandend','plain','leave','over','fairrow','work','lostdrop','wetdrop','nudge','short','escape'].includes(f.g)))tail=say('going',{l:n,L:cap(n),w:where(l),w2:where(l).replace(/^(in|on|back at) /,'')});
  if(isGreen(l))for(let i=o.length;i--;)if(o[i][0].i===last.i&&['close','plain','tidy','near','work'].includes(o[i][0].g)){if(o.length>1||o[i][0].g==='plain'||o[i][0].g==='work')o.splice(i,1);else tail='';}}
 // keep it short: drop the least interesting sentence first
 const join=()=>[...o.map(x=>x[1]),tail].filter(Boolean).join(' ');while(join().length>275&&o.length>1){let m=0;o.forEach((x,i)=>{if(x[0].rank<o[m][0].rank)m=i});o.splice(m,1)}
 return join()}
