/* The boy in the yellow hoodie, shown in the Burglar Alarm and Smart Band test steps.
   Joints match what the stepping and wrist-raising animations expect. */
import * as THREE from 'three';

const HIP = 1.32;            // floor is y = 0
const HEAD_R = 0.355;
const INK = 0x1b1a19;

const VERT = `
uniform float uGrow; varying vec3 vN;
void main(){ vN = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position + normal * uGrow, 1.0); }`;
const FRAG = `
uniform vec3 uColor; uniform vec3 uShade; varying vec3 vN;
void main(){ float d = dot(normalize(vN), normalize(vec3(0.35, 0.9, 0.75)));
  gl_FragColor = vec4(mix(uShade, uColor, smoothstep(0.02, 0.12, d)), 1.0); }`;
const LINE = `uniform vec3 uColor; void main(){ gl_FragColor = vec4(uColor, 1.0); }`;
const rgb = hex => new THREE.Color(hex).convertLinearToSRGB(); // shader writes display colours directly

function fillMat(hex, side = THREE.FrontSide) {
  const c = rgb(hex), s = c.clone().multiply(new THREE.Color().setRGB(0.80, 0.76, 0.78));
  return new THREE.ShaderMaterial({ uniforms: { uGrow: { value: 0 }, uColor: { value: c }, uShade: { value: s } }, vertexShader: VERT, fragmentShader: FRAG, side });
}
const lineMats = new Map();
function lineMat(w) {
  if (!lineMats.has(w)) lineMats.set(w, new THREE.ShaderMaterial({ uniforms: { uGrow: { value: w }, uColor: { value: rgb(INK) } }, vertexShader: VERT, fragmentShader: LINE, side: THREE.BackSide }));
  return lineMats.get(w);
}
/** Smooth shape with an even ink outline (0 = no outline). */
function soft(geo, hex, w = 0.011) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(geo, fillMat(hex)));
  if (w) g.add(new THREE.Mesh(geo, lineMat(w)));
  return g;
}
const at = (o, x, y, z) => { o.position.set(x, y, z); return o; };
const ball = (r, hex, w, sx = 1, sy = 1, sz = 1) => {
  const geo = new THREE.SphereGeometry(r, 28, 20); geo.scale(sx, sy, sz); geo.computeVertexNormals();
  return soft(geo, hex, w);
};
/** Rounded tube of changing width: rows of [radius, y], bottom to top. */
function turned(rows, hex, { sz = 1, w, phi } = {}) {
  const curve = new THREE.SplineCurve(rows.map(([r, y]) => new THREE.Vector2(r, y)));
  const pts = curve.getPoints(48).map(p => new THREE.Vector2(Math.max(0.0005, p.x), p.y));
  const geo = phi ? new THREE.LatheGeometry(pts, 24, phi[0], phi[1]) : new THREE.LatheGeometry(pts, 40);
  geo.scale(1, 1, sz);
  return soft(geo, hex, w);
}
/** Tapered strand along a curve: hair locks, brows, smiles, seams. */
function strand(points, r, hex, { w = 0, tip = 0.12, root = 0.6, flat = 1 } = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  const N = 28, M = 12, geo = new THREE.TubeGeometry(curve, N, r, M, false), pos = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i <= N; i++) {
    const t = i / N, c = curve.getPointAt(t);
    const k = t < 0.35 ? root + (1 - root) * Math.sin((t / 0.35) * Math.PI / 2) : tip + (1 - tip) * Math.cos(((t - 0.35) / 0.65) * Math.PI / 2);
    for (let j = 0; j <= M; j++) {
      const n = i * (M + 1) + j; v.fromBufferAttribute(pos, n).sub(c).multiplyScalar(k); v.z *= flat; v.add(c);
      pos.setXYZ(n, v.x, v.y, v.z);
    }
  }
  geo.computeVertexNormals();
  return soft(geo, hex, w);
}

/* ---------- head ---------- */
function headShape(v) { // unit direction -> head surface, with a soft chin
  const down = Math.max(0, -v.y);
  const k = 1 - 0.15 * Math.pow(down, 2.0);
  return v.set(v.x * HEAD_R * 0.93 * k, v.y * HEAD_R * 1.06, v.z * HEAD_R * 0.95 * (1 - 0.10 * down));
}
function headGeometry(grow = () => 1) {
  const geo = new THREE.SphereGeometry(1, 180, 130), pos = geo.attributes.position, v = new THREE.Vector3(), d = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    d.fromBufferAttribute(pos, i).normalize(); headShape(v.copy(d)).multiplyScalar(grow(d));
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}
const face = (x, y, lift = 0) => { // point on the front of the face
  const ny = y / (HEAD_R * 1.06), dn = Math.max(0, -ny), k = 1 - 0.15 * Math.pow(dn, 2.0), nx = x / (HEAD_R * 0.93 * k);
  return [x, y, Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)) * HEAD_R * 0.95 * (1 - 0.10 * dn) + lift];
};
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Hair as a shell that sinks into the head below the hairline. */
const scalp = (hex, line, thick = 0.10) => soft(headGeometry(d => 0.94 + (0.06 + thick) * smooth(-0.05, 0.05, d.y - line(d))), hex, 0.010);

function makeHead(o) {
  const g = new THREE.Group();
  g.position.y = HIP + 1.46;
  g.add(at(turned([[0.088, -0.16], [0.082, 0], [0.088, 0.16]], o.skin, { w: 0.010 }), 0, -0.37, -0.02));
  g.add(soft(headGeometry(), o.skin, 0.011));
  for (const s of [-1, 1]) {
    g.add(at(ball(0.062, o.skin, 0.010, 0.55, 1.1, 0.85), s * HEAD_R * 0.92, -0.045, -0.01));
    // eyes: dark oval with a small light, sitting flush on the face
    const eye = new THREE.Group(); eye.position.set(...face(s * 0.122, -0.035, -0.003)); eye.rotation.y = s * 0.34;
    const e = new THREE.SphereGeometry(1, 20, 16);
    const dark = new THREE.Mesh(e, new THREE.MeshBasicMaterial({ color: INK })); dark.scale.set(0.036, 0.050, 0.012);
    const light = new THREE.Mesh(e, new THREE.MeshBasicMaterial({ color: 0xffffff })); light.scale.set(0.0125, 0.015, 0.006); light.position.set(0.011, 0.018, 0.011);
    eye.add(dark, light);
    g.add(eye);
    const b = o.brow ?? 0.0125;
    g.add(strand([face(s * 0.078, 0.083, 0.004), face(s * 0.128, 0.098, 0.004), face(s * 0.186, 0.070, 0.004)], b, o.hair, { tip: 0.35, flat: 0.6 }));
    const blush = new THREE.Mesh(e, new THREE.MeshBasicMaterial({ color: o.blush, transparent: true, opacity: 0.55, depthWrite: false }));
    blush.scale.set(0.043, 0.026, 0.006); blush.position.set(...face(s * 0.185, -0.115, 0.007)); blush.rotation.y = s * 0.60; g.add(blush);
  }
  g.add(at(ball(0.026, o.nose, 0, 0.95, 0.8, 0.8), ...face(0, -0.088, 0.004)));
  g.add(strand([face(-0.078, -0.150, 0.003), face(-0.040, -0.184, 0.003), face(0.040, -0.184, 0.003), face(0.078, -0.150, 0.003)], 0.0085, 0x5a2a22, { tip: 0.5, flat: 0.6 }));
  o.hairstyle(g, o.hair);
  return g;
}

/* ---------- hair ---------- */
const HAIR = {
  swept(g, c) { // short sides, volume swept to one side
    g.add(scalp(c, d => d.z > 0 ? 0.34 + 0.12 * d.x - 0.50 * smooth(0.62, 0.95, Math.abs(d.x)) : 0.05 - 0.60 * smooth(0, 0.75, -d.z), 0.09));
    const L = [[-0.20, 0.27], [-0.12, 0.30], [-0.03, 0.32], [0.06, 0.32], [0.14, 0.30]];
    L.forEach(([x, y], i) => g.add(strand([[x - 0.06, y - 0.02, 0.06], [x - 0.01, y + 0.075 - i * 0.004, 0.19], [x + 0.10, y + 0.035 - i * 0.012, 0.295 - i * 0.012], [x + 0.17, y - 0.075 - i * 0.012, 0.285 - i * 0.035]], 0.082, c, { w: 0.009, root: 0.5 })));
  },
};

/* ---------- body ---------- */
const TORSO = [[0.001, 0.0], [0.27, 0.0], [0.318, 0.05], [0.315, 0.25], [0.325, 0.55], [0.348, 0.80], [0.325, 0.93], [0.215, 1.045], [0.10, 1.10], [0.001, 1.10]];
const DEPTH = 0.70;
const torsoR = y => { for (let i = 1; i < TORSO.length; i++) if (y <= TORSO[i][1]) { const [r0, y0] = TORSO[i - 1], [r1, y1] = TORSO[i]; return r0 + (r1 - r0) * (y - y0) / ((y1 - y0) || 1); } return 0.1; };
const onTorso = (a, y, lift = 0.004) => { const r = torsoR(y) + lift; return [Math.sin(a) * r, y, Math.cos(a) * r * DEPTH + lift]; };
const seam = (pts, r = 0.0065, hex = INK) => strand(pts, r, hex, { tip: 0.7, root: 0.8 });

const TOP = {
  hoodie(g, o) {
    g.add(turned(TORSO, o.top, { sz: DEPTH }));
    g.add(turned([[0.300, 0], [0.330, 0.02], [0.333, 0.06], [0.322, 0.105]], o.topDark, { sz: DEPTH, w: 0.009 }));
    g.add(seam([onTorso(-0.62, 0.15), onTorso(-0.60, 0.24), onTorso(-0.40, 0.39)]), seam([onTorso(0.62, 0.15), onTorso(0.60, 0.24), onTorso(0.40, 0.39)]));
    g.add(seam([-0.40, -0.2, 0, 0.2, 0.40].map(a => onTorso(a, 0.39, 0.006))));
    const hood = new THREE.TorusGeometry(0.175, 0.075, 18, 40), p = hood.attributes.position;
    for (let i = 0; i < p.count; i++) { const back = smooth(-0.05, 0.22, p.getY(i)); p.setXYZ(i, p.getX(i) * (1 + 0.16 * back), p.getY(i) * (1 + 0.22 * back), p.getZ(i) * (1 + 0.55 * back)); }
    hood.computeVertexNormals();
    const h = soft(hood, o.top, 0.011); h.rotation.x = -Math.PI / 2 + 0.20; g.add(at(h, 0, 1.075, -0.015));
    for (const s of [-1, 1]) {
      g.add(strand([[s * 0.062, 1.02, 0.205], [s * 0.070, 0.92, 0.255], [s * 0.066, 0.80 - (s > 0 ? 0.03 : 0), 0.248]], 0.0125, o.cord, { w: 0.006, tip: 0.9, root: 0.9 }));
    }
  },
};

function makeArm(s, o) {
  const shoulder = new THREE.Group(); shoulder.position.set(s * 0.362, HIP + 0.865, 0); shoulder.rotation.z = s * 0.10;
  shoulder.add(ball(0.112, o.top, 0.011));
  shoulder.add(turned([[0.092, -0.52], [0.098, -0.35], [0.108, -0.12], [0.112, 0]], o.top));
  const elbowPivot = new THREE.Group(); elbowPivot.position.y = -0.52;
  const forearm = new THREE.Group();
  elbowPivot.add(ball(0.093, o.top, 0.011), forearm);
  forearm.add(turned([[0.080, -0.385], [0.087, -0.30], [0.091, -0.12], [0.092, 0]], o.top));
  forearm.add(turned([[0.070, -0.425], [0.083, -0.415], [0.085, -0.385], [0.080, -0.355]], o.topDark, { w: 0.009 }));
  forearm.add(turned([[0.050, -0.60], [0.056, -0.55], [0.060, -0.48], [0.062, -0.40]], o.skin, { w: 0.009 }));
  const hand = new THREE.Group(); hand.position.y = -0.585; forearm.add(hand);
  hand.add(at(ball(0.070, o.skin, 0.009, 0.62, 1.05, 0.98), 0, -0.055, 0));
  [[0.044, -0.100, 0.052, 0.12], [0.016, -0.108, 0.060, 0.16], [-0.013, -0.106, 0.054, 0.20], [-0.040, -0.096, 0.042, 0.25]].forEach(([z, y, len, curl]) => {
    const f = new THREE.Group(); f.position.set(0, y, z); f.rotation.z = -s * curl;
    f.add(at(soft(new THREE.CapsuleGeometry(0.0175, len, 8, 14), o.skin, 0.0045), 0, -len / 2, 0)); hand.add(f);
  });
  const th = new THREE.Group(); th.position.set(-s * 0.012, -0.045, 0.055); th.rotation.set(-0.55, 0, -s * 0.2);
  th.add(at(soft(new THREE.CapsuleGeometry(0.0195, 0.048, 8, 14), o.skin, 0.007), 0, -0.030, 0)); hand.add(th);
  const wristMount = new THREE.Group(); wristMount.position.y = -0.50; forearm.add(wristMount);
  shoulder.add(elbowPivot);
  return { shoulder, elbowPivot, wristMount };
}

function makeLeg(s, o) {
  const hip = new THREE.Group(); hip.position.set(s * 0.150, HIP, 0);
  hip.add(ball(0.158, o.pants, 0.011, 1, 0.9, 1));
  hip.add(turned([[0.098, -1.09], [0.108, -0.95], [0.118, -0.62], [0.142, -0.25], [0.156, 0]], o.pants));
  hip.add(turned([[0.100, -1.135], [0.116, -1.12], [0.116, -1.065], [0.104, -1.05]], o.cuff, { w: 0.009 }));
  hip.add(at(turned([[0.066, -0.07], [0.066, 0.06]], o.sock, { w: 0.008 }), 0, -1.155, 0));
  // trainer: rounded upper on a thick sole
  const up = new THREE.SphereGeometry(1, 36, 24), p = up.attributes.position;
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const toe = smooth(-0.1, 0.9, z); y = Math.max(-0.25, y); p.setXYZ(i, x * 0.112, y * (0.135 - 0.050 * toe), z * 0.235); }
  up.computeVertexNormals(); hip.add(at(soft(up, o.shoe, 0.010), 0, -1.235, 0.085));
  const sh = new THREE.Shape(); sh.absellipse(0, 0.105, 0.112, 0.130, 0, Math.PI); sh.absellipse(0, -0.125, 0.098, 0.105, Math.PI, Math.PI * 2); sh.closePath();
  const sole = new THREE.ExtrudeGeometry(sh, { depth: 0.034, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.010, bevelSegments: 4, curveSegments: 24 }); sole.rotateX(Math.PI / 2);
  hip.add(at(soft(sole, o.sole, 0.008), 0, -1.272, 0.085));
  for (const z of [0.115, 0.155, 0.195]) hip.add(at(soft(new THREE.CapsuleGeometry(0.008, 0.075, 6, 10).rotateZ(Math.PI / 2), o.lace, 0), 0, -1.103 - (z - 0.115) * 0.42, z));
  return hip;
}

function build(o) {
  const group = new THREE.Group();
  const leftLeg = makeLeg(-1, o), rightLeg = makeLeg(1, o);
  const torso = new THREE.Group(); torso.position.y = HIP; TOP[o.wear](torso, o);
  const headGroup = makeHead(o), L = makeArm(-1, o), R = makeArm(1, o);
  const hitMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 3.0, 16), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
  hitMesh.position.set(0.12, HIP + 0.9, 0.2);
  group.add(leftLeg, rightLeg, torso, headGroup, L.shoulder, R.shoulder, hitMesh);
  return { group, leftLeg, rightLeg, leftArm: L.shoulder, rightArm: R.shoulder, rightShoulder: R.shoulder, elbowPivot: R.elbowPivot, wristMount: R.wristMount, headGroup, hitMesh };
}

const BOY = { wear: 'hoodie', hairstyle: HAIR.swept, skin: 0xd9a079, nose: 0xcb8d66, blush: 0xd9775c, hair: 0x2a211e, top: 0xffd21f, topDark: 0xf0bd12, cord: 0xffffff, pants: 0x3a3d45, cuff: 0x2f3239, sock: 0xffffff, shoe: 0xffffff, sole: 0xf1ece0, lace: 0xd8d2c4 };

/** Whole figure, for stepping on the mat. */
export const createPerson = () => build(BOY);
/** Same figure framed for the wrist test. */
export function createWristPerson() {
  const p = createPerson(); p.group.scale.setScalar(1.22); p.group.position.y = -1.52; return p;
}
