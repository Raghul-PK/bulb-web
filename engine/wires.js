import * as THREE from 'three';
import { PAL } from './parts.js';

/* ============================================================
   OST SHARED CONTINUOUS PORT-TO-PORT WIRE ROUTER
   Guarantees zero kinks, zero broken ends, and crisp ink
   silhouettes across every project.
   ============================================================ */

export function createWire(p0, t0, t1, p1, color = PAL.wirePos, radius = 0.030) {
  const curve = new THREE.CubicBezierCurve3(
    p0.clone(),
    p0.clone().add(t0),
    p1.clone().add(t1),
    p1.clone()
  );
  const group = new THREE.Group();
  const hull = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 44, radius + 0.011, 12, false),
    new THREE.MeshBasicMaterial({ color: PAL.inkStrong, side: THREE.BackSide })
  );
  const core = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 44, radius, 12, false),
    new THREE.MeshBasicMaterial({ color })
  );
  core.castShadow = true;
  group.add(hull, core);
  return { group, curve };
}

export function createCurrentPulses(wires, parentGroup, countPerWire = 4) {
  const pulses = [];
  const geo = new THREE.SphereGeometry(0.072, 12, 12);
  const mat = new THREE.MeshBasicMaterial({ color: PAL.accent });
  wires.forEach((w, wi) => {
    for (let i = 0; i < countPerWire; i++) {
      const m = new THREE.Mesh(geo, mat);
      m.visible = false;
      parentGroup.add(m);
      pulses.push({ m, curve: w.curve, off: i / countPerWire + wi * 0.1 });
    }
  });
  return {
    update(active, elapsed, speed = 1.35) {
      pulses.forEach(p => {
        p.m.visible = active;
        if (active) p.curve.getPointAt((elapsed * speed + p.off) % 1, p.m.position);
      });
    }
  };
}
