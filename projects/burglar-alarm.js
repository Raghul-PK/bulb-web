import * as THREE from 'three';
import {
  PAL, stylePart, ICONS,
  createMdfSwitchBase, createAcrylicBoard, createCopperStrip,
  createSixHoleWireTrack, createFoamSpacer, createMonoblockAlarm,
  createDoormat, createByggaPerson
} from '../engine/parts.js?v=46';
import { createWire, createCurrentPulses } from '../engine/wires.js';
import { easeOut } from '../engine/viewer.js';

const LOUPE = {
  copper: `
    <rect x="-56" y="14" width="112" height="18" rx="3" fill="#e6f2fa" fill-opacity="0.7" stroke="#121212" stroke-width="2"/>
    <rect x="-26" y="-12" width="52" height="12" rx="1.5" fill="#dc955b" stroke="#121212" stroke-width="2"/>
    <path d="M0 -46v22m-8-8 8 8 8-8" fill="none" stroke="#121212" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="0" y="54" text-anchor="middle" fill="#121212" font-family="Noto Sans Display" font-weight="800" font-size="11.5">1× CENTER STRIP</text>
  `,
  wires: `
    <rect x="-58" y="10" width="116" height="18" rx="2.5" fill="#f7f1df" stroke="#121212" stroke-width="2"/>
    <circle cx="-28" cy="19" r="3.5" fill="#121212"/>
    <circle cx="10" cy="19" r="3.5" fill="#121212"/>
    <circle cx="44" cy="19" r="3.5" fill="#121212"/>
    <path d="M-28 19 L-28 4 L10 4 L10 19" fill="none" stroke="#dc955b" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M10 19 L10 34 L44 34 L44 19 L58 19" fill="none" stroke="#3b8459" stroke-width="3" stroke-dasharray="4 3" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="0" y="-18" text-anchor="middle" fill="#121212" font-family="Noto Sans Display" font-weight="800" font-size="12.5">6-HOLE LOOP</text>
    <text x="0" y="54" text-anchor="middle" fill="#52514d" font-family="Noto Sans" font-weight="600" font-size="11">Bare bridge on top</text>
  `,
  spacer: `
    <rect x="-56" y="16" width="112" height="16" rx="2" fill="#f7f1df" stroke="#121212" stroke-width="2"/>
    <rect x="-50" y="-6" width="20" height="22" rx="1.5" fill="#ffffff" stroke="#121212" stroke-width="2"/>
    <rect x="30" y="-6" width="20" height="22" rx="1.5" fill="#ffffff" stroke="#121212" stroke-width="2"/>
    <line x1="36" y1="16" x2="58" y2="16" stroke="#c94a38" stroke-width="3.2" stroke-linecap="round"/>
    <text x="0" y="-20" text-anchor="middle" fill="#121212" font-family="Noto Sans Display" font-weight="800" font-size="12.5">2× END SPACERS</text>
    <text x="0" y="54" text-anchor="middle" fill="#52514d" font-family="Noto Sans" font-weight="600" font-size="11">Bottom strip clamps wires</text>
  `,
  flip: `
    <rect x="-56" y="20" width="112" height="14" rx="2" fill="#f7f1df" stroke="#121212" stroke-width="2"/>
    <circle cx="-18" cy="16" r="3.5" fill="#3b8459"/><circle cx="18" cy="16" r="3.5" fill="#c94a38"/>
    <rect x="-56" y="-20" width="112" height="12" rx="2" fill="#e6f2fa" fill-opacity="0.75" stroke="#121212" stroke-width="2"/>
    <rect x="-28" y="-8" width="56" height="5.5" fill="#dc955b" stroke="#121212" stroke-width="1.4"/>
    <path d="M0 -44v16m-7-7 7 7 7-7" fill="none" stroke="#121212" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="0" y="54" text-anchor="middle" fill="#52514d" font-family="Noto Sans" font-weight="600" font-size="11">Clear acrylic · copper DOWN</text>
  `,
  bridgeParts: `
    <rect x="-54" y="8" width="108" height="28" rx="4" fill="#ffffff" stroke="#121212" stroke-width="2"/>
    <circle cx="-26" cy="-14" r="11" fill="#2e2e2c" stroke="#121212" stroke-width="1.8"/>
    <circle cx="-26" cy="-14" r="3" fill="#ffd21f"/>
    <rect x="14" y="-25" width="24" height="22" rx="2.5" fill="#2e2e2c" stroke="#121212" stroke-width="1.8"/>
    <rect x="18" y="-21" width="16" height="14" rx="1.5" fill="#c94a38"/>
    <path d="M-26 -42v12m-5-5 5 5 5-5 M26 -42v12m-5-5 5 5 5-5" fill="none" stroke="#121212" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="0" y="54" text-anchor="middle" fill="#121212" font-family="Noto Sans Display" font-weight="800" font-size="11">Ø12 BUZZER + KCD11</text>
  `,
  hatchLid: `
    <rect x="-54" y="10" width="108" height="24" rx="3.5" fill="#ffffff" stroke="#121212" stroke-width="2"/>
    <rect x="-44" y="-16" width="88" height="12" rx="2" fill="#ffd21f" stroke="#121212" stroke-width="2"/>
    <path d="M0 -42v18m-6-6 6 6 6-6" fill="none" stroke="#121212" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="0" y="54" text-anchor="middle" fill="#121212" font-family="Noto Sans Display" font-weight="800" font-size="11.5">SNAP FLUSH HATCH</text>
  `,
  batteryBay: `
    <rect x="-52" y="12" width="104" height="24" rx="3.5" fill="#f5f1e8" stroke="#121212" stroke-width="2"/>
    <rect x="-42" y="-14" width="64" height="22" rx="2.5" fill="#ffffff" stroke="#121212" stroke-width="2"/>
    <rect x="22" y="-12" width="18" height="18" rx="2" fill="#2e2e2c" stroke="#121212" stroke-width="1.8"/>
    <path d="M-10 -40v18m-6-6 6 6 6-6" fill="none" stroke="#121212" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="0" y="54" text-anchor="middle" fill="#121212" font-family="Noto Sans Display" font-weight="800" font-size="11.5">9V BAY + SWITCH ON</text>
  `,
  close: `
    <rect x="-56" y="18" width="112" height="14" rx="2" fill="#f7f1df" stroke="#121212" stroke-width="2"/>
    <circle cx="-18" cy="14" r="4" fill="#3b8459"/><circle cx="18" cy="14" r="4" fill="#c94a38"/>
    <rect x="-56" y="-2" width="112" height="12" rx="2" fill="#e6f2fa" fill-opacity="0.75" stroke="#121212" stroke-width="2"/>
    <rect x="-32" y="10" width="64" height="4.5" fill="#dc955b" stroke="#121212" stroke-width="1.4"/>
    <path d="M0 -40v26m-8-8 8 8 8-8" fill="none" stroke="#121212" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="0" y="54" text-anchor="middle" fill="#121212" font-family="Noto Sans Display" font-weight="800" font-size="12">CIRCUIT CLOSES</text>
  `
};

export default {
  name: 'Burglar Alarm',
  subtitle: 'Monoblock + Acrylic switch · Ages 9–12',
  category: 'Home Security · NCERT Electricity',
  shortDesc: 'Door-mat switch + 3D Monoblock',
  time: '20 min',
  age: '9–12 yrs',
  level: 'Easy',
  levelDots: 1,
  price: '₹449',
  kitImage: 'burglar-alarm-kit-contents.jpg',
  kitImageCaption: 'Bulb 01 · Kit contents',
  comicUrl: 'comic-1.html',
  comicLabel: 'Bulb Comic #1',
  youtubeUrl: 'https://www.youtube.com/watch?v=fKOVR5PbtXI',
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
    '1× 12 mm center copper tape strip + 2× end foam spacer strips + pre-stripped wires A &amp; B',
    '3D-printed Ultra-Compact Monoblock (59.5×50.2 mm) + Snap-In Flush Bottom Hatch Lid',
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
    const wiresGroup = new THREE.Group();
    wiresGroup.add(
      createSixHoleWireTrack({ zPos: -0.75, leadCol: PAL.wireNeg, exitX: EXIT_X }),
      createSixHoleWireTrack({ zPos:  0.75, leadCol: PAL.wirePos, exitX: EXIT_X })
    );
    root.add(wiresGroup);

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
    const mono = createMonoblockAlarm({ position: [3.22, 0, 0.02] });
    const elecGroup = new THREE.Group();
    elecGroup.add(mono.group, ...mono.soundRings);

    // Twin connecting cables from doormat exit straight into Monoblock's board-facing wire ports!
    const matA = new THREE.Vector3(EXIT_X, H + 0.026, -0.75);
    const matB = new THREE.Vector3(EXIT_X, H + 0.026,  0.75);
    const wA = createWire(matA, new THREE.Vector3(0.28, 0.02, 0.18), new THREE.Vector3(-0.26, 0.02, -0.10), mono.ports.portA, PAL.wireNeg);
    const wB = createWire(matB, new THREE.Vector3(0.28, 0.02, -0.18), new THREE.Vector3(-0.26, 0.02, 0.10), mono.ports.portB, PAL.wirePos);
    const leadsGroup = new THREE.Group();
    leadsGroup.add(wA.group, wB.group);
    elecGroup.add(leadsGroup);

    const pulses = createCurrentPulses([wA, wB], elecGroup);
    root.add(elecGroup);

    // 6. Welcome Doormat + 3D Bygga Teen for Field Test
    const doormat = createDoormat(W + 0.42, D + 0.42, 0.14);
    root.add(doormat);

    const person = createByggaPerson();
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
      mono.underWires.visible = false;
      leadsGroup.visible = true;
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
        { letter: 'I', name: 'Snap-in bottom hatch lid',  objects: [mono.lidGroup] },
        { letter: 'J', name: '9V Battery + snap cap',     objects: [mono.batteryGroup, mono.snapCapGroup] },
        { letter: 'K', name: 'Welcome doormat',           objects: [doormat] },
      ],
      onFrame({ isLast, testAmount, elapsed, setFocus }) {
        const alarm = isLast && testAmount > 0.65;
        pulses.update(alarm, elapsed);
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
            r.position.y = 0.76 + u * 0.62;
            r.material.opacity = (1 - u) * 0.65;
          });
        } else {
          mono.buzzerGroup.position.x = mono.bzRestPos.x;
          mono.soundRings.forEach(r => { r.visible = false; r.material.opacity = 0; });
        }
      },
      steps: [
        {
          num: 'intro', eyebrow: 'Overview', time: '20 min', title: 'Burglar Alarm', desc: 'Completed Monoblock + Clear Acrylic Burglar Alarm.',
          hw: null, loupe: null, tab: 'intro',
          cam: [8.0, 5.8, 8.2], target: [0.65, 0.35, 0], zoom: 1.0, need: [],
          apply: () => {
            baseBoard.visible = true; baseBoard.position.y = H / 2; stylePart(baseBoard, { ink: true, tint: 0 });
            wiresGroup.visible = true; wiresGroup.position.y = H;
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
          num: '0', eyebrow: 'Parts overview', time: '20 min build', title: 'Check the parts',
          desc: 'Everything included in the kit—zero soldering, zero glue gun. (Use your own house doormat in Step 8.)',
          hw: null, loupe: null, tab: 'parts',
          cam: [7.8, 6.2, 8.0], target: [0.55, 0.58, 0], zoom: 0.94,
          need: [
            { ico: ICONS.board,     name: '6-hole MDF base',     sub: '3 mm · 100 × 150 mm · R6',     qty: '1×' },
            { ico: ICONS.acrylic,   name: 'Clear Acrylic top',   sub: '2 mm transparent + 1× copper', qty: '1×' },
            { ico: ICONS.foam,      name: 'End foam spacers',    sub: '3 mm · clamps exit wires',     qty: '2×' },
            { ico: ICONS.wire,      name: 'Pre-stripped wires',  sub: '26 AWG bare center + leads',   qty: '2×' },
            { ico: ICONS.monoblock, name: '3D Monoblock + Lid',  sub: '59.5 × 50.2 mm · 1-piece',     qty: '1×' },
            { ico: ICONS.bat,       name: 'Buzzer, KCD11 & 9V',  sub: 'Ø12 mm buzzer + rocker + 9V',  qty: '1×' },
          ],
          apply: () => {
            baseBoard.visible = true; baseBoard.position.y = H / 2; stylePart(baseBoard, { ink: true, tint: 0 });
            wiresGroup.visible = true; wiresGroup.position.y = 0.46;
            spacersGroup.visible = true; spacersGroup.position.y = 0.92; spacersGroup.scale.y = 1;
            spacerParts.forEach(p => stylePart(p, { ink: true, tint: 0 }));
            topPivot.visible = true; topPivot.position.set(0, 1.56, 0); topPivot.rotation.x = 0;
            stylePart(topBoard, { ink: true, tint: 0, opacity: 0.36 });
            copperGroup.visible = true; copperGroup.position.y = 0;
            elecGroup.visible = true; resetMonoFull();
            mono.buzzerGroup.position.y = mono.bzRestPos.y + 0.55;
            mono.switchGroup.position.y = mono.swRestPos.y + 0.55;
            mono.batteryGroup.position.y = mono.batRestPos.y + 0.65;
            mono.lidGroup.position.y = -0.35;
            doormat.visible = false; person.group.visible = false;
          }
        },
        {
          num: '1', eyebrow: 'Step 1 of 8', time: '14 min left', title: 'Stick the center copper strip',
          desc: 'Peel the protective film off the 2 mm clear acrylic sheet and press the single 12 mm copper strip dead-center from edge to edge.',
          hw: { ico: ICONS.copper, qty: '1×' },
          loupe: { art: LOUPE.copper, anchor: [0, 0.12, 0] }, tab: 'build',
          cam: [6.4, 6.2, 6.8], target: [0.10, 0.15, 0], zoom: 1.15,
          need: [
            { ico: ICONS.acrylic, name: '2 mm Clear Acrylic', sub: 'Peel protective film', qty: '1×' },
            { ico: ICONS.copper,  name: '12 mm Copper strip', sub: 'Single center strip',  qty: '1×' },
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
          num: '2', eyebrow: 'Step 2 of 8', time: '12 min left', title: 'Thread wires A & B through 6 holes',
          desc: 'Set the acrylic top aside and take the 6-hole MDF base. Loop each bare copper center tightly across the middle pair of holes, run behind the board, and pop up through the exit holes.',
          hw: { ico: ICONS.wire, qty: '2×' },
          loupe: { art: LOUPE.wires, anchor: [0.25, 0.10, 0.75] }, tab: 'build', animSpeed: 0.52,
          cam: [7.6, 6.8, 7.8], target: [0.15, 0.12, -0.75], zoom: 0.90,
          need: [
            { ico: ICONS.board, name: '6-hole MDF base',  sub: '3 mm laser-cut · 6× Ø2.5 mm', qty: '1×' },
            { ico: ICONS.wire,  name: 'Wires A & B',      sub: 'Bare bridge on top face',       qty: '2×' },
          ],
          apply: (t) => {
            const b1 = easeOut(t / 0.36);
            topPivot.visible = true; topPivot.position.set(0, ACRYLIC_H / 2, -3.15 * b1); topPivot.rotation.x = Math.PI;
            stylePart(topBoard, { ink: false, tint: 0, opacity: 0.30 });
            copperGroup.visible = true; copperGroup.position.y = 0;

            const b2 = easeOut((t - 0.36) / 0.32);
            baseBoard.visible = t >= 0.36; baseBoard.position.y = H / 2 + 1.10 * (1 - b2);
            stylePart(baseBoard, { ink: true, tint: 0.34 - b2 * 0.10, opacity: Math.min(1, b2 * 1.6) });

            const b3 = easeOut((t - 0.68) / 0.32);
            wiresGroup.visible = t >= 0.68; wiresGroup.position.y = H + 0.90 * (1 - b3);
            spacersGroup.visible = false; elecGroup.visible = false; doormat.visible = false; person.group.visible = false;
          }
        },
        {
          num: '3', eyebrow: 'Step 3 of 8', time: '10 min left', title: 'Stick the 2 end foam spacers',
          desc: 'Press the two springy foam strips along the left and right ends of the MDF base. The right strip lands right over the exit holes to clamp both wires permanently!',
          hw: { ico: ICONS.foam, qty: '2×' },
          loupe: { art: LOUPE.spacer, anchor: [W / 2 - 0.26, 0.20, 0.35] }, tab: 'build',
          cam: [7.8, 6.6, 8.0], target: [0.15, 0.2, -0.65], zoom: 0.92,
          need: [{ ico: ICONS.foam, name: 'Foam spacer strip', sub: '3 mm · left & right ends', qty: '2×' }],
          apply: (t) => {
            const e = easeOut(t);
            topPivot.visible = true; topPivot.position.set(0, ACRYLIC_H / 2, -3.15); topPivot.rotation.x = Math.PI;
            stylePart(topBoard, { ink: false, tint: 0, opacity: 0.30 }); copperGroup.visible = true; copperGroup.position.y = 0;
            baseBoard.visible = true; baseBoard.position.y = H / 2; stylePart(baseBoard, { ink: false, tint: 0 });
            wiresGroup.visible = true; wiresGroup.position.y = H;
            spacersGroup.visible = true; spacersGroup.position.y = H + 0.9 * (1 - e); spacersGroup.scale.y = 1;
            spacerParts.forEach(p => stylePart(p, { ink: true, tint: 0.42 - e * 0.12 }));
            elecGroup.visible = false; doormat.visible = false; person.group.visible = false;
          }
        },
        {
          num: '4', eyebrow: 'Step 4 of 8', time: '8 min left', title: 'Flip & stack the clear acrylic top',
          desc: 'Flip the clear acrylic sheet copper-side DOWN onto the two foam spacers. Look straight through the acrylic to check that the copper strip hovers 3 mm above both bare wires!',
          hw: { ico: ICONS.acrylic, qty: '1×' },
          loupe: { art: LOUPE.flip, anchor: [0.3, 0.28, 0.4] }, tab: 'build',
          cam: [7.2, 4.8, 7.4], target: [0.15, 0.35, 0], zoom: 1.04,
          need: [{ ico: ICONS.acrylic, name: 'Clear Acrylic + copper', sub: 'Copper side DOWN', qty: '1×' }],
          apply: (t, { xrayMode }) => {
            const e = easeOut(t);
            baseBoard.visible = true; baseBoard.position.y = H / 2; stylePart(baseBoard, { ink: false, tint: 0 });
            wiresGroup.visible = true; wiresGroup.position.y = H;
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
          num: '5', eyebrow: 'Step 5 of 8', time: '6 min left', title: 'Snap buzzer & rocker switch',
          desc: 'Set the 3D-printed Monoblock beside the switch pad. Press the Ø12 mm active buzzer into the yellow-ringed bore and click the KCD11 ON/OFF rocker switch into the right slot.',
          hw: { ico: ICONS.switch, qty: '2×' },
          loupe: { art: LOUPE.bridgeParts, anchor: [2.78, 0.68, 0.02] }, tab: 'build', animSpeed: 0.68,
          cam: [7.2, 5.2, 7.6], target: [2.85, 0.42, 0.10], zoom: 1.24,
          need: [
            { ico: ICONS.monoblock, name: '3D-printed Monoblock', sub: 'Front Control Bridge',     qty: '1×' },
            { ico: ICONS.buz,       name: 'Ø12 mm Active buzzer', sub: 'Press into circular bore', qty: '1×' },
            { ico: ICONS.switch,    name: 'KCD11 Rocker switch',  sub: 'Clicks flush into slot',   qty: '1×' },
          ],
          apply: (t, { xrayMode }) => {
            baseBoard.visible = true; baseBoard.position.y = H / 2; stylePart(baseBoard, { ink: false, tint: 0 });
            wiresGroup.visible = true; wiresGroup.position.y = H;
            spacersGroup.visible = true; spacersGroup.position.y = H; spacersGroup.scale.y = 1;
            spacerParts.forEach(p => stylePart(p, { ink: false, tint: 0 }));
            topPivot.visible = true; topPivot.position.set(0, restY, 0); topPivot.rotation.x = 0;
            stylePart(topBoard, { ink: false, tint: 0, opacity: xrayMode ? 0.18 : 0.34 });
            copperGroup.visible = true; copperGroup.position.y = 0;

            elecGroup.visible = true;
            mono.group.visible = true;
            mono.unitPivot.position.set(0, 0, 0);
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
            leadsGroup.visible = false;
            doormat.visible = false; person.group.visible = false;
          }
        },
        {
          num: '6', eyebrow: 'Step 6 of 8', time: '4 min left', title: 'Plug underside wires & snap lid',
          desc: 'Flip the Monoblock upside-down to reveal the open wiring bay. Route doormat leads A & B through the twin front ports, connect the Dupont plugs, and click the yellow bottom hatch lid flush!',
          hw: { ico: ICONS.lid, qty: '1×' },
          loupe: { art: LOUPE.hatchLid, anchor: [2.78, 0.72, 0.02] }, tab: 'build', animSpeed: 0.68,
          cam: [7.0, 5.4, 7.6], target: [2.85, 0.45, 0.05], zoom: 1.24,
          need: [
            { ico: ICONS.wire, name: 'Underside Dupont plugs', sub: 'Route via twin front ports', qty: '1×' },
            { ico: ICONS.lid,  name: 'Snap-in bottom hatch',   sub: '4 friction tabs · sits flush', qty: '1×' },
          ],
          apply: (t, { xrayMode }) => {
            baseBoard.visible = true; baseBoard.position.y = H / 2; stylePart(baseBoard, { ink: false, tint: 0 });
            wiresGroup.visible = true; wiresGroup.position.y = H;
            spacersGroup.visible = true; spacersGroup.position.y = H; spacersGroup.scale.y = 1;
            spacerParts.forEach(p => stylePart(p, { ink: false, tint: 0 }));
            topPivot.visible = true; topPivot.position.set(0, restY, 0); topPivot.rotation.x = 0;
            stylePart(topBoard, { ink: false, tint: 0, opacity: xrayMode ? 0.18 : 0.34 });
            copperGroup.visible = true; copperGroup.position.y = 0;

            elecGroup.visible = true;
            mono.group.visible = true;
            // Phase 1: Flip Monoblock cleanly upside-down (0 -> PI) to expose underside wiring cavity!
            const p1 = easeOut(t / 0.45);
            mono.unitPivot.rotation.set(Math.PI * p1, 0, 0);
            mono.unitPivot.position.set(0, 0.69 * p1 + Math.sin(p1 * Math.PI) * 0.42, 0);
            mono.bodyGroup.visible = true;
            mono.buzzerGroup.visible = true; mono.buzzerGroup.position.copy(mono.bzRestPos);
            mono.switchGroup.visible = true; mono.switchGroup.position.copy(mono.swRestPos);
            mono.rockerPivot.rotation.x = -0.22;
            mono.underWires.visible = p1 > 0.4;
            // Phase 2: Snap flush yellow hatch lid into the open cavity (note: local -Y is world +Y when flipped!)
            const p2 = easeOut((t - 0.48) / 0.52);
            mono.lidGroup.visible = t >= 0.48;
            mono.lidGroup.position.set(mono.lidRestPos.x, mono.lidRestPos.y - 0.85 * (1 - p2), mono.lidRestPos.z);
            mono.batteryGroup.visible = false;
            mono.snapCapGroup.visible = false;
            leadsGroup.visible = false;
            doormat.visible = false; person.group.visible = false;
          }
        },
        {
          num: '7', eyebrow: 'Step 7 of 8', time: '2 min left', title: 'Click in 9V battery & arm switch',
          desc: 'Set the Monoblock upright on the desk. Press the 9V battery into the rear flex-spring bay, snap on the 9V connector cap, and flip the red KCD11 rocker switch to ON!',
          hw: { ico: ICONS.bat, qty: '1×' },
          loupe: { art: LOUPE.batteryBay, anchor: [3.52, 0.45, 0.02] }, tab: 'build', animSpeed: 0.68,
          cam: [8.0, 5.8, 8.2], target: [1.25, 0.42, 0.05], zoom: 1.02,
          need: [
            { ico: ICONS.bat,    name: '9V Battery + snap cap', sub: 'Clicks into flex-spring bay', qty: '1×' },
            { ico: ICONS.switch, name: 'Arm KCD11 switch',      sub: 'Flip rocker to ON (I)',       qty: '1×' },
          ],
          apply: (t, { xrayMode }) => {
            baseBoard.visible = true; baseBoard.position.y = H / 2; stylePart(baseBoard, { ink: false, tint: 0 });
            wiresGroup.visible = true; wiresGroup.position.y = H;
            spacersGroup.visible = true; spacersGroup.position.y = H; spacersGroup.scale.y = 1;
            spacerParts.forEach(p => stylePart(p, { ink: false, tint: 0 }));
            topPivot.visible = true; topPivot.position.set(0, restY, 0); topPivot.rotation.x = 0;
            stylePart(topBoard, { ink: false, tint: 0, opacity: xrayMode ? 0.18 : 0.34 });
            copperGroup.visible = true; copperGroup.position.y = 0;

            elecGroup.visible = true;
            mono.group.visible = true;
            // Phase 1: Set Monoblock upright & drop 9V battery into rear bay
            const p1 = easeOut(t / 0.50);
            mono.unitPivot.rotation.set(Math.PI * (1 - p1), 0, 0);
            mono.unitPivot.position.set(0, 0.69 * (1 - p1) + Math.sin(p1 * Math.PI) * 0.35, 0);
            mono.bodyGroup.visible = true;
            mono.buzzerGroup.visible = true; mono.buzzerGroup.position.copy(mono.bzRestPos);
            mono.switchGroup.visible = true; mono.switchGroup.position.copy(mono.swRestPos);
            mono.lidGroup.visible = true; mono.lidGroup.position.copy(mono.lidRestPos);
            mono.underWires.visible = false;
            leadsGroup.visible = p1 > 0.7;

            // Phase 2: Battery + snap cap drop in & rocker clicks ON!
            const p2 = easeOut((t - 0.45) / 0.55);
            mono.batteryGroup.visible = t >= 0.45;
            mono.batteryGroup.position.set(mono.batRestPos.x, mono.batRestPos.y + 0.95 * (1 - p2), mono.batRestPos.z);
            mono.snapCapGroup.visible = t >= 0.45;
            mono.snapCapGroup.position.set(mono.snapRestPos.x + 0.35 * (1 - p2), mono.snapRestPos.y + 0.95 * (1 - p2), mono.snapRestPos.z);
            mono.rockerPivot.rotation.x = -0.22 + 0.44 * p2;
            doormat.visible = false; person.group.visible = false;
          }
        },
        {
          num: '8', eyebrow: 'Step 8 of 8 · Field Test', time: 'Ready!', title: 'Hide under mat & test',
          desc: 'Place the doormat over the clear-acrylic sensor pad. Hold the test button—or click the 3D mat—to step on the mat and trigger the Monoblock alarm!',
          hw: { ico: ICONS.mat, qty: '1×' },
          loupe: { art: LOUPE.close, anchor: [0.2, 0.36, 0.2] }, tab: 'test',
          cam: [11.8, 8.6, 12.6], target: [0.35, 2.85, -0.55], zoom: 0.56,
          need: [{ ico: ICONS.mat, name: 'Welcome doormat', sub: 'Hides the switch', qty: '1×' }],
          apply: (t, { xrayMode, testAmount }) => {
            const e = easeOut(t);
            const drop = testAmount * (GAP * 0.78);
            baseBoard.visible = true; baseBoard.position.y = H / 2; stylePart(baseBoard, { ink: false, tint: 0 });
            wiresGroup.visible = true; wiresGroup.position.y = H;
            spacersGroup.visible = true; spacersGroup.position.y = H; spacersGroup.scale.y = 1 - testAmount * 0.78;
            spacerParts.forEach(p => stylePart(p, { ink: false, tint: 0 }));
            topPivot.visible = true; topPivot.position.set(0, restY - drop, 0); topPivot.rotation.x = 0;
            stylePart(topBoard, { ink: false, tint: 0, opacity: xrayMode ? 0.18 : 0.34 });
            copperGroup.visible = true; copperGroup.position.y = 0;
            elecGroup.visible = true; resetMonoFull();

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
