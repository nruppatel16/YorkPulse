/* The ring: one perfect circle around the CN Tower. Streetcar, cars, lamps, people and every building are placed from it.
   Angles run from the lake (0, south) through east, north and west. s runs the same way, in metres along the kerb. */
export const CX = 0, CZ = -22, RR = 62;
export const loopLen = (o = 0) => 2 * Math.PI * (RR + o);
export function loopAt(s, o = 0, out = {}) { const r = RR + o, a = s / r; out.x = CX + Math.sin(a) * r; out.z = CZ + Math.cos(a) * r; out.dx = Math.cos(a); out.dz = -Math.sin(a); return out; }
/* a point on the circle: degrees, metres from the middle. yaw looks outwards */
export const polar = (deg, r) => { const a = deg * Math.PI / 180; return { x: CX + Math.sin(a) * r, z: CZ + Math.cos(a) * r, yaw: a, ux: Math.sin(a), uz: Math.cos(a) }; };
/* nine stops, 32 degrees apart, with the lake on the open side */
export const SLOT = { garden: 52, downtown: 84, campus: 116, experience: 148, projects: 180, home: 212, skills: 244, vaughan: 276, awards: 308 };
/* the tunnels: where the mouth is, how long the bore is, measured from the middle of the ring. York's goes between two places
   and only enters its hill behind them, so its mouth is further out */
export const BORE = { mouth: 97, half: 74, hw: 5.2 }, YORK = { at: 132, mouth: 129 };
export const roadDist = (x, z) => Math.hypot(x - CX, z - CZ) - RR;
export const roadLift = (x, z) => Math.abs(roadDist(x, z)) < 6.55 ? .15 : .03;
export function streetAt(x, z) { if (z > 53) return "Harbourfront"; const d = roadDist(x, z); if (Math.abs(d) > 11) return d < 0 ? "Tower Gardens" : "Toronto"; const a = (Math.atan2(x - CX, z - CZ) * 180 / Math.PI + 360) % 360; return a < 45 || a > 315 ? "Queens Quay W" : a < 135 ? "York St" : a < 225 ? "Front St W" : "Spadina Ave"; }
