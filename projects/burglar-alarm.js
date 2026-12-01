import * as THREE from 'three';
import {
  PAL, stylePart, ICONS,
  createMdfBoard, createCopperStrip, createBareWireTrack,
  createFoamSpacer, createDupontMate, createBattery9V,
  createPiezoBuzzer, createDoormat, createMdfAlarmDock, createByggaPerson
} from '../engine/parts.js?v=33';
import { createWire, createCurrentPulses } from '../engine/wires.js';
import { easeOut } from '../engine/viewer.js';

const LOUPE = {
  copper: `
    <rect x="-56" y="14" width="112" height="20" rx="2" fill="#ffffff" stroke="#121212" stroke-width="2"/>
    <rect x="-36" y="-14" width="72" height="12" rx="1.5" fill="#dc955b" stroke="#121212" stroke-width="2"/>
    <path d="M0 -48v24m-8-8 8 8 8-8" fill="none" stroke="#121212" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="0" y="56" text-anchor="middle" fill="#52514d" font-family="Noto Sans" font-weight="600" font-size="11">Press flat · no bubbles</text>
  `,
  wires: `
    <rect x="-58" y="12" width="116" height="22" rx="2" fill="#ffffff" stroke="#121212" stroke-width="2"/>
    <line x1="-50" y1="6" x2="50" y2="6" stroke="#dc955b" stroke-width="3.5" stroke-linecap="round"/>
    <rect x="-42" y="-1" width="16" height="14" fill="#f7f1df" stroke="#121212" stroke-width="1.6"/>
    <rect x="26" y="-1" width="16" height="14" fill="#f7f1df" stroke="#121212" stroke-width="1.6"/>
    <text x="0" y="-22" text-anchor="middle" fill="#121212" font-family="Noto Sans Display" font-weight="800" font-size="13">BARE COPPER</text>
    <text x="0" y="54" text-anchor="middle" fill="#52514d" font-family="Noto Sans" font-weight="600" font-size="11">Keep A &amp; B apart</text>
  `,
  spacer: `
    <rect x="-56" y="16" width="112" height="16" rx="2" fill="#ffffff" stroke="#121212" stroke-width="2"/>
    <rect x="-46" y="-8" width="24" height="24" fill="#ffffff" stroke="#121212" stroke-width="2"/>
    <rect x="22" y="-8" width="24" height="24" fill="#ffffff" stroke="#121212" stroke-width="2"/>
    <path d="M0 -8v22m-5-17 5-5 5 5m-10 12 5 5 5-5" fill="none" stroke="#121212" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="0" y="-22" text-anchor="middle" fill="#121212" font-family="Noto Sans Display" font-weight="800" font-size="13">3 mm GAP</text>
    <text x="0" y="54" text-anchor="middle" fill="#52514d" font-family="Noto Sans" font-weight="600" font-size="11">Outer edges only</text>
  `,
  flip: `
    <rect x="-56" y="20" width="112" height="14" rx="2" fill="#ffffff" stroke="#121212" stroke-width="2"/>
    <circle cx="-18" cy="16" r="3.5" fill="#3b8459"/><circle cx="18" cy="16" r="3.5" fill="#c94a38"/>
    <rect x="-56" y="-22" width="112" height="14" rx="2" fill="#f7f1df" stroke="#121212" stroke-width="2"/>
    <rect x="-34" y="-8" width="68" height="6" fill="#dc955b" stroke="#121212" stroke-width="1.5"/>
    <path d="M0 -46v16m-7-7 7 7 7-7" fill="none" stroke="#121212" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="0" y="54" text-anchor="middle" fill="#52514d" font-family="Noto Sans" font-weight="600" font-size="11">Copper side DOWN</text>
  `,
  snap: `
    <rect x="-34" y="-4" width="68" height="46" rx="4" fill="#ffffff" stroke="#121212" stroke-width="2"/>
    <rect x="-34" y="-4" width="68" height="14" fill="#f7f1df" stroke="#121212" stroke-width="2"/>
    <circle cx="-14" cy="-10" r="6" fill="#ffffff" stroke="#121212" stroke-width="1.8"/>
    <circle cx="14" cy="-10" r="6" fill="#ffffff" stroke="#121212" stroke-width="1.8"/>
    <path d="M0 -48v24m-7-7 7 7 7-7" fill="none" stroke="#121212" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="-14" y="28" text-anchor="middle" fill="#c94a38" font-family="Noto Sans Display" font-weight="800" font-size="15">+</text>
    <text x="14" y="28" text-anchor="middle" fill="#121212" font-family="Noto Sans Display" font-weight="800" font-size="15">−</text>
  `,
  dockPads: `
    <rect x="-54" y="14" width="108" height="16" rx="2.5" fill="#f7f1df" stroke="#121212" stroke-width="2"/>
    <rect x="-36" y="4" width="22" height="10" rx="1.5" fill="#ffffff" stroke="#121212" stroke-width="1.8"/>
    <rect x="14" y="4" width="22" height="10" rx="1.5" fill="#ffffff" stroke="#121212" stroke-width="1.8"/>
    <path d="M-25 -32v24m-6-6 6 6 6-6" fill="none" stroke="#121212" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M25 -32v24m-6-6 6 6 6-6" fill="none" stroke="#121212" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="0" y="52" text-anchor="middle" fill="#121212" font-family="Noto Sans Display" font-weight="800" font-size="11.5">2× FOAM PADS</text>
  `,
  dockSides: `
    <rect x="-54" y="18" width="108" height="14" rx="2.5" fill="#f7f1df" stroke="#121212" stroke-width="2"/>
    <rect x="-44" y="-14" width="12" height="32" rx="1.5" fill="#f7f1df" stroke="#121212" stroke-width="2"/>
    <rect x="32" y="-14" width="12" height="32" rx="1.5" fill="#f7f1df" stroke="#121212" stroke-width="2"/>
    <path d="M-38 -42v22m-5-5 5 5 5-5" fill="none" stroke="#121212" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M38 -42v22m-5-5 5 5 5-5" fill="none" stroke="#121212" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="0" y="52" text-anchor="middle" fill="#121212" font-family="Noto Sans Display" font-weight="800" font-size="11">WIRE GAP FACES MAT</text>
  `,
  dockDeck: `
    <rect x="-54" y="14" width="108" height="16" rx="2.5" fill="#f7f1df" stroke="#121212" stroke-width="2"/>
    <rect x="-36" y="-8" width="24" height="22" rx="2" fill="#f2efe7" stroke="#121212" stroke-width="1.8"/>
    <circle cx="24" cy="4" r="10" fill="#ffffff" stroke="#121212" stroke-width="1.8"/>
    <rect x="-54" y="-26" width="108" height="10" rx="2" fill="#f7f1df" stroke="#121212" stroke-width="2"/>
    <path d="M0 -48v16m-6-6 6 6 6-6" fill="none" stroke="#121212" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="0" y="52" text-anchor="middle" fill="#52514d" font-family="Noto Sans" font-weight="600" font-size="11">Snap perforated deck</text>
  `,
  close: `
    <rect x="-56" y="18" width="112" height="14" rx="2" fill="#ffffff" stroke="#121212" stroke-width="2"/>
    <circle cx="-18" cy="14" r="4" fill="#3b8459"/><circle cx="18" cy="14" r="4" fill="#c94a38"/>
    <rect x="-56" y="-4" width="112" height="14" rx="2" fill="#f7f1df" stroke="#121212" stroke-width="2"/>
    <rect x="-34" y="10" width="68" height="5" fill="#dc955b" stroke="#121212" stroke-width="1.4"/>
    <path d="M0 -42v26m-8-8 8 8 8-8" fill="none" stroke="#121212" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="0" y="54" text-anchor="middle" fill="#121212" font-family="Noto Sans Display" font-weight="800" font-size="12">CIRCUIT CLOSES</text>
  `
};

export default {
  name: 'BURGLAR ALARM',
  subtitle: 'Door-mat switch · Ages 9–12',
  category: 'Home Security · NCERT Electricity',
  shortDesc: 'Door-mat pressure switch',
  time: '20 min',
  age: '9–12 yrs',
  level: 'Easy',
  levelDots: 1,
  price: '₹449',
  kitImage: 'packaging-01-concept-a.jpg?v=2',
  kitImageCaption: 'Bulb 01 · Concept A waterproof matte box · Made in Nagercoil, TN',
  comicUrl: 'comic-1.html',
  comicLabel: 'Bulb Comic #1',
  youtubeUrl: 'https://www.youtube.com/watch?v=fKOVR5PbtXI',
  testButtonLabel: 'Hold to step on doormat',
  testClosedLabel: 'CLOSED — BEEEEEP!',
  beepFreq: 2350,
  beepType: 'square',
  beforeYouStart: [
    { icon: '⚡', html: 'Clear a flat table. Everything is <b>plug-and-play</b>—no soldering or glue gun needed.' },
    { icon: '📦', html: '<b>11 parts</b> (including the <b>4-piece MDF Alarm Dock</b>) assembled in <b>8 steps</b>.' },
    { icon: '📖', html: 'Optional: read <b>Bulb Comics #1</b> first to see how Ravi &amp; Akka invented it.' }
  ],
  kitIncludes: [
    '2× laser-cut rounded MDF doormat boards + 4-piece snap-fit MDF Alarm Dock',
    '2× edge-to-edge copper strips + 4× foam spacers + 2× dock mounting foam pads',
    'Pre-stripped bare wires A &amp; B + plug-and-play Dupont jumper leads',
    'QC-tested 9V battery, snap cap &amp; active piezo buzzer + <b>Explain to Judge</b> sheet'
  ],

  buildScene(scene) {
    const root = new THREE.Group();
    root.position.set(-0.45, 0, 0);
    scene.add(root);

    const W = 3.8, D = 2.7, H = 0.06, GAP = 0.24;
    const EXIT_X = W / 2 + 0.30;

    // 1. Assemble purely from shared /engine/parts.js!
    const baseBoard = createMdfBoard(W, D, H, 0.18);
    root.add(baseBoard);

    const wiresGroup = new THREE.Group();
    wiresGroup.add(
      createBareWireTrack({ boardW: W, zPos: -0.48, leadCol: PAL.wireNeg, exitX: EXIT_X }),
      createBareWireTrack({ boardW: W, zPos:  0.48, leadCol: PAL.wirePos, exitX: EXIT_X })
    );
    root.add(wiresGroup);

    const spacersGroup = new THREE.Group();
    const spacerParts = [
      { w: W - 0.12, d: 0.26, x: 0, z: -D / 2 + 0.18 },
      { w: W - 0.12, d: 0.26, x: 0, z:  D / 2 - 0.18 },
      { w: 0.26, d: D - 0.76, x: -W / 2 + 0.18, z: 0 },
      { w: 0.26, d: D - 0.76, x:  W / 2 - 0.18, z: 0 },
    ].map(s => {
      const p = createFoamSpacer(s.w, s.d, GAP);
      p.position.set(s.x, GAP / 2, s.z);
      spacersGroup.add(p);
      return p;
    });
    root.add(spacersGroup);

    const topPivot = new THREE.Group();
    const topBoard = createMdfBoard(W, D, H, 0.18);
    topPivot.add(topBoard);
    const copperGroup = new THREE.Group();
    [-0.82, 0.82].forEach(x => {
      const strip = createCopperStrip(0.38, D - 0.04, 0.022);
      strip.position.set(x, -H / 2 - 0.012, 0);
      copperGroup.add(strip);
    });
    topPivot.add(copperGroup);
    root.add(topPivot);

    // Electronics + 4-Piece Perforated MDF Alarm Dock from shared /engine/parts.js!
    const dock = createMdfAlarmDock({ position: [3.16, 0, 0.06] });
    const elecGroup = new THREE.Group();
    const bat = createBattery9V({ position: dock.batPos, rotationY: 0 });
    const buz = createPiezoBuzzer({ position: dock.buzPos });
    const mateA = createDupontMate(); mateA.position.set(EXIT_X + 0.17, H + 0.032, -0.48);
    const mateB = createDupontMate(); mateB.position.set(EXIT_X + 0.17, H + 0.032,  0.48);

    // Continuous port-to-port wires routed cleanly through the left dock wire-exit gap!
    const matA = new THREE.Vector3(EXIT_X + 0.25, H + 0.032, -0.48);
    const matB = new THREE.Vector3(EXIT_X + 0.25, H + 0.032,  0.48);
    const w1 = createWire(bat.ports.plus,  new THREE.Vector3(0.42, 0.25, 0.22), new THREE.Vector3(0.44, 0.28, -0.15), buz.ports.plus, PAL.wirePos);
    const w2 = createWire(buz.ports.minus, new THREE.Vector3(-0.26, 0.03, 0.02), new THREE.Vector3(0.24, 0.03, 0.03), matB, PAL.wirePos);
    const w3 = createWire(matA, new THREE.Vector3(0.24, 0.03, -0.02), new THREE.Vector3(-0.34, 0.42, -0.08), bat.ports.minus, PAL.wireNeg);
    const wiresRunGroup = new THREE.Group();
    wiresRunGroup.add(mateA, mateB, w1.group, w2.group, w3.group);

    elecGroup.add(dock.group, bat.group, buz.group, wiresRunGroup, ...buz.soundRings);
    const pulses = createCurrentPulses([w1, w2, w3], elecGroup);
    root.add(elecGroup);

    const doormat = createDoormat(W + 0.4, D + 0.4, 0.14);
    root.add(doormat);

    const person = createByggaPerson();
    person.group.scale.setScalar(2.35); // True real-world teen-to-doormat proportion!
    person.group.visible = false;
    root.add(person.group);

    const restY = H + GAP + H / 2;

    const resetDockFull = () => {
      dock.group.visible = true;
      dock.base.visible = true; dock.base.position.y = H / 2;
      dock.foamPads.visible = true; dock.foamPads.position.y = 0;
      dock.sides.visible = true; dock.sides.position.y = 0;
      dock.topDeck.visible = true; dock.topDeck.position.y = 0;
      bat.group.visible = true; bat.group.position.y = dock.batPos[1];
      buz.group.visible = true; buz.group.position.y = dock.buzPos[1];
      wiresRunGroup.visible = true; wiresRunGroup.position.y = 0;
    };

    let wasZooming = false;
    return {
      root,
      clickableMesh: doormat.userData.mesh,
      hoverables: [
        { letter: 'A', name: 'Base MDF board',        objects: [baseBoard] },
        { letter: 'B', name: 'Top MDF board',         objects: [topBoard] },
        { letter: 'C', name: 'Copper tape strips',    objects: [copperGroup] },
        { letter: 'D', name: 'Bare wires A & B',      objects: [wiresGroup] },
        { letter: 'E', name: 'Foam spacers (3 mm)',   objects: [spacersGroup] },
        { letter: 'F', name: '4-piece MDF Alarm Dock',objects: [dock.group] },
        { letter: 'G', name: '9V Battery + snap cap', objects: [bat.group] },
        { letter: 'H', name: 'Active piezo buzzer',   objects: [buz.group] },
        { letter: 'I', name: 'Welcome doormat',       objects: [doormat] },
      ],
      onFrame({ isLast, testAmount, elapsed, setFocus }) {
        const alarm = isLast && testAmount > 0.65;
        pulses.update(alarm, elapsed);
        if (isLast && setFocus && (testAmount > 0.005 || wasZooming)) {
          wasZooming = testAmount > 0.005;
          // Smoothly zoom from full real-scale person down onto the doormat + stepping sneakers + vibrating MDF Alarm Dock!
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
          buz.group.position.x = buz.baseX + Math.sin(elapsed * 75) * 0.022;
          buz.soundRings.forEach((r, i) => {
            const u = (elapsed * 2.0 + i * 0.33) % 1;
            r.visible = true;
            r.scale.setScalar(1 + u * 3.4);
            r.position.y = 0.52 + u * 0.6;
            r.material.opacity = (1 - u) * 0.65;
          });
        } else {
          buz.group.position.x = buz.baseX;
          buz.soundRings.forEach(r => { r.visible = false; r.material.opacity = 0; });
        }
      },
      steps: [
        {
          num: 'intro', eyebrow: 'Overview', time: '20 min', title: 'BURGLAR ALARM', desc: 'Completed Door-Mat Burglar Alarm.',
          hw: null, loupe: null, tab: 'intro',
          cam: [8.0, 5.8, 8.2], target: [0.65, 0.35, 0], zoom: 1.0, need: [],
          apply: () => {
            baseBoard.visible = true; baseBoard.position.y = H / 2; stylePart(baseBoard, { ink: true, tint: 0 });
            wiresGroup.visible = true; wiresGroup.position.y = H;
            spacersGroup.visible = true; spacersGroup.position.y = H; spacersGroup.scale.y = 1;
            spacerParts.forEach(p => stylePart(p, { ink: true, tint: 0 }));
            topPivot.visible = true; topPivot.position.set(0, restY, 0); topPivot.rotation.x = 0; stylePart(topBoard, { ink: true, tint: 0 });
            copperGroup.visible = true; copperGroup.position.y = 0;
            elecGroup.visible = true; elecGroup.position.x = 0; resetDockFull();
            doormat.visible = false; person.group.visible = false;
          }
        },
        {
          num: '0', eyebrow: 'Parts overview', time: '20 min build', title: 'Check the parts',
          desc: 'Everything included in the kit—no soldering or glue gun needed. (Use your own house doormat in Step 8.)',
          hw: null, loupe: null, tab: 'parts',
          cam: [7.8, 6.2, 8.0], target: [0.55, 0.58, 0], zoom: 0.94,
          need: [
            { ico: ICONS.board,  name: 'MDF switch boards',   sub: 'Base + top · 3 mm rounded',     qty: '2×' },
            { ico: ICONS.dock,   name: 'MDF Alarm Dock',      sub: '4 snap-fit pieces · perforated', qty: '1×' },
            { ico: ICONS.copper, name: 'Copper tape strips',  sub: 'Edge-to-edge bridge',            qty: '2×' },
            { ico: ICONS.foam,   name: 'Foam spacers & pads', sub: '4× edge strips + 2× dock pads',  qty: '6×' },
            { ico: ICONS.wire,   name: 'Bare wires A & B',    sub: '26 AWG + Dupont jumpers',        qty: '2×' },
            { ico: ICONS.bat,    name: '9V battery + buzzer', sub: 'With snap connector',            qty: '1×' },
          ],
          apply: () => {
            baseBoard.visible = true; baseBoard.position.y = H / 2; stylePart(baseBoard, { ink: true, tint: 0 });
            wiresGroup.visible = true; wiresGroup.position.y = 0.48;
            spacersGroup.visible = true; spacersGroup.position.y = 0.96; spacersGroup.scale.y = 1;
            spacerParts.forEach(p => stylePart(p, { ink: true, tint: 0 }));
            topPivot.visible = true; topPivot.position.set(0, 1.62, 0); topPivot.rotation.x = 0; stylePart(topBoard, { ink: true, tint: 0 });
            copperGroup.visible = true; copperGroup.position.y = 0;
            elecGroup.visible = true; elecGroup.position.x = 0.15; resetDockFull();
            dock.topDeck.position.y = 0.55;
            doormat.visible = false; person.group.visible = false;
          }
        },
        {
          num: '1', eyebrow: 'Step 1 of 8', time: '18 min left', title: 'Stick the copper strips',
          desc: 'Lay the top MDF board face-down and press both copper tape strips smoothly from edge to edge.',
          hw: { ico: ICONS.copper, qty: '2×' },
          loupe: { art: LOUPE.copper, anchor: [0.82, 0.10, 0] }, tab: 'build',
          cam: [6.4, 6.2, 6.8], target: [0.15, 0.15, 0], zoom: 1.15,
          need: [
            { ico: ICONS.board, name: 'Top MDF board', sub: 'Face-down', qty: '1×' },
            { ico: ICONS.copper, name: 'Copper tape strip', sub: 'Edge to edge', qty: '2×' },
          ],
          apply: (t) => {
            const e = easeOut(t);
            baseBoard.visible = false; wiresGroup.visible = false; spacersGroup.visible = false; elecGroup.visible = false; doormat.visible = false; person.group.visible = false;
            topPivot.visible = true; topPivot.position.set(0, H / 2, 0); topPivot.rotation.x = Math.PI;
            // Bygga rule: newly placed board gets subtle warm tint (0.34 -> 0.24) + bold INK!
            stylePart(topBoard, { ink: true, tint: 0.34 - e * 0.10 });
            copperGroup.visible = true; copperGroup.position.y = -0.95 * (1 - e);
          }
        },
        {
          num: '2', eyebrow: 'Step 2 of 8', time: '16 min left', title: 'Tape bare wires A & B',
          desc: 'Set the top board aside and take the second (base) board. Stretch both bare copper wires parallel across it with a clear gap between them.',
          hw: { ico: ICONS.wire, qty: '2×' },
          loupe: { art: LOUPE.wires, anchor: [0.2, 0.10, 0.48] }, tab: 'build', animSpeed: 0.52,
          cam: [7.6, 6.8, 7.8], target: [0.15, 0.12, -0.85], zoom: 0.90,
          need: [
            { ico: ICONS.board, name: 'Base MDF board', sub: 'Second board (bottom)', qty: '1×' },
            { ico: ICONS.wire, name: 'Bare copper wire', sub: '26 AWG · stripped center', qty: '2×' },
          ],
          apply: (t) => {
            const b1 = easeOut(t / 0.36);
            topPivot.visible = true; topPivot.position.set(0, H / 2, -3.35 * b1); topPivot.rotation.x = Math.PI;
            // Still / prior board: pure crisp white (tint = 0) + muted INK_OLD
            stylePart(topBoard, { ink: false, tint: 0 }); copperGroup.visible = true; copperGroup.position.y = 0;

            const b2 = easeOut((t - 0.36) / 0.32);
            baseBoard.visible = t >= 0.36; baseBoard.position.y = H / 2 + 1.15 * (1 - b2);
            // Moving / newly added board: Bygga 0.34 -> 0.24 tint + bold INK
            stylePart(baseBoard, { ink: true, tint: 0.34 - b2 * 0.10, opacity: Math.min(1, b2 * 1.6) });

            const b3 = easeOut((t - 0.68) / 0.32);
            wiresGroup.visible = t >= 0.68; wiresGroup.position.y = H + 0.95 * (1 - b3);
            spacersGroup.visible = false; elecGroup.visible = false; doormat.visible = false; person.group.visible = false;
          }
        },
        {
          num: '3', eyebrow: 'Step 3 of 8', time: '14 min left', title: 'Place 4 foam spacers',
          desc: 'Stick the four springy foam strips along the outer edges of the base board, clear of the wires.',
          hw: { ico: ICONS.foam, qty: '4×' },
          loupe: { art: LOUPE.spacer, anchor: [0.6, 0.22, D / 2 - 0.18] }, tab: 'build',
          cam: [7.8, 6.6, 8.0], target: [0.15, 0.2, -0.75], zoom: 0.90,
          need: [{ ico: ICONS.foam, name: 'Foam spacer strip', sub: '3 mm · outer edges', qty: '4×' }],
          apply: (t) => {
            const e = easeOut(t);
            topPivot.visible = true; topPivot.position.set(0, H / 2, -3.35); topPivot.rotation.x = Math.PI;
            stylePart(topBoard, { ink: false, tint: 0 }); copperGroup.visible = true; copperGroup.position.y = 0;
            baseBoard.visible = true; baseBoard.position.y = H / 2; stylePart(baseBoard, { ink: false, tint: 0 });
            wiresGroup.visible = true; wiresGroup.position.y = H;
            spacersGroup.visible = true; spacersGroup.position.y = H + 0.9 * (1 - e); spacersGroup.scale.y = 1;
            spacerParts.forEach(p => stylePart(p, { ink: true, tint: 0.42 - e * 0.12 }));
            elecGroup.visible = false; doormat.visible = false; person.group.visible = false;
          }
        },
        {
          num: '4', eyebrow: 'Step 4 of 8', time: '11 min left', title: 'Flip and stack the top board',
          desc: 'Pick up the top board from the side, flip it so the copper strips face down, and rest it gently on the foam spacers.',
          hw: { ico: ICONS.board, qty: '1×' },
          loupe: { art: LOUPE.flip, anchor: [0.4, 0.30, D / 2 - 0.1] }, tab: 'build',
          cam: [7.2, 4.8, 7.4], target: [0.15, 0.35, 0], zoom: 1.04,
          need: [{ ico: ICONS.board, name: 'Top board + copper', sub: 'Copper side DOWN', qty: '1×' }],
          apply: (t, { xrayMode }) => {
            const e = easeOut(t);
            baseBoard.visible = true; baseBoard.position.y = H / 2; stylePart(baseBoard, { ink: false, tint: 0 });
            wiresGroup.visible = true; wiresGroup.position.y = H;
            spacersGroup.visible = true; spacersGroup.position.y = H; spacersGroup.scale.y = 1;
            spacerParts.forEach(p => stylePart(p, { ink: false, tint: 0 }));
            const arcLift = Math.sin(e * Math.PI) * 1.35;
            topPivot.visible = true;
            topPivot.position.set(0, restY * e + (H / 2) * (1 - e) + arcLift, -3.35 * (1 - e));
            topPivot.rotation.x = Math.PI * (1 - e);
            stylePart(topBoard, { ink: true, tint: 0.34 - e * 0.10, opacity: xrayMode ? 0.28 : 1 });
            copperGroup.visible = true; copperGroup.position.y = 0;
            elecGroup.visible = false; doormat.visible = false; person.group.visible = false;
          }
        },
        {
          num: '5', eyebrow: 'Step 5 of 8', time: '8 min left', title: 'Place dock base & foam pads',
          desc: 'Set the MDF dock base beside the doormat switch and stick the 2 double-sided foam pads onto the engraved battery & buzzer targets.',
          hw: { ico: ICONS.foam, qty: '2×' },
          loupe: { art: LOUPE.dockPads, anchor: [3.16, 0.12, 0.06] }, tab: 'build', animSpeed: 0.68,
          cam: [7.6, 5.8, 7.8], target: [1.65, 0.28, 0.05], zoom: 1.06,
          need: [
            { ico: ICONS.dock, name: 'Dock base plate',    sub: '3 mm laser-cut MDF',         qty: '1×' },
            { ico: ICONS.foam, name: 'Foam mounting pads', sub: '15 × 15 mm · battery + buzzer', qty: '2×' },
          ],
          apply: (t, { xrayMode }) => {
            baseBoard.visible = true; baseBoard.position.y = H / 2; stylePart(baseBoard, { ink: false, tint: 0 });
            wiresGroup.visible = true; wiresGroup.position.y = H;
            spacersGroup.visible = true; spacersGroup.position.y = H; spacersGroup.scale.y = 1;
            spacerParts.forEach(p => stylePart(p, { ink: false, tint: 0 }));
            topPivot.visible = true; topPivot.position.set(0, restY, 0); topPivot.rotation.x = 0;
            stylePart(topBoard, { ink: false, tint: 0, opacity: xrayMode ? 0.28 : 1 });
            copperGroup.visible = true; copperGroup.position.y = 0;

            elecGroup.visible = true; elecGroup.position.x = 0;
            dock.group.visible = true;
            const p1 = easeOut(t / 0.48);
            dock.base.visible = true; dock.base.position.y = H / 2 + 0.9 * (1 - p1);
            const p2 = easeOut((t - 0.42) / 0.58);
            dock.foamPads.visible = t >= 0.42; dock.foamPads.position.y = 0.85 * (1 - p2);
            dock.sides.visible = false;
            dock.topDeck.visible = false;
            bat.group.visible = false; buz.group.visible = false; wiresRunGroup.visible = false;
            doormat.visible = false; person.group.visible = false;
          }
        },
        {
          num: '6', eyebrow: 'Step 6 of 8', time: '6 min left', title: 'Attach the 2 side walls',
          desc: 'Snap both vertical MDF side supports into the base slots. Make sure the left wall with the bottom wire-exit gap faces the doormat switch.',
          hw: { ico: ICONS.dock, qty: '2×' },
          loupe: { art: LOUPE.dockSides, anchor: [2.62, 0.30, 0.06] }, tab: 'build',
          cam: [7.6, 5.8, 7.8], target: [1.65, 0.35, 0.05], zoom: 1.06,
          need: [
            { ico: ICONS.dock, name: 'Left & right side walls', sub: 'Wire gap faces doormat', qty: '2×' },
          ],
          apply: (t, { xrayMode }) => {
            const e = easeOut(t);
            baseBoard.visible = true; baseBoard.position.y = H / 2; stylePart(baseBoard, { ink: false, tint: 0 });
            wiresGroup.visible = true; wiresGroup.position.y = H;
            spacersGroup.visible = true; spacersGroup.position.y = H; spacersGroup.scale.y = 1;
            spacerParts.forEach(p => stylePart(p, { ink: false, tint: 0 }));
            topPivot.visible = true; topPivot.position.set(0, restY, 0); topPivot.rotation.x = 0;
            stylePart(topBoard, { ink: false, tint: 0, opacity: xrayMode ? 0.28 : 1 });
            copperGroup.visible = true; copperGroup.position.y = 0;

            elecGroup.visible = true; elecGroup.position.x = 0;
            dock.group.visible = true;
            dock.base.visible = true; dock.base.position.y = H / 2;
            dock.foamPads.visible = true; dock.foamPads.position.y = 0;
            dock.sides.visible = true; dock.sides.position.y = 1.05 * (1 - e);
            dock.topDeck.visible = false;
            bat.group.visible = false; buz.group.visible = false; wiresRunGroup.visible = false;
            doormat.visible = false; person.group.visible = false;
          }
        },
        {
          num: '7', eyebrow: 'Step 7 of 8', time: '3 min left', title: 'Seat wired parts & snap top deck',
          desc: 'Press the pre-wired buzzer and 9V battery onto the two foam pads (routing the 2 leads out the left gap to Wire A & B), then snap the perforated top layer down over them.',
          hw: { ico: ICONS.bat, qty: '1×' },
          loupe: { art: LOUPE.dockDeck, anchor: [3.16, 0.58, 0.06] }, tab: 'build', animSpeed: 0.68,
          cam: [8.2, 6.0, 8.4], target: [1.15, 0.45, 0.05], zoom: 0.98,
          need: [
            { ico: ICONS.bat,  name: 'Wired 9V battery + buzzer', sub: 'Press onto foam pads & plug A/B', qty: '1×' },
            { ico: ICONS.dock, name: 'Perforated top layer',      sub: 'Grille over buzzer',              qty: '1×' },
          ],
          apply: (t, { xrayMode }) => {
            baseBoard.visible = true; baseBoard.position.y = H / 2; stylePart(baseBoard, { ink: false, tint: 0 });
            wiresGroup.visible = true; wiresGroup.position.y = H;
            spacersGroup.visible = true; spacersGroup.position.y = H; spacersGroup.scale.y = 1;
            spacerParts.forEach(p => stylePart(p, { ink: false, tint: 0 }));
            topPivot.visible = true; topPivot.position.set(0, restY, 0); topPivot.rotation.x = 0;
            stylePart(topBoard, { ink: false, tint: 0, opacity: xrayMode ? 0.28 : 1 });
            copperGroup.visible = true; copperGroup.position.y = 0;

            elecGroup.visible = true; elecGroup.position.x = 0;
            dock.group.visible = true;
            dock.base.visible = true; dock.base.position.y = H / 2;
            dock.foamPads.visible = true; dock.foamPads.position.y = 0;
            dock.sides.visible = true; dock.sides.position.y = 0;
            const p1 = easeOut(t / 0.48);
            const dropY = 1.05 * (1 - p1);
            bat.group.visible = true; bat.group.position.y = dock.batPos[1] + dropY;
            buz.group.visible = true; buz.group.position.y = dock.buzPos[1] + dropY;
            wiresRunGroup.visible = true; wiresRunGroup.position.y = dropY;
            const p2 = easeOut((t - 0.50) / 0.50);
            dock.topDeck.visible = t >= 0.50; dock.topDeck.position.y = 1.05 * (1 - p2);
            doormat.visible = false; person.group.visible = false;
          }
        },
        {
          num: '8', eyebrow: 'Step 8 of 8 · Field Test', time: 'Ready!', title: 'Hide under mat & test',
          desc: 'Place the doormat over the sensor pad. Hold the test button—or click the 3D mat—to step on the mat and trigger the alarm.',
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
            stylePart(topBoard, { ink: false, tint: 0, opacity: xrayMode ? 0.26 : 1 });
            copperGroup.visible = true; copperGroup.position.y = 0;
            elecGroup.visible = true; elecGroup.position.x = 0; resetDockFull();
            const matTopY = restY + H / 2 + 0.14 - drop;
            doormat.visible = true; doormat.position.y = restY + H / 2 + 0.07 + 1.3 * (1 - e) - drop;
            stylePart(doormat, { ink: true, tint: 0, opacity: xrayMode ? 0.24 : 1 });

            // Full-scale Bulb Teen steps smoothly onto the WELCOME doormat when testAmount -> 1!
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
            person.headGroup.rotation.x = 0.28 * testAmount; // looks down at the alarm when it beeps!
          }
        }
      ]
    };
  }
};
