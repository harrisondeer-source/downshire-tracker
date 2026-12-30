# pin each hole map by two LIDAR points: the green (from align18) and the real tee platform
import json,numpy as np
H=json.load(open('/tmp/lidar/holes18.json'));A=json.load(open('/tmp/tee/align.before.json'));O=json.load(open('/tmp/tee/h0.json'))
exec(open('/tmp/tee/fit.py').read().split('out={}')[0].split('\n',2)[2].split('H=json')[0]) if 0 else None
src=open('/tmp/tee/fit.py').read();C=eval(src[src.index('C={')+2:src.index('\nout=')])
for h in range(18):
    a=A[h];q=H[h]
    o=np.array([int(O[h]['line'][0][0])-40,int(O[h]['line'][0][1])-40]);
    if h==9:f,b=np.array([907.17,1354.5]),np.array([928.5,1376.5])
    elif h==10:o=np.array([632.,936.]);f,b=np.array([55,96.])-.5+o,np.array([36,98.])-.5+o
    else:f,b=[np.array(p,float)-.5+o for p in C[h+1]]
    pin=np.array(a['anchor'],float)+[a['dx'],a['dy']];v=np.array(q['T'])-np.array(a['pivot']);r=np.linalg.norm(v)*q['s']*.9144
    S=[f+(b-f)*k for k in np.linspace(0,1,401)];p=min(S,key=lambda p:abs(np.linalg.norm(p-pin)-r));w=p-pin
    rot=np.arctan2(w[1],w[0])-np.arctan2(v[1],v[0]);d=(rot-a['rot']+np.pi)%(2*np.pi)-np.pi
    sc=np.linalg.norm(w)/r;print(h+1,'turn',round(np.degrees(d),1),'deg  scale',a['sc'],'->',round(sc,3))
    a['rot']=a['rot']+d;a['s']=q['s']*.9144;a['sc']=sc
json.dump(A,open('/tmp/lidar/align18.json','w'))
