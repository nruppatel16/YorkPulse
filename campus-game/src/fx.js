/* Air, film look and reflections. */
import * as THREE from "three";
import { Pass, FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";
import { Builder, G, clamp, damp, rng } from "./builder.js";
import { NOISE } from "./glsl.js";

/* ---- air: lamp halos, headlight beams, mist and sun shafts, from the depth buffer ---- */
const FSV = "varying vec2 uv0; void main(){ uv0=uv; gl_Position=vec4(position.xy,0.,1.); }";
export class AirPass extends Pass {
  constructor(camera, lamps) {
    super(); this.cam = camera; this.lamps = lamps; this.need = 0; this.near = Array.from({ length: 8 }, () => new THREE.Vector4());
    this.u = { tD: { value: null }, tZ: { value: null }, day: G.day, iP: { value: new THREE.Matrix4() }, cW: { value: new THREE.Matrix4() }, L: { value: this.near }, hP: { value: new THREE.Vector3() }, hD: { value: new THREE.Vector3(0, 0, 1) }, hO: { value: 0 }, dusk: { value: 0 }, mist: { value: .5 }, sun: { value: new THREE.Vector3() }, time: G.time, uSun: G.sun, pV: { value: new THREE.Matrix4() }, mb: { value: 0 }, safe: { value: 9 }, foc: { value: 8 }, ap: { value: 0 }, asp: { value: 1 } }; this.now = new THREE.Matrix4(); this.cut = true;
    this.fs = new FullScreenQuad(new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: this.u, vertexShader: FSV, fragmentShader: `uniform sampler2D tD,tZ; uniform mat4 iP,cW; uniform vec4 L[8]; uniform vec3 hP,hD,sun,uSun; uniform float hO,dusk,day,mist,time,mb,safe,foc,ap,asp; uniform mat4 pV; varying vec2 uv0; ${NOISE}
      float dist(vec2 u){ float z=texture2D(tZ,u).r; vec4 v=iP*vec4(u*2.-1.,z*2.-1.,1.); return z>=.99999?420.:min(length(v.xyz/v.w),420.); }
      float coc(float D){ float e=abs(D-foc)-foc*(D>foc?.3:.22); return ap*clamp(e/max(D,.4),0.,D<foc?1.6:1.); }
      /* the camera itself: shutter blur from its own movement, then a lens that is only sharp at one distance */
      vec3 lens(vec3 c,float D,vec3 wp,float dit){
        if(mb>.0){ vec4 q=pV*vec4(wp,1.); vec2 ve=(uv0-(q.xy/q.w*.5+.5))*mb*smoothstep(safe,safe+4.,D); float l=length(ve); if(q.w>0.&&l>.0012){ ve*=min(1.,.052/l); vec3 s=c; for(int i=0;i<11;i++) s+=min(texture2D(tD,uv0+ve*((float(i)+dit)/11.-.5)).rgb,vec3(8.)); c=s/12.; } }
        float r=coc(D); if(r>.0006){ vec3 s=c; float w=1.; float a=dit*6.283; for(int i=0;i<26;i++){ a+=2.39996; float k=sqrt((float(i)+.5)/26.)*r; vec2 u=uv0+vec2(cos(a)/asp,sin(a))*k; float E=dist(u); float ok=E>D-.6?1.:smoothstep(k*.5,k,coc(E)); vec3 x=min(texture2D(tD,u).rgb,vec3(9.)); ok*=1.+.6*min(max(x.r,max(x.g,x.b)),4.); s+=x*ok; w+=ok; } c=mix(c,s/w,smoothstep(.0006,.0014,r)); }
        return c; }
      void main(){ vec3 c=texture2D(tD,uv0).rgb; float z=texture2D(tZ,uv0).r; vec4 v=iP*vec4(uv0*2.-1.,z*2.-1.,1.); vec3 vp=v.xyz/v.w; float D=z>=.99999?420.:min(length(vp),420.); vec3 ro=cW[3].xyz, rd=normalize(mat3(cW)*normalize(vp)); float dit=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))); if(mb>.0||ap>.0) c=lens(c,D,ro+rd*D,dit);
        vec3 a=vec3(0.); for(int i=0;i<8;i++){ vec3 q=ro-L[i].xyz; float b=dot(rd,q); float s=1./sqrt(max(dot(q,q)-b*b,0.)+.35); a+=vec3(1.,.62,.28)*s*(atan((D+b)*s)-atan(b*s))*L[i].w*.05*(1.-day*.96); }
        if(hO>.01&&day<.95){ float M=min(D,46.),st=M/14.; float h=0.; for(int i=0;i<14;i++){ vec3 p=ro+rd*(float(i)+dit)*st, w=p-hP; float al=dot(w,hD); if(al>0.&&al<44.){ float r=length(w-hD*al); h+=smoothstep(.5+al*.3,al*.05,r)/(1.+al*al*.03)*(.55+.7*n31(p*.55+vec3(time*.5,0.,time*.3)))*st; } } a+=vec3(1.,.9,.72)*h*.045*hO*(1.-day); }
        float hf=clamp((1.-exp(-max(rd.y,-.2)*0.-D*.0042))*exp(-max(ro.y+rd.y*D*.35,0.)*.028),0.,1.); float m=max(dot(rd,uSun),0.); a+=vec3(.05,.055,.12)*(1.-dusk)*(1.-day)*hf;
        if(day>.01){ float far=step(.99999,z), hd=(1.-exp(-max(D-30.,0.)*.00125))*exp(-max(ro.y+rd.y*D*.35,0.)*.005); vec3 hc=mix(vec3(.6,.74,.88),vec3(1.,.95,.84),pow(m,5.)); c=mix(c,hc,hd*mix(.8,0.,far)*day); }
        /* golden hour: the far end of a street dissolves into the glow around the sun */
        if(dusk>.01){ float far=step(.99999,z), dn=mix(.0021,.0078,pow(m,6.)), hd=(1.-exp(-D*dn))*exp(-max(ro.y+rd.y*D*.35,0.)*.016); vec3 hc=mix(vec3(.11,.06,.05),vec3(.92,.42,.12),pow(m,10.))+vec3(.2,.08,.02)*pow(m,3.); c=mix(c,hc,hd*mix(.92,.12,far)*dusk); }
        if(dusk>.02&&sun.z>0.){ vec2 d=(sun.xy-uv0)/20.; vec2 t=uv0+d*dit; float g=0.,k=1.; for(int i=0;i<20;i++){ vec2 u=clamp(t,0.,1.); g+=step(.99999,texture2D(tZ,u).r)*k; k*=.93; t+=d; } a+=vec3(1.,.5,.18)*g*.019*pow(m,6.)*dusk*sun.z*smoothstep(3.,70.,D); }
        gl_FragColor=vec4(c*(1.-hf*.12*mist)+a*mist,1.); }` }));
  }
  update(eye, dusk, mist, car) {
    if (--this.need < 0) { this.need = 8; this.pick = [...this.lamps].sort((a, b) => (a[0] - eye.x) ** 2 + (a[1] - eye.z) ** 2 - (b[0] - eye.x) ** 2 - (b[1] - eye.z) ** 2).slice(0, 9); } const last = this.pick[8], R9 = Math.min(75, Math.hypot(last[0] - eye.x, last[1] - eye.z, 5 - eye.y)); this.near.forEach((v, i) => { const p = this.pick[i], d = Math.hypot(p[0] - eye.x, p[1] - eye.z, 5 - eye.y); v.set(p[0], 5.05, p[1], clamp((R9 - d) / 9, 0, 1)); });
    const u = this.u; u.dusk.value = dusk; u.mist.value = mist; u.hO.value = car.glow; car.lamp.getWorldPosition(u.hP.value); u.hD.value.set(Math.sin(car.yaw), -.05, Math.cos(car.yaw)).normalize();
    const s = u.sun.value.copy(G.sun.value).multiplyScalar(900).add(eye).project(this.cam), on = s.z < 1; s.set(s.x * .5 + .5, s.y * .5 + .5, on ? clamp(1.6 - Math.max(Math.abs(s.x), Math.abs(s.y)) * .6, 0, 1) : 0);
  }
  /* what the lens is looking at: focus distance, how shallow, how much shutter blur */
  shoot(focus, shallow, shutter, safe, dt) { const u = this.u; u.foc.value = this.cut ? focus : damp(u.foc.value, focus, 5, dt); u.ap.value = this.cut ? shallow : damp(u.ap.value, shallow, 3, dt); u.mb.value = this.cut ? 0 : shutter; u.safe.value = safe; u.asp.value = this.cam.aspect; }
  render(renderer, write, read) { this.now.multiplyMatrices(this.cam.projectionMatrix, this.cam.matrixWorldInverse); if (this.cut) { this.u.pV.value.copy(this.now); this.cut = false; } this.frame(renderer, write, read); this.u.pV.value.copy(this.now); }
  frame(renderer, write, read) { this.u.tD.value = read.texture; this.u.tZ.value = read.depthTexture; this.u.iP.value.copy(this.cam.projectionMatrixInverse); this.u.cW.value.copy(this.cam.matrixWorld); renderer.setRenderTarget(this.renderToScreen ? null : write); this.fs.render(renderer); }
}
/* ---- film look: print curve, split toning, anamorphic streaks, halation, vignette, grain ---- */
export class GradePass extends Pass {
  constructor(bloom) { super(); this.bloom = bloom; this.u = { t: { value: null }, s: { value: null }, h: { value: null }, day: G.day, amt: { value: 1 }, rush: { value: 0 }, dusk: { value: 0 }, time: G.time }; this.fs = new FullScreenQuad(new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: this.u, vertexShader: FSV, fragmentShader: `uniform sampler2D t,s,h; uniform float amt,dusk,day,time,rush; varying vec2 uv0; void main(){ vec2 q=uv0-.5; float e=dot(q,q)*amt*.006; vec3 o=texture2D(t,uv0).rgb, c=vec3(texture2D(t,uv0-q*e).r,o.g,texture2D(t,uv0+q*e).b);
      if(rush>.01){ float k=smoothstep(.2,.62,length(q*vec2(1.,.82)))*rush; if(k>.01){ float j=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))); vec3 s=c; for(int i=0;i<9;i++) s+=texture2D(t,uv0-q*(float(i)+j)*.013*k).rgb; c=s*.1; } }
      vec3 st=vec3(0.); for(int i=-7;i<=7;i++){ float f=float(i); st+=max(texture2D(s,uv0+vec2(f*.021,0.)).rgb-.25,0.)*exp(-abs(f)*.34); } st*=.16; st=st/(1.+st); vec3 ha=texture2D(h,uv0).rgb; ha=ha/(1.+ha); c=1.-(1.-clamp(c,0.,1.))*(1.-st*vec3(.35,.62,1.)*.62*amt)*(1.-ha*vec3(.12,.035,.01)*amt);
      vec3 k=c*c*(3.-2.*c); c=mix(c,k,mix(mix(.5,.74,dusk),.34,day)); float l=dot(c,vec3(.2126,.7152,.0722)); vec3 lo=mix(vec3(-.024,.012,.034),vec3(.006,.002,.014),dusk), hi=mix(vec3(1.075,1.005,.905),vec3(1.1,1.,.86),dusk); lo=mix(lo,vec3(-.004,.002,.01),day); hi=mix(hi,vec3(1.03,1.005,.965),day); c+=lo*(1.-smoothstep(0.,.42,l))*(.35+l*2.2); c*=mix(vec3(1.),hi,smoothstep(.28,.9,l)); c=mix(vec3(l),c,mix(mix(1.12,.9,dusk),1.1,day)); c=c*.982+.007;
      c*=1.-smoothstep(.3,.98,length(q*vec2(1.,1.08)))*mix(.66,.34,day); vec2 gp=gl_FragCoord.xy+fract(floor(time*24.)*vec2(.37,.71))*311.; float g=fract(sin(dot(gp,vec2(12.9898,78.233)))*43758.5453)-.5; c+=g*.03*(1.-l*.8); gl_FragColor=vec4(mix(o,c,amt),1.); }` })); }
  render(renderer, write, read) { this.u.t.value = read.texture; this.u.s.value = this.bloom.renderTargetsVertical[1].texture; this.u.h.value = this.bloom.renderTargetsVertical[3].texture; renderer.setRenderTarget(this.renderToScreen ? null : write); this.fs.render(renderer); }
}

/* what the car paint reflects: the live sky plus a ring of lit windows */
export function makeEnv(renderer, sky, U) {
  const s = new THREE.Scene(), m = new THREE.Mesh(sky.geometry, sky.material); m.frustumCulled = false; s.add(m); const r = rng(4), b = new Builder(); b.box(0, -6, 0, 400, .1, 400, "#0b0e1c", { glow: 1 }); for (let i = 0; i < 70; i++) { const a = r() * 6.28, d = 55 + r() * 40, h = 8 + r() * 34, x = Math.sin(a) * d, z = Math.cos(a) * d; if (z > 30) continue; b.block(x, -5, z, 11, h, 11, "#10152c", { glow: 1 }); for (let k = 0; k < 9; k++) b.box(x * .88, -3 + r() * h, z * .88, 1.6 + r() * 3, .7, 1.6 + r() * 3, r() < .75 ? "#ffc27a" : "#9fd0ff", { glow: 3.5 }); } for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; b.ball(Math.sin(a) * 14, 7, Math.cos(a) * 14, .9, "#ffc26b", { glow: 16, seg: 8 }); } b.build(s);
  const s2 = new THREE.Scene(), m2 = new THREE.Mesh(sky.geometry, sky.material); m2.frustumCulled = false; s2.add(m2); { const d = new Builder(); d.box(0, -6, 0, 400, .1, 400, "#77796f", { glow: .8 }); for (let i = 0; i < 46; i++) { const a = r() * 6.28, q = 60 + r() * 50, h = 6 + r() * 30, x = Math.sin(a) * q, z = Math.cos(a) * q; if (z > 34) continue; d.block(x, -5, z, 11, h, 11, ["#a8a491", "#7f8f5e", "#b9b3a5", "#6d8a52"][i % 4], { glow: .8 }); } d.build(s2); }
  const g = new THREE.PMREMGenerator(renderer), old = [U.dusk.value, U.day.value, G.sun.value.clone()], out = [0, 1, 2].map(k => { U.dusk.value = k === 1 ? 1 : 0; U.day.value = k === 2 ? 1 : 0; if (k === 2) G.sun.value.set(-.52, .7, .49).normalize(); return g.fromScene(k === 2 ? s2 : s, .012, .1, 1000).texture; }); [U.dusk.value, U.day.value] = old; G.sun.value.copy(old[2]); g.dispose(); return out;
}
