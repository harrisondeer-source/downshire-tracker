import glob,numpy as np
from PIL import Image
from scipy import ndimage
Image.MAX_IMAGE_PIXELS=None
E0,N0,E1,N1=483800,165600,486000,168100
out=np.full((N1-N0,E1-E0),np.nan,np.float32)
for d,x0,ytop in(('nw',480000,170000),('ne',485000,170000)):
    a=np.array(Image.open(glob.glob(f'/tmp/lidar/{d}/*.tif')[0]),dtype=np.float32);a[a<-100]=np.nan
    xa,xb=max(E0,x0),min(E1,x0+5000)
    out[:,xa-E0:xb-E0]=a[ytop-N1:ytop-N0,xa-x0:xb-x0]
np.save('dsm.npy',out)
h=np.where(np.isnan(out),np.nanmedian(out),out)
# strip canopy and roofs: anything standing above a morphological opening is not ground
g=h.copy()
for w,t in((5,.5),(11,.7),(21,1.2),(41,2.0)):
    o=ndimage.grey_opening(g,size=w);bad=(g-o)>t
    bad=ndimage.binary_dilation(bad,iterations=1)
    idx=ndimage.distance_transform_edt(bad,return_distances=False,return_indices=True)
    f=g[tuple(idx)];f=ndimage.uniform_filter(f,5);g=np.where(bad,f,g)
    print(w,bad.mean().round(3))
np.save('ground.npy',g.astype(np.float32))
def hs(c):
    gy,gx=np.gradient(c);return np.clip(135+(-gx+gy)*160,0,255).astype(np.uint8)
Image.fromarray(hs(g)).save('ground.jpg',quality=88)
print(out.shape,np.percentile(g,[1,50,99]))
