/* Collects thousands of small shapes into a few merged meshes, so the whole city costs a handful of draw calls. */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { NOISE } from "./glsl.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _c = new THREE.Color();
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export class Builder {
  constructor(colliders = null) {
    this.solid = []; this.glow = [];
    this.m = new THREE.Matrix4();
    this.colliders = colliders;
  }
  at(x, y, z, ry, fn) {
    const prev = this.m.clone();
    this.m.multiply(_m.compose(V(x, y, z), _q.setFromEuler(_e.set(0, ry || 0, 0)), V(1, 1, 1)));
    fn(this); this.m.copy(prev); return this;
  }
  /* o: {rx,ry,rz,sx,sy,sz, glow: strength} */
  add(geo, x, y, z, color, o = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (k !== "position" && k !== "normal") g.deleteAttribute(k);
    g.applyMatrix4(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0)), V(o.sx || 1, o.sy || 1, o.sz || 1)));
    g.applyMatrix4(this.m);
    _c.set(color); const k = o.glow || 1, n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = _c.r * k; a[i * 3 + 1] = _c.g * k; a[i * 3 + 2] = _c.b * k; }
    g.setAttribute("color", new THREE.BufferAttribute(a, 3));
    (o.glow ? this.glow : this.solid).push(g);
    return this;
  }
  box(x, y, z, w, h, d, color, o) { return this.add(new THREE.BoxGeometry(w, h, d), x, y, z, color, o); }
  /* box that stands on y */
  block(x, y, z, w, h, d, color, o) { return this.box(x, y + h / 2, z, w, h, d, color, o); }
  rbox(x, y, z, w, h, d, r, color, o) { return this.add(new RoundedBoxGeometry(w, h, d, 3, r), x, y, z, color, o); }
  cyl(x, y, z, rt, rb, h, color, o = {}) { return this.add(new THREE.CylinderGeometry(rt, rb, h, o.seg || 16, 1, !!o.open), x, y + h / 2, z, color, o); }
  ball(x, y, z, r, color, o = {}) { return this.add(new THREE.SphereGeometry(r, o.seg || 14, o.seg ? Math.ceil(o.seg * .7) : 10), x, y, z, color, o); }
  rock(x, y, z, r, color, o = {}) { return this.add(new THREE.IcosahedronGeometry(r, o.detail || 0), x, y, z, color, o); }
  cone(x, y, z, r, h, color, o = {}) { return this.add(new THREE.ConeGeometry(r, h, o.seg || 12), x, y + h / 2, z, color, o); }
  ring(x, y, z, r, t, color, o = {}) { return this.add(new THREE.TorusGeometry(r, t, 8, o.seg || 40), x, y, z, color, { rx: Math.PI / 2, ...o }); }
  /* solid volumes the player bumps into or stands on, in local space */
  solidBox(x, y, z, w, h, d) {
    const e = this.m.elements, tilt = Math.abs(e[0] * e[8]) > 1e-4; if (tilt) { const m = V(x, y, z).applyMatrix4(this.m); this.colliders?.push({ k: "obb", x: m.x, z: m.z, hx: w / 2, hz: d / 2, c: e[0], s: e[8], y0: m.y, y1: m.y + h }); return this; }
    const a = V(x - w / 2, y, z - d / 2).applyMatrix4(this.m), b = V(x + w / 2, y + h, z + d / 2).applyMatrix4(this.m);
    this.colliders?.push({ k: "box", x0: Math.min(a.x, b.x), x1: Math.max(a.x, b.x), z0: Math.min(a.z, b.z), z1: Math.max(a.z, b.z), y0: a.y, y1: b.y });
    return this;
  }
  /* any outline seen from above, for curved and angled buildings */
  solidPoly(P, y, h) {
    const o = V(0, y, 0).applyMatrix4(this.m), p = P.map(([x, z]) => { const a = V(x, 0, z).applyMatrix4(this.m); return [a.x, a.z]; }), X = p.map(a => a[0]), Z = p.map(a => a[1]);
    this.colliders?.push({ k: "poly", p, x0: Math.min(...X), x1: Math.max(...X), z0: Math.min(...Z), z1: Math.max(...Z), y0: o.y, y1: o.y + h }); return this;
  }
  solidCyl(x, y, z, r, h) {
    const a = V(x, y, z).applyMatrix4(this.m);
    this.colliders?.push({ k: "cyl", x: a.x, z: a.z, r, y0: a.y, y1: a.y + h });
    return this;
  }
  build(parent, { shadow = true, material } = {}) {
    const out = {};
    if (this.solid.length) {
      out.solid = new THREE.Mesh(mergeGeometries(this.solid), material || solidMaterial);
      out.solid.castShadow = out.solid.receiveShadow = shadow; parent.add(out.solid);
    }
    if (this.glow.length) { out.glow = new THREE.Mesh(mergeGeometries(this.glow), glowMaterial); parent.add(out.glow); }
    this.solid.length = this.glow.length = 0;
    return out;
  }
}
/* how far a point is from a solid thing seen from above (negative inside), and the shortest way out */
const _n = { d: 0, nx: 0, nz: 0 }, pack = (d, x, z) => { _n.d = d; _n.nx = x; _n.nz = z; return _n; };
export function gap(c, x, z) {
  if (c.k === "cyl") { const dx = x - c.x, dz = z - c.z, l = Math.hypot(dx, dz) || .001; return pack(l - c.r, dx / l, dz / l); }
  if (c.k === "poly") {
    const ox = Math.max(c.x0 - x, x - c.x1), oz = Math.max(c.z0 - z, z - c.z1); if (ox > 3 || oz > 3) return pack(Math.max(ox, oz), 1, 0);
    let inn = false, bd = 1e9, bx = 0, bz = 0; const P = c.p; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [d, e] = P[j]; if (b > z !== e > z && x < (d - a) * (z - b) / (e - b) + a) inn = !inn; const ux = d - a, uz = e - b, u = Math.max(0, Math.min(1, ((x - a) * ux + (z - b) * uz) / (ux * ux + uz * uz || 1))), px = a + ux * u, pz = b + uz * u, q = (x - px) ** 2 + (z - pz) ** 2; if (q < bd) { bd = q; bx = px; bz = pz; } }
    const l = Math.sqrt(bd) || .001, k = inn ? -1 : 1; return pack(l * k, (x - bx) / l * k, (z - bz) / l * k);
  }
  const o = c.k === "obb", hx = o ? c.hx : (c.x1 - c.x0) / 2, hz = o ? c.hz : (c.z1 - c.z0) / 2, dx = x - (o ? c.x : (c.x0 + c.x1) / 2), dz = z - (o ? c.z : (c.z0 + c.z1) / 2), co = o ? c.c : 1, si = o ? c.s : 0, lx = dx * co - dz * si, lz = dx * si + dz * co, qx = Math.abs(lx) - hx, qz = Math.abs(lz) - hz, gx = lx < 0 ? -1 : 1, gz = lz < 0 ? -1 : 1; let ax, az, d;
  if (qx <= 0 && qz <= 0) { if (qx > qz) { ax = gx; az = 0; d = qx; } else { ax = 0; az = gz; d = qz; } } else { const u = Math.max(qx, 0), v = Math.max(qz, 0); d = Math.hypot(u, v); ax = u / d * gx; az = v / d * gz; }
  return pack(d, ax * co + az * si, -ax * si + az * co);
}
/* shared by every shader: clock, weather, time of day */
/* how much larger than life people are drawn: in the city, and inside the rooms */
export const SIZE = 1.16, ROOM_SIZE = 1.32;
export const G = { time: { value: 0 }, wet: { value: .45 }, rain: { value: 0 }, snow: { value: 0 }, dusk: { value: 0 }, day: { value: 0 }, ero: { value: 1 }, sun: { value: new THREE.Vector3(-1, .088, .06).normalize() } };
/* physically based surface with erosion noise: grime runs down walls, tops get wet or collect snow */
export const solidMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, metalness: 0 });
solidMaterial.onBeforeCompile = s => {
  Object.assign(s.uniforms, { uWet: G.wet, uSnow: G.snow, uEro: G.ero });
  s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vLp; varying vec3 vUp;").replace("#include <begin_vertex>", `#include <begin_vertex>
    vLp=position; vec3 un=normal;
    #ifdef USE_INSTANCING
      un=mat3(instanceMatrix)*un;
    #endif
    vUp=normalize(mat3(modelMatrix)*un);`);
  s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
    uniform float uWet,uSnow,uEro; varying vec3 vLp; varying vec3 vUp; ${NOISE}`)
    .replace("#include <color_fragment>", `#include <color_fragment>
    float up=smoothstep(.55,.9,vUp.y); float grime=fbm3(vLp*vec3(1.1,mix(.16,1.1,up),1.1)); float blot=n31(vLp*.23);
    diffuseColor.rgb*=1.+uEro*((grime-.5)*.42+(blot-.5)*.2); diffuseColor.rgb*=1.-.26*uWet*up*uEro;
    float sn=uSnow*uEro*smoothstep(.62-.5*uSnow,.95-.5*uSnow,up*(.55+.6*grime));
    if(vLp.y<.2){ float rd=length(vLp.xz-vec2(0.,-22.))-62.; float lane=smoothstep(6.6,6.1,abs(rd)); float rut=smoothstep(1.5,.7,abs(abs(rd)-3.1)); sn*=1.-lane*mix(.5,.9,clamp(rut+grime-.4,0.,1.)); } diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.8,.93),sn*.92);`)
    .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
    roughnessFactor=mix(clamp(roughnessFactor+(grime-.5)*.3*uEro,.2,1.),.34,uWet*up*uEro*.8*(1.-sn));`);
};
/* the same surface for streets outside the loop: tyres keep them mostly clear of snow */
export const roadMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, metalness: 0 });
roadMaterial.onBeforeCompile = s => { solidMaterial.onBeforeCompile(s); s.fragmentShader = s.fragmentShader.replace("if(vLp.y<.2){", "sn*=.28; if(vLp.y<-9.){"); }; roadMaterial.customProgramCacheKey = () => "road";
export const glowMaterial = new THREE.MeshBasicMaterial({ vertexColors: true });

/* repeatable random numbers so the city is identical every visit */
export function rng(seed) { return () => { seed |= 0; seed = seed + 0x6d2b79f5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
export const dampAng = (a, b, k, dt) => a + angDiff(a, b) * (1 - Math.exp(-k * dt));
