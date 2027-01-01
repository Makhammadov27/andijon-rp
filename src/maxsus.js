// O'yinchi vaqtincha haydaydigan xizmat mashinasi: tez yordam furgoni. main.js dagi Car bilan bir xil chaqiriladi.
// Yozuvi, chirog'i va sirenasini life.js chizadi: oqimdagi tez yordam bilan bitta ko'rinish.
import * as THREE from 'three';
import { TEZ, specOf } from './katta.js';

export const TEZ_SPEC = {
  ...specOf(TEZ),
  n: 'Tez yordam',
  m: 2300,
  nm: 400,
  final: 4.1,
  drag: 0.8,
  eye: [1.78, 1.25],
};

export class Furgon {
  constructor(geo) {
    const s = (this.spec = TEZ_SPEC),
      g = (this.group = new THREE.Group());
    g.rotation.order = 'YXZ';
    this.body = new THREE.Mesh(
      geo || new THREE.BoxGeometry(s.W, s.H - 0.4, s.L).translate(0, s.H / 2 + 0.2, (s.front - s.rear) / 2),
      new THREE.MeshLambertMaterial({ vertexColors: !!geo, color: 0xffffff }),
    );
    this.body.castShadow = true;
    g.add(this.body);
    this.paint = { color: new THREE.Color() }; // rangi tanlanmaydi
    this.beam = new THREE.SpotLight(0xffefcf, 0, 80, 0.55, 0.75, 0.9);
    this.beam.position.set(0, 0.8, s.front);
    this.beam.target.position.set(0, -0.35, 18);
    g.add(this.beam, this.beam.target);
  }
  lights(night, low = night > 0.2, high = false) {
    this.beam.visible = night > 0.2;
    this.beam.intensity = low || high ? (high ? 520 : 210) * night : 0;
    this.beam.distance = high ? 150 : 80;
  }
  update(v) {
    this.group.position.set(v.x, v.y, v.z);
    this.group.rotation.set(v.pitch - v.slope, v.h, 0);
  }
  inside() {}
  signal() {}
  hit() {}
  wear() {}
}
