import * as THREE from 'three';

/* ============================================================
   OST SHARED BYGGA-INSPIRED SHADER, PALETTE & PRIMITIVES
   Exact stepped technical-illustration shading & color tokens
   inspired by Nutlope/bygga (MIT).
   ============================================================ */
export const INK = new THREE.Color('#141414');
export const INK_OLD = new THREE.Color('#94918b');
export const TINT_NEW = new THREE.Color('#fff3c4');

export const PAL = {
  paperWhite: 0xffffff,   // FACE.board
  paperGrey:  0xf5f1e8,   // FACE.fiber
  activeFill: 0xfdfaf4,   // FACE.wood
  hwMetal:    0xdfe1e3,   // FACE.hwMetal
  hwPlastic:  0xf4f4f2,   // FACE.hwPlastic
  inkStrong:  0x141414,   // INK
  inkSoft:    0x94918b,   // INK_OLD
  copper:     0xdc955b,   // Satin copper (electronics accent)
  metal:      0xeceef0,   // FACE.metal
  wirePos:    0xc94a38,   // Muted technical red (+)
  wireNeg:    0x3b8459,   // Muted technical green (−)
  wireSig:    0x2563eb,   // Muted technical blue (signal)
  darkPart:   0x2e2e2c,   // Matte charcoal for connectors/caps
  accent:     0xffd21f    // Bulb / Bygga highlight yellow
};

const FACE_VERT = /* glsl */ `
varying vec3 vN;
void main() {
  vN = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const FACE_FRAG = /* glsl */ `
uniform vec3 uColor;
uniform vec3 uTint;
uniform float uTintAmt;
uniform float uOpacity;
varying vec3 vN;
void main() {
  vec3 n = normalize(vN);
  vec3 L = normalize(vec3(-0.35, 1.0, 0.55));
  float d = dot(n, L);
  float shade = d > 0.72 ? 1.0 : (d > 0.18 ? 0.968 : (d > -0.2 ? 0.938 : 0.915));
  vec3 c = mix(uColor, uTint, uTintAmt) * shade;
  gl_FragColor = vec4(c, uOpacity);
}`;

export function faceMaterial(colorHex) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor:   { value: new THREE.Color(colorHex) },
      uTint:    { value: TINT_NEW.clone() },
      uTintAmt: { value: 0 },
      uOpacity: { value: 1 },
    },
    vertexShader: FACE_VERT,
    fragmentShader: FACE_FRAG,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
    transparent: true,
  });
}

export function inkPart(geo, fill = PAL.paperWhite, edge = PAL.inkStrong) {
  const g = new THREE.Group();
  const mat = faceMaterial(fill);
  const mesh = new THREE.Mesh(geo, mat);
  const edgeMat = new THREE.LineBasicMaterial({ color: edge, transparent: true, opacity: 1 });
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 26), edgeMat);
  g.add(mesh, edges);
  g.userData = { mat, edgeMat, mesh, isShader: true };
  return g;
}

/**
 * Style a part using Bygga's exact state rules:
 *  - still/assembled: { ink: false, tint: 0 }
 *  - moving/new:      { ink: true,  tint: 0.34 - landed * 0.1 }
 *  - hovered:         handled automatically in viewer.js (tint = 0.75, ink = INK)
 */
export function stylePart(p, { ink = true, tint = 0, opacity = 1 } = {}) {
  const m = p.userData.mat;
  if (p.userData.isShader) {
    m.uniforms.uTintAmt.value = tint;
    m.uniforms.uOpacity.value = opacity;
    m.depthWrite = opacity >= 0.99;
  } else {
    m.opacity = opacity;
    m.depthWrite = opacity >= 0.99;
    if (p.userData.sideMat) {
      p.userData.sideMat.opacity = opacity;
      p.userData.sideMat.depthWrite = opacity >= 0.99;
    }
  }
  p.userData.edgeMat.color.copy(ink ? INK : INK_OLD);
  p.userData.edgeMat.opacity = opacity < 0.99 ? Math.max(0.32, opacity) : 1;
}

// Smooth ink-outlined cylinder (BackSide inverted hull — zero facet lines!)
export function smoothCylinder(r, len, col, segs = 20) {
  const g = new THREE.Group();
  const hullMat = new THREE.MeshBasicMaterial({ color: PAL.inkStrong, side: THREE.BackSide, transparent: true, opacity: 1 });
  const hull = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.011, r + 0.011, len + 0.012, segs), hullMat);
  const coreMat = faceMaterial(col);
  const core = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, segs), coreMat);
  g.add(hull, core);
  g.userData = { mat: coreMat, edgeMat: hullMat, mesh: core, isShader: true };
  return g;
}

/* ============================================================
   ZERO-DEPENDENCY BINARY STL LOADER (1:1 MM PRINTED CAD MESHES)
   Loads real .stl files from fab/ and styles them with Bygga
   faceMaterial + crisp EdgesGeometry!
   ============================================================ */
const _stlCache = new Map();
const _stlPending = [];

function parseBinarySTL(buffer, transformPoint) {
  const view = new DataView(buffer);
  const count = view.getUint32(80, true);
  const positions = new Float32Array(count * 9);
  let off = 84;
  for (let i = 0; i < count; i++) {
    off += 12; // skip facet normal (recomputed cleanly below)
    for (let v = 0; v < 3; v++) {
      const x = view.getFloat32(off, true);
      const y = view.getFloat32(off + 4, true);
      const z = view.getFloat32(off + 8, true);
      off += 12;
      const [tx, ty, tz] = transformPoint(x, y, z);
      const idx = i * 9 + v * 3;
      positions[idx]     = tx;
      positions[idx + 1] = ty;
      positions[idx + 2] = tz;
    }
    off += 2; // attribute byte count
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

export function loadStlPart(url, targetGroup, {
  fill = PAL.paperWhite,
  edge = PAL.inkStrong,
  edgeAngle = 32,
  opacity = 1,
  transform = (x, y, z) => [x, y, z]
} = {}) {
  if (!_stlCache.has(url)) {
    _stlCache.set(url, fetch(new URL(`../${url}`, import.meta.url)).then(r => {
      if (!r.ok) throw new Error(`STL fetch failed: ${url}`);
      return r.arrayBuffer();
    }));
  }
  const p = _stlCache.get(url).then(buf => {
    const geo = parseBinarySTL(buf, transform);
    const mat = faceMaterial(fill);
    mat.uniforms.uOpacity.value = opacity;
    mat.depthWrite = opacity >= 0.99;
    const mesh = new THREE.Mesh(geo, mat);
    const edgeMat = new THREE.LineBasicMaterial({ color: edge, transparent: true, opacity: 0.72 });
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo, edgeAngle), edgeMat);
    const wrapper = new THREE.Group();
    wrapper.add(mesh, edges);
    wrapper.userData = { mat, edgeMat, mesh, isShader: true };
    if (opacity < 0.99) wrapper.renderOrder = 1; // draw clear parts after solid ones, whichever STL loads first
    targetGroup.add(wrapper);
    return wrapper;
  }).catch(err => console.warn('[OST STL]', err));
  _stlPending.push(p);
  return p;
}

export function whenStlsReady() {
  return Promise.all(_stlPending);
}

/* ============================================================
   REUSABLE ELECTRONICS & STRUCTURAL PARTS
   Each complex part returns { group, ports, ... } so wires
   always snap to exact world-space coordinates.
   ============================================================ */

export function createMdfBoard(w = 3.8, d = 2.7, h = 0.06, r = 0.18) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -d / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + d - r); s.quadraticCurveTo(x + w, y + d, x + w - r, y + d);
  s.lineTo(x + r, y + d); s.quadraticCurveTo(x, y + d, x, y + d - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  const geo = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 12 });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, -h / 2, 0);
  return inkPart(geo, PAL.paperWhite, PAL.inkStrong);
}

export function createCopperStrip(width = 0.38, length = 2.66, thickness = 0.022) {
  return inkPart(new THREE.BoxGeometry(width, thickness, length), PAL.copper, PAL.inkStrong);
}

export function createFoamSpacer(w, d, h = 0.24) {
  return inkPart(new THREE.BoxGeometry(w, h, d), PAL.paperWhite, PAL.inkStrong);
}

export function createBareWireTrack({ boardW = 3.8, zPos = 0, leadCol = PAL.wirePos, exitX = 2.20 }) {
  const g = new THREE.Group();
  const bareLen = boardW - 0.56;
  const bare = smoothCylinder(0.024, bareLen, PAL.copper);
  bare.rotation.z = Math.PI / 2;
  bare.position.set(-0.04, 0.028, zPos);
  g.add(bare);

  // Tape strips cleanly sitting OVER the bare copper wire
  [-boardW / 2 + 0.44, boardW / 2 - 0.50].forEach(x => {
    const tape = inkPart(new THREE.BoxGeometry(0.28, 0.018, 0.40), PAL.activeFill, PAL.inkStrong);
    tape.position.set(x, 0.056, zPos);
    g.add(tape);
  });

  // Smooth insulated sleeve joining bare copper to Dupont housing
  const sleeveStart = bareLen / 2 - 0.06;
  const sleeveEnd = exitX - 0.08;
  const lead = smoothCylinder(0.032, sleeveEnd - sleeveStart, leadCol);
  lead.rotation.z = Math.PI / 2;
  lead.position.set((sleeveStart + sleeveEnd) / 2, 0.028, zPos);
  g.add(lead);

  // Male Dupont housing + metallic pin
  const dupont = inkPart(new THREE.BoxGeometry(0.18, 0.085, 0.085), PAL.darkPart, PAL.inkStrong);
  dupont.position.set(exitX, 0.032, zPos);
  const pin = inkPart(new THREE.BoxGeometry(0.08, 0.026, 0.026), PAL.metal, PAL.inkStrong);
  pin.position.set(exitX + 0.11, 0.032, zPos);
  g.add(dupont, pin);
  return g;
}

/** Black jumper-wire tip. The wire enters at the origin and the open end points along +X. */
export const JUMPER_LEN = 0.30;
export function createJumperTip({ pin = false } = {}) {
  const g = new THREE.Group();
  const body = inkPart(new THREE.BoxGeometry(JUMPER_LEN, 0.088, 0.088), 0x45433f, PAL.inkStrong);
  body.position.x = JUMPER_LEN / 2;
  // The little window where the metal contact shows
  const slot = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.004, 0.034), new THREE.MeshBasicMaterial({ color: 0xc9c5ba }));
  slot.position.set(JUMPER_LEN * 0.55, 0.046, 0);
  g.add(body, slot);
  if (pin) {
    const p = inkPart(new THREE.BoxGeometry(0.16, 0.024, 0.024), PAL.metal, PAL.inkStrong);
    p.position.x = JUMPER_LEN + 0.08;
    g.add(p);
  } else {
    const hole = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.036, 0.036), new THREE.MeshBasicMaterial({ color: 0x0e0e0e }));
    hole.position.x = JUMPER_LEN;
    g.add(hole);
  }
  return g;
}

// Reusable 9V Battery + Snap Cap with exact rotated port helper!
export function createBattery9V({ position = [0, 0, 0], rotationY = 0 } = {}) {
  const group = new THREE.Group();
  const body = inkPart(new THREE.BoxGeometry(0.76, 1.15, 0.44), PAL.paperGrey, PAL.inkStrong);
  body.position.y = 0.575;
  const band = inkPart(new THREE.BoxGeometry(0.77, 0.24, 0.45), PAL.activeFill, PAL.inkStrong);
  band.position.y = 1.04;
  const cap = inkPart(new THREE.BoxGeometry(0.68, 0.16, 0.36), PAL.darkPart, PAL.inkStrong);
  cap.position.y = 1.24;
  group.add(body, band, cap);
  group.position.set(...position);
  group.rotation.y = rotationY;

  const toParent = (lx, ly, lz) =>
    new THREE.Vector3(lx, ly, lz)
      .applyAxisAngle(new THREE.Vector3(0, 1, 0), rotationY)
      .add(group.position);

  return {
    group,
    ports: {
      plus:  toParent(-0.14, 1.31,  0.14),
      minus: toParent(-0.14, 1.31, -0.14),
      snapCenter: toParent(0, 1.24, 0)
    }
  };
}

// Reusable Active Piezo Buzzer with + / - terminal boots & sound rings!
export function createPiezoBuzzer({ position = [0, 0, 0] } = {}) {
  const group = new THREE.Group();
  const base = inkPart(new THREE.BoxGeometry(0.78, 0.10, 0.58), PAL.paperGrey, PAL.inkStrong);
  base.position.y = 0.05;
  const cyl = inkPart(new THREE.CylinderGeometry(0.34, 0.36, 0.38, 28), PAL.paperWhite, PAL.inkStrong);
  cyl.position.y = 0.28;
  const hole = inkPart(new THREE.CylinderGeometry(0.09, 0.09, 0.04, 16), PAL.darkPart, PAL.inkStrong);
  hole.position.y = 0.47;
  const termPos = inkPart(new THREE.BoxGeometry(0.12, 0.08, 0.08), PAL.darkPart, PAL.inkStrong);
  termPos.position.set( 0.36, 0.09, -0.14);
  const termNeg = inkPart(new THREE.BoxGeometry(0.12, 0.08, 0.08), PAL.darkPart, PAL.inkStrong);
  termNeg.position.set(-0.36, 0.09, -0.14);
  group.add(base, cyl, hole, termPos, termNeg);
  group.position.set(...position);

  const soundRings = [];
  for (let i = 0; i < 3; i++) {
    const r = new THREE.Mesh(
      new THREE.RingGeometry(0.32, 0.38, 32),
      new THREE.MeshBasicMaterial({ color: PAL.inkStrong, transparent: true, opacity: 0, side: THREE.DoubleSide })
    );
    r.rotation.x = -Math.PI / 2;
    r.position.set(position[0], position[1] + 0.52, position[2]);
    soundRings.push(r);
  }

  return {
    group,
    soundRings,
    baseX: position[0],
    ports: {
      plus:  new THREE.Vector3(position[0] + 0.40, position[1] + 0.09, position[2] - 0.14),
      minus: new THREE.Vector3(position[0] - 0.40, position[1] + 0.09, position[2] - 0.14),
    }
  };
}

export function createDoormat(w = 4.2, d = 3.1, h = 0.14) {
  // High-res technical woven coir / basket-weave house doormat texture
  const c = document.createElement('canvas');
  c.width = 768; c.height = 576;
  const ctx = c.getContext('2d');

  // 1. Warm coir base
  ctx.fillStyle = '#efe7d4';
  ctx.fillRect(0, 0, 768, 576);

  // 2. Subtle outer rubberized binding edge
  ctx.fillStyle = '#dcd5c5';
  ctx.fillRect(0, 0, 768, 28);
  ctx.fillRect(0, 548, 768, 28);
  ctx.fillRect(0, 0, 28, 576);
  ctx.fillRect(740, 0, 28, 576);

  // 3. Basket-weave / coir mesh lines across the mat body
  const pad = 34;
  ctx.save();
  ctx.beginPath();
  ctx.rect(pad, pad, 768 - pad * 2, 576 - pad * 2);
  ctx.clip();

  // Horizontal woven ribs
  for (let y = pad; y < 576 - pad; y += 10) {
    ctx.strokeStyle = (y % 20 === 0) ? 'rgba(92, 74, 48, 0.22)' : 'rgba(92, 74, 48, 0.11)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(pad, y);
    ctx.lineTo(768 - pad, y);
    ctx.stroke();
  }
  // Vertical cross-weave ticks (interlocking mesh feel!)
  for (let x = pad; x < 768 - pad; x += 14) {
    for (let y = pad; y < 576 - pad; y += 20) {
      const stagger = ((x / 14) % 2 === 0) ? 0 : 10;
      ctx.strokeStyle = 'rgba(72, 56, 36, 0.20)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x, y + stagger);
      ctx.lineTo(x, y + stagger + 8);
      ctx.stroke();
    }
  }
  // Decorative woven end-stripes (classic house doormat detail)
  [78, 92, 676, 690].forEach(x => {
    ctx.strokeStyle = 'rgba(20, 20, 20, 0.42)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x, pad + 10);
    ctx.lineTo(x, 576 - pad - 10);
    ctx.stroke();
  });
  ctx.restore();

  // 4. Crisp outer & stitched inner frame
  ctx.strokeStyle = '#141414';
  ctx.lineWidth = 5;
  ctx.strokeRect(28, 28, 712, 520);

  ctx.strokeStyle = 'rgba(20, 20, 20, 0.45)';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([10, 8]);
  ctx.strokeRect(42, 42, 684, 492);
  ctx.setLineDash([]);

  // 5. Clean stencil-style "WELCOME" stamped onto the weave
  ctx.fillStyle = 'rgba(239, 231, 212, 0.72)';
  ctx.fillRect(204, 240, 360, 96);
  ctx.fillStyle = '#1d1d1b';
  ctx.font = '600 64px "Instrument Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('WELCOME', 384, 290);

  const topTex = new THREE.CanvasTexture(c);
  topTex.colorSpace = THREE.SRGBColorSpace;
  topTex.anisotropy = 4;

  // Side bristle/rib texture so the mat thickness reads like woven coir from every angle
  const sc = document.createElement('canvas');
  sc.width = 256; sc.height = 32;
  const sctx = sc.getContext('2d');
  sctx.fillStyle = '#dfd6c2';
  sctx.fillRect(0, 0, 256, 32);
  for (let x = 0; x < 256; x += 6) {
    sctx.strokeStyle = 'rgba(60, 48, 32, 0.35)';
    sctx.lineWidth = 1.5;
    sctx.beginPath(); sctx.moveTo(x, 0); sctx.lineTo(x, 32); sctx.stroke();
  }
  const sideTex = new THREE.CanvasTexture(sc);
  sideTex.colorSpace = THREE.SRGBColorSpace;

  // Soft rounded-corner beveled mat geometry (just like Bygga's "soft" fabric parts — zero hard box edges!)
  const r = 0.28, b = 0.024;
  const s = new THREE.Shape();
  const rw = w - b * 2, rd = d - b * 2, rx = -rw / 2, ry = -rd / 2;
  s.moveTo(rx + r, ry);
  s.lineTo(rx + rw - r, ry); s.quadraticCurveTo(rx + rw, ry, rx + rw, ry + r);
  s.lineTo(rx + rw, ry + rd - r); s.quadraticCurveTo(rx + rw, ry + rd, rx + rw - r, ry + rd);
  s.lineTo(rx + r, ry + rd); s.quadraticCurveTo(rx, ry + rd, rx, ry + rd - r);
  s.lineTo(rx, ry + r); s.quadraticCurveTo(rx, ry, rx + r, ry);

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: Math.max(0.02, h - b * 2),
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 4,
    curveSegments: 12
  });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, -(h - b * 2) / 2, 0);

  // Normalize planar UVs (0..1) so the woven texture maps cleanly edge-to-edge on the rounded mat
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i), pz = pos.getZ(i);
    uv.setXY(i, (px + w / 2) / w, 1 - (pz + d / 2) / d);
  }
  uv.needsUpdate = true;

  const g = new THREE.Group();
  const topMat = new THREE.MeshBasicMaterial({ map: topTex, transparent: true, opacity: 1 });
  const sideMat = new THREE.MeshBasicMaterial({ map: sideTex, transparent: true, opacity: 1 });
  // ExtrudeGeometry uses material group 0 for top/bottom faces and group 1 for beveled sides
  const mesh = new THREE.Mesh(geo, [topMat, sideMat]);
  g.add(mesh);
  // Dummy edgeMat keeps stylePart() compatible with zero extra line draw call
  const edgeMat = { color: new THREE.Color(), opacity: 1 };
  g.userData = { mat: topMat, sideMat, edgeMat, mesh, isShader: false };
  return g;
}

/**
 * 4-Piece Snap-Fit Laser-Cut 3 mm MDF Alarm Dock:
 *  - Base Plate + 2× peel-and-stick foam pads (battery + buzzer)
 *  - Left & Right Side Supports (left support includes bottom wire-exit gap)
 *  - Single Perforated Top Deck (snug 9V battery cutout + 19-hole speaker grille)
 */
export function createMdfAlarmDock({ position = [3.16, 0, 0.06], mdfT = 0.06, deckH = 0.54 } = {}) {
  const [dx, dy, dz] = position;
  const dockW = 1.32, dockD = 2.04;
  const group = new THREE.Group();
  group.position.set(dx, dy, dz);

  // 1. Base Plate
  const base = createMdfBoard(dockW, dockD, mdfT, 0.14);
  stylePart(base, { ink: true, tint: 0.14 });
  base.position.set(0, mdfT / 2, 0);

  // 2× Peel-and-stick foam mounting pads on Base Plate (under 9V battery & piezo buzzer)
  const foamPads = new THREE.Group();
  const padBat = inkPart(new THREE.BoxGeometry(0.42, 0.025, 0.34), PAL.paperWhite, PAL.inkStrong);
  padBat.position.set(0, mdfT + 0.0125, -0.52);
  const padBuz = inkPart(new THREE.BoxGeometry(0.42, 0.025, 0.42), PAL.paperWhite, PAL.inkStrong);
  padBuz.position.set(0, mdfT + 0.0125, 0.46);
  foamPads.add(padBat, padBuz);

  // 2. Side Supports (Left has bottom wire-exit gap, Right is solid)
  function makeSide(depth, height, thick, withWireGap) {
    const s = new THREE.Shape();
    const halfD = depth / 2;
    s.moveTo(-halfD, 0);
    if (withWireGap) {
      const gapW = 0.56, gapH = 0.15;
      s.lineTo(-gapW, 0); s.lineTo(-gapW, gapH); s.lineTo(gapW, gapH); s.lineTo(gapW, 0);
    }
    s.lineTo(halfD, 0); s.lineTo(halfD, height); s.lineTo(-halfD, height); s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false });
    geo.rotateY(Math.PI / 2);
    geo.translate(-thick / 2, 0, 0);
    const p = inkPart(geo, PAL.activeFill, PAL.inkStrong);
    stylePart(p, { ink: true, tint: 0.14 });
    return p;
  }

  const sides = new THREE.Group();
  const sideH = deckH - mdfT;
  const leftSide  = makeSide(dockD - 0.16, sideH, mdfT, true);
  leftSide.position.set(-dockW / 2 + 0.10, mdfT, 0);
  const rightSide = makeSide(dockD - 0.16, sideH, mdfT, false);
  rightSide.position.set(dockW / 2 - 0.10, mdfT, 0);
  sides.add(leftSide, rightSide);

  // 3. Single Perforated Top Deck (snug 9V battery cutout + 19-hole speaker grille)
  const topDeck = new THREE.Group();
  const ts = new THREE.Shape();
  const x = -dockW / 2, y = -dockD / 2, r = 0.14;
  ts.moveTo(x + r, y);
  ts.lineTo(x + dockW - r, y); ts.quadraticCurveTo(x + dockW, y, x + dockW, y + r);
  ts.lineTo(x + dockW, y + dockD - r); ts.quadraticCurveTo(x + dockW, y + dockD, x + dockW - r, y + dockD);
  ts.lineTo(x + r, y + dockD); ts.quadraticCurveTo(x, y + dockD, x, y + dockD - r);
  ts.lineTo(x, y + r); ts.quadraticCurveTo(x, y, x + r, y);

  // Battery cutout (local z = -0.52 => shape y = +0.52)
  const bw = 0.80, bd = 0.48, by = 0.52, br = 0.04;
  const bh = new THREE.Path();
  bh.moveTo(-bw/2 + br, by - bd/2);
  bh.lineTo( bw/2 - br, by - bd/2); bh.quadraticCurveTo( bw/2, by - bd/2,  bw/2, by - bd/2 + br);
  bh.lineTo( bw/2,      by + bd/2 - br); bh.quadraticCurveTo( bw/2, by + bd/2,  bw/2 - br, by + bd/2);
  bh.lineTo(-bw/2 + br, by + bd/2); bh.quadraticCurveTo(-bw/2, by + bd/2, -bw/2, by + bd/2 - br);
  bh.lineTo(-bw/2,      by - bd/2 + br); bh.quadraticCurveTo(-bw/2, by - bd/2, -bw/2 + br, by - bd/2);
  ts.holes.push(bh);

  // 19-hole Dieter Rams speaker grille (local z = +0.46 => shape y = -0.46)
  const sy = -0.46;
  const pts = [[0, 0]];
  for (let i = 0; i < 6; i++)  { const a = (i / 6)  * Math.PI * 2; pts.push([Math.cos(a) * 0.145, Math.sin(a) * 0.145]); }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; pts.push([Math.cos(a) * 0.285, Math.sin(a) * 0.285]); }
  pts.forEach(([hx, hy]) => { const h = new THREE.Path(); h.absarc(hx, sy + hy, 0.036, 0, Math.PI * 2, true); ts.holes.push(h); });

  const tGeo = new THREE.ExtrudeGeometry(ts, { depth: mdfT, bevelEnabled: false, curveSegments: 16 });
  tGeo.rotateX(-Math.PI / 2);
  tGeo.translate(0, -mdfT / 2, 0);
  const deckPlate = inkPart(tGeo, PAL.activeFill, PAL.inkStrong);
  stylePart(deckPlate, { ink: true, tint: 0.18 });
  deckPlate.position.set(0, deckH + mdfT / 2, 0);
  topDeck.add(deckPlate);

  group.add(base, foamPads, sides, topDeck);

  return {
    group,
    base,
    foamPads,
    sides,
    topDeck,
    parts: [base, leftSide, rightSide, deckPlate],
    batPos: [dx, dy + mdfT + 0.025, dz - 0.52],
    buzPos: [dx, dy + mdfT + 0.025, dz + 0.46],
  };
}

/**
 * Minimalist IKEA/Bygga-style 3D cel-shaded person figure for Field Test demos.
 * Articulated left/right leg pivots + arms so the figure can step onto the doormat!
 */
/**
 * Unified Option A — Bulb Stylized Teen Character (shared across #01 Burglar Alarm & #03 Smart Band!)
 * Sculpted warm-white hoodie with kangaroo pocket & Bulb-Yellow drawstrings, warm-stone pants & sneakers,
 * articulated shoulders/elbows/hips, sculpted head with dark hair fringe, minimal friendly eyes, and Bulb-Yellow cap visor.
 */
export function createBulbTeen({ upperOnly = false } = {}) {
  const group = new THREE.Group();
  const SKIN = 0xf4dac6;
  const HAIR = 0x262624;

  // Offset so full-body stands cleanly at y = 0, while upperOnly bust sits cleanly at y = 0!
  const hipY = upperOnly ? 0.08 : 1.32;

  // --- LEGS (only in full-body mode for #01 Burglar Alarm) ---
  function makeLeg(xOff) {
    const hip = new THREE.Group();
    hip.position.set(xOff, hipY, 0);
    // Tapered relaxed warm-stone pant leg + rolled ankle cuff
    const thigh = smoothCylinder(0.145, 0.56, PAL.paperGrey, 18); thigh.position.y = -0.28;
    const shin  = smoothCylinder(0.125, 0.54, PAL.paperGrey, 18); shin.position.y  = -0.78;
    const cuff  = smoothCylinder(0.132, 0.08, PAL.activeFill, 18); cuff.position.y = -1.04;
    const ankle = smoothCylinder(0.085, 0.12, SKIN, 14); ankle.position.y = -1.12;
    // Sculpted sneaker (white upper + thick outsole + toe cap)
    const shoeUpper = inkPart(new THREE.BoxGeometry(0.24, 0.16, 0.44), PAL.paperWhite, PAL.inkStrong);
    shoeUpper.position.set(0, -1.21, 0.07);
    const shoeToe = inkPart(new THREE.SphereGeometry(0.115, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), PAL.paperWhite, PAL.inkStrong);
    shoeToe.scale.set(1.02, 0.72, 1.15);
    shoeToe.position.set(0, -1.26, 0.24);
    const sole = inkPart(new THREE.BoxGeometry(0.26, 0.06, 0.52), PAL.paperWhite, PAL.inkStrong);
    sole.position.set(0, -1.29, 0.09);
    const heelAccent = inkPart(new THREE.BoxGeometry(0.245, 0.06, 0.12), PAL.accent, PAL.inkStrong);
    heelAccent.position.set(0, -1.21, -0.10);
    hip.add(thigh, shin, cuff, ankle, shoeUpper, shoeToe, sole, heelAccent);
    return hip;
  }

  const leftLeg  = upperOnly ? new THREE.Group() : makeLeg(-0.19);
  const rightLeg = upperOnly ? new THREE.Group() : makeLeg( 0.19);
  if (!upperOnly) group.add(leftLeg, rightLeg);

  // --- SCULPTED HOODIE TORSO ---
  const torsoGroup = new THREE.Group();
  torsoGroup.position.y = hipY;

  // Tapered hoodie body using smooth LatheGeometry profile
  const torsoPts = [
    new THREE.Vector2(0.01, 0.00),
    new THREE.Vector2(0.37, 0.02),
    new THREE.Vector2(0.40, 0.14),
    new THREE.Vector2(0.41, 0.55),
    new THREE.Vector2(0.44, 0.92),
    new THREE.Vector2(0.36, 1.06),
    new THREE.Vector2(0.18, 1.12),
    new THREE.Vector2(0.01, 1.12),
  ];
  const torsoGeo = new THREE.LatheGeometry(torsoPts, 24);
  torsoGeo.scale(1.08, 1.0, 0.72);
  const hoodieBody = inkPart(torsoGeo, PAL.paperWhite, PAL.inkStrong);

  // Ribbed bottom hem + front kangaroo pocket
  const hem = smoothCylinder(0.39, 0.10, PAL.paperGrey, 22);
  hem.scale.set(1.06, 1, 0.72); hem.position.y = 0.05;
  const pocket = inkPart(new THREE.BoxGeometry(0.44, 0.24, 0.08), PAL.paperWhite, PAL.inkStrong);
  pocket.position.set(0, 0.30, 0.28);

  // Helper: smooth cel-shaded organic silhouette (BackSide outer ink contour ONLY — zero wireframe seams!)
  function organicPart(geo, col, outlineScale = 1.07) {
    const g = new THREE.Group();
    const outline = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: PAL.inkStrong, side: THREE.BackSide }));
    outline.scale.setScalar(outlineScale);
    const fill = new THREE.Mesh(geo, faceMaterial(col));
    g.add(outline, fill);
    return g;
  }

  // Hood collar resting behind neck + Bulb-Yellow inner tee + 2 yellow drawstrings!
  const innerTee = smoothCylinder(0.17, 0.10, PAL.accent, 18); innerTee.position.set(0, 1.12, 0.02);
  const hoodCollar = organicPart(new THREE.TorusGeometry(0.24, 0.082, 14, 28), PAL.paperWhite, 1.055);
  hoodCollar.rotation.x = Math.PI / 2 - 0.18;
  hoodCollar.position.set(0, 1.11, -0.04);
  const drawL = smoothCylinder(0.018, 0.28, PAL.accent, 10); drawL.position.set(-0.075, 0.94, 0.31);
  const drawR = smoothCylinder(0.018, 0.26, PAL.accent, 10); drawR.position.set( 0.075, 0.95, 0.31);

  torsoGroup.add(hoodieBody, hem, pocket, innerTee, hoodCollar, drawL, drawR);
  group.add(torsoGroup);

  // --- SCULPTED HEAD, STYLIZED HAIRSTYLE & FRIENDLY FACE ---
  const headGroup = new THREE.Group();
  headGroup.position.y = hipY + 1.48;

  const neck = smoothCylinder(0.115, 0.22, SKIN, 16); neck.position.y = -0.26;
  const headGeo = new THREE.SphereGeometry(0.31, 24, 18);
  headGeo.scale(0.92, 1.04, 0.95);
  const head = organicPart(headGeo, SKIN, 1.05);

  // Smooth rounded ears peeking cleanly in front of the hairline
  const earGeo = new THREE.SphereGeometry(0.068, 14, 12);
  const earL = organicPart(earGeo, SKIN, 1.12); earL.position.set(-0.292, -0.025, 0.012);
  const earR = organicPart(earGeo, SKIN, 1.12); earR.position.set( 0.292, -0.025, 0.012);

  // Full closed back-and-sides dark hair volume (shifted back behind the face — 100% seamless, zero bald back or open shell rims!)
  const hairGroup = new THREE.Group();
  const hairBackGeo = new THREE.SphereGeometry(0.316, 24, 18);
  hairBackGeo.scale(0.955, 1.01, 0.96);
  const hairBack = organicPart(hairBackGeo, HAIR, 1.04);
  hairBack.position.set(0, 0.02, -0.048);
  // Softly tapered nape fullness & clean sideburns above ears
  const napeGeo = new THREE.SphereGeometry(0.22, 16, 12);
  napeGeo.scale(1.06, 0.70, 0.72);
  const nape = organicPart(napeGeo, HAIR, 1.05);
  nape.position.set(0, -0.105, -0.165);
  const sbGeo = new THREE.SphereGeometry(1, 10, 8); sbGeo.scale(0.042, 0.095, 0.072);
  const sbL = organicPart(sbGeo, HAIR, 1.10); sbL.position.set(-0.275, 0.045, 0.042);
  const sbR = organicPart(sbGeo, HAIR, 1.10); sbR.position.set( 0.275, 0.045, 0.042);
  hairGroup.add(hairBack, nape, sbL, sbR);

  // Snug, CLOSED-SOLID Bulb Baseball Cap (LatheGeometry with closed bottom — zero thick black headband artifact!)
  const capGroup = new THREE.Group();
  capGroup.position.set(0, 0.072, -0.022);
  capGroup.rotation.x = -0.05;
  const capPts = [new THREE.Vector2(0.001, 0)];
  for (let i = 0; i <= 14; i++) {
    const a = (i / 14) * (Math.PI * 0.5);
    capPts.push(new THREE.Vector2(Math.cos(a) * 0.336, Math.sin(a) * 0.305));
  }
  const capDomeGeo = new THREE.LatheGeometry(capPts, 28);
  capDomeGeo.scale(0.97, 0.96, 1.04);
  const capDome = organicPart(capDomeGeo, PAL.paperGrey, 1.038);
  // Tiny Bulb-Yellow top crown button
  const capBtn = organicPart(new THREE.SphereGeometry(0.036, 12, 10), PAL.accent, 1.16);
  capBtn.scale.set(1, 0.55, 1);
  capBtn.position.y = 0.295;
  // Sculpted rounded-D Bulb-Yellow visor brim seamlessly joined to front rim
  const vShape = new THREE.Shape();
  vShape.moveTo(-0.24, 0.00);
  vShape.quadraticCurveTo(-0.26, 0.22, -0.14, 0.30);
  vShape.quadraticCurveTo( 0.00, 0.36,  0.14, 0.30);
  vShape.quadraticCurveTo( 0.26, 0.22,  0.24, 0.00);
  vShape.closePath();
  const visorGeo = new THREE.ExtrudeGeometry(vShape, { depth: 0.028, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 3, curveSegments: 16 });
  visorGeo.rotateX(Math.PI / 2);
  const visor = organicPart(visorGeo, PAL.accent, 1.045);
  visor.position.set(0, 0.032, 0.175);
  visor.rotation.x = 0.06;
  capGroup.add(capDome, capBtn, visor);

  // Friendly minimalist eyes, brows & gentle smile
  const eyeMat = new THREE.MeshBasicMaterial({ color: PAL.inkStrong });
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.030, 12, 10), eyeMat); eyeL.position.set(-0.10, 0.02, 0.282);
  const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.030, 12, 10), eyeMat); eyeR.position.set( 0.10, 0.02, 0.282);
  const browL = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.015, 0.014), eyeMat); browL.position.set(-0.10, 0.085, 0.282);
  const browR = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.015, 0.014), eyeMat); browR.position.set( 0.10, 0.085, 0.282);
  const smileGeo = new THREE.TorusGeometry(0.062, 0.011, 8, 16, Math.PI * 0.72);
  const smile = new THREE.Mesh(smileGeo, eyeMat);
  smile.position.set(0, -0.075, 0.278); smile.rotation.z = Math.PI * 1.14;

  headGroup.add(neck, head, earL, earR, hairGroup, capGroup, eyeL, eyeR, browL, browR, smile);
  group.add(headGroup);

  // --- ARTICULATED ARMS (BOTH HANGING NATURALLY DOWN AT REST!) ---
  function makeArticulatedArm(sideSign) {
    const shoulder = new THREE.Group();
    shoulder.position.set(sideSign * 0.50, hipY + 0.96, 0);
    const shCap = inkPart(new THREE.SphereGeometry(0.135, 16, 12), PAL.paperWhite, PAL.inkStrong);
    const upper = smoothCylinder(0.118, 0.52, PAL.paperWhite, 16); upper.position.y = -0.26;

    const elbowPivot = new THREE.Group();
    elbowPivot.position.set(0, -0.52, 0);
    const elbowJoint = inkPart(new THREE.SphereGeometry(0.11, 14, 10), PAL.paperWhite, PAL.inkStrong);

    const forearm = new THREE.Group();
    const fSleeve = smoothCylinder(0.102, 0.40, PAL.paperWhite, 16); fSleeve.position.y = -0.20;
    const fCuff   = smoothCylinder(0.098, 0.06, PAL.paperGrey, 16);  fCuff.position.y   = -0.41;
    const fWrist  = smoothCylinder(0.074, 0.16, SKIN, 14);           fWrist.position.y  = -0.50;

    // Smooth illustrated hand: tapered rounded palm + 4 clean fingers + opposable thumb
    const handGroup = new THREE.Group();
    handGroup.position.set(0, -0.57, 0);
    const palmGeo = new THREE.SphereGeometry(0.068, 16, 14);
    palmGeo.scale(0.56, 1.05, 0.96);
    const palm = organicPart(palmGeo, SKIN, 1.10);
    palm.position.set(0, -0.055, 0);
    handGroup.add(palm);

    // 4 smooth, softly tapered fingers (Index, Middle, Ring, Pinky) with gentle natural curl
    const fingers = [
      { z:  0.044, y: -0.105, len: 0.058, r: 0.0155, curl: 0.14 },
      { z:  0.015, y: -0.112, len: 0.066, r: 0.0160, curl: 0.18 },
      { z: -0.015, y: -0.108, len: 0.060, r: 0.0152, curl: 0.22 },
      { z: -0.043, y: -0.098, len: 0.046, r: 0.0138, curl: 0.26 },
    ];
    fingers.forEach(f => {
      const fPivot = new THREE.Group();
      fPivot.position.set(0, f.y, f.z);
      fPivot.rotation.z = -sideSign * f.curl;
      const fGeo = new THREE.CapsuleGeometry(f.r, f.len, 8, 12);
      const fMesh = organicPart(fGeo, SKIN, 1.16);
      fMesh.position.y = -(f.len * 0.5 + f.r * 0.45);
      fPivot.add(fMesh);
      handGroup.add(fPivot);
    });

    // Clean opposable thumb angled naturally forward-inward
    const thumbPivot = new THREE.Group();
    thumbPivot.position.set(-sideSign * 0.016, -0.052, 0.052);
    thumbPivot.rotation.set(0.58, 0, -sideSign * 0.28);
    const thumbMesh = organicPart(new THREE.CapsuleGeometry(0.0175, 0.044, 8, 12), SKIN, 1.16);
    thumbMesh.position.y = -0.032;
    thumbPivot.add(thumbMesh);
    handGroup.add(thumbPivot);

    const wristMount = new THREE.Group();
    wristMount.position.set(0, -0.50, 0);

    forearm.add(fSleeve, fCuff, fWrist, handGroup, wristMount);
    elbowPivot.add(elbowJoint, forearm);
    shoulder.add(shCap, upper, elbowPivot);
    return { shoulder, elbowPivot, wristMount };
  }

  const leftArmObj  = makeArticulatedArm(-1);
  const rightArmObj = makeArticulatedArm( 1);
  leftArmObj.shoulder.rotation.z  = -0.07;
  rightArmObj.shoulder.rotation.z =  0.07;
  group.add(leftArmObj.shoulder, rightArmObj.shoulder);

  // Invisible hit-proxy mesh for clicking anywhere on the character in Field Test
  const hitMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 0.95, upperOnly ? 2.1 : 3.0, 16),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
  );
  hitMesh.position.set(0.12, hipY + 0.9, 0.20);
  group.add(hitMesh);

  return {
    group,
    leftLeg,
    rightLeg,
    leftArm: leftArmObj.shoulder,
    rightArm: rightArmObj.shoulder,
    rightShoulder: rightArmObj.shoulder,
    elbowPivot: rightArmObj.elbowPivot,
    wristMount: rightArmObj.wristMount,
    headGroup,
    hitMesh
  };
}

export function createByggaPerson() {
  return createBulbTeen({ upperOnly: false });
}

export function createByggaUpperBody() {
  const teen = createBulbTeen({ upperOnly: false });
  teen.group.scale.setScalar(1.22);
  teen.group.position.y = -1.52; // Keeps torso, head & wrist at exact same framing while full legs extend naturally below!
  return teen;
}

/**
 * Single-piece 3D-printed Bulb-Yellow Compliant Flex-Jaw Bucket Rim Clamp
 * + 2× press-fit stainless steel probe rods & wire guides.
 */
export function createFlexRimClamp({ position = [0, 0, 0] } = {}) {
  const [cx, cy, cz] = position;
  const group = new THREE.Group();
  group.position.set(cx, cy, cz);

  const clampZ = 0.64;
  const sh = new THREE.Shape();
  sh.moveTo(-0.42, 0.16);
  sh.lineTo(0.24, 0.16);
  sh.quadraticCurveTo(0.34, 0.16, 0.34, 0.06);
  sh.lineTo(0.34, -0.34);
  sh.quadraticCurveTo(0.34, -0.44, 0.42, -0.50);
  sh.lineTo(0.34, -0.56);
  sh.quadraticCurveTo(0.20, -0.48, 0.20, -0.34);
  sh.lineTo(0.20, 0.02);
  sh.lineTo(-0.10, 0.02);
  sh.lineTo(-0.07, -0.10);
  sh.lineTo(-0.03, -0.13); sh.lineTo(-0.06, -0.16);
  sh.lineTo(-0.02, -0.22); sh.lineTo(-0.05, -0.25);
  sh.lineTo(-0.01, -0.31); sh.lineTo(-0.05, -0.36);
  sh.quadraticCurveTo(-0.12, -0.42, -0.18, -0.34);
  sh.lineTo(-0.18, 0.02);
  sh.lineTo(-0.42, 0.02);
  sh.closePath();

  const clampGeo = new THREE.ExtrudeGeometry(sh, { depth: clampZ, bevelEnabled: false, curveSegments: 16 });
  clampGeo.translate(0, 0, -clampZ / 2);
  const body = inkPart(clampGeo, PAL.accent, PAL.inkStrong);
  group.add(body);

  const probes = new THREE.Group();
  [-0.16, 0.16].forEach(zPos => {
    const boss = smoothCylinder(0.065, 0.22, PAL.accent, 14);
    boss.position.set(-0.30, 0.09, zPos);
    const probe = smoothCylinder(0.024, 0.72, PAL.metal, 14);
    probe.position.set(-0.30, -0.20, zPos);
    const guide = inkPart(new THREE.BoxGeometry(0.12, 0.07, 0.11), PAL.darkPart, PAL.inkStrong);
    guide.position.set(0.14, 0.195, zPos);
    group.add(boss, guide);
    probes.add(probe);
  });
  group.add(probes);

  return {
    group,
    body,
    probes,
    ports: {
      probeA: new THREE.Vector3(cx + 0.20, cy + 0.195, cz - 0.16),
      probeB: new THREE.Vector3(cx + 0.20, cy + 0.195, cz + 0.16),
    }
  };
}

/**
 * Water Bucket + Rising Translucent Blue Water Level for Water Overflow Alarm.
 */
export function createWaterBucket({ position = [-1.25, 0, 0], radius = 1.28, height = 1.80 } = {}) {
  const group = new THREE.Group();
  group.position.set(...position);

  // Open-top crystal-glass translucent vessel wall so rising blue water & steel probes show clearly!
  const wallGeo = new THREE.CylinderGeometry(radius, radius * 0.86, height, 36, 1, true);
  const wallMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false });
  const wallMesh = new THREE.Mesh(wallGeo, wallMat);
  const wallEdges = new THREE.LineSegments(new THREE.EdgesGeometry(wallGeo, 24), new THREE.LineBasicMaterial({ color: PAL.inkStrong, transparent: true, opacity: 0.55 }));
  const body = new THREE.Group();
  body.add(wallMesh, wallEdges);
  body.position.y = height / 2;
  body.userData = { mesh: wallMesh };

  // Subtle translucent glass floor disc
  const floor = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.86, radius * 0.86, 0.05, 36),
    new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.35 })
  );
  floor.position.y = 0.025;

  // Rolled rim torus at the open top
  const rim = inkPart(new THREE.TorusGeometry(radius, 0.065, 14, 40), PAL.paperWhite, PAL.inkStrong);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = height;

  // Rising blue water column (scales smoothly from bottom up to the steel probe tips!)
  const waterGroup = new THREE.Group();
  const baseWaterH = 1.0;
  const colGeo = new THREE.CylinderGeometry(radius - 0.07, radius * 0.86 - 0.05, baseWaterH, 32);
  colGeo.translate(0, baseWaterH / 2, 0);
  const waterCol = new THREE.Mesh(
    colGeo,
    new THREE.MeshBasicMaterial({ color: 0x3b82f6, transparent: true, opacity: 0.45, depthWrite: false })
  );
  const waterTop = new THREE.Mesh(
    new THREE.CircleGeometry(radius - 0.07, 32),
    new THREE.MeshBasicMaterial({ color: 0x60a5fa, transparent: true, opacity: 0.88, side: THREE.DoubleSide })
  );
  waterTop.rotation.x = -Math.PI / 2;
  waterTop.position.y = baseWaterH;

  const waterRing = new THREE.Mesh(
    new THREE.RingGeometry(radius - 0.11, radius - 0.06, 36),
    new THREE.MeshBasicMaterial({ color: 0x1d4ed8, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
  );
  waterRing.rotation.x = -Math.PI / 2;
  waterRing.position.y = baseWaterH + 0.004;

  waterGroup.add(waterCol, waterTop, waterRing);
  waterGroup.position.y = 0.06;
  waterGroup.scale.set(1, 0.72, 1);

  const setLevel = (levelY) => {
    const h = Math.max(0.18, Math.min(height - 0.12, levelY));
    waterGroup.scale.set(1, h, 1);
  };

  group.add(floor, waterGroup, body, rim);
  return {
    group,
    body,
    rim,
    waterGroup,
    setLevel,
    clickableMesh: wallMesh,
    rimClipPos: [position[0] + radius - 0.01, position[1] + height + 0.07, position[2]],
  };
}

/**
 * 4-Piece Perforated 3 mm MDF Alarm Dock (Water Alarm variant with BC547 PCB + 5 mm Red Alert LED).
 */
export function createMdfWaterAlarmDock({ position = [2.35, 0, 0], mdfT = 0.06, deckH = 0.56 } = {}) {
  const [dx, dy, dz] = position;
  const dockW = 1.44, dockD = 2.22;
  const group = new THREE.Group();
  group.position.set(dx, dy, dz);

  const base = createMdfBoard(dockW, dockD, mdfT, 0.14);
  stylePart(base, { ink: true, tint: 0.14 });
  base.position.set(0, mdfT / 2, 0);

  const foamPads = new THREE.Group();
  const padBat = inkPart(new THREE.BoxGeometry(0.42, 0.025, 0.34), PAL.paperWhite, PAL.inkStrong);
  padBat.position.set(0, mdfT + 0.0125, -0.58);
  const padBuz = inkPart(new THREE.BoxGeometry(0.42, 0.025, 0.42), PAL.paperWhite, PAL.inkStrong);
  padBuz.position.set(0, mdfT + 0.0125, 0.42);
  foamPads.add(padBat, padBuz);

  function makeSide(depth, height, thick, withGap) {
    const s = new THREE.Shape();
    const hD = depth / 2;
    s.moveTo(-hD, 0);
    if (withGap) { s.lineTo(-0.56, 0); s.lineTo(-0.56, 0.16); s.lineTo(0.56, 0.16); s.lineTo(0.56, 0); }
    s.lineTo(hD, 0); s.lineTo(hD, height); s.lineTo(-hD, height); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false });
    g.rotateY(Math.PI / 2); g.translate(-thick / 2, 0, 0);
    const p = inkPart(g, PAL.activeFill, PAL.inkStrong);
    stylePart(p, { ink: true, tint: 0.14 });
    return p;
  }

  const sides = new THREE.Group();
  const leftSide  = makeSide(dockD - 0.16, deckH - mdfT, mdfT, true);
  leftSide.position.set(-dockW / 2 + 0.10, mdfT, 0);
  const rightSide = makeSide(dockD - 0.16, deckH - mdfT, mdfT, false);
  rightSide.position.set(dockW / 2 - 0.10, mdfT, 0);
  sides.add(leftSide, rightSide);

  const topDeck = new THREE.Group();
  const ts = new THREE.Shape();
  const tx = -dockW / 2, ty = -dockD / 2, tr = 0.14;
  ts.moveTo(tx + tr, ty);
  ts.lineTo(tx + dockW - tr, ty); ts.quadraticCurveTo(tx + dockW, ty, tx + dockW, ty + tr);
  ts.lineTo(tx + dockW, ty + dockD - tr); ts.quadraticCurveTo(tx + dockW, ty + dockD, tx + dockW - tr, ty + dockD);
  ts.lineTo(tx + tr, ty + dockD); ts.quadraticCurveTo(tx, ty + dockD, tx, ty + dockD - tr);
  ts.lineTo(tx, ty + tr); ts.quadraticCurveTo(tx, ty, tx + tr, ty);

  const bw = 0.80, bd = 0.48, by = 0.58, br = 0.04;
  const bh = new THREE.Path();
  bh.moveTo(-bw/2 + br, by - bd/2);
  bh.lineTo( bw/2 - br, by - bd/2); bh.quadraticCurveTo( bw/2, by - bd/2,  bw/2, by - bd/2 + br);
  bh.lineTo( bw/2,      by + bd/2 - br); bh.quadraticCurveTo( bw/2, by + bd/2,  bw/2 - br, by + bd/2);
  bh.lineTo(-bw/2 + br, by + bd/2); bh.quadraticCurveTo(-bw/2, by + bd/2, -bw/2, by + bd/2 - br);
  bh.lineTo(-bw/2,      by - bd/2 + br); bh.quadraticCurveTo(-bw/2, by - bd/2, -bw/2 + br, by - bd/2);
  ts.holes.push(bh);

  const sy = -0.42;
  const pts = [[0, 0]];
  for (let i = 0; i < 6; i++)  { const a = (i / 6)  * Math.PI * 2; pts.push([Math.cos(a) * 0.145, Math.sin(a) * 0.145]); }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; pts.push([Math.cos(a) * 0.285, Math.sin(a) * 0.285]); }
  pts.forEach(([hx, hy]) => { const h = new THREE.Path(); h.absarc(hx, sy + hy, 0.036, 0, Math.PI * 2, true); ts.holes.push(h); });
  const ledHole = new THREE.Path(); ledHole.absarc(0, -0.92, 0.085, 0, Math.PI * 2, true); ts.holes.push(ledHole);

  const tGeo = new THREE.ExtrudeGeometry(ts, { depth: mdfT, bevelEnabled: false, curveSegments: 16 });
  tGeo.rotateX(-Math.PI / 2); tGeo.translate(0, -mdfT / 2, 0);
  const deckPlate = inkPart(tGeo, PAL.activeFill, PAL.inkStrong);
  stylePart(deckPlate, { ink: true, tint: 0.18 });
  deckPlate.position.set(0, deckH + mdfT / 2, 0);
  topDeck.add(deckPlate);

  // Mini BC547 Transistor + Resistor Board + 5 mm Red Alert LED
  const pcbGroup = new THREE.Group();
  const pcb = inkPart(new THREE.BoxGeometry(0.68, 0.05, 0.32), 0xdbeafe, PAL.inkStrong);
  pcb.position.set(0, mdfT + 0.04, 0.90);
  const bc547 = inkPart(new THREE.CylinderGeometry(0.08, 0.08, 0.16, 12, 1, false, 0, Math.PI), PAL.darkPart, PAL.inkStrong);
  bc547.position.set(-0.18, mdfT + 0.15, 0.90);
  const res1k = smoothCylinder(0.032, 0.20, 0xe8d5b7, 10);
  res1k.rotation.z = Math.PI / 2;
  res1k.position.set(0.18, mdfT + 0.12, 0.90);

  const ledMat = new THREE.MeshBasicMaterial({ color: 0x991b1b });
  const ledDome = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 12), ledMat);
  ledDome.position.set(0, deckH + mdfT + 0.05, 0.92);
  const ledStem = smoothCylinder(0.068, 0.52, 0xfca5a5, 14);
  ledStem.position.set(0, mdfT + 0.30, 0.92);
  const ledGlow = new THREE.Mesh(
    new THREE.RingGeometry(0.09, 0.22, 24),
    new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0, side: THREE.DoubleSide })
  );
  ledGlow.rotation.x = -Math.PI / 2;
  ledGlow.position.set(0, deckH + mdfT + 0.06, 0.92);
  pcbGroup.add(pcb, bc547, res1k, ledStem, ledDome, ledGlow);

  group.add(base, foamPads, sides, topDeck, pcbGroup);

  return {
    group, base, foamPads, sides, topDeck, pcbGroup, ledMat, ledGlow, deckH,
    batPos: [dx, dy + mdfT + 0.025, dz - 0.58],
    buzPos: [dx, dy + mdfT + 0.025, dz + 0.42],
    wireInA: new THREE.Vector3(dx - dockW / 2 + 0.08, dy + 0.12, dz - 0.28),
    wireInB: new THREE.Vector3(dx - dockW / 2 + 0.08, dy + 0.12, dz + 0.28),
  };
}

/**
 * #03 Smart Band (Exposed Tech — Matte-White Silkscreened PCB + Plug-In J1/J2 Sockets)
 * Warm-white 3D-printed watch pod + matte-white 32×28 mm PCB (CR2032 clip, side ON/OFF switch,
 * onboard SMD LED + 100Ω resistor, J1 2-pin machined tilt socket, J2 2-pin JST motor socket)
 * + plug-in SW-520D tilt switch + plug-in 10 mm coin vibration motor + CR2032 coin cell
 * + clear OHP/PET snap-in top cover + 20 mm warm-stone Velcro strap with Bulb-Yellow pull-tab!
 */
export function createSmartBandExposed() {
  const root = new THREE.Group();

  // Helper: rounded-rectangle Shape
  function rrect(w, d, r) {
    const s = new THREE.Shape();
    const x = -w / 2, y = -d / 2;
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + d - r); s.quadraticCurveTo(x + w, y + d, x + w - r, y + d);
    s.lineTo(x + r, y + d); s.quadraticCurveTo(x, y + d, x, y + d - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }

  // 1. 20 cm Uniform Double-Sided Self-Gripping Velcro Strip (Zero buckles, real animated folding ribbon!)
  // Smoothly morphs from straight horizontal strip -> Left lug threaded & folded -> Full generous wrist loop -> Right lug threaded & folded!
  const strapGroup = new THREE.Group();
  const STRAP_SEGS = 140;
  const STRAP_THICK = 0.062;
  const STRAP_DEPTH = 1.02;

  const VERTS_PER_SEG = 24;
  const TOTAL_VERTS = STRAP_SEGS * VERTS_PER_SEG + 12;
  const rPos = new Float32Array(TOTAL_VERTS * 3);
  const rNorm = new Float32Array(TOTAL_VERTS * 3);

  const ribbonGeo = new THREE.BufferGeometry();
  ribbonGeo.setAttribute('position', new THREE.BufferAttribute(rPos, 3));
  ribbonGeo.setAttribute('normal', new THREE.BufferAttribute(rNorm, 3));
  const ribbonMesh = new THREE.Mesh(ribbonGeo, faceMaterial(PAL.paperGrey));
  strapGroup.add(ribbonMesh);

  const edgeBuffers = [];
  for (let e = 0; e < 4; e++) {
    const arr = new Float32Array((STRAP_SEGS + 1) * 3);
    const eg = new THREE.BufferGeometry();
    eg.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    const el = new THREE.Line(eg, new THREE.LineBasicMaterial({ color: PAL.inkStrong }));
    strapGroup.add(el);
    edgeBuffers.push({ arr, geo: eg });
  }
  const capLines = [];
  for (let c = 0; c < 2; c++) {
    const arr = new Float32Array(5 * 3);
    const cg = new THREE.BufferGeometry();
    cg.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    const cl = new THREE.Line(cg, new THREE.LineBasicMaterial({ color: PAL.inkStrong }));
    strapGroup.add(cl);
    capLines.push({ arr, geo: cg });
  }

  function ovalPt(deg, offset = 0) {
    const a = (deg * Math.PI) / 180;
    return [Math.cos(a) * (1.64 + offset), 0.38 + Math.sin(a) * (1.18 + offset)];
  }

  const POSE_U_START = [
    [-1.18, 0.94], [-1.18, 0.78], [-1.18, 0.62], [-1.18, 0.46], [-1.18, 0.30],
    [-1.24, 0.04], [-1.48, -0.34], [-1.58, -0.78], [-1.16, -1.24], [-0.60, -1.46],
    [ 0.00, -1.52],
    [ 0.60, -1.46], [ 1.16, -1.24], [ 1.58, -0.78], [ 1.48, -0.34], [ 1.24,  0.04],
    [ 1.18, 0.30], [ 1.18, 0.46], [ 1.18, 0.62], [ 1.18, 0.78], [ 1.18, 0.94]
  ];
  const POSE_U_INSERTED = [
    [-1.18, 1.94], [-1.18, 1.78], [-1.18, 1.62], [-1.18, 1.46], [-1.18, 1.30],
    [-1.22, 1.06], ovalPt(152), ovalPt(182), ovalPt(215), ovalPt(245),
    ovalPt(270),
    ovalPt(295), ovalPt(325), ovalPt(358), ovalPt(28), [ 1.22, 1.06],
    [ 1.18, 1.30], [ 1.18, 1.46], [ 1.18, 1.62], [ 1.18, 1.78], [ 1.18, 1.94]
  ];
  const POSE_FULL = [
    ovalPt(180, 0.072), ovalPt(156, 0.072), [-1.44, 1.25], [-1.37, 1.375], [-1.24, 1.375],
    [-1.18, 1.22], ovalPt(152), ovalPt(182), ovalPt(215), ovalPt(245),
    ovalPt(270),
    ovalPt(295), ovalPt(325), ovalPt(358), ovalPt(28), [ 1.18, 1.22],
    [ 1.24, 1.375], [ 1.37, 1.375], [ 1.44, 1.25], ovalPt(24, 0.072), ovalPt(0, 0.072)
  ];

  function writeQuad(idx, p0, p1, p2, p3, n0, n1, n2, n3) {
    const pts = [p0, p1, p2, p0, p2, p3];
    const nms = [n0, n1, n2, n0, n2, n3];
    for (let k = 0; k < 6; k++) {
      const o = (idx + k) * 3;
      rPos[o] = pts[k][0]; rPos[o + 1] = pts[k][1]; rPos[o + 2] = pts[k][2];
      rNorm[o] = nms[k][0]; rNorm[o + 1] = nms[k][1]; rNorm[o + 2] = nms[k][2];
    }
    return idx + 6;
  }

  function setStrapPose(pInsert = 1, pFold = 1) {
    const pts = [];
    for (let i = 0; i < 21; i++) {
      let x, y;
      if (pFold <= 0) {
        x = POSE_U_START[i][0] + (POSE_U_INSERTED[i][0] - POSE_U_START[i][0]) * pInsert;
        y = POSE_U_START[i][1] + (POSE_U_INSERTED[i][1] - POSE_U_START[i][1]) * pInsert;
      } else {
        x = POSE_U_INSERTED[i][0] + (POSE_FULL[i][0] - POSE_U_INSERTED[i][0]) * pFold;
        y = POSE_U_INSERTED[i][1] + (POSE_FULL[i][1] - POSE_U_INSERTED[i][1]) * pFold;
      }
      pts.push(new THREE.Vector3(x, y, 0));
    }
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.5);
    const samples = curve.getPoints(STRAP_SEGS);
    const halfT = STRAP_THICK / 2, halfZ = STRAP_DEPTH / 2;

    const ring = [];
    for (let i = 0; i <= STRAP_SEGS; i++) {
      const prev = samples[Math.max(0, i - 1)];
      const next = samples[Math.min(STRAP_SEGS, i + 1)];
      const tx = next.x - prev.x, ty = next.y - prev.y;
      const len = Math.hypot(tx, ty) || 1;
      const nx = -ty / len, ny = tx / len;
      const ox = samples[i].x + nx * halfT, oy = samples[i].y + ny * halfT;
      const ix = samples[i].x - nx * halfT, iy = samples[i].y - ny * halfT;
      ring.push({
        oF: [ox, oy,  halfZ], oB: [ox, oy, -halfZ],
        iF: [ix, iy,  halfZ], iB: [ix, iy, -halfZ],
        nO: [nx, ny, 0],      nI: [-nx, -ny, 0]
      });
      const eb = i * 3;
      edgeBuffers[0].arr[eb] = ox; edgeBuffers[0].arr[eb + 1] = oy; edgeBuffers[0].arr[eb + 2] =  halfZ;
      edgeBuffers[1].arr[eb] = ox; edgeBuffers[1].arr[eb + 1] = oy; edgeBuffers[1].arr[eb + 2] = -halfZ;
      edgeBuffers[2].arr[eb] = ix; edgeBuffers[2].arr[eb + 1] = iy; edgeBuffers[2].arr[eb + 2] =  halfZ;
      edgeBuffers[3].arr[eb] = ix; edgeBuffers[3].arr[eb + 1] = iy; edgeBuffers[3].arr[eb + 2] = -halfZ;
    }

    const nF = [0, 0, 1], nB = [0, 0, -1];
    let v = 0;
    for (let i = 0; i < STRAP_SEGS; i++) {
      const a = ring[i], b = ring[i + 1];
      v = writeQuad(v, a.oF, b.oF, b.oB, a.oB, a.nO, b.nO, b.nO, a.nO);
      v = writeQuad(v, a.iF, a.iB, b.iB, b.iF, a.nI, a.nI, b.nI, b.nI);
      v = writeQuad(v, a.oF, a.iF, b.iF, b.oF, nF, nF, nF, nF);
      v = writeQuad(v, a.oB, b.oB, b.iB, a.iB, nB, nB, nB, nB);
    }
    const s0 = ring[0], s1 = ring[STRAP_SEGS];
    v = writeQuad(v, s0.oF, s0.oB, s0.iB, s0.iF, [0, -1, 0], [0, -1, 0], [0, -1, 0], [0, -1, 0]);
    v = writeQuad(v, s1.oF, s1.iF, s1.iB, s1.oB, [0, -1, 0], [0, -1, 0], [0, -1, 0], [0, -1, 0]);

    [s0, s1].forEach((s, ci) => {
      const ptsCap = [s.oF, s.oB, s.iB, s.iF, s.oF];
      for (let k = 0; k < 5; k++) {
        capLines[ci].arr[k * 3] = ptsCap[k][0];
        capLines[ci].arr[k * 3 + 1] = ptsCap[k][1];
        capLines[ci].arr[k * 3 + 2] = ptsCap[k][2];
      }
      capLines[ci].geo.attributes.position.needsUpdate = true;
    });

    ribbonGeo.attributes.position.needsUpdate = true;
    ribbonGeo.attributes.normal.needsUpdate = true;
    edgeBuffers.forEach(e => { e.geo.attributes.position.needsUpdate = true; });
  }
  setStrapPose(1, 1);

  // 2. Matte Warm-White 3D-Printed Watch Pod Chassis (with open 21 × 3.2 mm pass-through bridge slots!)
  const podY = 1.24;
  const chassisGroup = new THREE.Group();
  chassisGroup.position.y = podY;

  const baseGeo = new THREE.ExtrudeGeometry(rrect(2.14, 1.88, 0.34), { depth: 0.12, bevelEnabled: false, curveSegments: 16 });
  baseGeo.rotateX(-Math.PI / 2);
  const podBase = inkPart(baseGeo, PAL.activeFill, PAL.inkStrong);
  stylePart(podBase, { ink: true, tint: 0.14 });

  // Outer raised bezel rim with a REAL open side cutout notch on the front wall (z = +0.94) for SW1!
  // (Shape +Y maps to 3D -Z after rotateX(-PI/2), so front wall z=+0.94 is 2D y=-0.94)
  const rimShape = new THREE.Shape();
  const ow = 1.07, od = 0.94, or = 0.34;
  const iw = 0.90, id = 0.77, ir = 0.22;
  const nx1 = -0.16, nx2 = 0.28; // Open switch notch along front wall
  // Outer perimeter (CCW starting from right of notch)
  rimShape.moveTo(nx2, -od);
  rimShape.lineTo(ow - or, -od); rimShape.quadraticCurveTo(ow, -od, ow, -od + or);
  rimShape.lineTo(ow, od - or);  rimShape.quadraticCurveTo(ow, od, ow - or, od);
  rimShape.lineTo(-ow + or, od); rimShape.quadraticCurveTo(-ow, od, -ow, od - or);
  rimShape.lineTo(-ow, -od + or); rimShape.quadraticCurveTo(-ow, -od, -ow + or, -od);
  rimShape.lineTo(nx1, -od);
  // Step into inner cavity wall & trace CW back to right of notch
  rimShape.lineTo(nx1, -id);
  rimShape.lineTo(-iw + ir, -id); rimShape.quadraticCurveTo(-iw, -id, -iw, -id + ir);
  rimShape.lineTo(-iw, id - ir);  rimShape.quadraticCurveTo(-iw, id, -iw + ir, id);
  rimShape.lineTo(iw - ir, id);   rimShape.quadraticCurveTo(iw, id, iw, id - ir);
  rimShape.lineTo(iw, -id + ir);  rimShape.quadraticCurveTo(iw, -id, iw - ir, -id);
  rimShape.lineTo(nx2, -id);
  rimShape.closePath();
  const rimGeo = new THREE.ExtrudeGeometry(rimShape, { depth: 0.28, bevelEnabled: false, curveSegments: 16 });
  rimGeo.rotateX(-Math.PI / 2);
  const podRim = inkPart(rimGeo, PAL.paperWhite, PAL.inkStrong);
  podRim.position.y = 0.12;

  // Integrated Pass-Through Bridge Lugs (left & right open slots — zero spring bars, prints flat!)
  function makeBridgeLug(sideSign) {
    const g = new THREE.Group();
    const armF = inkPart(new THREE.BoxGeometry(0.32, 0.16, 0.12), PAL.paperWhite, PAL.inkStrong);
    armF.position.set(sideSign * 1.18, 0.02,  0.58);
    const armB = inkPart(new THREE.BoxGeometry(0.32, 0.16, 0.12), PAL.paperWhite, PAL.inkStrong);
    armB.position.set(sideSign * 1.18, 0.02, -0.58);
    const bar  = inkPart(new THREE.BoxGeometry(0.11, 0.14, 1.28), PAL.paperWhite, PAL.inkStrong);
    bar.position.set(sideSign * 1.32, 0.01, 0);
    g.add(armF, armB, bar);
    return g;
  }
  const lugL = makeBridgeLug(-1);
  const lugR = makeBridgeLug( 1);
  chassisGroup.add(podBase, podRim, lugL, lugR);

  // 3. Assembled Matte-White PCB Module (built flat on table in Steps 1–4, then angled into pod in Step 5!)
  const pcbAssembly = new THREE.Group();
  pcbAssembly.position.y = podY + 0.125;

  const pcbGroup = new THREE.Group();

  const pcbGeo = new THREE.ExtrudeGeometry(rrect(1.74, 1.48, 0.18), { depth: 0.045, bevelEnabled: false, curveSegments: 14 });
  pcbGeo.rotateX(-Math.PI / 2);
  const pcbBoard = inkPart(pcbGeo, PAL.paperWhite, PAL.inkStrong);

  // Crisp printed silkscreen + copper traces on top of the white PCB
  const silkCanvas = document.createElement('canvas');
  silkCanvas.width = 512; silkCanvas.height = 440;
  const ctx = silkCanvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 512, 440);
  // Corner mounting rings
  [[32, 32], [480, 32], [32, 408], [480, 408]].forEach(([x, y]) => {
    ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI * 2);
    ctx.fillStyle = '#f5f1e8'; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = '#141414'; ctx.stroke();
  });
  // Visible circuit traces: Red (+3V), Amber (Switched), Green (GND)
  ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = 7;
  // +3V CR2032 -> SW1 -> J1
  ctx.strokeStyle = '#c94a38';
  ctx.beginPath(); ctx.moveTo(415, 148); ctx.lineTo(482, 148); ctx.lineTo(482, 224); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(482, 250); ctx.lineTo(482, 272); ctx.lineTo(222, 272); ctx.lineTo(222, 215); ctx.lineTo(175, 215); ctx.stroke();
  // Switched output: J1 -> LED & J2
  ctx.strokeStyle = '#d97706';
  ctx.beginPath(); ctx.moveTo(138, 178); ctx.lineTo(138, 92); ctx.lineTo(104, 92); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(138, 178); ctx.lineTo(196, 178); ctx.lineTo(196, 336); ctx.lineTo(255, 336); ctx.stroke();
  // GND return: LED & J2 -> CR2032 (-)
  ctx.strokeStyle = '#3b8459';
  ctx.beginPath(); ctx.moveTo(86, 62); ctx.lineTo(275, 62); ctx.lineTo(275, 118); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(290, 336); ctx.lineTo(342, 336); ctx.lineTo(342, 224); ctx.stroke();
  // Motor circular silkscreen pad
  ctx.beginPath(); ctx.arc(385, 342, 56, 0, Math.PI * 2);
  ctx.strokeStyle = '#64748b'; ctx.lineWidth = 3; ctx.setLineDash([7, 5]); ctx.stroke(); ctx.setLineDash([]);
  // Silkscreen labels
  ctx.fillStyle = '#141414'; ctx.font = '600 18px "Instrument Sans", sans-serif';
  ctx.fillText('bulb 03 · EXPOSED TECH', 48, 412);
  ctx.font = '700 15px monospace'; ctx.fillStyle = '#4a4945';
  ctx.fillText('3V -> SW -> TILT -> BUZZ', 196, 40);
  ctx.fillStyle = '#c94a38'; ctx.font = '800 16px sans-serif';
  ctx.fillText('J1', 84, 206);
  ctx.fillText('J2', 248, 306);
  ctx.fillText('J3 + -', 52, 146);
  ctx.fillStyle = '#141414';
  ctx.fillText('SW1', 428, 212);

  const silkTex = new THREE.CanvasTexture(silkCanvas);
  silkTex.colorSpace = THREE.SRGBColorSpace;
  const silkPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(1.66, 1.40),
    new THREE.MeshBasicMaterial({ map: silkTex })
  );
  silkPlane.rotation.x = -Math.PI / 2;
  silkPlane.position.y = 0.047;

  // Pre-soldered 3V Coin-Cell Holder Socket (authentic C-shaped circular cradle + curved silver spring clip!)
  const batClip = new THREE.Group();
  batClip.position.set(0.38, 0.045, -0.22);
  // Curved C-shaped plastic cradle wall hugging the -X back half (aStart = 1.48 leaves the full +X diameter wide open so the coin cell slides in with ZERO side-wall collision!)
  const oR = 0.42, iR = 0.37;
  const cShape = new THREE.Shape();
  const aStart = 1.48, aEnd = Math.PI * 2 - 1.48, cSegs = 28;
  for (let i = 0; i <= cSegs; i++) {
    const a = aStart + (aEnd - aStart) * (i / cSegs);
    const px = Math.cos(a) * oR, py = Math.sin(a) * oR;
    if (i === 0) cShape.moveTo(px, py); else cShape.lineTo(px, py);
  }
  for (let i = cSegs; i >= 0; i--) {
    const a = aStart + (aEnd - aStart) * (i / cSegs);
    cShape.lineTo(Math.cos(a) * iR, Math.sin(a) * iR);
  }
  cShape.closePath();
  const cWallGeo = new THREE.ExtrudeGeometry(cShape, { depth: 0.135, bevelEnabled: false });
  cWallGeo.rotateX(-Math.PI / 2);
  const cWall = inkPart(cWallGeo, PAL.darkPart, PAL.inkStrong);
  // Center silver (−) spring contact pad on PCB floor
  const negPad = inkPart(new THREE.BoxGeometry(0.34, 0.014, 0.12), PAL.hwMetal, PAL.inkSoft);
  negPad.position.set(0, 0.007, 0);
  // Curved silver (+) retaining spring clip pivoted at its back hinge so it visibly flexes UP when coin cell pushes in!
  const clipMount = inkPart(new THREE.BoxGeometry(0.05, 0.14, 0.16), PAL.hwMetal, PAL.inkStrong);
  clipMount.position.set(-0.425, 0.07, 0);
  const clipFoot = inkPart(new THREE.BoxGeometry(0.10, 0.02, 0.16), PAL.hwMetal, PAL.inkStrong);
  clipFoot.position.set(-0.46, 0.01, 0);
  const clipSpringPivot = new THREE.Group();
  clipSpringPivot.position.set(-0.425, 0.142, 0);
  const clipArm = inkPart(new THREE.BoxGeometry(0.46, 0.02, 0.14), PAL.hwMetal, PAL.inkStrong);
  clipArm.position.set(0.225, 0, 0);
  const clipTip = inkPart(new THREE.CylinderGeometry(0.055, 0.055, 0.022, 14), PAL.hwMetal, PAL.inkStrong);
  clipTip.position.set(0.445, -0.008, 0);
  clipSpringPivot.add(clipArm, clipTip);
  // Two small top retaining lips on the -X back cradle rim (clear of the +X slide-in path!)
  const ear1 = inkPart(new THREE.BoxGeometry(0.10, 0.02, 0.08), PAL.darkPart, PAL.inkStrong); ear1.position.set(-0.24, 0.135, -0.30); ear1.rotation.y = -0.65;
  const ear2 = inkPart(new THREE.BoxGeometry(0.10, 0.02, 0.08), PAL.darkPart, PAL.inkStrong); ear2.position.set(-0.24, 0.135,  0.30); ear2.rotation.y =  0.65;
  batClip.add(cWall, negPad, clipMount, clipFoot, clipSpringPivot, ear1, ear2);

  // Pre-soldered Side ON/OFF Slide Switch (SW1) mounted on the open side wall of the watch face!
  const sw1Body = inkPart(new THREE.BoxGeometry(0.42, 0.14, 0.16), PAL.darkPart, PAL.inkStrong);
  sw1Body.position.set(0.06, 0.115, 0.80);
  const sw1Slot = inkPart(new THREE.BoxGeometry(0.40, 0.14, 0.06), PAL.darkPart, PAL.inkStrong);
  sw1Slot.position.set(0.06, 0.115, 0.94);
  const sw1Knob = inkPart(new THREE.BoxGeometry(0.18, 0.13, 0.16), PAL.accent, PAL.inkStrong);
  sw1Knob.position.set(0.12, 0.115, 1.03);

  // Pre-soldered J3: 2-Pin Vertical Machined Female Header + 220Ω Resistor (top-left, sits cleanly ON TOP of PCB!)
  const j3Socket = new THREE.Group();
  j3Socket.position.set(-0.56, 0.10, -0.44);
  const j3Body = inkPart(new THREE.BoxGeometry(0.24, 0.11, 0.13), PAL.darkPart, PAL.inkStrong);
  const j3Pin1 = smoothCylinder(0.028, 0.115, PAL.accent, 14); j3Pin1.position.set(-0.055, 0.005, 0);
  const j3Pin2 = smoothCylinder(0.028, 0.115, PAL.accent, 14); j3Pin2.position.set( 0.055, 0.005, 0);
  const res220 = inkPart(new THREE.BoxGeometry(0.11, 0.04, 0.06), PAL.darkPart, PAL.inkStrong);
  res220.position.set(0.20, -0.035, 0);
  j3Socket.add(j3Body, j3Pin1, j3Pin2, res220);

  // Pre-soldered J1: 2-Pin Machined Female Header Socket (sits proudly ON TOP of PCB at y = 0.12, receiving raised tilt switch!)
  const j1Socket = new THREE.Group();
  j1Socket.position.set(-0.46, 0.12, -0.08);
  const j1Body = inkPart(new THREE.BoxGeometry(0.26, 0.15, 0.14), PAL.darkPart, PAL.inkStrong);
  const j1Pin1 = smoothCylinder(0.030, 0.155, PAL.accent, 14); j1Pin1.rotation.x = Math.PI / 2; j1Pin1.position.set(-0.06, 0.03, 0.01);
  const j1Pin2 = smoothCylinder(0.030, 0.155, PAL.accent, 14); j1Pin2.rotation.x = Math.PI / 2; j1Pin2.position.set( 0.06, 0.03, 0.01);
  j1Socket.add(j1Body, j1Pin1, j1Pin2);

  // Pre-soldered J2: 2-Pin Keyed JST 1.25 mm Socket (sits cleanly ON TOP of PCB at y = 0.105!)
  const j2Socket = new THREE.Group();
  j2Socket.position.set(0.04, 0.105, 0.42);
  const j2Body = inkPart(new THREE.BoxGeometry(0.18, 0.12, 0.22), PAL.paperWhite, PAL.inkStrong);
  const j2Inner = inkPart(new THREE.BoxGeometry(0.12, 0.08, 0.14), PAL.accent, PAL.inkStrong);
  j2Inner.position.set(0.03, 0.01, 0);
  j2Socket.add(j2Body, j2Inner);

  pcbGroup.add(pcbBoard, silkPlane, batClip, sw1Body, sw1Slot, sw1Knob, j3Socket, j1Socket, j2Socket);

  // 4. Kid-Plugged Component A: SW-520D Metal-Ball Tilt Switch (clearly ABOVE PCB at y = 0.175, zero sinking!)
  const tiltGroup = new THREE.Group();
  tiltGroup.position.set(-0.46, 0.175, 0.25);
  const tiltCan = smoothCylinder(0.115, 0.44, PAL.metal, 20);
  tiltCan.rotation.x = Math.PI / 2;
  const tiltCap = smoothCylinder(0.12, 0.11, PAL.darkPart, 20);
  tiltCap.rotation.x = Math.PI / 2; tiltCap.position.z = -0.17;
  const lead1 = smoothCylinder(0.016, 0.18, PAL.hwMetal, 10); lead1.rotation.x = Math.PI / 2; lead1.position.set(-0.06, -0.025, -0.29);
  const lead2 = smoothCylinder(0.016, 0.18, PAL.hwMetal, 10); lead2.rotation.x = Math.PI / 2; lead2.position.set( 0.06, -0.025, -0.29);
  tiltGroup.add(tiltCan, tiltCap, lead1, lead2);

  // 5. Kid-Plugged Component B: 10 mm Coin Vibration Motor + 3M Adhesive Pad + Keyed 2-Pin JST Plug (clearly ON TOP of PCB!)
  const motorGroup = new THREE.Group();
  motorGroup.position.set(0.44, 0.115, 0.42);
  const motorPad = smoothCylinder(0.23, 0.022, PAL.paperWhite, 22); motorPad.position.y = -0.056;
  const motorBody = smoothCylinder(0.24, 0.09, PAL.hwMetal, 24);
  const jstPlug = inkPart(new THREE.BoxGeometry(0.13, 0.095, 0.16), PAL.paperWhite, PAL.inkStrong);
  jstPlug.position.set(-0.32, -0.005, 0);
  const mWireR = inkPart(new THREE.BoxGeometry(0.16, 0.024, 0.024), PAL.wirePos, PAL.inkStrong); mWireR.position.set(-0.20, -0.005, -0.035);
  const mWireB = inkPart(new THREE.BoxGeometry(0.16, 0.024, 0.024), PAL.wireSig, PAL.inkStrong); mWireB.position.set(-0.20, -0.005,  0.035);
  motorGroup.add(motorPad, motorBody, jstPlug, mWireR, mWireB);

  // 6. Kid-Plugged Component C: Pluggable 3 mm Red/Yellow Alert LED (plugs vertically into J3 & pokes through clear PET lid!)
  const ledGroup = new THREE.Group();
  ledGroup.position.set(-0.56, 0.185, -0.44);
  const ledLegP = smoothCylinder(0.014, 0.16, PAL.hwMetal, 10); ledLegP.position.set(-0.055, -0.07, 0);
  const ledLegN = smoothCylinder(0.014, 0.13, PAL.hwMetal, 10); ledLegN.position.set( 0.055, -0.055, 0);
  const ledCollar = smoothCylinder(0.095, 0.04, 0xfef08a, 16); ledCollar.position.y = 0.02;
  const ledMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
  const ledCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.13, 18), ledMat);
  ledCyl.position.y = 0.10;
  const ledDome = new THREE.Mesh(new THREE.SphereGeometry(0.08, 18, 12), ledMat);
  ledDome.position.y = 0.165;
  const ledGlow = new THREE.Mesh(
    new THREE.RingGeometry(0.10, 0.28, 24),
    new THREE.MeshBasicMaterial({ color: 0xffd21f, transparent: true, opacity: 0, side: THREE.DoubleSide })
  );
  ledGlow.rotation.x = -Math.PI / 2; ledGlow.position.y = 0.18;
  ledGroup.add(ledLegP, ledLegN, ledCollar, ledCyl, ledDome, ledGlow);

  // 7. Kid-Seated Component D: Shiny Silver 3V Coin Cell (slides horizontally under the flexing silver spring clip!)
  const coinGroup = new THREE.Group();
  coinGroup.position.set(0.38, 0.095, -0.22);
  const coinBody = smoothCylinder(0.355, 0.085, PAL.metal, 28);
  const coinRim  = inkPart(new THREE.TorusGeometry(0.295, 0.011, 8, 28), PAL.hwMetal, PAL.inkSoft);
  coinRim.rotation.x = Math.PI / 2; coinRim.position.y = 0.044;
  coinGroup.add(coinBody, coinRim);

  pcbAssembly.add(pcbGroup, tiltGroup, motorGroup, ledGroup, coinGroup);

  // 8. Crystal-Clear Snap-In OHP/PET Top Faceplate (with circular beacon cutout for pluggable J3 LED!)
  const coverGroup = new THREE.Group();
  coverGroup.position.y = podY + 0.41;
  const covShape = rrect(1.88, 1.62, 0.24);
  const ledBeaconHole = new THREE.Path();
  ledBeaconHole.absarc(-0.56, 0.44, 0.12, 0, Math.PI * 2, true);
  covShape.holes.push(ledBeaconHole);
  const covGeo = new THREE.ExtrudeGeometry(covShape, { depth: 0.035, bevelEnabled: false, curveSegments: 16 });
  covGeo.rotateX(-Math.PI / 2);
  const covMesh = new THREE.Mesh(
    covGeo,
    new THREE.MeshBasicMaterial({ color: 0xeef6ff, transparent: true, opacity: 0.20, side: THREE.DoubleSide, depthWrite: false })
  );
  const covEdges = new THREE.LineSegments(
    new THREE.EdgesGeometry(covGeo, 24),
    new THREE.LineBasicMaterial({ color: PAL.inkStrong, transparent: true, opacity: 0.65 })
  );
  coverGroup.add(covMesh, covEdges);

  // Vibration buzz rings (hidden + depthWrite:false so they never punch invisible slices through the watch case!)
  const buzzRings = [];
  for (let i = 0; i < 3; i++) {
    const r = new THREE.Mesh(
      new THREE.RingGeometry(1.15, 1.22, 36),
      new THREE.MeshBasicMaterial({ color: PAL.accent, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })
    );
    r.rotation.x = -Math.PI / 2;
    r.position.set(0, podY + 0.24, 0);
    r.visible = false;
    buzzRings.push(r);
  }

  root.add(strapGroup, chassisGroup, pcbAssembly, coverGroup, ...buzzRings);

  const traceY = podY + 0.18;
  return {
    group: root,
    strapGroup, setStrapPose, chassisGroup, pcbAssembly, pcbGroup, clipSpringPivot, coinGroup, motorGroup, tiltGroup, ledGroup, coverGroup,
    ledMat, ledGlow, buzzRings,
    podY,
    clickableMesh: covMesh,
    ports: {
      coinPos:  new THREE.Vector3( 0.72, traceY, -0.22),
      swOut:    new THREE.Vector3( 0.78, traceY,  0.14),
      tiltA:    new THREE.Vector3(-0.34, traceY, -0.08),
      tiltB:    new THREE.Vector3(-0.46, traceY, -0.14),
      ledPos:   new THREE.Vector3(-0.56, traceY, -0.44),
      motorPos: new THREE.Vector3( 0.04, traceY,  0.42),
      coinNeg:  new THREE.Vector3( 0.38, traceY,  0.16),
    }
  };
}

/* ============================================================
   #04 AI POWERED CAMERA — BULB EXPOSED-TECH POCKET VISION GADGET
   Matte warm-white 3D-printed shell, recessed cream faceplate,
   stepped precision lens barrel with Bulb-Yellow focus ring,
   top shutter button, smart flash pill & status LED.
   ============================================================ */
export function createAiCamera() {
  const root = new THREE.Group();

  function rrect(w, h, r) {
    const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }

  const bodyY = 1.12;

  // 1. Subtle warm-stone rubberized base foot pad (grounded at y = 0)
  const footGeo = new THREE.ExtrudeGeometry(rrect(1.56, 0.62, 0.14), { depth: 0.08, bevelEnabled: false, curveSegments: 12 });
  footGeo.rotateX(-Math.PI / 2);
  const foot = inkPart(footGeo, PAL.paperGrey, PAL.inkStrong);
  foot.position.set(0, 0, 0);

  // 2. Square-faced matte warm-white 3D-printed camera body (matches Bulb #01/#02/#03 aesthetic!)
  const bodyGeo = new THREE.ExtrudeGeometry(rrect(2.14, 2.14, 0.28), { depth: 0.84, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.035, bevelSegments: 2, curveSegments: 16 });
  bodyGeo.translate(0, 0, -0.42);
  const body = inkPart(bodyGeo, PAL.paperWhite, PAL.inkStrong);
  body.position.set(0, bodyY, 0);

  // 3. Recessed warm-cream square front faceplate + clean rear screen
  const faceGeo = new THREE.ExtrudeGeometry(rrect(1.86, 1.86, 0.20), { depth: 0.04, bevelEnabled: false, curveSegments: 14 });
  const face = inkPart(faceGeo, PAL.mdf, PAL.inkStrong);
  face.position.set(0, bodyY, 0.435);

  const rearScreen = inkPart(new THREE.BoxGeometry(1.42, 1.12, 0.04), PAL.paperGrey, PAL.inkStrong);
  rearScreen.position.set(0, bodyY + 0.10, -0.455);
  const rearBtn1 = smoothCylinder(0.075, 0.04, PAL.paperWhite, 16);
  rearBtn1.rotation.x = Math.PI / 2; rearBtn1.position.set(-0.28, bodyY - 0.68, -0.46);
  const rearBtn2 = smoothCylinder(0.075, 0.04, PAL.paperWhite, 16);
  rearBtn2.rotation.x = Math.PI / 2; rearBtn2.position.set( 0.28, bodyY - 0.68, -0.46);

  // 4. Centered stepped lens barrel (warm-stone outer ring, white trim, soft cool-grey barrel & slate glass)
  const lensGroup = new THREE.Group();
  lensGroup.position.set(0, bodyY - 0.06, 0.47);
  const outerRing = smoothCylinder(0.62, 0.16, PAL.paperGrey, 32);
  outerRing.rotation.x = Math.PI / 2; outerRing.position.z = 0.08;
  const trimRing = smoothCylinder(0.53, 0.06, PAL.paperWhite, 32);
  trimRing.rotation.x = Math.PI / 2; trimRing.position.z = 0.19;
  const innerBarrel = smoothCylinder(0.46, 0.18, 0xb8bcc2, 32);
  innerBarrel.rotation.x = Math.PI / 2; innerBarrel.position.z = 0.27;
  const glassLens = new THREE.Mesh(
    new THREE.CylinderGeometry(0.30, 0.30, 0.04, 28),
    new THREE.MeshLambertMaterial({ color: 0x6b7684 })
  );
  glassLens.rotation.x = Math.PI / 2; glassLens.position.z = 0.35;
  const glint = new THREE.Mesh(
    new THREE.SphereGeometry(0.068, 12, 10),
    new THREE.MeshBasicMaterial({ color: 0xffffff })
  );
  glint.scale.set(1, 1, 0.35);
  glint.position.set(-0.10, 0.10, 0.376);
  lensGroup.add(outerRing, trimRing, innerBarrel, glassLens, glint);

  // 5. Top ON/OFF slide switch (warm-grey track + Bulb-Yellow toggle knob) + subtle side USB-C slot
  const swHousing = inkPart(new THREE.BoxGeometry(0.46, 0.06, 0.18), PAL.paperGrey, PAL.inkStrong);
  swHousing.position.set(-0.56, bodyY + 1.115, 0.02);
  const swTrack = inkPart(new THREE.BoxGeometry(0.34, 0.035, 0.095), 0x8c8982, PAL.inkStrong);
  swTrack.position.set(-0.56, bodyY + 1.15, 0.02);
  const swKnob = inkPart(new THREE.BoxGeometry(0.14, 0.095, 0.125), PAL.accent, PAL.inkStrong);
  swKnob.position.set(-0.48, bodyY + 1.185, 0.02);
  const usbc = inkPart(new THREE.BoxGeometry(0.05, 0.22, 0.10), 0x9ca3af, PAL.inkStrong);
  usbc.position.set(-1.10, bodyY - 0.32, 0);

  // 6. Clean 5 mm LED dome popping neatly out of the top-right bezel (single seamless capsule — zero internal seam!)
  const ledPop = new THREE.Group();
  ledPop.position.set(0.66, bodyY + 0.64, 0.472);
  const ledBezel = smoothCylinder(0.082, 0.032, PAL.paperGrey, 18);
  ledBezel.rotation.x = Math.PI / 2; ledBezel.position.z = 0.016;
  const ledCapGeo = new THREE.CapsuleGeometry(0.056, 0.075, 10, 18);
  ledCapGeo.rotateX(Math.PI / 2);
  const ledRim = new THREE.Mesh(
    ledCapGeo,
    new THREE.MeshBasicMaterial({ color: PAL.inkStrong, side: THREE.BackSide })
  );
  ledRim.scale.setScalar(1.14);
  ledRim.position.z = 0.068;
  const ledBody = new THREE.Mesh(
    ledCapGeo,
    new THREE.MeshLambertMaterial({ color: 0xe53e3e })
  );
  ledBody.position.z = 0.068;
  ledPop.add(ledBezel, ledRim, ledBody);

  // 7. Clean minimal silkscreened "AI · 04" text directly on the cream faceplate (no dark box)
  const bc = document.createElement('canvas'); bc.width = 256; bc.height = 96;
  const bctx = bc.getContext('2d');
  bctx.fillStyle = '#52514d';
  bctx.font = '600 44px "Instrument Sans", sans-serif';
  bctx.textAlign = 'left'; bctx.textBaseline = 'middle';
  bctx.fillText('AI · 04', 12, 48);
  const badgeTex = new THREE.CanvasTexture(bc); badgeTex.colorSpace = THREE.SRGBColorSpace;
  const badge = new THREE.Mesh(
    new THREE.PlaneGeometry(0.54, 0.20),
    new THREE.MeshBasicMaterial({ map: badgeTex, transparent: true })
  );
  badge.position.set(-0.54, bodyY - 0.72, 0.482);

  root.add(foot, body, face, rearScreen, rearBtn1, rearBtn2, lensGroup, swHousing, swTrack, swKnob, usbc, ledPop, badge);
  return { group: root };
}

/* ============================================================
   BULB #01 NEW DESIGN — 6-HOLE MDF BASE, CLEAR ACRYLIC TOP,
   ULTRA-COMPACT 3D-PRINTED MONOBLOCK + DOVETAIL SLIDING DOOR
   ============================================================ */
export function createMdfSwitchBase(w = 3.75, d = 2.50, h = 0.075, r = 0.15) {
  const g = new THREE.Group();
  const board = createMdfBoard(w, d, h, r);
  g.add(board);

  // 6x laser-cut Ø2.5 mm wire-threading holes (X = -0.35, +0.35, +1.575; Z = ±0.75)
  const holeGeo = new THREE.CylinderGeometry(0.036, 0.036, h + 0.008, 14);
  const holeMat = new THREE.MeshBasicMaterial({ color: 0x2a241e });
  [-0.75, 0.75].forEach(z => {
    [-0.35, 0.35, 1.575].forEach(x => {
      const hole = new THREE.Mesh(holeGeo, holeMat);
      hole.position.set(x, 0, z);
      g.add(hole);
    });
  });

  g.userData = board.userData;
  return g;
}

export function createAcrylicBoard(w = 3.75, d = 2.50, h = 0.05, r = 0.15) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -d / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + d - r); s.quadraticCurveTo(x + w, y + d, x + w - r, y + d);
  s.lineTo(x + r, y + d); s.quadraticCurveTo(x, y + d, x, y + d - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  const geo = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 12 });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, -h / 2, 0);

  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({
    color: 0xe6f2fa,
    transparent: true,
    opacity: 0.34,
    depthWrite: false
  });
  const mesh = new THREE.Mesh(geo, mat);
  const edgeMat = new THREE.LineBasicMaterial({ color: PAL.inkStrong, transparent: true, opacity: 0.78 });
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 24), edgeMat);
  g.add(mesh, edges);
  g.userData = { mat, edgeMat, mesh, isShader: false };
  return g;
}

/** One pad wire, threaded as in fab/bulb-01-switch-boards: under the foam, down the end hole, along the back,
    up one middle hole, across the front, down the other, then back and twisted shut. y = 0 is the board's top face. */
export function createSixHoleWireTrack({ zPos = -0.75, leadCol = PAL.wireNeg, exitX = 2.02, tipAt, tipDir } = {}) {
  const g = new THREE.Group();
  const END = 1.575, MID = 0.35, LEAD_R = 0.027, BARE_R = 0.017;
  const BACK = -0.106, TWIST_Y = -0.130, STRIP_X = 0.68, side = Math.sign(zPos);
  const P = (x, y, dz = 0) => new THREE.Vector3(x, y, zPos + dz * side);
  // Straight runs joined by small round bends
  const bentPath = (pts, r) => {
    const out = [pts[0]];
    for (let i = 1; i < pts.length - 1; i++) {
      const a = pts[i - 1], b = pts[i], c = pts[i + 1], k = Math.min(r, a.distanceTo(b) / 2, b.distanceTo(c) / 2);
      const p0 = b.clone().add(a.clone().sub(b).setLength(k)), p1 = b.clone().add(c.clone().sub(b).setLength(k));
      out.push(...new THREE.QuadraticBezierCurve3(p0, b, p1).getPoints(6));
    }
    return [...out, pts[pts.length - 1]];
  };
  const wire = (pts, r, color, segs) => {
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    curve.arcLengthDivisions = 1500;
    const meshes = [[r + 0.009, new THREE.MeshBasicMaterial({ color: PAL.inkStrong, side: THREE.BackSide })], [r, new THREE.MeshBasicMaterial({ color })]]
      .map(([rad, mat]) => new THREE.Mesh(new THREE.TubeGeometry(curve, segs, rad, 10, false), mat));
    const part = new THREE.Group(); part.add(...meshes);
    return { part, length: curve.getLength(), show: k => meshes.forEach(m => m.geometry.setDrawRange(0, Math.round(segs * Math.min(1, Math.max(0, k))) * 60)) };
  };

  const lead = wire(bentPath([P(exitX, 0.026), P(END, 0.026), P(END, BACK), P(STRIP_X + 0.16, BACK), P(STRIP_X, TWIST_Y)], 0.045), LEAD_R, leadCol, 160);
  const twist = [];
  for (let i = 0; i <= 72; i++) { const u = i / 72, a = u * 4.5 * 2 * Math.PI; twist.push(P(0.43 + 0.19 * u, TWIST_Y + 0.036 * Math.sin(a), 0.036 * Math.cos(a))); }
  const bare = wire([
    ...bentPath([P(STRIP_X, TWIST_Y), P(0.43, TWIST_Y), P(MID, BACK + 0.006), P(MID, 0.022), P(-MID, 0.022), P(-MID, BACK + 0.006), P(0.20, BACK + 0.002), P(0.33, TWIST_Y, 0.034)], 0.034),
    ...twist], BARE_R, PAL.copper, 420);

  // Loose end with a jumper tip, which plugs onto the alarm's own lead (tipAt = where the wire enters it)
  const tail = wire([P(exitX, 0.026), P(exitX + 0.05, 0.024), tipAt.clone().addScaledVector(tipDir, -0.05), tipAt.clone().addScaledVector(tipDir, 0.02)], LEAD_R, leadCol, 30).part;
  const tip = createJumperTip();
  tip.position.copy(tipAt);
  tip.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), tipDir);
  g.add(lead.part, bare.part, tail, tip);

  const total = lead.length + bare.length;
  /** 0 = nothing threaded yet, 1 = threaded and twisted shut. */
  g.userData.setThread = t => { lead.show(t * total / lead.length); bare.show((t * total - lead.length) / bare.length); bare.part.visible = t * total > lead.length; };
  return g;
}

export function createMonoblockAlarm({ position = [3.15, 0, 0], rotationY = -Math.PI / 2 } = {}) {
  // Scale: 1 scene unit = 32 mm -> 59.5 x 50.2 x 25.0 mm = 1.86 x 1.57 x 0.78 units
  const S = 1 / 32;
  const W = 59.5 * S;        // 1.86
  const D = 50.2 * S;        // 1.57
  const BRIDGE_D = 21.0 * S; // 0.656 (front control bridge depth, along +Z)
  const TOP_H = 24.2 * S;    // 0.756 (control bridge top; buzzer ring adds 0.8 mm)
  const WALL = 2.0 * S;      // 0.0625

  const group = new THREE.Group();
  group.position.set(...position);
  group.rotation.y = rotationY;

  const toParent = (lx, ly, lz) =>
    new THREE.Vector3(lx, ly, lz)
      .applyAxisAngle(new THREE.Vector3(0, 1, 0), rotationY)
      .add(group.position);

  // Pivot for flipping Monoblock upside-down in Step 6 (underside wiring + sliding door)
  const unitPivot = new THREE.Group();
  group.add(unitPivot);

  const bodyGroup = new THREE.Group();
  unitPivot.add(bodyGroup);

  // Coordinate system inside unitPivot (exact 1:1 mm from bulb-01-slider-monoblock.stl!):
  //   X: -W/2 .. +W/2 (left = buzzer, center = 4 Braun ribs, right = KCD11 switch)
  //   Y: 0 .. TOP_H   (table = 0)
  //   Z: -D/2 .. +D/2 (rear -Z = 9V battery bay, front +Z = Control Bridge)
  const zFront = D / 2;
  const zDiv = D / 2 - BRIDGE_D;
  const zRear = -D / 2;
  const bzX = -W / 2 + 15.5 * S;
  const bzZ = zFront - 10.5 * S;
  const swX = -W / 2 + 47.0 * S;
  const bayD = D - BRIDGE_D;

  // Load the EXACT printed 1:1 mm Monoblock CAD mesh!
  loadStlPart('fab/bulb-01-cradle/bulb-01-slider-monoblock.stl', bodyGroup, {
    fill: PAL.paperWhite,
    edge: PAL.inkStrong,
    edgeAngle: 30,
    transform: (x, y, z) => [(x - 59.5 / 2) * S, z * S, (50.2 / 2 - y) * S]
  });

  // Muted trim around the buzzer bore
  const bzAccentRing = new THREE.Mesh(
    new THREE.RingGeometry(6.2 * S, 8.1 * S, 32),
    new THREE.MeshBasicMaterial({ color: 0x99968e, side: THREE.DoubleSide })
  );
  bzAccentRing.rotation.x = -Math.PI / 2;
  bzAccentRing.position.set(bzX, 25.05 * S, bzZ);
  bodyGroup.add(bzAccentRing);

  // --- 3. Ø12 mm Active Piezo Buzzer (drops into circular bore!) ---
  const buzzerGroup = new THREE.Group();
  const bzCyl = smoothCylinder(6.0 * S, 9.5 * S, PAL.darkPart, 24);
  bzCyl.position.y = 4.75 * S;
  const bzHole = new THREE.Mesh(
    new THREE.CylinderGeometry(1.5 * S, 1.5 * S, 0.02, 14),
    new THREE.MeshBasicMaterial({ color: 0x0e0e0e })
  );
  bzHole.position.y = 9.55 * S;
  const bzPlus = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.01, 0.015),
    new THREE.MeshBasicMaterial({ color: 0xffffff })
  );
  bzPlus.position.set(0.08, 9.55 * S, 0);
  // 2 underside Dupont pins
  [-0.08, 0.08].forEach(px => {
    const pin = inkPart(new THREE.BoxGeometry(0.028, 0.16, 0.028), PAL.metal, PAL.inkStrong);
    pin.position.set(px, -0.08, 0);
    buzzerGroup.add(pin);
  });
  buzzerGroup.add(bzCyl, bzHole, bzPlus);
  const bzRestY = TOP_H - 9.5 * S; // seats on the stop ledge at 14.7 mm
  buzzerGroup.position.set(bzX, bzRestY, bzZ);
  unitPivot.add(buzzerGroup);

  // Sound rings (depthWrite: false!)
  const soundRings = [];
  const bzWorld = toParent(bzX, TOP_H + 0.08, bzZ);
  for (let i = 0; i < 3; i++) {
    const r = new THREE.Mesh(
      new THREE.RingGeometry(0.22, 0.27, 32),
      new THREE.MeshBasicMaterial({ color: PAL.inkStrong, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })
    );
    r.rotation.x = -Math.PI / 2;
    r.position.copy(bzWorld);
    r.visible = false;
    soundRings.push(r);
  }

  // --- 4. KCD11 Rocker Power Switch (clicks into right slot!) ---
  const switchGroup = new THREE.Group();
  const swBezel = inkPart(new THREE.BoxGeometry(10.4 * S, 0.045, 15.0 * S), PAL.darkPart, PAL.inkStrong);
  swBezel.position.y = 0.022;
  const swBody = inkPart(new THREE.BoxGeometry(9.0 * S, 11.5 * S, 13.4 * S), PAL.darkPart, PAL.inkStrong);
  swBody.position.y = -5.75 * S;
  const rockerPivot = new THREE.Group();
  rockerPivot.position.y = 0.04;
  const rocker = inkPart(new THREE.BoxGeometry(6.8 * S, 0.085, 10.6 * S), 0x4d5052, PAL.inkStrong);
  rocker.position.y = 0.03;
  rockerPivot.add(rocker);
  rockerPivot.rotation.x = 0.22; // ON position
  // 2 brass solder lugs underneath
  [-0.08, 0.08].forEach(lz => {
    const lug = inkPart(new THREE.BoxGeometry(0.03, 0.14, 0.06), PAL.copper, PAL.inkStrong);
    lug.position.set(0, -11.5 * S - 0.07, lz);
    switchGroup.add(lug);
  });
  switchGroup.add(swBezel, swBody, rockerPivot);
  switchGroup.position.set(swX, TOP_H, bzZ);
  unitPivot.add(switchGroup);

  // --- 5. 45° Dovetail Sliding Door (EXACT 1:1 mm STL!) ---
  // The door slides in along local +X -> -X and parks 2 mm from the left wall, flush on the right.
  const lidGroup = new THREE.Group();
  loadStlPart('fab/bulb-01-cradle/bulb-01-slider-bottom-door.stl', lidGroup, {
    fill: PAL.paperWhite,
    edge: PAL.inkStrong,
    edgeAngle: 30,
    transform: (x, y, z) => [(x + 2 - 59.5 / 2) * S, z * S, (50.2 / 2 - y) * S]
  });
  unitPivot.add(lidGroup);

  // --- 6. Horizontal 9V Battery + Snap Cap in Rear Bay ---
  const batteryGroup = new THREE.Group();
  const batBody = inkPart(new THREE.BoxGeometry(1.42, 0.52, 0.78), 0xb4b7b8, PAL.inkStrong);
  const batBand = inkPart(new THREE.BoxGeometry(0.26, 0.53, 0.79), 0x79898e, PAL.inkStrong);
  batBand.position.x = 0.58;
  batteryGroup.add(batBody, batBand);
  const batRestPos = new THREE.Vector3(-0.14, WALL + 0.26, zRear + bayD / 2);
  batteryGroup.position.copy(batRestPos);
  unitPivot.add(batteryGroup);

  const snapCapGroup = new THREE.Group();
  const capMesh = inkPart(new THREE.BoxGeometry(0.18, 0.44, 0.68), PAL.darkPart, PAL.inkStrong);
  snapCapGroup.add(capMesh);
  const snapRestPos = new THREE.Vector3(0.66, WALL + 0.26, zRear + bayD / 2);
  snapCapGroup.position.copy(snapRestPos);
  unitPivot.add(snapCapGroup);

  // Holds the wiring loop inside the case (built in projects/burglar-alarm.js)
  const underWires = new THREE.Group();
  unitPivot.add(underWires);

  return {
    group,
    unitPivot,
    bodyGroup,
    buzzerGroup,
    switchGroup,
    rockerPivot,
    lidGroup,
    batteryGroup,
    snapCapGroup,
    underWires,
    soundRings,
    bzRestPos: new THREE.Vector3(bzX, bzRestY, bzZ),
    swRestPos: new THREE.Vector3(swX, TOP_H, bzZ),
    lidRestPos: new THREE.Vector3(0, 0, 0),
    topH: TOP_H + 0.8 * S,
    batRestPos,
    snapRestPos,
    ports: {
      // Centers of the twin front wire ports (X = 28.8 / 36.2 mm, Z = 6.25 mm)
      portA: toParent((28.8 - 59.5 / 2) * S, 6.25 * S, zFront),
      portB: toParent((36.2 - 59.5 / 2) * S, 6.25 * S, zFront),
    }
  };
}

/* ============================================================
   BULB #02 NEW DESIGN — EXACT 1:1 MM PRINTED STL CAD MESHES!
   Telescoping 2-Jaw Saddle + Vertical M8 Elevator with twin-post slider
   Printed colours: Bulb yellow jaws, charcoal screws and slider
   ============================================================ */
export function createWaterAlarmSaddle({ position = [0, 0, 0] } = {}) {
  // Final OST parts, scaled from millimeters. The rim screw sets the assembly datum.
  const S = 1 / 48;

  const group = new THREE.Group();
  group.position.set(...position);

  // The face shader writes its colour straight to the screen, so convert first: these then show as picked.
  const shown = hex => new THREE.Color(hex).convertLinearToSRGB();
  const PRINT = PAL.paperWhite;   // every 3D-printed part: both jaws, the slider and both screws
  const STONE  = PAL.paperGrey;
  const ACCENT = shown(PAL.accent);

  // =========================================================================
  // PART 1: DRY OUTER JAW, centred breadboard bay (EXACT bulb-02-jaw1-v3-centred-board.stl)
  //   Transform: native Y up, with the screw center (Y = 118.3) at scene Y = 8 mm
  // =========================================================================
  const Y0 = 110.3;
  const jaw1Group = new THREE.Group();
  loadStlPart('fab/bulb-02-water-alarm/bulb-02-jaw1-v3-centred-board.stl', jaw1Group, {
    fill: PRINT,
    edge: PAL.inkStrong,
    edgeAngle: 32,
    transform: (x, y, z) => [z * S, (y - Y0) * S, -x * S]
  });

  group.add(jaw1Group);

  // SFM20-B buzzer: Ø23 x 12 mm, ears on the 45° diagonal, centered under the cover's grille
  const buzzerGroup = new THREE.Group();
  const buzBody = smoothCylinder(11.5 * S, 12.0 * S, PAL.darkPart, 28);
  buzBody.rotation.z = Math.PI / 2;
  const buzFace = smoothCylinder(2.4 * S, 0.4 * S, PAL.inkStrong, 16);
  buzFace.rotation.z = Math.PI / 2;
  buzFace.position.x = 6.1 * S;
  for (const side of [-1, 1]) {
    const ear = inkPart(new THREE.BoxGeometry(1.5 * S, 5 * S, 7 * S), PAL.darkPart, PAL.inkStrong);
    ear.position.set(-4.2 * S, side * 10 * S, side * 10 * S);
    ear.rotation.x = -Math.PI / 4;
    buzzerGroup.add(ear);
  }
  buzzerGroup.add(buzBody, buzFace);
  const buzRestPos = new THREE.Vector3(7.8 * S, (92.95 - Y0) * S, 0);
  buzzerGroup.position.copy(buzRestPos);
  group.add(buzzerGroup);

  // XF-25 ultra mini breadboard (20 x 15 x 12 mm). Five rows of five holes, each row joined inside.
  // Only the middle rows are numbered: top to bottom it reads (blank) +, 1, 2, 3, (blank) −.
  const breadboard = new THREE.Group();
  const PITCH = 2.54, ROW = { plus: 2 * PITCH, r1: PITCH, r2: 0, r3: -PITCH, minus: -2 * PITCH };
  const outline = new THREE.Shape();   // the numbered middle sticks out at both ends
  [[-8, 7.5], [8, 7.5], [8, 4.2], [10, 4.2], [10, -4.2], [8, -4.2], [8, -7.5], [-8, -7.5], [-8, -4.2], [-10, -4.2], [-10, 4.2], [-8, 4.2]]
    .reverse().forEach(([u, v], i) => outline[i ? 'lineTo' : 'moveTo'](u * S, v * S));
  outline.closePath();
  const boardGeo = new THREE.ExtrudeGeometry(outline, { depth: 12 * S, bevelEnabled: false });
  boardGeo.applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0)));
  boardGeo.translate(-6 * S, 0, 0);
  breadboard.add(inkPart(boardGeo, ACCENT, PAL.inkStrong));
  const onFace = (geo, mat, x, y, z) => {
    const m = new THREE.Mesh(geo, mat);
    m.rotation.y = Math.PI / 2;
    m.position.set(x * S, y * S, z * S);
    breadboard.add(m);
  };
  const holeGeo = new THREE.CircleGeometry(0.62 * S, 16);
  const holeMat = new THREE.MeshBasicMaterial({ color: PAL.inkStrong });
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) onFace(holeGeo, holeMat, 6.06, i * PITCH, j * PITCH);
  const ridgeGeo = new THREE.PlaneGeometry(12.6 * S, 0.22 * S);
  const ridgeMat = new THREE.MeshBasicMaterial({ color: 0xb08a00 });
  [1.5, -1.5].forEach(k => onFace(ridgeGeo, ridgeMat, 6.05, k * PITCH, 0));
  [['1', ROW.r1], ['2', ROW.r2], ['3', ROW.r3]].forEach(([n, y]) => {
    const c = document.createElement('canvas'), k = c.getContext('2d');
    c.width = c.height = 96;
    k.font = '700 92px "Noto Sans", Arial, sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle';
    k.fillStyle = '#121212'; k.fillText(n, 48, 53);
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    onFace(new THREE.PlaneGeometry(2.4 * S, 2.4 * S), new THREE.MeshBasicMaterial({ map, transparent: true }), 6.08, y, 7.9);
  });
  // BC547: collector in row 2, base in row 3, emitter in the − row, so its flat face looks at the numbers (+Z)
  const dShape = new THREE.Shape();
  dShape.absarc(0, 0, 2.35 * S, Math.PI * 0.18, Math.PI * 0.82, true);
  dShape.closePath();
  const canGeo = new THREE.ExtrudeGeometry(dShape, { depth: 4.4 * S, bevelEnabled: false, curveSegments: 20 });
  canGeo.applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(-1, 0, 0)));
  canGeo.translate(4.4 * S, 0, 0);
  const transistor = new THREE.Group();
  const can = inkPart(canGeo, PAL.darkPart, 0x4a4945);
  can.position.x = 7.2 * S;
  transistor.add(can);
  for (const row of [-1, 0, 1]) {
    const leg = smoothCylinder(0.35 * S, 1.6 * S, PAL.metal, 8);
    leg.rotation.z = Math.PI / 2;
    leg.position.set(6.6 * S, row * 2.54 * S, 0);
    transistor.add(leg);
  }
  transistor.position.set(0, ROW.r3 * S, -PITCH * S);
  // 1 kΩ (brown, black, red, gold) laid slantwise from the + row to row 1
  const resistor = new THREE.Group();
  const resBody = smoothCylinder(1.1 * S, 6 * S, 0xd8b483, 12);
  const resLeg = smoothCylinder(0.3 * S, 10.47 * S, PAL.metal, 8);
  resistor.add(resLeg, resBody);
  [[1.9, 0x7a4526], [0.7, 0x141414], [-0.5, 0xc22f24], [-1.9, 0xd9a520]].forEach(([y, c]) => {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(1.2 * S, 1.2 * S, 0.7 * S, 14), new THREE.MeshBasicMaterial({ color: c }));
    band.position.y = y * S;
    resistor.add(band);
  });
  for (const end of [-1, 1]) {
    const bend = smoothCylinder(0.3 * S, 1.8 * S, PAL.metal, 8);
    bend.rotation.z = Math.PI / 2;
    bend.position.set(-0.9 * S, end * 5.236 * S, 0);
    resistor.add(bend);
  }
  resistor.position.set(7.2 * S, (ROW.plus + ROW.r1) / 2 * S, 0);
  resistor.rotation.x = Math.atan2(4 * PITCH, PITCH);
  breadboard.add(transistor, resistor);
  const boardRestPos = new THREE.Vector3(7.8 * S, (68.2 - Y0) * S, 0);
  breadboard.position.copy(boardRestPos);
  group.add(breadboard);

  // 2 mm clear cover with the 19-hole sound grille (EXACT bulb-02-cover-slider-minimal-test.stl)
  const acrylicCover = new THREE.Group();
  loadStlPart('fab/bulb-02-water-alarm/bulb-02-cover-slider-minimal-test.stl', acrylicCover, {
    fill: 0xe6f2fa,
    edge: PAL.inkStrong,
    edgeAngle: 32,
    opacity: 0.3,
    transform: (x, y, z) => [(20.1 + z) * S, (y + 2.6 - Y0) * S, -x * S]
  });
  const coverRestPos = new THREE.Vector3(0, 0, 0);
  group.add(acrylicCover);

  // Sound rings (depthWrite: false!)
  const soundRings = [];
  for (let i = 0; i < 3; i++) {
    const r = new THREE.Mesh(
      new THREE.RingGeometry(0.24, 0.30, 32),
      new THREE.MeshBasicMaterial({ color: PAL.inkStrong, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })
    );
    r.rotation.x = -Math.PI / 2;
    r.position.set(position[0] + buzRestPos.x, position[1] + buzRestPos.y, position[2]);
    r.visible = false;
    soundRings.push(r);
  }

  // The narrow side of the battery fits the depth of the outer jaw's bay.
  const batteryGroup = new THREE.Group();
  const batLo = inkPart(new THREE.BoxGeometry(17.0 * S, 35.0 * S, 25.2 * S), STONE, PAL.inkStrong);
  batLo.position.y = -5.5 * S;
  const batHi = inkPart(new THREE.BoxGeometry(17.0 * S, 11.5 * S, 25.2 * S), PAL.activeFill, PAL.inkStrong);
  batHi.position.y = 17.75 * S;
  const batCap = inkPart(new THREE.BoxGeometry(13.8 * S, 3.6 * S, 23.5 * S), PAL.darkPart, PAL.inkStrong);
  batCap.position.y = 25.3 * S;
  const batteryBody = new THREE.Group();   // the clip and its leads can sit in the bay without the battery
  batteryBody.add(batLo, batHi);
  batteryGroup.add(batteryBody, batCap);
  const batRestPos = new THREE.Vector3(10.5 * S, (27.0 - Y0) * S, 0);
  batteryGroup.position.copy(batRestPos);
  group.add(batteryGroup);

  // =========================================================================
  // PART 2: WET INNER JAW with two Ø2.8 mm wire guides (EXACT bulb-02-jaw2-smooth-guides-2p8.stl)
  //   Transform: (x, y, z) -> ((y - 36) * S, (13.4 - z) * S, (44 - x) * S)  [det = +1]
  //   Aligns the U-collar axis with the rim screw at scene Y = 8 mm.
  // =========================================================================
  const jaw2Group = new THREE.Group();
  loadStlPart('fab/bulb-02-water-alarm/bulb-02-jaw2-smooth-guides-2p8.stl', jaw2Group, {
    fill: PRINT,
    edge: PAL.inkStrong,
    edgeAngle: 30,
    transform: (x, y, z) => [(y - 36) * S, (13.4 - z) * S, (44 - x) * S]
  });

  // =========================================================================
  // PART 3: HORIZONTAL CAPTIVE BRAUN M10 RIM SCREW (EXACT bulb-02-braun-rim-screw-long.stl)
  //   Transform: (x, y, z) -> ((-17.9 + z) * S, y * S, -x * S)  [det = +1]
  // =========================================================================
  const rimScrewGroup = new THREE.Group();
  loadStlPart('fab/bulb-02-water-alarm/bulb-02-braun-rim-screw-long.stl', rimScrewGroup, {
    fill: PRINT,
    edge: 0x4a4945,
    edgeAngle: 38,
    transform: (x, y, z) => [(-17.9 + z) * S, y * S, -x * S]
  });
  const rimDot = smoothCylinder(3.0 * S, 0.8 * S, ACCENT, 16);
  rimDot.rotation.z = Math.PI / 2;
  rimDot.position.x = -18.2 * S;
  rimScrewGroup.add(rimDot);
  rimScrewGroup.position.set(0, 8.0 * S, 0);
  jaw2Group.add(rimScrewGroup);

  // =========================================================================
  // PART 4: SLIM V2.2 VERTICAL M8 LEADSCREW ELEVATOR (EXACT bulb-02-v2-m8-leadscrew.stl)
  //   INVERTED so the Ø15 mm Braun dial sits cleanly at the BOTTOM (-91.5..-86.5 mm)
  //   and the top journal snaps into the top C-clip bearing (-7.0..+0.1 mm) — ZERO rim-screw clash!
  //   Transform: (x, y, z) -> (y * S, (-91.5 + z) * S, x * S)  [det = +1]
  // =========================================================================
  const elevAssembly = new THREE.Group();
  const elevScrewGroup = new THREE.Group();
  loadStlPart('fab/bulb-02-water-alarm/bulb-02-v2-m8-leadscrew.stl', elevScrewGroup, {
    fill: PRINT,
    edge: 0x4a4945,
    edgeAngle: 42,
    transform: (x, y, z) => [y * S, (-91.5 + z) * S, x * S]
  });
  const elevDot = smoothCylinder(2.5 * S, 0.8 * S, ACCENT, 14);
  elevDot.position.y = -91.8 * S;
  elevScrewGroup.add(elevDot);
  elevScrewGroup.position.set(-8.2 * S, 0, 0);
  elevAssembly.add(elevScrewGroup);

  // =========================================================================
  // PART 5: TWIN-POST WATER LEVEL SLIDER (EXACT bulb-02-twin-post-carriage.stl)
  //   Printed upside down, so it is turned over here: the two winding posts hang below the body.
  //   Transform: (x, y, z) -> ((y - 7.8) * S, (4.25 - z) * S, (7.8 - x) * S)  [det = +1]
  // =========================================================================
  const carriageGroup = new THREE.Group();
  loadStlPart('fab/bulb-02-water-alarm/bulb-02-twin-post-carriage.stl', carriageGroup, {
    fill: PRINT,
    edge: 0x4a4945,
    edgeAngle: 36,
    transform: (x, y, z) => [(y - 7.8) * S, (4.25 - z) * S, (7.8 - x) * S]
  });

  // Bare copper wound round each post: these two coils are what the water touches
  const POST_X = -5.45, POST_Z = 5.4, COIL_R = 2.2, COIL_TOP = -5.9, COIL_END = -10.9, COIL_TURNS = 4.5;
  class CoilCurve extends THREE.Curve {
    constructor(side) { super(); this.side = side; }
    getPoint(t, out = new THREE.Vector3()) {
      const a = Math.PI / 4 + t * COIL_TURNS * 2 * Math.PI;
      return out.set((POST_X - COIL_R * Math.cos(a)) * S, (COIL_TOP + (COIL_END - COIL_TOP) * t) * S, (POST_Z + COIL_R * Math.sin(a)) * S * this.side);
    }
  }
  const probeTipsGroup = new THREE.Group();
  const coils = [];
  [-1, 1].forEach(side => {
    const curve = new CoilCurve(side);
    [[0.52, new THREE.MeshBasicMaterial({ color: PAL.inkStrong, side: THREE.BackSide })],
     [0.38, new THREE.MeshBasicMaterial({ color: PAL.copper })]].forEach(([rad, mat]) => {
      const coil = new THREE.Mesh(new THREE.TubeGeometry(curve, 160, rad * S, 8, false), mat);
      coils.push(coil);
      probeTipsGroup.add(coil);
    });
  });
  // 0 = bare posts, 1 = fully wound
  const setWinding = (amount) => coils.forEach(c =>
    c.geometry.setDrawRange(0, Math.round(160 * Math.min(1, Math.max(0, amount))) * 8 * 6));
  carriageGroup.add(probeTipsGroup);
  carriageGroup.position.set(-8.2 * S, -34.0 * S, 0);
  elevAssembly.add(carriageGroup);

  // Wiring, by breadboard row (no LED). Red and black power leads use the blank outer rows.
  //   + row: 9V +, buzzer +, resistor · row 1: resistor, probe 1 · row 2: collector, buzzer − · row 3: base, probe 2 · − row: emitter, 9V −
  // All runs pass through the printed divider slots.
  const BLACK = 0x121212;
  const tube = color => {
    const hull = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: color === BLACK ? 0xa9a69e : PAL.inkStrong, side: THREE.BackSide }));   // a light outline keeps black wires visible on dark parts
    const core = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color }));
    const g = new THREE.Group();
    g.add(hull, core);
    return { group: g, hull, core, curve: null };
  };
  const bend = (w, pts, segs) => {
    w.curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    [[w.hull, 1.05], [w.core, 0.75]].forEach(([m, rad]) => {
      m.geometry.dispose();
      m.geometry = new THREE.TubeGeometry(w.curve, segs, rad * S, 8, false);
    });
  };
  const V3 = ([x, y, z]) => new THREE.Vector3(x * S, y * S, z * S);

  const innerWiresGroup = new THREE.Group();
  // In the order the current flows; each end stays on its part when that part is pulled out
  const innerWires = [
    { from: 'battery', to: 'board', color: PAL.wirePos,
      pts: [[11, -56.6, -5], [13, -53.8, -5], [15, -51.2, -4.9], [16.3, -48.5, -7], [16.3, -44, -8.9], [16, -39.5, -8.6], [15.2, -37.3, -6.6], [13.6, -37.02, -5.08]] },
    { from: 'board', to: 'buzzer', color: PAL.wirePos,
      pts: [[13.6, -37.02, -2.54], [15.4, -36, -2.9], [14.5, -33, -3.9], [10.5, -30.6, -4.2], [6, -28.4, -4]] },
    { from: 'buzzer', to: 'board', color: BLACK,
      pts: [[6, -28.4, -1.6], [10.5, -30.6, -1.5], [15, -33, -1.4], [17.6, -36.3, -2.6], [17.4, -39.6, -5], [15.6, -41.7, -5.6], [13.6, -42.1, -5.08]] },
    { from: 'board', to: 'battery', color: BLACK,
      pts: [[13.6, -47.18, 2.54], [15.6, -48, 2.4], [15.5, -51.2, 1.6], [13, -53.8, 1.2], [11, -56.6, 1]] },
  ].map(d => {
    const w = { ...tube(d.color), ...d };
    innerWiresGroup.add(w.group);
    return w;
  });
  group.add(innerWiresGroup);

  // 2 probe leads: from the breadboard, out at the cover's top edge, over the closed roof,
  // down through the inner jaw's two wire guides and onto the slider's posts.
  const sensorWiresGroup = new THREE.Group();
  const sensorWires = [[-1, PAL.wireSig], [1, PAL.wireNeg]].map(([side, color]) => {
    const w = { side, ...tube(color) };
    sensorWiresGroup.add(w.group);
    return w;
  });
  let wireKey = '', innerKey = '';
  // Call after the parts have been placed: every wire is redrawn to reach its parts
  const syncWires = () => {
    const off = {
      board: breadboard.position.clone().sub(boardRestPos),
      battery: batteryGroup.position.clone().sub(batRestPos),
      buzzer: buzzerGroup.position.clone().sub(buzRestPos),
    };
    const near = v => v.toArray().map(n => (n / S).toFixed(1)).join();
    const ik = `${near(off.board)}|${near(off.battery)}|${near(off.buzzer)}`;
    if (ik !== innerKey) {
      innerKey = ik;
      innerWires.forEach(w => bend(w, w.pts.map((p, i) =>
        V3(p).add(off[w.from].clone().lerp(off[w.to], i / (w.pts.length - 1)))), 48));
    }
    const jx = jaw2Group.position.x / S;
    const cy = carriageGroup.position.y / S;
    const key = `${jx.toFixed(2)}|${cy.toFixed(2)}|${near(off.board)}`;
    if (key === wireKey) return;
    wireKey = key;
    sensorWires.forEach(w => {
      const start = w.side > 0
        ? [[13.6, -39.56, 2.54], [16.6, -39.2, 3.4], [17.4, -36.8, 4.4], [16.8, -33, 4.6], [17, -29.5, 9]]
        : [[13.6, -44.64, 2.54], [16.8, -43.6, 2.4], [18.4, -40.5, 1.6], [18.4, -36.5, 1], [18.3, -33, 0.6], [17.6, -29.5, -6]];
      const cx = jx - 8.2;
      bend(w, [
        ...start.map((p, i) => V3(p).addScaledVector(off.board, 1 - i / start.length)),
        ...[[16.5, -22, 14.2], [18.6, -3, 14.6], [23.2, 1.5, 14.6], [23.2, 15, 14.6], [18, 18.7, 14.6],
          [2, 18.7, 14.6], [jx - 5, 17.2, 13.8], [jx - 14, 11.5, 13], [jx - 15.8, 2, 12.4], [jx - 15.8, -5.2, 10.65], [jx - 15.8, -13.2, 10.65],
          [cx - 7.7, cy - 2, 10.2], [cx - 7.7, cy - 4.6, 9.1],
          [cx + POST_X - COIL_R * Math.SQRT1_2, cy + COIL_TOP, POST_Z + COIL_R * Math.SQRT1_2]
        ].map(([x, y, z]) => V3([x, y, z * w.side]))
      ], 160);
    });
  };
  jaw2Group.add(elevAssembly);
  group.add(sensorWiresGroup);

  // Default clamped position on rim (12 mm rim gap -> X = -12 * S)
  jaw2Group.position.x = -12.0 * S;
  group.add(jaw2Group);

  const setJawGap = (gapUnits) => {
    jaw2Group.position.x = -Math.max(0.06, gapUnits);
  };

  const setCarriageDepth = (depth01) => {
    // depth01: 0 = top (Y = -13 mm), 1 = deep (Y = -53 mm): 40 mm of travel, posts clear of the bottom bearing
    const cy = (-13.0 - depth01 * 40.0) * S;
    carriageGroup.position.y = cy;
    elevScrewGroup.rotation.y = depth01 * Math.PI * 6;
  };

  setCarriageDepth(0.45);
  syncWires();

  return {
    group,
    jaw1Group,
    jaw2Group,
    rimScrewGroup,
    elevAssembly,
    elevScrewGroup,
    carriageGroup,
    probeTipsGroup,
    sensorWiresGroup,
    sensorWires,
    innerWiresGroup,
    innerWires,
    syncWires,
    transistor,
    resistor,
    batteryBody,
    setWinding,
    probeTipY: COIL_END * S,
    buzzerGroup,
    breadboard,
    boardRestPos,
    acrylicCover,
    coverRestPos,
    batteryGroup,
    soundRings,
    buzRestPos,
    batRestPos,
    setJawGap,
    setCarriageDepth
  };
}

/* ============================================================
   SHARED MONOCHROME LINE-ART ICONS FOR "YOU NEED" TABLES
   ============================================================ */
export const ICONS = {
  board:     `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#121212" stroke-width="1.8" stroke-linejoin="round"><polygon points="2 12 12 7 22 12 12 17 2 12" fill="#f5f4f0"/></svg>`,
  acrylic:   `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#121212" stroke-width="1.8" stroke-linejoin="round"><polygon points="2 12 12 7 22 12 12 17 2 12" fill="#e6f2fa" fill-opacity="0.7"/><line x1="9" y1="10.5" x2="15" y2="13.5" stroke="#dc955b" stroke-width="2.2"/></svg>`,
  dock:      `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#121212" stroke-width="1.8" stroke-linejoin="round"><rect x="4" y="5" width="16" height="14" rx="2" fill="#f5f4f0"/><rect x="7" y="8" width="4" height="4" rx="0.5" fill="#fff"/><circle cx="15" cy="14" r="2.2" fill="#fff"/></svg>`,
  monoblock: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#121212" stroke-width="1.8" stroke-linejoin="round"><rect x="3" y="6" width="18" height="12" rx="3" fill="#ffffff"/><circle cx="8" cy="12" r="2.5" fill="#ffd21f"/><rect x="15" y="9.5" width="3.2" height="5" rx="0.8" fill="#c94a38"/></svg>`,
  switch:    `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#121212" stroke-width="1.8" stroke-linejoin="round"><rect x="6" y="4" width="12" height="16" rx="2" fill="#2e2e2c"/><rect x="8.5" y="6.5" width="7" height="11" rx="1" fill="#c94a38"/></svg>`,
  lid:       `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#121212" stroke-width="1.8" stroke-linejoin="round"><rect x="4" y="9" width="16" height="6" rx="1.5" fill="#ffffff"/><line x1="8" y1="9" x2="8" y2="6.5"/><line x1="16" y1="9" x2="16" y2="6.5"/></svg>`,
  screw:     `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#121212" stroke-width="1.8" stroke-linejoin="round"><circle cx="12" cy="7" r="4" fill="#2e2e2c"/><rect x="10" y="11" width="4" height="9" rx="1" fill="#f5f4f0"/><line x1="10" y1="14" x2="14" y2="14"/><line x1="10" y1="17" x2="14" y2="17"/></svg>`,
  copper:    `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#121212" stroke-width="1.8"><rect x="3" y="8" width="18" height="8" rx="1.5" fill="#f5f4f0"/><line x1="7" y1="8" x2="7" y2="16"/><line x1="17" y1="8" x2="17" y2="16"/></svg>`,
  wire:      `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#121212" stroke-width="1.9" stroke-linecap="round"><path d="M3 16c4-9 8 5 12-4 2-4 4-3 6-4"/></svg>`,
  foam:      `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#121212" stroke-width="1.8"><rect x="4" y="6" width="16" height="12" rx="1.5" fill="#fff"/><line x1="4" y1="10" x2="20" y2="10"/></svg>`,
  bat:       `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#121212" stroke-width="1.8"><rect x="6" y="6" width="12" height="15" rx="1.5" fill="#fff"/><line x1="6" y1="10" x2="18" y2="10"/><path d="M9 6V4m6 2V4"/></svg>`,
  buz:       `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#121212" stroke-width="1.8"><circle cx="12" cy="12" r="7" fill="#fff"/><circle cx="12" cy="12" r="2.2" fill="#121212"/></svg>`,
  clamp:     `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#121212" stroke-width="1.8" stroke-linejoin="round"><path d="M5 7h12v11h-3v-7H9v6H6V7Z" fill="#ffd21f"/></svg>`,
  probe:     `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#121212" stroke-width="1.9" stroke-linecap="round"><line x1="9" y1="4" x2="9" y2="20"/><line x1="15" y1="4" x2="15" y2="20"/></svg>`,
  bucket:    `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#121212" stroke-width="1.8" stroke-linejoin="round"><path d="M5 6h14l-1.5 13h-11L5 6Z" fill="#f5f4f0"/><path d="M6.2 12h11.6" stroke="#2563eb"/></svg>`,
  strap:     `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#121212" stroke-width="1.8"><rect x="7" y="3" width="10" height="18" rx="3" fill="#f5f1e8"/><rect x="6" y="8" width="12" height="8" rx="2" fill="#ffffff"/></svg>`,
  coin:      `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#121212" stroke-width="1.8"><circle cx="12" cy="12" r="7.5" fill="#eceef0"/><path d="M12 9v6M9 12h6" stroke-width="1.6"/></svg>`,
  tilt:      `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#121212" stroke-width="1.8"><g transform="rotate(-28 12 12)"><rect x="5" y="9" width="14" height="6" rx="3" fill="#fff"/><circle cx="15" cy="12" r="1.8" fill="#ffd21f"/></g></svg>`,
  motor:     `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#121212" stroke-width="1.8"><circle cx="12" cy="12" r="6" fill="#eceef0"/><path d="M3 9c-1 2-1 4 0 6M21 9c1 2 1 4 0 6" stroke-linecap="round"/></svg>`,
  mat:       `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#121212" stroke-width="1.8"><rect x="3" y="6" width="18" height="12" rx="1.5" fill="#fff"/><line x1="7" y1="12" x2="17" y2="12"/></svg>`
};
