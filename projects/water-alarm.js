import * as THREE from 'three';
import {
  PAL, ICONS,
  createWaterBucket, createWaterAlarmSaddle
} from '../engine/parts.js?v=46';
import { createWire, createCurrentPulses } from '../engine/wires.js?v=3';
import { easeOut } from '../engine/viewer.js';

const LOUPE = {
  elevator: `
    <rect x="-36" y="-40" width="72" height="64" rx="6" fill="#ffffff" stroke="#121212" stroke-width="2"/>
    <rect x="-22" y="-28" width="44" height="44" rx="2" fill="#f5f4f0" stroke="#121212" stroke-width="1.6"/>
    <rect x="-5" y="-34" width="10" height="64" rx="2" fill="#2e2e2c" stroke="#121212" stroke-width="1.6"/>
    <rect x="-15" y="-12" width="30" height="14" rx="2" fill="#2e2e2c" stroke="#121212" stroke-width="1.8"/>
    <rect x="-15" y="-7" width="30" height="3.5" fill="#ffd21f"/>
    <circle cx="0" cy="34" r="9" fill="#2e2e2c" stroke="#121212" stroke-width="1.8"/>
    <circle cx="0" cy="34" r="3" fill="#ffd21f"/>
    <text x="0" y="56" text-anchor="middle" fill="#121212" font-family="Noto Sans Display" font-weight="800" font-size="11">SNAP C-CLIP BEARINGS</text>
  `,
  telescoping: `
    <rect x="-52" y="-12" width="48" height="36" rx="4" fill="#ffffff" stroke="#121212" stroke-width="2"/>
    <rect x="4" y="-12" width="48" height="36" rx="4" fill="#f5f4f0" stroke="#121212" stroke-width="2"/>
    <rect x="-16" y="-4" width="36" height="14" rx="2" fill="#2e2e2c" stroke="#121212" stroke-width="1.6"/>
    <circle cx="-38" cy="3" r="10" fill="#2e2e2c" stroke="#121212" stroke-width="1.8"/>
    <circle cx="-38" cy="3" r="3.2" fill="#ffd21f"/>
    <path d="M-24 -32h48m-7-6 7 6-7 6" fill="none" stroke="#121212" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="0" y="52" text-anchor="middle" fill="#121212" font-family="Noto Sans Display" font-weight="800" font-size="11">SLIDE JAWS + M10 SCREW</text>
  `,
  wires: `
    <circle cx="24" cy="-14" r="16" fill="#ffd21f" stroke="#121212" stroke-width="1.8"/>
    <circle cx="24" cy="-14" r="12" fill="#2e2e2c" stroke="#121212" stroke-width="1.6"/>
    <path d="M10 -14 H-26 V26" fill="none" stroke="#2563eb" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M12 -6 H-16 V26" fill="none" stroke="#c94a38" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="-34" y="4" width="26" height="12" rx="2" fill="#2e2e2c" stroke="#121212" stroke-width="1.6"/>
    <text x="0" y="52" text-anchor="middle" fill="#121212" font-family="Noto Sans Display" font-weight="800" font-size="11">Ø23 BUZZER + 2 PROBES</text>
  `,
  battery: `
    <rect x="-26" y="-22" width="52" height="58" rx="4" fill="#ffffff" stroke="#121212" stroke-width="2"/>
    <rect x="-16" y="-12" width="32" height="42" rx="2" fill="#f5f1e8" stroke="#121212" stroke-width="1.8"/>
    <rect x="-13" y="-24" width="26" height="10" rx="1.5" fill="#2e2e2c" stroke="#121212" stroke-width="1.6"/>
    <path d="M0 -48v16m-6-6 6 6 6-6" fill="none" stroke="#121212" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="0" y="54" text-anchor="middle" fill="#121212" font-family="Noto Sans Display" font-weight="800" font-size="11">9V DRY OUTER CRADLE</text>
  `,
  clampRim: `
    <rect x="-6" y="-4" width="12" height="44" rx="2" fill="#e5e2da" stroke="#121212" stroke-width="2"/>
    <path d="M-38 -14 h76 v36 h-22 v-22 h-32 v22 h-22 Z" fill="#ffffff" stroke="#121212" stroke-width="2" stroke-linejoin="round"/>
    <circle cx="-44" cy="-4" r="9" fill="#2e2e2c" stroke="#121212" stroke-width="1.8"/>
    <circle cx="-44" cy="-4" r="3" fill="#ffd21f"/>
    <text x="0" y="54" text-anchor="middle" fill="#121212" font-family="Noto Sans Display" font-weight="800" font-size="11">CLAMPS 1.5–20 MM RIM</text>
  `,
  dialDepth: `
    <rect x="-4" y="-38" width="8" height="58" fill="#2e2e2c" stroke="#121212" stroke-width="1.5"/>
    <rect x="-16" y="-18" width="32" height="12" rx="2" fill="#2e2e2c" stroke="#121212" stroke-width="1.8"/>
    <line x1="-8" y1="-6" x2="-8" y2="12" stroke="#dc955b" stroke-width="3" stroke-linecap="round"/>
    <line x1="8" y1="-6" x2="8" y2="12" stroke="#dc955b" stroke-width="3" stroke-linecap="round"/>
    <circle cx="0" cy="28" r="11" fill="#2e2e2c" stroke="#121212" stroke-width="2"/>
    <circle cx="0" cy="28" r="3.5" fill="#ffd21f"/>
    <path d="M26 -24v24m-5-5 5 5 5-5" fill="none" stroke="#121212" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="0" y="54" text-anchor="middle" fill="#121212" font-family="Noto Sans Display" font-weight="800" font-size="11">45 MM DEPTH TRAVEL</text>
  `,
  waterTouch: `
    <rect x="-52" y="8" width="104" height="28" rx="4" fill="#93c5fd" stroke="#1d4ed8" stroke-width="1.8"/>
    <rect x="-24" y="-22" width="48" height="12" rx="2" fill="#2e2e2c" stroke="#121212" stroke-width="1.8"/>
    <line x1="-12" y1="-10" x2="-12" y2="18" stroke="#dc955b" stroke-width="3.2" stroke-linecap="round"/>
    <line x1="12" y1="-10" x2="12" y2="18" stroke="#dc955b" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M0 32v-20m-6 6 6-6 6 6" fill="none" stroke="#1d4ed8" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="0" y="54" text-anchor="middle" fill="#121212" font-family="Noto Sans Display" font-weight="800" font-size="11.5">WATER CLOSES CIRCUIT</text>
  `
};

export default {
  name: 'Water Alarm',
  subtitle: '2-Jaw Clamp + M8 Elevator · Ages 9–12',
  category: 'Home Water Saver · NCERT Conductivity',
  shortDesc: 'Telescoping 2-jaw overflow alarm',
  time: '20 min',
  age: '9–12 yrs',
  level: 'Easy',
  levelDots: 2,
  price: '₹449',
  kitImage: 'art/water-alarm.webp',
  kitImageCaption: 'Bulb 02 · Assembled Water Alarm',
  comicUrl: 'comic-2.html',
  comicLabel: 'Bulb Comic #2',
  youtubeUrl: 'https://www.youtube.com/watch?v=v-VT2_qfCs8',
  testButtonLabel: 'Hold to fill bucket (rise water)',
  testClosedLabel: 'OVERFLOW — BEEEEEP!',
  beepFreq: 2600,
  beepType: 'square',
  beforeYouStart: [
    { icon: '💧', html: '<b>Zero MDF dock, zero soldering!</b> Everything clips straight onto your bucket or tank rim.' },
    { icon: '🔩', html: '<b>Telescoping 2-Jaw Saddle</b> + <b>M8 Probe Elevator</b> assembled in <b>7 steps</b>.' },
    { icon: '📖', html: 'Optional: read <b>Bulb Comics #2</b> first to see how tap water conducts electricity.' }
  ],
  kitIncludes: [
    '3D-printed Warm-White Jaw 1 (Dry 9V + Ø23 mm Buzzer) &amp; Jaw 2 (Long-Arm Inner Jaw)',
    'Captive Braun M10×2.5 Rim Screw (clamps 1.5–20 mm rims with zero exposed threads)',
    'Vertical M8×2.0 Elevator Leadscrew + Slim 2-Wire Probe Carriage (~45 mm depth travel)',
    'Ø23 mm eared active piezo buzzer, 9V battery and snap cap, and two probe wires',
    'XF-25 mini breadboard and 2 mm clear acrylic cover'
  ],

  buildScene(scene) {
    const root = new THREE.Group();
    root.position.set(0, 0, 0);
    scene.add(root);

    const bucket = createWaterBucket({ position: [-0.45, 0, 0], radius: 1.28, height: 2.16 });
    const RIM_POS = new THREE.Vector3(...bucket.rimClipPos);
    RIM_POS.x += 0.08;
    const saddle = createWaterAlarmSaddle({ position: RIM_POS.toArray() });

    // Current-pulse path across top trough & down to water probes during Field Test
    const pTop = new THREE.Vector3(bucket.rimClipPos[0] + 0.36, bucket.rimClipPos[1] + 0.28, 0);
    const pMid = new THREE.Vector3(bucket.rimClipPos[0] - 0.36, bucket.rimClipPos[1] + 0.28, 0);
    const pTip = new THREE.Vector3(bucket.rimClipPos[0] - 0.42, bucket.rimClipPos[1] - 0.88, 0);
    const wPulse1 = createWire(pTop, new THREE.Vector3(-0.2, 0.04, 0), new THREE.Vector3(0.2, 0.04, 0), pMid, PAL.wirePos);
    const wPulse2 = createWire(pMid, new THREE.Vector3(-0.04, -0.35, 0), new THREE.Vector3(-0.04, 0.35, 0), pTip, PAL.wireSig);
    wPulse1.group.visible = false;
    wPulse2.group.visible = false;

    const pulseGroup = new THREE.Group();
    const pulses = createCurrentPulses([wPulse1, wPulse2], pulseGroup);

    root.add(bucket.group, saddle.group, ...saddle.soundRings, pulseGroup);

    const BENCH_POS = new THREE.Vector3(0.15, 1.56, 0);
    const RIM_SCREW_Y = 8.0 / 48;
    const ELEV_X = -8.2 / 48;

    const resetSaddleFull = (pos = RIM_POS, jawGap = 0.26, depth01 = 0.24) => {
      saddle.group.visible = true;
      saddle.group.position.copy(pos);
      saddle.jaw1Group.visible = true; saddle.jaw1Group.position.set(0, 0, 0);
      saddle.jaw2Group.visible = true; saddle.jaw2Group.position.set(-jawGap, 0, 0);
      saddle.rimScrewGroup.visible = true; saddle.rimScrewGroup.position.set(0, RIM_SCREW_Y, 0); saddle.rimScrewGroup.rotation.x = 0;
      saddle.elevAssembly.visible = true; saddle.elevAssembly.position.set(0, 0, 0);
      saddle.elevScrewGroup.visible = true; saddle.elevScrewGroup.position.set(ELEV_X, 0, 0);
      saddle.carriageGroup.visible = true;
      saddle.probeTipsGroup.visible = true;
      saddle.sensorWiresGroup.visible = true;
      saddle.sensorWiresGroup.position.y = 0;
      saddle.breadboard.visible = true; saddle.breadboard.position.copy(saddle.boardRestPos);
      saddle.acrylicCover.visible = true; saddle.acrylicCover.position.copy(saddle.coverRestPos);
      saddle.buzzerGroup.visible = true; saddle.buzzerGroup.position.copy(saddle.buzRestPos);
      saddle.batteryGroup.visible = true; saddle.batteryGroup.position.copy(saddle.batRestPos);
      saddle.setCarriageDepth(depth01);
    };

    return {
      root,
      clickableMesh: bucket.hitMesh,
      hoverables: [
        { letter: 'A', name: 'Jaw 1 · Dry 9V & Buzzer shell',    objects: [saddle.jaw1Group] },
        { letter: 'B', name: 'Jaw 2 · Long-Arm Inner Jaw',   objects: [saddle.jaw2Group] },
        { letter: 'C', name: 'Captive Braun M10 Rim Screw',       objects: [saddle.rimScrewGroup] },
        { letter: 'D', name: 'Vertical M8 Elevator Leadscrew',    objects: [saddle.elevScrewGroup] },
        { letter: 'E', name: 'Slim 2-Wire Probe Carriage',        objects: [saddle.carriageGroup] },
        { letter: 'F', name: 'Ø23 mm Active Piezo Buzzer',        objects: [saddle.buzzerGroup] },
        { letter: 'G', name: '9V Battery + Snap Cap',             objects: [saddle.batteryGroup] },
        { letter: 'I', name: 'XF-25 mini breadboard',             objects: [saddle.breadboard] },
        { letter: 'J', name: '2 mm clear acrylic cover',          objects: [saddle.acrylicCover] },
        { letter: 'H', name: 'Water bucket / tank',               objects: [bucket.group] },
      ],
      onFrame({ isLast, testAmount, elapsed }) {
        const alarm = isLast && testAmount > 0.56;
        pulses.update(alarm, elapsed);
        if (alarm) {
          saddle.buzzerGroup.position.x = saddle.buzRestPos.x + Math.sin(elapsed * 82) * 0.018;
          saddle.soundRings.forEach((r, i) => {
            const u = (elapsed * 2.1 + i * 0.33) % 1;
            r.visible = true;
            r.scale.setScalar(1 + u * 3.4);
            r.position.set(
              saddle.group.position.x + saddle.buzRestPos.x,
              saddle.group.position.y + saddle.buzRestPos.y + u * 0.58,
              saddle.group.position.z
            );
            r.material.opacity = (1 - u) * 0.65;
          });
        } else {
          saddle.soundRings.forEach(r => { r.visible = false; r.material.opacity = 0; });
        }
      },
      steps: [
        {
          num: 'intro', eyebrow: 'Overview', time: '20 min', title: 'Water Alarm', desc: 'Telescoping 2-Jaw Water Overflow Alarm with M8 Probe Elevator.',
          hw: null, loupe: null, tab: 'intro',
          cam: [7.6, 5.4, 7.8], target: [-0.05, 1.05, 0], zoom: 1.04, need: [],
          apply: () => {
            bucket.group.visible = true; bucket.setLevel(0.45);
            resetSaddleFull(RIM_POS, 0.24, 0.24);
          }
        },
        {
          num: '0', eyebrow: 'Parts overview', time: '20 min build', title: 'Check the parts',
          desc: 'Everything included in the kit—clamps onto any 1.5–20 mm bucket or tank rim without drilling.',
          hw: null, loupe: null, tab: 'parts',
          cam: [6.8, 4.8, 7.2], target: [0.15, 1.15, 0], zoom: 1.16,
          need: [
            { ico: ICONS.clamp,  name: 'Jaw 1 & Jaw 2 (White)',    sub: 'Dry outer + long-arm inner jaw', qty: '2×' },
            { ico: ICONS.screw,  name: 'Braun M10 & M8 screws',    sub: 'Rim clamp + depth elevator',  qty: '2×' },
            { ico: ICONS.probe,  name: '2-Wire carriage + leads',  sub: '~45 mm vertical travel',      qty: '1×' },
            { ico: ICONS.buz,    name: 'Ø23 mm Active buzzer',     sub: 'Seats in the outer jaw',           qty: '1×' },
            { ico: ICONS.bat,    name: '9V Battery + snap cap',    sub: 'Lower compartment',            qty: '1×' },
            { ico: ICONS.board,  name: 'XF-25 mini breadboard',    sub: 'Center pocket', qty: '1×' },
            { ico: ICONS.acrylic, name: '2 mm acrylic cover',       sub: 'Slides into the front rails', qty: '1×' },
          ],
          apply: () => {
            bucket.group.visible = false;
            resetSaddleFull(BENCH_POS, 0.78, 0.45);
            saddle.rimScrewGroup.position.x = -0.45;
            saddle.elevAssembly.position.x = -0.58;
            saddle.buzzerGroup.position.x += 0.55;
            saddle.breadboard.position.x += 0.55;
            saddle.acrylicCover.position.x += 1.15;
            saddle.batteryGroup.position.x = saddle.batRestPos.x + 0.55;
          }
        },
        {
          num: '1', eyebrow: 'Step 1 of 7', time: '14 min left', title: 'Snap in the M8 probe elevator',
          desc: 'Thread the slim 2-wire carriage halfway onto the vertical M8 leadscrew, then press both ends straight into Jaw 2\'s twin C-clip snap-in bearings from the front until they click!',
          hw: { ico: ICONS.screw, qty: '1×' },
          loupe: { art: LOUPE.elevator, anchor: [-0.05, 0.95, 0] }, tab: 'build', animSpeed: 0.68,
          cam: [-5.8, 3.6, 5.8], target: [-0.05, 0.95, 0], zoom: 1.32,
          need: [
            { ico: ICONS.clamp, name: 'Jaw 2 · Long-Arm Inner Jaw', sub: 'Twin C-clip bearings',       qty: '1×' },
            { ico: ICONS.screw, name: 'M8 Elevator + Carriage',  sub: 'Clicks straight in from side', qty: '1×' },
          ],
          apply: (t) => {
            bucket.group.visible = false;
            saddle.group.visible = true;
            saddle.group.position.copy(BENCH_POS);
            saddle.jaw1Group.visible = false;
            saddle.buzzerGroup.visible = false;
            saddle.batteryGroup.visible = false;
            saddle.acrylicCover.visible = false;
            saddle.breadboard.visible = false;
            saddle.rimScrewGroup.visible = false;
            saddle.sensorWiresGroup.visible = false;
            saddle.probeTipsGroup.visible = false;

            saddle.jaw2Group.visible = true;
            saddle.jaw2Group.position.set(0, 0, 0);

            // Phase 1: Carriage threads onto vertical M8 screw; Phase 2: Entire assembly clicks into Jaw 2's C-clips!
            const p1 = easeOut(t / 0.48);
            const p2 = easeOut((t - 0.45) / 0.55);
            saddle.elevAssembly.visible = true;
            saddle.elevAssembly.position.set(-0.92 * (1 - p2), 0, 0);
            saddle.elevScrewGroup.visible = true;
            saddle.carriageGroup.visible = true;
            saddle.setCarriageDepth(0.48 * p1);
          }
        },
        {
          num: '2', eyebrow: 'Step 2 of 7', time: '12 min left', title: 'Slide Jaw 2 onto Jaw 1 & add screw',
          desc: 'Slide Jaw 2\'s upper dovetail sleeve horizontally onto Jaw 1\'s core tongue, then drop the captive horizontal Braun M10 rim screw into the U-collar and thread it in.',
          hw: { ico: ICONS.clamp, qty: '2×' },
          loupe: { art: LOUPE.telescoping, anchor: [-0.10, 1.70, 0] }, tab: 'build', animSpeed: 0.68,
          cam: [6.2, 4.4, 6.6], target: [0.05, 1.15, 0], zoom: 1.24,
          need: [
            { ico: ICONS.clamp, name: 'Jaw 1 · Dry Outer Shell', sub: 'Dovetail core tongue',     qty: '1×' },
            { ico: ICONS.screw, name: 'Braun M10 Rim Screw',     sub: 'Captive neck in U-collar', qty: '1×' },
          ],
          apply: (t) => {
            bucket.group.visible = false;
            saddle.group.visible = true;
            saddle.group.position.copy(BENCH_POS);
            saddle.jaw1Group.visible = true;
            saddle.buzzerGroup.visible = false;
            saddle.batteryGroup.visible = false;
            saddle.acrylicCover.visible = false;
            saddle.breadboard.visible = false;
            saddle.sensorWiresGroup.visible = false;
            saddle.probeTipsGroup.visible = false;
            saddle.elevAssembly.visible = true; saddle.elevAssembly.position.set(0, 0, 0);
            saddle.setCarriageDepth(0.48);

            const p1 = easeOut(t / 0.50);
            saddle.jaw2Group.visible = true;
            saddle.jaw2Group.position.set(-1.15 + 0.72 * p1, 0, 0);

            const p2 = easeOut((t - 0.48) / 0.52);
            saddle.rimScrewGroup.visible = t >= 0.48;
            saddle.rimScrewGroup.position.set(-0.78 * (1 - p2), RIM_SCREW_Y, 0);
            saddle.rimScrewGroup.rotation.x = p2 * Math.PI * 3;
          }
        },
        {
          num: '3', eyebrow: 'Step 3 of 7', time: '9 min left', title: 'Fit the buzzer and route the probes',
          desc: 'Seat the 23 mm buzzer in the upper compartment and the XF-25 breadboard in the center pocket. Route the two sensor wires through the top slots and down to the probe carriage.',
          hw: { ico: ICONS.buz, qty: '1×' },
          loupe: { art: LOUPE.wires, anchor: [0.25, 1.75, 0] }, tab: 'build', animSpeed: 0.68,
          cam: [6.2, 4.8, 6.6], target: [0.05, 1.25, 0], zoom: 1.26,
          need: [
            { ico: ICONS.buz,   name: 'Ø23 mm Active buzzer', sub: 'Fit into the upper compartment',          qty: '1×' },
            { ico: ICONS.board, name: 'XF-25 mini breadboard', sub: 'Fit into the center pocket', qty: '1×' },
            { ico: ICONS.probe, name: '2× Sensor probe wires', sub: 'Through trough & carriage',  qty: '2×' },
          ],
          apply: (t) => {
            bucket.group.visible = false;
            saddle.group.visible = true;
            saddle.group.position.copy(BENCH_POS);
            saddle.jaw1Group.visible = true;
            saddle.jaw2Group.visible = true; saddle.jaw2Group.position.set(-0.43, 0, 0);
            saddle.rimScrewGroup.visible = true; saddle.rimScrewGroup.position.set(0, RIM_SCREW_Y, 0);
            saddle.elevAssembly.visible = true; saddle.elevAssembly.position.set(0, 0, 0);
            saddle.setCarriageDepth(0.48);
            saddle.batteryGroup.visible = false;
            saddle.acrylicCover.visible = false;
            saddle.breadboard.visible = false;

            const p1 = easeOut(t / 0.50);
            saddle.buzzerGroup.visible = true;
            saddle.buzzerGroup.position.copy(saddle.buzRestPos);
            saddle.buzzerGroup.position.x += 0.90 * (1 - p1);
            saddle.breadboard.visible = true;
            saddle.breadboard.position.copy(saddle.boardRestPos);
            saddle.breadboard.position.x += 0.65 * (1 - p1);

            const p2 = easeOut((t - 0.45) / 0.55);
            saddle.sensorWiresGroup.visible = t >= 0.45;
            saddle.sensorWiresGroup.position.y = 0.65 * (1 - p2);
            saddle.probeTipsGroup.visible = t >= 0.58;
          }
        },
        {
          num: '4', eyebrow: 'Step 4 of 7', time: '7 min left', title: 'Install the battery and clear cover',
          desc: 'Snap the connector onto the 9V battery and seat it in the lower bay. Slide the clear acrylic cover down into the front rails until it reaches the bottom stop.',
          hw: { ico: ICONS.bat, qty: '1×' },
          loupe: { art: LOUPE.battery, anchor: [0.32, 0.45, 0] }, tab: 'build',
          cam: [6.4, 4.4, 6.4], target: [0.15, 1.05, 0], zoom: 1.24,
          need: [
            { ico: ICONS.bat, name: '9V Battery + snap cap', sub: 'Lower bay', qty: '1×' },
            { ico: ICONS.acrylic, name: '2 mm clear acrylic cover', sub: 'Front slide-in rails', qty: '1×' },
          ],
          apply: (t) => {
            const e = easeOut(t);
            bucket.group.visible = false;
            resetSaddleFull(BENCH_POS, 0.43, 0.48);
            saddle.sensorWiresGroup.position.y = 0;
            saddle.acrylicCover.position.y += 2.50 * (1 - easeOut((t - 0.42) / 0.58));
            saddle.batteryGroup.position.set(
              saddle.batRestPos.x + 0.85 * (1 - e),
              saddle.batRestPos.y + 0.25 * (1 - e),
              saddle.batRestPos.z
            );
          }
        },
        {
          num: '5', eyebrow: 'Step 5 of 7', time: '4 min left', title: 'Clamp onto bucket or tank rim',
          desc: 'Hook the 2-jaw saddle over any 1.5–20 mm bucket or tank rim with the 9V battery safely on the dry outside. Turn the horizontal Braun dial clockwise to pinch the rim tight!',
          hw: { ico: ICONS.clamp, qty: '1×' },
          loupe: { art: LOUPE.clampRim, anchor: [0.83, 1.88, 0] }, tab: 'build', animSpeed: 0.68,
          cam: [7.6, 5.4, 7.8], target: [-0.05, 1.15, 0], zoom: 1.06,
          need: [{ ico: ICONS.bucket, name: 'Bucket or water tank', sub: 'Fits 1.5–20 mm rims', qty: '1×' }],
          apply: (t) => {
            bucket.group.visible = true; bucket.setLevel(0.18);
            const p1 = easeOut(t / 0.52);
            const p2 = easeOut((t - 0.50) / 0.50);
            resetSaddleFull(
              new THREE.Vector3(RIM_POS.x, RIM_POS.y + 1.15 * (1 - p1), RIM_POS.z),
              0.46 - 0.22 * p2,
              0.48
            );
            saddle.rimScrewGroup.rotation.x = p2 * Math.PI * 4;
          }
        },
        {
          num: '6', eyebrow: 'Step 6 of 7', time: '2 min left', title: 'Dial your alert water depth',
          desc: 'Turn the bottom vertical Braun dial to raise or lower the 2-wire probe carriage across 45 mm of smooth travel. Set the tips just below the brim where you want the alarm to fire!',
          hw: { ico: ICONS.screw, qty: '1×' },
          loupe: { art: LOUPE.dialDepth, anchor: [0.42, 1.35, 0] }, tab: 'build',
          cam: [-5.6, 4.4, 6.4], target: [0.35, 1.35, 0], zoom: 1.24,
          need: [{ ico: ICONS.screw, name: 'Bottom M8 Braun dial', sub: 'Sets exact trigger height', qty: '1×' }],
          apply: (t) => {
            const e = easeOut(t);
            bucket.group.visible = true; bucket.setLevel(0.18);
            // Smoothly dial carriage from deep (0.72) up to near-brim alert height (0.22)
            resetSaddleFull(RIM_POS, 0.24, 0.72 - 0.50 * e);
          }
        },
        {
          num: '7', eyebrow: 'Step 7 of 7 · Field Test', time: 'Ready!', title: 'Fill bucket & test alarm',
          desc: 'Hold the test button—or click the bucket—to turn on the tap. The instant the rising water bridges the two stripped copper probe tips, the alarm beeps!',
          hw: { ico: ICONS.bucket, qty: '1×' },
          loupe: { art: LOUPE.waterTouch, anchor: [0.42, 1.05, 0] }, tab: 'test',
          cam: [7.6, 5.4, 7.8], target: [-0.05, 1.05, 0], zoom: 1.04,
          need: [{ ico: ICONS.bucket, name: 'Tap water test', sub: 'Bridges both probe tips', qty: '1×' }],
          apply: (t, { testAmount }) => {
            bucket.group.visible = true;
            bucket.setLevel(0.30 + testAmount * 1.87);
            resetSaddleFull(RIM_POS, 0.24, 0.22);
          }
        }
      ]
    };
  }
};
