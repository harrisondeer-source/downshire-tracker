// ---- report picture: one hole from above, tee at the bottom, everyone's shots as straight lines ----
const holeMap=(()=>{
 const W=370,MAXH=520,n1=v=>+v.toFixed(1),esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
 // thin out points closer than a pixel: the shapes come as smooth curves with far more points than a small picture needs
 const thin=(l,T,gap)=>{const o=[];for(const p of l){const q=T(p),z=o.at(-1);if(!z||Math.abs(q[0]-z[0])+Math.abs(q[1]-z[1])>gap)o.push([n1(q[0]),n1(q[1])])}return o};
 const shape=(l,T,g=2.2)=>{const o=thin(l,T,g);return o.length>2?'M'+o.map(p=>p.join(' ')).join('L')+'Z':''},line=(l,T,g=2.5)=>{const o=thin(l,T,g);return o.length>1?'M'+o.map(p=>p.join(' ')).join('L'):''};
 const seen=(l,T,w,h,m=12)=>{let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const p of l){const q=T(p);a=Math.min(a,q[0]);b=Math.min(b,q[1]);c=Math.max(c,q[0]);d=Math.max(d,q[1])}return c>-m&&a<w+m&&d>-m&&b<h+m};
 // the ground: neighbours first and faded, then this hole. T turns map yards into pixels, k is pixels per yard
 function ground(h,T,k,w,ht,id){const G=geo(h),near=[];for(let o=0;o<18;o++)if(o!==h&&seen([...geo(o).line,...geo(o).green],T,w,ht,40*k))near.push(geo(o));
  const fill=(ls,c,x='',g)=>{const d=ls.filter(l=>seen(l,T,w,ht)).map(l=>shape(l,T,g)).join('');return d?`<path d="${d}" fill="${c}" ${x}/>`:''},stroke=(ps,c,f,x='')=>{let s='';const by={};for(const p of ps)if(seen(p.pts,T,w,ht)){const v=n1(Math.max(1.2,f(p)*k));by[v]=(by[v]||'')+line(p.pts,T)}for(const v in by)s+=`<path d="${by[v]}" fill="none" stroke="${c}" stroke-width="${v}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;return s};
  const layer=(L,own)=>{const a=f=>L.flatMap(f);return stroke(a(g=>g.ditches),'#55767a',()=>2.2)+fill(a(g=>g.fws),own?'#7fae4b':'#6b9544',own?'stroke="#5f8c38" stroke-width="1.5"':'')+(own?fill(a(g=>g.fws),`url(#${id}m)`):'')+fill(a(g=>g.water),'#5d94a8','stroke="#47717f" stroke-width="1.5"')+stroke(a(g=>g.paths),'#c8b195',p=>p.w*.75)
   +(own?fill(a(g=>g.tees.map(([x,z,tw,l])=>{const c=Math.cos(g.ang),s=Math.sin(g.ang);return[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[x+c*i*tw/2-s*j*l/2,z+s*i*tw/2+c*j*l/2])})),'#93c35c','stroke="#5f8c38" stroke-width="1"',0):'')
   +fill(L.map(g=>g.green),own?'#a6d870':'#86b656',own?'stroke="#d9efb4" stroke-width="1.6"':'')+fill(a(g=>g.bunk),own?'#f0dcae':'#d9c79c',own?'stroke="#bfa673" stroke-width="1"':'',1)};
  let s=`<rect width="${w}" height="${n1(ht)}" fill="#54803a"/>`+(near.length?`<g opacity=".62">${layer(near,false)}</g>`:'');s+=layer([G],true);
  // trees are round-capped dots in three sizes, so hundreds fit in a few short paths
  const b=[[],[],[]],took=new Set(),keep=p=>!inside(p,G.green)&&edged(p,G.green)>3&&!G.fws.some(f=>inside(p,f))&&!G.bunk.some(f=>inside(p,f))&&dist(p,G.tee)>7;
  for(const g of[G,...near])for(const t of g.trees){if(t[2]==='f'||t[2]==='s')continue;const q=T(t);if(q[0]<-8||q[0]>w+8||q[1]<-8||q[1]>ht+8)continue;const cell=Math.round(q[0]/Math.max(6,5*k))+','+Math.round(q[1]/Math.max(6,5*k));if(took.has(cell)||g!==G&&!keep(t))continue;took.add(cell);b[t[3]<12?0:t[3]<18?1:2].push(q)}
  // drawn once, then reused for the shadow and the highlight
  const kind=b.map((l,i)=>[i,l]).filter(q=>q[1].length),wide=(i,m)=>n1(Math.max(3,[6,9,12][i]*k*m)),use=(dx,dy,m,c,o)=>kind.map(([i])=>`<use href="#${id}t${i}" x="${n1(dx)}" y="${n1(dy)}" stroke="${c}" stroke-width="${wide(i,m)}"${o?` opacity="${o}"`:''}/>`).join('');
  return s+`<defs>${kind.map(([i,l])=>`<path id="${id}t${i}" d="${l.map(q=>`M${Math.round(q[0])} ${Math.round(q[1])}h0`).join('')}" stroke-linecap="round" fill="none"/>`).join('')}</defs>`+use(1.6+k,2+k,1,'#1d3315',.35)+use(0,0,1,'#2f5a2a')+use(-.8*k-.4,-.9*k-.4,.5,'#4b7d3a',.85)}
 const flag=(x,y,z)=>`<path d="M${n1(x)} ${n1(y)}v${-z}" stroke="#fff" stroke-width="1.8"/><path d="M${n1(x)} ${n1(y-z)}l${n1(z*.62)} ${n1(z*.22)}l${n1(-z*.62)} ${n1(z*.24)}z" fill="#e4483b" stroke="#7c1d15" stroke-width=".6"/><circle cx="${n1(x)}" cy="${n1(y)}" r="1.8" fill="#10231a"/>`;
 const txt=(x,y,t,z,c='#fff')=>`<text x="${n1(x)}" y="${n1(y)}" font-size="${z}" font-weight="700" text-anchor="middle" fill="${c}" stroke="#10231a" stroke-width="2.6" stroke-linejoin="round" paint-order="stroke">${t}</text>`;
 const ball=(x,y,p,n,r=7.5)=>`<circle cx="${n1(x)}" cy="${n1(y)}" r="${r}" fill="${COL[p]}" stroke="#10231a" stroke-width="1.6"/>`+(n?`<text x="${n1(x)}" y="${n1(y+r*.46)}" font-size="${n1(r*1.35)}" font-weight="800" text-anchor="middle" fill="#10231a">${n}</text>`:'');
 // push numbered balls apart until none overlap; a hair line ties a moved one to its real spot
 function spread(l,r,w,h,fixed){for(let it=0;it<70;it++){let mv=0;for(let i=0;i<l.length;i++){for(let j=i+1;j<l.length;j++){const a=l[i],b=l[j];let dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);if(d>=2*r+1)continue;if(d<.01){dx=Math.cos(i*2.4+j);dy=Math.sin(i*2.4+j);d=1}const m=(2*r+1.4-Math.min(d,2*r))/2;a.x-=dx/d*m;a.y-=dy/d*m;b.x+=dx/d*m;b.y+=dy/d*m;mv=1}
   for(const f of fixed){const a=l[i];let dx=a.x-f[0],dy=a.y-f[1],d=Math.hypot(dx,dy);if(d<r+f[2]){if(d<.01){dx=1;dy=0;d=1}a.x+=dx/d*(r+f[2]-d+.5);a.y+=dy/d*(r+f[2]-d+.5);mv=1}}
   l[i].x=Math.max(r+1,Math.min(w-r-1,l[i].x));l[i].y=Math.max(r+1,Math.min(h-r-1,l[i].y))}if(!mv)break}}
 const numbered=(l,r,w,h,fixed)=>{spread(l,r,w,h,fixed);return l.map(q=>Math.hypot(q.x-q.tx,q.y-q.ty)>2.5?`<path d="M${n1(q.x)} ${n1(q.y)}L${n1(q.tx)} ${n1(q.ty)}" stroke="#10231a" stroke-width="1.4"/><circle cx="${n1(q.tx)}" cy="${n1(q.ty)}" r="2.4" fill="${COL[q.p]}" stroke="#10231a" stroke-width="1"/>`:'').join('')+l.map(q=>ball(q.x,q.y,q.p,q.n,r)).join('')};
 const crosses=(a,b,x0,y0,x1,y1)=>{for(let t=0;t<=1;t+=.02){const x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t;if(x>x0&&x<x1&&y>y0&&y<y1)return true}return false};
 return function(h){const G=geo(h),id='hm'+h,shots=[];
  for(let p=0;p<4;p++){let a=G.tee;rec(h,p).s.forEach((s,i)=>{const lost=s[2];shots.push({p,n:i+1,a,b:lost||[s[0],s[1]],lost:!!lost});a=[s[0],s[1]]})}
  // turn the hole so it plays up the page
  const t=Math.atan2(G.pin[1]-G.tee[1],G.pin[0]-G.tee[0]),ca=Math.cos(-Math.PI/2-t),sa=Math.sin(-Math.PI/2-t),rot=p=>[p[0]*ca-p[1]*sa,p[0]*sa+p[1]*ca];
  let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;const grow=(p,m)=>{const q=rot(p);x0=Math.min(x0,q[0]-m);x1=Math.max(x1,q[0]+m);y0=Math.min(y0,q[1]-m);y1=Math.max(y1,q[1]+m)};
  G.line.forEach(p=>grow(p,16));G.green.forEach(p=>grow(p,20));G.bunk.forEach(b=>b.forEach(p=>dist(p,G.pin)<45&&grow(p,5)));shots.forEach(s=>grow(s.b,12));
  if(x1-x0<95){const c=(x0+x1)/2;x0=c-47.5;x1=c+47.5}
  const k=Math.min(W/(x1-x0),MAXH/(y1-y0)),H=Math.max(300,Math.round((y1-y0)*k)),ox=(W-(x0+x1)*k)/2,oy=(H-(y0+y1)*k)/2,T=p=>{const q=rot(p);return[q[0]*k+ox,q[1]*k+oy]};
  const names=[...new Set(shots.map(s=>S.n[s.p]))],pin=T(G.pin),tee=T(G.tee),used=[],free=(x,y,w,z)=>x-w>2&&x+w<W-2&&y-z>2&&y<H-2&&!used.some(u=>Math.abs(u[0]-x)<u[2]+w&&Math.abs(u[1]-(y-z/2))<u[3]+z/2);
  const defs=(i,kk)=>{const z=n1(Math.max(9,11*kk));return`<pattern id="${i}m" width="${z*2}" height="${z*2}" patternUnits="userSpaceOnUse"><rect width="${z*2}" height="${z}" fill="#fff" opacity=".1"/></pattern>`};
  let s=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Hole ${h+1} from above${names.length?' with shots by '+esc(names.join(', ')):''}" style="width:100%;height:auto;display:block;border-radius:14px"><defs>${defs(id,k)}<clipPath id="${id}c"><rect width="${W}" height="${H}"/></clipPath></defs><g clip-path="url(#${id}c)">`+ground(h,T,k,W,H,id);
  const px=shots.map(q=>({...q,A:T(q.a),B:T(q.b)}));
  // yardage arcs to the pin, numbered on whichever side has no ball on it
  const L=plen(G.line);for(const y of[100,150,200])if(y<L-25){const q=at(G.line,L-y),r=dist(q,G.pin),m=Math.atan2(q[1]-G.pin[1],q[0]-G.pin[0]),d=13/r,P=[-1,-.5,0,.5,1].map(i=>T([G.pin[0]+Math.cos(m+i*d)*r,G.pin[1]+Math.sin(m+i*d)*r]));s+=`<path d="M${P.map(p=>p.map(n1).join(' ')).join('L')}" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1.3"/>`;
   const lr=P[0][0]<P[4][0]?[P[0],P[4]]:[P[4],P[0]],bad=x=>px.some(o=>crosses(o.A,o.B,x[0]-9,x[1]-9,x[0]+9,x[1]+9)),l=[Math.max(14,lr[0][0]-13),lr[0][1]],ri=[Math.min(W-14,lr[1][0]+13),lr[1][1]],e=bad(l)&&!bad(ri)?ri:l,x=e[0];s+=`<circle cx="${n1(x)}" cy="${n1(e[1])}" r="10" fill="#fff" fill-opacity=".85"/><text x="${n1(x)}" y="${n1(e[1]+3.4)}" font-size="9.5" font-weight="700" text-anchor="middle" fill="#10231a">${y}</text>`;used.push([x,e[1],11,11])}
  const ln=(q,w,c,x='')=>`<path d="M${q.A.map(n1).join(' ')}L${q.B.map(n1).join(' ')}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"${q.lost?' stroke-dasharray="1 6"':''}${x}/>`;
  s+=px.map(q=>ln(q,4.6,'#10231a',' opacity=".75"')).join('')+px.map(q=>ln(q,2.4,COL[q.p])).join('')+flag(pin[0],pin[1],24)+`<circle cx="${n1(tee[0])}" cy="${n1(tee[1])}" r="4" fill="#f4f1e6" stroke="#10231a" stroke-width="1.5"/>`;used.push([pin[0]+5,pin[1]-12,12,14],[tee[0],tee[1],6,6]);
  // is there a corner with nothing in it for a close-up of the green?
  const R=30,close=px.filter(q=>!q.lost&&dist(q.b,G.pin)<=R),Z=132;let inset=null;
  if(close.length>1&&k<2.6)for(const[cx,cy]of[[8,H-Z-8],[W-Z-8,H-Z-8],[8,8],[W-Z-8,8],[8,(H-Z)/2],[W-Z-8,(H-Z)/2]]){const a=cx-6,b=cy-6,c=cx+Z+6,d=cy+Z+6,hit=p=>{const q=T(p);return q[0]>a&&q[0]<c&&q[1]>b&&q[1]<d};
   if(px.some(q=>crosses(q.A,q.B,a,b,c,d))||G.green.some(hit)||hit(G.tee)||G.line.some((p,i)=>i&&crosses(T(G.line[i-1]),T(p),a,b,c,d))||used.some(u=>u[0]+u[2]>a&&u[0]-u[2]<c&&u[1]+u[3]>b&&u[1]-u[3]<d))continue;inset=[cx,cy];break}
  const small=inset?new Set(close):new Set();if(inset)used.push([inset[0]+Z/2,inset[1]+Z/2,Z/2+3,Z/2+3]);
  s+=[...small].map(q=>ball(q.B[0],q.B[1],q.p,'',3.4)).join('');
  const big=px.filter(q=>!small.has(q)).map(q=>({...q,x:q.B[0],y:q.B[1],tx:q.B[0],ty:q.B[1]}));s+=numbered(big,7.5,W,H,[[pin[0],pin[1],2]]);
  px.filter(q=>q.lost).forEach(q=>{const b=big.find(z=>z.p===q.p&&z.n===q.n);if(b)s+=`<path d="M${n1(b.x-5)} ${n1(b.y-5)}l10 10m0 -10l-10 10" stroke="#d3261a" stroke-width="2.2" stroke-linecap="round"/>`});
  big.forEach(q=>used.push([q.x,q.y,9,9]));
  // yards beside each line, only where there is room
  for(const q of px){const y=Math.round(dist(q.a,q.b)),len=Math.hypot(q.B[0]-q.A[0],q.B[1]-q.A[1]);if(len<46)continue;const nx=-(q.B[1]-q.A[1])/len,ny=(q.B[0]-q.A[0])/len;let done=false;for(const f of[.5,.62,.38,.74,.26]){for(const g of[1,-1]){const x=q.A[0]+(q.B[0]-q.A[0])*f+nx*g*14,yy=q.A[1]+(q.B[1]-q.A[1])*f+ny*g*11+3.5,w=String(y).length*3.2+2;
    if(!free(x,yy,w,10)||px.some(o=>o!==q&&crosses(o.A,o.B,x-w,yy-10,x+w,yy+2)))continue;s+=txt(x,yy,y,10.5,COL[q.p]);used.push([x,yy-4,w,9]);done=true;break}if(done)break}}
  if(inset){const reach=Math.max(20,...G.green.map(p=>dist(p,G.pin)),...close.map(q=>dist(q.b,G.pin)))+5,kk=Z/2/reach,c=rot(G.pin),I=p=>{const q=rot(p);return[(q[0]-c[0])*kk+Z/2,(q[1]-c[1])*kk+Z/2]},l=close.map(q=>{const B=I(q.b);return{...q,x:B[0],y:B[1],tx:B[0],ty:B[1]}});
   s+=`<defs>${defs(id+'i',kk)}<clipPath id="${id}ic"><rect width="${Z}" height="${Z}" rx="12"/></clipPath></defs><g transform="translate(${inset[0]} ${n1(inset[1])})"><rect x="-1" y="2" width="${Z+2}" height="${Z+2}" rx="13" opacity=".35"/><g clip-path="url(#${id}ic)">`+ground(h,I,kk,Z,Z,id+'i')
    +px.map(q=>({...q,A:I(q.a),B:I(q.b)})).filter(q=>crosses(q.A,q.B,0,0,Z,Z)).map(q=>ln(q,3.8,'#10231a',' opacity=".6"')+ln(q,2,COL[q.p])).join('')+flag(Z/2,Z/2,20)+numbered(l,7.5,Z,Z,[[Z/2,Z/2,2]])+`</g><rect width="${Z}" height="${Z}" rx="12" fill="none" stroke="#f4f1e6" stroke-width="2"/></g>`}
  return s+'</g></svg>'}})();
