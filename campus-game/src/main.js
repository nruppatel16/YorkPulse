/* Campus Explorer: a walk around York University's Keele campus, for YorkPulse. */
import "@fontsource-variable/jost"; import "@fontsource-variable/geist"; import "@fontsource-variable/bricolage-grotesque"; import "./style.css";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { G, clamp, damp, lerp, SIZE } from "./builder.js";
import { DIST, nearest, edges } from "./net.js";
import { makeDistrict } from "./district.js";
import { makeStories } from "./stories.js";
import { fleetMats } from "./traffic.js";
import { loadPeople, makeHuman, people } from "./human.js";
import { makePerson } from "./character.js";
import { Player } from "./player.js";
import { boreAt } from "./hill.js";
import { AirPass, GradePass, makeEnv } from "./fx.js";
import { makeSky } from "./sky.js";
import { makeAudio } from "./audio.js";

const $ = id => document.getElementById(id), frameEnd = () => new Promise(r => setTimeout(r));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const YORK = 3, VO = DIST[YORK], touch = matchMedia("(pointer: coarse)").matches, calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const low = /[?&]low\b/.test(location.search) || (touch && (navigator.hardwareConcurrency || 8) <= 6);
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem("yp-campus-" + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem("yp-campus-" + k, JSON.stringify(v)); } catch { /* private window */ } } };

/* the front doors of the three halls, where the marker should stand rather than in the middle of the building */
const DOORS = { vari: [-118.7, 44.1], bergeron: [-358.66, 175.1], scott: [-276.18, 77.4] };
/* what a place on campus has to do with YorkPulse */
const LINKS = { vari: ["/courses", "Find your class chat"], scott: ["/quests", "Find a study buddy"], common: ["/quests", "See who's meeting up"], station: ["/marketplace", "Browse the marketplace"], bergeron: ["/gigs", "See student gigs"], stadium: ["/quests", "Find a gym partner"], kaneff: ["/gigs", "See student gigs"], schulich: ["/marketplace", "Buy and sell textbooks"], observatory: ["/quests", "Start a stargazing night"] };
const AVATARS = [["p3", "Green sweater", { top: "#2f7d4f", topD: "#25633e" }], ["p4", "Purple cardigan", { top: "#7a3fb8", topD: "#5f2f93" }], ["p2", "Pink vest", { top: "#d99a94", topD: "#b97e79" }]];

const audio = makeAudio(), seen = new Set(store.get("seen", []));
$("hint").textContent = touch ? "Left thumb walks, right thumb looks around. Wi-Fi is best for the first load." : "Works best with a keyboard and mouse.";
$("who").insertAdjacentHTML("beforeend", AVATARS.map(([id, n], i) => `<label><input type="radio" name="who" value="${id}"${i ? "" : " checked"}><span>${n}</span></label>`).join(""));

let toastT = 0; const toast = (s, ms = 3200) => { $("toast").textContent = s; $("toast").classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => $("toast").classList.remove("on"), ms); };
const progress = k => { $("bar").firstChild.style.width = Math.round(k * 100) + "%"; $("play").textContent = `Loading campus ${Math.round(k * 100)}%`; };

init().catch(e => { console.error(e); $("play").textContent = "3D isn't available here"; $("bar").hidden = true; $("hint").textContent = "This browser couldn't start the 3D view. Try a recent version of Chrome, Edge, Firefox or Safari."; });

async function init() {
  const canvas = $("view"), renderer = new THREE.WebGLRenderer({ canvas, antialias: low, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.05; renderer.shadowMap.enabled = !low; renderer.shadowMap.type = THREE.PCFShadowMap;
  await Promise.all([document.fonts.load('700 40px "Jost Variable"')]).catch(() => {});

  /* people. Their pictures load as plain images: the site's security policy blocks the faster route the loader would pick */
  if (!low) { const fast = window.createImageBitmap; window.createImageBitmap = undefined; try { await loadPeople(k => progress(k * .35)); } catch (e) { console.warn("Using simple figures", e); } window.createImageBitmap = fast; }

  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(56, 1, .25, 1700); camera.layers.enable(1); const fog = scene.fog = new THREE.FogExp2("#b4cadb", .0012);
  const U = { time: G.time, dusk: G.dusk, day: G.day, party: { value: 0 }, storm: G.rain, flash: { value: 0 }, uSun: G.sun }; G.rain.value = 0; G.wet.value = .2; G.snow.value = 0; G.day.value = 1; G.dusk.value = 0;
  const sky = makeSky(scene, U); sky.frustumCulled = false; if (!sky.parent) scene.add(sky); sky.position.z = VO.z;
  const hemi = new THREE.HemisphereLight("#cfe2f7", "#8d9470", 1.75), sun = new THREE.DirectionalLight("#fff0d6", 4.4); sun.castShadow = !low; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -42, right: 42, top: 42, bottom: -42, near: 1, far: 190 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .06; scene.add(hemi, sun, sun.target);
  const env = makeEnv(renderer, sky, U);

  /* the campus, built in small slices so the page stays responsive */
  const V = makeDistrict(scene, YORK, null, low); let n = 0; while (!V.build(14)) { progress(.35 + .5 * (1 - Math.exp(-(++n) / 60))); await frameEnd(); }
  V.group.visible = true; const real = V.late ? await V.late.catch(() => null) : null; progress(.9); await frameEnd();
  const stories = makeStories(V, { osm: V.osm, VO, low, audio, say: toast, seen, trees: (V.trees || []).map(p => [p[0] - VO.x, p[1] - VO.z]) }); for (const j of stories.jobs) { j(); await frameEnd(); }

  /* landmarks: a column of light over each one until you've been there */
  const spots = Object.values(V.stops).map(s => { const d = DOORS[s.id]; return { id: s.id, name: s.name, color: s.color, ex: s.ex, x: d ? d[0] + VO.x : s.look.x + VO.x, z: d ? d[1] + VO.z : s.look.z + VO.z, road: s }; });
  spots.forEach(s => { if (V.inside(s.x, 1, s.z, .6)) { s.x = s.road.x; s.z = s.road.z; } const P = { x: s.x, y: 0, z: s.z }; V.push(P, .8); s.x = P.x; s.z = P.z; });
  const column = new THREE.CylinderGeometry(1.1, 1.1, 60, 20, 1, true).translate(0, 30, 0); spots.forEach(s => { s.mesh = new THREE.Mesh(column, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { c: { value: new THREE.Color("#e31837") } }, vertexShader: "varying vec2 u; void main(){u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "uniform vec3 c; varying vec2 u; void main(){ gl_FragColor=vec4(c,pow(1.-u.y,2.)*.4); }" })); s.mesh.position.set(s.x, 0, s.z); s.mesh.visible = !seen.has(s.id); scene.add(s.mesh); });
  const total = spots.length + stories.list.length, foundN = () => spots.filter(s => seen.has(s.id)).length + stories.found;

  /* the player */
  const still = { setThrust: () => 0 }, START = { x: -62, z: 30, lx: -133, lz: 48 };
  let me = null, player = null; const become = id => { if (me) scene.remove(me.root); me = people.ready ? makeHuman(id) : makePerson(AVATARS.find(a => a[0] === id)[2]); scene.add(me.root); if (player) player.person = me; else player = new Player(me, still); player.jet = still; };
  become(AVATARS[0][0]); player.world = V; player.pos.set(START.x + VO.x, .1, START.z + VO.z); V.push(player.pos, .5); player.yaw = Math.atan2(START.lx - START.x, START.lz - START.z);
  $("who").onchange = e => become(e.target.value);
  const envOn = k => { fleetMats.forEach(m => { m.envMap = env[k]; m.needsUpdate = true; }); people.mats.forEach(m => { m.envMap = env[k]; m.needsUpdate = true; }); }; envOn(2);

  /* rendering */
  let composer = null, air = null, bloom = null, pr = Math.min(devicePixelRatio, low ? 1.25 : 1.75); const noCar = { glow: 0, yaw: 0, lamp: new THREE.Object3D() };
  if (!low) { composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(4, 4) })); composer.addPass(new RenderPass(scene, camera)); air = new AirPass(camera, V.lamps); composer.addPass(air); bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .16, .45, 1.55); composer.addPass(bloom); composer.addPass(new OutputPass()); composer.addPass(new GradePass(bloom)); }
  const resize = () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setPixelRatio(pr); renderer.setSize(innerWidth, innerHeight, false); composer?.setPixelRatio(pr); composer?.setSize(innerWidth, innerHeight); }; addEventListener("resize", resize); resize();

  /* light: 0 night, 1 golden hour, 2 day */
  const C = c => new THREE.Color(c), LIGHT = [{ fog: C("#1d1a3a"), sun: C("#c9d6ff"), sky: C("#b9c4f7"), gr: C("#5e4c66"), si: 2.1, hi: 1.38, fd: .0027, bs: .38, bt: 1 }, { fog: C("#b07a58"), sun: C("#ffb877"), sky: C("#c9c4dc"), gr: C("#8a6a55"), si: 4.6, hi: 1.85, fd: .0016, bs: .27, bt: 1.3 }, { fog: C("#b4cadb"), sun: C("#fff0d6"), sky: C("#cfe2f7"), gr: C("#8d9470"), si: 4.4, hi: 1.75, fd: .0011, bs: .16, bt: 1.55 }];
  const LOW = new THREE.Vector3(-.952, .088, .293).normalize(), NOON = new THREE.Vector3(-.52, .7, .49).normalize(), MOON = new THREE.Vector3(-34, 78, 46), dir = new THREE.Vector3(), tmp = new THREE.Vector3(); let time = 2;
  const setTime = k => { time = k; $("bTime").textContent = ["Night", "Sunset", "Day"][k]; envOn(k); };
  function lights(dt) {
    G.dusk.value = damp(G.dusk.value, time === 1 ? 1 : 0, 1.8, dt); G.day.value = damp(G.day.value, time === 2 ? 1 : 0, 1.8, dt); const k = G.dusk.value, d = G.day.value, [N, S, D] = LIGHT, mix = p => lerp(lerp(N[p], S[p], k), D[p], d), tint = (c, p) => c.lerpColors(N[p], S[p], k).lerp(D[p], d);
    G.sun.value.copy(LOW).lerp(NOON, d).normalize(); tint(fog.color, "fog"); fog.density = mix("fd"); tint(hemi.color, "sky"); tint(hemi.groundColor, "gr"); hemi.intensity = mix("hi"); tint(sun.color, "sun"); sun.intensity = mix("si"); if (bloom) { bloom.strength = mix("bs"); bloom.threshold = mix("bt"); }
    const s = 84 / 2048 * 8, P = player.pos; sun.target.position.set(Math.round(P.x / s) * s, P.y, Math.round(P.z / s) * s); dir.copy(MOON).lerp(tmp.copy(LOW).multiplyScalar(88).setY(25), k).lerp(tmp.copy(NOON).multiplyScalar(92), d); sun.position.copy(sun.target.position).add(dir);
    V.dim.forEach(m => { m.opacity = 1 - d; m.visible = d < .98; }); if (V.far) { V.far.material.opacity = .75 * (1 - d); V.far.visible = d < .98; }
  }

  /* map */
  const map = $("map"), mx = map.getContext("2d"), base = document.createElement("canvas"), R0 = 720, SC = 1.6; base.width = base.height = R0 * 2 * SC; { const x = base.getContext("2d"), pt = (a, b) => [(a + R0) * SC, (b + R0) * SC]; x.fillStyle = "#dfe8d3"; x.fillRect(0, 0, base.width, base.height); x.strokeStyle = "#fff"; x.lineCap = x.lineJoin = "round"; edges.filter(e => e.d === YORK && !e.portal && !e.bore).forEach(e => { x.lineWidth = e.hw * 2 * SC; x.beginPath(); e.pts.forEach(([a, b], i) => x[i ? "lineTo" : "moveTo"](...pt(a - VO.x, b - VO.z))); x.stroke(); }); V.osm.buildings.forEach(([, , p, name]) => { x.fillStyle = name ? "#b9a7a1" : "#cbbfba"; x.beginPath(); for (let i = 0; i < p.length; i += 2) x[i ? "lineTo" : "moveTo"](...pt(p[i], p[i + 1])); x.closePath(); x.fill(); }); }
  function drawMap() {
    const S = map.width, z = .62, X = player.pos.x - VO.x, Z = player.pos.z - VO.z, half = S / 2, put = (x, zz) => [half + (x - VO.x - X) * SC * z, half + (zz - VO.z - Z) * SC * z]; mx.fillStyle = "#dfe8d3"; mx.fillRect(0, 0, S, S); mx.save(); mx.translate(half - (X + R0) * SC * z, half - (Z + R0) * SC * z); mx.scale(z, z); mx.drawImage(base, 0, 0); mx.restore();
    const dot = (x, zz, c, got) => { let [a, b] = put(x, zz); const e = 14, off = a < e || b < e || a > S - e || b > S - e; if (off && got) return; a = clamp(a, e, S - e); b = clamp(b, e, S - e); mx.beginPath(); mx.arc(a, b, off ? 6 : 9, 0, 7); mx.fillStyle = got ? "#fff" : c; mx.fill(); mx.lineWidth = 3.5; mx.strokeStyle = got ? c : "#fff"; mx.stroke(); };
    stories.dots().forEach(d => dot(d.x, d.z, "#7a3fb8", d.seen)); spots.forEach(s => dot(s.x, s.z, "#e31837", seen.has(s.id)));
    mx.save(); mx.translate(half, half); mx.rotate(Math.PI - camYaw); mx.beginPath(); mx.moveTo(0, -17); mx.lineTo(11, 12); mx.lineTo(0, 6); mx.lineTo(-11, 12); mx.closePath(); mx.fillStyle = "#191316"; mx.fill(); mx.lineWidth = 3; mx.strokeStyle = "#fff"; mx.stroke(); mx.restore();
  }
  const count = () => { $("count").textContent = `${foundN()} of ${total} found`; };

  /* finding things */
  let near = null, card = null;
  const mark = id => { if (seen.has(id)) return; seen.add(id); store.set("seen", [...seen]); const s = spots.find(q => q.id === id); if (s) s.mesh.visible = false; count(); if (foundN() === total) { audio.win(); setTimeout(() => toast("You found everything on campus. Nice walk.", 6000), 600); } else audio.found(); };
  const closeCard = () => { if (!card) return; card = null; $("card").hidden = true; canvas.focus({ preventScroll: true }); };
  function openCard(id) {
    const s = spots.find(q => q.id === id) || stories.get(id), l = LINKS[id], ex = s.ex; card = id; mark(id); near = null; $("prompt").hidden = true; keys.clear();
    $("card").innerHTML = `<button class="x" type="button">Close</button><h2 id="cardH">${esc(ex.title)}</h2><p class="k">${esc(ex.kicker)}</p><p class="t">${esc(ex.text)}</p>${ex.points ? `<dl>${ex.points.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join("")}</dl>` : ""}${l ? `<a class="go" href="${l[0]}">${esc(l[1])}</a>` : ""}`;
    $("card").hidden = false; $("card").scrollTop = 0; const x = $("card").querySelector(".x"); x.onclick = closeCard; x.focus({ preventScroll: true });
  }
  const use = () => { if (card) { closeCard(); return; } if (!near) return; audio.click(); if (near.startsWith("st:")) { const id = stories.use(near); near = null; $("prompt").hidden = true; if (id) openCard(id); } else openCard(near); };
  $("prompt").onclick = use;
  function look() {
    if (card) return; const P = player.pos; let b = stories.near(P), bd = 11; if (!b) for (const s of spots) { const d = Math.hypot(P.x - s.x, P.z - s.z); if (d < bd && P.y < 3) { bd = d; b = s.id; } }
    if (b === near) return; near = b; $("prompt").hidden = !b; if (b) $("prompt").innerHTML = `${touch ? "" : "<kbd>E</kbd>"}${esc(b.startsWith("st:") ? stories.verb(b) : "Look at " + spots.find(s => s.id === b).name.replace(/^The /, "the "))}`;
  }

  /* guide */
  const travel = (x, z, lx, lz) => { $("guide").close(); closeCard(); const P = player.pos; P.set(x, .1, z); V.push(P, .6); player.vel.set(0, 0, 0); player.grounded = true; camYaw = player.yaw = Math.atan2(lx - P.x, lz - P.z); snap = true; V.sections.update({ x: P.x - VO.x, z: P.z - VO.z }, { x: 0, z: 0 }, 0, true); };
  function openGuide() {
    keys.clear(); $("guideP").textContent = `${foundN()} of ${total} found. Pick a place to jump there.`;
    const row = (id, name, c, got) => `<button type="button" data-id="${id}" class="${got ? "got" : ""}" style="--c:${c}"><i></i><b>${esc(name)}</b><em>${got ? "Found" : "Not found yet"}</em></button>`;
    $("list").innerHTML = `<h3>Landmarks</h3>${spots.map(s => row(s.id, s.name, "#e31837", seen.has(s.id))).join("")}<h3>Campus stories</h3>${stories.list.map(s => row(s.id, s.ex.title, "#7a3fb8", seen.has(s.id))).join("")}`;
    $("list").onclick = e => { const id = e.target.closest("[data-id]")?.dataset.id; if (!id) return; const s = spots.find(q => q.id === id); if (s) { const dx = s.x - s.road.look.x - VO.x, dz = s.z - s.road.look.z - VO.z, l = Math.hypot(dx, dz) || 1; travel(s.x + dx / l * 5, s.z + dz / l * 5, s.road.look.x + VO.x, s.road.look.z + VO.z); } else { const q = stories.list.find(o => o.id === id), a = q.yaw; travel(q.x + VO.x + Math.sin(a) * 6.5, q.z + VO.z + Math.cos(a) * 6.5, q.x + VO.x, q.z + VO.z); } };
    $("guide").showModal();
  }
  $("guideBtn").onclick = openGuide; $("bHelp").onclick = () => { keys.clear(); $("help").showModal(); }; $("bTime").onclick = () => setTime((time + 2) % 3); $("bSound").onclick = () => { const on = audio.toggle(); $("bSound").textContent = on ? "Sound on" : "Sound off"; $("bSound").setAttribute("aria-pressed", on); };
  document.querySelectorAll("[data-close]").forEach(b => { b.onclick = () => b.closest("dialog").close(); }); document.querySelectorAll("dialog").forEach(d => { d.onclick = e => { if (e.target === d) d.close(); }; });

  /* input */
  const keys = new Set(), stick = { x: 0, y: 0 }; let mode = "start", camYaw = player.yaw, camPitch = .16, zoom = 6.6, snap = true, jump = false, t = 0; const K = (...a) => a.some(k => keys.has(k)), modal = () => $("guide").open || $("help").open;
  addEventListener("keydown", e => { if (mode !== "play" || modal() || e.metaKey || e.ctrlKey || e.altKey) return; if (e.code === "Escape") { closeCard(); return; } if (e.code === "KeyE" && !e.repeat) { e.preventDefault(); use(); return; } if (e.code === "KeyM" && !e.repeat) { openGuide(); return; } if (e.target.closest?.("button, a") && (e.code === "Space" || e.code === "Enter")) return; if (/^(Arrow|Space)/.test(e.code)) e.preventDefault(); if (e.code === "Space" && !e.repeat) jump = true; keys.add(e.code); });
  addEventListener("keyup", e => keys.delete(e.code)); addEventListener("blur", () => keys.clear());
  const drags = new Map(); let sid = null; canvas.addEventListener("pointerdown", e => { if (mode !== "play") return; canvas.focus({ preventScroll: true }); canvas.setPointerCapture(e.pointerId); if (e.pointerType === "touch" && e.clientX < innerWidth * .45 && sid === null) { sid = e.pointerId; stick.ox = e.clientX; stick.oy = e.clientY; } else drags.set(e.pointerId, [e.clientX, e.clientY]); });
  canvas.addEventListener("pointermove", e => { if (e.pointerId === sid) { const dx = (e.clientX - stick.ox) / 50, dy = (e.clientY - stick.oy) / 50, l = Math.max(1, Math.hypot(dx, dy)); stick.x = dx / l; stick.y = -dy / l; $("stick").firstChild.style.transform = `translate(${stick.x * 36}px,${-stick.y * 36}px)`; return; } const d = drags.get(e.pointerId); if (!d) return; const s = touch ? .0065 : .0045; camYaw -= (e.clientX - d[0]) * s; camPitch = clamp(camPitch + (e.clientY - d[1]) * s * .8, -.25, 1.2); d[0] = e.clientX; d[1] = e.clientY; });
  const up = e => { drags.delete(e.pointerId); if (e.pointerId === sid) { sid = null; stick.x = stick.y = 0; $("stick").firstChild.style.transform = ""; } }; canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", up); canvas.addEventListener("wheel", e => { if (mode === "play") { e.preventDefault(); zoom = clamp(zoom * (1 + Math.sign(e.deltaY) * .1), 2.8, 15); } }, { passive: false });
  if (touch) { $("stick").hidden = $("jump").hidden = false; $("jump").onpointerdown = () => { jump = true; }; }

  const hooks = { jump: () => audio.jump(), land() {}, splash() {}, step: run => audio.step(run) }, camPos = new THREE.Vector3(), aim = new THREE.Vector3(), want = new THREE.Vector3(), tgt = new THREE.Vector3(); let reach = zoom, street = "", tick = 0, warned = 0;
  const blocked = (x, y, z) => V.inside(x, y, z, .2);
  function cam(dt) {
    const P = player.pos;
    if (mode === "start") { const a = calm ? 0 : Math.sin(t * .07) * .12, y = player.yaw + Math.PI * .86 + a; want.set(P.x + Math.sin(player.yaw) * 4.6 + Math.cos(y) * .6, 1.75, P.z + Math.cos(player.yaw) * 4.6 + Math.sin(a) * 2); /* over the player's shoulder towards Vari Hall, with room for the text on the left */ want.set(P.x - Math.sin(player.yaw) * 7 - Math.cos(player.yaw) * -1.2, 2.6, P.z - Math.cos(player.yaw) * 7 - Math.sin(player.yaw) * 1.2); const right = innerWidth > 760 ? 4.2 : 0, rx = -Math.cos(player.yaw), rz = Math.sin(player.yaw); camPos.copy(want); aim.set(P.x + Math.sin(player.yaw + a * .3) * 24 - rx * right * 2.4, innerWidth > 760 ? 6 : -1.5, P.z + Math.cos(player.yaw + a * .3) * 24 - rz * right * 2.4); camera.position.copy(camPos); camera.lookAt(aim); return; }
    const cp = Math.cos(camPitch), sx = Math.sin(camYaw) * cp, sz = Math.cos(camYaw) * cp, sy = Math.sin(camPitch); tgt.set(P.x, P.y + 1.5 * SIZE, P.z); let d = zoom; for (let i = 2; i <= 14; i++) { const q = zoom * i / 14; if (blocked(tgt.x - sx * q, tgt.y + sy * q, tgt.z - sz * q)) { d = Math.max(1.2, zoom * (i - 1) / 14); break; } }
    reach = snap || d < reach ? d : damp(reach, d, 3, dt); want.set(tgt.x - sx * reach, Math.max(.35, tgt.y + sy * reach), tgt.z - sz * reach); const k = snap ? 1 : 1 - Math.exp(-15 * dt); camPos.lerp(want, k); aim.lerp(tgt, snap ? 1 : 1 - Math.exp(-20 * dt)); snap = false; camera.position.copy(camPos); camera.lookAt(aim);
  }
  function step(dt) {
    t += dt; G.time.value = t; const P = player.pos;
    if (mode === "play") {
      const free = !card && !modal(), x = (K("KeyD", "ArrowRight") ? 1 : 0) - (K("KeyA", "ArrowLeft") ? 1 : 0) + stick.x, y = (K("KeyW", "ArrowUp") ? 1 : 0) - (K("KeyS", "ArrowDown") ? 1 : 0) + stick.y; if (card && (x || y)) closeCard();
      const ox = P.x, oz = P.z; player.update(dt, t, free ? { x, y, run: K("ShiftLeft", "ShiftRight") || Math.hypot(stick.x, stick.y) > .97, up: false, down: false, jump } : { x: 0, y: 0 }, camYaw, V.cols, V.circles, hooks); jump = false;
      /* the road tunnel at the edge of the map leads nowhere in this version */
      const b = boreAt(P.x, P.z, P.y); if (b && b.u > -4) { P.x = ox; P.z = oz; player.vel.set(0, 0, 0); if (t - warned > 5) { warned = t; toast("That tunnel leads off campus. There's more to see this way."); } }
      look(); if (++tick % 4 === 0) drawMap(); if (tick % 20 === 1) { const k = nearest(P.x, P.z), s = spots.map(s => [Math.hypot(s.x - P.x, s.z - P.z), s.name]).sort((a, b) => a[0] - b[0])[0], w = s[0] < 45 ? s[1] : k && k.sc < 14 ? k.e.name : "Keele campus"; if (w !== street) $("where").textContent = street = w; }
    } else { me.animate({ speed: 0, mode: "ground", t }, dt); me.root.position.copy(P); me.root.rotation.y = player.yaw; }
    V.sections.update({ x: P.x - VO.x, z: P.z - VO.z }, player.vel, P.y); V.update(t, dt, P); stories.tick(dt, P, mode === "play"); lights(dt); cam(dt);
    spots.forEach(s => { if (s.mesh.visible) s.mesh.scale.x = s.mesh.scale.z = clamp(Math.hypot(s.x - camera.position.x, s.z - camera.position.z) / 45, .35, 5); });
    camera.updateMatrixWorld(); real?.tick(camera, P, dt); air?.update(camera.position, G.dusk.value, .5, noCar); air?.shoot(8, 0, 0, 9, dt);
  }
  const render = () => { if (composer) composer.render(); else renderer.render(scene, camera); };

  V.sections.update({ x: player.pos.x - VO.x, z: player.pos.z - VO.z }, { x: 0, z: 0 }, 0, true); setTime(2); lights(9); step(.016); await Promise.race([renderer.compileAsync(scene, camera).catch(() => {}), new Promise(r => setTimeout(r, 12000))]); render(); progress(1); count();

  let last = performance.now(), acc = 0, fr = 0; const quality = () => { const fps = fr / acc; acc = fr = 0; if (fps >= 40) return; if (pr > .85) { pr = Math.max(.75, pr - .25); resize(); } else if (air?.enabled) air.enabled = false; else if (renderer.shadowMap.enabled) { renderer.shadowMap.enabled = false; sun.castShadow = false; scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => { m.needsUpdate = true; }); }); } };
  function loop(now) { requestAnimationFrame(loop); const raw = (now - last) / 1000; last = now; if (document.hidden || window.__hold) return; step(clamp(raw, .001, .05)); render(); if (raw < .25) { acc += raw; if (++fr >= 90) quality(); } } requestAnimationFrame(loop);
  document.addEventListener("visibilitychange", () => audio.hide(document.hidden));

  $("play").textContent = seen.size ? "Continue exploring" : "Start exploring"; $("play").disabled = false; $("bar").style.visibility = "hidden";
  $("play").onclick = () => { audio.start(); mode = "play"; snap = true; $("start").classList.add("gone"); setTimeout(() => { $("start").hidden = true; }, calm ? 0 : 500); $("hud").hidden = false; canvas.focus(); drawMap(); me.wave?.(); toast(touch ? "Walk to a red light column to find a landmark." : "Walk to a red light column to find a landmark. Purple dots on the map are stories.", 5200); };
  if (import.meta.env.DEV) window.__c = { V, player, spots, stories, step, render, camera, setTime, travel, openCard, renderer, seen, sim: (k, d = 1 / 60) => { for (let i = 0; i < k; i++) step(d); }, keys, set yaw(v) { camYaw = v; }, set pitch(v) { camPitch = v; }, set zoom(v) { zoom = v; snap = true; }, get fps() { return fr / acc; }, get near() { return near; } };
}
