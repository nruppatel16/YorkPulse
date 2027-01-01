import * as THREE from "three";
import { Builder, damp, clamp, SIZE } from "./builder.js";

const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
mat.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace("#include <opaque_fragment>", "float rim=pow(1.-abs(dot(normalize(normal),normalize(vViewPosition))),2.6); outgoingLight+=rim*(diffuseColor.rgb*.8+vec3(.03,.05,.1))+diffuseColor.rgb*.2;\n#include <opaque_fragment>"); };

const STUDENT = { skin: "#dca17f", skinD: "#c98a6a", hair: "#3d2019", hairL: "#5a3324", top: "#1ba3dc", topD: "#1280b4", string: "#8bc34a", legs: "#2b3a63", shoe: "#d3d8e6", shoeA: "#1ba3dc" };

export function makePerson(look = STUDENT, hero = true) {
  const L = { ...STUDENT, ...look }, root = new THREE.Group(), parts = {}; root.scale.setScalar(SIZE);
  const part = (name, parent, x, y, z, fn) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); const b = new Builder(); fn(b); b.build(g, { material: mat }); parts[name] = g; return g; };
  const body = new THREE.Group(); root.add(body); parts.body = body;
  const hips = part("hips", body, 0, .88, 0, b => b.rbox(0, 0, 0, .4, .2, .27, .08, L.legs));
  const torso = part("torso", hips, 0, .06, 0, b => {
    b.rbox(0, .28, 0, .5, .6, .32, .13, L.top); b.rbox(0, .02, 0, .48, .1, .33, .045, L.topD);
    b.add(new THREE.TorusGeometry(.165, .065, 8, 18), 0, .56, -.02, L.topD, { rx: Math.PI / 2 - .22, sy: 1.1 }); b.ball(0, .5, -.17, .16, L.top, { sy: .9, sz: .55 });
    if (hero) { [-.075, .075].forEach(x => { b.cyl(x, .3, .172, .012, .012, .2, L.string, { seg: 6 }); b.ball(x, .3, .172, .02, L.string, { seg: 6 }); }); b.rbox(.15, .34, .158, .09, .1, .02, .008, L.string); b.rbox(0, .13, .155, .3, .17, .035, .015, L.topD); b.rbox(0, .135, .16, .27, .14, .035, .015, L.top); }
  });
  // an ordinary school backpack
  if (hero) part("bag", torso, 0, .3, -.17, b => {
    const c = "#39434f", d = "#262d37", k = "#c9a36a"; b.rbox(0, .02, -.1, .4, .5, .2, .075, c); b.rbox(0, -.09, -.205, .31, .24, .09, .035, d); b.rbox(0, .16, -.2, .33, .15, .05, .025, c);
    b.box(0, .085, -.229, .3, .012, .012, k); b.box(0, .02, -.252, .24, .01, .01, k); b.box(.1, -.005, -.256, .014, .05, .01, k); b.rbox(0, -.08, -.252, .09, .06, .012, .005, k); b.ring(0, .275, -.08, .045, .012, d, { rx: 0, seg: 16 });
    [-1, 1].forEach(s => { b.rbox(s * .15, .27, .17, .06, .05, .36, .02, d); b.rbox(s * .165, .06, .34, .058, .4, .025, .011, d); b.rbox(s * .185, -.15, .17, .05, .035, .34, .015, d); b.box(s * .165, 0, .356, .064, .02, .008, k); b.cyl(s * .215, -.2, -.1, .04, .045, .2, s > 0 ? "#6fb7c9" : d, { seg: 12 }); });
  });
  const head = part("head", torso, 0, .6, 0, b => {
    b.cyl(0, -.05, 0, .085, .095, .14, L.skinD, { seg: 12 }); b.rbox(0, .27, .005, .42, .42, .39, .165, L.skin);
    [-1, 1].forEach(s => b.ball(s * .215, .24, -.005, .06, L.skinD, { sx: .55, sy: 1.1, seg: 10 })); b.ball(0, .215, .2, .032, L.skinD, { sy: .8, seg: 8 });
    for (let i = -3; i <= 3; i++) b.ball(i * .0165, .122 + i * i * .0024, .197 - i * i * .0008, .0115, "#8a3f35", { seg: 6 });
    [-1, 1].forEach(s => b.rbox(s * .095, .352, .196, .12, .03, .03, .01, L.hair, { rz: s * -.1 }));
    b.ball(0, .355, -.045, .245, L.hair, { sy: .82, sz: 1.02 });
    if (L.long) b.rbox(0, .16, -.16, .42, .44, .16, .07, L.hair);
    // tousled hair: overlapping locks swept forward and to one side
    const lock = (x, y, z, r, h, rx, rz, c) => b.add(new THREE.ConeGeometry(r, h, 7).translate(0, h * .32, 0), x, y, z, c ? L.hairL : L.hair, { rx, rz, sz: .72 });
    for (let k = 0; k < 4; k++) { const n = [14, 13, 9, 5][k], e = [.12, .5, .88, 1.25][k]; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + k * .4, fr = Math.cos(a); if (k === 0 && fr > .35) continue; const R = .225 * Math.cos(e), x = Math.sin(a) * R * 1.02, z = Math.cos(a) * R - .035, y = .375 + Math.sin(e) * .2; const out = 2.25 - e * 1.05; lock(x, y, z, .092, .15 + (i % 3) * .02, Math.cos(a) * out + .25 * (k > 1), -Math.sin(a) * out - .18, (i + k) % 3 === 0); } }
    // fringe falling across the forehead
    [[-.175, .455, .115, 2.55, .42], [-.115, .47, .16, 2.6, .34], [-.05, .478, .18, 2.62, .22], [.02, .48, .186, 2.6, .05], [.085, .472, .175, 2.6, -.16], [.145, .458, .145, 2.55, -.34], [.19, .44, .09, 2.5, -.5]].forEach(([x, y, z, rx, rz], i) => lock(x, y, z, .062, .2 - (i % 2) * .035, rx, rz, i % 2));
    [-1, 1].forEach(s => lock(s * .205, .37, .045, .045, .16, Math.PI, 0, 0));
  });
  const eyes = part("eyes", head, 0, .272, .188, b => [-1, 1].forEach(s => { b.ball(s * .093, 0, 0, .046, "#ffffff", { sz: .4, seg: 12 }); b.ball(s * .09, -.003, .013, .03, "#4a2a1a", { sz: .4, seg: 10 }); b.ball(s * .09, -.003, .021, .017, "#120a08", { sz: .4, seg: 8 }); b.ball(s * .09 + .012, .012, .027, .0085, "#ffffff", { seg: 6 }); }));
  [-1, 1].forEach(s => {
    const n = s < 0 ? "R" : "L";
    const ua = part("arm" + n, torso, s * .29, .47, 0, b => { b.add(new THREE.CapsuleGeometry(.078, .2, 5, 12), s * .01, -.12, 0, L.top); });
    part("fore" + n, ua, s * .015, -.26, 0, b => { b.add(new THREE.CapsuleGeometry(.07, .17, 5, 12), 0, -.1, 0, L.top); b.cyl(0, -.25, 0, .066, .066, .05, L.topD, { seg: 12 }); b.rbox(0, -.3, 0, .1, .12, .1, .045, L.skin); });
    const th = part("leg" + n, hips, s * .11, -.04, 0, b => b.add(new THREE.CapsuleGeometry(.095, .28, 5, 12), 0, -.18, 0, L.legs));
    part("shin" + n, th, 0, -.4, 0, b => { b.add(new THREE.CapsuleGeometry(.082, .22, 5, 12), 0, -.13, 0, L.legs); b.rbox(0, -.375, .045, .17, .13, .32, .055, L.shoe); b.rbox(0, -.425, .045, .18, .045, .33, .02, "#ffffff"); b.rbox(0, -.34, -.03, .175, .1, .12, .03, L.shoeA); });
  });
  root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; } });

  let phase = 0, blink = 2, squash = 0, waveT = 0; const cur = {};
  const set = (k, ax, v, dt, sp = 12, own) => { if (waveT > 0 && !own && (k === "armR" || k === "foreR")) return; const id = k + ax; cur[id] = damp(cur[id] || 0, v, sp, dt); parts[k].rotation[ax] = cur[id]; };
  return {
    root, parts, resize(k) { root.scale.setScalar(k); }, wave() { waveT = 2.2; }, land(v) { squash = Math.min(.24, v * .018); }, get phase() { return phase; },
    /* s: {speed, mode: ground|air|hover|fly|sit, vy, turn, t, look, point} */
    animate(s, dt) {
      const sp = s.speed, run = clamp((sp - 4.5) / 4, 0, 1), mv = clamp(sp / 2.5, 0, 1); let bob = 0, lean = 0, pitch = 0;
      if (s.mode === "ground") {
        phase += dt * (sp > .15 ? 4.6 + sp * 1.05 : 0); const S = Math.sin(phase), A = (.52 + run * .42) * mv;
        for (const [n, k] of [["L", 1], ["R", -1]]) {
          const q = S * k; set("leg" + n, "x", -q * A - run * .12 * mv, dt, 26); set("shin" + n, "x", (Math.max(0, Math.sin(phase * 1 + (k > 0 ? 0 : Math.PI) + Math.PI * .62)) * (.75 + run * .95) + .06) * mv, dt, 26);
          set("arm" + n, "x", q * A * (.85 + run * .25), dt, 22); set("fore" + n, "x", -(.18 + run * 1.35) * mv - .1, dt, 14); set("arm" + n, "z", k * (.09 + run * .06), dt); set("leg" + n, "z", 0, dt);
        }
        bob = Math.abs(Math.cos(phase)) * (.03 + run * .05) * mv; lean = run * .2 * mv + .02 * mv; set("torso", "y", S * .09 * mv, dt, 20); set("head", "x", -lean * .6 + Math.sin(s.t * .9) * .015, dt);
        if (mv < .1) { bob = Math.sin(s.t * 2) * .006; set("head", "y", Math.sin(s.t * .5) * .22, dt, 2); } else set("head", "y", clamp(s.turn || 0, -.5, .5), dt, 6);
      } else if (s.mode === "sit") {
        for (const [n, k] of [["L", 1], ["R", -1]]) { const up = s.point && n === "R"; set("leg" + n, "x", -1.42, dt, 20); set("leg" + n, "z", k * .07, dt, 20); set("shin" + n, "x", 1.3, dt, 20); set("arm" + n, "x", up ? -1.62 : -.52, dt, 5); set("arm" + n, "z", up ? (s.look || 0) * .5 : k * .3, dt, 5); set("fore" + n, "x", up ? -.08 : -.85, dt, 5); }
        lean = -.16; set("torso", "y", 0, dt); set("head", "y", clamp(s.look || 0, -1.15, 1.15), dt, 4); set("head", "x", .1 + Math.sin(s.t * .9) * .015, dt, 4);
      } else {
        const fly = s.mode === "fly" ? clamp(sp / 20, .3, 1) : 0, air = s.mode === "air", w = Math.sin(s.t * 2.6);
        pitch = fly * 1.12; lean = air ? .08 : 0;
        for (const [n, k] of [["L", 1], ["R", -1]]) {
          set("arm" + n, "x", air ? (s.vy > 0 ? -.5 : -.2) : fly ? .28 : -.1 + w * .06, dt, 8); set("arm" + n, "z", k * (air ? (s.vy > 0 ? .5 : 1.15) : fly ? .3 : .62 + w * .09), dt, 8); set("fore" + n, "x", fly ? -.12 : -.42, dt, 8);
          set("leg" + n, "x", air ? (k > 0 ? -.65 : .2) : fly ? .1 + w * k * .05 : (k > 0 ? -.3 : .06) + w * .07 * k, dt, 8); set("shin" + n, "x", air ? (k > 0 ? 1 : .55) : fly ? .16 : (k > 0 ? .72 : .3), dt, 8); set("leg" + n, "z", k * (fly ? .02 : .05), dt);
        }
        bob = air ? 0 : Math.sin(s.t * 2.1) * .07; set("head", "x", -pitch * .72, dt, 8); set("head", "y", 0, dt); set("torso", "y", 0, dt);
      }
      if (waveT > 0) { waveT -= dt; set("armR", "z", -2.6 + Math.sin(s.t * 13) * .3, dt, 14, 1); set("armR", "x", 0, dt, 14, 1); set("foreR", "x", -.3, dt, 12, 1); }
      set("body", "x", pitch, dt, 6); set("body", "z", s.mode === "ground" ? 0 : clamp(-(s.turn || 0) * .8, -.6, .6), dt, 5); set("torso", "x", lean, dt, 10);
      squash = damp(squash, 0, 9, dt); body.position.y = bob - squash * .8 + (pitch * .1); body.scale.set(1 + squash * .5, 1 - squash, 1 + squash * .5);
      blink -= dt; if (blink < 0) blink = 2 + Math.random() * 3.5; eyes.scale.y = blink < .11 ? .1 : 1;
    },
  };
}

export function makeJetpack() {
  const g = new THREE.Group(), b = new Builder();
  [-1, 1].forEach(s => {
    b.cyl(s * .135, -.2, 0, .105, .105, .42, "#eef0f8", { seg: 18 }); b.ball(s * .135, .22, 0, .105, "#e2231a", { seg: 16 }); b.cyl(s * .135, -.04, 0, .108, .108, .07, "#e2231a", { seg: 18 });
    b.cyl(s * .135, -.31, 0, .06, .095, .12, "#525d80", { seg: 16 }); b.ring(s * .135, -.305, 0, .078, .012, "#ff8a3c", { glow: 2.6, seg: 18 });
  });
  b.rbox(0, .02, .03, .17, .36, .13, .04, "#525d80"); b.rbox(0, .1, -.05, .1, .1, .04, .012, "#1b2442"); b.box(0, .1, -.073, .065, .065, .01, "#66e0ff", { glow: 2 });
  b.build(g); const nozzles = [-1, 1].map(s => { const o = new THREE.Object3D(); o.position.set(s * .135, -.34, 0); g.add(o); return o; });
  const fm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, p: { value: 0 } }, vertexShader: "varying vec2 u; void main(){u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "uniform float t,p; varying vec2 u; void main(){ float a=u.y; float n=.8+.2*sin(t*60.+a*20.); vec3 c=mix(vec3(1.,.3,.06),vec3(.6,.85,1.),smoothstep(.55,1.,a)); gl_FragColor=vec4(c*2.6*n,1.)*a*a*p; }" });
  const flames = nozzles.map(n => { const f = new THREE.Mesh(new THREE.ConeGeometry(.085, 1, 12, 1, true).translate(0, .5, 0).rotateX(Math.PI), fm); f.frustumCulled = false; n.add(f); return f; });
  let pw = 0;
  return { group: g, nozzles, setThrust(v, t, dt) { pw = damp(pw, v, 12, dt); fm.uniforms.p.value = Math.min(1, pw * 1.4); fm.uniforms.t.value = t; flames.forEach((f, i) => { f.visible = pw > .02; f.scale.set(1 + pw * .3, .15 + pw * (.95 + Math.sin(t * 47 + i * 2) * .14), 1 + pw * .3); }); return pw; } };
}
