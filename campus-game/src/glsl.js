/* Shader pieces shared by the sky, lake, road and materials. */
export const NOISE = `
float h31(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
float n31(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm3(vec3 p){ return n31(p)*.55+n31(p*2.03+7.1)*.29+n31(p*4.1+3.7)*.16; }`;

/* Single-scattering atmosphere: Rayleigh gives the blue overhead, Mie the glow around a low sun. */
export const SCATTER = `
uniform vec3 uSun;
#define SUND uSun
float exitD(vec3 o,vec3 d,float r){ float b=dot(o,d); return -b+sqrt(max(0.,b*b-dot(o,o)+r*r)); }
vec3 scatter(vec3 d){ d.y=max(d.y,.004); d=normalize(d); vec3 o=vec3(0.,6371.3,0.); float L=exitD(o,d,6431.)/9.; vec3 bR=vec3(.0058,.0135,.0331); float bM=.011; vec3 R=vec3(0.),M=vec3(0.); float oR=0.,oM=0.;
 for(int i=0;i<9;i++){ vec3 p=o+d*(float(i)+.5)*L; float h=length(p)-6371.; float a=exp(-h/8.)*L,b=exp(-h/1.2)*L; oR+=a; oM+=b; float l=exitD(p,SUND,6431.)/4.,lR=0.,lM=0.; for(int j=0;j<4;j++){ float k=length(p+SUND*(float(j)+.5)*l)-6371.; lR+=exp(-k/8.)*l; lM+=exp(-k/1.2)*l; } vec3 t=exp(-(bR*(oR+lR)+bM*1.1*(oM+lM))); R+=t*a; M+=t*b; }
 float m=dot(d,SUND),g=.76; float pR=.0597*(1.+m*m),pM=.1194*((1.-g*g)*(1.+m*m))/((2.+g*g)*pow(1.+g*g-2.*g*m,1.5)); return 1.-exp(-(R*bR*pR+M*bM*pM)*26.); }`;
