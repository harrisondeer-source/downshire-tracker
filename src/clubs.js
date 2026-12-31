// ---- clubs: which one a shot needs, the wheel on the right, and confirming what was hit ----
// Shot Scope's published men's averages (total yards) at handicap 0, 5, 10, 15, 20 and 25
const HCP=[0,5,10,15,20,25],CLUBS=[['D','Driver','#f6a5a5',[285,261,259,236,225,204]],['3W','3 wood','#f9c49a',[261,234,227,215,195,178]],['Hy','Hybrid','#f8e29a',[237,216,214,197,180,162]],['4i','4 iron','#ebeb9c',[223,201,199,186,169,151]],['5i','5 iron','#d5ec9f',[200,183,187,169,162,143]],['6i','6 iron','#a9e3a6',[185,172,171,162,151,137]],['7i','7 iron','#9fe5cb',[178,164,161,154,146,132]],['8i','8 iron','#a0dcee',[166,153,150,146,138,122]],['9i','9 iron','#a6c1f4',[155,139,140,136,129,108]],['PW','Pitching wedge','#bdb0f3',[141,126,127,121,108,90]],['GW','Gap wedge','#d9b0ef',[126,109,110,104,94,79]],['SW','Sand wedge','#f3b0dc',[105,86,98,84,85,80]],['LW','Lob wedge','#f5bcc4',[86,71,79,75,78,49]]].map(([id,name,col,t])=>({id,name,col,t:t.map((_,i)=>Math.min(...t.slice(0,i+1)))}));
// handicap to yards: straight between the published points, easing down beyond 25 (an estimate), and wedges kept apart
const hcpOf=p=>{const h=(S.hcp||{})[p];return Number.isFinite(h)?h:24};
function typical(id,h){const t=CLUBS.find(c=>c.id===id).t,k=Math.max(0,Math.min(25,h)),i=Math.min(4,Math.floor(k/5));let y=(t[i]+(t[i+1]-t[i])*(k/5-i))*(1-Math.max(0,Math.min(54,h)-25)*.006);
 if(id==='SW')y=Math.min(y,typical('GW',h)-8);if(id==='LW')y=Math.min(y,typical('SW',h)-10);return Math.round(y)}
// a 4 iron starts in the bag only below 15
const defYd=(p,id)=>id==='4i'&&hcpOf(p)>=15?0:typical(id,hcpOf(p));
const clubName=id=>(CLUBS.find(c=>c.id===id)||{}).name||'';
const bag=p=>{const b=(S.bag||{})[p]||{};return CLUBS.map(c=>({...c,yd:b[c.id]??defYd(p,c.id)})).filter(c=>c.yd>0).sort((a,b)=>b.yd-a.yd)};
const club={pick:null,aim:null,ask:null,touch:0,key:''};
const onTee=()=>!rec().s.length;
// nearest club to a distance; the driver only comes out on the tee
function clubFor(d,p=S.p,tee=onTee()){const b=bag(p).filter(c=>tee||c.id!=='D');return(b.length?b:bag(p)).reduce((a,c)=>Math.abs(c.yd-d)<Math.abs(a.yd-d)?c:a).id}
// off the tee: driver on a par 4 or 5 (or the longest club carried), and on a par 3 whatever that player needs to reach the pin
function teeClub(h,p){const b=bag(p);return PAR[h]>3?(b.find(c=>c.id==='D')||b[0]).id:clubFor(dist(geo(h).tee,geo(h).pin),p,true)}
// away from the tee: nearest club to how far it went, unless it came up far too short of what was needed. Then it was the club for the job, badly hit
function hitClub(d,from,h,p){const c=clubFor(dist(from,geo(h).pin),p,false),y=(bag(p).find(x=>x.id===c)||{}).yd||0;return y>60&&d<.6*Math.min(y,dist(from,geo(h).pin))?c:clubFor(d,p,false)}
const shotKey=()=>S.h+'-'+S.p+'-'+rec().s.length;
function clubNow(){if(club.key!==shotKey()){club.key=shotKey();club.pick=null}
 if(club.ask)return(S.clb||{})[club.ask]||clubFor(100);
 const pl=planNow();if(!club.pick&&!live.tri&&pl&&pl.c)return pl.c;if(!club.pick&&!live.tri&&onTee())return teeClub(S.h,S.p);if(!club.pick&&!live.tri&&live.aim)return hitClub(dist(ballAt(),live.aim),ballAt(),S.h,S.p);return club.pick||clubFor(live.tri?dist(ballAt(),triPoint()):dist(ballAt(),geo(S.h).pin))}
const bandsOn=()=>!club.ask&&!live.drop&&rec().putts==null;
// called by commit(): remember the club, then ask
function logClub(h,p,i,d){const k=h+'-'+p+'-'+i;(S.clb=S.clb||{})[k]=club.key===k&&club.pick?club.pick:((S.plan||{})[k]||{}).c||(i?hitClub(d,rec(h,p).s[i-1],h,p):teeClub(h,p));club.ask=k;club.pick=null;club.touch=0;club.show=Date.now()+2700}
// planned against actual: along the planned line, then across it
function cmp(k){const pl=(S.plan||{})[k];if(!pl)return null;const x=spot(k);if(!x.q)return null;const q=x.q[2]||x.q,f=x.from,u=[pl.q[0]-f[0],pl.q[1]-f[1]],n=Math.hypot(...u)||1,v=[q[0]-f[0],q[1]-f[1]];
 return{plan:Math.round(n),act:Math.round(Math.hypot(...v)),along:Math.round((v[0]*u[0]+v[1]*u[1])/n-n),side:Math.round((u[0]*v[1]-u[1]*v[0])/n),gap:Math.round(dist(q,pl.q)),c:pl.c}}
// what sort of strike turns the plan into what happened. The dice are seeded by the two spots, so every phone sees the same shot but no two shots match
const dice=(...n)=>{let x=1;for(const v of n)if(Number.isFinite(v))x=(x*31+Math.round((v+5000)*10))%2147483647;x=x%2147483646+1;return()=>(x=x*16807%2147483647)/2147483647};
function strike(k){const c=cmp(k);if(!c||c.plan<5)return null;const x=spot(k),q=x.q[2]||x.q,pl=S.plan[k].q,rnd=dice(...x.from,...q,...pl),m=(a,b)=>a+(b-a)*rnd(),r=(c.plan+c.along)/c.plan,off=c.act-c.plan,close=Math.abs(off)<Math.max(6,c.plan*.07);
 // angle between where it was aimed and where it went, + right
 let turn=Math.atan2(c.side,Math.max(1,c.plan+c.along));turn=Math.max(-1.1,Math.min(1.1,turn));
 const kind=close?'pure':r<.27?(rnd()<.75?'top':'duff'):r<.5?(rnd()<.55?'duff':'top'):r<.8?(rnd()<.8?'chunk':'top'):off<0?(rnd()<.7?'heavy':'toe'):r>1.07?(rnd()<.75||r>1.3?'thin':'flier'):'pure';
 const F={pure:{},heavy:{h:m(.2,.27),carry:m(.96,.99)},toe:{h:m(.13,.18),carry:m(.85,.92)},chunk:{h:m(.15,.25),carry:m(.86,.97)},duff:{h:m(.05,.12),carry:m(.45,.7)},top:{h:m(.008,.03),carry:m(.3,.5),hops:Math.round(m(4,8))},thin:{h:m(.05,.09),carry:m(.6,.76)},flier:{h:m(.17,.22),carry:m(.82,.88)}}[kind];
 // some of a miss starts off line, the rest bends there. Topped shots hardly curve
 const bend=m(.55,1)*(kind==='top'||kind==='duff'?.35:1),veer=-Math.tan(Math.max(-.28,Math.min(.28,turn*bend)))+m(-.035,.035),deg=Math.abs(turn)*57.3;
 return{kind,shape:{...F,veer,late:m(1.9,2.6),seed:rnd()},side:deg<4||Math.abs(c.side)<5?'':(turn>0?(bend>.78&&deg>9?'sliced it':bend>.78?'leaked right':'pushed it'):(bend>.78&&deg>9?'hooked it':bend>.78?'turned left':'pulled it')),
  word:{pure:'',heavy:'A touch heavy',toe:'Out of the toe',chunk:'Chunked it',duff:'Duffed it',top:'Topped it',thin:'Thinned it',flier:'Caught a flier'}[kind]}}
function cmpText(k){const c=cmp(k);if(!c)return'';const a=[],t=strike(k);if(Math.abs(c.along)>2)a.push(Math.abs(c.along)+(c.along>0?' long':' short'));if(Math.abs(c.side)>2)a.push(Math.abs(c.side)+(c.side>0?' right':' left'));
 let w=t?[t.word,t.side].filter(Boolean).join(' and '):'';if(w)w=w[0].toUpperCase()+w.slice(1)+'. ';return`${w}Plan ${c.plan}, hit ${c.act}: ${a.length?a.join(', '):'spot on'}`}
// leaving the page with the bar open still keeps a GPS choice
addEventListener('pagehide',()=>{if(club.ask)askDone()});
function askDone(){const k=club.ask;if(k&&S.useG&&CANGPS&&club.gps!==k){const x=spot(k);if(x.q&&!x.q[2]&&x.r.putts==null)(S.gw=S.gw||{})[k]=1}save();club.ask=null;wheel();if(G3&&G3.busy&&!G3.busy()&&G3.refresh())G3.draw()}
function wheel(){const el=$('wheel'),off=!G3||live.drop||(G3.isFree&&G3.isFree())||rec().putts!=null&&!club.ask;el.hidden=!!off;const hold=club.ask?(club.show||0)-Date.now():0;$('ask').hidden=!club.ask||!!off||hold>0;if(hold>0&&!club.tm)club.tm=setTimeout(()=>{club.tm=0;wheel()},hold+20);if(off)return;
 const p=club.ask?+club.ask.split('-')[1]:S.p,b=bag(p),id=clubNow();let s=Math.max(0,b.findIndex(c=>c.id===id));club.at=s;
 const av=roundAvg(p,id),key=[p,id,av&&av.avg+'/'+av.n,club.pick,club.ask,club.ask?cmpText(club.ask):'',b.map(c=>c.id+c.yd)].join();if(el.dataset.k===key)return;el.dataset.k=key;
 el.innerHTML='<svg viewBox="0 0 84 220" aria-hidden="true"><circle cx="112" cy="110" r="108" fill="#000" fill-opacity=".55"/>'+b.map((c,i)=>{const a=(i-s)*19*Math.PI/180;if(Math.abs(i-s)>4)return'';const x=112-84*Math.cos(a),y=110+84*Math.sin(a)*1.12,on=i===s;return`<circle cx="${x}" cy="${y}" r="${on?21:13}" fill="${c.col}" fill-opacity="${on?1:.85-.12*Math.abs(i-s)}"${on?` stroke="#fff" stroke-width="${club.pick?4:2}"`:''}/><text x="${x}" y="${y+(on?1:4)}" text-anchor="middle" font-size="${on?16:11}" font-weight="800" fill="#10231a">${c.id}</text>${on?`<text x="${x}" y="${y+13}" text-anchor="middle" font-size="10" font-weight="700" fill="#10231a">${c.yd}</text>`:''}`}).join('')+(b[s]?(()=>{const y=b[s].yd,t=b[s].id+(av?' avg '+av.avg:': no avg yet'),w=t.length*7.2+14;return`<g transform="translate(${80-w} -22)"><rect width="${w}" height="24" rx="12" fill="#000c"/><text x="${w/2}" y="16.5" text-anchor="middle" font-size="13" font-weight="800" fill="${!av?'#cfd8cf':av.avg<y-5?'#ffd27a':'#9fe5b0'}">${t}</text></g>`})():'')+'</svg>';
 el.setAttribute('aria-valuetext',clubName(id));
 if(club.ask){const who=S.n[p];$('askt').textContent=who+' · '+clubName(id);const sn=(S.sty||{})[club.ask],ct=cmp(club.ask)?cmpText(club.ask):sn&&sn!=='Auto'?sn:'';const soon=(club.show||0)-Date.now();$('askcmp').textContent=ct;$('askcmp').hidden=!ct||soon>0;if(soon>0)setTimeout(()=>{if(club.ask)$('askcmp').hidden=!$('askcmp').textContent},soon);askSpot();}}
function setClub(id){if(club.ask){(S.clb=S.clb||{})[club.ask]=id;save()}else{clubNow();if(live.tri)planClub(id);club.pick=id;club.touch=Date.now();clearTimeout(club.t);club.t=setTimeout(()=>{if(G3&&!live.aim)G3.draw()},3600)}wheel();if(G3&&!live.aim){if(live.tri)G3.refresh();G3.draw()}}
{const el=$('wheel');let id=null,y=0,at=0,moved=false;
 const b=()=>bag(club.ask?+club.ask.split('-')[1]:S.p),go2=i=>{const l=b(),c=l[Math.max(0,Math.min(l.length-1,i))];if(c&&c.id!==clubNow())setClub(c.id)};
 el.onpointerdown=e=>{id=e.pointerId;el.setPointerCapture(id);y=e.clientY;at=club.at||0;moved=false;if(!club.ask){club.touch=Date.now();if(G3)G3.draw()}};
 el.onpointermove=e=>{if(e.pointerId!==id)return;const n=Math.round((y-e.clientY)/24);if(n)moved=true;if(moved)go2(at+n)};
 el.onpointerup=e=>{if(e.pointerId!==id)return;id=null;if(!moved){const r=el.getBoundingClientRect();const n=Math.round((e.clientY-r.top-r.height/2)/(r.height/7.6));if(n)go2(at+n);else if(!club.ask&&club.pick&&!live.tri){club.pick=null;wheel();if(G3)G3.draw()}}};
 el.onpointercancel=()=>id=null;
 el.onkeydown=e=>{const d={ArrowUp:-1,ArrowDown:1}[e.key];if(d){e.preventDefault();go2((club.at||0)+d)}};
 $('askok').onclick=logShot}
