import * as THREE from 'three';
import {
  PAL, stylePart, ICONS,
  createBattery9V, createPiezoBuzzer, createDupontMate,
  createFlexRimClamp, createWaterBucket, createMdfWaterAlarmDock
} from '../engine/parts.js?v=5';
import { createWire, createCurrentPulses } from '../engine/wires.js?v=3';
import { easeOut } from '../engine/viewer.js';

const LOUPE = {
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
    <text x="0" y="52" text-anchor="middle" fill="#121212" font-family="Noto Sans Display" font-weight="800" font-size="11">WIRE GAP LEFT</text>
  `,
  pcb: `
    <rect x="-48" y="10" width="96" height="16" rx="2" fill="#dbeafe" stroke="#121212" stroke-width="2"/>
    <path d="M-26 10 v-16 a10 10 0 0 1 20 0 v16Z" fill="#2e2e2c" stroke="#121212" stroke-width="1.8"/>
    <circle cx="20" cy="-10" r="9" fill="#ef4444" stroke="#121212" stroke-width="1.8"/>
    <line x1="20" y1="-1" x2="20" y2="10" stroke="#121212" stroke-width="2"/>
    <text x="0" y="48" text-anchor="middle" fill="#121212" font-family="Noto Sans Display" font-weight="800" font-size="11.5">BC547 + RED LED</text>
  `,
  dockDeck: `
    <rect x="-54" y="14" width="108" height="16" rx="2.5" fill="#f7f1df" stroke="#121212" stroke-width="2"/>
    <rect x="-36" y="-8" width="24" height="22" rx="2" fill="#f2efe7" stroke="#121212" stroke-width="1.8"/>
    <circle cx="24" cy="4" r="10" fill="#ffffff" stroke="#121212" stroke-width="1.8"/>
    <rect x="-54" y="-26" width="108" height="10" rx="2" fill="#f7f1df" stroke="#121212" stroke-width="2"/>
    <path d="M0 -48v16m-6-6 6 6 6-6" fill="none" stroke="#121212" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="0" y="52" text-anchor="middle" fill="#52514d" font-family="Noto Sans" font-weight="600" font-size="11">Snap perforated deck</text>
  `,
  probes: `
    <rect x="-38" y="-22" width="76" height="18" rx="4" fill="#ffd21f" stroke="#121212" stroke-width="2"/>
    <line x1="-14" y1="-4" x2="-14" y2="34" stroke="#121212" stroke-width="3.5" stroke-linecap="round"/>
    <line x1="14" y1="-4" x2="14" y2="34" stroke="#121212" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M-14 -44v16m-5-5 5 5 5-5" fill="none" stroke="#121212" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M14 -44v16m-5-5 5 5 5-5" fill="none" stroke="#121212" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="0" y="54" text-anchor="middle" fill="#121212" font-family="Noto Sans Display" font-weight="800" font-size="11.5">BOTH TIPS LEVEL</text>
  `,
  clipRim: `
    <rect x="-8" y="-2" width="16" height="44" rx="2" fill="#e5e2da" stroke="#121212" stroke-width="2"/>
    <path d="M-26 -14 h52 v34 h-12 v-22 h-28 v18 h-12 Z" fill="#ffd21f" stroke="#121212" stroke-width="2" stroke-linejoin="round"/>
    <path d="M0 -44v22m-6-6 6 6 6-6" fill="none" stroke="#121212" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="0" y="56" text-anchor="middle" fill="#121212" font-family="Noto Sans Display" font-weight="800" font-size="11">GRIPS 2–12 MM RIM</text>
  `,
  waterTouch: `
    <rect x="-52" y="8" width="104" height="28" rx="4" fill="#93c5fd" stroke="#1d4ed8" stroke-width="1.8"/>
    <line x1="-16" y1="-26" x2="-16" y2="16" stroke="#121212" stroke-width="3.2" stroke-linecap="round"/>
    <line x1="16" y1="-26" x2="16" y2="16" stroke="#121212" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M0 32v-20m-6 6 6-6 6 6" fill="none" stroke="#1d4ed8" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="0" y="54" text-anchor="middle" fill="#121212" font-family="Noto Sans Display" font-weight="800" font-size="11.5">WATER CLOSES CIRCUIT</text>
  `
};

export default {
  name: 'Water Alarm',
  subtitle: 'Bucket & tank overflow sensor · Ages 9–12',
  category: 'Home Water Saver · NCERT Conductivity',
  shortDesc: 'Bucket & tank overflow sensor',
  time: '20 min',
  age: '9–12 yrs',
  level: 'Easy',
  levelDots: 2,
  price: '₹449',
  kitImage: 'packaging-02-concept-a.jpg?v=2',
  kitImageCaption: 'Bulb 02 · Concept A waterproof matte box · Made in Nagercoil, TN',
  comicUrl: 'comic-2.html',
  comicLabel: 'Bulb Comic #2',
  youtubeUrl: 'https://www.youtube.com/watch?v=v-VT2_qfCs8',
  testButtonLabel: 'Hold to fill bucket (rise water)',
  testClosedLabel: 'OVERFLOW — BEEEEEP!',
  beepFreq: 2600,
  beepType: 'square',
  kitIncludes: [
    '4-piece laser-cut perforated MDF Alarm Dock + 2× foam mounting pads',
    'Bulb-Yellow 3D-printed Flex-Jaw Rim Clamp + 2× stainless steel probe rods',
    'BC547 transistor amplifier strip + 1 kΩ / 470 Ω resistors + 5 mm Red Alert LED',
    'QC-tested 9V battery, snap cap, active piezo buzzer & probe jumper leads'
  ],

  buildScene(scene) {
    const root = new THREE.Group();
    root.position.set(-0.35, 0, 0);
    scene.add(root);

    const H = 0.06;
    const bucket = createWaterBucket({ position: [-1.25, 0, 0], radius: 1.28, height: 1.80 });
    const clamp  = createFlexRimClamp({ position: bucket.rimClipPos });
    const dock   = createMdfWaterAlarmDock({ position: [2.35, 0, 0] });
    const bat    = createBattery9V({ position: dock.batPos, rotationY: 0 });
    const buz    = createPiezoBuzzer({ position: dock.buzPos });

    // Universal OST Plug-and-Play Dupont Connector Pair between Rim Clamp & MDF Alarm Dock!
    const mateDockA  = createDupontMate(); mateDockA.position.set(dock.wireInA.x - 0.16, dock.wireInA.y, dock.wireInA.z);
    const mateDockB  = createDupontMate(); mateDockB.position.set(dock.wireInB.x - 0.16, dock.wireInB.y, dock.wireInB.z);
    const mateProbeA = createDupontMate(); mateProbeA.position.set(dock.wireInA.x - 0.36, dock.wireInA.y, dock.wireInA.z);
    const mateProbeB = createDupontMate(); mateProbeB.position.set(dock.wireInB.x - 0.36, dock.wireInB.y, dock.wireInB.z);

    const plugA = new THREE.Vector3(dock.wireInA.x - 0.42, dock.wireInA.y, dock.wireInA.z);
    const plugB = new THREE.Vector3(dock.wireInB.x - 0.42, dock.wireInB.y, dock.wireInB.z);

    const pw1 = createWire(clamp.ports.probeA, new THREE.Vector3(0.45, 0.14, -0.05), new THREE.Vector3(-0.45, 0.12, -0.05), plugA, PAL.wireSig);
    const pw2 = createWire(clamp.ports.probeB, new THREE.Vector3(0.45, 0.08,  0.05), new THREE.Vector3(-0.45, 0.08,  0.05), plugB, PAL.wirePos);
    const wDockA = createWire(new THREE.Vector3(dock.wireInA.x - 0.10, dock.wireInA.y, dock.wireInA.z), new THREE.Vector3(0.10, 0.02, 0), new THREE.Vector3(-0.10, 0.02, 0), dock.wireInA, PAL.wireSig);
    const wDockB = createWire(new THREE.Vector3(dock.wireInB.x - 0.10, dock.wireInB.y, dock.wireInB.z), new THREE.Vector3(0.10, 0.02, 0), new THREE.Vector3(-0.10, 0.02, 0), dock.wireInB, PAL.wirePos);
    const wBatBuz = createWire(bat.ports.plus, new THREE.Vector3(0.45, 0.25, 0.20), new THREE.Vector3(0.45, 0.25, -0.15), buz.ports.plus, PAL.wirePos);

    const dockWiresGroup = new THREE.Group();
    dockWiresGroup.add(wBatBuz.group, wDockA.group, wDockB.group, mateDockA, mateDockB);
    const probeWiresGroup = new THREE.Group();
    probeWiresGroup.add(pw1.group, pw2.group, mateProbeA, mateProbeB);

    const elecGroup = new THREE.Group();
    elecGroup.add(dock.group, bat.group, buz.group, dockWiresGroup, ...buz.soundRings);
    const pulses = createCurrentPulses([pw1, pw2, wBatBuz], root);

    root.add(bucket.group, clamp.group, elecGroup, probeWiresGroup);

    const resetDockFull = () => {
      elecGroup.visible = true; elecGroup.position.set(0, 0, 0);
      dock.group.visible = true;
      dock.base.visible = true; dock.base.position.y = H / 2;
      dock.foamPads.visible = true; dock.foamPads.position.y = 0;
      dock.sides.visible = true; dock.sides.position.y = 0;
      dock.pcbGroup.visible = true; dock.pcbGroup.position.y = 0;
      dock.topDeck.visible = true; dock.topDeck.position.y = 0;
      bat.group.visible = true; bat.group.position.y = dock.batPos[1];
      buz.group.visible = true; buz.group.position.y = dock.buzPos[1];
      dockWiresGroup.visible = true; dockWiresGroup.position.y = 0;
    };

    return {
      root,
      clickableMesh: bucket.clickableMesh,
      hoverables: [
        { letter: 'A', name: '4-piece MDF Alarm Dock', objects: [dock.group] },
        { letter: 'B', name: '9V Battery + snap cap',  objects: [bat.group] },
        { letter: 'C', name: 'Active piezo buzzer',    objects: [buz.group] },
        { letter: 'D', name: 'BC547 + Red Alert LED',  objects: [dock.pcbGroup] },
        { letter: 'E', name: 'Flex-Jaw Rim Clamp',     objects: [clamp.body] },
        { letter: 'F', name: 'Stainless steel probes', objects: [clamp.probes] },
        { letter: 'G', name: 'Water bucket / tank',    objects: [bucket.group] },
      ],
      onFrame({ isLast, testAmount, elapsed }) {
        const alarm = isLast && testAmount > 0.72;
        pulses.update(alarm, elapsed);
        dock.ledMat.color.setHex(alarm ? 0xff2a2a : 0x991b1b);
        dock.ledGlow.material.opacity = alarm ? (0.45 + Math.sin(elapsed * 22) * 0.35) : 0;
        if (alarm) {
          buz.group.position.x = buz.baseX + Math.sin(elapsed * 75) * 0.02;
          buz.soundRings.forEach((r, i) => {
            const u = (elapsed * 2.0 + i * 0.33) % 1;
            r.scale.setScalar(1 + u * 3.2);
            r.position.y = dock.deckH + 0.14 + u * 0.6;
            r.material.opacity = (1 - u) * 0.65;
          });
        } else {
          buz.group.position.x = buz.baseX;
          buz.soundRings.forEach(r => { r.material.opacity = 0; });
        }
      },
      steps: [
        {
          num: 'intro', eyebrow: 'Overview', time: '20 min', title: 'WATER ALARM', desc: 'Completed Bucket & Tank Overflow Alarm.',
          hw: null, loupe: null, tab: 'intro',
          cam: [8.2, 6.0, 8.4], target: [0.55, 0.85, 0], zoom: 0.96, need: [],
          apply: () => {
            resetDockFull();
            bucket.group.visible = true; bucket.setLevel(0.75);
            clamp.group.visible = true; clamp.group.position.set(...bucket.rimClipPos); clamp.probes.position.y = 0;
            probeWiresGroup.visible = true;
          }
        },
        {
          num: '0', eyebrow: 'Parts overview', time: '20 min build', title: 'Check the parts',
          desc: 'Everything included in the kit—no soldering or glue gun needed. (Use any household bucket or mug in Step 6.)',
          hw: null, loupe: null, tab: 'parts',
          cam: [7.4, 5.8, 7.6], target: [1.45, 0.65, 0], zoom: 1.04,
          need: [
            { ico: ICONS.dock,  name: 'MDF Alarm Dock',       sub: '4 snap-fit pieces · perforated', qty: '1×' },
            { ico: ICONS.foam,  name: 'Foam mounting pads',   sub: '15 × 15 mm · battery + buzzer',  qty: '2×' },
            { ico: ICONS.clamp, name: 'Flex-Jaw Rim Clamp',   sub: 'Bulb-Yellow · grips 2–12 mm rim', qty: '1×' },
            { ico: ICONS.probe, name: 'Stainless probe rods', sub: 'SS304 · water level sensors',    qty: '2×' },
            { ico: ICONS.bat,   name: '9V battery + buzzer',  sub: 'With BC547 + Red LED strip',     qty: '1×' },
          ],
          apply: () => {
            resetDockFull();
            dock.topDeck.position.y = 0.58;
            bucket.group.visible = false;
            clamp.group.visible = true; clamp.group.position.set(0.35, 0.65, 0); clamp.probes.position.y = 0;
            probeWiresGroup.visible = false;
          }
        },
        {
          num: '1', eyebrow: 'Step 1 of 7', time: '18 min left', title: 'Place dock base & foam pads',
          desc: 'Set the 3 mm MDF dock base flat on your table and stick the 2 double-sided foam pads onto the engraved battery & buzzer targets.',
          hw: { ico: ICONS.foam, qty: '2×' },
          loupe: { art: LOUPE.dockPads, anchor: [2.35, 0.12, 0] }, tab: 'build', animSpeed: 0.68,
          cam: [6.4, 5.2, 6.6], target: [2.0, 0.25, 0], zoom: 1.24,
          need: [
            { ico: ICONS.dock, name: 'Dock base plate',    sub: '3 mm laser-cut MDF',           qty: '1×' },
            { ico: ICONS.foam, name: 'Foam mounting pads', sub: '15 × 15 mm · battery + buzzer', qty: '2×' },
          ],
          apply: (t) => {
            bucket.group.visible = false; clamp.group.visible = false; probeWiresGroup.visible = false;
            elecGroup.visible = true; dock.group.visible = true;
            const p1 = easeOut(t / 0.48);
            dock.base.visible = true; dock.base.position.y = H / 2 + 0.9 * (1 - p1);
            const p2 = easeOut((t - 0.42) / 0.58);
            dock.foamPads.visible = t >= 0.42; dock.foamPads.position.y = 0.85 * (1 - p2);
            dock.sides.visible = false; dock.pcbGroup.visible = false; dock.topDeck.visible = false;
            bat.group.visible = false; buz.group.visible = false; dockWiresGroup.visible = false;
          }
        },
        {
          num: '2', eyebrow: 'Step 2 of 7', time: '15 min left', title: 'Attach the 2 side walls',
          desc: 'Snap both vertical MDF side supports into the base slots. Make sure the left wall with the bottom wire-exit gap faces toward your bucket.',
          hw: { ico: ICONS.dock, qty: '2×' },
          loupe: { art: LOUPE.dockSides, anchor: [1.75, 0.30, 0] }, tab: 'build',
          cam: [6.4, 5.2, 6.6], target: [2.0, 0.32, 0], zoom: 1.24,
          need: [{ ico: ICONS.dock, name: 'Left & right side walls', sub: 'Wire gap on the left', qty: '2×' }],
          apply: (t) => {
            const e = easeOut(t);
            bucket.group.visible = false; clamp.group.visible = false; probeWiresGroup.visible = false;
            elecGroup.visible = true; dock.group.visible = true;
            dock.base.visible = true; dock.base.position.y = H / 2;
            dock.foamPads.visible = true; dock.foamPads.position.y = 0;
            dock.sides.visible = true; dock.sides.position.y = 1.05 * (1 - e);
            dock.pcbGroup.visible = false; dock.topDeck.visible = false;
            bat.group.visible = false; buz.group.visible = false; dockWiresGroup.visible = false;
          }
        },
        {
          num: '3', eyebrow: 'Step 3 of 7', time: '12 min left', title: 'Seat BC547 circuit & Red LED',
          desc: 'Place the mini BC547 transistor amplifier strip at the front edge of the dock base so the 5 mm Red Alert LED points straight up.',
          hw: { ico: ICONS.wire, qty: '1×' },
          loupe: { art: LOUPE.pcb, anchor: [2.35, 0.25, 0.90] }, tab: 'build',
          cam: [6.4, 5.2, 6.6], target: [2.0, 0.36, 0.2], zoom: 1.24,
          need: [{ ico: ICONS.wire, name: 'BC547 + Red LED strip', sub: 'Amplifies tiny water current', qty: '1×' }],
          apply: (t) => {
            const e = easeOut(t);
            bucket.group.visible = false; clamp.group.visible = false; probeWiresGroup.visible = false;
            elecGroup.visible = true; dock.group.visible = true;
            dock.base.visible = true; dock.base.position.y = H / 2;
            dock.foamPads.visible = true; dock.foamPads.position.y = 0;
            dock.sides.visible = true; dock.sides.position.y = 0;
            dock.pcbGroup.visible = true; dock.pcbGroup.position.y = 0.95 * (1 - e);
            dock.topDeck.visible = false;
            bat.group.visible = false; buz.group.visible = false; dockWiresGroup.visible = false;
          }
        },
        {
          num: '4', eyebrow: 'Step 4 of 7', time: '8 min left', title: 'Seat wired parts & snap top deck',
          desc: 'Press the pre-wired 9V battery and piezo buzzer onto the two foam pads, then snap the perforated speaker-grille top layer over them (LED peeking through the front hole).',
          hw: { ico: ICONS.bat, qty: '1×' },
          loupe: { art: LOUPE.dockDeck, anchor: [2.35, 0.58, 0] }, tab: 'build', animSpeed: 0.68,
          cam: [6.8, 5.4, 7.0], target: [2.0, 0.48, 0], zoom: 1.18,
          need: [
            { ico: ICONS.bat,  name: 'Wired 9V battery + buzzer', sub: 'Press onto foam pads', qty: '1×' },
            { ico: ICONS.dock, name: 'Perforated top layer',      sub: 'Grille + LED hole',    qty: '1×' },
          ],
          apply: (t) => {
            bucket.group.visible = false; clamp.group.visible = false; probeWiresGroup.visible = false;
            elecGroup.visible = true; dock.group.visible = true;
            dock.base.visible = true; dock.base.position.y = H / 2;
            dock.foamPads.visible = true; dock.foamPads.position.y = 0;
            dock.sides.visible = true; dock.sides.position.y = 0;
            dock.pcbGroup.visible = true; dock.pcbGroup.position.y = 0;
            const p1 = easeOut(t / 0.48);
            const dropY = 1.05 * (1 - p1);
            bat.group.visible = true; bat.group.position.y = dock.batPos[1] + dropY;
            buz.group.visible = true; buz.group.position.y = dock.buzPos[1] + dropY;
            dockWiresGroup.visible = true; dockWiresGroup.position.y = dropY;
            const p2 = easeOut((t - 0.50) / 0.50);
            dock.topDeck.visible = t >= 0.50; dock.topDeck.position.y = 1.05 * (1 - p2);
          }
        },
        {
          num: '5', eyebrow: 'Step 5 of 7', time: '5 min left', title: 'Press probes into Flex-Jaw Clamp',
          desc: 'Push both stainless steel probe rods firmly down through the two vertical tunnels in the Bulb-Yellow Flex-Jaw Clamp until both tips are level.',
          hw: { ico: ICONS.probe, qty: '2×' },
          loupe: { art: LOUPE.probes, anchor: [0.25, 0.80, 0] }, tab: 'build',
          cam: [4.2, 3.6, 5.0], target: [0.0, 0.65, 0], zoom: 2.1,
          need: [
            { ico: ICONS.clamp, name: 'Flex-Jaw Rim Clamp',   sub: 'Bulb-Yellow 3D-printed',  qty: '1×' },
            { ico: ICONS.probe, name: 'Stainless probe rods', sub: 'Press-fit · tips level',   qty: '2×' },
          ],
          apply: (t) => {
            const e = easeOut(t);
            elecGroup.visible = false; bucket.group.visible = false; probeWiresGroup.visible = false;
            clamp.group.visible = true; clamp.group.position.set(0.35, 0.80, 0);
            clamp.probes.position.y = 0.85 * (1 - e);
          }
        },
        {
          num: '6', eyebrow: 'Step 6 of 7', time: '2 min left', title: 'Clip clamp onto bucket rim',
          desc: 'Slide the Bulb-Yellow Flex-Jaw Clamp down onto your bucket or tank rim. Its curved inner flex-arm grips any 2–12 mm rim automatically—keep the Alarm Dock dry on the counter.',
          hw: { ico: ICONS.clamp, qty: '1×' },
          loupe: { art: LOUPE.clipRim, anchor: [bucket.rimClipPos[0], bucket.rimClipPos[1], 0] }, tab: 'build',
          cam: [8.2, 6.0, 8.4], target: [0.55, 0.90, 0], zoom: 0.96,
          need: [
            { ico: ICONS.clamp,  name: 'Assembled probe clamp', sub: 'Press down onto rim', qty: '1×' },
            { ico: ICONS.bucket, name: 'Any bucket or mug',     sub: '2–12 mm rim thickness', qty: '1×' },
          ],
          apply: (t) => {
            const e = easeOut(t);
            resetDockFull();
            bucket.group.visible = true; bucket.setLevel(0.75);
            clamp.group.visible = true;
            clamp.group.position.set(bucket.rimClipPos[0], bucket.rimClipPos[1] + 1.15 * (1 - e), 0);
            clamp.probes.position.y = 0;
            const pPlug = easeOut((t - 0.35) / 0.65);
            probeWiresGroup.visible = t >= 0.35;
            probeWiresGroup.position.x = -0.35 * (1 - pPlug);
          }
        },
        {
          num: '7', eyebrow: 'Step 7 of 7 · Field Test', time: 'Ready!', title: 'Fill bucket & test alarm',
          desc: 'Hold the test button—or click the 3D bucket—to raise the water level until it touches both stainless probes and triggers the Red LED + buzzer!',
          hw: { ico: ICONS.bucket, qty: '1×' },
          loupe: { art: LOUPE.waterTouch, anchor: [bucket.rimClipPos[0] - 0.35, 1.55, 0] }, tab: 'test',
          cam: [8.4, 6.2, 8.6], target: [0.55, 0.90, 0], zoom: 0.94,
          need: [{ ico: ICONS.bucket, name: 'Tap water', sub: 'Conducts tiny current into BC547', qty: '1×' }],
          apply: (t, { testAmount }) => {
            resetDockFull();
            bucket.group.visible = true;
            bucket.setLevel(0.75 + testAmount * 0.85);
            clamp.group.visible = true; clamp.group.position.set(...bucket.rimClipPos); clamp.probes.position.y = 0;
            probeWiresGroup.visible = true; probeWiresGroup.position.x = 0;
          }
        }
      ]
    };
  }
};
