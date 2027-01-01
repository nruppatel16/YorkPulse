/* The sky dome: day, golden hour and night in one shader. */
import * as THREE from "three";
import { NOISE, SCATTER } from "./glsl.js";

export function makeSky(scene, U) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(760, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: U,
    vertexShader: "varying vec3 d; void main(){ d=normalize(position); vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }",
    fragmentShader: `uniform float time,dusk,day,storm,flash; varying vec3 d; ${NOISE} ${SCATTER} float h(vec3 p){ return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453); }
      void main(){ vec3 n=normalize(d); float y=n.y; vec3 top=mix(vec3(.012,.022,.08),vec3(.13,.2,.4),dusk), mid=mix(vec3(.05,.05,.17),vec3(.62,.4,.38),dusk), hz=mix(vec3(.24,.13,.25),vec3(1.2,.63,.28),dusk);
      vec3 c=mix(mid,top,smoothstep(.08,.6,y)); c=mix(hz,c,smoothstep(-.03,.2,y));
      if(dusk>.01){ vec3 at=scatter(n); float sm=dot(n,SUND); float sp=max(sm,0.); at=at*vec3(.62,.4,.24)+vec3(6.,3.3,1.2)*smoothstep(.9991,.9996,sm)+vec3(.95,.45,.12)*pow(sp,260.)+vec3(.42,.17,.04)*pow(sp,24.)+vec3(.12,.045,.012)*pow(sp,5.); c=mix(c,c*.42+at*.6,dusk); }
      float cl=0.; if(storm>.01||dusk>.01){ vec2 q=n.xz/(max(n.y,0.)+.16)*1.3; float m=fbm3(vec3(q*1.1+time*.012,time*.01)); m+=.5*fbm3(vec3(q*3.1-time*.02,4.)); cl=smoothstep(.82-.34*storm,1.12-.2*storm,m)*smoothstep(-.02,.12,y)*max(storm,dusk*.55); vec3 cc=mix(vec3(.075,.07,.13),mix(vec3(.2,.13,.15),vec3(1.35,.62,.24),pow(max(dot(n,SUND)*.5+.5,0.),7.)),dusk); cc=mix(cc,cc*.6+vec3(.02,.02,.04),storm); c=mix(c,cc*(1.15-.4*m),cl*.86); }
      c+=vec3(.55,.6,.95)*flash*(.35+cl);
      vec3 g=floor(n*170.); float s=h(g); vec3 f=fract(n*170.)-.5; float st=step(.9945,s)*smoothstep(.42,.05,length(f))*(.55+.45*sin(time*1.4+s*900.)); c+=st*smoothstep(.06,.3,y)*mix(1.3,.2,dusk)*(1.-cl)*(1.-day);
      vec3 md=normalize(vec3(.42,.5,-.76)); float mo=dot(n,md); c+=(1.-dusk)*(1.-day)*(1.-cl*.8)*smoothstep(.99885,.9991,mo)*vec3(1.6,1.52,1.32)*(1.-.25*smoothstep(.2,.7,h(floor(n*90.)))); c+=(1.-dusk)*(1.-day)*pow(max(mo,0.),260.)*vec3(.22,.24,.36);
      if(day>.005){ float sm=max(dot(n,uSun),0.); vec3 b=mix(vec3(.62,.78,.94),vec3(.16,.37,.76),smoothstep(0.,.62,y)); b=mix(vec3(.86,.9,.93),b,smoothstep(-.02,.2,y)); b+=vec3(1.,.86,.62)*(.16*pow(sm,6.)+.35*pow(sm,60.))+vec3(9.,8.,6.4)*smoothstep(.9993,.9997,sm);
        vec2 q=n.xz/(max(n.y,0.)+.14); float w=time*.006; float a=fbm3(vec3(q*.75+w,1.3)), e=fbm3(vec3(q*2.6-w,4.1)); float k=a+.42*(e-.5); float cv=smoothstep(.55-.2*storm,.8-.12*storm,k)*smoothstep(0.,.16,y); float th=smoothstep(.6,1.05,k+.12*fbm3(vec3(q*6.,2.))); vec3 cc=mix(vec3(1.02,1.01,.99),vec3(.68,.73,.8),th*.8)+vec3(.4,.3,.16)*pow(sm,5.)*(1.-th); cc=mix(cc,vec3(.42,.46,.52),storm*.75); b=mix(b,vec3(.5,.55,.62),storm*.7); b=mix(b,cc,cv*.92); float ci=smoothstep(.5,.85,fbm3(vec3(q.x*.5+q.y*1.9,q.y*.35,8.)))*.35*smoothstep(.08,.4,y); b=mix(b,vec3(1.),ci*(1.-cv)*(1.-storm)); c=mix(c,b,day); }
      gl_FragColor=vec4(c,1.); }`,
  }));
  m.renderOrder = -10; m.frustumCulled = false; scene.add(m); return m;
}
