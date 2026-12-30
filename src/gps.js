// GPS to map position. WGS84 -> OSGB36 British National Grid -> map yards.
// Helmert shift plus a local OSTN15 correction for Downshire (-1.15 m E, -0.07 m N) and the LIDAR half-pixel offset.
function toBNG(lat,lon){const r=Math.PI/180,f=lat*r,l=lon*r;
 let a=6378137,b=6356752.314245,e2=1-b*b/(a*a),v=a/Math.sqrt(1-e2*Math.sin(f)**2),x=v*Math.cos(f)*Math.cos(l),y=v*Math.cos(f)*Math.sin(l),z=v*(1-e2)*Math.sin(f);
 const s=1+20.4894e-6,sec=r/3600,rx=-.1502*sec,ry=-.247*sec,rz=-.8421*sec;
 [x,y,z]=[-446.448+x*s-y*rz+z*ry,125.157+x*rz+y*s-z*rx,-542.06-x*ry+y*rx+z*s];
 a=6377563.396;b=6356256.909;e2=1-b*b/(a*a);const p=Math.hypot(x,y);let la=Math.atan2(z,p*(1-e2));
 for(let i=0;i<8;i++){v=a/Math.sqrt(1-e2*Math.sin(la)**2);la=Math.atan2(z+e2*v*Math.sin(la),p)}
 return gridBNG(la,Math.atan2(y,x))}
function gridBNG(la,lo){const r=Math.PI/180,a=6377563.396,b=6356256.909,F=.9996012717,f0=49*r,l0=-2*r,e2=1-b*b/(a*a),n=(a-b)/(a+b),
 s=Math.sin(la),c=Math.cos(la),t=Math.tan(la)**2,v=a*F/Math.sqrt(1-e2*s*s),rho=a*F*(1-e2)/Math.pow(1-e2*s*s,1.5),h=v/rho-1,d=la-f0,m=la+f0,
 M=b*F*((1+n+1.25*n*n+1.25*n**3)*d-(3*n+3*n*n+2.625*n**3)*Math.sin(d)*Math.cos(m)+(1.875*n*n+1.875*n**3)*Math.sin(2*d)*Math.cos(2*m)-35/24*n**3*Math.sin(3*d)*Math.cos(3*m)),
 g=lo-l0;
 return[400000+v*c*g+v/6*c**3*(v/rho-t)*g**3+v/120*c**5*(5-18*t+t*t+14*h-58*t*h)*g**5,
  M-100000+v/2*s*c*g*g+v/24*s*c**3*(5-t+9*h)*g**4+v/720*s*c**5*(61-58*t+t*t)*g**6]}
const gpsToMap=(lat,lon)=>{const[E,N]=toBNG(lat,lon);return[(E-1.15-WD.E0-.5)/.9144,(WD.N0-.5-N+.07)/.9144]};
