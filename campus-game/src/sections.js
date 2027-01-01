/* Map sections. Each district is cut into squares; only the squares around you are sent to the graphics card,
   the ones you're heading for are fetched first, and the ones you leave behind are freed again. */
import * as THREE from "three";

export class Sections {
  constructor(group, size = 110) { this.group = group; this.size = size; this.cells = new Map(); this.queue = []; this.wait = 0; this.stats = { on: 0, total: 0, loads: 0, frees: 0 }; }
  cell(x, z) { const s = this.size, i = Math.floor(x / s), j = Math.floor(z / s), k = i + "," + j; let c = this.cells.get(k); if (!c) { this.cells.set(k, c = { x0: i * s, z0: j * s, parts: [], on: false }); this.stats.total++; } return c; }
  /* a merged mesh: sort its triangles into squares. Anything taller than `tall`, or too long to belong to one square, always stays (that's the skyline). */
  split(mesh, range, tall) { for (const _ of this.slice(mesh, range, tall)); }
  /* the same, in small steps that fit between two frames */
  *slice(mesh, range = 600, tall = 26) {
    const src = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry, A = src.attributes, P = A.position.array, n = P.length / 9, by = new Map(), stay = [], big = this.size * 1.1;
    for (let t = 0; t < n; t++) { if (t % 60000 === 59999) yield; const o = t * 9, x0 = Math.min(P[o], P[o + 3], P[o + 6]), x1 = Math.max(P[o], P[o + 3], P[o + 6]), z0 = Math.min(P[o + 2], P[o + 5], P[o + 8]), z1 = Math.max(P[o + 2], P[o + 5], P[o + 8]); if (Math.max(P[o + 1], P[o + 4], P[o + 7]) > tall || x1 - x0 > big || z1 - z0 > big) { stay.push(t); continue; } const c = this.cell((x0 + x1) / 2, (z0 + z1) / 2); by.has(c) ? by.get(c).push(t) : by.set(c, [t]); }
    const cut = ts => { const g = new THREE.BufferGeometry(); for (const k in A) { const w = A[k].itemSize * 3, a = A[k].array, out = new a.constructor(ts.length * w); ts.forEach((t, i) => out.set(a.subarray(t * w, t * w + w), i * w)); g.setAttribute(k, new THREE.BufferAttribute(out, A[k].itemSize, A[k].normalized)); } g.computeBoundingSphere(); return g; };
    const add = ts => { const m = new THREE.Mesh(cut(ts), mesh.material); m.castShadow = mesh.castShadow; m.receiveShadow = mesh.receiveShadow; m.renderOrder = mesh.renderOrder; m.matrixAutoUpdate = false; return m; };
    yield; let q = 0; for (const [c, ts] of by) { this.put(c, add(ts), range); if ((q += ts.length) > 16000) { q = 0; yield; } } if (stay.length) this.group.add(add(stay)); mesh.removeFromParent(); mesh.geometry.dispose(); src.dispose();
  }
  /* repeated objects; `far` is a lighter shape used from `lod` metres on */
  scatter(im, range = 420, far = null, lod = 90) {
    const by = new Map(), M = new THREE.Matrix4(), C = new THREE.Color(); for (let i = 0; i < im.count; i++) { im.getMatrixAt(i, M); const c = this.cell(M.elements[12], M.elements[14]); by.has(c) ? by.get(c).push(i) : by.set(c, [i]); }
    const make = (ids, geo, near) => { const m = new THREE.InstancedMesh(geo, im.material, ids.length); ids.forEach((i, k) => { im.getMatrixAt(i, M); m.setMatrixAt(k, M); if (im.instanceColor) { im.getColorAt(i, C); m.setColorAt(k, C); } }); m.castShadow = im.castShadow && near; m.receiveShadow = im.receiveShadow; m.renderOrder = im.renderOrder; m.customDepthMaterial = im.customDepthMaterial; m.layers.mask = im.layers.mask; m.matrixAutoUpdate = false; m.computeBoundingSphere(); return m; };
    by.forEach((ids, c) => { const a = make(ids, im.geometry, true); this.put(c, a, far ? lod : range, 0, true); if (far) this.put(c, make(ids, far, false), range, lod, true); }); im.removeFromParent();
  }
  put(c, obj, range, from = 0, shared = false) { obj.visible = false; this.group.add(obj); c.parts.push({ obj, range, from, shared, on: false, live: false }); }
  /* leaving the district altogether */
  free() { for (const c of this.cells.values()) for (const p of c.parts) { if (p.live) { p.obj.geometry.dispose(); if (p.shared) p.obj.dispose(); this.stats.frees++; } p.live = p.on = p.obj.visible = false; p.up = 0; } this.queue.length = 0; this.stats.on = 0; }
  /* a few pieces at a time, drawn out of sight, so arriving through a tunnel never stalls. Returns true once there's nothing left to send */
  preload(renderer, rt, n = 3) {
    const cam = this.pcam ||= new THREE.PerspectiveCamera(), mat = this.pmat ||= new THREE.MeshBasicMaterial(), old = renderer.getRenderTarget(), au = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; let left = n;
    for (const c of this.cells.values()) { for (const p of c.parts) { if (!p.live || p.up === p.obj.geometry.id) continue; if (!left--) { renderer.setRenderTarget(old); renderer.shadowMap.autoUpdate = au; return false; } const o = p.obj, m = o.material, f = o.frustumCulled, pa = o.parent, v = o.visible; o.material = mat; o.frustumCulled = false; o.visible = true; renderer.setRenderTarget(rt); renderer.render(o, cam); o.material = m; o.frustumCulled = f; o.visible = v; p.up = o.geometry.id; } }
    renderer.setRenderTarget(old); renderer.shadowMap.autoUpdate = au; return !this.queue.length;
  }
  /* eye: where you are, vel: where you're heading, high: how far up (you see further from the air) */
  update(eye, vel, high = 0, all = false) {
    if (all || --this.wait < 0) {
      this.wait = 6; const s = this.size, reach = 1 + Math.max(0, high - 6) / 150, d2 = (c, x, z) => Math.hypot(Math.max(c.x0 - x, 0, x - c.x0 - s), Math.max(c.z0 - z, 0, z - c.z0 - s)); let on = 0; this.queue.length = 0;
      for (const c of this.cells.values()) {
        const d = d2(c, eye.x, eye.z), a = Math.min(d, d2(c, eye.x + vel.x * 1.8, eye.z + vel.z * 1.8)); let any = false;
        for (const p of c.parts) { const pad = p.on ? 14 : 0, want = a < p.range * (p.from || p.range > 200 ? reach : 1) + pad && (!p.from || d >= p.from + (p.on ? 0 : 14)); if (want && !p.live) this.queue.push([a, p]); if (!want && p.live && a > p.range * reach + 160) { p.obj.geometry.dispose(); if (p.shared) p.obj.dispose(); p.live = false; p.up = 0; this.stats.frees++; } p.want = want; any ||= want; }
        // a square never blinks: the old shape stays until the new one is ready
        const lag = c.parts.some(p => p.want && !p.live); for (const p of c.parts) { const v = p.live && (p.want || (lag && p.on)); if (p.on !== v) { p.on = v; p.obj.visible = v; } } c.on = any; if (any) on++;
      }
      this.queue.sort((a, b) => a[0] - b[0]); this.stats.on = on;
    }
    for (let k = all ? this.queue.length : 2; k > 0 && this.queue.length; k--) { const p = this.queue.shift()[1]; p.live = p.on = p.obj.visible = true; this.stats.loads++; if (!all) this.wait = Math.min(this.wait, 1); }
  }
}
