import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { INK, TINT_NEW } from './parts.js';
import { createPlay } from './play.js?v=6';

/* ============================================================
   OST UNIVERSAL CLIENT-SIDE BYGGA-STYLE 3D VIEWER
   100% browser-rendered, zero backend, works offline/static.
   Accepts any project module from /projects/<slug>.js
   ============================================================ */

export function easeOut(x) {
  return 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
}

export function mountViewer(project) {
  /* 1. Populate static metadata from project recipe */
  document.getElementById('prod-name').textContent = project.name;
  document.getElementById('prod-sub').textContent = project.subtitle;

  // Intro screen
  document.getElementById('intro-cat').textContent = project.category;
  document.getElementById('intro-h1').textContent = project.name;
  document.getElementById('intro-sub').textContent = project.shortDesc;
  document.getElementById('stat-age').textContent = project.age;
  document.getElementById('stat-level').textContent = project.level;
  document.getElementById('stat-dots').innerHTML = [1, 2, 3]
    .map(i => `<i class="${i <= project.levelDots ? 'on' : ''}"></i>`).join('');

  const beforeList = document.getElementById('before-list');
  if (beforeList && project.beforeYouStart) {
    beforeList.innerHTML = project.beforeYouStart.map(b => `
      <div class="before-row">
        <span class="before-ico">${b.icon}</span>
        <span>${b.html}</span>
      </div>
    `).join('');
  }

  document.getElementById('intro-comic').textContent = `Read ${project.comicLabel.toLowerCase()} ↗`;
  document.getElementById('intro-comic').href = project.comicUrl;
  document.getElementById('intro-buy-link').innerHTML = `<span>${project.kitSoon ? 'Kit coming soon · Notify me' : `Order kit · ${project.price}`}</span><span>→</span>`;

  /* 2. Setup Orthographic Three.js Stage with Subtle Bygga Shadows */
  const stageEl = document.getElementById('stage-canvas');
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xffffff);

  const FRUSTUM = project.frustum || 6.6;
  const aspect0 = stageEl.clientWidth / stageEl.clientHeight;
  const camera = new THREE.OrthographicCamera(
    -FRUSTUM * aspect0 / 2, FRUSTUM * aspect0 / 2,
    FRUSTUM / 2, -FRUSTUM / 2, -30, 50
  );
  camera.position.set(7.5, 6.2, 7.8);
  camera.updateProjectionMatrix();

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(stageEl.clientWidth, stageEl.clientHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  stageEl.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = true;
  controls.screenSpacePanning = true;
  controls.panSpeed = 1.0;
  controls.rotateSpeed = 0.85;
  controls.minZoom = 0.55;
  controls.maxZoom = 2.6;
  controls.maxPolarAngle = Math.PI; // turn all the way under, to see the bottom
  renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault());

  // Exact Bygga soft radial floor shadow (zero PCF artifacts, 60fps on any device!)
  const scv = document.createElement('canvas');
  scv.width = scv.height = 128;
  const sg = scv.getContext('2d');
  const grd = sg.createRadialGradient(64, 64, 4, 64, 64, 64);
  grd.addColorStop(0, 'rgba(20,20,20,0.14)');
  grd.addColorStop(0.55, 'rgba(20,20,20,0.06)');
  grd.addColorStop(1, 'rgba(20,20,20,0)');
  sg.fillStyle = grd;
  sg.fillRect(0, 0, 128, 128);
  const shadowFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(8.5, 6.2),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(scv), transparent: true, depthWrite: false })
  );
  shadowFloor.rotation.x = -Math.PI / 2;
  shadowFloor.position.set(0.35, -0.008, 0);
  shadowFloor.renderOrder = -5;
  scene.add(shadowFloor);

  /* 3. Build Project 3D Scene from Recipe */
  const built = project.buildScene(scene);
  const STEPS = built.steps;
  const totalBuildSteps = STEPS.filter(s => s.tab === 'build' || s.tab === 'test').length;

  /* 4. Web Audio Synthesizer (Alarm Buzzer + Tactile Bygga UI Sounds) */
  let audioCtx = null, osc = null, gain = null, soundOn = true;
  function getAudio() {
    if (!soundOn) return null;
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  }
  function playTone({ f0, f1 = f0, dur = 0.06, type = 'sine', vol = 0.035, delay = 0 }) {
    const ctx = getAudio();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t0);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(ctx.destination);
    o.start(t0); o.stop(t0 + dur + 0.01);
  }
  const sfx = {
    click: () => playTone({ f0: 980, f1: 580, dur: 0.026, type: 'triangle', vol: 0.028 }),
    back:  () => playTone({ f0: 420, f1: 290, dur: 0.075, type: 'sine', vol: 0.032 }),
    land:  () => playTone({ f0: 230, f1: 110, dur: 0.052, type: 'sine', vol: 0.038 }),
    hover: () => playTone({ f0: 840, f1: 920, dur: 0.016, type: 'sine', vol: 0.010 }),
    done:  () => {
      playTone({ f0: 523.25, f1: 523.25, dur: 0.09, type: 'sine', vol: 0.038, delay: 0 });
      playTone({ f0: 783.99, f1: 783.99, dur: 0.14, type: 'triangle', vol: 0.034, delay: 0.065 });
    },
    celebrate: () => {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        playTone({ f0: f, f1: f, dur: i === 3 ? 0.28 : 0.11, type: i === 3 ? 'triangle' : 'sine', vol: 0.04, delay: i * 0.075 });
      });
    },
    toggle: (on) => playTone({ f0: on ? 560 : 440, f1: on ? 740 : 320, dur: 0.045, type: 'sine', vol: 0.026 }),
  };

  function startSound(freq = 2350, type = 'square') {
    const ctx = getAudio();
    if (!ctx || osc) return;
    osc = ctx.createOscillator(); gain = ctx.createGain();
    osc.type = type; osc.frequency.value = freq; gain.gain.value = 0.04;
    osc.connect(gain); gain.connect(ctx.destination); osc.start();
  }
  function stopSound() {
    if (osc) { try { osc.stop(); osc.disconnect(); } catch {} osc = null; gain = null; }
  }

  /* 5. Viewer State & Step Controller */
  let stepIdx = 0, animT = 0, landPlayed = false, xrayMode = false, testActive = false, testAmount = 0;
  let camLerp = false, targetZoom = 1.0;
  const targetCam = new THREE.Vector3(), targetLook = new THREE.Vector3();
  const raycaster = new THREE.Raycaster(), pointer = new THREE.Vector2();

  // Interactive Hover Highlight + Bygga Pill Tooltip (uses Bygga's exact uTintAmt = 0.75!)
  const hoverEntries = built.hoverables || [];
  const hoverMeshes = [];
  const meshToEntry = new Map();
  hoverEntries.forEach(entry => {
    entry.objects.forEach(obj => {
      obj.traverse(child => {
        if (child.isMesh && child.material && child.material.side !== THREE.BackSide) {
          hoverMeshes.push(child);
          meshToEntry.set(child, entry);
        }
      });
    });
  });
  let hoveredEntry = null;
  const hoverTip = document.getElementById('hover-tip');
  const hoverLetter = document.getElementById('hover-letter');
  const hoverName = document.getElementById('hover-name');

  let matPressOrigin = null;

  renderer.domElement.addEventListener('pointermove', (e) => {
    // If user starts dragging (>6px) after pressing the mat, switch cleanly to orbit/pan
    if (matPressOrigin) {
      const moved = Math.hypot(e.clientX - matPressOrigin.x, e.clientY - matPressOrigin.y);
      if (moved > 6) {
        matPressOrigin = null;
        if (testActive) setTestActive(false);
      }
    }
    if (play.active()) return; // the Overview's hands-on model does its own hover
    // Suppress hover raycast & tooltip while actively orbiting or panning
    if (e.buttons !== 0) {
      hoveredEntry = null;
      hoverTip.classList.remove('show');
      renderer.domElement.style.cursor = 'grabbing';
      return;
    }
    const r = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    pointer.y = -((e.clientY - r.top) / r.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(hoverMeshes, false).filter(h => {
      let cur = h.object;
      while (cur) { if (!cur.visible) return false; cur = cur.parent; }
      return true;
    });
    if (hits.length > 0) {
      const entry = meshToEntry.get(hits[0].object);
      if (hoveredEntry !== entry) sfx.hover();
      hoveredEntry = entry;
      hoverLetter.textContent = entry.letter;
      hoverName.textContent = entry.name;
      hoverTip.style.left = `${e.clientX - r.left}px`;
      hoverTip.style.top = `${e.clientY - r.top}px`;
      hoverTip.classList.add('show');
      renderer.domElement.style.cursor = 'pointer';
    } else {
      hoveredEntry = null;
      hoverTip.classList.remove('show');
      renderer.domElement.style.cursor = 'grab';
    }
  });
  renderer.domElement.addEventListener('pointerleave', () => {
    hoveredEntry = null;
    hoverTip.classList.remove('show');
  });

  // Hands-on model on the Overview screen (projects without `play` skip it)
  const play = createPlay({
    setView: showView,
    built, camera, controls, dom: renderer.domElement, stageEl, sfx,
    setHover(h, e) {
      hoveredEntry = h;
      hoverTip.classList.toggle('show', !!h);
      hoverTip.classList.toggle('no-letter', !!h);
      if (!h) return;
      hoverName.textContent = `${h.name} · ${h.hint}`;
      const r = renderer.domElement.getBoundingClientRect();
      const x = Math.min(e.clientX - r.left, r.width - hoverTip.offsetWidth - 20);
      hoverTip.style.left = `${Math.max(0, x)}px`;
      hoverTip.style.top = `${Math.max(24, e.clientY - r.top - (e.pointerType === 'touch' ? 44 : 0))}px`;
    },
    setAlarm: on => on ? startSound(project.beepFreq || 2350, project.beepType || 'square') : stopSound(),
  });

  controls.addEventListener('start', () => { camLerp = false; });

  function setTestActive(on) {
    if (stepIdx !== STEPS.length - 1) on = false;
    testActive = on;
    document.getElementById('btn-press').classList.toggle('pressed', on);
    const pill = document.getElementById('circuit-pill');
    pill.classList.toggle('closed', on);
    document.getElementById('circuit-txt').textContent = on ? (project.testClosedLabel || 'CLOSED — BEEEEEP!') : 'OPEN';
    if (on) startSound(project.beepFreq || 2350, project.beepType || 'square');
    else stopSound();
  }

  function flashCheck() {
    const el = document.getElementById('check-flash');
    el.classList.add('show');
    setTimeout(() => el.classList.remove('show'), 340);
  }

  // Bygga-style falling mini bulbs, 9V batteries, buzzers & copper strips celebration!
  const FALL_SVGS = [
    `<svg width="26" height="26" viewBox="0 0 24 24" fill="none"><path d="M9 18h6M10 21h4M12 2a7 7 0 0 0-4 12.74V16a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1v-1.26A7 7 0 0 0 12 2Z" fill="#ffd21f" stroke="#121212" stroke-width="1.8" stroke-linejoin="round"/></svg>`,
    `<svg width="24" height="24" viewBox="0 0 24 24" fill="none"><rect x="6" y="5" width="12" height="15" rx="2" fill="#f7f1df" stroke="#121212" stroke-width="1.8"/><rect x="6" y="5" width="12" height="4.5" rx="1" fill="#121212"/><path d="M9 5V3m6 2V3" stroke="#121212" stroke-width="1.8" stroke-linecap="round"/></svg>`,
    `<svg width="24" height="24" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="7.5" fill="#ffffff" stroke="#121212" stroke-width="1.8"/><circle cx="12" cy="12" r="2.2" fill="#121212"/></svg>`,
    `<svg width="26" height="16" viewBox="0 0 28 16" fill="none"><rect x="2" y="4" width="24" height="8" rx="4" fill="#ffd21f" stroke="#121212" stroke-width="1.8"/></svg>`,
    `<svg width="24" height="24" viewBox="0 0 24 24" fill="none"><rect x="3" y="8" width="18" height="8" rx="1.8" fill="#dc955b" stroke="#121212" stroke-width="1.8"/></svg>`,
    `<svg width="24" height="24" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" fill="#ffd21f" stroke="#121212" stroke-width="1.8"/><polyline points="8.5 12.3 11 14.8 15.8 9.6" stroke="#121212" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`
  ];
  function launchCelebrateShower() {
    const layer = document.getElementById('celebrate-layer');
    if (!layer) return;
    layer.innerHTML = '';
    const count = 34;
    for (let i = 0; i < count; i++) {
      const el = document.createElement('div');
      el.className = 'fall-item';
      el.innerHTML = FALL_SVGS[i % FALL_SVGS.length];
      el.style.left = `${(Math.random() * 94 + 3).toFixed(1)}%`;
      el.style.setProperty('--dur', `${(1.85 + Math.random() * 1.25).toFixed(2)}s`);
      el.style.setProperty('--delay', `${(Math.random() * 0.65).toFixed(2)}s`);
      el.style.setProperty('--dx', `${((Math.random() - 0.5) * 140).toFixed(0)}px`);
      el.style.setProperty('--r0', `${(Math.random() * 90 - 45).toFixed(0)}deg`);
      el.style.setProperty('--r1', `${((Math.random() > 0.5 ? 1 : -1) * (200 + Math.random() * 260)).toFixed(0)}deg`);
      layer.appendChild(el);
    }
    setTimeout(() => { layer.innerHTML = ''; }, 3900);
  }

  // Move the camera to a step's view (null = the current step's own view)
  function showView(view) {
    const v = view || STEPS[stepIdx];
    targetCam.set(...v.cam);
    targetLook.set(...v.target);
    targetZoom = v.zoom;
    if (play.active() && stageEl.clientWidth < 560) { // centre the model between the hint and the controls
      const w = stageEl.clientWidth, h = stageEl.clientHeight;
      const top = document.getElementById('play-note').offsetHeight + 12, bottom = document.getElementById('play-bar').offsetHeight + 10;
      targetZoom = (v.phoneZoom ?? v.zoom * 0.84) * Math.min(1, w / h / 1.12);
      targetLook.y -= (bottom - top) / 2 / h * FRUSTUM / targetZoom;
    }
    camLerp = true;
  }

  function goStep(idx, { replay = false, withFlash = false, silent = false } = {}) {
    const prevIdx = stepIdx;
    const enteringFinal = (idx === STEPS.length - 1 && prevIdx === STEPS.length - 2 && withFlash);
    if (enteringFinal) {
      flashCheck();
      launchCelebrateShower();
      if (!silent) sfx.celebrate();
    } else if (withFlash && stepIdx >= 2) {
      flashCheck();
      if (!silent) sfx.done();
    } else if (!silent) {
      if (replay) sfx.click();
      else if (idx < prevIdx) sfx.back();
      else if (idx > prevIdx) sfx.click();
    }
    stepIdx = Math.max(0, Math.min(STEPS.length - 1, idx));
    animT = 0;
    landPlayed = (stepIdx <= 1);
    setTestActive(false);

    const s = STEPS[stepIdx];
    const isIntro = s.num === 'intro';
    document.title = isIntro ? `${project.name}: free build guide | Bulb` : `${s.eyebrow}, ${project.name} | Bulb`;

    document.querySelector('.workspace').classList.toggle('overview', isIntro);
    document.getElementById('intro-block').classList.toggle('show', isIntro);
    document.getElementById('step-block').classList.toggle('hidden', isIntro);
    document.getElementById('stage-controls').style.display = isIntro ? 'none' : 'flex';
    play.setActive(isIntro);
    if (!isIntro) hoverTip.classList.remove('no-letter');

    const numEl = document.getElementById('big-num');
    numEl.style.display = isIntro ? 'none' : '';
    numEl.textContent = s.num === '0' ? 'Parts' : s.num;
    numEl.classList.toggle('is-parts', s.num === '0');

    document.getElementById('side-title').textContent = s.title;
    document.getElementById('side-desc').textContent = s.desc || '';
    document.getElementById('side-list').innerHTML = (s.list || []).map(line => `<li>${line}</li>`).join('');
    document.getElementById('side-after').textContent = s.after || '';

    const testBox = document.getElementById('test-box');
    testBox.classList.toggle('show', stepIdx === STEPS.length - 1);
    if (project.testButtonLabel) document.getElementById('btn-press').textContent = project.testButtonLabel;

    // The Parts page is a checklist; each step only needs a quick reminder
    const needTable = document.getElementById('need-table');
    const isParts = s.num === '0';
    needTable.classList.toggle('compact', !isParts);
    needTable.innerHTML = (s.need || []).map(n => isParts ? `
      <div class="need-row">
        <div class="need-ico">${n.ico}</div>
        <div class="need-info">
          <div class="need-name">${n.name}</div>
          <div class="need-sub">${n.sub}</div>
        </div>
        <div class="need-qty">${n.qty}</div>
      </div>
    ` : `<span class="need-chip">${n.ico}<span>${n.name}</span><b>${n.qty}</b></span>`).join('');

    const backBtn = document.getElementById('btn-back');
    backBtn.style.display = isIntro ? 'none' : 'grid';
    backBtn.disabled = stepIdx === 0;

    const isLast = stepIdx === STEPS.length - 1;
    const isFinishUp = stepIdx === STEPS.length - 2;
    const nextBtn = document.getElementById('btn-next');
    const nextCk = document.getElementById('next-ck');
    nextCk.style.display = (isIntro || s.num === '0' || isLast) ? 'none' : 'grid';
    nextBtn.style.paddingLeft = (isIntro || s.num === '0' || isLast) ? '22px' : '12px';
    nextBtn.classList.toggle('buy-cta', isLast);
    document.getElementById('next-lbl').textContent =
      isIntro ? 'Start building' :
      s.num === '0' ? 'Got all parts, start Step 1' :
      isFinishUp ? 'Done, finish up' :
      isLast ? (project.kitSoon ? 'Kit coming soon · Notify me' : `Order kit · ${project.price}`) : 'Done, next step';

    // Top Stepper
    document.getElementById('nav-parts').classList.toggle('active', s.tab === 'parts');
    document.getElementById('nav-build').classList.toggle('active', s.tab === 'build');
    document.getElementById('nav-test').classList.toggle('active', s.tab === 'test');
    const bNum = Math.max(1, Math.min(totalBuildSteps, stepIdx - 1));
    document.getElementById('nav-count').textContent = s.tab === 'build' ? `${bNum}/${totalBuildSteps}` : '';
    document.getElementById('nav-bar').style.width = `${(bNum / totalBuildSteps) * 100}%`;

    document.getElementById('loupe-art').innerHTML = s.loupe ? s.loupe.art : '';

    if (!replay) {
      showView(s);
    }
  }

  const titleName = project.name.toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
  const waOrderUrl = `https://wa.me/918248649294?text=${encodeURIComponent(project.kitSoon ? `Hi! Please notify me when the Bulb ${titleName} kit launches.` : `Hi! I'd like to order the Bulb ${titleName} kit (${project.price}). Please share payment & delivery details.`)}`;
  const openWhatsAppOrder = () => window.open(waOrderUrl, '_blank', 'noopener');

  /* 6. Bind Controls */
  document.getElementById('btn-back').addEventListener('click', () => goStep(stepIdx - 1));
  document.getElementById('btn-next').addEventListener('click', () => {
    if (stepIdx < STEPS.length - 1) goStep(stepIdx + 1, { withFlash: true });
    else openWhatsAppOrder();
  });
  document.getElementById('nav-parts').addEventListener('click', () => goStep(1));
  document.getElementById('nav-build').addEventListener('click', () => goStep(stepIdx < 2 || stepIdx === STEPS.length - 1 ? 2 : stepIdx));
  document.getElementById('nav-test').addEventListener('click', () => goStep(STEPS.length - 1));

  document.getElementById('btn-replay').addEventListener('click', () => goStep(stepIdx, { replay: true }));
  document.getElementById('btn-xray').addEventListener('click', (e) => {
    xrayMode = !xrayMode;
    e.currentTarget.classList.toggle('active', xrayMode);
    sfx.toggle(xrayMode);
  });
  document.getElementById('btn-sound').addEventListener('click', (e) => {
    soundOn = !soundOn;
    e.currentTarget.style.opacity = soundOn ? '1' : '0.4';
    if (!soundOn) stopSound();
    else sfx.toggle(true);
  });

  const btnPress = document.getElementById('btn-press');
  btnPress.style.touchAction = 'none';
  btnPress.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    try { btnPress.setPointerCapture(e.pointerId); } catch {}
    setTestActive(true);
  });
  const releaseTest = () => {
    matPressOrigin = null;
    if (testActive) setTestActive(false);
  };
  btnPress.addEventListener('pointerup', releaseTest);
  btnPress.addEventListener('pointercancel', releaseTest);
  window.addEventListener('pointerup', releaseTest);
  window.addEventListener('pointercancel', releaseTest);
  window.addEventListener('blur', releaseTest);

  if (built.clickableMesh) {
    renderer.domElement.addEventListener('pointerdown', (e) => {
      if (stepIdx !== STEPS.length - 1) return;
      // Ignore right-click / Shift+drag / Ctrl+drag so panning never triggers the mat!
      if (e.button !== 0 || e.shiftKey || e.ctrlKey || e.metaKey) return;
      const r = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1;
      pointer.y = -((e.clientY - r.top) / r.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      if (raycaster.intersectObject(built.clickableMesh).length > 0) {
        matPressOrigin = { x: e.clientX, y: e.clientY };
        setTestActive(true);
      }
    });
  }

  window.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') goStep(stepIdx + 1, { withFlash: true });
    if (e.key === 'ArrowLeft') goStep(stepIdx - 1);
    if (e.key.toLowerCase() === 'r') goStep(stepIdx, { replay: true });
    if (e.key === ' ' && stepIdx === STEPS.length - 1) { e.preventDefault(); setTestActive(true); }
  });
  window.addEventListener('keyup', (e) => { if (e.key === ' ') setTestActive(false); });

  // Modals
  const openModal = id => document.getElementById(id).classList.add('open');
  const closeModal = id => document.getElementById(id).classList.remove('open');
  document.getElementById('btn-grid').addEventListener('click', () => {
    document.getElementById('steps-grid').innerHTML = STEPS.map((s, i) => `
      <button class="sg-card ${i === stepIdx ? 'current' : ''}" data-go="${i}">
        <div class="sg-top">
          <span class="sg-n">${s.num === 'intro' ? 'Overview' : s.num === '0' ? 'Parts' : s.num}</span>
          ${i < stepIdx ? `<span class="sg-done">✓</span>` : ''}
        </div>
        <div class="sg-title">${s.title}</div>
      </button>
    `).join('');
    openModal('modal-steps');
  });
  document.getElementById('steps-grid').addEventListener('click', (e) => {
    const c = e.target.closest('.sg-card');
    if (!c) return;
    closeModal('modal-steps');
    goStep(Number(c.dataset.go));
  });
  document.getElementById('intro-buy-link').addEventListener('click', openWhatsAppOrder);
  document.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => closeModal(b.dataset.close)));
  document.querySelectorAll('.backdrop').forEach(b => b.addEventListener('click', (e) => { if (e.target === b) b.classList.remove('open'); }));

  new ResizeObserver(() => { // the stage also changes height between the overview and the steps
    const w = stageEl.clientWidth, h = stageEl.clientHeight;
    if (!w || !h) return;
    const aspect = w / h;
    camera.left = -FRUSTUM * aspect / 2;
    camera.right = FRUSTUM * aspect / 2;
    camera.top = FRUSTUM / 2;
    camera.bottom = -FRUSTUM / 2;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    renderer.render(scene, camera);
  }).observe(stageEl);

  /* 7. Render Loop + Delayed Loupe Projection */
  const clock = new THREE.Clock();
  const tmpV = new THREE.Vector3();
  const elLoupeGroup = document.getElementById('loupe-group');
  const elLoupeLine = document.getElementById('loupe-line');
  const elLoupeAnchor = document.getElementById('loupe-anchor');
  const stageSvg = document.getElementById('stage-svg');

  goStep(0, { silent: true });
  camera.position.copy(targetCam); controls.target.copy(targetLook); camera.zoom = targetZoom; camera.updateProjectionMatrix(); // open already framed

  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, clock.getDelta());
    const elapsed = clock.elapsedTime;
    const s = STEPS[stepIdx];

    if (animT < 1) {
      animT = Math.min(1, animT + dt * (s.animSpeed || 1.25));
      if (!landPlayed && animT >= 0.96) {
        landPlayed = true;
        if (audioCtx && audioCtx.state === 'running') sfx.land();
      }
    }
    testAmount += ((testActive ? 1 : 0) - testAmount) * Math.min(1, dt * 16);

    s.apply(animT, { xrayMode, testAmount, elapsed });
    const playAlarm = play.frame(dt, elapsed);

    // Apply Bygga's exact hover tint (uTintAmt = 0.75 + bold INK edge!) right before rendering
    const savedState = [];
    if (hoveredEntry) {
      hoveredEntry.objects.forEach(obj => {
        obj.traverse(child => {
          if (child.isMesh && child.material) {
            const mats = Array.isArray(child.material) ? child.material : [child.material];
            mats.forEach(mat => {
              if (mat.side === THREE.BackSide) return;
              if (mat.uniforms?.uTintAmt) {
                savedState.push({ type: 'shader', mat, val: mat.uniforms.uTintAmt.value });
                mat.uniforms.uTintAmt.value = 0.75;
              } else if (mat.color) {
                savedState.push({ type: 'color', mat, val: mat.color.getHex() });
                mat.color.copy(TINT_NEW);
              }
            });
          } else if (child.isLineSegments && child.material?.color) {
            savedState.push({ type: 'color', mat: child.material, val: child.material.color.getHex() });
            child.material.color.copy(INK);
          }
        });
      });
    }

    const setFocus = (camArr, lookArr, zVal) => {
      if (camArr) targetCam.set(...camArr);
      if (lookArr) targetLook.set(...lookArr);
      if (zVal != null) targetZoom = zVal;
      camLerp = true;
    };
    if (built.onFrame) built.onFrame({ stepIdx, isLast: stepIdx === STEPS.length - 1, testAmount, elapsed, setFocus, playAlarm });

    if (camLerp) {
      camera.position.lerp(targetCam, Math.min(1, dt * 4.5));
      controls.target.lerp(targetLook, Math.min(1, dt * 4.5));
      camera.zoom += (targetZoom - camera.zoom) * Math.min(1, dt * 4.5);
      camera.updateProjectionMatrix();
      if (camera.position.distanceTo(targetCam) < 0.04 && Math.abs(camera.zoom - targetZoom) < 0.01) camLerp = false;
    }

    controls.update();
    renderer.render(scene, camera);

    // Restore original tints/edges after rendering frame
    savedState.forEach(st => {
      if (st.type === 'shader') st.mat.uniforms.uTintAmt.value = st.val;
      else st.mat.color.setHex(st.val);
    });

    // Reveal circular loupe cleanly ONLY after step animation finishes (responsive on mobile too!)
    const w = stageEl.clientWidth, h = stageEl.clientHeight;
    if (s.loupe && w > 240 && animT >= 0.96) {
      stageSvg.style.opacity = '1';
      const isCompact = w < 560;
      const scale = isCompact ? 0.56 : 1;
      const r = 96 * scale;
      const pad = isCompact ? 12 : 26;
      const lx = w - r - pad;
      const ly = s.loupe.low ? h - r - pad : r + pad; // low keeps the top clear, e.g. for a face
      elLoupeGroup.setAttribute('transform', `translate(${lx} ${ly}) scale(${scale})`);

      tmpV.set(...s.loupe.anchor).applyMatrix4(built.root.matrixWorld).project(camera);
      const ax = (tmpV.x * 0.5 + 0.5) * w;
      const ay = (-tmpV.y * 0.5 + 0.5) * h;

      const dx = lx - ax, dy = ly - ay;
      const dist = Math.hypot(dx, dy) || 1;
      elLoupeAnchor.setAttribute('cx', ax);
      elLoupeAnchor.setAttribute('cy', ay);
      elLoupeLine.setAttribute('x1', ax);
      elLoupeLine.setAttribute('y1', ay);
      elLoupeLine.setAttribute('x2', lx - (dx / dist) * r);
      elLoupeLine.setAttribute('y2', ly - (dy / dist) * r);
    } else {
      stageSvg.style.opacity = '0';
    }
  }
  animate();
}
