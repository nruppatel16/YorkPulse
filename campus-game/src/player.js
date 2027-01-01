import * as THREE from "three";
import { clamp, damp, dampAng, angDiff, SIZE, gap } from "./builder.js";
import { terrain } from "./hill.js";
const TOWER = { x: 0, z: 0 };

const RAD = .46, HGT = 1.8 * SIZE, STEP = .5;

export class Player {
  constructor(person, jet) { this.person = person; this.jet = jet; this.pos = new THREE.Vector3(0, .1, 47.5 + 6); this.vel = new THREE.Vector3(); this.yaw = Math.PI; this.grounded = true; this.flying = false; this.hasPack = false; this.held = 0; this.turn = 0; this.lastStep = 0; this.safe = this.pos.clone(); this.auto = null; this.thrust = 0; }

  groundAt(cols, x, z, y) {
    let g = z < 66.2 ? 0 : -1.1; if (this.world) return Math.max(0, this.world.ground(x, z, y)); g = Math.max(g, terrain(x, z, y + STEP));
    for (const c of cols) { if (c.y1 > y + STEP || c.y1 < g) continue; if (gap(c, x, z).d < .13) g = c.y1; }
    return g;
  }
  collide(cols, circles) {
    const p = this.pos; let hit = false; if (this.world) hit = this.world.push(p, RAD);
    for (let it = 0; it < 2; it++) for (const c of cols) {
      if (p.y + STEP >= c.y1 || p.y + HGT <= c.y0) continue;
      const n = gap(c, p.x, p.z); if (n.d >= RAD) continue; hit = true; const q = RAD - n.d; p.x += n.nx * q; p.z += n.nz * q;
    }
    for (const [x, z, r, h] of circles) { if (p.y > h - .2) continue; const dx = p.x - x, dz = p.z - z, R = r + RAD, d = dx * dx + dz * dz; if (d < R * R) { const l = Math.sqrt(d) || .001; p.x = x + dx / l * R; p.z = z + dz / l * R; } }
    return hit;
  }

  /* inp: {x, y (forward), run, up, down, jump(edge)}; camYaw is where the camera looks */
  update(dt, t, inp, camYaw, cols, circles, hooks) {
    let mx = inp.x, my = inp.y, up = inp.up, down = inp.down, run = inp.run, dirX, dirZ;
    const manual = Math.abs(mx) + Math.abs(my) > .1 || up || down || inp.jump; if (manual && this.auto) { this.auto = null; hooks.autoEnd?.(false); }
    const fx = Math.sin(camYaw), fz = Math.cos(camYaw); dirX = fx * my - fz * mx; dirZ = fz * my + fx * mx; let mag = Math.min(1, Math.hypot(dirX, dirZ)), autoVy = null;
    if (this.auto) { const a = this.steer(dt, hooks, circles); if (a) { dirX = a.x; dirZ = a.z; mag = a.mag; run = a.run; autoVy = a.vy; } }
    const l = Math.hypot(dirX, dirZ) || 1; dirX /= l; dirZ /= l;

    if (inp.jump) { if (this.grounded) { this.vel.y = 7.2; this.grounded = false; hooks.jump(); this.held = 0; } else if (this.hasPack && !this.flying) this.flying = true; }
    if (up && this.hasPack && !this.flying) { this.held += dt; if (this.held > (this.grounded ? .3 : .16)) { if (this.grounded) { this.vel.y = 6; this.grounded = false; } this.flying = true; } } else if (!up) this.held = 0;

    const max = (this.flying ? (run ? 28 : 15) : (run ? 9.2 : 4.7)) * mag, acc = this.flying ? 2.4 : this.grounded ? this.auto ? 11 : 8 : 3;
    this.vel.x = damp(this.vel.x, dirX * max, acc, dt); this.vel.z = damp(this.vel.z, dirZ * max, acc, dt);
    if (this.flying) { const vy = autoVy ?? (up ? (run ? 17 : 11) : down ? -13 : 0); this.vel.y = damp(this.vel.y, vy, 3.4, dt); } else this.vel.y -= 21 * dt;
    const speed = Math.hypot(this.vel.x, this.vel.z);
    if (mag > .1) { const w = Math.atan2(dirX, dirZ); this.turn = damp(this.turn, clamp(-angDiff(this.yaw, w), -1, 1), 6, dt); this.yaw = dampAng(this.yaw, w, this.flying ? 4 : this.auto ? 12 : 7, dt); } else this.turn = damp(this.turn, 0, 6, dt);

    const n = Math.max(1, Math.ceil((speed + Math.abs(this.vel.y)) * dt / .3)); let landed = false;
    for (let i = 0; i < n; i++) {
      const h = dt / n, p = this.pos; const V = this.world; p.x = clamp(p.x + this.vel.x * h, V ? V.lim[0] : -250, V ? V.lim[1] : 250); p.z = clamp(p.z + this.vel.z * h, V ? V.lim[2] : -262, V ? V.lim[3] : 172); const y0 = p.y; p.y = Math.min(this.world ? 330 : 190, p.y + this.vel.y * h);
      this.collide(cols, circles); const g = this.groundAt(cols, p.x, p.z, Math.max(y0, p.y));
      if (p.y <= g + .001 || (this.grounded && this.vel.y <= 0 && p.y - g < .52)) { if (!this.grounded) { landed = true; this.impact = -this.vel.y; } if (p.y < g && g - p.y < .55 && this.grounded) p.y = damp(p.y, g, 24, h * 2); else p.y = g; if (g - p.y < .02) p.y = g; this.vel.y = 0; this.grounded = true; this.flying = false; } else if (p.y > g + .05) this.grounded = false;
    }
    if (landed && this.impact > 2) { this.person.land(this.impact); hooks.land(this.impact); }
    if (this.pos.z > 66.3 && this.pos.y < -.6 && !this.auto) { hooks.splash(this.pos.clone()); if (this.hasPack) { this.vel.y = 13; this.pos.y = -.5; this.flying = true; this.grounded = false; } else { this.pos.copy(this.safe); this.vel.set(0, 0, 0); this.grounded = true; } }
    if (this.grounded && this.pos.z < 63 && this.pos.y < 2) this.safe.copy(this.pos);

    const mode = this.grounded ? "ground" : this.flying ? (speed > 6 ? "fly" : "hover") : "air";
    this.person.animate({ speed, mode, vy: this.vel.y, turn: this.turn, t }, dt); this.person.root.position.copy(this.pos); this.person.root.rotation.y = this.yaw;
    if (mode === "ground" && speed > 1) { const s = Math.floor(this.person.phase / Math.PI); if (s !== this.lastStep) { this.lastStep = s; hooks.step(speed > 6); } }
    this.thrust = this.jet.setThrust(this.flying ? clamp(.42 + speed / 45 + (this.vel.y > 1 ? .3 : 0) - (this.vel.y < -3 ? .22 : 0), .2, 1) : 0, t, dt); this.speed = speed; this.mode = mode;
  }

  /* ---- autopilot ---- */
  goTo(target, cols, done) {
    if (this.hasPack && (target.y > 3 || this.pos.y > 3 || Math.hypot(target.x - this.pos.x, target.z - this.pos.z) > 34)) {
      const P = this.pos, V = (x, y, z) => new THREE.Vector3(x, y, z), top = target.y > 80, cr = Math.max(26, target.y + 6, top ? 0 : Math.min(P.y, 60)), pts = [], T = TOWER, keep = 19.5; let cx = P.x, cz = P.z;
      const dT = Math.hypot(P.x - T.x, P.z - T.z); if (dT < keep && (top || P.y > 20)) { const a = P.y > 80 || dT < 1 ? [0, 1] : [(P.x - T.x) / dT, (P.z - T.z) / dT]; cx = T.x + a[0] * keep * 1.12; cz = T.z + a[1] * keep * 1.12; pts.push(V(cx, P.y > 80 ? P.y + 1.5 : Math.max(P.y, 5), cz)); }
      pts.push(V(cx, cr, cz)); const ex = target.x, ez = top ? target.z + 13 : target.z;
      const sx = ex - cx, sz = ez - cz, L = sx * sx + sz * sz || 1, u = clamp(((T.x - cx) * sx + (T.z - cz) * sz) / L, 0, 1), qx = cx + sx * u, qz = cz + sz * u, d = Math.hypot(qx - T.x, qz - T.z);
      if (d < keep && u > .02 && u < .98) { let ax = qx - T.x, az = qz - T.z; if (d < .5) { const l = Math.sqrt(L); ax = -sz / l; az = sx / l; } const l = Math.hypot(ax, az), k = keep * 1.5; pts.push(V(T.x + ax / l * k, cr, T.z + az / l * k)); }
      pts.push(V(ex, cr, ez)); if (top) pts.push(V(target.x, target.y + 3, target.z)); pts.push(V(target.x, target.y, target.z));
      this.auto = { fly: true, pts, done, t: 0, target }; if (this.grounded) { this.vel.y = 7; this.grounded = false; } this.flying = true; return true;
    }
    const pts = findPath(cols, this.pos, target); if (!pts) return false; this.auto = { pts, done, t: 0, target }; return true;
  }
  steer(dt, hooks, circles) {
    const a = this.auto, p = this.pos, w = a.pts[0], last = a.pts.length === 1; a.t += dt; a.still = this.speed < .4 && Math.abs(this.vel.y) < .4 ? (a.still || 0) + dt : 0;
    const dx = w.x - p.x, dz = w.z - p.z, dy = (w.y ?? p.y) - p.y, d = Math.hypot(dx, dz), end = () => { this.auto = null; this.yaw = a.target.yaw ?? this.yaw; hooks.autoEnd?.(true); a.done?.(); };
    if (a.still > 1.6 || a.t > 45) { p.set(a.target.x, a.target.y, a.target.z); this.vel.set(0, 0, 0); this.flying = false; this.grounded = true; end(); return null; }
    if (!a.fly) { if (d < (last ? .3 : .75)) { a.pts.shift(); if (!a.pts.length) { this.vel.x *= .3; this.vel.z *= .3; end(); return null; } } const rest = a.pts.length > 2 || d > 5; let ux = dx / (d || 1), uz = dz / (d || 1), sx = 0, sz = 0;
      for (const [cx, cz, r] of circles) { const ex = cx - p.x, ez = cz - p.z, l = Math.hypot(ex, ez), gap = l - r; if (gap > 3 || ex * ux + ez * uz < -.3 * l) continue; const side = a.side ||= (ex * uz - ez * ux > 0 ? -1 : 1), w = (3 - gap) * .9; sx += (ez * -side) / l * -w - ex / l * w * .35; sz += (ex * side) / l * -w - ez / l * w * .35; }
      if (sx || sz) a.clear = 0; else if ((a.clear = (a.clear || 0) + dt) > 1) a.side = 0; ux += sx; uz += sz; return { x: ux, z: uz, mag: last ? clamp(d / 1.1, .25, 1) : 1, run: rest }; }
    if (last) { if (d < .5 && this.grounded) { end(); return null; } if (!this.flying && !this.grounded) this.flying = true; return { x: dx, z: dz, mag: clamp(d / 5, 0, 1), run: false, vy: d > 2.5 ? 0 : clamp(dy * 1.5 - 1, -13, 6) }; }
    if (d < 4 && Math.abs(dy) < 4) { a.pts.shift(); a.still = 0; }
    return { x: dx, z: dz, mag: clamp(d / 14, 0, 1) * (d < 22 && Math.abs(dy) > 14 ? .35 : 1), run: d > 26, vy: clamp(dy * 1.4, -16, 18) };
  }
}

/* A* on a 1.6 m grid, then string-pulled so the walk looks natural. */
let grid = null; const CS = 1.6, X0 = -112, Z0 = -132, NX = 141, NZ = 139;
function makeGrid(cols) {
  grid = new Uint8Array(NX * NZ); const m = .62;
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = X0 + i * CS, z = Z0 + j * CS; if (z > 65 && Math.abs(x) > 3 || terrain(x, z, 1e3) > .6) { grid[j * NX + i] = 1; continue; } for (const c of cols) { if (c.y0 > 1.7 || c.y1 < .6) continue; if (gap(c, x, z).d < m) { grid[j * NX + i] = 1; break; } } }
}
export function findPath(cols, from, to) {
  if (!grid) makeGrid(cols);
  const cell = (x, z) => { let i = clamp(Math.round((x - X0) / CS), 0, NX - 1), j = clamp(Math.round((z - Z0) / CS), 0, NZ - 1), best = j * NX + i, bd = 1e9; if (grid[best]) for (let r = -5; r <= 5; r++) for (let q = -5; q <= 5; q++) { const a = i + q, b = j + r; if (a < 0 || b < 0 || a >= NX || b >= NZ || grid[b * NX + a]) continue; const d = q * q + r * r; if (d < bd) { bd = d; best = b * NX + a; } } return best; };
  const s = cell(from.x, from.z), g = cell(to.x, to.z), G = new Float32Array(NX * NZ).fill(1e9), P = new Int32Array(NX * NZ).fill(-1), done = new Uint8Array(NX * NZ), open = [[0, s]]; G[s] = 0; const h = n => Math.hypot(n % NX - g % NX, (n / NX | 0) - (g / NX | 0));
  const push = e => { open.push(e); let i = open.length - 1; while (i) { const p = i - 1 >> 1; if (open[p][0] <= open[i][0]) break; [open[p], open[i]] = [open[i], open[p]]; i = p; } }, pop = () => { const r = open[0], e = open.pop(); if (open.length) { open[0] = e; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= open.length) break; if (c + 1 < open.length && open[c + 1][0] < open[c][0]) c++; if (open[i][0] <= open[c][0]) break; [open[c], open[i]] = [open[i], open[c]]; i = c; } } return r; };
  while (open.length) { const [, n] = pop(); if (n === g) break; if (done[n]) continue; done[n] = 1; const i = n % NX, j = n / NX | 0; for (let q = -1; q <= 1; q++) for (let r = -1; r <= 1; r++) { if (!q && !r) continue; const a = i + q, b = j + r; if (a < 0 || b < 0 || a >= NX || b >= NZ) continue; const m = b * NX + a; if (grid[m] || (q && r && (grid[j * NX + a] || grid[b * NX + i]))) continue; const c = G[n] + (q && r ? 1.414 : 1); if (c < G[m]) { G[m] = c; P[m] = n; push([c + h(m), m]); } } }
  if (P[g] < 0 && g !== s) return null; const raw = []; for (let n = g; n >= 0; n = P[n]) raw.push(new THREE.Vector3(X0 + (n % NX) * CS, 0, Z0 + (n / NX | 0) * CS)); raw.reverse();
  const clear = (a, b) => { const d = Math.hypot(b.x - a.x, b.z - a.z), k = Math.ceil(d / .5); for (let i = 0; i <= k; i++) { const x = a.x + (b.x - a.x) * i / k, z = a.z + (b.z - a.z) * i / k; if (grid[Math.round((z - Z0) / CS) * NX + Math.round((x - X0) / CS)]) return false; } return true; };
  const out = [raw[0]]; let i = 0; while (i < raw.length - 1) { let j = raw.length - 1; while (j > i + 1 && !clear(raw[i], raw[j])) j--; out.push(raw[j]); i = j; } out.shift(); out.push(new THREE.Vector3(to.x, 0, to.z)); out.forEach(p => { p.y = undefined; }); return out;
}
