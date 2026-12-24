import * as THREE from "three";
import { TAU, caso } from "./kit";

/** Granelli sospesi: farina che nella luce sembra polvere di stelle */
export function makePolvere(n: number, vol: [number, number, number], colore: THREE.ColorRepresentation, grandezza = 1) {
  const rnd = caso(n), pos = new Float32Array(n * 3), k = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { pos.set([(rnd() - 0.5) * vol[0], (rnd() - 0.5) * vol[1], (rnd() - 0.5) * vol[2]], i * 3); k.set([rnd() * TAU, 0.4 + rnd(), rnd() ** 4], i * 3); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("k", new THREE.BufferAttribute(k, 3));
  const u = { uT: { value: 0 }, uA: { value: 1 }, uC: { value: new THREE.Color(colore) }, uPx: { value: 1 }, uV: { value: new THREE.Vector3(...vol) }, uSu: { value: 0 } };
  const m = new THREE.Points(g, new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec3 k; uniform float uT, uPx, uSu; uniform vec3 uV; varying float a;
      void main(){ vec3 p = position + vec3(sin(uT * .13 * k.y + k.x), sin(uT * .17 * k.y + k.x * 2.) , cos(uT * .11 * k.y + k.x)) * .22;
        p.y = mod(p.y + uT * uSu * k.y + uV.y * .5, uV.y) - uV.y * .5;
        vec4 q = modelViewMatrix * vec4(p, 1.); a = (.25 + .75 * k.z) * (.6 + .4 * sin(uT * k.y + k.x)); gl_Position = projectionMatrix * q; gl_PointSize = uPx * (1.1 + 3.6 * k.z) * ${grandezza.toFixed(2)} / max(.6, -q.z * .22); }`,
    fragmentShader: "varying float a; uniform vec3 uC; uniform float uA; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(uC * (1. - d * d) * a * uA, 1.); if (d > 1.) discard; }",
  }));
  m.frustumCulled = false;
  return { mesh: m, u };
}
