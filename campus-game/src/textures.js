import * as THREE from "three";
const DISPLAY = '"Jost Variable", Futura, sans-serif', BODY = '"Instrument Sans Variable", sans-serif';

function canvas(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; }
function toTex(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }

/* A lit building sign. bright > 1 makes it bloom. */
export function signMesh(text, w, h, { bg = "#0c1020", fg = "#fff", border = null, bright = 1.5, weight = 700 } = {}) {
  const [c, x] = canvas(1024, Math.round(1024 * h / w));
  x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height);
  if (border) { x.strokeStyle = border; x.lineWidth = c.height * .06; x.strokeRect(c.height * .07, c.height * .07, c.width - c.height * .14, c.height * .86); }
  let s = c.height * .66; x.font = `${weight} ${s}px ${DISPLAY}`;
  const max = c.width - c.height * .5, tw = x.measureText(text).width; if (tw > max) { s *= max / tw; x.font = `${weight} ${s}px ${DISPLAY}`; }
  x.fillStyle = fg; x.textAlign = "center"; x.textBaseline = "alphabetic"; x.fillText(text, c.width / 2, c.height / 2 + s * .355);
  const m = new THREE.MeshBasicMaterial({ map: toTex(c) }); m.color.setScalar(bright);
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
}

export function radialTex(stops) {
  const [c, x] = canvas(128, 128), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  stops.forEach(([p, col]) => g.addColorStop(p, col)); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return toTex(c);
}

export function wrap(x, text, px, py, maxW, lh, maxLines = 9) {
  const words = text.split(" "); let line = "", n = 0;
  for (const w of words) {
    if (x.measureText(line + w).width > maxW && line) { x.fillText(line.trim(), px, py); py += lh; line = ""; if (++n >= maxLines) return py; }
    line += w + " ";
  }
  x.fillText(line.trim(), px, py); return py + lh;
}

