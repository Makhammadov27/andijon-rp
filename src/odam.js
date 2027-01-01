// Yuradigan odam: turi (odamlar.glb) va kiyim rangi bo'yicha yig'iladi. Qahramonlar va servis ustasi shundan
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { KINDS, dye } from './odamlar.js';
import { Walker } from './rp.js';

const BOR = ['tana', 'bosh', 'doppi', 'yelka', 'bilak', 'son', 'boldir'];
// parts: { erkak: {...}, ayol: {...} }
export function odamYasa(map, parts, tur, rang) {
  if (!parts[tur]) tur = 'erkak';
  const kit = parts[tur],
    k = new THREE.Color(rang).toArray(),
    P = {},
    yangi = [];
  for (const n of BOR) {
    let g = kit[n] || (n === 'doppi' ? new THREE.BufferGeometry() : parts.erkak[n]);
    if (n === 'tana' && kit.etak) g = mergeGeometries([g, kit.etak]);
    P[n] = n === 'tana' || n === 'yelka' ? dye(g.clone(), k) : g;
    if (P[n] !== kit[n]) yangi.push(P[n]);
  }
  const w = new Walker(map, P);
  w.group.scale.setScalar(KINDS[tur].size);
  w.lean = KINDS[tur].lean || 0;
  w.yangi = yangi; // faqat shu odamniki: kerak bo'lmaganda bo'shatiladi
  return w;
}
