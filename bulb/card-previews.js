import * as THREE from 'three';
import {
  PAL, stylePart,
  createMdfBoard, createCopperStrip, createBareWireTrack,
  createFoamSpacer, createDupontMate, createBattery9V,
  createPiezoBuzzer, createMdfAlarmDock,
  createFlexRimClamp, createWaterBucket, createMdfWaterAlarmDock,
  createSmartBandExposed, createAiCamera
} from '../engine/parts.js?v=39';
import { createWire } from '../engine/wires.js?v=3';

const scene = new THREE.Scene();
scene.add(new THREE.HemisphereLight(0xffffff, 0xeae6dc, 1.15));
const dl = new THREE.DirectionalLight(0xffffff, 0.85);
dl.position.set(5, 8, 6);
scene.add(dl);

// Soft radial floor shadow matching Bygga / build.html
(() => {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 14, 64, 64, 64);
  g.addColorStop(0, 'rgba(20, 20, 20, 0.08)');
  g.addColorStop(0.58, 'rgba(20, 20, 20, 0.032)');
  g.addColorStop(1, 'rgba(20, 20, 20, 0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  const sh = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 5.4),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })
  );
  sh.rotation.x = -Math.PI / 2;
  sh.position.set(0.2, -0.02, 0);
  scene.add(sh);
})();

const rootGroup = new THREE.Group();
scene.add(rootGroup);

// Burglar Alarm
const mAlarm = new THREE.Group();
const AW = 3.8, AD = 2.7, AH = 0.06, AGAP = 0.24, AEXIT_X = AW / 2 + 0.30;
const aBase = createMdfBoard(AW, AD, AH, 0.18);
aBase.position.y = AH / 2;
stylePart(aBase, { ink: true, tint: 0 });

const aWires = new THREE.Group();
aWires.add(
  createBareWireTrack({ boardW: AW, zPos: -0.48, leadCol: PAL.wireNeg, exitX: AEXIT_X }),
  createBareWireTrack({ boardW: AW, zPos:  0.48, leadCol: PAL.wirePos, exitX: AEXIT_X })
);
aWires.position.y = AH;

const aSpacers = new THREE.Group();
[
  { w: AW - 0.12, d: 0.26, x: 0, z: -AD / 2 + 0.18 },
  { w: AW - 0.12, d: 0.26, x: 0, z:  AD / 2 - 0.18 },
  { w: 0.26, d: AD - 0.76, x: -AW / 2 + 0.18, z: 0 },
  { w: 0.26, d: AD - 0.76, x:  AW / 2 - 0.18, z: 0 },
].forEach(s => {
  const p = createFoamSpacer(s.w, s.d, AGAP);
  p.position.set(s.x, AGAP / 2, s.z);
  stylePart(p, { ink: true, tint: 0 });
  aSpacers.add(p);
});
aSpacers.position.y = AH;

const aTop = new THREE.Group();
const aTopBoard = createMdfBoard(AW, AD, AH, 0.18);
stylePart(aTopBoard, { ink: true, tint: 0 });
aTop.add(aTopBoard);
[-0.82, 0.82].forEach(x => {
  const strip = createCopperStrip(0.38, AD - 0.04, 0.022);
  strip.position.set(x, -AH / 2 - 0.012, 0);
  aTop.add(strip);
});
const aRestY = AH + AGAP + AH / 2;
aTop.position.y = aRestY;

const aDock = createMdfAlarmDock({ position: [3.16, 0, 0.06] });
const aBat = createBattery9V({ position: aDock.batPos, rotationY: 0 });
const aBuz = createPiezoBuzzer({ position: aDock.buzPos });
const aMateA = createDupontMate(); aMateA.position.set(AEXIT_X + 0.17, AH + 0.032, -0.48);
const aMateB = createDupontMate(); aMateB.position.set(AEXIT_X + 0.17, AH + 0.032,  0.48);
const aMatA = new THREE.Vector3(AEXIT_X + 0.25, AH + 0.032, -0.48);
const aMatB = new THREE.Vector3(AEXIT_X + 0.25, AH + 0.032,  0.48);
const aJ1 = createWire(aBat.ports.plus,  new THREE.Vector3(0.42, 0.25, 0.22), new THREE.Vector3(0.44, 0.28, -0.15), aBuz.ports.plus, PAL.wirePos);
const aJ2 = createWire(aBuz.ports.minus, new THREE.Vector3(-0.26, 0.03, 0.02), new THREE.Vector3(0.24, 0.03, 0.03), aMatB, PAL.wirePos);
const aJ3 = createWire(aMatA, new THREE.Vector3(0.24, 0.03, -0.02), new THREE.Vector3(-0.34, 0.42, -0.08), aBat.ports.minus, PAL.wireNeg);

mAlarm.add(aBase, aWires, aSpacers, aTop, aDock.group, aBat.group, aBuz.group, aMateA, aMateB, aJ1.group, aJ2.group, aJ3.group);
mAlarm.scale.setScalar(0.82);
mAlarm.position.set(-0.55, 0, 0);
rootGroup.add(mAlarm);

// Water Overflow Alarm
const mWater = new THREE.Group();
const wBucket = createWaterBucket({ position: [-1.25, 0, 0], radius: 1.28, height: 1.80 });
wBucket.setLevel(0.75);
const wClamp  = createFlexRimClamp({ position: wBucket.rimClipPos });
const wDock   = createMdfWaterAlarmDock({ position: [2.35, 0, 0] });
const wBat    = createBattery9V({ position: wDock.batPos, rotationY: 0 });
const wBuz    = createPiezoBuzzer({ position: wDock.buzPos });
const wMateA  = createDupontMate(); wMateA.position.set(wDock.wireInA.x - 0.16, wDock.wireInA.y, wDock.wireInA.z);
const wMateB  = createDupontMate(); wMateB.position.set(wDock.wireInB.x - 0.16, wDock.wireInB.y, wDock.wireInB.z);
const wP1 = createWire(wClamp.ports.probeA, new THREE.Vector3(0.45, 0.14, -0.05), new THREE.Vector3(-0.45, 0.12, -0.05), wDock.wireInA, PAL.wireSig);
const wP2 = createWire(wClamp.ports.probeB, new THREE.Vector3(0.45, 0.08,  0.05), new THREE.Vector3(-0.45, 0.08,  0.05), wDock.wireInB, PAL.wirePos);
const wBB = createWire(wBat.ports.plus, new THREE.Vector3(0.45, 0.25, 0.20), new THREE.Vector3(0.45, 0.25, -0.15), wBuz.ports.plus, PAL.wirePos);
mWater.add(wBucket.group, wClamp.group, wDock.group, wBat.group, wBuz.group, wMateA, wMateB, wP1.group, wP2.group, wBB.group);
mWater.scale.setScalar(0.76);
mWater.position.set(-0.35, 0, 0);
rootGroup.add(mWater);

// Smart Band
const mBand = new THREE.Group();
const sb = createSmartBandExposed();
sb.coverGroup.position.y = sb.podY + 0.41;
sb.group.rotation.set(0, 0, 0);
sb.ledMat.color.setHex(0xf59e0b);
sb.ledGlow.material.opacity = 0;
sb.buzzRings.forEach(r => { r.visible = false; r.material.opacity = 0; });
mBand.add(sb.group);
mBand.scale.setScalar(1.02);
mBand.position.set(0, 0.12, 0);
rootGroup.add(mBand);

// AI Powered Camera
const mCam = new THREE.Group();
const aiCam = createAiCamera();
mCam.add(aiCam.group);
mCam.scale.setScalar(1.02);
mCam.position.set(0.20, -0.58, 0);
rootGroup.add(mCam);

const models = new Map([
  ['burglar-alarm', { mesh: mAlarm, from: [8.0, 5.8, 8.2], target: [0.22, 0.35, 0], zoom: 1.17 }],
  ['water-alarm', { mesh: mWater, from: [8.2, 6.0, 8.4], target: [0.32, 0.74, 0], zoom: 1.18 }],
  ['smart-band', { mesh: mBand, from: [5.4, 3.8, 5.8], target: [0, 0.45, 0], zoom: 1.16 }],
  ['ai-camera', { mesh: mCam, from: [5.4, 3.6, 6.2], target: [0.20, 0.56, 0], zoom: 1.16 }],
]);

const width = 480;
const height = 300;
const halfHeight = 2.3;
const halfWidth = halfHeight * width / height;
const camera = new THREE.OrthographicCamera(-halfWidth, halfWidth, halfHeight, -halfHeight, 0.1, 40);
const vertical = new THREE.Vector3(0, 1, 0);
const target = new THREE.Vector3();
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const duration = 4000;
const grid = document.getElementById('pgrid');
const views = new Map();
let renderer;
let animationFrame = 0;
let previousFrame = -Infinity;

function getRenderer() {
  if (renderer === undefined) {
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
      renderer.setSize(width, height, false);
      renderer.domElement.addEventListener('webglcontextlost', () => {
        renderer = null;
        views.forEach((view, thumb) => {
          view.canvas?.remove();
          thumb.classList.remove('has-preview');
        });
      });
    } catch {
      // Cards keep their static diagrams if WebGL cannot initialize.
      renderer = null;
    }
  }
  return renderer;
}

function drawPreview(renderer, view, angle) {
  const { model, context } = view;
  models.forEach(({ mesh }) => { mesh.visible = mesh === model.mesh; });
  target.fromArray(model.target);
  camera.position.fromArray(model.from).sub(target).applyAxisAngle(vertical, angle).add(target);
  camera.lookAt(target);
  camera.zoom = model.zoom;
  camera.updateProjectionMatrix();
  renderer.render(scene, camera);
  context.clearRect(0, 0, width, height);
  context.drawImage(renderer.domElement, 0, 0);
}

function queueFrame() {
  if (!animationFrame) animationFrame = requestAnimationFrame(renderPreviews);
}

function renderPreviews(now) {
  animationFrame = 0;
  if (now - previousFrame < 1000 / 24) {
    queueFrame();
    return;
  }
  previousFrame = now;
  const activeRenderer = getRenderer();
  if (!activeRenderer) return;

  for (const [thumb, view] of views) {
    if (!view.visible || view.finished) continue;
    if (!view.canvas) {
      const canvas = document.createElement('canvas');
      canvas.className = 'pcard-preview';
      canvas.width = width;
      canvas.height = height;
      canvas.setAttribute('aria-hidden', 'true');
      view.context = canvas.getContext('2d');
      if (!view.context) {
        view.finished = true;
        continue;
      }
      view.canvas = canvas;
    }
    view.started ??= now;
    const progress = reducedMotion.matches ? 1 : Math.min((now - view.started) / duration, 1);
    drawPreview(activeRenderer, view, Math.sin(progress * 2 * Math.PI) * 0.48);
    if (!view.canvas.isConnected) {
      thumb.append(view.canvas);
      thumb.classList.add('has-preview');
    }
    view.finished = progress === 1;
    if (!view.finished) queueFrame();
  }
}

const observer = new IntersectionObserver(entries => {
  for (const entry of entries) {
    const view = views.get(entry.target);
    if (!view) continue;
    view.visible = entry.isIntersecting;
    if (view.visible && !view.finished) queueFrame();
  }
}, { threshold: 0.15 });

function observeBuildCards() {
  observer.disconnect();
  views.clear();
  grid.querySelectorAll('[data-thumb-id]').forEach(thumb => {
    const model = models.get(thumb.dataset.thumbId);
    if (!model) return;
    views.set(thumb, { model, visible: false, finished: false });
    observer.observe(thumb);
  });
}

new MutationObserver(observeBuildCards).observe(grid, { childList: true });
observeBuildCards();
