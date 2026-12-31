function make3(){
 const T=THREE,cv=$('c3'),R=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});
 R.setPixelRatio(Math.min(2,devicePixelRatio||1));R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.shadowMap.autoUpdate=false;
 const sc=new T.Scene();sc.fog=new T.Fog('#b4c0b4',300,2600);
 const cam=new T.PerspectiveCamera(50,1,1.5,6000);
 sc.add(new T.HemisphereLight('#dbe6ee','#596038',.72));
 const sun=new T.DirectionalLight('#ffe6b4',1.12),SUN=new T.Vector3(-.76,.40,.48).normalize();
 sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0006;sun.shadow.normalBias=.5;sun.shadow.radius=3;sc.add(sun,sun.target);
 const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d')]};
 const texOf=(c,rep)=>{const t=new T.CanvasTexture(c);t.anisotropy=Math.min(8,R.capabilities.getMaxAnisotropy());if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;return t};
 // ---- sky: cumulus from layered noise ----
 {const W=1024,H=384,[c,g]=canvas(W,H),img=g.createImageData(W,H),r=seeded(9),N=256,tab=new Float32Array(N*N);for(let i=0;i<N*N;i++)tab[i]=r();
  const noise=(x,y)=>{const xi=Math.floor(x),yi=Math.floor(y),fx=x-xi,fy=y-yi,a=fx*fx*(3-2*fx),b=fy*fy*(3-2*fy),q=(i,j)=>tab[((j&255)<<8)|(i&255)];return(q(xi,yi)*(1-a)+q(xi+1,yi)*a)*(1-b)+(q(xi,yi+1)*(1-a)+q(xi+1,yi+1)*a)*b};
  const fbm=(x,y)=>{let s=0,a=.5,f=1;for(let o=0;o<5;o++){const px=(x*f)%(64*f);s+=a*noise(px,y*f);a*=.55;f*=2}return s};
  for(let y=0;y<H;y++){const e=1-y/H,sky=[212-70*Math.pow(e,.6),220-48*Math.pow(e,.6),218-10*e];for(let x=0;x<W;x++){
    const yy=y/H*9+y*y/H/H*5,d=fbm(x/W*64/4.0*1.0,yy*1.5),m=.45*Math.max(0,Math.min(1,(d-.56)*4))*Math.min(1,(H-y)/50+.35),sh=Math.max(0,Math.min(1,(fbm(x/W*16,yy*1.5-.35)-.52)*4));
    const cl=[250-62*sh*.8,251-56*sh*.8,253-40*sh*.8],i=(y*W+x)*4;for(let k=0;k<3;k++)img.data[i+k]=sky[k]*(1-m)+cl[k]*m;img.data[i+3]=255}}
  g.putImageData(img,0,0);const t=texOf(c);t.wrapS=T.RepeatWrapping;t.repeat.x=2;
  const sky=new T.Mesh(new T.SphereGeometry(1900,48,24,0,Math.PI*2,0,Math.PI*.52),new T.MeshBasicMaterial({map:t,side:T.BackSide,fog:false,depthWrite:false}));sky.renderOrder=-1;sc.add(sky);var SKY=sky}
 // ---- tree library: crowns built from hundreds of leaf sprays ----
 const leafTex=(cols,needle)=>{const[c,g]=canvas(256,256),r=seeded(31+cols[0].charCodeAt(2));
  for(let i=0;i<(needle?900:430);i++){const a=r()*7,q=Math.sqrt(r())*112,x=128+Math.cos(a)*q,y=128+Math.sin(a)*q,t=(128-y)/128+r()-.5;g.fillStyle=cols[t>.5?2:t>-.1?1:0];g.save();g.translate(x,y);g.rotate(needle?Math.PI/2+(x-128)/140+(r()-.5):r()*7);g.beginPath();g.ellipse(0,0,needle?15:12+r()*8,needle?2.4:5+r()*3,0,0,7);g.fill();g.restore()}
  const t=texOf(c);return t};
 const merge=list=>{const P=[],N=[],U=[],C=[],I=[];for(const q of list){const o=P.length/3;P.push(...q.p);N.push(...q.n);U.push(...q.u);C.push(...q.c);for(const i of q.i)I.push(o+i)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);return g};
 const card=(pos,size,ry,rx,nrm,shade)=>{const e=new T.Euler(rx,ry,0,'YXZ'),p=[],n=[],c=[];for(const[a,b]of[[-1,-1],[1,-1],[1,1],[-1,1]]){const v=new T.Vector3(a*size,b*size,0).applyEuler(e).add(pos);p.push(v.x,v.y,v.z);n.push(nrm.x,nrm.y,nrm.z);c.push(shade,shade,shade)}return{p,n,u:[0,0,1,0,1,1,0,1],c,i:[0,1,2,0,2,3]}};
 const limb=(a,b,r0,r1,col)=>{const g=new T.CylinderGeometry(r1,r0,1,6,1,true),d=b.clone().sub(a),len=d.length();g.scale(1,len,1);g.applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize())));g.translate((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);
  const n=g.attributes.position.count,c=[];for(let i=0;i<n;i++)c.push(...col);return{p:Array.from(g.attributes.position.array),n:Array.from(g.attributes.normal.array),u:Array.from(g.attributes.uv.array),c,i:Array.from(g.index.array)}};
 // spec: crown centre height, half width, half height, leaf cards, card size, trunk
 const SPEC={o:{y:.62,w:.4,h:.37,n:170,s:.105,tr:.3,cols:['#24351a','#43572a','#6d8040']},
  t:{y:.56,w:.19,h:.44,n:150,s:.08,tr:.16,cols:['#22331a','#3e5328','#64793a']},
  c:{cone:1,w:.29,n:190,s:.085,tr:.14,needle:1,cols:['#0d1c12','#19301c','#2b4529']},
  b:{y:.68,w:.25,h:.31,n:105,s:.085,tr:.55,bark:[.78,.76,.68],cols:['#3d5024','#667c3a','#92a156']},
  p:{y:.62,w:.38,h:.36,n:160,s:.105,tr:.28,cols:['#1c0f16','#35202c','#53313c']},
  s:{y:.45,w:.6,h:.45,n:70,s:.2,tr:0,cols:['#19280f','#2d411b','#4a5f29']},
  q:{y:.55,w:.12,h:.45,n:150,s:.065,tr:.14,cols:['#33461f','#5b7233','#8a9c4e']},
  w:{y:.55,w:.44,h:.42,n:170,s:.1,tr:.2,cols:['#4a5a3e','#71825a','#9dac7e']},
  l:{y:.6,w:.3,h:.38,n:110,s:.1,tr:.28,cols:['#4b6a1c','#77962c','#a3b948']}};
 const PROTO={},FAR={};
 for(const far of[false,true])for(const[key,S1]of Object.entries(SPEC)){const S0=far?{...S1,n:Math.round(S1.n*.16),s:S1.s*2.35}:S1;const map=leafTex(S0.cols,S0.needle);
  const mat=new T.MeshLambertMaterial({map,alphaTest:.38,side:T.DoubleSide,vertexColors:true,emissive:new T.Color(S0.cols[0]).multiplyScalar(.22)});
  mat.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace(/gl_FrontFacing/g,'true')};
  const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map,alphaTest:.38,side:T.DoubleSide});
  (far?FAR:PROTO)[key]={mat,depth,v:(far?[0]:[0,1,2]).map(v=>{const r=seeded(17+v*101+key.charCodeAt(0)*7),leaves=[],wood=[],V=(x,y,z)=>new T.Vector3(x,y,z),bark=S0.bark||[.26,.21,.16];
   if(S0.cone){for(let i=0;i<S0.n;i++){const t=Math.pow(r(),1.15),y=.1+t*.88,rad=S0.w*(1-t)+.03,a=r()*7,q=rad*(.45+.55*Math.sqrt(r()));leaves.push(card(V(Math.cos(a)*q,y,Math.sin(a)*q),S0.s*(1.25-t*.6),-a+Math.PI/2+(r()-.5),-.9+(r()-.5)*.5,V(Math.cos(a),.55,Math.sin(a)).normalize(),.55+.5*q/rad*(.6+t*.5)))}}
   else{const lumps=[[0,0,0,1]];for(let i=0;i<6;i++){const a=i*1.05+r(),e=(r()-.45)*1.3;lumps.push([Math.cos(a)*.62*Math.cos(e),Math.sin(e)*.72,Math.sin(a)*.62*Math.cos(e),.46+r()*.18])}
    for(let i=0;i<S0.n;i++){const L=lumps[i%lumps.length],a=r()*7,z=r()*2-1,q=Math.sqrt(1-z*z),d=.55+.45*Math.sqrt(r()),x=L[0]+Math.cos(a)*q*L[3]*d,y=L[1]+z*L[3]*d,w=L[2]+Math.sin(a)*q*L[3]*d,out=V(x,y*.9+.35,w).normalize(),depthv=Math.min(1,Math.hypot(x,y,w));
     leaves.push(card(V(x*S0.w,S0.y+y*S0.h,w*S0.w),S0.s*(.8+r()*.5),r()*7,(r()-.5)*2.2,out,.42+.5*depthv+.16*y))}}
   if(S0.tr){const top=S0.cone?.9:S0.y+.1,girth=key==='b'?.018:.03;wood.push(limb(V(0,0,0),V((r()-.5)*.04,top,(r()-.5)*.04),girth,girth*.35,bark));
    if(!S0.cone&&!far)for(let i=0;i<5;i++){const a=i*1.3+r(),y=S0.tr*.8+i*.07;wood.push(limb(V(0,y,0),V(Math.cos(a)*S0.w*.7,y+.16+r()*.12,Math.sin(a)*S0.w*.7),girth*.5,girth*.15,bark))}}
   return{leaves:merge(leaves),wood:wood.length?merge(wood):null}})}}
 const woodMat=new T.MeshLambertMaterial({vertexColors:true,emissive:'#14120c'});
 // long grass and ferns
 const tuftMap=(()=>{const[c,g]=canvas(128,128),r=seeded(5);for(let i=0;i<110;i++){const x=10+r()*108;g.strokeStyle=['#53682a','#6f8234','#8b9443','#a29c54'][Math.floor(r()*4)];g.lineWidth=1.5+r()*1.5;g.beginPath();g.moveTo(x,128);g.quadraticCurveTo(x+(r()-.5)*16,80,x+(r()-.5)*46,18+r()*70);g.stroke()}return texOf(c)})();
 const fernMap=(()=>{const[c,g]=canvas(128,128),r=seeded(8);for(let i=0;i<16;i++){const a=-Math.PI/2+(i/15-.5)*2.4,len=70+r()*48;g.strokeStyle='#2f4a18';g.lineWidth=2;g.beginPath();g.moveTo(64,126);g.lineTo(64+Math.cos(a)*len,126+Math.sin(a)*len);g.stroke();for(let k=.2;k<1;k+=.07){const x=64+Math.cos(a)*len*k,y=126+Math.sin(a)*len*k;g.fillStyle=r()<.5?'#35521b':'#4a6a24';g.beginPath();g.ellipse(x,y,12*(1-k)+3,3,a+1.3,0,7);g.fill();g.beginPath();g.ellipse(x,y,12*(1-k)+3,3,a-1.3,0,7);g.fill()}}return texOf(c)})();
 const tuftGeo=merge([0,1,2].map(i=>card(new T.Vector3(0,.5,0),.55,i*1.05,0,new T.Vector3(0,1,0),1)));
 const tuftMat=m=>{const x=new T.MeshLambertMaterial({map:m,alphaTest:.35,side:T.DoubleSide,vertexColors:true});x.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace(/gl_FrontFacing/g,'true')};return x};
 const grassMat=tuftMat(tuftMap),fernMat=tuftMat(fernMap);
 // fine grain laid over the painted ground so it stays sharp close up
 const grain=(()=>{const[c,g]=canvas(256,256),r=seeded(3);g.fillStyle='#808080';g.fillRect(0,0,256,256);for(let i=0;i<9000;i++){const v=r()<.5?70:190;g.fillStyle=`rgba(${v},${v},${v},${.18+r()*.3})`;g.fillRect(r()*256,r()*256,1.5,2+r()*3)}return texOf(c,true)})();
 // ---- one course: every hole sits on the same map ----
 let world=null,H=null,built=-1;const extras=[];
 cv.addEventListener('webglcontextrestored',()=>setTimeout(()=>{R.shadowMap.needsUpdate=true;draw3()},100));
 const bytes=s=>Uint8Array.from(atob(s),c2=>c2.charCodeAt(0)),Z=new Int16Array(bytes(WD.d).buffer),CN=bytes(WD.c);
 const WX0=WD.x0,WZ0=WD.z0,WW=(WD.nx-1)*WD.step,WDp=(WD.nz-1)*WD.step;
 const raw=(x,z)=>{const fx=Math.max(0,Math.min(WD.nx-1.001,(x-WX0)/WD.step)),fz=Math.max(0,Math.min(WD.nz-1.001,(z-WZ0)/WD.step)),i=Math.floor(fx),j=Math.floor(fz),a=fx-i,b=fz-j,q=(p,r)=>Z[r*WD.nx+p];return((q(i,j)*(1-a)+q(i+1,j)*a)*(1-b)+(q(i,j+1)*(1-a)+q(i+1,j+1)*a)*b)*.010936};
 const canopyAt=(x,z)=>{const i=Math.max(0,Math.min(WD.cx-1,Math.round((x-WX0)/WD.cstep))),j=Math.max(0,Math.min(WD.cz-1,Math.round((z-WZ0)/WD.cstep)));return CN[j*WD.cx+i]};
 const bbox=(l,m=0)=>{let a=1e9,b=-1e9,c=1e9,d=-1e9;for(const p of l){a=Math.min(a,p[0]);b=Math.max(b,p[0]);c=Math.min(c,p[1]);d=Math.max(d,p[1])}return[a-m,b+m,c-m,d+m]},near=(x,z,b)=>x>b[0]&&x<b[1]&&z>b[2]&&z<b[3];
 const ALL=[...Array(18)].map((_,h)=>hole(h));
 const WATER=ALL.flatMap(G=>G.water).map(w=>{const b=bbox(w,8),v=[];for(let x=b[0];x<b[1];x+=1.5)for(let z=b[2];z<b[3];z+=1.5)if(inside([x,z],w))v.push(raw(x,z));v.sort((p,q)=>p-q);return{w,b,y:v.length?v[Math.floor(v.length*.3)]:raw(w[0][0],w[0][1])}});
 const hgt=(x,z)=>{let y=raw(x,z);for(const q of WATER)if(near(x,z,q.b)&&inside([x,z],q.w)&&edged([x,z],q.w)>.6)y=Math.min(y,q.y-.6);return y};
 const BOX=ALL.map(G=>bbox([...G.line,...G.green,...G.fws.flat(),...G.paths.flatMap(p=>p.pts)],25));
 // is this spot free of sand, water, paths and mown grass on every hole?
 const open=(p,gap=0)=>ALL.every((G,h)=>!near(p[0],p[1],BOX[h])||(!G.fws.some(f=>inside(p,f)||edged(p,f)<gap)&&!G.xg.some(q=>inside(p,q)||edged(p,q)<gap)&&!inside(p,G.green)&&edged(p,G.green)>7+gap&&G.paths.every(q=>lined(p,q.pts)>q.w/2+.8+gap*.3)&&G.bunk.every(b=>!inside(p,b)&&edged(p,b)>2+gap)&&G.water.every(w=>!inside(p,w)&&edged(p,w)>gap)&&G.ditches.every(q=>lined(p,q.pts)>2+gap*.3)&&dist(p,G.tee)>9+gap*2));
 // trees: one wherever the LIDAR survey sees something tall, species taken from what each hole was drawn with
 const WTREES=(()=>{const out=[],rt=seeded(11),cell=new Map(),key=(i,j)=>i+','+j;
  // nothing on a hole line, in the tee corridor or just behind a tee, where it would block the camera
  const back=ALL.map(G=>{const d=dist(G.line[0],G.line[1])||1;return[G.tee[0]+(G.line[0][0]-G.line[1][0])/d*32,G.tee[1]+(G.line[0][1]-G.line[1][1])/d*32]});
  const blocks=p=>ALL.some((G,h)=>near(p[0],p[1],[BOX[h][0]-35,BOX[h][1]+35,BOX[h][2]-35,BOX[h][3]+35])&&(lined(p,G.line)<9||segd(p,G.tee,back[h])<11||(dist(p,G.tee)<60&&segd(p,G.tee,at(G.line,60))<14)));
  const crowded=(p,r)=>{const i=Math.floor(p[0]/10),j=Math.floor(p[1]/10);for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const t of cell.get(key(i+a,j+b))||[])if(Math.hypot(t.x-p[0],t.z-p[1])<r)return t;return null};
  const add=(p,type,ht)=>{const t={x:p[0],z:p[1],type,ht,a:rt()*7,v:Math.floor(rt()*3),w:.9+rt()*.25,c:.86+rt()*.28,cw:.94+rt()*.14},k=key(Math.floor(p[0]/10),Math.floor(p[1]/10));(cell.get(k)||cell.set(k,[]).get(k)).push(t);out.push(t)};
  // first the trees each hole was drawn with, where they do not land on a neighbouring hole
  for(const G of ALL)for(const t of G.trees){if(t[2]==='f')continue;const p=[t[0],t[1]];if(crowded(p,4)||!open(p,2)||blocks(p))continue;const mine=lined(p,G.line);if(ALL.some((O,h)=>O!==G&&near(p[0],p[1],BOX[h])&&lined(p,O.line)<Math.min(mine,34)))continue;const seen=canopyAt(p[0],p[1]);add(p,t[2],t[2]!=='s'&&seen>7?Math.min(30,seen):t[3])}
  // then everything else tall that the LIDAR survey sees
  for(let x=WX0+4;x<WX0+WW-4;x+=8)for(let z=WZ0+4;z<WZ0+WDp-4;z+=8){const p=[x+(rt()-.5)*5,z+(rt()-.5)*5],c=canopyAt(p[0],p[1]),pick=rt();if(c<4||crowded(p,6)||!open(p,3)||blocks(p))continue;
   const n=crowded(p,14);add(p,n&&n.type!=='s'?n.type:'ooooottcbblqqww'[Math.floor(pick*15)],Math.max(5,Math.min(30,c)))}
  // woodland closing the horizon round the edge of the map
  for(let i=0;i<1400;i++){const side=i%4,t=rt(),d=rt()*60,p=side<2?[WX0+t*WW,side?WZ0+WDp-d:WZ0+d]:[side===2?WX0+d:WX0+WW-d,WZ0+t*WDp];if(open(p,3)&&!blocks(p)&&!crowded(p,6))add(p,'oooootcwq'[Math.floor(rt()*9)],12+rt()*9)}
  return out})();
 // ---- paint the ground for any rectangle of the course ----
 function paint(x0,z0,W,D,s,cur){const[c,g]=canvas(Math.ceil(W*s),Math.ceil(D*s)),r=seeded(61+cur);
  g.scale(s,s);g.translate(-x0,-z0);g.lineJoin=g.lineCap='round';
  const on=ALL.filter((G,h)=>BOX[h][1]>x0&&BOX[h][0]<x0+W&&BOX[h][3]>z0&&BOX[h][2]<z0+D);
  const path=(l,close)=>{g.beginPath();l.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));if(close)g.closePath()},fill=(l,col)=>{path(l,1);g.fillStyle=col;g.fill()},stroke=(l,w,col,close)=>{path(l,close);g.lineWidth=w;g.strokeStyle=col;g.stroke()};
  const blob=(x,y,rad,col,a)=>{const m=g.createRadialGradient(x,y,0,x,y,rad);m.addColorStop(0,`rgba(${col},${a})`);m.addColorStop(1,`rgba(${col},0)`);g.fillStyle=m;g.fillRect(x-rad,y-rad,rad*2,rad*2)};
  const mottle=(n,a)=>{for(let i=0;i<n;i++)blob(x0+r()*W,z0+r()*D,3+r()*13,r()<.5?'170,175,70':'15,45,5',a)};
  g.fillStyle='#526f2b';g.fillRect(x0,z0,W,D);mottle(W*D/130,.2);
  for(const G of on)for(const q of G.grass){stroke(q.pts,q.w+3,'rgba(112,120,52,.55)');stroke(q.pts,q.w*.65,'rgba(128,132,60,.6)')}
  for(let i=0;i<W*D/9;i++){g.fillStyle=r()<.5?'rgba(160,165,75,.2)':'rgba(20,40,5,.2)';g.fillRect(x0+r()*W,z0+r()*D,.5,1.3)}
  for(const t of WTREES)if(t.x>x0-6&&t.x<x0+W+6&&t.z>z0-6&&t.z<z0+D+6)blob(t.x,t.z,t.ht*.38,'45,42,18',.5);
  for(const G of on)for(const q of G.wild){g.save();g.translate(q[0],q[1]);g.rotate(G.ang);g.scale(q[3]/q[2],1);blob(0,0,q[2]*1.35,'138,128,66',.9);blob(0,0,q[2],'150,136,72',.7);g.restore()}
  for(const G of on)for(const f of G.fws){stroke(f,7,'#587a2c',1);stroke(f,1,'rgba(35,60,15,.35)',1)}
  for(const G of on)for(const f of G.fws){fill(f,'#658a31');
   g.save();path(f,1);g.clip();const L=plen(G.line);for(let d=-44;d<L+44;d+=22){const a=at(G.line,d),b=at(G.line,d+11);g.lineCap='butt';stroke([a,b],500,'rgba(190,215,100,.085)');g.lineCap='round'}
    stroke(f,6,'rgba(30,58,10,.17)',1);mottle(W*D/9000,.09);g.restore()}
  for(const G of on)for(const q of G.xg){stroke(q,5,'#628b2e',1);stroke(q,2,'#577a2a',1);fill(q,'#739639')}
  for(const G of on){stroke(G.green,13,'#5b802d',1);stroke(G.green,7.5,'#66902f',1);stroke(G.green,3,'#577a2a',1);fill(G.green,'#76993c');
   g.save();path(G.green,1);g.clip();const pin=G.pin;blob(pin[0]-4,pin[1]-5,16,'200,215,120',.2);blob(pin[0]+6,pin[1]+7,13,'30,60,10',.14);
   for(let i=-24;i<24;i+=3.2){g.lineCap='butt';stroke([[pin[0]+i,pin[1]-30],[pin[0]+i,pin[1]+30]],1.6,'rgba(215,235,140,.06)')}g.restore();g.lineCap='round'}
  for(const G of on)for(const p of G.paths){stroke(p.pts,p.w+1.6,'rgba(96,92,52,.8)');stroke(p.pts,p.w,'#927468');stroke(p.pts,p.w*.45,'rgba(170,142,130,.5)');for(let d=0,L=plen(p.pts);d<L;d+=.35){const q=at(p.pts,d);g.fillStyle=r()<.5?'rgba(200,175,160,.55)':'rgba(70,50,42,.55)';g.fillRect(q[0]+(r()-.5)*p.w,q[1]+(r()-.5)*p.w,.35,.35)}}
  for(const G of on)for(const[tx,tz,w,l]of G.tees){g.save();g.translate(tx,tz);g.rotate(G.ang);g.fillStyle='#5a7f2c';g.fillRect(-w/2-1.5,-l/2-1.5,w+3,l+3);g.fillStyle='#74993a';g.fillRect(-w/2,-l/2,w,l);g.fillStyle='rgba(30,50,10,.12)';for(let i=0;i<w;i+=2.4)g.fillRect(-w/2+i,-l/2,1.2,l);g.restore()}
  for(const G of on)for(const w of G.water){stroke(w,6,'#54702a',1);stroke(w,2.6,'#3b3a22',1);fill(w,'#262b24')}
  for(const G of on)for(const d of G.ditches){stroke(d.pts,5,'rgba(70,90,35,.7)');stroke(d.pts,2.6,'#3f4326');stroke(d.pts,1.2,'#2c3529')}
  // yardage arcs from the pin of the hole being played
  if(cur>=0){const G=ALL[cur],L=plen(G.line);for(const y of[100,150,200,250]){if(y>L-25)continue;const P=G.pin,q=at(G.line,L-y),a=Math.atan2(q[1]-P[1],q[0]-P[0]),da=Math.min(1.2,34/y);g.beginPath();g.arc(P[0],P[1],y,a-da,a+da);g.lineWidth=.55;g.strokeStyle='rgba(222,226,222,.8)';g.stroke()}}
  for(const G of on)for(const b of G.bunk){stroke(b,2.6,'#4b6a25',1);stroke(b,1,'#33481a',1);fill(b,'#e0c3a4');g.save();path(b,1);g.clip();const m=b.reduce((a,p)=>[a[0]+p[0]/b.length,a[1]+p[1]/b.length],[0,0]);
   blob(m[0]+1,m[1]+1.5,7,'240,218,190',.8);stroke(b.map(p=>[p[0]-.7,p[1]-.5]),2.4,'rgba(105,75,45,.55)',1);for(let i=0;i<500;i++){g.fillStyle=r()<.5?'rgba(120,90,60,.22)':'rgba(255,240,215,.25)';g.fillRect(m[0]-9+r()*18,m[1]-9+r()*18,.3,.3)}g.restore()}
  g.fillStyle='rgba(150,148,108,.17)';g.fillRect(x0,z0,W,D);
  return c}
 const groundMat=(tex,W,D,off)=>{const gm=new T.MeshLambertMaterial({map:tex,polygonOffset:!!off,polygonOffsetFactor:off||0,polygonOffsetUnits:off||0});gm.onBeforeCompile=sh=>{sh.uniforms.grain={value:grain};sh.uniforms.gs={value:new T.Vector2(W/9,D/9)};sh.fragmentShader='uniform sampler2D grain;uniform vec2 gs;\n'+sh.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n diffuseColor.rgb*=.62+.76*texture2D(grain,vUv*gs).r;')};return gm};
 const ground=(x0,z0,W,D,step,tex,off)=>{const geo0=new T.PlaneGeometry(W,D,Math.round(W/step),Math.round(D/step));geo0.rotateX(-Math.PI/2);geo0.translate(x0+W/2,0,z0+D/2);const P=geo0.attributes.position;for(let i=0;i<P.count;i++)P.setY(i,hgt(P.getX(i),P.getZ(i)));geo0.computeVertexNormals();const m=new T.Mesh(geo0,groundMat(tex,W,D,off));m.receiveShadow=true;m.userData.own=1;return m};
 // ---- the things that never change ----
 let base=null,baseY=null;
 function join(l){const P=[],N=[],I=[];let o=0;for(const g of l){const p=g.attributes.position.array,n=g.attributes.normal.array,ix=g.index.array;for(let i=0;i<p.length;i++){P.push(p[i]);N.push(n[i])}for(let i=0;i<ix.length;i++)I.push(ix[i]+o);o+=p.length/3;g.dispose()}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setIndex(I);return g}
 function weld(){sc.updateMatrixWorld(true);const sets=new Map(),gone=[];sc.traverse(m=>{if(!m.isMesh||m.geometry.type!=='BoxGeometry')return;const k=[m.material.color.getHexString(),m.castShadow,m.receiveShadow,Math.floor(m.matrixWorld.elements[12]/250),Math.floor(m.matrixWorld.elements[14]/250)].join();(sets.get(k)||sets.set(k,[]).get(k)).push(m);gone.push(m)});
  for(const l of sets.values()){const m=new T.Mesh(join(l.map(q=>q.geometry.applyMatrix4(q.matrixWorld))),l[0].material);m.castShadow=l[0].castShadow;m.receiveShadow=l[0].receiveShadow;sc.add(m)}gone.forEach(m=>m.parent.remove(m))}
 function course(){
  base=ground(WX0,WZ0,WW,WDp,3.6,texOf(paint(WX0,WZ0,WW,WDp,Math.min(2.2,3072/WW),-1)));sc.add(base);baseY=Float32Array.from(base.geometry.attributes.position.array);
  let edge=0,n=0;for(let x=WX0;x<WX0+WW;x+=30){edge+=raw(x,WZ0)+raw(x,WZ0+WDp);n+=2}edge/=n;
  const sh=new T.Shape();sh.moveTo(-4000,-4000);sh.lineTo(4000,-4000);sh.lineTo(4000,4000);sh.lineTo(-4000,4000);const ho=new T.Path();ho.moveTo(-WW/2,-WDp/2);ho.lineTo(-WW/2,WDp/2);ho.lineTo(WW/2,WDp/2);ho.lineTo(WW/2,-WDp/2);sh.holes.push(ho);
  const apron=new T.Mesh(new T.ShapeGeometry(sh),new T.MeshLambertMaterial({color:'#4c6728'}));apron.rotation.x=-Math.PI/2;apron.position.set(WX0+WW/2,edge-.5,WZ0+WDp/2);sc.add(apron);
  const add=(gm2,mat,x,y,z,cast)=>{const m=new T.Mesh(gm2,mat);m.position.set(x,y,z);m.castShadow=!!cast;sc.add(m);return m},lam=c2=>new T.MeshLambertMaterial({color:c2,side:2,emissive:new T.Color(c2).multiplyScalar(.35)});
  for(const q of WATER){const shape=new T.Shape(q.w.map(p=>new T.Vector2(p[0],-p[1])));add(new T.ShapeGeometry(shape),new T.MeshPhongMaterial({color:'#3a3d40',specular:'#8f9aa8',shininess:90,emissive:'#14181a'}),0,q.y+.04,0).rotation.x=-Math.PI/2;
   for(let i=0;i<q.w.length;i++){const a=q.w[i],b=q.w[(i+1)%q.w.length],len=dist(a,b);if(!len)continue;add(new T.BoxGeometry(len+.2,1,.35),lam('#4a3d2c'),(a[0]+b[0])/2,q.y-.3,(a[1]+b[1])/2).rotation.y=-Math.atan2(b[1]-a[1],b[0]-a[0])}}
  const timber=(x,z,ang,len,rails)=>{const grp=new T.Group(),mat=lam('#7d5a42'),put=(w,h2,d,px,py,pz)=>{const m=new T.Mesh(new T.BoxGeometry(w,h2,d),mat);m.position.set(px,py,pz);m.castShadow=m.receiveShadow=true;grp.add(m)};put(2.6,.25,len,0,0,0);if(rails)for(const sx of[-1.25,1.25]){put(.14,.14,len,sx,1,0);for(let k=-len/2;k<=len/2;k+=len/4)put(.16,1,.16,sx,.5,k)}grp.position.set(x,Math.max(hgt(x,z-len/2),hgt(x,z+len/2))+.1,z);grp.rotation.y=ang;sc.add(grp)};
  for(const G of ALL){for(const d of G.ditches)for(const[x,z]of d.br)timber(x,z,-G.ang,5.5,false);for(const[x,z]of G.bridges)timber(x,z,.9-G.ang,6,true);
   const[px,pz]=G.pin,py=hgt(px,pz);add(new T.CylinderGeometry(.09,.09,7,8),lam('#f4f4ee'),px,py+3.5,pz,1);
   const f=new T.Shape();f.moveTo(0,0);f.lineTo(2.1,-.6);f.lineTo(0,-1.3);add(new T.ShapeGeometry(f),lam('#c81f3c'),px,py+7,pz,1).rotation.y=-G.ang;
   add(new T.CircleGeometry(.45,16),new T.MeshBasicMaterial({color:'#111'}),px,py+.06,pz).rotation.x=-Math.PI/2;
   for(const d of[-3,3]){const x=G.tee[0]+Math.cos(G.ang)*d,z=G.tee[1]+Math.sin(G.ang)*d;add(new T.SphereGeometry(.28,10,8),lam('#ffd23f'),x,hgt(x,z)+.25,z,1)}}
  weld();R.shadowMap.needsUpdate=true}
 // ---- the hole in play gets sharp ground, full-detail trees and long grass ----
 function build(h){const G=ALL[h];H=G;built=h;if(!base)course();
  if(world){sc.remove(world);world.traverse(o=>{if(o.userData.own){o.geometry.dispose();if(o.material.map){o.material.map.image.width=0;o.material.map.dispose()}o.material.dispose()}else if(o.isInstancedMesh){o.dispose&&o.dispose();if(o.userData.g2)o.geometry.dispose()}})}world=new T.Group();sc.add(world);
  const b=bbox(G.line,85),x0=Math.max(WX0,b[0]),x1=Math.min(WX0+WW,b[1]),z0=Math.max(WZ0,b[2]),z1=Math.min(WZ0+WDp,b[3]),W=x1-x0,D=z1-z0;
  world.add(ground(x0,z0,W,D,1.5,texOf(paint(x0,z0,W,D,Math.min(6,3072/Math.max(W,D),Math.sqrt(5.5e6/(W*D))),h)),-2));
  // sink the coarse map out of sight underneath the sharp patch
  {const P=base.geometry.attributes.position;for(let i=0;i<P.count;i++){const x=P.getX(i),z=P.getZ(i);P.setY(i,baseY[i*3+1]-(x>x0+6&&x<x1-6&&z>z0+6&&z<z1-6?3:0))}P.needsUpdate=true}
  const o=new T.Object3D(),col=new T.Color(),rt=seeded(5+h),inst=(gm2,mat,list,depth,tint)=>{if(!list.length)return;const m=new T.InstancedMesh(gm2,mat,list.length);list.forEach((t,i)=>{o.position.set(t.x,t.y,t.z);o.rotation.set(0,t.a,0);o.scale.set(t.s,t.h,t.s);o.updateMatrix();m.setMatrixAt(i,o.matrix);if(tint){col.setRGB(t.c*t.w,t.c,t.c*.96);m.setColorAt(i,col)}});m.castShadow=!!depth;if(depth)m.customDepthMaterial=depth;
   // own bounds per block (buffers are shared), so three.js can skip blocks out of view
   const g2=new T.BufferGeometry();g2.index=gm2.index;g2.attributes=gm2.attributes;const c3=new T.Vector3(),bx=new T.Box3();let big=0;for(const t of list){bx.expandByPoint(c3.set(t.x,t.y,t.z));big=Math.max(big,t.s,t.h)}const bs=bx.getBoundingSphere(new T.Sphere());bs.radius+=big*1.6;g2.boundingSphere=bs;m.geometry=g2;m.userData.g2=1;m.frustumCulled=true;world.add(m)};
  const cells=l=>{const c={};for(const t of l){const k=Math.floor(t.x/350)+','+Math.floor(t.z/350);(c[k]=c[k]||[]).push(t)}return Object.values(c)};
  const groups={},far={};
  for(const t of WTREES){const close=near(t.x,t.z,[x0-20,x1+20,z0-20,z1+20])&&lined([t.x,t.z],G.line)<80,k=t.type+(close?t.v:0),set=close?groups:far;(set[k]=set[k]||[]).push({x:t.x,z:t.z,y:hgt(t.x,t.z)-.25,a:t.a,h:t.ht,s:t.ht*t.w,c:t.c,w:t.cw})}
  for(const[k,list]of Object.entries(groups)){const P=PROTO[k[0]],v=P.v[+k[1]];inst(v.leaves,P.mat,list,P.depth,true);if(v.wood)inst(v.wood,woodMat,list,P.depth)}
  for(const[k,list]of Object.entries(far)){const P=FAR[k[0]],v=P.v[0];for(const l of cells(list)){inst(v.leaves,P.mat,l,null,true);if(v.wood)inst(v.wood,woodMat,l)}}
  // long grass tufts and ferns
  const tufts=[],ferns=[],scatter=(out,x,z,hh)=>out.push({x,z,y:hgt(x,z)-.05,a:rt()*7,h:hh,s:hh*(1.1+rt()*.6),c:.82+rt()*.3,w:.95+rt()*.15});
  for(const q of G.grass){const L=plen(q.pts),n=Math.min(1600,Math.round(L*q.w*.3));for(let i=0;i<n;i++){const p=at(q.pts,rt()*L),x=p[0]+(rt()-.5)*q.w,z=p[1]+(rt()-.5)*q.w;if(open([x,z]))scatter(tufts,x,z,.5+rt()*.7)}}
  for(const[wx,wz,ru,rv]of G.wild){const c=Math.cos(G.ang),s=Math.sin(G.ang);for(let i=0;i<Math.min(1500,ru*rv*.25);i++){const a=rt()*7,q=Math.sqrt(rt()),u=Math.cos(a)*q*rv,v=Math.sin(a)*q*ru,x=wx+u*c-v*s,z=wz+u*s+v*c;if(open([x,z]))scatter(tufts,x,z,.6+rt()*.8)}}
  for(const w of G.water)for(let i=0;i<w.length;i+=2)if(rt()<.5)scatter(tufts,w[i][0]+(rt()-.5)*2,w[i][1]+(rt()-.5)*2,.8+rt()*.8);
  for(const t of G.trees)if(t[2]==='f')scatter(ferns,t[0],t[1],t[3]*(.8+rt()*.5));
  for(const t of WTREES)if(rt()<.3&&near(t.x,t.z,[x0,x1,z0,z1])){const x=t.x+(rt()-.5)*7,z=t.z+(rt()-.5)*7;if(open([x,z]))scatter(tufts,x,z,.45+rt()*.5)}
  for(const[ix,iz,rad]of G.islands){for(let i=0;i<rad*14;i++){const a=rt()*7,q=Math.sqrt(rt())*rad;scatter(tufts,ix+Math.cos(a)*q,iz+Math.sin(a)*q,.8+rt())}
   const P=PROTO.s,list=[...Array(Math.ceil(rad))].map((_,i)=>({x:ix+(i?(rt()-.5)*rad:0),z:iz+(i?(rt()-.5)*rad:0),y:hgt(ix,iz)+.1,a:rt()*7,h:rad*(.8+rt()*.4),s:rad*(.9+rt()*.4),c:1,w:1}));inst(P.v[0].leaves,P.mat,list,P.depth,true)}
  for(const l of cells(tufts))inst(tuftGeo,grassMat,l,null,true);for(const l of cells(ferns))inst(tuftGeo,fernMat,l,null,true);
  extras.length=0;const L=plen(G.line);for(const y of[100,150,200,250]){if(y>L-25)continue;const q=at(G.line,L-y),a=Math.atan2(q[1]-G.pin[1],q[0]-G.pin[0])+Math.min(1.2,34/y)*.55,p=[G.pin[0]+y*Math.cos(a),G.pin[1]+y*Math.sin(a)],sp=marks[y];sp.position.set(p[0],hgt(p[0],p[1])+1.6,p[1]);world.add(sp);extras.push(sp)}
  R.shadowMap.needsUpdate=true;lit=null}
 const label=(t,fill)=>{const[c,g]=canvas(128,64);g.fillStyle=fill;g.beginPath();g.arc(64,32,28,0,7);g.fill();g.fillStyle='#000';g.font='bold 28px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText(t,64,33);return new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),fog:false}))};
 const marks={};for(const y of[100,150,200,250])marks[y]=label(y,'#dfe3df');
 let lit=null;
 function light(){const d=cam.position.distanceTo(camT),top=(cam.position.y-camT.y)/d>.9,half=Math.round(Math.max(70,Math.min(330,top?d*.55:d*1.5))/10)*10;
  const f=new T.Vector3(camT.x-cam.position.x,0,camT.z-cam.position.z);f.setLength(f.length()?half*.45:0);const c=top?camT.clone():cam.position.clone().setY(0).add(f.setLength(half*.75));
  if(lit&&lit.half===half&&lit.c.distanceTo(c)<half*.12)return;lit={half,c};const s=sun.shadow.camera;s.left=s.bottom=-half;s.right=s.top=half;s.near=10;s.far=900;s.updateProjectionMatrix();sun.target.position.copy(c);sun.position.copy(c).addScaledVector(SUN,420);R.shadowMap.needsUpdate=true}
 let dyn=new T.Group(),balls=[],camT=null,anim=null,hole0=-1;sc.add(dyn);
 const V=(p,y=0)=>new T.Vector3(p[0],hgt(p[0],p[1])+y,p[1]);
 const mesh=(gm2,c,pos,basic)=>{const m=new T.Mesh(gm2,basic?new T.MeshBasicMaterial({color:c,side:2,fog:false}):new T.MeshLambertMaterial({color:c,emissive:new T.Color(c).multiplyScalar(.35)}));m.position.copy(pos);dyn.add(m);return m};
 const where=(h,p)=>{const G=geo(h),s=rec(h,p).s;return s.length?s[s.length-1]:[G.tee[0]+Math.cos(G.ang)*(p-1.5)*1.5,G.tee[1]+Math.sin(G.ang)*(p-1.5)*1.5]};
 const lift=d=>Math.min(30,d*.13);
 const fly3=(a,b,t)=>V(a,.4).lerp(V(b,.4),t).add(new T.Vector3(0,Math.sin(Math.PI*t)*lift(dist(a,b)),0));
 function arc(a,b,c,old,name){const P=[];for(let i=0;i<=48;i++)P.push(path(a,b,name,i/48));const m=mesh(new T.TubeGeometry(new T.CatmullRomCurve3(P),64,old?.1:.14,5),c,new T.Vector3(),true);if(old){m.material.transparent=true;m.material.opacity=.6}return m}
 const safe=v=>{v.y=Math.max(v.y,hgt(v.x,v.z)+3);return v};
 // purely for show: a made-up way the ball could have got there
 // curve: + bulges right then comes back left (draw), - the reverse (fade); late: when the bend peaks; roll: never leaves the ground
 const SHAPES={'High and straight':{h:.2},'Draw':{h:.17,curve:.08},'Fade':{h:.17,curve:-.08},'Kisser cut':{h:.13,curve:-.045,carry:.95},'Stinger':{h:.075,carry:.8},'Pitch':{h:.3,carry:.93},'Bump and run':{h:.06,carry:.5},'Flop with spin':{h:.6,carry:1.12},
  'Moon ball':{h:.8,max:70,carry:.98},'Texas wedge':{h:0,carry:.9,roll:true},'Banana slice':{h:.2,curve:-.15,late:1.5},'Duck hook':{h:.08,curve:.13,late:1.6,carry:.68},'Worm burner':{h:.006,carry:.4,hops:7},'Chunk':{h:.24,carry:.88},'Hosel rocket':{h:.07,curve:.18,late:.55,carry:.7},
  'Top':{h:.014,carry:.4,hops:6},'Duff':{h:.09,carry:.55},'Skull':{h:.045,carry:.6},'Sky ball':{h:1.1,max:75,carry:.97},'Power fade':{h:.13,curve:-.11,late:1.3},'Baby draw':{h:.19,curve:.04},'Snap hook':{h:.11,curve:.16,late:1.8,carry:.75},'Knuckleball':{h:.12,curve:.03,late:.5,carry:.85},'Towering cut':{h:.32,curve:-.07,carry:.98}};
 const MEMES=['Kisser cut','Stinger','Moon ball','Texas wedge','Banana slice','Duck hook','Worm burner','Chunk','Hosel rocket','Top','Duff','Skull','Sky ball','Snap hook','Knuckleball'];
 // Auto only deals out shots you might mean to hit; the mis-hits are chosen from the list
 const pick=(d,r)=>{const l=d<30?['Bump and run','Flop with spin','Pitch','Texas wedge']:d<45?['Bump and run','Flop with spin','Pitch']:d<130?['Pitch','Bump and run','Flop with spin','High and straight','Draw','Fade','Kisser cut']:['High and straight','Draw','Fade','Kisser cut','Stinger'];return l[Math.floor(r*l.length)]};
 // while aiming you only ever see a plain shot; what you really get is dealt when you let go. Unplanned shots: d is how far it went, want is how far that player would have been trying to hit it. The shorter it finished, the uglier it gets
 const want=(h,p,i,from)=>{const b=bag(p).filter(c=>!i&&PAR[h]>3||c.id!=='D');return Math.min(dist(from,geo(h).pin),b.length?b[0].yd:200)};
 function deal(d,w,r){const r2=(r*7919.37)%1,one=l=>l[Math.floor(r2*l.length)],q=d/Math.max(1,w);
  if(w>25&&q<.35)return r<.85?one(['Top','Duff','Worm burner','Chunk','Sky ball','Hosel rocket']):pick(d,r2);
  if(w>25&&q<.6)return r<.7?one(['Chunk','Duff','Worm burner','Top','Sky ball','Hosel rocket','Skull']):pick(d,r2);
  if(w>25&&q<.82)return r<.45?one(['Chunk','Sky ball','Snap hook','Banana slice','Duck hook','Skull','Knuckleball','Hosel rocket']):pick(d,r2);
  if(d<45)return r<.28?one(['Skull','Chunk','Worm burner','Hosel rocket','Duff']):r<.4?'Moon ball':pick(d,r2);
  if(d<130)return r<.16?one(['Skull','Banana slice','Snap hook','Knuckleball']):r<.45?one(['Moon ball','Towering cut','Baby draw','Stinger','Kisser cut']):pick(d,r2);
  return r<.2?one(['Banana slice','Duck hook','Snap hook','Skull','Knuckleball']):r<.55?one(['Power fade','Baby draw','Towering cut','Stinger','Moon ball','Kisser cut']):pick(d,r2)}
 // no two alike: nudge height, bend and roll. Seeded by where it was hit from and finished, so every phone draws the same one
 function vary(n,a,b){const s=SHAPES[n];if(!s||s.roll)return n;const r=dice(...a,...b),m=(x,y)=>x+(y-x)*r(),o={...s,h:s.h*m(.75,1.35),curve:(s.curve||0)*m(.55,1.6)+m(-.02,.02),late:(s.late||1)*m(.8,1.25)},c=s.carry||.94;o.carry=c>1?c*m(.97,1.03):Math.min(.99,Math.max(.25,c*m(.9,1.06)));if(s.hops)o.hops=Math.round(s.hops*m(.7,1.5));return o}
 const shotSel=document.createElement('select');shotSel.id='shot';shotSel.setAttribute('aria-label','Shot type');
 {const opt=(g,v,t)=>g.append(new Option(t||v,v));opt(shotSel,'','Shot: Auto');
  [['Proper',Object.keys(SHAPES).filter(k=>!MEMES.includes(k))],['Trendy and tragic',MEMES]].forEach(([n,l])=>{const g=document.createElement('optgroup');g.label=n;l.forEach(k=>opt(g,k,'Shot: '+k));shotSel.append(g)});
  $('shotslot').append(shotSel)}
 // a struck shot leaves on its own line and bends more as it slows, carrying the bend into the roll
 const veer=(S0,d,s,carry)=>{const x=Math.max(1,carry),u=s/x;return S0.veer*d*x*(u-Math.pow(u,S0.late))};
 function path(a,b,name,t){const S0=name&&typeof name==='object'?name:SHAPES[name];if(!S0)return fly3(a,b,t);const d=dist(a,b),carry=S0.carry||.94,f=S0.roll?0:S0.veer!=null&&carry<1?carry/(2-carry):.76,L=[a[0]+(b[0]-a[0])*carry,a[1]+(b[1]-a[1])*carry];
  if(S0.roll){const e=1-(1-t)*(1-t);return V([a[0]+(b[0]-a[0])*e,a[1]+(b[1]-a[1])*e],.4)}
  if(t<f){const u=t/f,off=S0.veer!=null?veer(S0,d,carry*u,carry):(S0.curve||0)*d*Math.sin(Math.PI*Math.pow(u,S0.late||1)),n=[-(b[1]-a[1])/(d||1),(b[0]-a[0])/(d||1)],p=V([a[0]+(L[0]-a[0])*u+n[0]*off,a[1]+(L[1]-a[1])*u+n[1]*off],.4),floor=p.y;
   p.y=(hgt(a[0],a[1])+.4)*(1-u)+(hgt(L[0],L[1])+.4)*u+4*u*(1-u)*Math.min(S0.max||42,S0.h*Math.max(14,d*carry));if(S0.hops)p.y+=Math.abs(Math.sin(u*Math.PI*S0.hops))*.7*(1-u);p.y=Math.max(p.y,floor);return p}
  const v=(t-f)/(1-f),e=1-(1-v)*(1-v),o=S0.veer!=null&&carry<1?veer(S0,d,carry+(1-carry)*e,carry):0,p=V([L[0]+(b[0]-L[0])*e-(b[1]-a[1])/(d||1)*o,L[1]+(b[1]-L[1])*e+(b[0]-a[0])/(d||1)*o],.4);p.y+=Math.abs(Math.sin(v*Math.PI*3))*(1-v)*(1-v)*Math.min(3,d*.03);return p}
 // a shot type picked by hand wins; a planned shot flies the way it was struck; anything else keeps its own shape
 const shapeOf=(h,p,i)=>{const k=h+'-'+p+'-'+i,n=(S.sty||{})[k];const x=spot(k);if(n&&n!=='Auto')return x.q?vary(n,x.from,x.q[2]||x.q):n;const t=strike(k);if(!t){if(!x.q)return n;const q=x.q[2]||x.q;return vary(deal(dist(x.from,q),want(h,p,i,x.from),dice(...q,...x.from)()),x.from,q)}const c=cmp(k),b0=SHAPES[pick(c.act,t.shape.seed)],b=b0.roll||b0.carry<.7&&c.act>45?SHAPES['High and straight']:b0;return{...b,...t.shape,h:t.shape.h??b.h,carry:t.shape.carry??b.carry}};
 // lift the camera until no tree sits between it and the ball
 function clearOf(c,b){let y=c.y;for(const s of[.3,.45,.6,.75,.9,1]){const x=b.x+(c.x-b.x)*s,z=b.z+(c.z-b.z)*s;let top=-1e9;for(const t of WTREES)if(Math.abs(t.x-x)<12&&Math.abs(t.z-z)<12&&Math.hypot(t.x-x,t.z-z)<t.ht*.45)top=Math.max(top,hgt(t.x,t.z)+t.ht+3);if(top>-1e9)y=Math.max(y,b.y+(top-b.y)/s)}c.y=Math.min(y,c.y+55);return c}
 function view(){const h=S.h,G=geo(h),from=rec().s.at(-1)||G.tee,pin=G.pin,L=G.line;let aim=pin,c=0;
  for(let i=1;i<L.length-1;i++){c+=dist(L[i-1],L[i]);if(dist(from,pin)>plen(L)-c+30){aim=L[i];break}}
  const dir=V(aim).sub(V(from)).setY(0).normalize(),D=dist(from,pin);
  if(!top3){const short=D<40,back=short?20:46,ahead=short?24:48;return[clearOf(safe(V(from,short?13:33).addScaledVector(dir,-back)),V(from,1)),V(from).addScaledVector(dir,ahead)]}
  const up=V(pin).sub(V(from)).setY(0).normalize(),mid=V(from).lerp(V(pin),.5),hh=Math.max(75,D*1.2+32);return[mid.clone().add(new T.Vector3(0,hh,0)).addScaledVector(up,-.04*hh),mid]}
 let dockH=0;new ResizeObserver(()=>{const n=free?0:Math.min($('dock').offsetHeight-18,cv.clientHeight*.45);if(Math.abs(n-dockH)<1)return;dockH=n;$('view').style.setProperty('--dock',n+'px');if(camT&&!anim)draw3()}).observe($('dock'));
 function draw3(){const w=cv.clientWidth,h=cv.clientHeight;if(!w||!camT)return;R.setSize(w,h,false);
  // the picture is composed for the part above the strip, then carried on downwards behind it, so the ball stays where it was
  const ht=h-(free?0:dockH);cam.aspect=w/ht;if(ht<h)cam.setViewOffset(w,ht,0,0,w,h);else cam.clearViewOffset();cam.updateProjectionMatrix();
  const down=(cam.position.y-camT.y)/cam.position.distanceTo(camT)>.9;sc.fog.near=down?3000:free?800:300;sc.fog.far=down?6000:free?3200:2600;SKY.position.set(cam.position.x,-20,cam.position.z);
  if(dyn.userData.ring)dyn.children.forEach(m=>{if(m.userData.ring)m.scale.setScalar(Math.max(.8,Math.min(2.6,cam.position.distanceTo(m.position)/42)))});
  balls.forEach(b=>b.scale.setScalar(Math.max(.35,cam.position.distanceTo(b.position)*(b.userData.me?.011:.0075))));
  extras.forEach(s=>{const z=Math.max(3,cam.position.distanceTo(s.position)*.078);s.scale.set(z,z/2,1)});bandSync();light();R.render(sc,cam);cam.updateMatrixWorld();const px=p=>{const v=V(p,.5).project(cam);return v.z<1?[(v.x+1)/2*w,(1-v.y)/2*h]:null};overlay(px,w,h);if(bandG.visible)$('ovl').insertAdjacentHTML('afterbegin',bandText(px,w,h))}
 // ---- how far each club goes: soft rings on the ground around the ball, cached until the ball, hole, player or clubs change ----
 const bandG=new T.Group(),bandAt=[];let bandKey='',bandSel=null,bandShown='';sc.add(bandG);
 function bandBuild(from,list){bandG.children.slice().forEach(m=>{bandG.remove(m);m.geometry.dispose();m.material.dispose()});bandAt.length=0;
  const G=geo(S.h),L=G.line,HALF=32*Math.PI/180,far=Math.max(...G.green.map(p=>dist(from,p)))+40;let aim=G.pin,c=0;
  for(let i=1;i<L.length-1;i++){c+=dist(L[i-1],L[i]);if(dist(from,G.pin)>plen(L)-c+30){aim=L[i];break}}
  const face=Math.atan2(aim[1]-from[1],aim[0]-from[0]),n=list.length;
  list.forEach((q,i)=>{const lo=i<n-1?(q.yd+list[i+1].yd)/2:q.yd-(i?(list[i-1].yd-q.yd)/2:8),hi=Math.min(far,i?(q.yd+list[i-1].yd)/2:q.yd+(n>1?(q.yd-list[1].yd)/2:8)),r0=Math.max(3,lo);if(hi-r0<1)return;
   const rows=Math.max(1,Math.ceil((hi-r0)/2.5)),cols=Math.max(12,Math.ceil(hi*HALF*2/3)),pos=[],rgb=[],ix=[],k=new T.Color(q.col);if(R.outputEncoding===T.sRGBEncoding)k.convertSRGBToLinear();
   for(let a=0;a<=rows;a++)for(let b=0;b<=cols;b++){const r=r0+(hi-r0)*a/rows,u=b/cols*2-1,w=face+u*HALF,x=from[0]+Math.cos(w)*r,z=from[1]+Math.sin(w)*r,e=Math.min(1,(1-Math.abs(u))/.3);
     pos.push(x,hgt(x,z)+.4,z);rgb.push(k.r,k.g,k.b,e*e*(3-2*e));if(a<rows&&b<cols){const v=a*(cols+1)+b;ix.push(v,v+1,v+cols+1,v+1,v+cols+2,v+cols+1)}}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,4));g.setIndex(ix);
   const m=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.42,depthWrite:false,side:2,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}));m.userData.id=q.id;m.renderOrder=-1;bandG.add(m);
   // on a real shot each club is only a thin line, so the ground stays clear
   if(q.yd<far){const W=Math.max(.2,Math.min(.5,q.yd*.003)),lp=[],li=[],n2=72;for(let b=0;b<=n2;b++){const w=face+(b/n2*2-1)*HALF*.8;for(const e of[-W,W]){const r=q.yd+e,x=from[0]+Math.cos(w)*r,z=from[1]+Math.sin(w)*r;lp.push(x,hgt(x,z)+.45,z)}if(b<n2){const v=b*2;li.push(v,v+1,v+2,v+1,v+3,v+2)}}
    const lg=new T.BufferGeometry();lg.setAttribute('position',new T.Float32BufferAttribute(lp,3));lg.setIndex(li);const lm=new T.Mesh(lg,new T.MeshBasicMaterial({color:q.col,transparent:true,opacity:.9,depthWrite:false,side:2,fog:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}));lm.userData={id:q.id,line:true};lm.renderOrder=-1;bandG.add(lm)}
   // label a little left of the line, clear of the shot being drawn
   const r=(r0+hi)/2,w=face-.2;bandAt.push({id:q.id,t:q.id+' '+q.yd,p:[from[0]+Math.cos(w)*r,from[1]+Math.sin(w)*r],e:[from[0]+Math.cos(face+(i%2?.13:-.17))*q.yd,from[1]+Math.sin(face+(i%2?.13:-.17))*q.yd]})})}
 function bandSync(){const on=typeof bandsOn==='function'&&bandsOn()&&rec().putts==null;bandG.visible=on;if(!on)return;const from=ballAt(),list=bag(S.p).filter(q=>q.yd>0&&(q.id!=='D'||!rec().s.length)).sort((a,b)=>b.yd-a.yd),key=[S.h,S.p,from[0],from[1],list.map(q=>q.id+q.yd+q.col)].join();
  if(key!==bandKey){bandBuild(from,list);bandKey=key;bandSel=null;bandShown=''}
  const id=clubNow(),sk=id+!!live.tri;if(sk!==bandShown){bandShown=sk;bandSel=id;bandG.children.forEach(m=>{const on=m.userData.id===id;if(m.userData.line){m.visible=!live.tri;m.material.opacity=on?1:.6;m.renderOrder=on?0:-1}else{m.visible=!!live.tri;m.material.opacity=on?.72:.42}})}}
 const bandLabels=()=>bandG.visible?bandAt.map(q=>({p:live.tri?q.p:q.e,t:q.t,sel:q.id===bandSel})):[];
 function bandText(at,w,h){let s='';const used=[],pad=$('tools').offsetWidth&&!live.aim?60:0;for(const q of bandLabels().sort((a,b)=>b.sel-a.sel)){const v=at(q.p);if(!v)continue;const f=q.sel?15:12,W2=q.t.length*f*.3+4,x=v[0]>0?Math.max(v[0],pad+W2):v[0],y=v[1];
   if(x<W2||x>w-W2-($('wheel').hidden?0:72)||y<46||y>h-10||used.some(o=>Math.abs(o[0]-x)<o[2]+W2&&Math.abs(o[1]-y)<(o[3]+f)/2+3))continue;used.push([x,y,W2,f]);
   s+=`<text x="${x.toFixed(1)}" y="${(y+f*.35).toFixed(1)}" text-anchor="middle" fill="#fff" stroke="#000" stroke-opacity=".7" stroke-width="3" stroke-linejoin="round" paint-order="stroke" font-size="${f}" font-weight="700">${String(q.t).replace(/[<&]/g,'')}</text>`}return s}
 function set(v){cam.position.copy(v[0]);camT=v[1].clone();cam.lookAt(camT)}
 function run(ms,step,end){cancel();const t0=performance.now();const tick=t=>{const q=Math.max(0,Math.min(1,(t-t0)/ms));step(q);draw3();if(q<1)anim=requestAnimationFrame(tick);else{anim=null;end&&end()}};anim=requestAnimationFrame(tick)}
 const cancel=()=>{if(anim)cancelAnimationFrame(anim);anim=null};
 function glide(ms=900){const v=view(),a=cam.position.clone(),b=camT.clone();run(ms,q=>{const e=q*q*(3-2*q);cam.position.lerpVectors(a,v[0],e);camT.lerpVectors(b,v[1],e);cam.lookAt(camT)})}
 let oldKey='';const oldG=new T.Group();sc.add(oldG);
 function oldShots(h){const list=[];for(let o=0;o<18;o++)if(o!==h)for(let p=0;p<4;p++){const s=rec(o,p).s;if(s.length)list.push([o,p,s,s.map((_,i)=>shapeOf(o,p,i))])}
  const key=h+JSON.stringify(list);if(key===oldKey)return;oldKey=key;
  oldG.children.slice().forEach(m=>{oldG.remove(m);m.geometry.dispose();m.material.dispose()});
  const lines=[[],[],[],[]],dots=[[],[],[],[]],ball=new T.SphereGeometry(.7,10,8);
  for(const[o,p,s,names]of list){let a=geo(o).tee;s.forEach((b,i)=>{const P=[];for(let k=0;k<=48;k++)P.push(path(a,b,names[i],k/48));lines[p].push(new T.TubeGeometry(new T.CatmullRomCurve3(P),48,.1,4));const v=V(b,.5);dots[p].push(ball.clone().translate(v.x,v.y,v.z));a=b})}
  for(const[sets,op]of[[lines,.6],[dots,.75]])sets.forEach((l,p)=>{if(!l.length)return;const m=new T.Mesh(join(l),new T.MeshBasicMaterial({color:COL[p],side:2,fog:false,transparent:true,opacity:op}));oldG.add(m)});ball.dispose()}
 function scene(extra){dyn.children.slice().forEach(m=>{dyn.remove(m);m.geometry.dispose();m.material.dispose()});balls=[];
  const h=S.h,G=geo(h);
  [0,1,2,3].forEach(p=>{const s=rec(h,p).s;let a=G.tee;s.forEach((b,i)=>{if(!(st&&!st.plan)&&(p===S.p||b===s.at(-1)))arc(a,b,COL[p],false,shapeOf(h,p,i)).userData.key=p+'-'+i;a=b});
   const b=mesh(new T.SphereGeometry(1,16,12),COL[p],V(where(h,p),.6),true);b.userData={me:p===S.p};b.visible=IN().includes(p)||s.length>0;b.material.depthTest=false;b.renderOrder=p===S.p?3:2;balls.push(b)});
  oldShots(h);
  // the planned flight, faint, beside the real one while you confirm the shot
  if(club.ask){const x=spot(club.ask),pl=(S.plan||{})[club.ask];if(pl&&x.h===h&&x.q)arc(x.from,pl.q,'#ffe14a',true,pick(dist(x.from,pl.q),.1))}
  if(!extra&&live.tri&&rec().putts==null)extra=triPoint();
  if(extra){const c=COL[S.p],r=mesh(new T.RingGeometry(1.1,1.6,32),c,V(extra,.25),true);r.rotation.x=-Math.PI/2;r.userData.ring=dyn.userData.ring=true;r.material.depthTest=false;r.renderOrder=4;
   const dot=mesh(new T.SphereGeometry(.4,12,10),c,V(extra,.4),true);dot.material.depthTest=false;dot.renderOrder=5;dot.userData.ring=true;const a=rec().s.at(-1)||G.tee;if(dist(a,extra)>2){const name=shotSel.value||(dist(a,extra)<45?'Pitch':'High and straight'),P=[];for(let i=0;i<=56;i++)P.push(path(a,extra,name,i/56));const curve=new T.CatmullRomCurve3(P),w=Math.max(.06,Math.min(top3?.55:.2,cam.position.distanceTo(P[28])*(top3?.0028:.0016)));mesh(new T.TubeGeometry(curve,80,w,5),c,new T.Vector3(),true).material.depthTest=false;
   // its shadow on the ground, so the height reads from above
   const q=[];for(const v of P)q.push(V([v.x,v.z],.2));const m=mesh(new T.TubeGeometry(new T.CatmullRomCurve3(q),80,w*.7,4),'#06210c',new T.Vector3(),true);m.material.transparent=true;m.material.opacity=.4;if(st)st.name=shotSel.value}}}
 function sync(){const changed=built!==S.h;if(free&&!changed){scene();draw3();return}if(free){free=false;setFree(false)}cancel();if(changed)build(S.h);if(changed||!camT){set(view());scene();draw3()}else{scene();glide()}}
 // the simulator's flight: low off the tee, up the fairway, settle over the green
function fly(){flying=true;const G=geo(S.h),P=G.line,L=plen(P),a0=P[0],a1=P[1],z=P[P.length-2];
  const on=d=>d<0?[a0[0]+(a0[0]-a1[0])*-d/dist(a0,a1),a0[1]+(a0[1]-a1[1])*-d/dist(a0,a1)]:d>L?[G.pin[0]+(G.pin[0]-z[0])*(d-L)/dist(z,G.pin),G.pin[1]+(G.pin[1]-z[1])*(d-L)/dist(z,G.pin)]:at(P,d);
  run(Math.min(17000,Math.max(8000,L*38)),q=>{const e=q*q*(3-2*q)*.5+q*.5,d=-14+(L-30+14)*e,p=V(on(d),0),t=V(on(Math.min(L,d+55)),0);p.y+=7+7*Math.sin(Math.PI*Math.min(1,q*1.15))+5*Math.max(0,q-.7)/.3;t.y+=1;cam.position.copy(p);camT=t;cam.lookAt(t)},()=>{flying=false;setTimeout(()=>{if(!st&&!anim&&!free)glide(1400)},700)})}
 const ray=new T.Raycaster();let st=null,flying=false;
 function hit(e,c=st.cam,up=0){const r=cv.getBoundingClientRect();ray.setFromCamera({x:(e.clientX-r.left)/r.width*2-1,y:1-(e.clientY-up-r.top)/r.height*2},c);
  const o=ray.ray.origin,d=ray.ray.direction,at3=t=>o.y+d.y*t-hgt(o.x+d.x*t,o.z+d.z*t);let a=0,b=0,q=null;
  for(let t=2;t<2500;t+=Math.max(1,t*.004)){if(at3(t)<=0){b=t;break}a=t}if(!b)return null;for(let i=0;i<12;i++){const m=(a+b)/2;if(at3(m)>0)a=m;else b=m}q=[o.x+d.x*b,o.z+d.z*b];
  return dist(q,rec().s.at(-1)||geo(S.h).tee)<480?[+q[0].toFixed(1),+q[1].toFixed(1)]:null}
 // where the camera wants to be while aiming: behind and above the landing spot, a little further off for longer shots, lifted a little over trees in the way
 function aimView(m,from,h){const flat=Math.hypot(m.x-from[0],m.z-from[1]),len=Math.min(98,24+flat*.42),look=V(from).lerp(m,.94-.42*Math.exp(-flat/55));
  const pos=look.clone().add(new T.Vector3(h.x*.8,.6,h.z*.8).setLength(len));safe(pos);const y=pos.y;clearOf(pos,m);pos.y=Math.min(pos.y,y+16);return[pos,look]}
 function chase(){if(!st)return;if(st.a&&!(st.plan&&top3)){const m=V(st.a),from=rec().s.at(-1)||geo(S.h).tee,flat=Math.hypot(m.x-from[0],m.z-from[1]),back=st.back[0].clone().sub(st.back[1]),len=st.cam.position.distanceTo(m);
    // never turn: up stays forwards, right stays right
    const h=back.clone().setY(0).normalize(),go=top3?null:aimView(m,from,h),want=top3?back.setLength(len*Math.min(1,Math.max(.3,70/len))):go[0].sub(go[1]),look=top3?m:go[1],o=cam.position.clone().sub(camT).lerp(want,.16);
    camT.lerp(look,.18);cam.position.copy(camT).add(o);safe(cam.position);cam.lookAt(camT)}
  draw3();const t=$('tag');if(st.a){const q=shot(S.h,ballAt(),st.a);t.hidden=!!st.plan;t.textContent=(st.name?st.name+' · ':'')+`${q.yd} yd`}else t.hidden=true;
  anim=requestAnimationFrame(chase)}
 // from behind the ball the ground bunches up near the horizon, so finger travel sets the yards evenly; top view stays under the finger
 function pull(e){const from=st.base||ballAt(),d=st.back[1].clone().sub(st.back[0]).setY(0).normalize(),k=st.full/st.span,f=(st.y0-e.clientY)*k,s=(e.clientX-st.x0)*k;return[+(from[0]+d.x*f-d.z*s).toFixed(1),+(from[1]+d.z*f+d.x*s).toFixed(1)]}
 const aimAt=e=>{const up=Math.min(74,Math.hypot(e.clientX-st.x0,e.clientY-st.y0));st.a=top3?hit(e,st.cam,st.plan&&st.base!==ballAt()?0:up)||st.a:pull(e);if(st.drop){if(st.a)live.drop.q=st.a;dropBar();return}live.aim=st.a;if(st.plan&&st.a)live.mid=st.a;scene(st.a)};
 const end=()=>{st=null;live.aim=null;$('tag').hidden=true;cancel()};
 const pts=new Map();let gesture=false,free=false;
 function orbit(yaw,tilt,zoomBy,px,py){const o=cam.position.clone().sub(camT),len=Math.max(12,Math.min(2200,o.length()*zoomBy));let a=Math.atan2(o.z,o.x)+yaw,el=Math.asin(o.y/o.length())+tilt;el=Math.max(.08,Math.min(1.569,el));
  if(px||py){const k=len*.93/(cv.clientHeight-(free?0:dockH)),right=new T.Vector3().setFromMatrixColumn(cam.matrixWorld,0).setY(0).normalize(),fwd=new T.Vector3(right.z,0,-right.x);const y0=hgt(camT.x,camT.z);camT.addScaledVector(right,-px*k).addScaledVector(fwd,py*k);camT.y+=hgt(camT.x,camT.z)-y0}
  cam.position.set(Math.cos(a)*Math.cos(el),Math.sin(el),Math.sin(a)*Math.cos(el)).multiplyScalar(len).add(camT);safe(cam.position);cam.lookAt(camT);cam.updateMatrixWorld();draw3()}
 const pair=()=>{const[a,b]=[...pts.values()];return{d:Math.hypot(a[0]-b[0],a[1]-b[1])||1,a:Math.atan2(b[1]-a[1],b[0]-a[0]),x:(a[0]+b[0])/2,y:(a[1]+b[1])/2}};
 cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);
  if(pts.size>1){gesture=true;if(st){const b=st.back;end();set(b)}cancel();scene();draw3();return}
  // a touch during the fly-through only skips it
  if(anim){cancel();set(view());scene();draw3();if(flying){flying=false;return}}
  if(free)return;
  if(rec().putts!=null){$('tag').hidden=true;S.last=S.n[S.p]+' has finished this hole. Undo to change it';status();return}
  // planning: take hold of the yellow ball or your own ball; letting go counts nothing
  let base=null;const dp=live.drop;if(dp){if(!dp.q)return;const rc=cv.getBoundingClientRect(),v=V(dp.q,.5).project(cam);if(Math.hypot(e.clientX-rc.left-(v.x+1)/2*rc.width,e.clientY-rc.top-(1-v.y)/2*rc.height)>60)return;base=dp.q.slice()}
  else if(live.tri){const rc=cv.getBoundingClientRect(),far=p=>{const v=V(p,.5).project(cam);return v.z<1?Math.hypot(e.clientX-rc.left-(v.x+1)/2*rc.width,e.clientY-rc.top-(1-v.y)/2*rc.height):1e9},m=far(triPoint()),b=far(ballAt());if(Math.min(m,b)>60)return;base=m<=b?live.mid.slice():ballAt();club.pick=null}
  // only a drag that starts on the player's ball counts, so a stray touch or swipe logs nothing
  if(!live.tri&&!dp){const rc=cv.getBoundingClientRect(),v=balls[S.p].position.clone().project(cam),bx=rc.left+(v.x+1)/2*rc.width,by=rc.top+(1-v.y)/2*rc.height;if(Math.hypot(e.clientX-bx,e.clientY-by)>60)return}
  const c=cam.clone();c.updateMatrixWorld();if(club.ask)askDone();st={cam:c,plan:live.tri||!!dp,drop:!!dp,base,back:[cam.position.clone(),camT.clone()],a:null,r:live.tri?.1:Math.random(),x0:e.clientX,y0:e.clientY,span:Math.max(140,e.clientY-cv.getBoundingClientRect().top-24),full:Math.min(300,dist(rec().s.at(-1)||geo(S.h).tee,geo(S.h).pin)+25)};aimAt(e);chase()};
 cv.onpointermove=e=>{const was=pts.get(e.pointerId);if(!was)return;
  if(pts.size>1){const p=pair();pts.set(e.pointerId,[e.clientX,e.clientY]);const q=pair();let da=q.a-p.a;da=Math.atan2(Math.sin(da),Math.cos(da));orbit(da,0,p.d/q.d,q.x-p.x,q.y-p.y);return}
  pts.set(e.pointerId,[e.clientX,e.clientY]);
    if(free)orbit((e.clientX-was[0])*.006,(e.clientY-was[1])*.005,1,0,0);else if(st)aimAt(e)};
 const release=e=>{if(live.drag===e.pointerId)live.drag=null;pts.delete(e.pointerId);const g=gesture;if(!pts.size)gesture=false;return g};
 cv.onpointerup=e=>{if(release(e)||!st)return;if(st.plan){end();scene();draw3();status();return}const a=st.a,back=st.back,roll=st.r;end();const from=rec().s.at(-1)||geo(S.h).tee;
  if(!a||dist(a,from)<=2){set(back);scene();draw3();return}
  const c0=cam.position.clone(),t0=camT.clone(),name0=shotSel.value||deal(dist(from,a),want(S.h,S.p,rec().s.length,from),roll),i=rec().s.length;(S.sty=S.sty||{})[S.h+'-'+S.p+'-'+i]=planNow()&&!shotSel.value?'Auto':name0;const res=commit(a),name=shapeOf(S.h,res.p,i);shotSel.value='';render();cancel();set([c0,t0]);
  const d=dist(res.from,a),dir=V(a).sub(V(res.from)).setY(0).normalize(),behind=clearOf(safe(V(res.from,Math.max(15,Math.min(55,d*.16))).addScaledVector(dir,-Math.max(28,Math.min(70,d*.22)))),V(res.from,1));
  const trail=dyn.children.find(m=>m.userData.key===res.p+'-'+i),run0=[0];{let v=path(res.from,a,name,0);for(let k=1;k<=60;k++){const w=path(res.from,a,name,k/60);run0.push(run0[k-1]+w.distanceTo(v));v=w}}
  run(3000,q=>{const t=Math.min(1,q*1.2);if(trail){const n=trail.geometry.index.count,u=t*60,k=Math.min(59,u|0);trail.geometry.setDrawRange(0,Math.floor((run0[k]+(run0[k+1]-run0[k])*(u-k))/run0[60]*n/30)*30)}const ball=path(res.from,a,name,t),e=Math.min(1,q*4),k=e*e*(3-2*e);balls[res.p].position.copy(ball);
    cam.position.lerpVectors(c0,behind,k);camT.lerpVectors(t0,ball.clone().setY(ball.y*.7+hgt(ball.x,ball.z)*.3),Math.min(1,q*5));cam.lookAt(camT)},()=>setTimeout(()=>{if(!st&&!anim&&!free)glide(1100)},700))};
 cv.onpointercancel=e=>{release(e);if(!st)return;const b=st.back;end();set(b);scene();draw3()};
 // ---- free cam: thumb sticks or a slider down the hole on a phone, W A S D on a computer ----
 let mode='sticks',raf=null,last=0,along=0;const keys=new Set(),stick={stickL:[0,0],stickR:[0,0]};
 const heading=d=>{const G=geo(S.h),L=plen(G.line),a=at(G.line,Math.max(0,Math.min(L-12,d))),b=at(G.line,Math.max(0,Math.min(L-12,d))+12);return Math.atan2(b[1]-a[1],b[0]-a[0])};
 const aimCam=()=>{cam.lookAt(camT);cam.updateMatrixWorld();draw3()};
 function move(fwd,side,up,dt){const f=camT.clone().sub(cam.position).setY(0).normalize(),r=new T.Vector3(-f.z,0,f.x),alt=cam.position.y-hgt(cam.position.x,cam.position.z),v=Math.min(160,Math.max(28,alt*1.1))*dt,
   d=f.multiplyScalar(fwd*v).addScaledVector(r,side*v),y0=hgt(cam.position.x,cam.position.z);
  d.y=hgt(cam.position.x+d.x,cam.position.z+d.z)-y0+up*v;cam.position.add(d);camT.add(d);safe(cam.position)}
 function turnView(yaw,pitch){const o=camT.clone().sub(cam.position),len=o.length();const a=Math.atan2(o.z,o.x)+yaw,el=Math.max(-1.45,Math.min(.5,Math.asin(o.y/len)+pitch));
  camT.set(Math.cos(a)*Math.cos(el),Math.sin(el),Math.sin(a)*Math.cos(el)).multiplyScalar(len).add(cam.position)}
 function tick(t){raf=null;if(!free)return;const dt=Math.min(.05,(t-last)/1000||0);last=t;const k=c=>keys.has(c)?1:0,[lx,ly]=stick.stickL,[rx,ry]=stick.stickR,
   f=k('w')+k('arrowup')-k('s')-k('arrowdown')-ly,s=k('d')-k('a')+lx,u=k('e')-k('q'),yaw=rx+k('arrowright')-k('arrowleft');
  if(!f&&!s&&!u&&!yaw&&!ry)return;cancel();const boost=keys.has('shift')?2.5:1;move(f*boost,s*boost,u*boost,dt);if(yaw||ry)turnView(yaw*1.7*dt,-ry*1.1*dt);aimCam();raf=requestAnimationFrame(tick)}
 const wake=()=>{if(free&&!raf){last=performance.now();raf=requestAnimationFrame(tick)}};
 addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(!free||/input|select|textarea/i.test(e.target.tagName)||!/^(w|a|s|d|q|e|shift|arrow(up|down|left|right))$/.test(k))return;keys.add(k);e.preventDefault();wake()});
 addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));addEventListener('blur',()=>keys.clear());
 cv.addEventListener('wheel',e=>{if(!free)return;e.preventDefault();cancel();orbit(0,0,Math.exp(e.deltaY*.0012),0,0)},{passive:false});
 for(const id of['stickL','stickR']){const el=$(id),knob=el.firstElementChild;let pid=null;
  const at2=e=>{const r=el.getBoundingClientRect();let x=(e.clientX-r.left-r.width/2)/40,y=(e.clientY-r.top-r.height/2)/40;const m=Math.hypot(x,y);if(m>1){x/=m;y/=m}stick[id]=[x,y];knob.style.transform=`translate(${x*30}px,${y*30}px)`;wake()};
  const off=e=>{if(e.pointerId!==pid)return;pid=null;stick[id]=[0,0];knob.style.transform=''};
  el.onpointerdown=e=>{pid=e.pointerId;el.setPointerCapture(pid);at2(e)};el.onpointermove=e=>{if(e.pointerId===pid)at2(e)};el.onpointerup=el.onpointercancel=off}
 const tr=$('track'),thumb=tr.querySelector('b');
 const showThumb=()=>{const L=plen(geo(S.h).line);thumb.style.top=`calc(22px + (100% - 76px) * ${1-along/L})`};
 function slide(d){const G=geo(S.h),turnBy=heading(d)-heading(along),o=cam.position.clone().sub(camT);along=d;const a=Math.atan2(o.z,o.x)+turnBy,flat=Math.hypot(o.x,o.z),p=at(G.line,d);
  camT.copy(V(p,1));cam.position.set(camT.x+Math.cos(a)*flat,camT.y+o.y,camT.z+Math.sin(a)*flat);safe(cam.position);showThumb();aimCam()}
 // behind a point on the hole, looking the way it plays
 function seat(){const a=heading(along),p=at(geo(S.h).line,along);camT.copy(V(p,1));cam.position.set(camT.x-Math.cos(a)*62,camT.y+26,camT.z-Math.sin(a)*62);safe(cam.position);showThumb();aimCam()}
 {let pid=null;const go2=e=>{const r=tr.getBoundingClientRect(),q=1-Math.max(0,Math.min(1,(e.clientY-r.top-38)/(r.height-76)));cancel();slide(q*plen(geo(S.h).line))};
  tr.onpointerdown=e=>{pid=e.pointerId;tr.setPointerCapture(pid);go2(e)};tr.onpointermove=e=>{if(e.pointerId===pid)go2(e)};tr.onpointerup=tr.onpointercancel=()=>pid=null}
 const show=()=>{$('tri').hidden=free||live.tri||!!live.drop;$('ctl').hidden=!free;$('ctl').textContent=mode==='sticks'?'Use slider':'Use sticks';$('stickL').hidden=$('stickR').hidden=!free||mode!=='sticks';tr.hidden=!free||mode!=='slider'};
 $('ctl').onclick=()=>{mode=mode==='sticks'?'slider':'sticks';show();if(mode==='slider'){cancel();along=Math.min(along,plen(geo(S.h).line));seat()}};
 const setFree=v=>{if(v&&anim){cancel();scene()}free=v;$('free').textContent=v?'Done':'Free cam';$('free').classList.toggle('on',v);keys.clear();stick.stickL=[0,0];stick.stickR=[0,0];show();
  if(v){cancel();flying=false;along=0;if(mode==='slider')seat();else{const f=camT.clone().sub(cam.position);camT.copy(cam.position).add(f);draw3()}}};

 return{isFree:()=>free,sync,bandLabels,refresh:()=>{if(built!==S.h||!camT)return false;scene();return true},busy:()=>!!(st||anim||live.drag!=null),fly,draw:draw3,setFree,
  // used to compare renders against the video frames
  look:(u,v,y,u2,v2)=>{cancel();const k=H.k,a=H.T([v*k,-u*k]),b=H.T([v2*k,-u2*k]);set([V(a,y),V(b,1)]);draw3()},stop:cancel}
}
try{if(window.THREE)G3=make3()}catch(e){console.warn(e);G3=null}
if(!G3)['fly','topv','free','tri'].forEach(i=>$(i).hidden=true);
$('fly').onclick=()=>{if(G3){zoom=false;G3.setFree(false);render();G3.fly()}};
$('topv').onclick=()=>{top3=!top3;zoom=false;$('topv').textContent=top3?'3D view':'Top view';if(G3)G3.setFree(false);render()};
$('free').onclick=()=>{if(!G3)return;const v=!G3.isFree();G3.setFree(v);if(!v)render()};
if(G3)$('zoom').hidden=true;
S.p=turn();render();addEventListener('resize',()=>G3?G3.draw():render());if(G3&&!(S.hist||[]).some(a=>a[0]===S.h))G3.fly();
// first time on this phone: ask for name, handicap and yardages
if(!location.hash.startsWith('#join-')&&(NET?NET.me!=null&&!(S.prof||{})[NET.me]:!S.skip&&!Object.keys(S.prof||{}).length))profile(NET?NET.me:S.p);
