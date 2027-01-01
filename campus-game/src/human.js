/* Realistic people: scanned-looking avatars from the Microsoft Rocketbox library (MIT), built with realistic-3d-character-generator,
   moved by motion capture. Same interface as makePerson in character.js, so either kind can play any part. */
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { damp, clamp, G, SIZE } from "./builder.js";

const cast = {}, moves = {}; export const people = { ready: false, cast, mats: [] };
export const CAST = ["p3", "p4", "p2"], EXTRAS = ["c1", "c2", "c3", "c4", "c5", "c6"];

/* skin, cloth and hair react to the cool night light: a soft wrap plus a rim so faces never go black */
const shade = (m, kind) => {
  people.mats.push(m); m.envMapIntensity = kind === "Head" ? .55 : .42; if (kind === "Head") { m.roughness = .62; m.normalScale?.set(.85, .85); } else if (kind === "Hair") { m.roughness = .5; m.side = THREE.DoubleSide; m.alphaTest = .38; m.transparent = false; } else { m.roughness = Math.min(1, m.roughness * .92); m.normalScale?.set(1.15, 1.15); }
  m.onBeforeCompile = s => { s.uniforms.uWet = G.wet; s.uniforms.uEro = G.ero; s.uniforms.uDay = G.day; s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uWet,uEro,uDay;").replace("#include <opaque_fragment>", `
    float fr=pow(1.-abs(dot(normalize(normal),normalize(vViewPosition))),3.); outgoingLight+=diffuseColor.rgb*${kind === "Head" ? "mix(vec3(.34,.2,.16),vec3(.16,.09,.07),uDay)" : "vec3(.17,.18,.21)*(1.-.5*uDay)"}+fr*(diffuseColor.rgb*.35+vec3(.02,.03,.06));
    #include <opaque_fragment>`).replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>\n roughnessFactor*=1.-${kind === "Head" ? ".12" : ".3"}*uWet*uEro;`); };
  return m;
};

export async function loadPeople(progress = () => {}) {
  const L = new GLTFLoader().setPath("./people/"), files = [...CAST, ...EXTRAS, "moves_m", "moves_f"]; let n = 0; const get = f => L.loadAsync(f + ".glb").then(g => { progress(++n / files.length); return g; });
  const got = await Promise.all(files.map(get));
  files.forEach((f, i) => { const g = got[i]; if (f.startsWith("moves")) moves[f[6]] = g.animations.map(a => { a.userData = a.userData || {}; return a; }); else { g.scene.traverse(o => { if (o.isMesh) { o.material = shade(o.material, o.name); } }); cast[f] = g.scene; } });
  people.ready = true;
}
const WALK = { m: 1.4, f: 1.29 }, RUN = { m: 3.07, f: 3.16 };
/* clips are shared by everyone of the same build: hip travel is stored in hip heights, so scale it to this skeleton */
function clipsFor(gen, hip) { return Object.fromEntries(moves[gen].map(a => { const c = a.clone(); c.tracks = c.tracks.map(t => { if (!t.name.endsWith(".position")) return t; const q = t.clone(); q.values = Float32Array.from(q.values, v => v * hip); return q; }); return [c.name, c]; })); }
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), pq = new THREE.Quaternion();
/* turn a bone about an axis given in the character's own space */
const twist = (b, root, axis, a) => { if (Math.abs(a) < 1e-4) return; b.parent.getWorldQuaternion(pq); root.getWorldQuaternion(q2); pq.premultiply(q2.invert()); q1.setFromAxisAngle(axis, a); b.quaternion.premultiply(pq.clone().invert().multiply(q1).multiply(pq)); };

export function makeHuman(id, { env } = {}) {
  const src = cast[id], root = new THREE.Group(), body = new THREE.Group(), m = clone(src); root.add(body); body.add(m); const bone = {}, info = src.children[0]?.userData?.gender ? src.children[0].userData : src.userData; let head = null; const parts = { body, bag: new THREE.Group() };
  const packs = []; m.traverse(o => { if (o.isBone) bone[o.name] = o; if (o.isMesh) { o.castShadow = o.name !== "Hair"; o.receiveShadow = true; o.frustumCulled = false; if (o.morphTargetDictionary) head = o; if (o.name.startsWith("Backpack")) packs.push(o); } });
  let bagOn = true; Object.defineProperty(parts.bag, "visible", { get: () => bagOn, set(v) { bagOn = v; packs.forEach(p => { p.visible = v; }); } });
  let gen = "m"; src.traverse(o => { if (o.userData.gender) gen = o.userData.gender === "female" ? "f" : "m"; });
  const B = bone.Bip01, clips = clipsFor(gen, B.position.y), mx = new THREE.AnimationMixer(m), act = {}; for (const k in clips) { const a = act[k] = mx.clipAction(clips[k]); a.play(); a.setEffectiveWeight(0); }
  // the jetpack hangs on the upper back
  const back = new THREE.Group(); parts.torso = back; m.updateMatrixWorld(true); { const s = bone.Bip01_Spine2; s.add(back); const w = new THREE.Quaternion(); s.getWorldQuaternion(w); back.quaternion.copy(w.invert()); const p = new THREE.Vector3(); s.getWorldPosition(p); back.position.copy(s.worldToLocal(new THREE.Vector3(0, p.y - .16, p.z + .06))); }
  parts.head = bone.Bip01_Head;
  const w = { idle: 1 }, off = Math.random() * 9; let phase = 0, waveT = 0, talkT = 0, squash = 0, pitch = 0, roll = 0, yawH = 0, pitH = 0, blink = 1 + Math.random() * 3, blinkA = 0, smile = 0, clk = off; act.idle.time = off;
  let size = SIZE; root.scale.setScalar(size);
  const face = (k, v) => { if (!head) return; const i = head.morphTargetDictionary[k]; if (i !== undefined) head.morphTargetInfluences[i] = v; };
  return {
    root, parts, human: true, resize(k) { size = k; root.scale.setScalar(k); }, wave() { waveT = clips.wave.duration * .8; act.wave.reset().play(); act.wave.time = .25; }, land(v) { squash = Math.min(.16, v * .012); }, get phase() { return phase; }, idle: "idle",
    animate(s, dt) {
      const sp = s.speed || 0, T = {}; clk += dt;
      if (s.mode === "ground") { const mv = clamp(sp / .7, 0, 1), run = clamp((sp - 2.6) / 2.6, 0, 1); T[this.idle] = 1 - mv; T.walk = mv * (1 - run); T.run = mv * run; if (s.talk) { T.talk = 1 - mv; T[this.idle] = 0; } }
      else if (s.mode === "sit") T[s.point ? "sitpoint" : "sit"] = 1; else T[s.mode] = 1;
      let sum = 0; for (const k in act) { w[k] = damp(w[k] || 0, T[k] || 0, k === "fly" || k === "hover" ? 5 : 9, dt); if (w[k] < .002) w[k] = 0; if (k !== "wave") sum += w[k]; }
      waveT = Math.max(0, waveT - dt); w.wave = damp(w.wave || 0, waveT > .25 && s.mode === "ground" && sp < .6 ? 1 : 0, 7, dt);
      // feet stay planted: stride rate follows ground speed, and walk and run share one phase
      const wr = clamp((sp - 2.6) / 2.6, 0, 1), k = B.position.y, dW = clips.walk.duration, dR = clips.run.duration, rate = (1 - wr) * sp / size / WALK[gen] / dW + wr * Math.max(.75, Math.pow(sp / size / RUN[gen], .62)) / dR; if (sp > .05) phase += dt * rate * Math.PI * 2; const u = (phase / (Math.PI * 2)) % 1; act.walk.time = u * dW; act.run.time = u * dR; act.walk.timeScale = act.run.timeScale = 0;
      for (const n in act) act[n].setEffectiveWeight(n === "wave" ? w.wave : w[n] / (sum || 1) * (1 - w.wave)); mx.update(dt);
      // whole-body lean for flight, banking and landing
      const fly = s.mode === "fly" ? clamp(sp / 20, .35, 1) : 0; pitch = damp(pitch, fly * .98, 5, dt); roll = damp(roll, s.mode === "ground" ? clamp(-(s.turn || 0) * sp * .012, -.12, .12) : clamp(-(s.turn || 0) * .75, -.6, .6), 5, dt); squash = damp(squash, 0, 8, dt);
      body.rotation.set(pitch, 0, roll); body.position.y = pitch * .25 - squash + (s.mode === "hover" ? Math.sin(s.t * 2.1) * .06 : 0); 
      // glance about, or at whoever is talking
      const lookY = s.look ?? (s.mode === "ground" && sp < .5 ? Math.sin(clk * .37) * .22 + Math.sin(clk * .91) * .08 : clamp(-(s.turn || 0) * .5, -.4, .4)); yawH = damp(yawH, clamp(lookY, -1.15, 1.15), 4, dt); pitH = damp(pitH, s.mode === "sit" ? -.06 : 0, 4, dt); root.updateWorldMatrix(true, true); twist(bone.Bip01_Neck, body, Y, yawH * .45); bone.Bip01_Neck.updateWorldMatrix(false, true); twist(bone.Bip01_Head, body, Y, yawH * .55); twist(bone.Bip01_Head, body, X, pitH);
      blink -= dt; if (blink < 0) { blink = 2.2 + Math.random() * 3.6; blinkA = .16; } blinkA = Math.max(0, blinkA - dt); const bl = blinkA > 0 ? Math.sin(Math.PI * (1 - blinkA / .16)) : 0; face("eyeBlinkLeft", bl); face("eyeBlinkRight", bl);
      smile = damp(smile, waveT > 0 || s.talk ? .6 : .26, 3, dt); face("mouthSmileLeft", smile); face("mouthSmileRight", smile); talkT = damp(talkT, s.talk ? 1 : 0, 6, dt); face("jawOpen", talkT * Math.max(0, .16 + .16 * Math.sin(clk * 13) + .1 * Math.sin(clk * 21.7))); face("browInnerUp", talkT * .2 * (1 + Math.sin(clk * 1.7)));
    },
  };
}

/* The crowd: six light characters, every pose baked into one texture per character, so a hundred people cost a few draw calls. */
export function crowdKinds(group, per, tones) {
  return EXTRAS.map((id, kind) => {
    const src = clone(cast[id]), hold = new THREE.Group(); hold.add(src); let mesh; src.traverse(o => { if (o.isMesh) mesh = o; }); let gen = "m"; cast[id].traverse(o => { if (o.userData.gender) gen = o.userData.gender === "female" ? "f" : "m"; });
    const sk = mesh.skeleton, B = src.getObjectByName("Bip01"), clips = clipsFor(gen, B.position.y), mx = new THREE.AnimationMixer(src), F = 32, nb = sk.bones.length, data = new Float32Array(nb * 4 * F * 2 * 4), m4 = new THREE.Matrix4(), inv = new THREE.Matrix4();
    ["walk", "idle"].forEach((k, r) => { mx.stopAllAction(); const a = mx.clipAction(clips[k]); a.play(); for (let f = 0; f < F; f++) { mx.setTime(clips[k].duration * f / F); hold.updateMatrixWorld(true); inv.copy(mesh.matrixWorld).invert(); sk.bones.forEach((b, i) => m4.multiplyMatrices(inv, b.matrixWorld).multiply(sk.boneInverses[i]).toArray(data, ((r * F + f) * nb + i) * 16)); } });
    const tex = new THREE.DataTexture(data, nb * 4, F * 2, THREE.RGBAFormat, THREE.FloatType); tex.needsUpdate = true;
    const geo = mesh.geometry.clone(), anim = new Float32Array(per * 2), at = new THREE.InstancedBufferAttribute(anim, 2); geo.setAttribute("aA", at); const pa = geo.getAttribute("_part"); if (pa) geo.setAttribute("aPart", pa); geo.deleteAttribute("_part");
    const inject = s => { s.uniforms.uB = { value: tex }; s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>
      attribute vec4 skinIndex,skinWeight; attribute vec2 aA; attribute float aPart; uniform sampler2D uB; varying float vPart;
      mat4 bn(float i,int r){ int x=int(i)*4; return mat4(texelFetch(uB,ivec2(x,r),0),texelFetch(uB,ivec2(x+1,r),0),texelFetch(uB,ivec2(x+2,r),0),texelFetch(uB,ivec2(x+3,r),0)); }
      mat4 sk4(int r){ return bn(skinIndex.x,r)*skinWeight.x+bn(skinIndex.y,r)*skinWeight.y+bn(skinIndex.z,r)*skinWeight.z+bn(skinIndex.w,r)*skinWeight.w; }`)
      .replace("#include <beginnormal_vertex>", `vPart=aPart; float fr=fract(aA.x)*${F}.; int f0=int(fr); int f1=(f0+1)%${F}; int ro=int(aA.y)*${F}; mat4 SK=sk4(f0+ro)*(1.-fract(fr))+sk4(f1+ro)*fract(fr); vec3 objectNormal=mat3(SK)*normal;`)
      .replace("#include <begin_vertex>", "#include <begin_vertex>\n#ifndef HASN\n float fr=fract(aA.x)*" + F + ".; int f0=int(fr); int ro=int(aA.y)*" + F + "; mat4 SK=sk4(f0+ro);\n#endif\n transformed=(SK*vec4(transformed,1.)).xyz;"); };
    const mat = new THREE.MeshStandardMaterial({ map: mesh.material.map, roughness: .82, alphaTest: .4, side: THREE.DoubleSide, defines: { HASN: 1 } });
    mat.onBeforeCompile = s => { inject(s); s.vertexShader = "varying vec3 vTone;\n" + s.vertexShader.replace("#include <color_vertex>", "#include <color_vertex>\n #ifdef USE_INSTANCING_COLOR\n vColor.rgb=vec3(1.); vTone=mix(vec3(1.),instanceColor.rgb,step(.9,aPart));\n #endif"); s.fragmentShader = "varying vec3 vTone;\n" + s.fragmentShader.replace("#include <color_fragment>", "{ vec3 q=diffuseColor.rgb; float hi=max(q.r,max(q.g,q.b)),lo=min(q.r,min(q.g,q.b)); diffuseColor.rgb*=mix(vTone,vec3(1.),smoothstep(.16,.34,(hi-lo)/max(hi,.02))); }").replace("#include <opaque_fragment>", "float rim=pow(1.-abs(dot(normalize(normal),normalize(vViewPosition))),3.); outgoingLight+=diffuseColor.rgb*(.2+rim*.4);\n#include <opaque_fragment>"); };
    const im = new THREE.InstancedMesh(geo, mat, per); im.castShadow = true; im.frustumCulled = false; im.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); im.customDepthMaterial.onBeforeCompile = inject; im.customDepthMaterial.customProgramCacheKey = () => "crowd-depth" + F; mat.customProgramCacheKey = () => "crowd" + F;
    const c = new THREE.Color(); for (let i = 0; i < per; i++) im.setColorAt(i, c.set(tones[(i * 4 + kind * 3) % tones.length])); group.add(im);
    return { im, at, set(i, M, ph, idle) { im.setMatrixAt(i, M); anim[i * 2] = ph; anim[i * 2 + 1] = idle ? 1 : 0; }, flush() { im.instanceMatrix.needsUpdate = at.needsUpdate = true; }, stride: WALK[gen] * clips.walk.duration };
  });
}
