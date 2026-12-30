import json,numpy as np
from scipy import ndimage
full=np.load('ground.npy');d=np.load('dsm.npy');o=json.load(open('old.json'));G=json.load(open('geo.json'));H=json.load(open('holes18.json'))
c=np.array(o['B'],float)[:,:2].mean(0);K=o['K']
def old2m(p):  # old frame -> raster metres (col,row)
    return (np.array(p,float)-c)*K*.9144+[694,1218]
dog=ndimage.gaussian_filter(full,5)-ndimage.gaussian_filter(full,1)
D=np.clip(ndimage.gaussian_filter(np.clip(dog,0,.5),1.5)/.15,0,2)
tall=(np.nan_to_num(d,nan=0)-full)>2;T=ndimage.uniform_filter(tall.astype(float),9)
gm=np.sqrt(ndimage.sobel(ndimage.gaussian_filter(full,1),0)**2+ndimage.sobel(ndimage.gaussian_filter(full,1),1)**2);E=np.clip((gm-ndimage.median_filter(gm,21))/.3,0,1.5)
samp=lambda A,p:ndimage.map_coordinates(A,[p[:,1],p[:,0]],order=1,mode='nearest')
def dense(l,step):
    l=np.array(l,float);out=[]
    for a,b in zip(l[:-1],l[1:]):
        for t in np.linspace(0,1,max(2,int(np.linalg.norm(b-a)/step))):out.append(a+(b-a)*t)
    return np.array(out)
res=[]
for h in range(18):
    h0=H[h]
    if 'ml' in h0:
        s=h0['s']*.9144  # map px -> metres
        ml=np.array(h0['ml'],float);ot=old2m(G[h]['t']);op=old2m(G[h]['p'])
        gc=np.mean(h0['mg'],0)
        base=np.arctan2(*(op-ot)[::-1])-np.arctan2(*(ml[-1]-ml[0])[::-1])
        bk=np.array([b[:2] for b in h0['mb']],float)
        ring=[]
        for x,y,rx,ry,*rest in h0['mb']:
            a=rest[0] if rest else 0
            t=np.linspace(0,2*np.pi,20,endpoint=False);q=np.radians(a)
            ex=rx*np.cos(t);ey=ry*np.sin(t);ring+=list(np.c_[x+ex*np.cos(q)-ey*np.sin(q),y+ex*np.sin(q)+ey*np.cos(q)])
        green=dense(h0['mg']+[h0['mg'][0]],3);line=dense(ml,8)[3:-3]
        pivot=ml[-1];anchor=op
        def place(P,rot,dx,dy,sc):
            R=np.array([[np.cos(rot),-np.sin(rot)],[np.sin(rot),np.cos(rot)]]);return (P-pivot)@R.T*s*sc+anchor+[dx,dy]
        best=(-9,)
        def score(rot,dx,dy,sc):
            return 1.0*samp(D,place(bk,rot,dx,dy,sc)).mean()+.6*samp(E,place(np.array(ring),rot,dx,dy,sc)).mean()+.8*samp(E,place(green,rot,dx,dy,sc)).mean()-2.0*samp(T,place(line,rot,dx,dy,sc)).mean()-.00006*(dx*dx+dy*dy)-.02*(np.degrees(rot-base)/4)**2
        for dr in np.radians(np.arange(-14,14.1,1)):
            LIM=16 if h==3 else (28 if h>8 else 44)
            for dx in range(-LIM,LIM+1,4):
                for dy in range(-LIM,LIM+1,4):
                    v=score(base+dr,dx,dy,1)
                    if v>best[0]:best=(v,base+dr,dx,dy,1)
        for _ in range(2):
            v0,r0,x0,y0,s0=best
            for dr in np.radians(np.arange(-1.5,1.6,.5)):
                for dx in np.arange(x0-4,x0+5,1):
                    for dy in np.arange(y0-4,y0+5,1):
                        for sc in(.97,.985,1,1.015,1.03):
                            v=score(r0+dr,dx,dy,sc)
                            if v>best[0]:best=(v,r0+dr,dx,dy,sc)
        v,rot,dx,dy,sc=best
        res.append(dict(rot=float(rot),dx=float(dx),dy=float(dy),sc=float(sc),anchor=list(anchor),pivot=list(pivot),s=s,score=float(v),dr=float(np.degrees(rot-base))))
        print(h+1,round(v,2),'rot',round(np.degrees(rot-base),1),'shift',dx,dy,'sc',sc)
    else:res.append(None)
# holes 10/11: pinned by cross-matching neighbouring hole maps (free search drifts ~30 m)
for i,r in json.load(open('fix18.json')).items():res[int(i)]=r
json.dump(res,open('align18.json','w'))
# overlay check
from PIL import Image,ImageDraw
gy,gx=np.gradient(full);img=np.clip(135+(-gx+gy)*200-T*60,0,255).astype(np.uint8)
im=Image.fromarray(img).convert('RGB').resize((full.shape[1]*2,full.shape[0]*2));dr=ImageDraw.Draw(im)
tiles=[]
for h in [h for h in range(18) if res[h]]:
    a=res[h];R=np.array([[np.cos(a['rot']),-np.sin(a['rot'])],[np.sin(a['rot']),np.cos(a['rot'])]])
    pl=lambda P:(np.array(P,float)-a['pivot'])@R.T*a['s']*a['sc']+a['anchor']+[a['dx'],a['dy']]
    col=(255,255,0)
    dr.line([tuple(p*2) for p in pl(H[h]['ml'])],fill=(255,80,80),width=1)
    dr.line([tuple(p*2) for p in pl(H[h]['mg']+[H[h]['mg'][0]])],fill=col,width=2)
    for x,y,rx,ry,*rest in H[h]['mb']:
        ang=rest[0] if rest else 0
        t=np.linspace(0,2*np.pi,24);q=np.radians(ang);ex=rx*np.cos(t);ey=ry*np.sin(t)
        dr.line([tuple(p*2) for p in pl(np.c_[x+ex*np.cos(q)-ey*np.sin(q),y+ex*np.sin(q)+ey*np.cos(q)])],fill=(0,255,255),width=2)
    m=pl([H[h]['ml'][-1]])[0]*2;dr.text((m[0]+12,m[1]),str(h+1),fill=(255,0,0))
    tiles.append(im.crop((int(m[0])-130,int(m[1])-130,int(m[0])+130,int(m[1])+130)).resize((520,520)))
sheet=Image.new('RGB',(1560,520*((len(tiles)+2)//3)))
for i,t in enumerate(tiles):ImageDraw.Draw(t).text((8,8),str(i+1),fill=(255,255,0));sheet.paste(t,((i%3)*520,(i//3)*520))
sheet.save('greens18.jpg',quality=88);im.save('all18.jpg',quality=85)
