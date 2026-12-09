import * as THREE from 'three';
import { PAL, ICONS, createSmartBandExposed, createByggaUpperBody } from '../engine/parts.js?v=33';
import { createWire, createCurrentPulses } from '../engine/wires.js?v=3';
import { easeOut } from '../engine/viewer.js';

const LOUPE = {
  tilt: `
    <rect x="-46" y="-14" width="24" height="26" rx="4" fill="#2e2e2c" stroke="#121212" stroke-width="2"/>
    <circle cx="-34" cy="-6" r="3" fill="#ffd21f"/>
    <circle cx="-34" cy="4" r="3" fill="#ffd21f"/>
    <line x1="-22" y1="-6" x2="-4" y2="-6" stroke="#64748b" stroke-width="2.6"/>
    <line x1="-22" y1="4" x2="-4" y2="4" stroke="#64748b" stroke-width="2.6"/>
    <rect x="-4" y="-12" width="44" height="22" rx="7" fill="#e2e8f0" stroke="#121212" stroke-width="2"/>
    <circle cx="24" cy="-1" r="4.5" fill="#ffd21f" stroke="#121212" stroke-width="1.5"/>
    <path d="M18 -36h-26m7-6-7 6 7 6" fill="none" stroke="#c94a38" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="0" y="50" text-anchor="middle" fill="#121212" font-family="Noto Sans Display" font-weight="800" font-size="11">SLIDE LEGS INTO J1</text>
  `,
  motor: `
    <rect x="-46" y="-10" width="22" height="26" rx="3" fill="#ffffff" stroke="#121212" stroke-width="2"/>
    <rect x="-40" y="-4" width="12" height="14" rx="1.5" fill="#ffd21f" stroke="#121212" stroke-width="1.4"/>
    <path d="M-24 -2 C-12 -10, -4 -8, 2 -2" fill="none" stroke="#c94a38" stroke-width="2.4"/>
    <path d="M-24 8 C-12 16, -4 14, 2 8" fill="none" stroke="#2563eb" stroke-width="2.4"/>
    <circle cx="22" cy="3" r="18" fill="#dfe1e3" stroke="#121212" stroke-width="2"/>
    <text x="22" y="7" text-anchor="middle" fill="#121212" font-family="Noto Sans Display" font-weight="800" font-size="11">M</text>
    <path d="M14 -34h-26m7-6-7 6 7 6" fill="none" stroke="#c94a38" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="0" y="50" text-anchor="middle" fill="#121212" font-family="Noto Sans Display" font-weight="800" font-size="11">SNAP PLUG SIDEWAYS → J2</text>
  `,
  led: `
    <rect x="-26" y="16" width="52" height="16" rx="3" fill="#2e2e2c" stroke="#121212" stroke-width="2"/>
    <circle cx="-10" cy="24" r="3" fill="#ffd21f"/>
    <circle cx="10" cy="24" r="3" fill="#ffd21f"/>
    <path d="M-14 -14 a14 14 0 0 1 28 0 v14 h-28 Z" fill="#ffd21f" stroke="#121212" stroke-width="2"/>
    <line x1="-10" y1="0" x2="-10" y2="20" stroke="#c94a38" stroke-width="2.6"/>
    <line x1="10" y1="0" x2="10" y2="14" stroke="#64748b" stroke-width="2.6"/>
    <text x="-22" y="10" fill="#c94a38" font-family="Noto Sans Display" font-weight="800" font-size="12">+</text>
    <text x="19" y="10" fill="#4a4945" font-family="Noto Sans Display" font-weight="800" font-size="12">−</text>
    <text x="0" y="52" text-anchor="middle" fill="#121212" font-family="Noto Sans Display" font-weight="800" font-size="11">LONG LEG (+) INTO J3</text>
  `,
  coin: `
    <rect x="-46" y="4" width="92" height="24" rx="6" fill="#ffffff" stroke="#121212" stroke-width="2"/>
    <path d="M-24 4 v-14 h48 v14" fill="none" stroke="#64748b" stroke-width="4" stroke-linecap="round"/>
    <circle cx="4" cy="-2" r="16" fill="#dcdfe3" stroke="#121212" stroke-width="2"/>
    <text x="4" y="2" text-anchor="middle" fill="#121212" font-family="Noto Sans Display" font-weight="800" font-size="10">3V +</text>
    <path d="M36 -30h-24m7-6-7 6 7 6" fill="none" stroke="#c94a38" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="0" y="52" text-anchor="middle" fill="#121212" font-family="Noto Sans Display" font-weight="800" font-size="11">SLIDE UNDER CLIP (+ UP)</text>
  `,
  pcbInPod: `
    <rect x="-48" y="8" width="96" height="26" rx="6" fill="#fdfaf4" stroke="#121212" stroke-width="2"/>
    <g transform="translate(0, -10) rotate(-14)">
      <rect x="-38" y="-8" width="76" height="12" rx="3" fill="#ffffff" stroke="#121212" stroke-width="1.8"/>
      <rect x="34" y="-6" width="12" height="9" rx="2" fill="#ffd21f" stroke="#121212" stroke-width="1.6"/>
    </g>
    <path d="M0 -44v18m-6-6 6 6 6-6" fill="none" stroke="#121212" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="0" y="52" text-anchor="middle" fill="#121212" font-family="Noto Sans Display" font-weight="800" font-size="11">ANGLE SW1 INTO NOTCH</text>
  `,
  cover: `
    <rect x="-48" y="8" width="96" height="22" rx="6" fill="#fdfaf4" stroke="#121212" stroke-width="2"/>
    <circle cx="-24" cy="2" r="7" fill="#ffd21f" stroke="#121212" stroke-width="1.8"/>
    <rect x="-42" y="-22" width="84" height="14" rx="4" fill="#eef6ff" fill-opacity="0.7" stroke="#121212" stroke-width="2"/>
    <path d="M8 -48v20m-6-6 6 6 6-6" fill="none" stroke="#121212" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="0" y="50" text-anchor="middle" fill="#52514d" font-family="Noto Sans" font-weight="700" font-size="11">LED pokes through hole</text>
  `,
  strapL: `
    <rect x="-12" y="-20" width="54" height="20" rx="5" fill="#ffffff" stroke="#121212" stroke-width="2"/>
    <rect x="-26" y="-14" width="12" height="10" rx="2" fill="#fdfaf4" stroke="#121212" stroke-width="1.8"/>
    <path d="M-24 -22 C-34 -22, -38 -8, -32 16" fill="none" stroke="#121212" stroke-width="7.5" stroke-linecap="round"/>
    <path d="M-24 -22 C-34 -22, -38 -8, -32 16" fill="none" stroke="#f5f1e8" stroke-width="4.5" stroke-linecap="round"/>
    <path d="M-20 -10 L-20 26" fill="none" stroke="#121212" stroke-width="7.5" stroke-linecap="round"/>
    <path d="M-20 -10 L-20 26" fill="none" stroke="#f5f1e8" stroke-width="4.5" stroke-linecap="round"/>
    <path d="M-48 -28h18m-6-5 6 5-6 5" fill="none" stroke="#c94a38" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="0" y="50" text-anchor="middle" fill="#121212" font-family="Noto Sans Display" font-weight="800" font-size="11">FOLD VELCRO ON LEFT LUG</text>
  `,
  strapR: `
    <rect x="-42" y="-20" width="54" height="20" rx="5" fill="#ffffff" stroke="#121212" stroke-width="2"/>
    <rect x="14" y="-14" width="12" height="10" rx="2" fill="#fdfaf4" stroke="#121212" stroke-width="1.8"/>
    <path d="M24 -22 C34 -22, 38 -8, 32 16" fill="none" stroke="#121212" stroke-width="7.5" stroke-linecap="round"/>
    <path d="M24 -22 C34 -22, 38 -8, 32 16" fill="none" stroke="#f5f1e8" stroke-width="4.5" stroke-linecap="round"/>
    <path d="M20 -10 L20 26" fill="none" stroke="#121212" stroke-width="7.5" stroke-linecap="round"/>
    <path d="M20 -10 L20 26" fill="none" stroke="#f5f1e8" stroke-width="4.5" stroke-linecap="round"/>
    <path d="M48 -28h-18m6-5-6 5 6 5" fill="none" stroke="#c94a38" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="0" y="50" text-anchor="middle" fill="#121212" font-family="Noto Sans Display" font-weight="800" font-size="11">FOLD VELCRO ON RIGHT LUG</text>
  `,
  testTilt: `
    <g transform="translate(0, -4) rotate(32)">
      <rect x="-28" y="-12" width="56" height="24" rx="7" fill="#ffffff" stroke="#121212" stroke-width="2"/>
      <rect x="-20" y="-7" width="40" height="14" rx="3.5" fill="#eef6ff" stroke="#121212" stroke-width="1.4"/>
      <circle cx="-11" cy="0" r="3.5" fill="#ffd21f"/>
    </g>
    <path d="M-38 -20c-5 8-5 20 0 28M38 -20c5 8 5 20 0 28" fill="none" stroke="#ffd21f" stroke-width="2.6" stroke-linecap="round"/>
    <text x="0" y="50" text-anchor="middle" fill="#121212" font-family="Noto Sans Display" font-weight="800" font-size="11.5">RAISE WRIST → BUZZ!</text>
  `
};

export default {
  name: 'Smart Band',
  subtitle: 'Face-touch wrist buzz alarm · Ages 10–13',
  category: 'Wearable Tech · Exposed-Tech PCB',
  shortDesc: 'Face-touch wrist buzz alarm',
  time: '25 min',
  age: '10–13 yrs',
  level: 'Medium',
  levelDots: 2,
  price: '₹699',
  kitImage: 'packaging-03-concept-a.jpg',
  kitImageCaption: 'Bulb 03 · Concept A waterproof matte box · Made in Nagercoil, TN',
  comicUrl: 'comic-3.html',
  comicLabel: 'Bulb Comic #3',
  youtubeUrl: 'https://www.youtube.com/watch?v=2M0TTFZJUA0',
  testButtonLabel: 'Hold to raise wrist to face',
  testClosedLabel: 'FACE TOUCH — BUZZZ!',
  beepFreq: 165,
  beepType: 'sawtooth',
  kitIncludes: [
    '32 × 28 mm matte-white Exposed-Tech PCB (3V clip, SW1 switch, 220 Ω resistor, J1/J2/J3 sockets)',
    'Plug-in SW-520D tilt switch + 10 mm coin vibration motor (JST plug) + 3 mm Alert LED',
    'Warm-white 3D-printed watch pod (open switch notch & pass-through slots) + clear PET cover',
    '3V coin cell + 20 mm continuous warm-stone Velcro wrist strap (Bulb-Yellow pull-tab)'
  ],

  buildScene(scene) {
    const root = new THREE.Group();
    scene.add(root);

    const tiltPivot = new THREE.Group();
    root.add(tiltPivot);

    const band = createSmartBandExposed();
    const person = createByggaUpperBody();
    person.group.visible = false;
    root.add(person.group);

    // Invisible trace paths matching the PCB silkscreen for glowing current pulses in Field Test!
    const t1 = createWire(band.ports.coinPos, new THREE.Vector3(0.06, 0.02, 0.14), new THREE.Vector3(0.02, 0.02, -0.06), band.ports.swOut, PAL.wirePos);
    const t2 = createWire(band.ports.swOut, new THREE.Vector3(-0.35, 0.02, 0.08), new THREE.Vector3(0.25, 0.02, 0.16), band.ports.tiltA, PAL.wirePos);
    const t3 = createWire(band.ports.tiltB, new THREE.Vector3(0.08, 0.02, 0.22), new THREE.Vector3(-0.18, 0.02, 0.04), band.ports.motorPos, PAL.accent);
    const t4 = createWire(band.ports.tiltB, new THREE.Vector3(-0.04, 0.02, -0.14), new THREE.Vector3(0.02, 0.02, 0.14), band.ports.ledPos, PAL.accent);
    const t5 = createWire(band.ports.motorPos, new THREE.Vector3(0.18, 0.02, 0.0), new THREE.Vector3(0.0, 0.02, 0.16), band.ports.coinNeg, PAL.wireNeg);
    [t1, t2, t3, t4, t5].forEach(w => { w.group.visible = false; tiltPivot.add(w.group); });

    const pulses = createCurrentPulses([t1, t2, t3, t4, t5], tiltPivot);
    tiltPivot.add(band.group);

    // Local coordinates inside band.pcbAssembly (kept at basePcbY across Steps 1–5 for 100% seamless spatial continuity!)
    const basePcbY  = band.podY + 0.125;
    const benchPcbY = basePcbY;
    const baseCovY  = band.podY + 0.41;

    const mountStandalone = () => {
      person.group.visible = false;
      if (tiltPivot.parent !== root) root.add(tiltPivot);
      tiltPivot.scale.setScalar(1);
      tiltPivot.rotation.set(0, 0, 0);
      tiltPivot.position.set(0, 0, 0);
    };

    const resetPcbComponents = () => {
      band.pcbAssembly.visible = true;
      band.pcbAssembly.rotation.set(0, 0, 0);
      band.pcbGroup.visible   = true;
      band.clipSpringPivot.rotation.set(0, 0, 0);
      band.tiltGroup.visible  = true; band.tiltGroup.position.set(-0.46, 0.175, 0.25);
      band.motorGroup.visible = true; band.motorGroup.position.set(0.44, 0.115, 0.42);
      band.ledGroup.visible   = true; band.ledGroup.position.set(-0.56, 0.185, -0.44);
      band.coinGroup.visible  = true; band.coinGroup.position.set(0.38, 0.095, -0.22); band.coinGroup.rotation.set(0, 0, 0);
    };

    const resetBandFull = () => {
      mountStandalone();
      band.chassisGroup.visible = true; band.chassisGroup.position.y = band.podY;
      resetPcbComponents();
      band.pcbAssembly.position.set(0, basePcbY, 0);
      band.coverGroup.visible   = true; band.coverGroup.position.y   = baseCovY;
      band.strapGroup.visible   = true; band.strapGroup.position.y   = 0;
      band.setStrapPose(1, 1);
    };

    let wasZooming = false;
    const testAnchor = [0.74, 0.18, 0.06];
    const tmpWrist = new THREE.Vector3();
    return {
      root,
      clickableMesh: person.hitMesh,
      hoverables: [
        { letter: 'A', name: 'Warm-white watch pod',      objects: [band.chassisGroup] },
        { letter: 'B', name: 'Matte-white Exposed PCB',   objects: [band.pcbGroup] },
        { letter: 'C', name: 'SW-520D tilt switch (J1)',  objects: [band.tiltGroup] },
        { letter: 'D', name: '10 mm coin motor (J2)',     objects: [band.motorGroup] },
        { letter: 'E', name: 'Pluggable 3 mm LED (J3)',   objects: [band.ledGroup] },
        { letter: 'F', name: '3V coin cell battery',      objects: [band.coinGroup] },
        { letter: 'G', name: 'Clear OHP/PET faceplate',   objects: [band.coverGroup] },
        { letter: 'H', name: '20 mm pass-through strap',  objects: [band.strapGroup] },
      ],
      onFrame({ isLast, testAmount, elapsed, setFocus }) {
        const buzz = isLast && testAmount > 0.68;
        pulses.update(buzz, elapsed);
        band.ledMat.color.setHex(buzz ? 0xffd21f : 0xf59e0b);
        band.ledGlow.material.opacity = buzz ? (0.55 + Math.sin(elapsed * 26) * 0.35) : 0;
        if (isLast) {
          // Live-track the watch on his wrist so the loupe pointer stays locked onto the watch both at rest & raised!
          person.wristMount.getWorldPosition(tmpWrist);
          testAnchor[0] = tmpWrist.x; testAnchor[1] = tmpWrist.y; testAnchor[2] = tmpWrist.z;
        }
        if (isLast && setFocus && (testAmount > 0.005 || wasZooming)) {
          wasZooming = testAmount > 0.005;
          // Smoothly orbit/pan camera around to face the exposed Smart Band watch face dead-on!
          const cx = 3.2 + (4.7 - 3.2) * testAmount;
          const cy = 2.2 + (1.85 - 2.2) * testAmount;
          const cz = 3.8 + (1.65 - 3.8) * testAmount;
          const lx = 0.12 + (tmpWrist.x + 0.04 - 0.12) * testAmount;
          const ly = 1.05 + (tmpWrist.y + 0.02 - 1.05) * testAmount;
          const lz = 0.08 + (tmpWrist.z - 0.08) * testAmount;
          const zVal = 1.52 + testAmount * 2.45;
          setFocus([cx, cy, cz], [lx, ly, lz], zVal);
        }
        if (buzz) {
          tiltPivot.position.x = Math.sin(elapsed * 95) * 0.018;
          band.buzzRings.forEach((r, i) => {
            const u = (elapsed * 2.4 + i * 0.33) % 1;
            r.visible = true;
            r.scale.setScalar(1.4 + u * 3.4);
            r.position.y = band.podY + 0.24 + u * 1.1;
            r.material.opacity = (1 - u) * 0.88;
          });
        } else {
          tiltPivot.position.x = 0;
          band.buzzRings.forEach(r => { r.visible = false; r.material.opacity = 0; });
        }
      },
      steps: [
        {
          num: 'intro', eyebrow: 'Overview', time: '25 min', title: 'SMART BAND', desc: 'Exposed-Tech PCB face-touch wrist buzz alarm.',
          hw: null, loupe: null, tab: 'intro',
          cam: [5.4, 3.8, 5.8], target: [0, 0.45, 0], zoom: 0.96, need: [],
          apply: () => { resetBandFull(); }
        },
        {
          num: '0', eyebrow: 'Parts overview', time: '25 min build', title: 'Check the parts',
          desc: 'First assemble the entire circuit cleanly on the matte-white PCB on your table—then angle the finished circuit into the 3D-printed watch pod.',
          hw: null, loupe: null, tab: 'parts',
          cam: [5.6, 4.2, 6.0], target: [0, 0.55, 0], zoom: 0.94,
          need: [
            { ico: ICONS.board, name: 'Matte-white Exposed PCB',    sub: 'SW1, 220 Ω & J1 / J2 / J3 sockets', qty: '1×' },
            { ico: ICONS.tilt,  name: 'SW-520D ball tilt switch',   sub: 'Slides horizontally into J1',        qty: '1×' },
            { ico: ICONS.motor, name: '10 mm coin vibration motor', sub: 'Keyed 2-pin JST plug → J2',          qty: '1×' },
            { ico: ICONS.coin,  name: '3 mm Alert LED + 3V cell',   sub: 'Plugs into J3 + slides into clip',   qty: '1×' },
            { ico: ICONS.strap, name: 'Watch pod + Velcro strap',   sub: 'Open switch notch & bridge slots',   qty: '1×' },
          ],
          apply: () => {
            resetBandFull();
            band.coverGroup.position.y = baseCovY + 0.65;
          }
        },
        {
          num: '1', eyebrow: 'Step 1 of 8 · PCB Bench', time: '22 min left', title: 'Slide tilt switch into J1',
          desc: 'Set the matte-white PCB flat on your table (outside the watch pod). Slide the two stiff steel legs of the SW-520D tilt switch straight into socket J1 until they click.',
          hw: { ico: ICONS.tilt, qty: '1×' },
          loupe: { art: LOUPE.tilt, anchor: [-0.46, benchPcbY + 0.14, 0.06] }, tab: 'build',
          cam: [3.6, 5.1, 4.0], target: [-0.22, benchPcbY + 0.12, 0.06], zoom: 1.62,
          need: [
            { ico: ICONS.board, name: 'Matte-white circuit PCB',  sub: 'Lay flat on table first', qty: '1×' },
            { ico: ICONS.tilt,  name: 'SW-520D ball tilt switch', sub: 'Slide legs straight into J1', qty: '1×' },
          ],
          apply: (t) => {
            const e = easeOut(t);
            mountStandalone();
            band.chassisGroup.visible = false; band.coverGroup.visible = false; band.strapGroup.visible = false;
            band.pcbAssembly.visible = true; band.pcbAssembly.position.set(0, benchPcbY, 0); band.pcbAssembly.rotation.set(0, 0, 0);
            band.pcbGroup.visible = true;
            // Slides cleanly horizontally along Z straight into J1 (clearly ABOVE PCB surface!)
            band.tiltGroup.visible = true;
            band.tiltGroup.position.set(-0.46, 0.175, 0.25 + 0.62 * (1 - e));
            band.motorGroup.visible = false; band.ledGroup.visible = false; band.coinGroup.visible = false;
          }
        },
        {
          num: '2', eyebrow: 'Step 2 of 8 · PCB Bench', time: '19 min left', title: 'Snap coin motor plug into J2',
          desc: 'Slide the keyed 2-pin JST plug sideways into socket J2 until it clicks, then press the 10 mm coin vibration motor flat onto the circular PCB adhesive pad.',
          hw: { ico: ICONS.motor, qty: '1×' },
          loupe: { art: LOUPE.motor, anchor: [0.24, benchPcbY + 0.14, 0.42] }, tab: 'build',
          cam: [3.7, 5.1, 4.1], target: [0.22, benchPcbY + 0.14, 0.28], zoom: 1.58,
          need: [{ ico: ICONS.motor, name: '10 mm coin vibration motor', sub: 'Snap JST sideways into J2', qty: '1×' }],
          apply: (t) => {
            const e = easeOut(t);
            mountStandalone();
            band.chassisGroup.visible = false; band.coverGroup.visible = false; band.strapGroup.visible = false;
            band.pcbAssembly.visible = true; band.pcbAssembly.position.set(0, benchPcbY, 0); band.pcbAssembly.rotation.set(0, 0, 0);
            band.pcbGroup.visible = true;
            band.tiltGroup.visible = true; band.tiltGroup.position.set(-0.46, 0.175, 0.25);
            // Snaps horizontally from right (+X) straight into open side of J2 socket!
            band.motorGroup.visible = true;
            band.motorGroup.position.set(0.44 + 0.68 * (1 - e), 0.115, 0.42);
            band.ledGroup.visible = false; band.coinGroup.visible = false;
          }
        },
        {
          num: '3', eyebrow: 'Step 3 of 8 · PCB Bench', time: '16 min left', title: 'Plug 3 mm Alert LED into J3',
          desc: 'Push the 3 mm Red/Yellow Alert LED straight down into vertical socket J3—make sure the longer (+) leg goes into the left (+) hole!',
          hw: { ico: ICONS.wire, qty: '1×' },
          loupe: { art: LOUPE.led, anchor: [-0.56, benchPcbY + 0.22, -0.44] }, tab: 'build',
          cam: [3.6, 5.1, 3.9], target: [-0.35, benchPcbY + 0.20, -0.25], zoom: 1.64,
          need: [{ ico: ICONS.wire, name: '3 mm Alert LED', sub: 'Long leg (+) → left J3 hole', qty: '1×' }],
          apply: (t) => {
            const e = easeOut(t);
            mountStandalone();
            band.chassisGroup.visible = false; band.coverGroup.visible = false; band.strapGroup.visible = false;
            band.pcbAssembly.visible = true; band.pcbAssembly.position.set(0, benchPcbY, 0); band.pcbAssembly.rotation.set(0, 0, 0);
            band.pcbGroup.visible = true;
            band.tiltGroup.visible = true; band.tiltGroup.position.set(-0.46, 0.175, 0.25);
            band.motorGroup.visible = true; band.motorGroup.position.set(0.44, 0.115, 0.42);
            band.ledGroup.visible = true; band.ledGroup.position.set(-0.56, 0.185 + 0.72 * (1 - e), -0.44);
            band.coinGroup.visible = false;
          }
        },
        {
          num: '4', eyebrow: 'Step 4 of 8 · PCB Bench', time: '13 min left', title: 'Slide 3V coin cell under clip',
          desc: 'Slide the silver 3V coin cell horizontally sideways under the metal retaining clip (+ side up). Your entire circuit is now built and ready to test before boxing it up!',
          hw: { ico: ICONS.coin, qty: '1×' },
          loupe: { art: LOUPE.coin, anchor: [0.38, benchPcbY + 0.15, -0.22] }, tab: 'build',
          cam: [3.8, 5.1, 4.2], target: [0.22, benchPcbY + 0.14, -0.14], zoom: 1.56,
          need: [{ ico: ICONS.coin, name: '3V lithium coin cell', sub: 'Slide sideways under clip (+ up)', qty: '1×' }],
          apply: (t) => {
            const e = easeOut(t);
            mountStandalone();
            band.chassisGroup.visible = false; band.coverGroup.visible = false; band.strapGroup.visible = false;
            band.pcbAssembly.visible = true; band.pcbAssembly.position.set(0, benchPcbY, 0); band.pcbAssembly.rotation.set(0, 0, 0);
            band.pcbGroup.visible = true;
            band.clipSpringPivot.rotation.set(0, 0, 0);
            band.tiltGroup.visible = true; band.tiltGroup.position.set(-0.46, 0.175, 0.25);
            band.motorGroup.visible = true; band.motorGroup.position.set(0.44, 0.115, 0.42);
            band.ledGroup.visible = true; band.ledGroup.position.set(-0.56, 0.185, -0.44);
            // Silver spring clip visibly flexes UP (+Z rotation) as coin cell pushes in from +X, then snaps down!
            band.clipSpringPivot.rotation.z = Math.sin(e * Math.PI) * 0.42;
            band.coinGroup.visible = true;
            band.coinGroup.position.set(0.38 + 0.82 * (1 - e), 0.095 + 0.03 * (1 - e), -0.22);
            band.coinGroup.rotation.set(0, 0, -0.10 * (1 - e));
          }
        },
        {
          num: '5', eyebrow: 'Step 5 of 8 · Watch Pod', time: '9 min left', title: 'Seat assembled PCB into pod',
          desc: 'Lift the completed PCB slightly as the warm-white watch pod slides underneath, then angle the Bulb-Yellow ON/OFF switch (SW1) cleanly into the open front bezel notch and seat it flat.',
          hw: { ico: ICONS.strap, qty: '1×' },
          loupe: { art: LOUPE.pcbInPod, anchor: [0.10, basePcbY + 0.18, 0.85] }, tab: 'build', animSpeed: 0.62,
          cam: [4.2, 4.4, 4.8], target: [0.04, 1.44, 0.12], zoom: 1.38,
          need: [
            { ico: ICONS.strap, name: '3D-printed watch pod',   sub: 'Open front notch for SW1', qty: '1×' },
            { ico: ICONS.board, name: 'Assembled circuit PCB',  sub: 'Insert switch-side first', qty: '1×' },
          ],
          apply: (t) => {
            mountStandalone();
            resetPcbComponents();
            band.chassisGroup.visible = true;
            band.coverGroup.visible = false; band.strapGroup.visible = false;
            // Phase 1 (0..0.44): PCB stays seamlessly from Step 4's exact spot and lifts gently as watch pod glides in underneath!
            // Phase 2 (0.44..1.0): PCB angles switch-side-first cleanly into the open front bezel notch and seats flat!
            if (t < 0.44) {
              const p1 = easeOut(t / 0.44);
              band.chassisGroup.position.y = band.podY - 0.95 * (1 - p1);
              band.pcbAssembly.position.set(0, basePcbY + 0.56 * p1, 0.14 * p1);
              band.pcbAssembly.rotation.set(0.28 * p1, 0, 0);
            } else {
              const p2 = easeOut((t - 0.44) / 0.56);
              band.chassisGroup.position.y = band.podY;
              band.pcbAssembly.position.set(0, basePcbY + 0.56 * (1 - p2), 0.14 * (1 - p2));
              band.pcbAssembly.rotation.set(0.28 * (1 - p2), 0, 0);
            }
          }
        },
        {
          num: '6', eyebrow: 'Step 6 of 8 · Watch Pod', time: '5 min left', title: 'Snap clear OHP/PET cover',
          desc: 'Press the crystal-clear PET faceplate flush into the warm-white bezel—the 3 mm Alert LED dome pokes cleanly through its beacon cutout while every PCB trace stays visible.',
          hw: { ico: ICONS.wire, qty: '1×' },
          loupe: { art: LOUPE.cover, anchor: [-0.25, baseCovY + 0.1, -0.15] }, tab: 'build',
          cam: [4.2, 4.0, 4.5], target: [0, 1.45, 0], zoom: 1.38,
          need: [{ ico: ICONS.wire, name: 'Clear OHP/PET faceplate', sub: 'With 3.5 mm LED beacon hole', qty: '1×' }],
          apply: (t) => {
            const e = easeOut(t);
            mountStandalone();
            band.chassisGroup.visible = true; band.chassisGroup.position.y = band.podY;
            resetPcbComponents();
            band.pcbAssembly.position.set(0, basePcbY, 0);
            band.coverGroup.visible = true; band.coverGroup.position.y = baseCovY + 0.88 * (1 - e);
            band.strapGroup.visible = false;
          }
        },
        {
          num: '7', eyebrow: 'Step 7 of 8 · Watch Pod', time: '2 min left', title: 'Insert U-strap & fold Velcro ends',
          desc: 'Form a U-shape with your 20 cm double-sided Velcro strip (no buckle needed). Push both ends straight up through the left & right bridge slots, wrap over each bar, and press both ends flat onto the Velcro strap to lock!',
          hw: { ico: ICONS.strap, qty: '1×' },
          loupe: { art: LOUPE.strapR, anchor: [1.32, 1.32, 0] }, tab: 'build', animSpeed: 0.56,
          cam: [5.4, 2.8, 6.0], target: [0, 0.42, 0], zoom: 0.92,
          need: [{ ico: ICONS.strap, name: '20 cm double-sided Velcro strip', sub: 'Insert U-ends → fold flat onto strap', qty: '1×' }],
          apply: (t) => {
            resetBandFull();
            if (t < 0.46) {
              band.setStrapPose(easeOut(t / 0.46), 0);
            } else {
              band.setStrapPose(1, easeOut((t - 0.46) / 0.54));
            }
          }
        },
        {
          num: '8', eyebrow: 'Step 8 of 8 · Field Test', time: 'Ready!', title: 'Raise wrist to test buzz',
          desc: 'Press and hold on the person—or hold the test button—to raise his arm toward his face. Past 35°, the tilt switch closes, flashing the 3 mm LED and buzzing the Smart Band on his wrist!',
          hw: { ico: ICONS.tilt, qty: '1×' },
          loupe: { art: LOUPE.testTilt, anchor: testAnchor }, tab: 'test',
          cam: [3.2, 2.2, 3.8], target: [0.12, 1.05, 0.08], zoom: 1.52,
          need: [{ ico: ICONS.strap, name: 'Wear on dominant wrist', sub: 'Switch SW1 ON · raise > 35°', qty: '1×' }],
          apply: (t, { testAmount }) => {
            resetBandFull();
            person.group.visible = true;
            if (tiltPivot.parent !== person.wristMount) person.wristMount.add(tiltPivot);
            // True wristwatch proportion snug right around his hanging wrist!
            tiltPivot.scale.setScalar(0.088);
            tiltPivot.rotation.set(Math.PI / 2, 0, -Math.PI / 2);
            tiltPivot.position.set(0.032, 0, 0);
            // Both hands start naturally DOWN at his sides; pressing raises his right arm smoothly up toward his face!
            person.rightShoulder.rotation.set(-testAmount * 0.95, 0, 0.07 + testAmount * 0.16);
            person.elbowPivot.rotation.set(-testAmount * 1.38, -testAmount * 0.42, 0);
            person.headGroup.rotation.y = testAmount * 0.16;
          }
        }
      ]
    };
  }
};
