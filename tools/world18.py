import json,base64,numpy as np
from scipy import ndimage
full=np.load('ground.npy');d=np.load('dsm.npy');o=json.load(open('old.json'));G=json.load(open('geo.json'));H=json.load(open('holes18.json'));A=json.load(open('align18.json'))
c=np.array(o['B'],float)[:,:2].mean(0);K=o['K']
ground=ndimage.gaussian_filter(full,.6)
canopy=ndimage.maximum_filter(np.clip(np.nan_to_num(d,nan=0)-full,0,35),5)
samp=lambda M,p:ndimage.map_coordinates(M,[p[:,1],p[:,0]],order=1,mode='nearest')
nm=nb=0;moves_all=[];maps=[]
dog=ndimage.gaussian_filter(full,5)-ndimage.gaussian_filter(full,1)
D=np.clip(ndimage.gaussian_filter(np.clip(dog,0,.5),1.2)/.15,0,2)
pts=[]
for h in range(18):
    q=H[h];L=np.array(q['line']);x0,x1=L[:,0].min()-97,L[:,0].max()+97;z0,z1=L[:,1].min()-72,L[:,1].max()+57
    def world2r(X):
        if 'ml' in q:
            a=A[h];u,v=-X[:,1],X[:,0];f=np.array(q['f']);r=np.array([-f[1],f[0]])
            px=np.array(q['T'])+(u[:,None]*f+v[:,None]*r)/q['s']
            R=np.array([[np.cos(a['rot']),-np.sin(a['rot'])],[np.sin(a['rot']),np.cos(a['rot'])]])
            return (px-a['pivot'])@R.T*a['s']*a['sc']+a['anchor']+[a['dx'],a['dy']]
        t=np.array(G[h]['t']);p=np.array(G[h]['p']);ax=(p-t)/np.linalg.norm(p-t);perp=np.array([-ax[1],ax[0]])
        u,v=-X[:,1]/q['k'],X[:,0]/q['k']
        old=t+(u[:,None]*ax+v[:,None]*perp)/K
        return (old-c)*K*.9144+[694,1218]+[0,5]
    moves=[]
    for poly in q['gb']:
        P=np.array(poly);best=(0,0,0)
        base=samp(D,world2r(P)).mean()
        for du in np.arange(-8,8.1,1):
            for dv in np.arange(-8,8.1,1):
                m=samp(D,world2r(P+[dv,du])).mean()-.012*np.hypot(du,dv)
                if m>best[0]:best=(m,dv,du)
        ok=best[0]>.55 and best[0]>base+.08
        moves.append([float(best[1]),float(best[2])] if ok else [0,0])
    nm+=sum(1 for m in moves if m!=[0,0]);nb+=len(moves)
    moves_all.append(moves)
    o0,ox,oz=world2r(np.array([[0,0],[1,0],[0,1]],float))
    maps.append((ox-o0,oz-o0,o0));pts.append(world2r(L))
allp=np.vstack(pts);mid=(allp.min(0)+allp.max(0))/2
lo=(allp.min(0)-mid)/.9144-150;hi=(allp.max(0)-mid)/.9144+150
A=[]
for ex,ez,o0 in maps:
    t=(o0-mid)/.9144
    A.append([ex[0]/.9144,ez[0]/.9144,ex[1]/.9144,ez[1]/.9144,float(t[0]),float(t[1])])
    print('scale %.3f angle %.0f'%(np.hypot(ex[0],ex[1])/.9144,np.degrees(np.arctan2(ex[1],ex[0]))),end='; ')
def grid(step,M):
    nx,nz=int(np.ceil((hi[0]-lo[0])/step))+1,int(np.ceil((hi[1]-lo[1])/step))+1
    xs,zs=np.meshgrid(lo[0]+np.arange(nx)*step,lo[1]+np.arange(nz)*step)
    return nx,nz,samp(M,np.c_[xs.ravel(),zs.ravel()]*.9144+mid)
nx,nz,z=grid(1.8,ground)
tall=ndimage.maximum_filter(np.clip(np.nan_to_num(d,nan=0)-full,0,35),3)
cx,cz,cn=grid(3.6,tall)
b=lambda a:base64.b64encode(a.tobytes()).decode()
W=dict(E0=float(483800+mid[0]),N0=float(168100-mid[1]),x0=float(lo[0]),z0=float(lo[1]),step=1.8,nx=nx,nz=nz,cstep=3.6,cx=cx,cz=cz,d=b(np.round((z-z.min())*100).astype('<i2')),c=b(np.clip(np.round(cn*1.0936),0,255).astype(np.uint8)))
LID=[dict(b=m,A=[float(v) for v in a]) for m,a in zip(moves_all,A)]
open('/tmp/build/heights.js','w').write('const LID='+json.dumps(LID,separators=(',',':'))+',WD='+json.dumps(W,separators=(',',':'))+';\n')
print('\nworld',hi-lo,nx,nz,'relief',z.max()-z.min(),'bunkers',nm,nb)
