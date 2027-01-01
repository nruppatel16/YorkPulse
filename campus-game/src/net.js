/* One road network for all four districts: the ring around the tower, and three real street layouts from OpenStreetMap
   (© OpenStreetMap contributors, ODbL): Vaughan around Highway 7 and Jane, downtown Toronto from Dundas to the lake, and
   York University's Keele campus.
   x is east, z is south, in metres. */
import yrk from "./york.json";
const none = { nodes: [], edges: [], names: [], buildings: [] };
import { polar, RR, SLOT, BORE, YORK } from "./path.js";
import { angDiff, clamp } from "./builder.js";

export const DIST = [{ name: "Harbour Ring", short: "the ring", x: 0, z: 0 }, { name: "Vaughan", short: "Vaughan", x: 0, z: -2600, osm: none }, { name: "Downtown Toronto", short: "downtown", x: 0, z: -6000, osm: none }, { name: "York University", short: "York University", x: 0, z: -9600, osm: yrk }], dOf = z => z < -7800 ? 3 : z < -4300 ? 2 : z < -1000 ? 1 : 0, BORES = [];
export const nodes = [], edges = [], CLASS = [26, 22, 17, 15, 12];
const node = (x, z, d) => nodes.push({ x, z, d, out: [], r: 0 }) - 1;
function edge(a, b, name, hw, ow, sp, pts, o = {}) {
  const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const e = { id: edges.length, a, b, name, hw, ow, sp, pts, cum, len: cum[cum.length - 1], d: nodes[a].d, load: 0, jam: 1, ...o }; edges.push(e); if (!o.portal) for (const n of [a, b]) nodes[n].r = Math.max(nodes[n].r, hw); return e;
}
/* half a tunnel: open approach, mouth, then the bore. Its far end is joined to the other district's half */
function bore(p, dx, dz, approach, to, name) {
  const { x, z, d } = nodes[p], L = approach + BORE.half, end = node(x + dx * L, z + dz * L, d), n = Math.ceil(L / 10), pts = Array.from({ length: n + 1 }, (_, i) => [x + dx * L * i / n, z + dz * L * i / n]); nodes[end].portal = true;
  const e = edge(p, end, name, BORE.hw, false, 19, pts, { cls: 1, bore: approach }); BORES.push({ d, to, name, x: x + dx * approach, z: z + dz * approach, dx, dz, yaw: Math.atan2(dx, dz), node: end, edge: e, approach });
}
/* the ring, in six pieces: a junction at each tunnel, a street name for each side */
{
  const A = [45, SLOT.downtown, YORK.at, 225, SLOT.vaughan, 315], S = ["York St", "York St", "Front St W", "Spadina Ave", "Spadina Ave", "Queens Quay W"], ids = A.map(a => { const p = polar(a, RR); return node(p.x, p.z, 0); });
  A.forEach((a, i) => { const e = A[i + 1] || 405, n = Math.ceil((e - a) / 2.5), pts = Array.from({ length: n + 1 }, (_, k) => { const p = polar(a + (e - a) * k / n, RR); return [p.x, p.z]; }); edge(ids[i], ids[(i + 1) % 6], S[i], 6.5, false, 13, pts); });
  [[1, 2, "Downtown tunnel", BORE.mouth], [4, 1, "Vaughan tunnel", BORE.mouth], [2, 3, "York University tunnel", YORK.mouth]].forEach(([i, to, name, mouth]) => { const p = polar(A[i], RR); bore(ids[i], p.ux, p.uz, mouth - RR, to, name); });
}
/* the streets from the map. Each district has one dead end at its edge where the tunnel comes out */
[[3, yrk.gate]].forEach(([d, gate]) => {
  const { x: X, z: Z, osm } = DIST[d], base = nodes.length; osm.nodes.forEach(([x, z]) => node(x + X, z + Z, d));
  osm.edges.forEach(([a, b, n, hw, ow, c, p]) => { const pts = []; for (let i = 0; i < p.length; i += 2) pts.push([p[i] + X, p[i + 1] + Z]); edge(a + base, b + base, osm.names[n], hw, !!ow, CLASS[c], pts, { cls: c }); });
  const g = gate + base, e = edges.find(e => e.a === g || e.b === g), P = e.b === g ? e.pts : [...e.pts].reverse(), n = P.length, dx = P[n - 1][0] - P[n - 2][0], dz = P[n - 1][1] - P[n - 2][1], l = Math.hypot(dx, dz); bore(g, dx / l, dz / l, 22, 0, "Harbour Ring tunnel");
});
BORES.forEach(b => { b.pair = BORES.find(o => o.d === b.to && o.to === b.d); if (b.d === 0 && b.pair) edge(b.node, b.pair.node, b.name, BORE.hw, false, 26, [[0, 0], [60, 0]], { portal: true }); });
/* where a one-way road leaves the map, a turnaround joins it to its partner so nobody gets stranded */
{ const has = (n, k) => edges.some(e => e[k] === n || (!e.ow && (e.a === n || e.b === n))), lost = nodes.map((_, i) => i).filter(i => nodes[i].d && !has(i, "a")), born = nodes.map((_, i) => i).filter(i => nodes[i].d && !has(i, "b"));
  lost.forEach(a => { let b = -1, bd = 70; born.forEach(c => { const q = Math.hypot(nodes[a].x - nodes[c].x, nodes[a].z - nodes[c].z); if (q < bd) { bd = q; b = c; } }); if (b < 0) edges.filter(e => e.b === a).forEach(e => { e.ow = false; }); else { born.splice(born.indexOf(b), 1); edge(a, b, edges.find(e => e.b === a).name, 5.6, false, 8, [[nodes[a].x, nodes[a].z], [nodes[b].x, nodes[b].z]], { cls: 3, link: true }); } }); born.forEach(b => edges.filter(e => e.a === b).forEach(e => { e.ow = false; })); }
edges.forEach(e => { nodes[e.a].out.push([e, 1]); if (!e.ow) nodes[e.b].out.push([e, -1]); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; e.pts.forEach(([x, z]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }); e.bb = [x0, x1, z0, z1]; });
const byD = DIST.map((_, d) => edges.filter(e => e.d === d && !e.portal)), nByD = DIST.map((_, d) => nodes.filter(n => n.d === d)), away = (b, x, z) => Math.max(b[0] - x, x - b[1], b[2] - z, z - b[3]);

/* ---- geometry ---- */
export function at(e, s, o = {}) { s = clamp(s, 0, e.len); let i = 1; while (i < e.cum.length - 1 && e.cum[i] < s) i++; const [x0, z0] = e.pts[i - 1], [x1, z1] = e.pts[i], l = e.cum[i] - e.cum[i - 1] || 1, u = (s - e.cum[i - 1]) / l; o.x = x0 + (x1 - x0) * u; o.z = z0 + (z1 - z0) * u; o.dx = (x1 - x0) / l; o.dz = (z1 - z0) / l; return o; }
/* closest road: by how far outside its kerb the point is (score) or by centre line */
export function nearest(x, z, accept) {
  let best = null, bs = 1e9;
  for (const e of byD[dOf(z)]) { if (away(e.bb, x, z) - e.hw > bs || (accept && !accept(e))) continue; for (let i = 1; i < e.pts.length; i++) { const [x0, z0] = e.pts[i - 1], [x1, z1] = e.pts[i], ax = x1 - x0, az = z1 - z0, l2 = ax * ax + az * az || 1, u = clamp(((x - x0) * ax + (z - z0) * az) / l2, 0, 1), px = x0 + ax * u, pz = z0 + az * u, q = Math.hypot(x - px, z - pz), sc = q - e.hw; if (sc < bs) { bs = sc; const l = Math.sqrt(l2); best = { e, q, sc, x: px, z: pz, s: e.cum[i - 1] + l * u, dx: ax / l, dz: az / l }; } } }
  return best;
}
/* keep a point on tarmac: returns how far and which way to push it, or null when it is fine */
export function kerb(x, z, R) {
  const d = dOf(z); let bs = 1e9, px = 0, pz = 0, bq = 1;
  for (const e of byD[d]) { if (away(e.bb, x, z) - e.hw + R > bs) continue; const p = e.pts; for (let i = 1; i < p.length; i++) { const x0 = p[i - 1][0], z0 = p[i - 1][1], ax = p[i][0] - x0, az = p[i][1] - z0, l2 = ax * ax + az * az || 1; let u = ((x - x0) * ax + (z - z0) * az) / l2; u = u < 0 ? 0 : u > 1 ? 1 : u; const cx = x0 + ax * u - x, cz = z0 + az * u - z, q = Math.sqrt(cx * cx + cz * cz), sc = q - e.hw + R; if (sc < bs) { bs = sc; px = cx; pz = cz; bq = q; } } }
  for (const n of nByD[d]) { if (n.portal) continue; const cx = n.x - x, cz = n.z - z, q = Math.sqrt(cx * cx + cz * cz), sc = q - n.r - 1.6 + R; if (sc < bs) { bs = sc; px = cx; pz = cz; bq = q; } }
  if (bs <= 0) return null; const nx = px / (bq || 1), nz = pz / (bq || 1);
  /* between the two halves of a divided road there is tarmac on both sides: a narrow gap counts as road */
  if (bs < 1.9) for (const e of byD[d]) { if (away(e.bb, x, z) - e.hw + R > 1.9) continue; const p = e.pts; for (let i = 1; i < p.length; i++) { const x0 = p[i - 1][0], z0 = p[i - 1][1], ax = p[i][0] - x0, az = p[i][1] - z0, l2 = ax * ax + az * az || 1; let u = ((x - x0) * ax + (z - z0) * az) / l2; u = u < 0 ? 0 : u > 1 ? 1 : u; const cx = x0 + ax * u - x, cz = z0 + az * u - z, q = Math.sqrt(cx * cx + cz * cz) || 1; if (q - e.hw + R < 1.9 && (cx * nx + cz * nz) / q < -.35) return null; } }
  return { d: bs, nx, nz };
}

/* ---- routing: contraction hierarchies with live traffic ----
   The order is worked out once. Whenever traffic changes, only the shortcuts are rebuilt, then each query runs two small
   searches that only ever climb the hierarchy, one from each end. */
const N = nodes.length, cost = (e, dir) => e.portal ? 1 : e.len / e.sp * e.jam + 1.1; let order = null, rank = null, up = null, down = null; export const stats = { touched: 0, shortcuts: 0, nodes: N, ms: 0 };
function contract(fixed) {
  const F = Array.from({ length: N }, () => new Map()), B = Array.from({ length: N }, () => new Map()), gone = new Uint8Array(N); let cuts = 0;
  const put = (a, b, w, x) => { const o = F[a].get(b); if (a !== b && (!o || w < o.w)) { const r = { w, ...x }; F[a].set(b, r); B[b].set(a, r); } };
  edges.forEach(e => { put(e.a, e.b, cost(e, 1), { e, dir: 1 }); if (!e.ow) put(e.b, e.a, cost(e, -1), { e, dir: -1 }); });
  const needed = v => { const out = []; for (const [a, p] of B[v]) { if (gone[a]) continue; let far = 0; for (const [b, q] of F[v]) if (!gone[b] && b !== a) far = Math.max(far, p.w + q.w); const D = new Map([[a, 0]]), done = new Set(); for (;;) { let n = -1, bd = 1e9; for (const [k, w] of D) if (!done.has(k) && w < bd) { bd = w; n = k; } if (n < 0 || bd > far) break; done.add(n); for (const [m, r] of F[n]) if (!gone[m] && m !== v && bd + r.w < (D.get(m) ?? 1e9)) D.set(m, bd + r.w); } for (const [b, q] of F[v]) if (!gone[b] && b !== a && (D.get(b) ?? 1e9) > p.w + q.w) out.push([a, b, p.w + q.w]); } return out; };
  /* how much a junction adds if it goes next. After each step only its neighbours can have changed */
  const worth = k => { let live = 0; for (const x of F[k].keys()) if (!gone[x]) live++; for (const x of B[k].keys()) if (!gone[x]) live++; return needed(k).length * 2 - live; }, pr = fixed ? null : Array.from({ length: N }, (_, k) => worth(k));
  const seq = fixed ? order : [], U = Array.from({ length: N }, () => []), W = Array.from({ length: N }, () => []), rk = new Int32Array(N);
  for (let i = 0; i < N; i++) { let v; if (fixed) v = order[i]; else { let bp = 1e9; for (let k = 0; k < N; k++) if (!gone[k] && pr[k] < bp) { bp = pr[k]; v = k; } seq.push(v); }
    needed(v).forEach(([a, b, w]) => { put(a, b, w, { via: v }); cuts++; }); for (const [b, r] of F[v]) if (!gone[b]) U[v].push([b, r]); for (const [a, r] of B[v]) if (!gone[a]) W[v].push([a, r]); gone[v] = 1; rk[v] = i; if (!fixed) new Set([...F[v].keys(), ...B[v].keys()]).forEach(k => { if (!gone[k]) pr[k] = worth(k); }); }
  order = seq; rank = rk; up = U; down = W; contract.F = F; stats.shortcuts = cuts;
}
contract(false); export const traffic = () => contract(true);
function unpack(a, b, out) { const r = contract.F[a].get(b); if (r.via === undefined) out.push([r.e, r.dir]); else { unpack(a, r.via, out); unpack(r.via, b, out); } }
function climb(seed, G) { const D = new Map(), P = new Map(), done = new Set(); seed.forEach(([n, w]) => { if (w < (D.get(n) ?? 1e9)) D.set(n, w); }); for (;;) { let n = -1, bd = 1e9; for (const [k, w] of D) if (!done.has(k) && w < bd) { bd = w; n = k; } if (n < 0) break; done.add(n); for (const [m, r] of G[n]) if (bd + r.w < (D.get(m) ?? 1e9)) { D.set(m, bd + r.w); P.set(m, n); } } return { D, P }; }
/* from and to are {e, s} on the network; yaw is the way the car faces */
export function route(from, to, yaw) {
  const t0 = performance.now(), c = (e, dir) => cost(e, dir) / e.len, f = at(from.e, from.s), face = (dir) => yaw === undefined ? 0 : Math.abs(angDiff(yaw, Math.atan2(f.dx * dir, f.dz * dir))) > 1.9 ? 9 : 0;
  const S = [[from.e.b, (from.e.len - from.s) * c(from.e, 1) + face(1)]]; if (!from.e.ow) S.push([from.e.a, from.s * c(from.e, -1) + face(-1)]); const T = [[to.e.a, to.s * c(to.e, 1)]]; if (!to.e.ow) T.push([to.e.b, (to.e.len - to.s) * c(to.e, -1)]);
  let legs = null, best = 1e9; if (from.e === to.e) { const dir = to.s >= from.s ? 1 : -1; if (dir > 0 || !from.e.ow) { best = Math.abs(to.s - from.s) * c(from.e, dir) + face(dir); legs = [{ e: from.e, dir, s0: from.s, s1: to.s }]; } }
  const A = climb(S, up), Z = climb(T, down); let m = -1; for (const [n, w] of A.D) { const q = Z.D.get(n); if (q !== undefined && w + q < best) { best = w + q; m = n; } } stats.touched = A.D.size + Z.D.size;
  if (m >= 0) { const hops = [m], raw = []; while (A.P.has(hops[0])) hops.unshift(A.P.get(hops[0])); let n = m; while (Z.P.has(n)) { n = Z.P.get(n); hops.push(n); } for (let i = 1; i < hops.length; i++) unpack(hops[i - 1], hops[i], raw); const first = hops[0], last = hops[hops.length - 1], sd = first === from.e.b && (from.e.ow || S[0][1] <= (S[1]?.[0] === first ? S[1][1] : 1e9)) ? 1 : -1, td = last === to.e.a && (to.e.ow || T[0][1] <= (T[1]?.[0] === last ? T[1][1] : 1e9)) ? 1 : -1;
    legs = [{ e: from.e, dir: sd, s0: from.s, s1: sd > 0 ? from.e.len : 0 }, ...raw.map(([e, dir]) => ({ e, dir, s0: dir > 0 ? 0 : e.len, s1: dir > 0 ? e.len : 0 })), { e: to.e, dir: td, s0: td > 0 ? 0 : to.e.len, s1: to.s }]; }
  stats.ms = performance.now() - t0; if (!legs) return null; return { legs, time: best, ...trace(legs) };
}
/* the line to follow, on the right-hand side of the road, with rounded corners, plus spoken-style steps */
const lane = e => e.ow ? e.hw * .12 : e.hw * .45;
function trace(legs) {
  const raw = [], q = {}; let len = 0; legs.forEach((l, k) => { if (l.e.portal) { len += 0; raw.push({ cut: true, k }); return; } const L = Math.abs(l.s1 - l.s0), n = Math.max(1, Math.ceil(L / 3)), o = lane(l.e); for (let i = 0; i <= n; i++) { at(l.e, l.s0 + (l.s1 - l.s0) * i / n, q); raw.push({ x: q.x - q.dz * l.dir * o, z: q.z + q.dx * l.dir * o, k, e: l.e }); } });
  const parts = [[]]; raw.forEach(p => { if (p.cut) parts.push([]); else parts[parts.length - 1].push(p); }); const pts = [];
  parts.forEach((P, pi) => { for (let it = 0; it < 5; it++) for (let i = 1; i < P.length - 1; i++) { P[i].x = P[i].x * .5 + (P[i - 1].x + P[i + 1].x) * .25; P[i].z = P[i].z * .5 + (P[i - 1].z + P[i + 1].z) * .25; } P.forEach((p, i) => { if (i) len += Math.hypot(p.x - P[i - 1].x, p.z - P[i - 1].z); p.s = len; p.part = pi; pts.push(p); }); });
  const steps = [], sOf = k => pts.find(p => p.k === k)?.s ?? len, yawAt = (l, u) => { at(l.e, l.s0 + (l.s1 - l.s0) * u, q); return Math.atan2(q.dx * l.dir, q.dz * l.dir); }, L = l => Math.abs(l.s1 - l.s0);
  for (let i = 0; i < legs.length - 1;) { const a = legs[i]; let j = i + 1; while (j < legs.length - 1 && L(legs[j]) < 34 && !legs[j].e.portal && !legs[j + 1].e.portal) j++; const b = legs[j]; if (b.e.portal) { steps.push({ s: a.e.portal ? sOf(j) : pts.filter(p => p.k === i).pop()?.s ?? len, type: "tunnel", text: "Through the tunnel to " + DIST[nodes[b.dir > 0 ? b.e.b : b.e.a].d].short }); i = j + 1; continue; }
    if (!a.e.portal) { const la = L(a) || 1, lb = L(b) || 1, ang = angDiff(yawAt(a, 1 - Math.min(.5, 6 / la)), yawAt(b, Math.min(.5, 12 / lb))), m = Math.abs(ang), side = ang > 0 ? "left" : "right", nm = b.e.name === "Ramp" ? "the ramp" : b.e.bore ? "the " + b.e.name : b.e.name; if (m > 2.6) steps.push({ s: sOf(i + 1), type: "uturn", text: "Make a U-turn" }); else if (m > .95) steps.push({ s: sOf(i + 1), type: side, text: `Turn ${side} onto ${nm}` }); else if (m > .42) steps.push({ s: sOf(i + 1), type: "slight-" + side, text: `Keep ${side} onto ${nm}` }); else if (a.e.name !== b.e.name) steps.push({ s: sOf(i + 1), type: "straight", text: `Continue on ${nm}` }); } i = j; }
  steps.push({ s: len, type: "end", text: "Arrive" }); return { pts, len, steps };
}
