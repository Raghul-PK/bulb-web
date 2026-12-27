import * as THREE from 'three';

/* ============================================================
   HANDS-ON MODEL (Overview screen)
   Drag a part and it moves the way the real one does.
   Each project describes its own moving parts in `play`:
     handles: [{ key, name, hint, objects, mode, ... }]
       mode 'slide'  : along: [parentObject, localTravelVector]
       mode 'turn'   : screen: [x, y] drag direction, px: drag length for the full range
       mode 'toggle' : click to flip
       mode 'hold'   : press and hold (dragging still turns the view)
     start:   { key: 0..1 }
     onMove(key, target)               optional rules between parts
     insideView: { cam, target, zoom } optional close-up while See inside is on
     apply(values, { explode, inside, dt, elapsed }) -> { alarm, note }
   ============================================================ */

const clamp01 = v => Math.min(1, Math.max(0, v));

// Fade a whole group (k = 1 restores every material exactly)
export function fadeGroup(group, k, keep = []) {
  if (k >= 0.999 && !group.userData.faded) return;
  group.userData.faded = k < 0.999;
  const visit = o => {
    if (keep.includes(o)) return;
    o.children.forEach(visit);
    const m = o.material;
    if (!m) return;
    const u = m.uniforms?.uOpacity;
    m.userData.solid ??= { opacity: u ? u.value : m.opacity, transparent: m.transparent, depthWrite: m.depthWrite };
    const base = m.userData.solid;
    const op = base.opacity * (o.isLineSegments ? Math.max(k, Math.min(1, k * 3)) : k);
    if (u) u.value = op; else m.opacity = op;
    const transparent = base.transparent || k < 0.999;
    if (m.transparent !== transparent) { m.transparent = transparent; m.needsUpdate = true; }
    m.depthWrite = base.depthWrite && k >= 0.999;
  };
  visit(group);
}

// Name tags that always face the viewer: [[text, x, y, z], ...]
export function addTags(group, list, height = 0.17) {
  list.forEach(([text, x, y, z]) => {
    const c = document.createElement('canvas'), k = c.getContext('2d');
    const font = '600 44px "Noto Sans", sans-serif';
    k.font = font;
    c.width = Math.max(72, Math.ceil(k.measureText(text).width) + 40); c.height = 72;
    k.font = font; k.textAlign = 'center'; k.textBaseline = 'middle';
    k.fillStyle = '#ffffff'; k.strokeStyle = '#121212'; k.lineWidth = 3;
    k.beginPath(); k.roundRect(2, 2, c.width - 4, 68, 34); k.fill(); k.stroke();
    k.fillStyle = '#121212'; k.fillText(text, c.width / 2, 38);
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthTest: false }));
    tag.scale.set(c.width / 72 * height, height, 1);
    tag.position.set(x, y, z);
    tag.renderOrder = 10;
    tag.raycast = () => {};
    group.add(tag);
  });
}

export function createPlay({ built, camera, controls, dom, stageEl, sfx, setHover, setAlarm, setView }) {
  const play = built.play;
  const bar = document.getElementById('play-bar');
  const note = document.getElementById('play-note');
  if (!play || !bar) return { setActive() {}, frame: () => false, active: () => false };

  const range = document.getElementById('play-apart');
  const btnInside = document.getElementById('play-inside');
  const btnHold = document.getElementById('play-hold');
  const btnReset = document.getElementById('play-reset');
  btnHold.textContent = play.holdLabel;

  const values = { ...play.start }, targets = { ...play.start };
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let active = false, inside = false, insideAmt = 0;
  let explode = calm ? 0 : 1, explodeTarget = 0;   // opens apart, then puts itself together
  let drag = null, wasAlarm = false, noteText = '';

  const owner = new Map();
  play.handles.forEach(h => h.objects.forEach(o => owner.set(o, h)));

  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function pick(e) {
    const r = dom.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    let behind = null;
    for (const hit of ray.intersectObject(built.root, true)) {
      const m = hit.object.material;
      if (!hit.object.isMesh) continue;
      if (insideAmt > 0.5 && m.userData?.solid && (m.uniforms?.uOpacity?.value ?? m.opacity) < 0.2) continue;   // reach through the see-through case
      let h = null, shown = true;
      for (let o = hit.object; o; o = o.parent) {
        if (!o.visible) { shown = false; break; }
        h ??= owner.get(o) || null;
      }
      if (!shown) continue;
      if (h?.last) { behind ??= h; continue; }   // see-through things you can reach past
      return h;
    }
    return behind;
  }

  const a = new THREE.Vector3(), b = new THREE.Vector3();
  function screenTravel(h) {
    const [parent, vec] = h.along;
    const r = dom.getBoundingClientRect();
    parent.updateWorldMatrix(true, false);
    a.set(0, 0, 0).applyMatrix4(parent.matrixWorld).project(camera);
    b.copy(vec).applyMatrix4(parent.matrixWorld).project(camera);
    return { x: (b.x - a.x) * r.width / 2, y: (a.y - b.y) * r.height / 2 };
  }

  function move(key, t) {
    const v = clamp01(t);
    if (Math.floor(v * 12) !== Math.floor(targets[key] * 12)) sfx.hover();
    targets[key] = v;
    play.onMove?.(key, v, targets);
  }

  function hold(on) {
    targets.press = on ? 1 : 0;
    btnHold.classList.toggle('active', on);
  }

  // Capture phase: runs before OrbitControls sees the press
  stageEl.addEventListener('pointerdown', e => {
    if (!active || drag || e.button !== 0 || e.shiftKey || e.ctrlKey || e.metaKey || e.target !== dom) return;
    const h = pick(e);
    if (!h) return;
    drag = { h, id: e.pointerId, x: e.clientX, y: e.clientY, moved: false, from: targets[h.key] };
    if (h.mode === 'hold') { hold(true); return; }
    controls.enabled = false;
    try { dom.setPointerCapture(e.pointerId); } catch {}
    if (h.mode === 'slide') {
      const t = screenTravel(h);
      const len = Math.max(24, Math.hypot(t.x, t.y));
      const n = Math.hypot(t.x, t.y) || 1;
      drag.dir = { x: t.x / n / len, y: t.y / n / len };
    } else if (h.mode === 'turn') {
      drag.dir = { x: h.screen[0] / h.px, y: h.screen[1] / h.px };
    }
  }, true);

  window.addEventListener('pointermove', e => {
    if (drag && e.pointerId === drag.id) {
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) < 6) return;
      drag.moved = true;
      if (drag.h.mode === 'hold') { hold(false); drag = null; return; }
      if (drag.dir) move(drag.h.key, drag.from + dx * drag.dir.x + dy * drag.dir.y);
      setHover(drag.h, e);
      dom.style.cursor = 'grabbing';
      return;
    }
    if (!active || e.target !== dom) return;
    if (e.buttons) { setHover(null, e); return; }
    const h = pick(e);
    setHover(h, e);
    dom.style.cursor = h ? 'pointer' : 'grab';
  });

  function release(e) {
    if (!drag || (e && e.pointerId !== undefined && e.pointerId !== drag.id)) return;
    const { h, moved } = drag;
    drag = null;
    controls.enabled = true;
    if (h.mode === 'hold') { hold(false); return; }
    if (e?.type !== 'pointerup') return;
    if (!moved) {
      sfx.click();
      targets[h.key] = targets[h.key] < 0.5 ? 1 : 0;   // a click moves the part all the way
      play.onMove?.(h.key, targets[h.key], targets);
    } else if (h.mode === 'slide' && h.key !== 'depth') {
      const t = targets[h.key];
      if (t < 0.12) { move(h.key, 0); sfx.land(); }
      else if (t > 0.88) move(h.key, 1);
    }
    setHover(null, e);
  }
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
  window.addEventListener('blur', () => { release(); hold(false); });

  range.addEventListener('input', () => { explodeTarget = Number(range.value) / 100; });
  range.addEventListener('keydown', e => e.stopPropagation());   // arrows move the slider, not the step
  btnInside.addEventListener('click', () => {
    inside = !inside;
    btnInside.setAttribute('aria-pressed', inside);
    btnInside.classList.toggle('active', inside);
    if (play.insideView) setView(inside ? play.insideView : null);
    sfx.toggle(inside);
  });
  btnHold.addEventListener('pointerdown', e => { e.preventDefault(); explodeTarget = 0; range.value = 0; hold(true); });
  ['pointerup', 'pointercancel', 'pointerleave', 'blur'].forEach(t => btnHold.addEventListener(t, () => hold(false)));
  btnHold.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); explodeTarget = 0; range.value = 0; hold(true); } });
  btnHold.addEventListener('keyup', () => hold(false));
  btnHold.addEventListener('contextmenu', e => e.preventDefault());

  function reset() {
    Object.assign(targets, play.start);
    explodeTarget = 0; range.value = 0;
    if (inside && play.insideView) setView(null);
    inside = false;
    btnInside.setAttribute('aria-pressed', 'false');
    btnInside.classList.remove('active');
    hold(false);
  }
  btnReset.addEventListener('click', () => { reset(); setView(null); sfx.back(); });   // also turns the view back

  return {
    active: () => active,
    setActive(on) {
      bar.hidden = note.hidden = !on;
      if (active && !on) {
        reset();
        release();
        Object.assign(values, play.start);
        explode = 0; insideAmt = 0; wasAlarm = false;
        play.shells.forEach(g => fadeGroup(g, 1, play.keepSolid));
        play.leave?.();
        setHover(null);
      }
      active = on;
    },
    frame(dt, elapsed) {
      if (!active) return false;
      for (const k in targets) values[k] += (targets[k] - values[k]) * Math.min(1, dt * 14);
      explode += (explodeTarget - explode) * Math.min(1, dt * 3.4);
      if (Math.abs(explodeTarget - explode) < 0.002) explode = explodeTarget;
      insideAmt += ((inside ? 1 : 0) - insideAmt) * Math.min(1, dt * 8);
      play.shells.forEach(g => fadeGroup(g, insideAmt < 0.005 ? 1 : 1 - insideAmt * 0.86, play.keepSolid));
      const out = play.apply(values, { explode, inside: insideAmt, dt, elapsed });
      if (out.note !== noteText) { noteText = out.note; note.textContent = noteText; }
      if (out.alarm !== wasAlarm) { wasAlarm = out.alarm; setAlarm(wasAlarm); }
      return out.alarm;
    }
  };
}
