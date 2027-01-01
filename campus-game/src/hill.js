/* The green hills the tunnels run through. Everything here is worked out from the four tunnel mouths, so what you see,
   what you walk on and what you bump into always agree. u runs into the hill, v across it, both in metres from the mouth. */
import { BORES } from "./net.js";
import { BORE } from "./path.js";
const ss = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export const CUT = 7.7, ARCH = { w: 6.3, h: 6.4 }, HILL = { u0: -24, u1: BORE.half + 42, v: 34, h: 13 };
export const rise = (u, v) => { const a = Math.abs(v); if (u < 0 && a < CUT) return 0; const lump = 1 + .12 * Math.sin(u * .11 + v * .13) + .08 * Math.sin(u * .05 - v * .21); return HILL.h * lump * ss(HILL.u0, 3, u) * (1 - ss(BORE.half + 2, HILL.u1, u)) * (1 - ss(9, 33, a)); };
export const local = (B, x, z) => { const X = x - B.x, Z = z - B.z; return [X * B.dx + Z * B.dz, X * B.dz - Z * B.dx]; };
export const world = (B, u, v) => [B.x + B.dx * u + B.dz * v, B.z + B.dz * u - B.dx * v];
/* height of the hill at a point. "top" is how high you are: low enough inside the bore and there's no hill above you to stand on */
export function terrain(x, z, top) {
  let h = 0; for (const B of BORES) { const X = x - B.x, Z = z - B.z; if (X * X + Z * Z > 17000) continue; const [u, v] = local(B, x, z); if (u < HILL.u0 || u > HILL.u1 || Math.abs(v) > HILL.v) continue; if (u > -1 && u < BORE.half + 18 && Math.abs(v) < ARCH.w + .1 && top < ARCH.h + .4) return 0; h = Math.max(h, rise(u, v)); } return h;
}
/* the tunnel you're in, and how far along */
export function boreAt(x, z, y = 0) { if (y > ARCH.h) return null; for (const B of BORES) { const [u, v] = local(B, x, z); if (u > -30 && u < BORE.half + 18 && Math.abs(v) < CUT) return { B, u, v }; } return null; }
