/* Everyday cars, instanced so a whole campus of them stays cheap. */
import * as THREE from "three";
import { Builder } from "./builder.js";

/* a skin stretched over a row of rounded cross-sections, front to back: [z, half width, bottom, top] */
function loft(st, { n = 20, taper = 0, sx = .42, sy = .5 } = {}) {
  const P = [], I = [], q = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e), m = st.length; st.forEach(([z, w, y0, y1]) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, y = q(Math.sin(a), sy); P.push(q(Math.cos(a), sx) * w * (1 - taper * (y * .5 + .5)), (y0 + y1) / 2 + (y1 - y0) / 2 * y, z); } });
  for (let k = 0; k < m - 1; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, A = k * n + i, B = k * n + j, C = A + n, D = B + n; I.push(A, C, B, B, C, D); } [0, m - 1].forEach(k => { const c = P.length / 3; P.push(0, (st[k][2] + st[k][3]) / 2, st[k][0]); for (let i = 0; i < n; i++) { const j = (i + 1) % n; k ? I.push(c, k * n + j, k * n + i) : I.push(c, i, j); } });
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
/* everyday cars. type: 0 saloon, 1 taxi, 2 crossover. White paint takes the colour of each car */
export const fleetMats = [];
function car(type) {
  const g = new THREE.Group(), b = new Builder(), suv = type === 2, u = suv ? .16 : 0, W = "#ffffff", G2 = "#131a22", K = "#14161a";
  b.add(loft([[2.3, .62, .42, .62], [2.24, .8, .34, .72 + u], [1.95, .89, .28, .8 + u], [1.2, .92, .26, .92 + u], [.3, .92, .25, .97 + u], [-1, .92, .25, 1 + u], [-1.8, .91, .28, 1.01 + u], [-2.18, .86, .36, .97 + u], [-2.28, .7, .46, .84 + u]]), 0, 0, 0, W);
  b.add(loft(suv ? [[1.25, .72, .95, 1.02], [.9, .8, .95, 1.3], [.45, .81, .95, 1.6], [-.4, .81, .95, 1.68], [-1.5, .8, .95, 1.64], [-1.95, .77, .95, 1.4], [-2.12, .7, .95, 1.06]] : [[1.3, .7, .82, .9], [.85, .78, .85, 1.13], [.3, .8, .85, 1.4], [-.3, .8, .85, 1.46], [-.95, .79, .85, 1.41], [-1.55, .76, .85, 1.16], [-1.95, .68, .85, .98]], { taper: .2 }), 0, 0, 0, G2);
  b.add(loft(suv ? [[.55, .56, 1.56, 1.6], [.3, .63, 1.58, 1.67], [-.5, .66, 1.6, 1.71], [-1.5, .64, 1.58, 1.68], [-1.85, .58, 1.48, 1.55]] : [[.38, .55, 1.33, 1.37], [.12, .62, 1.38, 1.455], [-.3, .64, 1.4, 1.485], [-.8, .62, 1.38, 1.455], [-1.08, .55, 1.31, 1.35]], { sy: .8 }), 0, 0, 0, type === 1 ? "#2f8f4e" : W);
  [-1, 1].forEach(s => { b.box(s * .745, 1.15 + u, suv ? -.45 : -.35, .07, .56, .09, type === 1 ? "#2f8f4e" : W, { rz: s * .19 }); b.box(s * .925, .97 + u, -.35, .012, .025, 2.5, "#c9ced6"); b.box(s * .905, .32, -.02, .06, .13, 2.3, K); b.rbox(s * 1, 1.02 + u, .78, .2, .13, .1, .04, W); [.28, -.72].forEach(z => b.box(s * .93, .86 + u, z, .02, .03, .17, "#c9ced6")); });
  [1.42, -1.38].forEach(z => [-1, 1].forEach(s => { b.cyl(s * .8, .39, z, .4, .4, .24, K, { rz: Math.PI / 2, seg: 22 }); }));
  const o0 = new Builder(); [1.42, -1.38].forEach(z => [-1, 1].forEach(s => { o0.add(new THREE.CylinderGeometry(.345, .345, .23, 22), s * .83, .345, z, "#0d0e11", { rz: Math.PI / 2 }); o0.add(new THREE.CylinderGeometry(.235, .235, .235, 18), s * .835, .345, z, "#39404a", { rz: Math.PI / 2 }); for (let i = 0; i < 5; i++) o0.add(new THREE.BoxGeometry(.03, .43, .055), s * .945, .345, z, "#c4cad3", { rx: i / 5 * Math.PI }); o0.add(new THREE.CylinderGeometry(.05, .05, .03, 10), s * .955, .345, z, "#e6e9ee", { rz: Math.PI / 2 }); }));
  b.box(0, .5, 2.29, .95, .16, .04, K); b.box(0, .64 + u * .5, 2.285, .78, .1, .05, "#2a2f37"); b.box(0, .6, -2.29, .5, .14, .03, "#e8ebf0"); b.box(0, .36, -2.22, 1.3, .12, .12, K); b.box(0, .34, 2.2, 1.35, .1, .12, K);
  [-.62, .62].forEach(x => { b.rbox(x, .69 + u, 2.17, .38, .11, .16, .04, "#fff3d2", { glow: 2.4, ry: x * .5 }); b.rbox(x * 1.05, .82 + u, -2.2, .42, .1, .14, .04, "#ff241f", { glow: 1.6, ry: -x * .4 }); });
  if (type === 1) { b.rbox(0, 1.56, -.3, .62, .17, .24, .05, "#ffe08a", { glow: 1.4 }); [-1, 1].forEach(s => b.box(s * .932, .62, -.3, .012, .2, 1.5, "#2f8f4e")); }
  const o = b.build(g), w = o0.build(g); return [o.solid, o.glow, w.solid];
}
const PAINT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .24, metalness: .25, envMapIntensity: .9 }); fleetMats.push(PAINT);
/* every car of a kind shares one instanced mesh; paint comes from the instance colour */
function fleet(group, kinds) {
  const type = kinds.map((k, i) => k[1] ? 1 : i % 3 === 1 ? 2 : 0), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), S = new THREE.Vector3(1.04, 1.04, 1.04), V = new THREE.Vector3(), c = new THREE.Color();
  const sets = [0, 1, 2].map(t => { const list = kinds.filter((_, i) => type[i] === t); if (!list.length) return { meshes: [], n: 0 }; const meshes = car(t).map((m, i) => { const im = new THREE.InstancedMesh(m.geometry, i ? m.material : PAINT, list.length); im.castShadow = im.receiveShadow = i !== 1; im.frustumCulled = false; if (!i) list.forEach((k, j) => im.setColorAt(j, c.set(k[0]))); group.add(im); return im; }); return { meshes, n: 0 }; });
  const slots = kinds.map((_, i) => { const s = sets[type[i]]; return [s, s.n++]; });
  return (i, x, y, z, yaw) => { const [s, j] = slots[i]; M.compose(V.set(x, y, z), Q.setFromAxisAngle(Y, yaw), S); s.meshes.forEach(m => { m.setMatrixAt(j, M); m.instanceMatrix.needsUpdate = true; }); return M; };
}

export function makeFleet(group, kinds) {
  const put = fleet(group, kinds), g = new THREE.CircleGeometry(4.4, 16, -Math.PI / 2 - .36, .72).rotateX(Math.PI / 2).translate(0, .06, 1.9), beams = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: "#ffe2a8", opacity: .16 }), kinds.length); beams.renderOrder = 2; beams.frustumCulled = false; group.add(beams);
  return (...a) => { beams.setMatrixAt(a[0], put(...a)); beams.instanceMatrix.needsUpdate = true; };
}
