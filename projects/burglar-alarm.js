import * as THREE from 'three';
import {
  PAL, stylePart, ICONS,
  createMdfSwitchBase, createAcrylicBoard, createCopperStrip,
  createSixHoleWireTrack, createJumperTip, JUMPER_LEN, createFoamSpacer, createMonoblockAlarm,
  createDoormat, inkPart
} from '../engine/parts.js?v=59';
import { createPerson } from '../engine/people.js?v=3';
import { createRoutedWire, createCurrentPulses } from '../engine/wires.js?v=5';
import { easeOut } from '../engine/viewer.js';
import { fadeGroup, addTags } from '../engine/play.js?v=6';

const LOUPE = {
  copper: `
    <rect x="-56" y="14" width="112" height="18" rx="3" fill="#e6f2fa" fill-opacity="0.7" stroke="#121212" stroke-width="2"/>
    <rect x="-26" y="-12" width="52" height="12" rx="1.5" fill="#dc955b" stroke="#121212" stroke-width="2"/>
    <path d="M0 -46v22m-8-8 8 8 8-8" fill="none" stroke="#121212" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="0" y="54" text-anchor="middle" fill="#121212" font-family="Instrument Sans, sans-serif" font-weight="600" font-size="11.5">1× CENTER STRIP</text>
  `,
  wires: `
    <rect x="-58" y="10" width="116" height="18" rx="2.5" fill="#f7f1df" stroke="#121212" stroke-width="2"/>
    <circle cx="-28" cy="19" r="3.5" fill="#121212"/>
    <circle cx="10" cy="19" r="3.5" fill="#121212"/>
    <circle cx="44" cy="19" r="3.5" fill="#121212"/>
    <path d="M20 35 L10 32 L10 5 L-28 5 L-28 33 L4 34 L16 38 M16 31 L20 39 M21 31 L25 39 M26 31 L30 39" fill="none" stroke="#dc955b" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M30 35 L44 35 L44 5 L60 5" fill="none" stroke="#121212" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="0" y="-18" text-anchor="middle" fill="#121212" font-family="Instrument Sans, sans-serif" font-weight="600" font-size="12.5">6-HOLE LOOP</text>
    <text x="0" y="54" text-anchor="middle" fill="#52514d" font-family="Noto Sans" font-weight="600" font-size="11">Twist shut at the back</text>
  `,
  spacer: `
    <rect x="-56" y="16" width="112" height="16" rx="2" fill="#f7f1df" stroke="#121212" stroke-width="2"/>
    <rect x="-50" y="-6" width="20" height="22" rx="1.5" fill="#ffffff" stroke="#121212" stroke-width="2"/>
    <rect x="30" y="-6" width="20" height="22" rx="1.5" fill="#ffffff" stroke="#121212" stroke-width="2"/>
    <line x1="36" y1="16" x2="58" y2="16" stroke="#c94a38" stroke-width="3.2" stroke-linecap="round"/>
    <text x="0" y="-20" text-anchor="middle" fill="#121212" font-family="Instrument Sans, sans-serif" font-weight="600" font-size="12.5">2× END SPACERS</text>
    <text x="0" y="54" text-anchor="middle" fill="#52514d" font-family="Noto Sans" font-weight="600" font-size="11">Bottom strip clamps wires</text>
  `,
  flip: `
    <rect x="-56" y="20" width="112" height="14" rx="2" fill="#f7f1df" stroke="#121212" stroke-width="2"/>
    <circle cx="-18" cy="16" r="3.5" fill="#121212"/><circle cx="18" cy="16" r="3.5" fill="#c94a38"/>
    <rect x="-56" y="-20" width="112" height="12" rx="2" fill="#e6f2fa" fill-opacity="0.75" stroke="#121212" stroke-width="2"/>
    <rect x="-28" y="-8" width="56" height="5.5" fill="#dc955b" stroke="#121212" stroke-width="1.4"/>
    <path d="M0 -44v16m-7-7 7 7 7-7" fill="none" stroke="#121212" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="0" y="54" text-anchor="middle" fill="#52514d" font-family="Noto Sans" font-weight="600" font-size="11">Clear acrylic · copper DOWN</text>
  `,
  bridgeParts: `
    <rect x="-54" y="8" width="108" height="28" rx="4" fill="#ffffff" stroke="#121212" stroke-width="2"/>
    <circle cx="-26" cy="-14" r="11" fill="#2e2e2c" stroke="#121212" stroke-width="1.8"/>
    <circle cx="-26" cy="-14" r="3" fill="#99968e"/>
    <rect x="14" y="-25" width="24" height="22" rx="2.5" fill="#2e2e2c" stroke="#121212" stroke-width="1.8"/>
    <rect x="18" y="-21" width="16" height="14" rx="1.5" fill="#4d5052"/>
    <path d="M-26 -42v12m-5-5 5 5 5-5 M26 -42v12m-5-5 5 5 5-5" fill="none" stroke="#121212" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="0" y="54" text-anchor="middle" fill="#121212" font-family="Instrument Sans, sans-serif" font-weight="600" font-size="11">Ø12 BUZZER + KCD11</text>
  `,
  loop: `
    <path d="M-44 20 V-20 H44 V20 Z" fill="none" stroke="#121212" stroke-width="5.4" stroke-linejoin="round"/>
    <path d="M-44 0 V-20 H44 V0" fill="none" stroke="#c94a38" stroke-width="2.8" stroke-linejoin="round"/>
    <path d="M44 0 V20 H-44 V0" fill="none" stroke="#121212" stroke-width="2.8" stroke-linejoin="round"/>
    <g fill="#ffffff" stroke="#121212" stroke-width="1.8">
      <rect x="-60" y="-9" width="32" height="18" rx="3"/><rect x="-21" y="-29" width="42" height="18" rx="3"/>
      <rect x="29" y="-9" width="30" height="18" rx="3"/><rect x="-22" y="11" width="44" height="18" rx="3"/>
    </g>
    <g text-anchor="middle" fill="#121212" font-family="Instrument Sans, sans-serif" font-weight="600" font-size="10.5">
      <text x="-44" y="4">9V</text><text x="0" y="-16">Switch</text><text x="44" y="4">Pad</text><text x="0" y="24">Buzzer</text>
      <text x="-51" y="-13" font-size="12">+</text><text x="-51" y="20" font-size="12">−</text>
      <text x="0" y="52" font-size="11.5">ONE LOOP</text>
    </g>
  `,
  batteryBay: `
    <rect x="-52" y="12" width="104" height="24" rx="3.5" fill="#f5f1e8" stroke="#121212" stroke-width="2"/>
    <rect x="-42" y="-14" width="64" height="22" rx="2.5" fill="#b4b7b8" stroke="#121212" stroke-width="2"/>
    <rect x="22" y="-12" width="18" height="18" rx="2" fill="#2e2e2c" stroke="#121212" stroke-width="1.8"/>
    <path d="M-10 -40v18m-6-6 6 6 6-6" fill="none" stroke="#121212" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="0" y="54" text-anchor="middle" fill="#121212" font-family="Instrument Sans, sans-serif" font-weight="600" font-size="11.5">9V BAY + SWITCH ON</text>
  `,
  close: `
    <rect x="-56" y="18" width="112" height="14" rx="2" fill="#f7f1df" stroke="#121212" stroke-width="2"/>
    <circle cx="-18" cy="14" r="4" fill="#121212"/><circle cx="18" cy="14" r="4" fill="#c94a38"/>
    <rect x="-56" y="-2" width="112" height="12" rx="2" fill="#e6f2fa" fill-opacity="0.75" stroke="#121212" stroke-width="2"/>
    <rect x="-32" y="10" width="64" height="4.5" fill="#dc955b" stroke="#121212" stroke-width="1.4"/>
    <path d="M0 -40v26m-8-8 8 8 8-8" fill="none" stroke="#121212" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="0" y="54" text-anchor="middle" fill="#121212" font-family="Instrument Sans, sans-serif" font-weight="600" font-size="12">CIRCUIT CLOSES</text>
  `
};

const WIRE_BLACK = 0x121212;   // negative side of the loop

export default {
  name: 'Burglar Alarm',
  subtitle: 'Ages 9–12',
  category: 'Home Security',
  shortDesc: 'Doormat alarm that beeps when someone steps on it',
  age: '9–12',
  level: 'Easy',
  levelDots: 1,
  price: '₹449',
  kitImage: 'burglar-alarm-kit-contents.jpg',
  kitImageCaption: 'Bulb 01 · Kit contents',
  comicUrl: 'comic-1.html',
  comicLabel: 'Comic #1',
  testButtonLabel: 'Hold to step on doormat',
  testClosedLabel: 'CLOSED — BEEEEEP!',
  beepFreq: 2350,
  beepType: 'square',
  beforeYouStart: [
    { icon: '⚡', html: 'Clear a flat table. Everything is <b>plug-and-play</b>—zero soldering, zero glue gun.' },
    { icon: '📦', html: '<b>Single-piece 3D Monoblock</b> + <b>6-hole MDF &amp; Clear Acrylic</b> switch assembled in <b>8 steps</b>.' },
    { icon: '📖', html: 'Optional: read <b>Bulb Comics #1</b> first to see how Ravi &amp; Akka invented it.' }
  ],
  kitIncludes: [
    '3 mm laser-cut 6-hole MDF base (100×150 mm) + 2 mm crystal-clear Acrylic top',
    '1× 12 mm center copper tape strip + 2× end foam spacer strips + wires A &amp; B with jumper tips',
    '3D-printed Ultra-Compact Monoblock (59.5×50.2×25 mm) + sliding bottom door',
    'Ø12 mm active piezo buzzer, KCD11 ON/OFF rocker switch &amp; 9V battery with snap cap'
  ],

  buildScene(scene) {
    const root = new THREE.Group();
    root.position.set(-0.45, 0, 0);
    scene.add(root);

    const W = 3.75, D = 2.50, H = 0.075, ACRYLIC_H = 0.05, GAP = 0.22;
    const EXIT_X = W / 2 + 0.16;

    // 1. 6-Hole 3 mm MDF Base Board
    const baseBoard = createMdfSwitchBase(W, D, H, 0.15);
    root.add(baseBoard);

    // 2. 6-Hole Closed-Loop Wires A & B
    // Each pad wire ends in a jumper tip that plugs onto the alarm's own lead, between the board and the case
    const joint = (z, dz) => {
      const dir = new THREE.Vector3(0.75, 0, dz).normalize(), mid = new THREE.Vector3(2.47, 0.046, z);
      return { dir, mid, padEnd: mid.clone().addScaledVector(dir, -JUMPER_LEN - 0.006), caseEnd: mid.clone().addScaledVector(dir, JUMPER_LEN + 0.006) };
    };
    const jointA = joint(-0.50, 0.45), jointB = joint(0.55, -0.35);
    const onBoard = j => ({ tipAt: j.padEnd.clone().setY(j.padEnd.y - H), tipDir: j.dir });
    const wiresGroup = new THREE.Group();
    wiresGroup.add(
      createSixHoleWireTrack({ zPos: -0.75, leadCol: WIRE_BLACK, exitX: EXIT_X, ...onBoard(jointA) }),
      createSixHoleWireTrack({ zPos:  0.75, leadCol: PAL.wirePos, exitX: EXIT_X, ...onBoard(jointB) })
    );
    root.add(wiresGroup);
    const setThread = t => wiresGroup.children.forEach(w => w.userData.setThread(t));

    // 3. 2x End Foam Spacer Strips (Top & Bottom short edges; right strip clamps exiting wires!)
    const spacersGroup = new THREE.Group();
    const spacerParts = [
      { w: 0.34, d: D - 0.22, x: -W / 2 + 0.25, z: 0 },
      { w: 0.34, d: D - 0.22, x:  W / 2 - 0.26, z: 0 },
    ].map(s => {
      const p = createFoamSpacer(s.w, s.d, GAP);
      p.position.set(s.x, GAP / 2, s.z);
      spacersGroup.add(p);
      return p;
    });
    root.add(spacersGroup);

    // 4. 2 mm Clear Transparent Acrylic Top + Single 12 mm Center Copper Strip
    const topPivot = new THREE.Group();
    const topBoard = createAcrylicBoard(W, D, ACRYLIC_H, 0.15);
    topPivot.add(topBoard);
    const copperGroup = new THREE.Group();
    const centerStrip = createCopperStrip(0.32, D - 0.08, 0.022);
    centerStrip.position.set(0, -ACRYLIC_H / 2 - 0.012, 0);
    copperGroup.add(centerStrip);
    topPivot.add(copperGroup);
    root.add(topPivot);

    // 5. Ultra-Compact 3D-Printed Monoblock + Ø12 mm Buzzer + KCD11 Switch + Bottom Lid + 9V Battery
    const mono = createMonoblockAlarm({ position: [3.77, 0, 0.02] });
    const elecGroup = new THREE.Group();
    elecGroup.add(mono.group, ...mono.soundRings);

    const PULL = 0.42;   // how far back the case sits before its jumper tips are plugged in

    // One series loop inside the case: 9V + -> switch -> pad -> buzzer -> 9V -
    // Runs use the printed openings: the twin front ports and the window behind the switch.
    const bz = mono.bzRestPos, sw = mono.swRestPos;
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    const local = p => mono.group.worldToLocal(root.localToWorld(p.clone()));
    root.add(elecGroup);
    root.updateWorldMatrix(true, false);
    elecGroup.updateMatrixWorld(true);
    const portA = local(mono.ports.portA), portB = local(mono.ports.portB);
    const loopWires = [
      // 9V + to the switch
      createRoutedWire([V(0.75, 0.36, -0.18), V(0.80, 0.35, -0.08), V(0.77, 0.30, 0.10), V(0.74, 0.27, 0.22), V(0.60, 0.17, 0.32), V(sw.x, 0.20, sw.z - 0.08)], PAL.wirePos),
      // Switch to pad wire B
      createRoutedWire([V(sw.x, 0.20, sw.z + 0.08), V(0.46, 0.155, 0.60), V(0.26, 0.18, 0.69), portB], PAL.wirePos),
      // Pad wire A to buzzer +
      createRoutedWire([portA, V(-0.07, 0.18, 0.69), V(-0.26, 0.15, 0.56), V(bz.x + 0.08, 0.20, bz.z)], WIRE_BLACK),
      // Buzzer - back to 9V -
      createRoutedWire([V(bz.x - 0.08, 0.20, bz.z), V(-0.48, 0.145, 0.34), V(-0.20, 0.14, 0.27), V(0.45, 0.14, 0.25), V(0.80, 0.20, 0.18), V(0.84, 0.21, 0.06), V(0.86, 0.24, -0.30), V(0.75, 0.28, -0.46)], WIRE_BLACK),
    ];
    // Jumper tips on the wire ends, pushed onto the pins; they stay there when a part is lifted off
    const plugOn = (x, z, h) => {
      const plug = inkPart(new THREE.BoxGeometry(0.082, h, 0.082), 0x45433f, PAL.inkStrong);
      plug.position.set(x, 0.185 + h / 2, z);
      return plug;
    };
    loopWires[0].group.add(plugOn(sw.x, sw.z - 0.08, 0.20));
    loopWires[1].group.add(plugOn(sw.x, sw.z + 0.08, 0.20));
    loopWires[2].group.add(plugOn(bz.x + 0.08, bz.z, 0.24));
    loopWires[3].group.add(plugOn(bz.x - 0.08, bz.z, 0.24));
    // The alarm's own leads: out through the front ports, each ending in a jumper tip with a pin
    const caseLead = (port, j, color, loop) => {
      const pts = [port.clone().add(V(0.06, 0, 0)), port.clone().add(V(-0.05, -0.01, 0)), j.caseEnd.clone().addScaledVector(j.dir, 0.05), j.caseEnd.clone().addScaledVector(j.dir, -0.02)];
      const w = createRoutedWire(pts.map(local), color, 0.027);
      const tip = createJumperTip({ pin: true });
      tip.position.copy(local(j.caseEnd));
      tip.quaternion.setFromUnitVectors(V(1, 0, 0), local(j.mid).sub(local(j.caseEnd)).normalize());
      loop.group.add(w.group, tip);
      return pts;
    };
    const ptsB = caseLead(mono.ports.portB, jointB, PAL.wirePos, loopWires[1]);
    const ptsA = caseLead(mono.ports.portA, jointA, WIRE_BLACK, loopWires[2]);
    mono.underWires.add(...loopWires.map(w => w.group));

    // Current path all the way round, as one line in the alarm's own space
    const toRoot = p => root.worldToLocal(mono.group.localToWorld(p.clone()));
    const run = w => w.curve.getSpacedPoints(40).map(toRoot);
    const padY = H + 0.024, under = H - 0.106;
    const loopPts = [
      ...run(loopWires[0]), ...run(loopWires[1]),
      ...ptsB, jointB.padEnd, V(EXIT_X, padY, 0.75),
      V(1.575, padY, 0.75), V(1.575, under, 0.75), V(0.35, under, 0.75), V(0.35, padY, 0.75), V(0, padY, 0.75),
      V(0, padY, -0.75), V(0.35, padY, -0.75), V(0.35, under, -0.75), V(1.575, under, -0.75), V(1.575, padY, -0.75),
      V(EXIT_X, padY, -0.75), jointA.padEnd, ...ptsA.slice().reverse(),
      ...run(loopWires[2]), ...run(loopWires[3]),
    ];
    const loopPath = new THREE.CurvePath();
    loopPts.slice(1).forEach((p, i) => {
      if (p.distanceTo(loopPts[i]) > 1e-4) loopPath.add(new THREE.LineCurve3(loopPts[i], p));
    });
    // Evenly spaced lookup, so the pulses keep one speed along the whole loop
    const loopTable = loopPath.getSpacedPoints(600);
    const loopCurve = { getPointAt: (u, out) => {
      const f = u * 600, i = Math.min(599, Math.floor(f));
      return out.lerpVectors(loopTable[i], loopTable[i + 1], f - i);
    } };
    const pulses = createCurrentPulses([{ curve: loopCurve }], elecGroup, 30, 0.05);

    // Name tags for the See inside close-up
    const tagsGroup = new THREE.Group();
    tagsGroup.visible = false;
    root.add(tagsGroup);
    const drawTags = () => addTags(tagsGroup, [
      ['Switch', 3.33, 1.0, 0.56], ['Buzzer', 3.27, 1.02, -0.50], ['9V battery', 4.27, 0.66, -0.20],
      ['Pad wire B', 1.95, 0.32, 1.02], ['Pad wire A', 1.88, 0.32, -0.50],
      ['+', 3.91, 0.62, 0.98], ['−', 4.27, 0.55, 1.02],
    ]);
    const softParts = [mono.batteryGroup, mono.snapCapGroup, mono.switchGroup, mono.buzzerGroup];

    // X-Ray button: see the wiring through the printed case and door
    const xrayCase = on => [mono.bodyGroup, mono.lidGroup].forEach(g => fadeGroup(g, on ? 0.14 : 1));

    // 6. Welcome Doormat + 3D Bygga Teen for Field Test
    const doormat = createDoormat(W + 0.42, D + 0.42, 0.14);
    root.add(doormat);

    const person = createPerson();
    person.group.scale.setScalar(2.35);
    person.group.visible = false;
    root.add(person.group);

    const restY = H + GAP + ACRYLIC_H / 2;

    const resetMonoFull = () => {
      mono.group.visible = true;
      mono.unitPivot.position.set(0, 0, 0);
      mono.unitPivot.rotation.set(0, 0, 0);
      mono.bodyGroup.visible = true;
      mono.buzzerGroup.visible = true; mono.buzzerGroup.position.copy(mono.bzRestPos);
      mono.switchGroup.visible = true; mono.switchGroup.position.copy(mono.swRestPos);
      mono.rockerPivot.rotation.x = 0.22;
      mono.lidGroup.visible = true; mono.lidGroup.position.copy(mono.lidRestPos);
      mono.batteryGroup.visible = true; mono.batteryGroup.position.copy(mono.batRestPos);
      mono.snapCapGroup.visible = true; mono.snapCapGroup.position.copy(mono.snapRestPos);
      mono.underWires.visible = true;
      loopWires.forEach(w => { w.group.visible = true; });
    };

    let wasZooming = false;
    return {
      root,
      clickableMesh: doormat.userData.mesh,
      hoverables: [
        { letter: 'A', name: '6-hole 3 mm MDF base',      objects: [baseBoard] },
        { letter: 'B', name: '2 mm Clear Acrylic top',    objects: [topBoard] },
        { letter: 'C', name: '12 mm Center copper strip', objects: [copperGroup] },
        { letter: 'D', name: '6-hole looped wires A & B', objects: [wiresGroup] },
        { letter: 'E', name: '2× End foam spacers',       objects: [spacersGroup] },
        { letter: 'F', name: '3D-printed Monoblock',      objects: [mono.bodyGroup] },
        { letter: 'G', name: 'Ø12 mm Active buzzer',      objects: [mono.buzzerGroup] },
        { letter: 'H', name: 'KCD11 ON/OFF rocker switch',objects: [mono.switchGroup] },
        { letter: 'I', name: 'Sliding bottom door',       objects: [mono.lidGroup] },
        { letter: 'J', name: '9V Battery + snap cap',     objects: [mono.batteryGroup, mono.snapCapGroup] },
        { letter: 'K', name: 'Welcome doormat',           objects: [doormat] },
      ],
      play: {
        holdLabel: 'Hold to press pad',
        start: { press: 0, power: 1, door: 0, battery: 0, buzzer: 0 },
        shells: [mono.bodyGroup, mono.lidGroup],
        insideView: { cam: [4.2, 8.6, 6.35], target: [2.55, 0.35, 0.05], zoom: 1.32, phoneZoom: 1.2 },
        leave() {
          softParts.forEach(g => fadeGroup(g, 1));
          tagsGroup.visible = false;
        },
        handles: [
          { key: 'press',   name: 'Sensor pad',   hint: 'press and hold', mode: 'hold',   objects: [topPivot, spacersGroup, wiresGroup, baseBoard] },
          { key: 'power',   name: 'Power switch', hint: 'click to flip',  mode: 'toggle', objects: [mono.switchGroup] },
          { key: 'door',    name: 'Bottom door',  hint: 'drag to slide',  mode: 'slide',  objects: [mono.lidGroup],
            along: [mono.unitPivot, new THREE.Vector3(60 / 32, 0, 0)] },   // 60 mm of rail, as in the CAD
          { key: 'battery', name: '9V battery',   hint: 'drag to lift',   mode: 'slide',  objects: [mono.batteryGroup],
            along: [mono.unitPivot, new THREE.Vector3(0, 0.95, 0)] },
          { key: 'buzzer',  name: 'Buzzer',       hint: 'drag to lift',   mode: 'slide',  objects: [mono.buzzerGroup],
            along: [mono.unitPivot, new THREE.Vector3(0, 0.95, 0)] },
        ],
        // Runs after the Overview pose has been set, so every offset starts from the built alarm
        apply(v, { explode: e, inside }) {
          const drop = v.press * GAP * 0.78 * (1 - e);
          topPivot.position.y = restY - drop + 1.15 * e;
          spacersGroup.position.y = H + 0.62 * e;
          spacersGroup.scale.y = 1 - v.press * 0.78 * (1 - e);
          wiresGroup.position.y = H + 0.28 * e;

          mono.rockerPivot.rotation.x = -0.22 + 0.44 * v.power;
          mono.lidGroup.position.x = mono.lidRestPos.x + Math.max(v.door * 60 / 32, e * 1.35);
          const batY = Math.max(v.battery, e) * 0.95;
          mono.batteryGroup.position.y = mono.batRestPos.y + batY;
          mono.buzzerGroup.position.y = mono.bzRestPos.y + Math.max(v.buzzer * 0.95, e * 0.62);
          mono.switchGroup.position.y = mono.swRestPos.y + e * 0.62;

          softParts.forEach(g => fadeGroup(g, inside < 0.005 ? 1 : 1 - inside * 0.55));
          const showTags = inside > 0.6 && e < 0.03 && v.battery < 0.1 && v.buzzer < 0.1;
          if (showTags && !tagsGroup.children.length) drawTags();
          tagsGroup.visible = showTags;

          const pressed = v.press > 0.65 && e < 0.03;
          const missing = v.battery > 0.1 ? 'The battery is out' : v.buzzer > 0.1 ? 'The buzzer is out' : v.power < 0.5 ? 'The switch is off' : '';
          const alarm = pressed && !missing;
          return {
            alarm,
            note: alarm ? 'The copper strip touches both wires, so the alarm beeps.'
              : pressed ? `${missing}, so there is no sound.`
              : inside > 0.5 ? '9V + → switch → pad → buzzer → 9V −'
              : 'Drag any part, or hold the pad to sound the alarm.'
          };
        }
      },
      onFrame({ isLast, testAmount, elapsed, setFocus, playAlarm }) {
        const alarm = playAlarm || (isLast && testAmount > 0.65);
        pulses.update(alarm, elapsed, 0.075);
        if (isLast && setFocus && (testAmount > 0.005 || wasZooming)) {
          wasZooming = testAmount > 0.005;
          const cx = 11.8 + (8.2  - 11.8) * testAmount;
          const cy =  8.6 + (4.6  -  8.6) * testAmount;
          const cz = 12.6 + (8.6  - 12.6) * testAmount;
          const lx = 0.35 + (1.05 - 0.35) * testAmount;
          const ly = 2.85 + (0.55 - 2.85) * testAmount;
          const lz = -0.55 + (0.05 - (-0.55)) * testAmount;
          const zVal = 0.56 + (1.18 - 0.56) * testAmount;
          setFocus([cx, cy, cz], [lx, ly, lz], zVal);
        }
        if (alarm) {
          mono.buzzerGroup.position.x = mono.bzRestPos.x + Math.sin(elapsed * 78) * 0.018;
          mono.soundRings.forEach((r, i) => {
            const u = (elapsed * 2.0 + i * 0.33) % 1;
            r.visible = true;
            r.scale.setScalar(1 + u * 3.4);
            r.position.y = 0.84 + u * 0.62;
            r.material.opacity = (1 - u) * 0.65;
          });
        } else {
          mono.buzzerGroup.position.x = mono.bzRestPos.x;
          mono.soundRings.forEach(r => { r.visible = false; r.material.opacity = 0; });
        }
      },
      steps: [
        {
          num: 'intro', eyebrow: 'Overview', title: 'Burglar Alarm', desc: 'Completed Monoblock + Clear Acrylic Burglar Alarm.',
          loupe: null, tab: 'intro',
          cam: [8.0, 5.8, 8.2], target: [0.65, 0.35, 0], zoom: 1.0, phoneZoom: 0.86, need: [],
          apply: () => {
            baseBoard.visible = true; baseBoard.position.y = H / 2; stylePart(baseBoard, { ink: true, tint: 0 });
            wiresGroup.visible = true; setThread(1); wiresGroup.position.y = H;
            spacersGroup.visible = true; spacersGroup.position.y = H; spacersGroup.scale.y = 1;
            spacerParts.forEach(p => stylePart(p, { ink: true, tint: 0 }));
            topPivot.visible = true; topPivot.position.set(0, restY, 0); topPivot.rotation.x = 0;
            stylePart(topBoard, { ink: true, tint: 0, opacity: 0.36 });
            copperGroup.visible = true; copperGroup.position.y = 0;
            elecGroup.visible = true; resetMonoFull();
            doormat.visible = false; person.group.visible = false;
          }
        },
        {
          num: '0', eyebrow: 'Parts overview', title: 'Check the parts',
          desc: 'Check everything is here. You will also need your own doormat at the end.',
          loupe: null, tab: 'parts',
          cam: [7.8, 6.2, 8.0], target: [0.55, 0.58, 0], zoom: 0.94,
          need: [
            { ico: ICONS.board,     name: '6-hole MDF base',     sub: '3 mm · 100 × 150 mm · R6',     qty: '1×' },
            { ico: ICONS.acrylic,   name: 'Clear Acrylic top',   sub: '2 mm transparent + 1× copper', qty: '1×' },
            { ico: ICONS.foam,      name: 'End foam spacers',    sub: '3 mm · clamps exit wires',     qty: '2×' },
            { ico: ICONS.wire,      name: 'Pad wires',  sub: 'Bare middle + jumper tips',   qty: '2×' },
            { ico: ICONS.monoblock, name: '3D Monoblock + door', sub: '59.5 × 50.2 × 25 mm',          qty: '1×' },
            { ico: ICONS.bat,       name: 'Buzzer, KCD11 & 9V',  sub: 'Ø12 mm buzzer + rocker + 9V',  qty: '1×' },
          ],
          apply: () => {
            baseBoard.visible = true; baseBoard.position.y = H / 2; stylePart(baseBoard, { ink: true, tint: 0 });
            wiresGroup.visible = true; setThread(1); wiresGroup.position.y = 0.46;
            spacersGroup.visible = true; spacersGroup.position.y = 0.92; spacersGroup.scale.y = 1;
            spacerParts.forEach(p => stylePart(p, { ink: true, tint: 0 }));
            topPivot.visible = true; topPivot.position.set(0, 1.56, 0); topPivot.rotation.x = 0;
            stylePart(topBoard, { ink: true, tint: 0, opacity: 0.36 });
            copperGroup.visible = true; copperGroup.position.y = 0;
            elecGroup.visible = true; resetMonoFull();
            mono.buzzerGroup.position.y = mono.bzRestPos.y + 0.55;
            mono.switchGroup.position.y = mono.swRestPos.y + 0.55;
            mono.batteryGroup.position.y = mono.batRestPos.y + 0.65;
            xrayCase(false);
            mono.lidGroup.position.x = 1.35;
            doormat.visible = false; person.group.visible = false;
          }
        },
        {
          num: '1', eyebrow: 'Step 1 of 8', title: 'Stick the center copper strip',
          desc: 'Peel the film off the clear sheet. Press the copper strip across the middle, from edge to edge.',
          loupe: { art: LOUPE.copper, anchor: [0, 0.12, 0] }, tab: 'build',
          cam: [6.4, 6.2, 6.8], target: [0.10, 0.15, 0], zoom: 1.15,
          need: [
            { ico: ICONS.acrylic, name: 'Clear sheet', qty: '1×' },
            { ico: ICONS.copper,  name: 'Copper strip',  qty: '1×' },
          ],
          apply: (t) => {
            const e = easeOut(t);
            baseBoard.visible = false; wiresGroup.visible = false; spacersGroup.visible = false; elecGroup.visible = false; doormat.visible = false; person.group.visible = false;
            topPivot.visible = true; topPivot.position.set(0, ACRYLIC_H / 2, 0); topPivot.rotation.x = Math.PI;
            stylePart(topBoard, { ink: true, tint: 0, opacity: 0.36 });
            copperGroup.visible = true; copperGroup.position.y = -0.95 * (1 - e);
          }
        },
        {
          num: '2', eyebrow: 'Step 2 of 8', title: 'Thread wires A & B through 6 holes',
          desc: 'Push each bare end down the end hole and along the back. Bring it up one middle hole, across the front and down the other. Twist it shut behind.',
          loupe: { art: LOUPE.wires, anchor: [0.25, 0.10, 0.75] }, tab: 'build', animSpeed: 0.30,
          cam: [7.6, 6.8, 7.8], target: [0.15, 0.12, -0.75], zoom: 0.90,
          need: [
            { ico: ICONS.board, name: 'Base board', qty: '1×' },
            { ico: ICONS.wire,  name: 'Wires A & B',       qty: '2×' },
          ],
          apply: (t) => {
            const b1 = easeOut(t / 0.20);
            topPivot.visible = true; topPivot.position.set(0, ACRYLIC_H / 2, -3.15 * b1); topPivot.rotation.x = Math.PI;
            stylePart(topBoard, { ink: false, tint: 0, opacity: 0.30 });
            copperGroup.visible = true; copperGroup.position.y = 0;

            const b2 = easeOut((t - 0.20) / 0.18);
            baseBoard.visible = t >= 0.20; baseBoard.position.y = H / 2 + 1.10 * (1 - b2);
            // The board turns see-through while the wires go in, so the run along the back shows
            const glass = Math.min(1, Math.max(0, (t - 0.36) / 0.05)) * Math.min(1, Math.max(0, (1 - t) / 0.06));
            stylePart(baseBoard, { ink: true, tint: 0.34 - b2 * 0.10, opacity: Math.min(1, b2 * 1.6) * (1 - 0.66 * glass) });

            wiresGroup.visible = t >= 0.40; wiresGroup.position.y = H;
            setThread((t - 0.40) / 0.50);
            spacersGroup.visible = false; elecGroup.visible = false; doormat.visible = false; person.group.visible = false;
          }
        },
        {
          num: '3', eyebrow: 'Step 3 of 8', title: 'Stick the 2 end foam spacers',
          desc: 'Press one foam strip along each end of the board. The right strip holds both wires in place.',
          loupe: { art: LOUPE.spacer, anchor: [W / 2 - 0.26, 0.20, 0.35] }, tab: 'build',
          cam: [7.8, 6.6, 8.0], target: [0.15, 0.2, -0.65], zoom: 0.92,
          need: [{ ico: ICONS.foam, name: 'Foam strip', qty: '2×' }],
          apply: (t) => {
            const e = easeOut(t);
            topPivot.visible = true; topPivot.position.set(0, ACRYLIC_H / 2, -3.15); topPivot.rotation.x = Math.PI;
            stylePart(topBoard, { ink: false, tint: 0, opacity: 0.30 }); copperGroup.visible = true; copperGroup.position.y = 0;
            baseBoard.visible = true; baseBoard.position.y = H / 2; stylePart(baseBoard, { ink: false, tint: 0 });
            wiresGroup.visible = true; setThread(1); wiresGroup.position.y = H;
            spacersGroup.visible = true; spacersGroup.position.y = H + 0.9 * (1 - e); spacersGroup.scale.y = 1;
            spacerParts.forEach(p => stylePart(p, { ink: true, tint: 0.42 - e * 0.12 }));
            elecGroup.visible = false; doormat.visible = false; person.group.visible = false;
          }
        },
        {
          num: '4', eyebrow: 'Step 4 of 8', title: 'Flip & stack the clear acrylic top',
          desc: 'Turn the clear sheet copper side down and rest it on the foam. The copper must not touch the wires yet.',
          loupe: { art: LOUPE.flip, anchor: [0.3, 0.28, 0.4] }, tab: 'build',
          cam: [7.2, 4.8, 7.4], target: [0.15, 0.35, 0], zoom: 1.04,
          need: [{ ico: ICONS.acrylic, name: 'Clear sheet with copper', qty: '1×' }],
          apply: (t, { xrayMode }) => {
            const e = easeOut(t);
            baseBoard.visible = true; baseBoard.position.y = H / 2; stylePart(baseBoard, { ink: false, tint: 0 });
            wiresGroup.visible = true; setThread(1); wiresGroup.position.y = H;
            spacersGroup.visible = true; spacersGroup.position.y = H; spacersGroup.scale.y = 1;
            spacerParts.forEach(p => stylePart(p, { ink: false, tint: 0 }));
            const arcLift = Math.sin(e * Math.PI) * 1.35;
            topPivot.visible = true;
            topPivot.position.set(0, restY * e + (ACRYLIC_H / 2) * (1 - e) + arcLift, -3.15 * (1 - e));
            topPivot.rotation.x = Math.PI * (1 - e);
            stylePart(topBoard, { ink: true, tint: 0, opacity: xrayMode ? 0.18 : 0.36 });
            copperGroup.visible = true; copperGroup.position.y = 0;
            elecGroup.visible = false; doormat.visible = false; person.group.visible = false;
          }
        },
        {
          num: '5', eyebrow: 'Step 5 of 8', title: 'Snap buzzer & rocker switch',
          desc: 'Press the buzzer into the round hole. Click the switch into the slot on the right.',
          loupe: { art: LOUPE.bridgeParts, anchor: [3.75, 0.68, 0.02] }, tab: 'build', animSpeed: 0.68,
          cam: [8.17, 5.2, 7.6], target: [3.82, 0.42, 0.10], zoom: 1.24,
          need: [
            { ico: ICONS.monoblock, name: 'Alarm case',     qty: '1×' },
            { ico: ICONS.buz,       name: 'Buzzer', qty: '1×' },
            { ico: ICONS.switch,    name: 'Switch',   qty: '1×' },
          ],
          apply: (t, { xrayMode }) => {
            baseBoard.visible = true; baseBoard.position.y = H / 2; stylePart(baseBoard, { ink: false, tint: 0 });
            wiresGroup.visible = true; setThread(1); wiresGroup.position.y = H;
            spacersGroup.visible = true; spacersGroup.position.y = H; spacersGroup.scale.y = 1;
            spacerParts.forEach(p => stylePart(p, { ink: false, tint: 0 }));
            topPivot.visible = true; topPivot.position.set(0, restY, 0); topPivot.rotation.x = 0;
            stylePart(topBoard, { ink: false, tint: 0, opacity: xrayMode ? 0.18 : 0.34 });
            copperGroup.visible = true; copperGroup.position.y = 0;

            elecGroup.visible = true;
            mono.group.visible = true;
            mono.unitPivot.position.set(0, 0, -PULL);
            mono.unitPivot.rotation.set(0, 0, 0);
            mono.bodyGroup.visible = true;
            const p1 = easeOut(t / 0.50);
            mono.buzzerGroup.visible = true;
            mono.buzzerGroup.position.set(mono.bzRestPos.x, mono.bzRestPos.y + 0.95 * (1 - p1), mono.bzRestPos.z);
            const p2 = easeOut((t - 0.45) / 0.55);
            mono.switchGroup.visible = t >= 0.45;
            mono.switchGroup.position.set(mono.swRestPos.x, mono.swRestPos.y + 0.95 * (1 - p2), mono.swRestPos.z);
            mono.rockerPivot.rotation.x = -0.22; // OFF during assembly
            mono.lidGroup.visible = false;
            mono.batteryGroup.visible = false;
            mono.snapCapGroup.visible = false;
            mono.underWires.visible = false;
            xrayCase(xrayMode);
            doormat.visible = false; person.group.visible = false;
          }
        },
        {
          num: '6', eyebrow: 'Step 6 of 8', title: 'Wire one loop & slide the door shut',
          desc: 'Turn the case over. Every wire has a jumper tip, so just push it on.',
          list: [
            'Battery clip + → switch',
            'Switch → red lead',
            'Black lead → buzzer +',
            'Buzzer − → battery clip −',
          ],
          after: 'Slide the door shut. The battery goes in next.',
          loupe: { art: LOUPE.loop, anchor: [4.19, 0.78, 0.30] }, tab: 'build', animSpeed: 0.26,
          cam: [7.37, 6.6, 6.2], target: [3.92, 0.45, 0.05], zoom: 1.42,
          need: [
            { ico: ICONS.wire, name: 'Jumper wires', qty: '4×' },
            { ico: ICONS.lid,  name: 'Sliding door', qty: '1×' },
          ],
          apply: (t, { xrayMode }) => {
            baseBoard.visible = true; baseBoard.position.y = H / 2; stylePart(baseBoard, { ink: false, tint: 0 });
            wiresGroup.visible = true; setThread(1); wiresGroup.position.y = H;
            spacersGroup.visible = true; spacersGroup.position.y = H; spacersGroup.scale.y = 1;
            spacerParts.forEach(p => stylePart(p, { ink: false, tint: 0 }));
            topPivot.visible = true; topPivot.position.set(0, restY, 0); topPivot.rotation.x = 0;
            stylePart(topBoard, { ink: false, tint: 0, opacity: xrayMode ? 0.18 : 0.34 });
            copperGroup.visible = true; copperGroup.position.y = 0;

            elecGroup.visible = true;
            mono.group.visible = true;
            // Phase 1: Flip Monoblock cleanly upside-down (0 -> PI) to expose underside wiring cavity!
            const p1 = easeOut(t / 0.24);
            mono.unitPivot.rotation.set(Math.PI * p1, 0, 0);
            mono.unitPivot.position.set(0, mono.topH * p1 + Math.sin(p1 * Math.PI) * 0.42, -PULL);
            mono.bodyGroup.visible = true;
            mono.buzzerGroup.visible = true; mono.buzzerGroup.position.copy(mono.bzRestPos);
            mono.switchGroup.visible = true; mono.switchGroup.position.copy(mono.swRestPos);
            mono.rockerPivot.rotation.x = -0.22;
            // Phase 2: Join the four wires one at a time, in the order the current flows
            mono.underWires.visible = true;
            loopWires.forEach((w, i) => { w.group.visible = t >= 0.27 + i * 0.12; });
            // Phase 3: Slide the dovetail door along its rails from the open right side
            const p2 = easeOut((t - 0.78) / 0.22);
            mono.lidGroup.visible = t >= 0.78;
            mono.lidGroup.position.set(mono.lidRestPos.x + 1.95 * (1 - p2), mono.lidRestPos.y, mono.lidRestPos.z);
            mono.batteryGroup.visible = false;
            mono.snapCapGroup.visible = true; mono.snapCapGroup.position.copy(mono.snapRestPos);
            xrayCase(xrayMode);
            doormat.visible = false; person.group.visible = false;
          }
        },
        {
          num: '7', eyebrow: 'Step 7 of 8', title: 'Plug in the pad & battery',
          desc: 'Turn the case upright. Push the jumper tips together: red to red, black to black. Clip on the battery, press it in and switch on.',
          loupe: { art: LOUPE.batteryBay, anchor: [4.07, 0.45, 0.02] }, tab: 'build', animSpeed: 0.42,
          cam: [8.4, 5.8, 8.2], target: [1.65, 0.42, 0.05], zoom: 1.02,
          need: [
            { ico: ICONS.bat,    name: '9V battery + clip', qty: '1×' },
            { ico: ICONS.switch, name: 'Switch',       qty: '1×' },
          ],
          apply: (t, { xrayMode }) => {
            baseBoard.visible = true; baseBoard.position.y = H / 2; stylePart(baseBoard, { ink: false, tint: 0 });
            wiresGroup.visible = true; setThread(1); wiresGroup.position.y = H;
            spacersGroup.visible = true; spacersGroup.position.y = H; spacersGroup.scale.y = 1;
            spacerParts.forEach(p => stylePart(p, { ink: false, tint: 0 }));
            topPivot.visible = true; topPivot.position.set(0, restY, 0); topPivot.rotation.x = 0;
            stylePart(topBoard, { ink: false, tint: 0, opacity: xrayMode ? 0.18 : 0.34 });
            copperGroup.visible = true; copperGroup.position.y = 0;

            elecGroup.visible = true;
            mono.group.visible = true;
            // Phase 1: Set the case upright, then push its two jumper tips into the pad wires
            const p1 = easeOut(t / 0.38);
            const plugIn = easeOut((t - 0.40) / 0.22);
            mono.unitPivot.rotation.set(Math.PI * (1 - p1), 0, 0);
            mono.unitPivot.position.set(0, mono.topH * (1 - p1) + Math.sin(p1 * Math.PI) * 0.35, -PULL * (1 - plugIn));
            mono.bodyGroup.visible = true;
            mono.buzzerGroup.visible = true; mono.buzzerGroup.position.copy(mono.bzRestPos);
            mono.switchGroup.visible = true; mono.switchGroup.position.copy(mono.swRestPos);
            mono.lidGroup.visible = true; mono.lidGroup.position.copy(mono.lidRestPos);
            mono.underWires.visible = true;
            loopWires.forEach(w => { w.group.visible = true; });
            xrayCase(xrayMode);

            // Phase 2: Battery + snap cap drop in & rocker clicks ON!
            const p2 = easeOut((t - 0.64) / 0.36);
            mono.batteryGroup.visible = t >= 0.64;
            mono.batteryGroup.position.set(mono.batRestPos.x, mono.batRestPos.y + 0.95 * (1 - p2), mono.batRestPos.z);
            mono.snapCapGroup.visible = true; mono.snapCapGroup.position.copy(mono.snapRestPos);
            mono.rockerPivot.rotation.x = -0.22 + 0.44 * p2;
            doormat.visible = false; person.group.visible = false;
          }
        },
        {
          num: '8', eyebrow: 'Step 8 of 8 · Field Test', title: 'Hide under mat & test',
          desc: 'Put the doormat over the pad. Hold the button to step on it.',
          loupe: { art: LOUPE.close, anchor: [0.2, 0.36, 0.2] }, tab: 'test',
          cam: [11.8, 8.6, 12.6], target: [0.35, 2.85, -0.55], zoom: 0.56,
          need: [{ ico: ICONS.mat, name: 'Doormat', qty: '1×' }],
          apply: (t, { xrayMode, testAmount }) => {
            const e = easeOut(t);
            const drop = testAmount * (GAP * 0.78);
            baseBoard.visible = true; baseBoard.position.y = H / 2; stylePart(baseBoard, { ink: false, tint: 0 });
            wiresGroup.visible = true; setThread(1); wiresGroup.position.y = H;
            spacersGroup.visible = true; spacersGroup.position.y = H; spacersGroup.scale.y = 1 - testAmount * 0.78;
            spacerParts.forEach(p => stylePart(p, { ink: false, tint: 0 }));
            topPivot.visible = true; topPivot.position.set(0, restY - drop, 0); topPivot.rotation.x = 0;
            stylePart(topBoard, { ink: false, tint: 0, opacity: xrayMode ? 0.18 : 0.34 });
            copperGroup.visible = true; copperGroup.position.y = 0;
            elecGroup.visible = true; resetMonoFull(); xrayCase(xrayMode);

            const matTopY = restY + ACRYLIC_H / 2 + 0.14 - drop;
            doormat.visible = true; doormat.position.y = restY + ACRYLIC_H / 2 + 0.07 + 1.3 * (1 - e) - drop;
            stylePart(doormat, { ink: true, tint: 0, opacity: xrayMode ? 0.24 : 1 });

            person.group.visible = e > 0.35;
            const pIn = easeOut((t - 0.35) / 0.65);
            const stepZ = -2.65 * (1 - testAmount) - 0.15 * testAmount;
            const hopY = Math.sin(testAmount * Math.PI) * 0.32;
            person.group.position.set(-0.20, (testAmount > 0.25 ? matTopY : 0) + hopY + 0.8 * (1 - pIn), stepZ);
            const stride = Math.sin(testAmount * Math.PI);
            person.leftLeg.rotation.x  = -0.45 * stride;
            person.rightLeg.rotation.x =  0.45 * stride;
            person.leftArm.rotation.x  =  0.35 * stride;
            person.rightArm.rotation.x = -0.35 * stride;
            person.headGroup.rotation.x = 0.28 * testAmount;
          }
        }
      ]
    };
  }
};
