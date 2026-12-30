// Kiyim, soch va soqol: o'yinchi modelining uchlari qayta bo'yaladi.
import * as THREE from 'three';
import { SHIRTS, WEAR } from './config.js';

const near = (a, i, r, g, b) =>
  Math.abs(a[i] - r) < 0.02 && Math.abs(a[i + 1] - g) < 0.02 && Math.abs(a[i + 2] - b) < 0.02;
const C = new THREE.Color();

// Modeldagi asl ranglar bo'yicha qism turi: shim, soch, teri, oq (ko'ylak yoki do'ppi)
function kinds(geo, n) {
  const c = geo.attributes.color,
    p = geo.attributes.position,
    A = [];
  const q = [0, 0, 0];
  for (let i = 0; i < c.count; i++) {
    q[0] = c.getX(i);
    q[1] = c.getY(i);
    q[2] = c.getZ(i);
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    if (n === 'doppi') A.push(q[0] > 0.5 ? 'cap' : '');
    else if (near(q, 0, 0.59, 0.31, 0.16)) {
      if (n === 'bilak') A.push(y > -0.26 ? 'sleeve' : '');
      else if (n === 'bosh') A.push(y < 0.075 && z > 0.015 ? 'beard' : '');
      else A.push('');
    } else if (q[0] > 0.9) A.push(n === 'tana' && z > 0.06 && Math.abs(x) < 0.07 ? 'front' : 'top');
    else if (n === 'bosh') A.push(z > 0.05 && y < 0.2 ? '' : 'hair');
    else A.push(near(q, 0, 0.02, 0.03, 0.04) ? 'pants' : '');
  }
  return A;
}

export function dresser(man) {
  const L = [
    ['tana', man.tana],
    ['bosh', man.bosh],
    ['doppi', man.bosh.children[1]],
    ...man.arm.flatMap(([a, b]) => [
      ['yelka', a],
      ['bilak', b],
    ]),
    ...man.leg.flatMap(([a, b]) => [
      ['son', a],
      ['boldir', b],
    ]),
  ].map(([n, j]) => {
    const m = j.children[0],
      kind = kinds(m.geometry, n);
    m.geometry = m.geometry.clone();
    const c = m.geometry.attributes.color,
      own = new Float32Array(c.count * 3);
    for (let i = 0; i < c.count; i++) own.set([c.getX(i), c.getY(i), c.getZ(i)], i * 3);
    const at = new THREE.BufferAttribute(own.slice(), 3);
    m.geometry.setAttribute('color', at);
    m.material = m.material.clone();
    m.material.color.set(0xffffff);
    return { j, n, kind, own, at };
  });
  return (s) => {
    const w = s.look,
      jacket = WEAR.jacket.c[w.jacket],
      R = {
        top: jacket?.[1] ?? SHIRTS[s.shirt] ?? SHIRTS[0],
        front: SHIRTS[s.shirt] ?? SHIRTS[0],
        sleeve: jacket?.[1],
        pants: WEAR.pants.c[w.pants]?.[1],
        cap: WEAR.cap.c[w.cap]?.[1],
        beard: w.beard ? 0x17120f : null,
        hair: w.hair ? 0x7d5a45 : null, // juda kalta olingan soch
      };
    for (const q of L) {
      if (q.n === 'doppi') q.j.visible = R.cap != null;
      q.kind.forEach((k, i) => {
        const c = k && R[k];
        if (c == null || c === '') q.at.setXYZ(i, q.own[i * 3], q.own[i * 3 + 1], q.own[i * 3 + 2]);
        else {
          C.set(c);
          q.at.setXYZ(i, C.r, C.g, C.b);
        }
      });
      q.at.needsUpdate = true;
    }
  };
}
