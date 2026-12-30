const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const plen=l=>l.slice(1).reduce((t,p,i)=>t+dist(l[i],p),0);
function at(l,d){for(let i=1;i<l.length;i++){const s=dist(l[i-1],l[i]);if(d<=s||i===l.length-1){const t=d/(s||1);return[l[i-1][0]+(l[i][0]-l[i-1][0])*t,l[i-1][1]+(l[i][1]-l[i-1][1])*t]}d-=s}}
function segd(p,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy||1)));return Math.hypot(p[0]-a[0]-dx*t,p[1]-a[1]-dy*t)}
const lined=(p,l)=>{let m=1e9;for(let i=1;i<l.length;i++)m=Math.min(m,segd(p,l[i-1],l[i]));return m};
const inside=(p,l)=>{let v=false;for(let i=0,j=l.length-1;i<l.length;j=i++)if((l[i][1]>p[1])!==(l[j][1]>p[1])&&p[0]<(l[j][0]-l[i][0])*(p[1]-l[i][1])/(l[j][1]-l[i][1])+l[i][0])v=!v;return v};
const edged=(p,l)=>Math.min(lined(p,l),segd(p,l[l.length-1],l[0]));
function spline(P,closed,n=8){const out=[],m=P.length,g=i=>closed?P[(i+m)%m]:P[Math.max(0,Math.min(m-1,i))];
 for(let i=0;i<(closed?m:m-1);i++){const a=g(i-1),b=g(i),c=g(i+1),d=g(i+2);for(let k=0;k<n;k++){const t=k/n,t2=t*t,t3=t2*t;out.push([0,1].map(j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t2+(3*b[j]-a[j]-3*c[j]+d[j])*t3)))}}
 if(!closed)out.push(P[m-1]);return out}
const seeded=s=>()=>(s=(s*16807)%2147483647)/2147483647;
// outline of a green or bunker as [u,v] points
function greenShape(g){if(g.pts)return spline(g.pts,true,6);const out=[];for(let i=0;i<48;i++){const a=i/48*Math.PI*2,c=Math.cos(a),s=Math.sin(a);let r=1+.035*Math.sin(3*a+1)+.02*Math.sin(5*a);let e=g.square?3:2;const k=Math.pow(Math.pow(Math.abs(c),e)+Math.pow(Math.abs(s),e),-1/e);
  if(g.egg)r*=1+.1*c*-1;if(g.kid)r*=1-.14*Math.pow(Math.max(0,Math.cos(a-3.4)),6);out.push([g.u+c*k*r*g.rv,g.v+s*k*r*g.ru])}return out}
function bunkShape([u,v,ru,rv,rot,kid]){const out=[],q=rot*Math.PI/180;for(let i=0;i<30;i++){const a=i/30*Math.PI*2;const r=1+.06*Math.sin(3*a+u)-(kid||0)*.42*Math.pow(Math.max(0,Math.cos(a-3.14)),5);
  const x=Math.cos(a)*ru*r,y=Math.sin(a)*rv*r;out.push([u+x*Math.cos(q)-y*Math.sin(q),v+x*Math.sin(q)+y*Math.cos(q)])}return out}
// holes 10-18, converted from the earlier layout
function later(h){const r=REST[h],L=r.line.at(-1)[0],par3=PAR[h]===3,fw=[];for(let d=par3?20:L*.2;d<L-18;d+=25){const p=at(r.line,d);fw.push([p[0],p[1],(h===16?14:19)+2.5*Math.sin(d/40+h)])}
 const belts=[];for(let i=1;i<r.line.length;i++){const a=r.line[i-1],b=r.line[i];for(const s of[-1,1])belts.push([(h+i+s)%3?'ooooc':'obcoo',a[0],b[0],a[1]+s*(h===16?26:33),b[1]+s*(h===16?26:33),2,8.5])}
 belts.push(['ooo',L+28,L+32,-34,34,2,7]);
 return{line:r.line,fw,green:{u:r.g[0],v:r.g[1],ru:r.g[2],rv:r.g[3]},bunk:r.b.map(b=>[b[0],b[1],b[3]*.95,b[2]*.95,0,.2]),paths:r.p.map(pts=>({w:3.2,pts})),ditches:r.d.map(pts=>({pts,br:[pts[1]?pts[1][1]:0]})),water:r.w,belts,singles:[],grass:[],tee:[[0,0,9,7]]}}
const HD=[];
function hole(h){if(HD[h])return HD[h];const s=MAP[h]?traced(h):later(h);if(MAP[h]){const M=MAP[h];s.xg=[];s.fws=(M.fw||[]).length?s.fws.slice(0,M.fw.length):s.fws;s.bunk=s.bunk.slice(0,M.b.length)}const k=MAP[h]?1:Y[h]/plen(s.line),Q=p=>[+(p[1]*k).toFixed(2),+(-p[0]*k).toFixed(2)],rnd=seeded(101+h*977);
 const line=s.line.map(Q),G={line,tee:line[0],pin:line[line.length-1],k};
 G.green=greenShape(s.green).map(Q);
 G.bunk=s.bunk.map(b=>bunkShape(b).map(Q));
 if(typeof LID!=='undefined'&&LID[h].b)G.bunk=G.bunk.map((b,i)=>{const[dx,dz]=LID[h].b[i]||[0,0];return b.map(p=>[p[0]+dx,p[1]+dz])});
 G.water=(s.water||[]).map(w=>spline(w,true,6).map(Q));
 G.islands=(s.islands||[]).map(([u,v,r])=>[...Q([u,v]),r]);
 G.bridges=(s.bridges||[]).map(Q);
 G.paths=(s.paths||[]).map(p=>({w:p.w,pts:spline(p.pts,false,8).map(Q)}));
 G.ditches=(s.ditches||[]).map(d=>({pts:spline(d.pts,false,8).map(Q),br:(d.br||[]).map(v=>{let best=d.pts[0],m=1e9;for(const p of spline(d.pts,false,12)){const e=Math.abs(p[1]-v);if(e<m){m=e;best=p}}return Q(best)})}));
 G.fws=s.fws?s.fws.map(f=>spline(f,true,6).map(Q)):s.fw.length?[spline(s.fw.map(([u,v,w])=>[u,v-w]).concat(s.fw.map(([u,v,w])=>[u,v+w]).reverse()),true,6).map(Q)]:[];
 G.xg=(s.xg||[]).map(g=>g.map(Q));G.wild=(s.wild||[]).map(([u,v,ru,rv])=>[...Q([u,v]),ru*k,rv*k]);
 G.mounds=(s.mounds||[]).map(([u,v,r,ht])=>[...Q([u,v]),r,ht]);
 G.tees=s.tee.map(([u,v,l,w])=>[...Q([u,v]),w,l]);
 G.grass=(s.grass||[]).map(([a,b,c,d,w])=>({pts:[Q([a,c]),Q([b,d])],w}));
 // trees: keep clear of water, sand, paths and the playing surface
 const trees=[],clear=(p,r)=>!inside(p,G.green)&&edged(p,G.green)>7&&!G.fws.some(f=>inside(p,f)||edged(p,f)<3)&&!G.xg.some(g=>inside(p,g)||edged(p,g)<5)&&G.line.every((q,i)=>!i||segd(p,G.line[i-1],q)>9)&&G.paths.every(q=>lined(p,q.pts)>q.w/2+1.5)&&G.bunk.every(b=>!inside(p,b)&&edged(p,b)>4)&&G.water.every(w=>!inside(p,w)&&edged(p,w)>3)&&G.ditches.every(d=>lined(p,d.pts)>3)&&dist(p,G.tee)>16&&segd(p,[G.tee[0],G.tee[1]+30],[G.tee[0]+(G.line[1][0]-G.tee[0])*Math.min(1,60/dist(G.tee,G.line[1])),G.tee[1]+(G.line[1][1]-G.tee[1])*Math.min(1,60/dist(G.tee,G.line[1]))])>15;
 const size={o:15,t:23,c:17,b:15,p:14,s:4,l:9,f:2.2,q:23,w:14};
 const add=(p,t,ht)=>trees.push([p[0],p[1],t,ht||size[t]*(.82+rnd()*.36)]);
 (s.belts||[]).forEach(([sp,u0,u1,v0,v1,rows,gap])=>{const len=Math.hypot(u1-u0,v1-v0),n=Math.max(1,Math.round(len/gap)),across=Math.abs(u1-u0)<Math.abs(v1-v0),out=across?(u0>0?1:-1):Math.sign(v0+v1)||1;
  for(let j=0;j<rows;j++)for(let i=0;i<=n;i++){const t=(i+(j%2)*.5)/n,u=u0+(u1-u0)*t+(across?out*j*7:0)+(rnd()-.5)*3.4,v=v0+(v1-v0)*t+(across?0:out*j*7.5)+(rnd()-.5)*3.4,p=Q([u,v]);if(clear(p))add(p,sp[Math.floor(rnd()*sp.length)]);
    if(!j&&rnd()<.35){const q=Q([u+3,v-out*2]);if(clear(q))add(q,'s')}}});
 (s.clumps||[]).forEach(([sp,u,v,ru,rv])=>{const G0=7.2;for(let i=-Math.ceil(ru/G0);i<=ru/G0;i++)for(let j=-Math.ceil(rv/G0);j<=rv/G0;j++){const a=i*G0+(rnd()-.5)*4.5+(j&1)*3,b=j*G0+(rnd()-.5)*4.5;if((a/(ru+2))**2+(b/(rv+2))**2>1)continue;const p=Q([u+a,v+b]);if(clear(p))add(p,sp[Math.floor(rnd()*sp.length)]);if(rnd()<.14){const q=Q([u+a+3,v+b+3]);if(clear(q))add(q,'s')}}});
 (s.singles||[]).forEach(([t,u,v,ht])=>add(Q([u,v]),t,ht));
 (s.ferns||[]).forEach(([u0,u1,v0,v1,w])=>{for(let u=u0;u<u1;u+=1.6)for(let j=0;j<w;j+=1.6)add(Q([u+rnd(),v0+(v1-v0)*(u-u0)/(u1-u0)-j+rnd()]),'f')});
 G.trees=trees;
 // everything above is hole-local; move it onto the one shared course map (yards, north up)
 const[a,b,c,d,tx,tz]=LID[h].A,T=p=>[a*p[0]+b*p[1]+tx,c*p[0]+d*p[1]+tz],TL=l=>l.map(T),ang=Math.atan2(c,a);
 G.T=T;G.ang=ang;G.line=TL(G.line);G.tee=G.line[0];G.pin=G.line[G.line.length-1];
 G.green=TL(G.green);G.bunk=G.bunk.map(TL);G.water=G.water.map(TL);G.fws=G.fws.map(TL);G.xg=G.xg.map(TL);G.bridges=TL(G.bridges);
 G.islands=G.islands.map(([x,z,r])=>[...T([x,z]),r]);G.wild=G.wild.map(([x,z,u,v])=>[...T([x,z]),u,v]);G.tees=G.tees.map(([x,z,w,l])=>[...T([x,z]),w,l]);
 G.paths=G.paths.map(p=>({w:p.w,pts:TL(p.pts)}));G.ditches=G.ditches.map(q=>({pts:TL(q.pts),br:TL(q.br)}));G.grass=G.grass.map(q=>({w:q.w,pts:TL(q.pts)}));
 G.trees=G.trees.map(t=>[...T(t),t[2],t[3]]);return HD[h]=G}
