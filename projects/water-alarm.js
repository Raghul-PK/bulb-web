import * as THREE from 'three';
import {
  PAL, ICONS,
  createWaterBucket, createWaterAlarmSaddle
} from '../engine/parts.js?v=59';
import { createCurrentPulses } from '../engine/wires.js?v=5';
import { easeOut } from '../engine/viewer.js';
import { fadeGroup, addTags } from '../engine/play.js?v=6';

const LOUPE = {
  elevator: `
    <rect x="-36" y="-40" width="72" height="64" rx="6" fill="#ffffff" stroke="#121212" stroke-width="2"/>
    <rect x="-22" y="-28" width="44" height="44" rx="2" fill="#f5f4f0" stroke="#121212" stroke-width="1.6"/>
    <rect x="-5" y="-34" width="10" height="64" rx="2" fill="#ffffff" stroke="#121212" stroke-width="1.6"/>
    <rect x="-15" y="-12" width="30" height="14" rx="2" fill="#ffffff" stroke="#121212" stroke-width="1.8"/>
    <path d="M-13 2v9h6v-9zM7 2v9h6v-9z" fill="#ffffff" stroke="#121212" stroke-width="1.4"/>
    <circle cx="0" cy="34" r="9" fill="#ffffff" stroke="#121212" stroke-width="1.8"/>
    <circle cx="0" cy="34" r="3" fill="#ffd21f"/>
    <text x="0" y="56" text-anchor="middle" fill="#121212" font-family="Instrument Sans, sans-serif" font-weight="600" font-size="11">SNAP C-CLIP BEARINGS</text>
  `,
  telescoping: `
    <rect x="-52" y="-12" width="48" height="36" rx="4" fill="#ffffff" stroke="#121212" stroke-width="2"/>
    <rect x="4" y="-12" width="48" height="36" rx="4" fill="#ffffff" stroke="#121212" stroke-width="2"/>
    <rect x="-16" y="-4" width="36" height="14" rx="2" fill="#ffffff" stroke="#121212" stroke-width="1.6"/>
    <circle cx="-38" cy="3" r="10" fill="#ffffff" stroke="#121212" stroke-width="1.8"/>
    <circle cx="-38" cy="3" r="3.2" fill="#ffd21f"/>
    <path d="M-38 -34v18m-5-5 5 5 5-5 M-8 -27h32m-6-5 6 5-6 5" fill="none" stroke="#121212" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="0" y="52" text-anchor="middle" fill="#121212" font-family="Instrument Sans, sans-serif" font-weight="600" font-size="11">SEAT SCREW, THEN TURN</text>
  `,
  board: `
    <path d="M-29 -31H31V-18.5H38V14.5H31V27H-29V14.5H-37V-18.5H-29Z" fill="#ffd21f" stroke="#121212" stroke-width="2" stroke-linejoin="round"/>
    <path d="M-24 -18.5H28M-24 14.5H28" stroke="#b08a00" stroke-width="1"/>
    <g fill="#121212"><circle cx="-20" cy="-24" r="1.9"/><circle cx="-9" cy="-24" r="1.9"/><circle cx="2" cy="-24" r="1.9"/><circle cx="13" cy="-24" r="1.9"/><circle cx="24" cy="-24" r="1.9"/><circle cx="-20" cy="-13" r="1.9"/><circle cx="-9" cy="-13" r="1.9"/><circle cx="2" cy="-13" r="1.9"/><circle cx="13" cy="-13" r="1.9"/><circle cx="24" cy="-13" r="1.9"/><circle cx="-20" cy="-2" r="1.9"/><circle cx="-9" cy="-2" r="1.9"/><circle cx="2" cy="-2" r="1.9"/><circle cx="13" cy="-2" r="1.9"/><circle cx="24" cy="-2" r="1.9"/><circle cx="-20" cy="9" r="1.9"/><circle cx="-9" cy="9" r="1.9"/><circle cx="2" cy="9" r="1.9"/><circle cx="13" cy="9" r="1.9"/><circle cx="24" cy="9" r="1.9"/><circle cx="-20" cy="20" r="1.9"/><circle cx="-9" cy="20" r="1.9"/><circle cx="2" cy="20" r="1.9"/><circle cx="13" cy="20" r="1.9"/><circle cx="24" cy="20" r="1.9"/></g>
    <g text-anchor="middle" fill="#121212" font-family="Noto Sans" font-weight="700" font-size="9.5"><text x="-30.5" y="-9.6">1</text><text x="-30.5" y="1.4">2</text><text x="-30.5" y="12.4">3</text></g>
    <path d="M-20 -24L24 -13" stroke="#dfe1e3" stroke-width="2"/><rect x="-10" y="-3.5" width="24" height="7" rx="2.5" transform="translate(0 -19) rotate(14)" fill="#d8b483" stroke="#121212" stroke-width="1.3"/>
    <path d="M9 -5v28a11 14 0 0 0 0-28z" fill="#2e2e2c" stroke="#e5e2da" stroke-width="1.2"/>
    <g fill="none" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
      <path d="M24 -24H46M13 -24V-42" stroke="#c94a38"/><path d="M24 -2H46" stroke="#121212"/><path d="M-9 20V38" stroke="#121212"/>
    </g>
    <g fill="#121212" font-family="Instrument Sans, sans-serif" font-weight="700" font-size="13" text-anchor="middle"><text x="-38" y="-22">+</text><text x="-38" y="27">−</text></g>
    <text x="0" y="55" text-anchor="middle" fill="#121212" font-family="Instrument Sans, sans-serif" font-weight="600" font-size="11">OUTER ROWS: + AND −</text>
  `,
  wires: `
    <rect x="-24" y="-34" width="48" height="16" rx="2" fill="#ffffff" stroke="#121212" stroke-width="1.8"/>
    <path d="M-32 -40v22q0 8 12 9" fill="none" stroke="#2563eb" stroke-width="4" stroke-linecap="round"/>
    <path d="M32 -40v22q0 8 -12 9" fill="none" stroke="#3b8459" stroke-width="4" stroke-linecap="round"/>
    <path d="M-18 -18v44h-4v6h20v-6h-4v-44zM6 -18v44h-4v6h20v-6h-4v-44z" fill="#ffffff" stroke="#121212" stroke-width="1.6"/>
    <line x1="-21" y1="-9" x2="-3" y2="-5" stroke="#dc955b" stroke-width="4.4" stroke-linecap="round"/><line x1="-21" y1="-1" x2="-3" y2="3" stroke="#dc955b" stroke-width="4.4" stroke-linecap="round"/><line x1="-21" y1="7" x2="-3" y2="11" stroke="#dc955b" stroke-width="4.4" stroke-linecap="round"/><line x1="-21" y1="15" x2="-3" y2="19" stroke="#dc955b" stroke-width="4.4" stroke-linecap="round"/><line x1="3" y1="-9" x2="21" y2="-5" stroke="#dc955b" stroke-width="4.4" stroke-linecap="round"/><line x1="3" y1="-1" x2="21" y2="3" stroke="#dc955b" stroke-width="4.4" stroke-linecap="round"/><line x1="3" y1="7" x2="21" y2="11" stroke="#dc955b" stroke-width="4.4" stroke-linecap="round"/><line x1="3" y1="15" x2="21" y2="19" stroke="#dc955b" stroke-width="4.4" stroke-linecap="round"/>
    <text x="0" y="52" text-anchor="middle" fill="#121212" font-family="Instrument Sans, sans-serif" font-weight="600" font-size="11">WIND 4 TURNS PER POST</text>
  `,
  cover: `
    <path d="M-32 4v32h64V4" fill="#ffffff" stroke="#121212" stroke-width="2"/>
    <path d="M-25 -20h50v49h-50z" fill="#e6f2fa" fill-opacity="0.75" stroke="#121212" stroke-width="1.8"/>
    <path d="M0 -45v18m-6-6 6 6 6-6" fill="none" stroke="#121212" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="0" y="54" text-anchor="middle" fill="#121212" font-family="Instrument Sans, sans-serif" font-weight="600" font-size="11">SLIDE COVER DOWN</text>
  `,
  clampRim: `
    <rect x="-6" y="-4" width="12" height="44" rx="2" fill="#e5e2da" stroke="#121212" stroke-width="2"/>
    <path d="M-38 -14 h76 v36 h-22 v-22 h-32 v22 h-22 Z" fill="#ffffff" stroke="#121212" stroke-width="2" stroke-linejoin="round"/>
    <circle cx="-44" cy="-4" r="9" fill="#ffffff" stroke="#121212" stroke-width="1.8"/>
    <circle cx="-44" cy="-4" r="3" fill="#ffd21f"/>
    <text x="0" y="54" text-anchor="middle" fill="#121212" font-family="Instrument Sans, sans-serif" font-weight="600" font-size="11">CLAMPS 1.5–20 MM RIM</text>
  `,
  dialDepth: `
    <rect x="-4" y="-38" width="8" height="58" fill="#ffffff" stroke="#121212" stroke-width="1.5"/>
    <rect x="-16" y="-18" width="32" height="12" rx="2" fill="#ffffff" stroke="#121212" stroke-width="1.8"/>
    <path d="M-15 -6v17h-2.5v3h13v-3h-2.5v-17z" fill="#ffffff" stroke="#121212" stroke-width="1.4"/><line x1="-17" y1="-3" x2="-5" y2="-1" stroke="#dc955b" stroke-width="2.6" stroke-linecap="round"/><line x1="-17" y1="1" x2="-5" y2="3" stroke="#dc955b" stroke-width="2.6" stroke-linecap="round"/><line x1="-17" y1="5" x2="-5" y2="7" stroke="#dc955b" stroke-width="2.6" stroke-linecap="round"/><line x1="-17" y1="9" x2="-5" y2="11" stroke="#dc955b" stroke-width="2.6" stroke-linecap="round"/><path d="M7 -6v17h-2.5v3h13v-3h-2.5v-17z" fill="#ffffff" stroke="#121212" stroke-width="1.4"/><line x1="5" y1="-3" x2="17" y2="-1" stroke="#dc955b" stroke-width="2.6" stroke-linecap="round"/><line x1="5" y1="1" x2="17" y2="3" stroke="#dc955b" stroke-width="2.6" stroke-linecap="round"/><line x1="5" y1="5" x2="17" y2="7" stroke="#dc955b" stroke-width="2.6" stroke-linecap="round"/><line x1="5" y1="9" x2="17" y2="11" stroke="#dc955b" stroke-width="2.6" stroke-linecap="round"/>
    <circle cx="0" cy="28" r="11" fill="#ffffff" stroke="#121212" stroke-width="2"/>
    <circle cx="0" cy="28" r="3.5" fill="#ffd21f"/>
    <path d="M26 -24v24m-5-5 5 5 5-5" fill="none" stroke="#121212" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="0" y="54" text-anchor="middle" fill="#121212" font-family="Instrument Sans, sans-serif" font-weight="600" font-size="11">40 MM DEPTH TRAVEL</text>
  `,
  waterTouch: `
    <rect x="-52" y="8" width="104" height="28" rx="4" fill="#93c5fd" stroke="#1d4ed8" stroke-width="1.8"/>
    <rect x="-24" y="-22" width="48" height="12" rx="2" fill="#ffffff" stroke="#121212" stroke-width="1.8"/>
    <path d="M-15 -10v17h-2.5v3h13v-3h-2.5v-17z" fill="#ffffff" stroke="#121212" stroke-width="1.4"/><line x1="-17" y1="-7" x2="-5" y2="-5" stroke="#dc955b" stroke-width="2.6" stroke-linecap="round"/><line x1="-17" y1="-3" x2="-5" y2="-1" stroke="#dc955b" stroke-width="2.6" stroke-linecap="round"/><line x1="-17" y1="1" x2="-5" y2="3" stroke="#dc955b" stroke-width="2.6" stroke-linecap="round"/><line x1="-17" y1="5" x2="-5" y2="7" stroke="#dc955b" stroke-width="2.6" stroke-linecap="round"/><path d="M7 -10v17h-2.5v3h13v-3h-2.5v-17z" fill="#ffffff" stroke="#121212" stroke-width="1.4"/><line x1="5" y1="-7" x2="17" y2="-5" stroke="#dc955b" stroke-width="2.6" stroke-linecap="round"/><line x1="5" y1="-3" x2="17" y2="-1" stroke="#dc955b" stroke-width="2.6" stroke-linecap="round"/><line x1="5" y1="1" x2="17" y2="3" stroke="#dc955b" stroke-width="2.6" stroke-linecap="round"/><line x1="5" y1="5" x2="17" y2="7" stroke="#dc955b" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M0 32v-20m-6 6 6-6 6 6" fill="none" stroke="#1d4ed8" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="0" y="54" text-anchor="middle" fill="#121212" font-family="Instrument Sans, sans-serif" font-weight="600" font-size="11.5">WATER CLOSES CIRCUIT</text>
  `
};

// See inside labels, in millimetres from the rim screw
const TAGS = [
  ['Buzzer', 20, -15, 0], ['9V battery', 20, -72, 0], ['+', 20, -57.5, -7], ['−', 20, -57.5, 3],
  ['Probe wire 1', 20, -5, 23], ['Probe wire 2', 20, -14, -25], ['Copper coils', -24, -35, 21],
  ['1 kΩ resistor', 20, -41, 24], ['Transistor', 20, -45, -23],
];

export default {
  name: 'Water Alarm',
  subtitle: 'Ages 9–12',
  category: 'Home Water Saver',
  shortDesc: 'Clamp-on alarm that beeps when water reaches your mark',
  age: '9–12',
  level: 'Easy',
  levelDots: 1,
  price: '₹449',
  kitImage: 'art/water-alarm.webp',
  kitImageCaption: 'Bulb 02 · Assembled Water Alarm',
  comicUrl: 'comic-2.html',
  comicLabel: 'Comic #2',
  testButtonLabel: 'Hold to fill bucket (rise water)',
  testClosedLabel: 'OVERFLOW — BEEEEEP!',
  beepFreq: 2600,
  beepType: 'square',
  beforeYouStart: [
    { icon: '💧', html: '<b>Zero MDF dock, zero soldering!</b> Everything clips straight onto your bucket or tank rim.' },
    { icon: '🔩', html: '<b>Telescoping 2-Jaw Saddle</b> + <b>M8 Probe Elevator</b> assembled in <b>9 steps</b>.' },
    { icon: '📖', html: 'Optional: read <b>Bulb Comics #2</b> first for the story behind it.' }
  ],
  kitIncludes: [
    '3D-printed White Jaw 1 (Dry 9V + Ø23 mm Buzzer) &amp; Jaw 2 (Long-Arm Inner Jaw with two wire guides)',
    'Captive Braun M10×2.5 Rim Screw (clamps 1.5–20 mm rims with zero exposed threads)',
    'Vertical M8×2.0 Elevator Leadscrew + Twin-Post Water Level Slider (~40 mm depth travel)',
    'Ø23 mm eared active piezo buzzer, 9V battery and snap cap, and two probe wires',
    'Yellow XF-25 mini breadboard, BC547 transistor and 1 kΩ resistor',
    '2 mm clear acrylic cover with a 19-hole sound grille'
  ],

  buildScene(scene) {
    const root = new THREE.Group();
    root.position.set(0, 0, 0);
    scene.add(root);

    const bucket = createWaterBucket({ position: [-0.45, 0, 0], radius: 1.28, height: 2.32 });
    const RIM_POS = new THREE.Vector3(...bucket.rimClipPos);
    RIM_POS.x += 0.08;
    const saddle = createWaterAlarmSaddle({ position: RIM_POS.toArray() });

    // Current pulses follow the two sensor leads during the Field Test
    const pulseGroup = new THREE.Group();
    pulseGroup.position.copy(RIM_POS);
    const flow = (w, reverse) => ({ curve: { getPointAt: (u, out) => w.curve.getPointAt(reverse ? 1 - u : u, out) } });
    const pulses = createCurrentPulses(saddle.sensorWires.map(w => flow(w, w.side < 0)), pulseGroup, 8, 0.045);
    const innerPulses = createCurrentPulses(saddle.innerWires.map(w => flow(w)), pulseGroup, 2, 0.04);

    // Name tags for the See inside close-up
    const tagsGroup = new THREE.Group();
    tagsGroup.visible = false;
    saddle.group.add(tagsGroup);
    const drawTags = () => addTags(tagsGroup, TAGS.map(([text, x, y, z]) => [text, x / 48, y / 48, z / 48]), 0.115);

    // X-Ray button: see the wiring through the printed jaws
    const jawKeep = [saddle.rimScrewGroup, saddle.elevAssembly];
    const xrayJaws = on => [saddle.jaw1Group, saddle.jaw2Group].forEach(g => fadeGroup(g, on ? 0.14 : 1, jawKeep));

    root.add(bucket.group, saddle.group, ...saddle.soundRings, pulseGroup);

    const BENCH_POS = new THREE.Vector3(0.15, 1.56, 0);
    // Keep the same front angle when the completed inner jaw carries into Step 2.
    const INNER_JAW_VIEW = { cam: [-5.2, 4.6, 6.6], target: [-0.05, 1.16, 0], zoom: 1.26 };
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
      saddle.probeTipsGroup.visible = true; saddle.setWinding(1);
      saddle.sensorWiresGroup.visible = true;
      saddle.sensorWiresGroup.position.set(0, 0, 0);
      saddle.innerWiresGroup.visible = true;
      saddle.innerWires.forEach(w => { w.group.visible = true; });
      saddle.batteryBody.visible = true; saddle.batteryBody.position.set(0, 0, 0);
      saddle.transistor.visible = saddle.resistor.visible = true;
      saddle.transistor.position.x = 0; saddle.resistor.position.x = 7.2 / 48;
      saddle.breadboard.visible = true; saddle.breadboard.position.copy(saddle.boardRestPos);
      saddle.acrylicCover.visible = true; saddle.acrylicCover.position.copy(saddle.coverRestPos);
      saddle.buzzerGroup.visible = true; saddle.buzzerGroup.position.copy(saddle.buzRestPos);
      saddle.batteryGroup.visible = true; saddle.batteryGroup.position.copy(saddle.batRestPos);
      saddle.setCarriageDepth(depth01);
    };

    // Hands-on Overview: real travels from the CAD (rim gap up to 20 mm, 2.5 mm per turn; 40 mm of probe depth, 2 mm per turn)
    const MM = 1 / 48;
    const GAP_ON_RIM = 0.24, GAP_OPEN = 20 * MM;
    let playLevel = 0.45;

    const built = {
      root,
      clickableMesh: bucket.hitMesh,
      hoverables: [
        { letter: 'A', name: 'Jaw 1 · Dry 9V & Buzzer shell',    objects: [saddle.jaw1Group] },
        { letter: 'B', name: 'Jaw 2 · Long-Arm Inner Jaw',   objects: [saddle.jaw2Group] },
        { letter: 'C', name: 'Captive Braun M10 Rim Screw',       objects: [saddle.rimScrewGroup] },
        { letter: 'D', name: 'Vertical M8 Elevator Leadscrew',    objects: [saddle.elevScrewGroup] },
        { letter: 'E', name: 'Twin-Post Water Level Slider',      objects: [saddle.carriageGroup] },
        { letter: 'F', name: 'Ø23 mm Active Piezo Buzzer',        objects: [saddle.buzzerGroup] },
        { letter: 'G', name: '9V Battery + Snap Cap',             objects: [saddle.batteryGroup] },
        { letter: 'I', name: 'XF-25 mini breadboard',             objects: [saddle.breadboard] },
        { letter: 'J', name: '2 mm clear cover + sound grille',   objects: [saddle.acrylicCover] },
        { letter: 'K', name: 'Battery, buzzer and probe wires',   objects: [saddle.innerWiresGroup, saddle.sensorWiresGroup] },
        { letter: 'H', name: 'Water bucket / tank',               objects: [bucket.group] },
      ],
      play: {
        holdLabel: 'Hold to fill bucket',
        start: { press: 0, rim: 0, depth: 0.24, cover: 0, battery: 0, buzzer: 0, board: 0 },
        shells: [saddle.jaw1Group, saddle.jaw2Group],
        keepSolid: [saddle.rimScrewGroup, saddle.elevAssembly],
        insideView: { cam: [9.6, 3.9, 3.5], target: [0.6, 1.52, 0], zoom: 2.1, phoneZoom: 1.3 },
        leave() {
          [bucket.group, saddle.sensorWiresGroup, saddle.innerWiresGroup, saddle.probeTipsGroup, saddle.acrylicCover].forEach(g => fadeGroup(g, 1));
          tagsGroup.visible = false;
          playLevel = 0.45;
        },
        // The clear cover holds the electronics in: it opens before they come out, and they go back in before it shuts
        onMove(key, t, targets) {
          const inside = ['battery', 'buzzer', 'board'];
          if (inside.includes(key) && t > 0.02) targets.cover = 1;
          if (key === 'cover' && t < 0.85) inside.forEach(k => { targets[k] = 0; });
        },
        handles: [
          { key: 'rim',     name: 'Rim screw',    hint: 'drag to turn',  mode: 'turn',  objects: [saddle.rimScrewGroup], screen: [0, 1], px: 170 },
          { key: 'rim',     name: 'Inner jaw',    hint: 'drag to slide', mode: 'slide', objects: [saddle.jaw2Group],
            along: [saddle.group, new THREE.Vector3(GAP_ON_RIM - GAP_OPEN, 0, 0)] },
          { key: 'depth',   name: 'Depth dial',   hint: 'drag to turn',  mode: 'turn',  objects: [saddle.elevScrewGroup], screen: [1, 0], px: 240 },
          { key: 'depth',   name: 'Water level slider', hint: 'drag up or down', mode: 'slide', objects: [saddle.carriageGroup],
            along: [saddle.elevAssembly, new THREE.Vector3(0, -40 * MM, 0)] },
          { key: 'cover',   name: 'Clear cover',  hint: 'drag up to open', mode: 'slide', objects: [saddle.acrylicCover],
            along: [saddle.group, new THREE.Vector3(0, 2.5, 0)] },
          { key: 'battery', name: '9V battery',   hint: 'drag out',      mode: 'slide', objects: [saddle.batteryGroup], along: [saddle.group, new THREE.Vector3(0.85, 0, 0)] },
          { key: 'buzzer',  name: 'Buzzer',       hint: 'drag out',      mode: 'slide', objects: [saddle.buzzerGroup],  along: [saddle.group, new THREE.Vector3(0.85, 0, 0)] },
          { key: 'board',   name: 'Breadboard',   hint: 'drag out',      mode: 'slide', objects: [saddle.breadboard],   along: [saddle.group, new THREE.Vector3(0.85, 0, 0)] },
          { key: 'press',   name: 'Bucket',       hint: 'hold to fill',  mode: 'hold',  objects: [bucket.group], last: true },
        ],
        apply(v, { explode: e, inside, dt }) {
          const gap = GAP_ON_RIM + (GAP_OPEN - GAP_ON_RIM) * v.rim;
          resetSaddleFull(RIM_POS.clone().lerp(BENCH_POS, e), gap + 0.5 * e, v.depth);
          saddle.rimScrewGroup.rotation.x = -(gap - GAP_ON_RIM) / MM / 2.5 * 2 * Math.PI;
          saddle.elevScrewGroup.rotation.y = v.depth * 40 / 2 * 2 * Math.PI;
          saddle.rimScrewGroup.position.x -= 0.45 * e;
          saddle.elevAssembly.position.x -= 0.58 * e;

          const open = Math.min(1, Math.max(0, (v.cover - 0.8) / 0.18));
          const out = k => Math.max(v[k] * open * 0.85, e * 0.55);
          saddle.acrylicCover.position.y += v.cover * 2.5 * (1 - e);
          saddle.acrylicCover.position.x += 1.15 * e;
          saddle.batteryGroup.position.x += out('battery');
          saddle.buzzerGroup.position.x += out('buzzer');
          saddle.breadboard.position.x += out('board');
          [saddle.sensorWiresGroup, saddle.innerWiresGroup, saddle.probeTipsGroup].forEach(g => {
            fadeGroup(g, Math.max(0, 1 - e * 8));
            g.visible = e < 0.125;
          });
          fadeGroup(saddle.acrylicCover, inside < 0.005 ? 1 : 1 - inside * 0.6);
          const showTags = inside > 0.6 && e < 0.03 && ['cover', 'battery', 'buzzer', 'board'].every(k => v[k] < 0.1);
          if (showTags && !tagsGroup.children.length) drawTags();
          tagsGroup.visible = showTags;
          fadeGroup(bucket.group, Math.max(0, 1 - e * 5));
          bucket.group.visible = e < 0.2;

          // Water rises steadily while held, then drains. The probe's own height decides when it beeps.
          const goal = v.press > 0.5 && e < 0.03 ? 2.2 : 0.45;
          playLevel += Math.max(-1.3 * dt, Math.min(0.8 * dt, goal - playLevel));
          bucket.setLevel(playLevel);
          const tipY = saddle.group.position.y + saddle.carriageGroup.position.y + saddle.probeTipY;
          const wet = e < 0.03 && 0.06 + playLevel >= tipY;
          const missing = v.battery > 0.1 ? 'battery' : v.buzzer > 0.1 ? 'buzzer' : v.board > 0.1 ? 'breadboard' : '';
          const alarm = wet && !missing;
          return {
            alarm,
            note: alarm ? 'Water joins the two copper coils, so the alarm beeps.'
              : wet ? `The ${missing} is out, so there is no sound.`
              : v.rim > 0.15 && e < 0.03 ? 'The clamp is loose. Turn the rim screw back to grip the bucket.'
              : inside > 0.5 ? '9V + → buzzer → transistor → 9V −'
              : 'Drag any part, or hold the bucket to fill it.'
          };
        }
      },
      onFrame({ isLast, testAmount, elapsed, playAlarm }) {
        const alarm = playAlarm || (isLast && testAmount > 0.56);
        saddle.syncWires();   // parts are in place for this frame, so the wires can reach them
        pulses.update(alarm, elapsed, 0.5);
        innerPulses.update(alarm, elapsed, 1.1);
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
          num: 'intro', eyebrow: 'Overview', title: 'Water Alarm', desc: 'Telescoping 2-Jaw Water Overflow Alarm with M8 Probe Elevator.',
          loupe: null, tab: 'intro',
          cam: [7.6, 5.4, 7.8], target: [-0.05, 1.05, 0], zoom: 1.04, phoneZoom: 0.95, need: [],
          apply: () => {
            bucket.group.visible = true; bucket.setLevel(0.45);
            resetSaddleFull(RIM_POS, 0.24, 0.24);
          }
        },
        {
          num: '0', eyebrow: 'Parts overview', title: 'Check the parts',
          desc: 'Check everything is here. You will also need a bucket of water at the end.',
          loupe: null, tab: 'parts',
          cam: [6.8, 4.8, 7.2], target: [0.15, 1.15, 0], zoom: 1.16,
          need: [
            { ico: ICONS.clamp,  name: 'Jaw 1 & Jaw 2 (White)',    sub: 'Dry outer + long-arm inner jaw', qty: '2×' },
            { ico: ICONS.screw,  name: 'Braun M10 & M8 screws',    sub: 'Rim clamp + depth elevator',  qty: '2×' },
            { ico: ICONS.probe,  name: 'Twin-post slider + 2 wires', sub: '~40 mm vertical travel',     qty: '1×' },
            { ico: ICONS.buz,    name: 'Ø23 mm Active buzzer',     sub: 'Seats in the outer jaw',           qty: '1×' },
            { ico: ICONS.bat,    name: '9V Battery + snap cap',    sub: 'Lower compartment',            qty: '1×' },
            { ico: ICONS.board,  name: 'Breadboard + parts',       sub: 'XF-25, BC547, 1 kΩ resistor', qty: '1×' },
            { ico: ICONS.acrylic, name: '2 mm acrylic cover',       sub: '19-hole sound grille', qty: '1×' },
          ],
          apply: () => {
            bucket.group.visible = false;
            resetSaddleFull(BENCH_POS, 0.78, 0.45);
            saddle.rimScrewGroup.position.x = -0.45;
            saddle.elevAssembly.position.x = -0.58;
            saddle.buzzerGroup.position.x += 0.55;
            saddle.breadboard.position.x += 0.55;
            saddle.acrylicCover.position.x += 1.15;
            saddle.sensorWiresGroup.visible = saddle.innerWiresGroup.visible = false;
            saddle.probeTipsGroup.visible = false;   // nothing is wound until Step 5
            saddle.batteryGroup.position.x = saddle.batRestPos.x + 0.55;
          }
        },
        {
          num: '1', eyebrow: 'Step 1 of 9', title: 'Snap in the M8 probe elevator',
          desc: 'Turn the slider halfway up the long screw, posts pointing down. Press the screw into the two clips on the inner jaw until it clicks.',
          loupe: { art: LOUPE.elevator, anchor: [-0.05, 0.95, 0] }, tab: 'build', animSpeed: 0.68,
          ...INNER_JAW_VIEW,
          need: [
            { ico: ICONS.clamp, name: 'Inner jaw',       qty: '1×' },
            { ico: ICONS.screw, name: 'Long screw + slider', qty: '1×' },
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
            saddle.sensorWiresGroup.visible = saddle.innerWiresGroup.visible = false;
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
          num: '2', eyebrow: 'Step 2 of 9', title: 'Seat the rim screw, then join the jaws',
          desc: 'Drop the neck of the rim screw into the open collar. Slide the two jaws together, then turn the screw to pull them in.',
          loupe: { art: LOUPE.telescoping, anchor: [-0.42, 1.73, 0] }, tab: 'build', animSpeed: 0.52,
          ...INNER_JAW_VIEW,
          need: [
            { ico: ICONS.clamp, name: 'Outer jaw',     qty: '1×' },
            { ico: ICONS.screw, name: 'Rim screw', qty: '1×' },
          ],
          apply: (t) => {
            bucket.group.visible = false;
            saddle.group.visible = true;
            saddle.group.position.copy(BENCH_POS);
            saddle.buzzerGroup.visible = false;
            saddle.batteryGroup.visible = false;
            saddle.acrylicCover.visible = false;
            saddle.breadboard.visible = false;
            saddle.sensorWiresGroup.visible = saddle.innerWiresGroup.visible = false;
            saddle.probeTipsGroup.visible = false;
            saddle.elevAssembly.visible = true; saddle.elevAssembly.position.set(0, 0, 0);
            saddle.setCarriageDepth(0.48);

            const seatScrew = easeOut((t - 0.07) / 0.30);
            const lineUpThreads = easeOut((t - 0.37) / 0.23);
            const turnScrew = easeOut((t - 0.60) / 0.40);
            const threadedTravel = 0.27 * turnScrew;

            // Start with the inner jaw exactly where Step 1 leaves it, then bring in the outer jaw.
            saddle.jaw1Group.visible = t >= 0.37;
            saddle.jaw1Group.position.set(1.16 * (1 - lineUpThreads), 0, 0);
            saddle.jaw2Group.visible = true;
            saddle.jaw2Group.position.set(-0.70 * lineUpThreads + threadedTravel, 0, 0);

            // The screw stays captive in Jaw 2 while the M10 × 2.5 thread draws it inward.
            saddle.rimScrewGroup.visible = t >= 0.07;
            saddle.rimScrewGroup.position.set(0, RIM_SCREW_Y + 0.65 * (1 - seatScrew), 0);
            saddle.rimScrewGroup.rotation.x = threadedTravel * 48 / 2.5 * 2 * Math.PI;
          }
        },
        {
          num: '3', eyebrow: 'Step 3 of 9', title: 'Seat the buzzer and breadboard',
          desc: 'Fit the buzzer in the round ring. Fit the breadboard below it, with 1, 2, 3 on the left and 1 at the top.',
          after: 'Keep the battery out for now.',
          loupe: null, tab: 'build', animSpeed: 0.55,
          cam: [6.2, 4.8, 6.6], target: [0.15, 1.25, 0], zoom: 1.26,
          need: [
            { ico: ICONS.buz,   name: 'Buzzer', qty: '1×' },
            { ico: ICONS.board, name: 'Breadboard', qty: '1×' },
          ],
          apply: (t) => {
            bucket.group.visible = false;
            resetSaddleFull(BENCH_POS, 0.43, 0.48);
            saddle.acrylicCover.visible = false;

            const seatBuzzer = easeOut(t / 0.55);
            const seatBreadboard = easeOut((t - 0.45) / 0.55);

            saddle.buzzerGroup.position.x += 0.90 * (1 - seatBuzzer);
            saddle.breadboard.visible = t >= 0.45;
            saddle.breadboard.position.x += 0.65 * (1 - seatBreadboard);
            saddle.transistor.visible = saddle.resistor.visible = false;
            saddle.batteryGroup.visible = false;
            saddle.innerWiresGroup.visible = false;
            saddle.sensorWiresGroup.visible = false;
            saddle.probeTipsGroup.visible = false;
          }
        },
        {
          num: '4', eyebrow: 'Step 4 of 9', title: 'Wire up the breadboard',
          desc: 'Each row of five holes is joined inside. The blank top row is +. The blank bottom row is −.',
          list: [
            'Resistor → + row and row 1',
            'Transistor → rows 2, 3 and −, flat side facing the numbers',
            'Battery clip red → + row',
            'Buzzer red → + row',
            'Buzzer black → row 2',
            'Battery clip black → − row',
          ],
          after: 'Keep the battery off the clip.',
          loupe: { art: LOUPE.board, anchor: [0.44, 0.80, -0.19] }, tab: 'build', animSpeed: 0.26,
          cam: [9.6, 2.6, 0.9], target: [0.3, 0.72, 0], zoom: 3.3,
          need: [
            { ico: ICONS.board, name: 'Transistor + resistor', qty: '1×' },
            { ico: ICONS.wire,  name: 'Buzzer and clip wires', qty: '4×' },
          ],
          apply: (t) => {
            bucket.group.visible = false;
            resetSaddleFull(BENCH_POS, 0.43, 0.48);
            saddle.acrylicCover.visible = false;
            saddle.sensorWiresGroup.visible = false;
            saddle.probeTipsGroup.visible = false;
            saddle.batteryBody.visible = false;
            saddle.resistor.position.x += 0.6 * (1 - easeOut(t / 0.2));
            saddle.transistor.visible = t >= 0.18;
            saddle.transistor.position.x = 0.6 * (1 - easeOut((t - 0.18) / 0.2));
            // The four wires go in one at a time, in the order the current flows
            saddle.innerWires.forEach((w, i) => { w.group.visible = t >= 0.42 + i * 0.15; });
          }
        },
        {
          num: '5', eyebrow: 'Step 5 of 9', title: 'Wind the wires onto the slider',
          desc: '',
          list: [
            'Green probe wire → row 1',
            'Blue probe wire → row 3',
            'Run both over the top and down through the two guide holes',
            'Wind each bare end about 4 times around its own post',
          ],
          after: 'The two coils must not touch.',
          loupe: { art: LOUPE.wires, anchor: [-0.57, 0.72, 0.11] }, tab: 'build', animSpeed: 0.42,
          cam: [-5.2, 4.0, 6.2], target: [0, 1.35, 0], zoom: 1.4,
          need: [
            { ico: ICONS.probe, name: 'Probe wires', qty: '2×' },
          ],
          apply: (t) => {
            bucket.group.visible = false;
            resetSaddleFull(BENCH_POS, 0.43, 0.48);
            saddle.acrylicCover.visible = false;
            saddle.batteryBody.visible = false;
            saddle.sensorWiresGroup.position.y = 0.65 * (1 - easeOut(t / 0.45));
            saddle.probeTipsGroup.visible = t >= 0.45;
            saddle.setWinding((t - 0.45) / 0.5);
          }
        },
        {
          num: '6', eyebrow: 'Step 6 of 9', title: 'Fit the battery and clear cover',
          desc: 'Snap the clip onto the battery and press the battery in. Slide the clear cover straight down, sound holes at the top.',
          loupe: { art: LOUPE.cover, anchor: [0.59, 1.72, 0] }, tab: 'build', animSpeed: 0.68,
          cam: [6.2, 4.8, 6.6], target: [0.15, 1.90, 0], zoom: 1.06,
          need: [
            { ico: ICONS.bat,     name: '9V battery', qty: '1×' },
            { ico: ICONS.acrylic, name: 'Clear cover', qty: '1×' },
          ],
          apply: (t) => {
            bucket.group.visible = false;
            resetSaddleFull(BENCH_POS, 0.43, 0.48);
            saddle.batteryBody.position.x = 0.85 * (1 - easeOut(t / 0.45));
            saddle.acrylicCover.visible = t >= 0.45;
            saddle.acrylicCover.position.y += 2.50 * (1 - easeOut((t - 0.45) / 0.55));
          }
        },
        {
          num: '7', eyebrow: 'Step 7 of 9', title: 'Clamp onto bucket or tank rim',
          desc: 'Hook the alarm over the rim with the battery on the dry outside. Turn the side dial until it grips tight.',
          loupe: { art: LOUPE.clampRim, anchor: [0.83, 1.88, 0] }, tab: 'build', animSpeed: 0.68,
          cam: [7.6, 5.4, 7.8], target: [-0.05, 1.15, 0], zoom: 1.06,
          need: [{ ico: ICONS.bucket, name: 'Bucket or water tank', qty: '1×' }],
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
          num: '8', eyebrow: 'Step 8 of 9', title: 'Dial your alert water depth',
          desc: 'Turn the bottom dial to move the copper coils up or down. Set them where you want the alarm to beep.',
          loupe: { art: LOUPE.dialDepth, anchor: [0.42, 1.35, 0] }, tab: 'build',
          cam: [-5.6, 4.4, 6.4], target: [0.35, 1.35, 0], zoom: 1.24,
          need: [{ ico: ICONS.screw, name: 'Bottom dial', qty: '1×' }],
          apply: (t) => {
            const e = easeOut(t);
            bucket.group.visible = true; bucket.setLevel(0.18);
            // Smoothly dial the slider from deep (0.90) up to near-brim alert height (0.40)
            resetSaddleFull(RIM_POS, 0.24, 0.90 - 0.50 * e);
          }
        },
        {
          num: '9', eyebrow: 'Step 9 of 9 · Field Test', title: 'Fill bucket & test alarm',
          desc: 'Hold the button to fill the bucket. When water touches both coils, the alarm beeps.',
          loupe: { art: LOUPE.waterTouch, anchor: [0.42, 1.05, 0] }, tab: 'test',
          cam: [7.6, 5.4, 7.8], target: [-0.05, 1.05, 0], zoom: 1.04,
          need: [{ ico: ICONS.bucket, name: 'Bucket and water', qty: '1×' }],
          apply: (t, { testAmount }) => {
            bucket.group.visible = true;
            bucket.setLevel(0.46 + testAmount * 1.74);
            resetSaddleFull(RIM_POS, 0.24, 0.40);
          }
        }
      ]
    };
    built.steps.slice(1).forEach(step => {
      const { apply } = step;
      step.apply = (t, opts) => { apply(t, opts); xrayJaws(opts.xrayMode); };
    });
    return built;
  }
};
