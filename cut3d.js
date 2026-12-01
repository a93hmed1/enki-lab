// ENKI LAB — محرك التقطيع ثلاثي الأبعاد (Three.js + three-pinata + Rapier)
import * as THREE from 'three';
import { DestructibleMesh } from './vendor/three-pinata.es.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';

let RAPIER = null;
export async function load() {
  try { RAPIER = await import('./vendor/rapier.es.js'); await RAPIER.init(); }
  catch (e) { console.warn('Rapier غير متاح، سيُستعمل محرك فيزياء مبسّط', e); RAPIER = null; }
}

/* ============ أدوات الملمس ============ */
function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function ctex(w, h, draw, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); }
  return t;
}
function noiseFill(g, w, h, base, cols, n, smin, smax, r) {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < n; i++) { g.fillStyle = cols[Math.floor(r() * cols.length)]; const s = smin + r() * (smax - smin); g.beginPath(); g.ellipse(r() * w, r() * h, s, s * (0.5 + r() * 0.6), r() * 3, 0, Math.PI * 2); g.fill(); }
}
const TX = {};
function T(key) {
  if (TX[key]) return TX[key];
  const r = mulberry(key.length * 977 + key.charCodeAt(0));
  let t;
  switch (key) {
    case 'face': t = ctex(1024, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#fbf1f3'); gr.addColorStop(1, '#efd6dc'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(255,255,255,${r() * 0.25})`; g.fillRect(r() * w, r() * h, 2, 2); }
      const cx = w * 0.25, cy = h * 0.5; g.fillStyle = '#2a1a1a'; g.beginPath(); g.ellipse(cx - 40, cy - 6, 11, 18, 0, 0, 7); g.ellipse(cx + 40, cy - 6, 11, 18, 0, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(cx - 37, cy - 12, 4, 0, 7); g.arc(cx + 43, cy - 12, 4, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,110,140,.45)'; g.beginPath(); g.ellipse(cx - 72, cy + 22, 26, 13, 0, 0, 7); g.ellipse(cx + 72, cy + 22, 26, 13, 0, 0, 7); g.fill();
      g.strokeStyle = '#2a1a1a'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.arc(cx, cy + 12, 14, 0.25, Math.PI - 0.25); g.stroke(); }); break;
    case 'mochiIn': t = ctex(256, 256, (g, w, h) => noiseFill(g, w, h, '#fbf3f5', ['#f3e3e7', '#ffffff'], 300, 2, 6, r), 2); break;
    case 'bean': t = ctex(256, 256, (g, w, h) => noiseFill(g, w, h, '#6e1020', ['#8a1a2c', '#4e0a16', '#9a2638'], 500, 2, 7, r), 2); break;
    case 'ham': t = ctex(512, 512, (g, w, h) => { noiseFill(g, w, h, '#e59aa0', ['#d9838b', '#efb3b8', '#c97077'], 1400, 2, 7, r);
      g.strokeStyle = 'rgba(255,240,240,.75)'; for (let i = 0; i < 26; i++) { g.lineWidth = 2 + r() * 6; g.beginPath(); let x = r() * w, y = r() * h; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - .5) * 60; y += (r() - .5) * 60; g.lineTo(x, y); } g.stroke(); } }, 1.5); break;
    case 'melonRind': t = ctex(1024, 512, (g, w, h) => { g.fillStyle = '#3c9a44'; g.fillRect(0, 0, w, h); g.fillStyle = '#1b5e22';
      for (let i = 0; i < 18; i++) { const x0 = i * w / 18; g.beginPath(); g.moveTo(x0, 0); for (let y = 0; y <= h; y += 16) g.lineTo(x0 + Math.sin(y * .05 + i) * 10 + (r() - .5) * 8, y); for (let y = h; y >= 0; y -= 16) g.lineTo(x0 + 26 + Math.sin(y * .05 + i) * 10 + (r() - .5) * 8, y); g.fill(); } }); break;
    case 'melonFlesh': t = ctex(512, 512, (g, w, h) => { noiseFill(g, w, h, '#e8384f', ['#f25a6e', '#d42840', '#ff6a7e'], 900, 2, 8, r);
      g.fillStyle = '#1a0c0c'; for (let i = 0; i < 26; i++) { g.save(); g.translate(r() * w, r() * h); g.rotate(r() * 3); g.beginPath(); g.ellipse(0, 0, 11, 6, 0, 0, 7); g.fill(); g.restore(); } }, 1.4); break;
    case 'rindIn': t = ctex(128, 128, (g, w, h) => noiseFill(g, w, h, '#d7f0b0', ['#c4e69a', '#e9f8cf'], 120, 2, 6, r)); break;
    case 'peel': t = ctex(512, 256, (g, w, h) => noiseFill(g, w, h, '#ff9a1f', ['#f08a10', '#ffad3d', '#e57d05'], 2600, 1.5, 3.5, r), 1); break;
    case 'orangeIn': t = ctex(512, 512, (g, w, h) => { noiseFill(g, w, h, '#ffa726', ['#ffb74d', '#fb8c00'], 500, 3, 9, r); g.strokeStyle = 'rgba(255,240,200,.55)';
      for (let i = 0; i < 160; i++) { g.lineWidth = 1 + r() * 2; const x = r() * w, y = r() * h, a = r() * 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 24, y + Math.sin(a) * 24); g.stroke(); } }, 1.5); break;
    case 'pith': t = ctex(128, 128, (g, w, h) => noiseFill(g, w, h, '#fff1d6', ['#ffe9c2', '#fffaf0'], 80, 2, 6, r)); break;
    case 'sponge': t = ctex(256, 256, (g, w, h) => noiseFill(g, w, h, '#f3d39b', ['#e2bb7a', '#fbe3b8', '#d9ab63'], 700, 1.5, 5, r), 2); break;
    case 'cream': t = ctex(128, 128, (g, w, h) => noiseFill(g, w, h, '#fff6e8', ['#fdeed8', '#ffffff'], 60, 3, 8, r)); break;
    case 'chocoCake': t = ctex(256, 256, (g, w, h) => noiseFill(g, w, h, '#5a2e18', ['#4a2412', '#6b3a20'], 400, 2, 6, r), 2); break;
    case 'frost': t = ctex(512, 512, (g, w, h) => { g.fillStyle = '#fffaf2'; g.fillRect(0, 0, w, h); const C = ['#e63946', '#ffd60a', '#2a9d4a', '#1d70e0', '#ff9f1c', '#8e44ad'];
      for (let i = 0; i < 420; i++) { g.save(); g.translate(r() * w, r() * h); g.rotate(r() * 3); g.fillStyle = C[Math.floor(r() * C.length)]; g.fillRect(-8, -2.5, 16, 5); g.restore(); } }); break;
    case 'crust': t = ctex(512, 512, (g, w, h) => noiseFill(g, w, h, '#b8742a', ['#9a5a1a', '#c98a3d', '#87490f', '#d99a4a'], 1500, 3, 12, r), 1); break;
    case 'crumb': t = ctex(256, 256, (g, w, h) => { noiseFill(g, w, h, '#f4dcae', ['#e6c78c', '#fbe9c9'], 400, 2, 6, r); g.fillStyle = '#d9b77a'; for (let i = 0; i < 90; i++) { g.beginPath(); g.ellipse(r() * w, r() * h, 2 + r() * 6, 1.5 + r() * 3, r() * 3, 0, 7); g.fill(); } }, 2); break;
    case 'cheese': t = ctex(512, 512, (g, w, h) => { g.fillStyle = '#ffd34d'; g.fillRect(0, 0, w, h); for (let i = 0; i < 30; i++) { const x = r() * w, y = r() * h, s = 8 + r() * 26; g.fillStyle = '#e8b326'; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); g.fillStyle = '#f7c83a'; g.beginPath(); g.arc(x - s * .2, y - s * .2, s * .65, 0, 7); g.fill(); } }, 1); break;
    case 'sand': t = ctex(256, 256, (g, w, h) => noiseFill(g, w, h, '#ffffff', ['#f0f0f0', '#e0e0e0', '#ffffff'], 1800, 1, 2.2, r), 3); break;
    case 'soap': t = ctex(128, 128, (g, w, h) => noiseFill(g, w, h, '#ffffff', ['#f6f6f6', '#ffffff'], 40, 4, 12, r)); break;
    case 'wood': t = ctex(1024, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#c88d55'); gr.addColorStop(.5, '#d8a26a'); gr.addColorStop(1, '#c28650'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(120,70,30,.28)'; for (let i = 0; i < 70; i++) { g.lineWidth = 1 + r() * 2.5; const y = r() * h; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= w; x += 40) g.lineTo(x, y + Math.sin(x * .01 + i) * 6 + (r() - .5) * 3); g.stroke(); }
      g.fillStyle = 'rgba(100,55,20,.25)'; for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(r() * w, r() * h, 10 + r() * 14, 4 + r() * 5, 0, 0, 7); g.fill(); } }); break;
  }
  TX[key] = t; return t;
}

/* ============ المواد (12) ============ */
const std = (o) => new THREE.MeshStandardMaterial(o);
function inner(o, shell) { const m = std(o); if (shell) { m.polygonOffset = true; m.polygonOffsetFactor = 2; m.polygonOffsetUnits = 6; } return m; }
function mochiGeo(r, sx, sy, flat) {
  const g = new THREE.SphereGeometry(r, 64, 40); g.scale(sx, sy, sx); const p = g.attributes.position, fb = -r * sy * flat;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < fb) p.setY(i, fb + (y - fb) * 0.18); }
  g.computeVertexNormals(); return g;
}
function taperBox(w, h, d, k) { const g = new THREE.BoxGeometry(w, h, d, 1, 1, 1); const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.computeVertexNormals(); return g; }
const layers = (cols, w, h, d, rad, mk) => { const n = cols.length, lh = h / n; return cols.map((c, i) => ({ geo: new RoundedBoxGeometry(w, lh, d, 3, Math.min(rad, lh * .45)), y: -h / 2 + lh * (i + .5), outer: mk ? mk(c, i, 'o') : std({ color: c, roughness: .85 }), inner: mk ? mk(c, i, 'i') : std({ color: c, roughness: .9 }), col: c })); };
export const MATS3 = {
  mochi: () => ({ snd: 'squish', parts: [
    { geo: mochiGeo(.62, 1.2, .82, .62), outer: new THREE.MeshPhysicalMaterial({ map: T('face'), roughness: .55, sheen: .8, sheenColor: new THREE.Color('#ffffff'), sheenRoughness: .6, clearcoat: .15 }), inner: inner({ map: T('mochiIn'), roughness: .8 }, true), col: '#f6e6ea', w: .65 },
    { geo: mochiGeo(.3, 1.15, .85, .9), y: -.04, outer: std({ map: T('bean'), roughness: .6 }), inner: std({ map: T('bean'), roughness: .65 }), col: '#7a1424', w: .35 }] }),
  ham: () => ({ snd: 'squish', parts: [{ geo: new RoundedBoxGeometry(1.08, 1.0, 1.0, 4, .07), outer: std({ map: T('ham'), roughness: .62, color: '#f2c2c5' }), inner: std({ map: T('ham'), roughness: .7 }), col: '#e59aa0' }] }),
  melon: () => ({ snd: 'juice', drop: '#e8384f', parts: [
    { geo: new THREE.SphereGeometry(.68, 64, 40), outer: std({ map: T('melonRind'), roughness: .35 }), inner: inner({ map: T('rindIn'), roughness: .7 }, true), col: '#3c9a44', w: .2 },
    { geo: new THREE.SphereGeometry(.6, 56, 36), outer: std({ map: T('melonFlesh'), roughness: .6 }), inner: std({ map: T('melonFlesh'), roughness: .55 }), col: '#e8384f', w: .8 }] }),
  orange: () => ({ snd: 'juice', drop: '#ffa726', parts: [
    { geo: new THREE.SphereGeometry(.52, 56, 36), outer: std({ map: T('peel'), roughness: .55 }), inner: inner({ map: T('pith'), roughness: .8 }, true), col: '#ff9a1f', w: .2 },
    { geo: new THREE.SphereGeometry(.465, 48, 32), outer: std({ map: T('orangeIn'), roughness: .5 }), inner: std({ map: T('orangeIn'), roughness: .45 }), col: '#ffa726', w: .8 }] }),
  cake: () => ({ snd: 'squish', parts: layers(['sponge', 'cream', 'chocoCake', 'cream', 'sponge', 'frost'], 1.35, 1.0, 1.0, .05, (k, i, s) => std({ map: T(k), roughness: k === 'frost' ? .5 : .9 })).map((p, i) => ({ ...p, col: ['#f3d39b', '#fff6e8', '#5a2e18', '#fff6e8', '#f3d39b', '#fffaf2'][i] })) }),
  bread: () => ({ snd: 'crunch', parts: [{ geo: new RoundedBoxGeometry(1.45, .85, .95, 6, .3), outer: std({ map: T('crust'), roughness: .8 }), inner: std({ map: T('crumb'), roughness: .95 }), col: '#f4dcae' }] }),
  cheese: () => ({ snd: 'squish', parts: [{ geo: new RoundedBoxGeometry(1.25, .8, .95, 3, .03), outer: std({ map: T('cheese'), roughness: .55 }), inner: std({ map: T('cheese'), roughness: .6, color: '#fff3c4' }), col: '#ffd34d' }] }),
  soap: () => ({ snd: 'soap', parts: layers(['#ffc8dd', '#bde0fe', '#cdb4db', '#a2d2ff'], 1.2, .85, .9, .12, (c, i, s) => std({ color: c, map: T('soap'), roughness: .45 })) }),
  sand: () => ({ snd: 'sand', powder: 1, parts: layers(['#f6a6c1', '#9ad0f5', '#c7a6f5', '#a6f0c4'], 1.3, .9, 1.0, .03, (c) => std({ color: c, map: T('sand'), roughness: 1 })) }),
  ice: () => ({ snd: 'glass', shard: 1, parts: [{ geo: new RoundedBoxGeometry(.95, .95, .95, 4, .09), outer: new THREE.MeshPhysicalMaterial({ color: '#cdefff', roughness: .08, metalness: 0, transparent: true, opacity: .62, clearcoat: 1, envMapIntensity: 1.6 }), inner: new THREE.MeshPhysicalMaterial({ color: '#e6f8ff', roughness: .15, transparent: true, opacity: .7, clearcoat: 1 }), col: '#d8f3ff' }] }),
  gold: () => ({ snd: 'metal', spark: 1, parts: [{ geo: taperBox(1.45, .42, .7, .84), outer: std({ color: '#f2c14e', metalness: 1, roughness: .22 }), inner: std({ color: '#ffd76a', metalness: 1, roughness: .32 }), col: '#f2c14e' }] }),
  choco: () => ({ snd: 'crunch', parts: [
    { geo: new RoundedBoxGeometry(1.25, .62, .95, 4, .1), outer: std({ color: '#4a230f', roughness: .28 }), inner: inner({ color: '#3a1b0a', roughness: .5 }, true), col: '#4a230f', w: .55 },
    { geo: new RoundedBoxGeometry(.95, .36, .68, 3, .08), outer: std({ color: '#d98f2b', roughness: .35 }), inner: std({ color: '#e09a35', roughness: .35 }), col: '#d98f2b', w: .45 }] })
};

/* ============ السكاكين (4) ============ */
function knifeShape(L, W) { const s = new THREE.Shape(); s.moveTo(-L * .5, 0); s.lineTo(L * .42, 0); s.quadraticCurveTo(L * .5, W * .1, L * .5, W * .55); s.lineTo(-L * .5, W); s.lineTo(-L * .5, 0); return s; }
function buildKnife(type) {
  const g = new THREE.Group(); let light = null;
  if (type === 'laser') {
    const em = new THREE.Mesh(new THREE.CylinderGeometry(.09, .12, .32, 24), std({ color: '#2b2f38', metalness: .8, roughness: .3 })); em.position.y = 1.6; g.add(em);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.1, .025, 12, 24), new THREE.MeshBasicMaterial({ color: '#ff2a4a' })); ring.rotation.x = Math.PI / 2; ring.position.y = 1.44; g.add(ring);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, 1, 12), new THREE.MeshBasicMaterial({ color: '#ffffff' })); beam.name = 'beam'; g.add(beam);
    const glow = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, 1, 12), new THREE.MeshBasicMaterial({ color: '#ff2a4a', transparent: true, opacity: .45, blending: THREE.AdditiveBlending, depthWrite: false })); glow.name = 'glow'; g.add(glow);
    light = new THREE.PointLight('#ff3355', 3, 2.5, 2); g.add(light);
    return { g, light, laser: true };
  }
  const kat = type === 'katana', L = kat ? 2.1 : 1.5, Wd = kat ? .13 : .26;
  const geo = new THREE.ExtrudeGeometry(knifeShape(L, Wd), { depth: .018, bevelEnabled: true, bevelThickness: .006, bevelSize: .006, bevelSegments: 1 }); geo.translate(0, 0, -.009);
  let mat;
  if (type === 'hot') {
    const tx = ctex(512, 64, (q, w, h) => { const gr = q.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, '#fff2a0'); gr.addColorStop(.25, '#ff7a1a'); gr.addColorStop(.6, '#b8340c'); gr.addColorStop(1, '#5a1a08'); q.fillStyle = gr; q.fillRect(0, 0, w, h); });
    mat = std({ color: '#8a8f99', metalness: .6, roughness: .3, emissive: '#ffffff', emissiveMap: tx, emissiveIntensity: 2.2 });
    light = new THREE.PointLight('#ff6a1a', 4, 2.4, 2);
  } else if (type === 'ice') { mat = new THREE.MeshPhysicalMaterial({ color: '#bfeaff', roughness: .05, transparent: true, opacity: .85, emissive: '#5cc8ff', emissiveIntensity: .35, clearcoat: 1 }); light = new THREE.PointLight('#8fe0ff', 1.5, 2, 2); }
  else mat = std({ color: '#e8edf3', metalness: 1, roughness: .12 });
  const blade = new THREE.Mesh(geo, mat); blade.castShadow = true;
  // الشفرة في المستوى XY، الحافة عند y=0 تحت
  const handle = new THREE.Mesh(new THREE.BoxGeometry(kat ? .7 : .5, Wd * (kat ? 1.2 : .75), .07), std({ color: kat ? '#15151c' : '#4a2d17', roughness: .7 })); handle.position.set(-L * .5 - (kat ? .35 : .25), Wd * .55, 0); handle.castShadow = true;
  const guard = new THREE.Mesh(new THREE.BoxGeometry(.05, Wd * 1.5, .12), std({ color: kat ? '#c9a227' : '#3a3d44', metalness: .8, roughness: .3 })); guard.position.set(-L * .5, Wd * .5, 0);
  g.add(blade, handle, guard); if (light) { light.position.set(0, .2, .2); g.add(light); }
  return { g, light, L };
}

/* ============ المحرك المشترك ============ */
let G = null;
function setup(w, h) {
  if (!G) {
    const canvas = document.createElement('canvas');
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(1); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.25; renderer.outputColorSpace = THREE.SRGBColorSpace;
    const scene = new THREE.Scene();
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .55;
    const cam = new THREE.PerspectiveCamera(30, 9 / 16, .1, 50);
    scene.add(new THREE.HemisphereLight('#fff3e0', '#2a2018', .55));
    const key = new THREE.DirectionalLight('#fff4e6', 2.4); key.position.set(2.5, 6, 3.5); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: .5, far: 20 }); key.shadow.bias = -.0004; key.shadow.normalBias = .02; key.shadow.radius = 4; scene.add(key);
    const rim = new THREE.DirectionalLight('#cfe0ff', .9); rim.position.set(-4, 3, -3); scene.add(rim);
    const board = new THREE.Mesh(new RoundedBoxGeometry(4.4, .22, 2.1, 4, .05), std({ map: T('wood'), roughness: .7 })); board.position.y = -.11; board.receiveShadow = true; board.castShadow = true; scene.add(board);
    G = { renderer, scene, cam, board, root: null };
  }
  G.renderer.setSize(w, h, false);
  G.cam.position.set(0, 2.05, 5.0); G.cam.lookAt(0, .5, 0); G.cam.updateProjectionMatrix();
  return G;
}

/* ============ المحاكاة ============ */
class Sim {
  constructor(host, cfg) {
    this.h = host; this.cfg = cfg; this.rng = mulberry(cfg.seed >>> 0); setup(cfg.w, cfg.h);
    if (G.root) { G.scene.remove(G.root); G.root.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
    G.root = new THREE.Group(); G.scene.add(G.root);
    if (this.world) this.world.free();
    this.world = RAPIER ? new RAPIER.World({ x: 0, y: -16, z: 0 }) : null;
    if (this.world) { this.world.timestep = 1 / 60; const b = RAPIER.ColliderDesc.cuboid(2.2, .11, 1.05).setTranslation(0, -.11, 0).setFriction(1).setRestitution(.05); this.world.createCollider(b); this.world.createCollider(RAPIER.ColliderDesc.cuboid(20, .1, 20).setTranslation(0, -3, 0)); }
    this.t = 0; this.v = cfg.v; this.D = cfg.dur; this.Tend = cfg.dur - (cfg.outro ? 1.7 : .3);
    this.fx = new FX(G.root); this.dust = new Dust(G.root, cfg.lowFx ? 2500 : 6000);
    const st = (x, s, k) => ({ x, s, k, pieces: [], count: 0, target: 1, plan: [], fl: null, knife: (() => { const K = buildKnife(k); if (!K.laser) K.g.scale.setScalar(Math.min(1, s / .8 * 1.15)); return K; })(), anim: null });
    this.stations = cfg.v === 'vs' ? [st(-.44, .4, cfg.k), st(.44, .4, cfg.k2)] : [st(0, cfg.v === 'slices' ? .9 : .8, cfg.k)];
    for (const s of this.stations) { s.knife.g.visible = false; G.root.add(s.knife.g); }
    if (cfg.v === 'double' || cfg.v === 'vs') {
      const R = cfg.v === 'vs' ? Math.max(3, Math.min(7, Math.round(this.Tend / 3.8))) : Math.max(4, Math.min(9, Math.round(this.Tend / 3.3)));
      const base = [1, 2, 3, 4, 6, 8, 12], seq = base.slice(0, R - 2); const pk = a => a[Math.floor(this.rng() * a.length)];
      seq.push(pk([1024, 2048, 4096, 8192])); seq.push(pk([10000, 50000, 100000])); this.rounds = seq; this.Tr = this.Tend / seq.length; this.ri = -1;
    } else { this.rounds = null; const s = this.stations[0]; this.spawn(s); s.plan = cfg.v === 'slices' ? this.slicePlan(s) : this.challengePlan(s); }
  }
  spawn(st) {
    for (const p of st.pieces) this.kill(p); st.pieces = [];
    const def = MATS3[this.cfg.mat](); this.def = def; const grp = new THREE.Group(); const parts = [];
    let minY = 1e9;
    for (const pd of def.parts) { pd.geo.computeBoundingBox(); const m = new DestructibleMesh(pd.geo.clone(), pd.outer, pd.inner); m.castShadow = true; m.receiveShadow = true;
      if (pd.y) m.geometry.translate(0, pd.y, 0); m.geometry.computeBoundingBox(); minY = Math.min(minY, m.geometry.boundingBox.min.y); m.userData.col = pd.col; m.userData.w = pd.w || (1 / def.parts.length); parts.push(m); grp.add(m); }
    grp.scale.setScalar(1);
    for (const m of parts) { m.geometry.scale(st.s, st.s, st.s); m.geometry.computeBoundingBox(); m.geometry.computeBoundingSphere(); }
    const y0 = -minY * st.s;
    grp.position.set(st.x, y0 + 1.6, 0); grp.rotation.y = (this.rng() - .5) * .6;
    const p = this.mkPiece(st, grp, parts, new THREE.Vector3(0, -2, 0), new THREE.Vector3((this.rng() - .5) * .4, (this.rng() - .5) * .3, (this.rng() - .5) * .4)); st.pieces = [p]; st.landed = false;
  }
  mkPiece(st, grp, parts, lv, av) {
    G.root.add(grp); const p = { grp, parts, st, body: null, vel: lv.clone(), still: false };
    const box = new THREE.Box3(); for (const m of parts) { m.geometry.computeBoundingBox(); box.union(m.geometry.boundingBox); } p.lbox = box; const sz = box.getSize(new THREE.Vector3()); p.vol = sz.x * sz.y * sz.z;
    if (this.world) {
      const vs = []; for (const m of parts) { const a = m.geometry.attributes.position, step = Math.max(1, Math.floor(a.count / 700)); for (let i = 0; i < a.count; i += step) vs.push(a.getX(i), a.getY(i), a.getZ(i)); }
      const bd = RAPIER.RigidBodyDesc.dynamic().setTranslation(grp.position.x, grp.position.y, grp.position.z).setRotation({ x: grp.quaternion.x, y: grp.quaternion.y, z: grp.quaternion.z, w: grp.quaternion.w }).setLinearDamping(.35).setAngularDamping(1.2).setCcdEnabled(true);
      const body = this.world.createRigidBody(bd), ctr = box.getCenter(new THREE.Vector3());
      const box_ = () => RAPIER.ColliderDesc.cuboid(Math.max(.01, sz.x / 2), Math.max(.01, sz.y / 2), Math.max(.01, sz.z / 2)).setTranslation(ctr.x, ctr.y, ctr.z);
      let cd = null; if (vs.length >= 12 && vs.every(Number.isFinite) && Math.min(sz.x, sz.y, sz.z) > .004) { try { cd = RAPIER.ColliderDesc.convexHull(new Float32Array(vs)); } catch (e) { cd = null; } }
      if (!cd || !cd.shape) cd = box_();
      cd.setFriction(1.1).setRestitution(.02).setDensity(1); try { this.world.createCollider(cd, body); } catch (e) { const c2 = box_(); c2.setFriction(1.1).setDensity(1); this.world.createCollider(c2, body); } body.setLinvel(lv, true); body.setAngvel(av, true); p.body = body;
    }
    return p;
  }
  kill(p) { G.root.remove(p.grp); for (const m of p.parts) m.geometry.dispose(); if (p.body && this.world) this.world.removeRigidBody(p.body); p.body = null; }
  bbox(st) { const b = new THREE.Box3(); for (const p of st.pieces) { p.grp.updateMatrixWorld(true); const bb = p.lbox.clone().applyMatrix4(p.grp.matrixWorld); b.union(bb); } if (b.isEmpty()) b.set(new THREE.Vector3(st.x - .5, 0, -.5), new THREE.Vector3(st.x + .5, 1, .5)); return b; }
  roundPlan(st, n, T, last) {
    const cs = .9, ce = T - (last ? .25 : .5), nr = n > 12 ? 6 : n, re = n > 12 ? cs + (ce - cs) * .5 : ce, r = this.rng, pl = [], yaw0 = .45 + r() * .5;
    for (let i = 0; i < nr; i++) {
      let s;
      if (n === 1) s = { type: 'v', yaw: yaw0, off: 0 };
      else if (n === 2) s = { type: 'v', yaw: yaw0 + (i ? Math.PI / 2 : 0), off: 0 };
      else if (n === 3) s = { type: 'v', yaw: yaw0 + i * Math.PI / 3, off: 0 };
      else if (n <= 4) s = i < 2 ? { type: 'v', yaw: yaw0, off: i ? .34 : -.34 } : { type: 'v', yaw: yaw0 + Math.PI / 2, off: i === 2 ? -.34 : .34 };
      else { const half = Math.ceil(nr / 2); if (i < half) s = { type: 'v', yaw: yaw0, off: -.7 + 1.4 * (i + .5) / half }; else if (i === nr - 1 && nr >= 6) s = { type: 'h', off: 0 }; else { const k = i - half, m = nr - half - (nr >= 6 ? 1 : 0); s = { type: 'v', yaw: yaw0 + Math.PI / 2, off: -.7 + 1.4 * (k + .5) / Math.max(1, m) }; } }
      const dt = (re - cs) / nr; s.t0 = cs + dt * i; s.dur = Math.min(st.k === "katana" ? .4 : .85, Math.max(.1, dt * .62)); s.outT = Math.min(.28, Math.max(.05, dt * .3)); pl.push(s);
    }
    st.fl = n > 12 ? { t0: re, t1: ce, from: nr, to: n, on: false } : null; return pl;
  }
  slicePlan(st) { const T = this.Tend, r = this.rng, pl = [], ns = 6 + Math.floor(r() * 4), a = 1, b = T * .62, yaw = Math.PI / 2 + (r() - .5) * .3;
    for (let i = 0; i < ns; i++) pl.push({ type: 'v', yaw, off: .82 - 1.64 * (i + 1) / (ns + 1), abs: true, t0: a + (b - a) * i / ns, dur: Math.min(.8, (b - a) / ns * .9), tip: 1 });
    const c0 = b + .4, c1 = T - .4, nd = 5 + Math.floor(r() * 4); for (let i = 0; i < nd; i++) pl.push({ type: 'v', yaw: yaw + Math.PI / 2, off: -.6 + 1.2 * (i + .5) / nd, t0: c0 + (c1 - c0) * i / nd, dur: Math.max(.25, (c1 - c0) / nd * .9) });
    st.fl = null; return pl; }
  challengePlan(st) { const T = this.Tend, r = this.rng, pl = [], N = 14 + Math.floor(r() * 6), a = 1, b = T * .74;
    for (let i = 0; i < N; i++) { const t0 = a + (b - a) * Math.pow(i / N, .7), t1 = a + (b - a) * Math.pow((i + 1) / N, .7); pl.push({ type: r() < .2 ? 'h' : 'v', yaw: r() * Math.PI, off: (r() - .5) * 1.2, t0, dur: Math.max(.22, Math.min(.8, (t1 - t0) * .95)) }); }
    st.fl = { t0: b, t1: T - .25, from: N, to: [1000, 5000, 10000, 100000][Math.floor(r() * 4)], on: false }; return pl; }
  startCut(st, s) {
    const b = this.bbox(st), c = b.getCenter(new THREE.Vector3()), sz = b.getSize(new THREE.Vector3());
    let n, d, p, from, to;
    if (s.type === 'v') {
      n = new THREE.Vector3(Math.cos(s.yaw), 0, Math.sin(s.yaw)); const ext = Math.abs(n.x) * sz.x / 2 + Math.abs(n.z) * sz.z / 2;
      p = s.abs ? new THREE.Vector3(st.x, 0, 0).addScaledVector(n, s.off * st.s * .7) : c.clone().addScaledVector(n, s.off * ext * .85); p.y = 0;
      d = new THREE.Vector3(0, -1, 0); from = p.clone(); from.y = b.max.y + .55; to = p.clone(); to.y = .005;
    } else {
      n = new THREE.Vector3(0, 1, 0); const yy = Math.max(.08, b.min.y + sz.y * (.45 + s.off * .2)); const yaw = this.rng() * Math.PI; d = new THREE.Vector3(Math.cos(yaw), 0, Math.sin(yaw));
      const ext = Math.abs(d.x) * sz.x / 2 + Math.abs(d.z) * sz.z / 2; p = c.clone(); p.y = yy; from = p.clone().addScaledVector(d, -(ext + 1.1)); to = p.clone().addScaledVector(d, ext + .1);
    }
    st.anim = { n, d, p, from, to, t: 0, dur: s.dur, outT: s.outT || .28, tip: s.tip, done: false, out: 0, hit: false };
    this.orient(st, n, d); st.knife.g.visible = true; this.h.Snd.knife(this.h.KS[st.k], st.x / 2);
  }
  orient(st, n, d) { const K = st.knife; if (K.laser) { K.g.quaternion.identity(); return; }
    const z = n.clone().normalize(), y = d.clone().negate().normalize(), x = new THREE.Vector3().crossVectors(y, z).normalize(); const m = new THREE.Matrix4().makeBasis(x, y, z); K.g.quaternion.setFromRotationMatrix(m); }
  placeKnife(st, pos) { const K = st.knife; if (K.laser) { const top = 1.6 + pos.y; K.g.position.set(pos.x, 0, pos.z); const em = K.g.children[0], ring = K.g.children[1]; em.position.y = Math.max(pos.y + .55, 1.05); ring.position.y = em.position.y - .16;
      const len = Math.max(.01, ring.position.y - pos.y); for (const nm of ['beam', 'glow']) { const o = K.g.getObjectByName(nm); o.scale.y = len; o.position.y = pos.y + len / 2; } if (K.light) K.light.position.set(0, pos.y + .05, 0); return; }
    K.g.position.copy(pos); }
  doCut(st, a) {
    const out = [], r = this.rng; let any = false; const n = a.n, pnt = a.p;
    for (const p of st.pieces) {
      p.grp.updateMatrixWorld(true); const sides = [[], []]; let cutHere = false;
      for (const m of p.parts) {
        let res = null; try { res = m.sliceWorld(n, pnt); } catch (e) { res = null; }
        const side = fr => { fr.geometry.computeBoundingBox(); const c = fr.geometry.boundingBox.getCenter(new THREE.Vector3()).applyMatrix4(p.grp.matrixWorld); return c.sub(pnt).dot(n) >= 0 ? 0 : 1; };
        if (!res || res.length < 2) { sides[side(m)].push(m); if (res) for (const f of res) f.geometry.dispose(); continue; }
        const ss = res.map(side); if (ss.every(x => x === ss[0])) { sides[ss[0]].push(m); for (const f of res) f.geometry.dispose(); continue; }
        cutHere = true; res.forEach((f, i) => { f.castShadow = true; f.receiveShadow = true; f.userData = { ...m.userData }; sides[ss[i]].push(f); });
      }
      if (!cutHere || !sides[0].length || !sides[1].length) { out.push(p); continue; }
      any = true;
      let lv = new THREE.Vector3(), av = new THREE.Vector3(); if (p.body) { const v = p.body.linvel(), w = p.body.angvel(); lv.set(v.x, v.y, v.z); av.set(w.x, w.y, w.z); }
      const sep = (.32 + r() * .25) * (this.rounds ? Math.min(1, 1.6 / Math.sqrt(st.target)) : .5) * st.s;
      for (let s = 0; s < 2; s++) {
        const g = new THREE.Group(); g.position.copy(p.grp.position); g.quaternion.copy(p.grp.quaternion);
        for (const m of sides[s]) { if (m.parent) m.parent.remove(m); m.position.set(0, 0, 0); m.quaternion.identity(); g.add(m); }
        const sg = s === 0 ? 1 : -1, v = lv.clone().addScaledVector(n, sg * sep); if (Math.abs(n.y) < .5) v.y += .2;
        const tq = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), n).multiplyScalar(-sg * (Math.abs(n.y) < .5 ? (a.tip ? 2.2 : (this.rounds && st.target <= 2 ? 1.5 : .8)) * st.s : 0));
        const np = this.mkPiece(st, g, sides[s], v, av.clone().add(tq)); np.glow = this.cfg.glowK[st.k] ? 1 : 0; out.push(np);
      }
      for (const m of p.parts) if (!sides[0].includes(m) && !sides[1].includes(m)) m.geometry.dispose();
      G.root.remove(p.grp); if (p.body && this.world) this.world.removeRigidBody(p.body);
    }
    st.pieces = out; st.count++;
    if (any) { this.h.Snd.mat(this.def.snd, st.x / 2, st.pieces.length < 4); if (!this.firstCut) { this.firstCut = true; this.h.slowmo(); } }
    if (st.pieces.length > 70) { st.pieces.sort((x, y) => x.vol - y.vol); const ex = st.pieces.splice(0, st.pieces.length - 70); for (const p of ex) this.toDust(st, p, .6); }
  }
  toDust(st, p, burst) {
    p.grp.updateMatrixWorld(true); const box = p.lbox, cols = [], ws = []; for (const m of p.parts) { cols.push(m.userData.col || '#cccccc'); ws.push(m.userData.w || 1); }
    const n = Math.max(6, Math.min(600, Math.round(p.vol / Math.pow(.045 * st.s, 3) * .12)));
    const sz = box.getSize(new THREE.Vector3()), v = new THREE.Vector3(); let vel = new THREE.Vector3(); if (p.body) { const lv = p.body.linvel(); vel.set(lv.x, lv.y, lv.z); }
    let tw = 0; for (const w of ws) tw += w;
    for (let i = 0; i < n; i++) {
      v.set(box.min.x + this.rng() * sz.x * .9 + sz.x * .05, box.min.y + this.rng() * sz.y * .9 + sz.y * .05, box.min.z + this.rng() * sz.z * .9 + sz.z * .05).applyMatrix4(p.grp.matrixWorld);
      let q = this.rng() * tw, k = 0; while (k < ws.length - 1 && q > ws[k]) { q -= ws[k]; k++; }
      const a = this.rng() * 6.283, s = this.rng() * burst; this.dust.add(v.x, v.y, v.z, vel.x * .4 + Math.cos(a) * s, vel.y * .3 + this.rng() * burst * .5, vel.z * .4 + Math.sin(a) * s, cols[k], .045 * st.s * (.7 + this.rng() * .6));
    }
    this.kill(p);
  }
  contact(st, pos) { const k = st.k, r = this.rng;
    if (k === 'hot' && r() < .5) this.fx.add('steam', pos.x + (r() - .5) * .1, pos.y + .05, pos.z, (r() - .5) * .1, .5 + r() * .3, (r() - .5) * .1, 1.2);
    if (k === 'ice') for (let i = 0; i < 2; i++) this.fx.add('frost', pos.x, pos.y, pos.z, (r() - .5) * 1.4, r() * 1, (r() - .5) * 1.4, .8);
    if (k === 'laser' || this.def.spark) for (let i = 0; i < 3; i++) this.fx.add('spark', pos.x, pos.y, pos.z, (r() - .5) * 3, r() * 2.5, (r() - .5) * 3, .45);
    if (this.def.drop && r() < .5) this.fx.add('drop', pos.x, pos.y, pos.z, (r() - .5) * 1.6, r() * 1.6, (r() - .5) * 1.6, 1.2, this.def.drop);
    if ((this.def.snd === 'crunch' || this.def.powder) && r() < .5) { const c = this.def.parts[0].col; this.dust.add(pos.x, pos.y, pos.z, (r() - .5) * 1.2, r() * .8, (r() - .5) * 1.2, c, .03 * st.s); }
    if (this.def.shard && r() < .4) this.fx.add('shard', pos.x, pos.y, pos.z, (r() - .5) * 2, r() * 2, (r() - .5) * 2, 1, '#e6f8ff'); }
  runPlan(st, t, dt) {
    for (const s of st.plan) if (!s.started && t >= s.t0 && !st.anim) { s.started = true; this.startCut(st, s); }
    const fl = st.fl; if (fl && t >= fl.t0 && !st.anim) {
      if (!fl.on) { fl.on = true; }
      const f = Math.min(1, (t - fl.t0) / (fl.t1 - fl.t0)); st.count = Math.round(fl.from + (fl.to - fl.from) * Math.pow(f, 2.2));
      if (f < 1) { const b = this.bbox(st), r = this.rng; st.knife.g.visible = true; if (!st.knife.laser) { this.orient(st, new THREE.Vector3(Math.cos(t * 9), 0, Math.sin(t * 9)), new THREE.Vector3(0, -1, 0)); }
        const ph = (t * 7) % 1; this.placeKnife(st, new THREE.Vector3(b.min.x + r() * (b.max.x - b.min.x), Math.max(.02, b.max.y * (1 - Math.sin(ph * Math.PI))) , (b.min.z + b.max.z) / 2));
        if (r() < .3) this.h.Snd.knife(this.h.KS[st.k], st.x / 2); if (r() < .25) this.h.Snd.mat(this.def.snd, st.x / 2);
        const rem = Math.max(.05, fl.t1 - t), k = Math.ceil(st.pieces.length * dt / rem * 1.3); for (let i = 0; i < k && st.pieces.length; i++) { const j = Math.floor(r() * st.pieces.length), p = st.pieces[j]; st.pieces.splice(j, 1); this.toDust(st, p, .9); }
        this.contact(st, st.knife.g.position); this.h.Snd.water(.25 + .45 * f);
      } else { st.knife.g.visible = false; if (st.pieces.length) { for (const p of st.pieces) this.toDust(st, p, .5); st.pieces = []; } this.h.Snd.water(0); }
    }
  }
  step(dt) {
    this.t += dt;
    if (this.rounds) { const ri = Math.min(this.rounds.length - 1, Math.floor(this.t / this.Tr));
      if (ri !== this.ri) { this.ri = ri; const last = ri === this.rounds.length - 1; this.dust.clear(); this.fx.clear(); for (const st of this.stations) { st.anim = null; st.knife.g.visible = false; this.spawn(st); st.target = this.rounds[ri]; st.count = 0; st.plan = this.roundPlan(st, st.target, this.Tr, last); } }
      this.rt = this.t - ri * this.Tr; for (const st of this.stations) this.runPlan(st, this.rt, dt);
    } else for (const st of this.stations) this.runPlan(st, this.t, dt);
    for (const st of this.stations) { const a = st.anim; if (!a) continue;
      if (!a.done) { a.t += dt / a.dur; const e = a.t < 1 ? (a.t < .5 ? 2 * a.t * a.t : 1 - Math.pow(-2 * a.t + 2, 2) / 2) : 1, pos = a.from.clone().lerp(a.to, e); this.placeKnife(st, pos);
        const b = this.bbox(st); if (b.containsPoint(pos) || (pos.y < b.max.y && pos.y > b.min.y - .05 && Math.abs(pos.x - (b.min.x + b.max.x) / 2) < (b.max.x - b.min.x) / 2 + .1)) { if (!a.hit) { a.hit = true; this.h.Snd.mat(this.def.snd, st.x / 2); } this.contact(st, pos); }
        if (st.knife.light) st.knife.light.intensity = (st.k === 'hot' ? 4 : 2) * (a.hit ? 1.4 : 1);
        if (a.t >= 1) { a.done = true; this.doCut(st, a); a.lift = pos.clone(); }
      } else { a.out += dt; const pos = a.lift.clone(); pos.addScaledVector(a.d, -a.out * 3); this.placeKnife(st, pos); if (a.out > a.outT) { st.anim = null; st.knife.g.visible = false; } } }
    if (this.world) { this.world.timestep = dt; this.world.step(); }
    for (const st of this.stations) for (const p of st.pieces) {
      if (p.body) { const t = p.body.translation(), q = p.body.rotation(); p.grp.position.set(t.x, t.y, t.z); p.grp.quaternion.set(q.x, q.y, q.z, q.w);
        if (!st.landed && t.y < 1.2) { const v = p.body.linvel(); if (v.y > -.5 && this.t > .2) { st.landed = true; this.h.Snd.mat('wood', st.x / 2, true); this.h.Snd.mat(this.def.snd, st.x / 2); } } }
      else { p.vel.y -= 16 * dt; p.grp.position.addScaledVector(p.vel, dt); p.grp.updateMatrixWorld(true); const b = p.lbox.clone().applyMatrix4(p.grp.matrixWorld); if (b.min.y < 0) { p.grp.position.y -= b.min.y; p.vel.y = 0; p.vel.x *= .85; p.vel.z *= .85; if (!st.landed) { st.landed = true; this.h.Snd.mat('wood', 0, true); } } }
      if (p.glow > 0) { p.glow = Math.max(0, p.glow - dt * .6); for (const m of p.parts) { const im = Array.isArray(m.material) ? m.material[1] : null; } } }
    this.fx.step(dt); this.dust.step(dt);
  }
  render() { G.renderer.render(G.scene, G.cam); return G.renderer.domElement; }
  info() { return { stations: this.stations.map(s => ({ k: s.k, count: s.count, target: s.target, x: s.x })), rounds: this.rounds, ri: this.ri, rt: this.rt, Tr: this.Tr, t: this.t, Tend: this.Tend }; }
  dispose() { if (this.world) { this.world.free(); this.world = null; } }
}

/* ============ تأثيرات جسيمية ============ */
class FX {
  constructor(root) { this.max = 900; this.p = []; const g = new THREE.BufferGeometry(); this.pos = new Float32Array(this.max * 3); this.col = new Float32Array(this.max * 3);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    this.pts = new THREE.Points(g, new THREE.PointsMaterial({ size: .045, vertexColors: true, transparent: true, opacity: .9, depthWrite: false, blending: THREE.AdditiveBlending })); this.pts.frustumCulled = false; root.add(this.pts);
    this.drops = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ size: .05, vertexColors: true })); this.dpos = new Float32Array(this.max * 3); this.dcol = new Float32Array(this.max * 3);
    this.drops.geometry.setAttribute('position', new THREE.BufferAttribute(this.dpos, 3)); this.drops.geometry.setAttribute('color', new THREE.BufferAttribute(this.dcol, 3)); this.drops.frustumCulled = false; root.add(this.drops); }
  add(k, x, y, z, vx, vy, vz, life, col) { if (this.p.length >= this.max) return; const c = new THREE.Color(col || ({ steam: '#ffffff', frost: '#cfefff', spark: '#ffcf6a', shard: '#e6f8ff' })[k] || '#ffffff'); this.p.push({ k, x, y, z, vx, vy, vz, t: 0, life, c }); }
  clear() { this.p.length = 0; }
  step(dt) { let n = 0, m = 0; const P = this.p; let w = 0;
    for (const p of P) { p.t += dt; if (p.t > p.life) continue; if (p.k === 'steam') { p.vy *= .98; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; } else { p.vy -= 9 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < 0) { p.y = 0; p.vy *= -.25; p.vx *= .5; p.vz *= .5; } } P[w++] = p; }
    P.length = w;
    for (const p of P) { const a = 1 - p.t / p.life; if (p.k === 'drop') { if (m < this.max) { this.dpos.set([p.x, p.y, p.z], m * 3); this.dcol.set([p.c.r, p.c.g, p.c.b], m * 3); m++; } } else if (n < this.max) { this.pos.set([p.x, p.y, p.z], n * 3); const s = p.k === 'steam' ? a * .35 : a; this.col.set([p.c.r * s, p.c.g * s, p.c.b * s], n * 3); n++; } }
    this.pts.geometry.setDrawRange(0, n); this.pts.geometry.attributes.position.needsUpdate = true; this.pts.geometry.attributes.color.needsUpdate = true;
    this.drops.geometry.setDrawRange(0, m); this.drops.geometry.attributes.position.needsUpdate = true; this.drops.geometry.attributes.color.needsUpdate = true; }
}

/* ============ كومة الحبيبات ============ */
class Dust {
  constructor(root, max) { this.max = max; this.n = 0; this.free = []; this.mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), std({ roughness: .85, metalness: 0 }), max); this.mesh.castShadow = true; this.mesh.receiveShadow = true; this.mesh.count = 0; this.mesh.frustumCulled = false; root.add(this.mesh);
    this.p = []; this.cs = .04; this.gx = Math.ceil(4.4 / this.cs); this.gz = Math.ceil(2.1 / this.cs); this.hm = new Float32Array(this.gx * this.gz); this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.c = new THREE.Color(); this.e = new THREE.Euler(); }
  clear() { this.n = 0; this.p.length = 0; this.mesh.count = 0; this.hm.fill(0); }
  add(x, y, z, vx, vy, vz, col, s) { if (this.n >= this.max) return; const i = this.n++; this.mesh.count = this.n; this.p.push({ i, x, y, z, vx, vy, vz, s, live: true, rx: Math.random() * 6, ry: Math.random() * 6 }); this.c.set(col); this.c.offsetHSL(0, 0, (Math.random() - .5) * .08); this.mesh.setColorAt(i, this.c); if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true; this.write(this.p[this.p.length - 1]); }
  cell(x, z) { const ix = Math.floor((x + 2.2) / this.cs), iz = Math.floor((z + 1.05) / this.cs); if (ix < 1 || iz < 1 || ix >= this.gx - 1 || iz >= this.gz - 1) return -1; return iz * this.gx + ix; }
  write(p) { this.e.set(p.rx, p.ry, 0); this.q.setFromEuler(this.e); this.m.compose(new THREE.Vector3(p.x, p.y, p.z), this.q, new THREE.Vector3(p.s, p.s * .8, p.s)); this.mesh.setMatrixAt(p.i, this.m); }
  step(dt) { let moved = false; const hm = this.hm, gx = this.gx;
    for (const p of this.p) { if (!p.live) continue; p.vy -= 12 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vx *= .99; p.vz *= .99; p.rx += dt * 4;
      let c = this.cell(p.x, p.z); if (c < 0) { if (p.y < -3) { p.live = false; } moved = true; this.write(p); continue; }
      if (p.y <= hm[c] + p.s * .6) { for (let k = 0; k < 10; k++) { const nb = [c - 1, c + 1, c - gx, c + gx]; let best = c, bh = hm[c]; for (const q of nb) if (hm[q] < bh - p.s * 1.1) { bh = hm[q]; best = q; } if (best === c) break; c = best; }
        const ix = c % gx, iz = Math.floor(c / gx); p.x = -2.2 + (ix + .5) * this.cs + (Math.random() - .5) * this.cs * .6; p.z = -1.05 + (iz + .5) * this.cs + (Math.random() - .5) * this.cs * .6; p.y = hm[c] + p.s * .55; hm[c] += p.s * 1.05; p.live = false; }
      moved = true; this.write(p); }
    if (moved) this.mesh.instanceMatrix.needsUpdate = true; }
}

export function create(host, cfg) { return new Sim(host, cfg); }
