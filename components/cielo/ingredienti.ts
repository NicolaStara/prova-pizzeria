import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { cibo, trama } from "./cibo";
import { TAU, caso, lerp, type V3 } from "./kit";

export type Posto = { p: V3; r?: V3; s?: number | V3 };
/** Tante copie di un pezzo in un colpo solo */
export function semina(g: THREE.BufferGeometry, m: THREE.Material, posti: Posto[]) {
  const im = new THREE.InstancedMesh(g, m, posti.length), o = new THREE.Object3D();
  posti.forEach(({ p, r, s }, i) => {
    o.position.set(...p); o.rotation.set(...(r ?? [0, 0, 0])); if (typeof s === "object") o.scale.set(...s); else o.scale.setScalar(s ?? 1);
    o.updateMatrix(); im.setMatrixAt(i, o.matrix);
  });
  im.castShadow = im.receiveShadow = true;
  im.layers.enable(1); // si vede anche nella foto delle ombre di contatto
  im.frustumCulled = false;
  return im;
}
export const rumore = (seme: number) => { // onde lisce ripetibili, per piegare le forme
  const r = caso(seme), t = Array.from({ length: 7 }, (_, i) => [(r() - 0.5) * (2 + i), (r() - 0.5) * (2 + i), (r() - 0.5) * (2 + i), r() * TAU, 1 / (1 + i * 0.6)]);
  return (x: number, y: number, z = 0) => t.reduce((s, [a, b, c, f, k]) => s + Math.sin(x * a + y * b + z * c + f) * k, 0) / 3.4;
};
/** Sasso morbido: un cubo o una palla ammaccati. squadrato 0 palla, 1 cubo */
export function sasso(seme: number, squadrato: number, n = 5) {
  const g = new THREE.BoxGeometry(1, 1, 1, n, n, n), p = g.getAttribute("position") as THREE.BufferAttribute, r = rumore(seme), v = new THREE.Vector3(), w = new THREE.Vector3();
  g.deleteAttribute("uv"); g.deleteAttribute("normal");
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); w.copy(v).normalize().multiplyScalar(0.62); v.lerp(w, 1 - squadrato);
    const k = 1 + r(v.x * 4, v.y * 4, v.z * 4) * 0.16; p.setXYZ(i, v.x * k, v.y * k, v.z * k);
  }
  const uv = new Float32Array(p.count * 2); g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  // i vertici dei sei lati coincidono: si fondono le normali perché gli spigoli restino tondi
  g.computeVertexNormals();
  const q = g.getAttribute("normal") as THREE.BufferAttribute, somme = new Map<string, THREE.Vector3>(), k = (i: number) => `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`;
  for (let i = 0; i < p.count; i++) { const s = somme.get(k(i)) ?? new THREE.Vector3(); s.x += q.getX(i); s.y += q.getY(i); s.z += q.getZ(i); somme.set(k(i), s); }
  for (let i = 0; i < p.count; i++) { const s = somme.get(k(i))!.clone().normalize(); q.setXYZ(i, s.x, s.y, s.z); }
  return g;
}
/** Nastro o filo lungo una linea, schiacciato */
export function filo(punti: V3[], largo: number, spesso: number, seg = 14, lati = 6) {
  const c = new THREE.CatmullRomCurve3(punti.map((p) => new THREE.Vector3(...p))), P = new THREE.Vector3(), T = new THREE.Vector3(), S = new THREE.Vector3(), N = new THREE.Vector3();
  return trama(lati, seg, (u, v) => {
    c.getPoint(v, P); c.getTangent(v, T); S.crossVectors(T, new THREE.Vector3(0, 1, 0)).normalize(); N.crossVectors(S, T);
    const a = -u * TAU, k = Math.sin(Math.PI * Math.min(1, Math.max(0, v))) ** 0.35;
    return [P.x + (S.x * Math.cos(a) * largo + N.x * Math.sin(a) * spesso) * k, P.y + (S.y * Math.cos(a) * largo + N.y * Math.sin(a) * spesso) * k, P.z + (S.z * Math.cos(a) * largo + N.z * Math.sin(a) * spesso) * k];
  }, true);
}

/* ── Formaggio che cola: un velo con buchi e sbavature, steso su qualunque forma ── */
const COLATA = /* glsl */ `
  #define LIS(p) (vn(p) * .66 + vn((p) * 2.1 + 9.3) * .34)
  q += (vec2(LIS(q * .8 + 3.), LIS(q * .8 + 17.)) - .5) * 1.5;
  float grosso = smoothstep(.40, .72, LIS(q * .80 + 40.)), fili = smoothstep(.72, 1., 1. - abs(LIS(q * 1.25 + 8.) * 2. - 1.));
  float k = grosso + fili * .62;`;
export const mColata = (vicino: number, fitta = 11, soglia = 0.36) => cibo({ roughness: 0.2, luce: 0.11, doppia: true, rete: true, fine: true, glsl: `
  vec2 q = o.xz * ${fitta.toFixed(1)} + s * 9.; ${COLATA}
  k -= smoothstep(.62, 1., length(t - .5) * 2.) * ${vicino.toFixed(2)};
  cA = smoothstep(${soglia.toFixed(2)}, ${(soglia + 0.09).toFixed(2)}, k); float n = LIS(o.xz * 34.), sp = smoothstep(${soglia.toFixed(2)}, ${(soglia + 0.8).toFixed(2)}, k);
  col = mix(C(222., 158., 84.), C(243., 219., 168.), smoothstep(.0, .55, sp)); col = mix(col, C(232., 186., 106.), n * .6);
  float to = smoothstep(.56, .80, LIS(o.xz * 21. + 50.)); col = mix(col, C(198., 118., 44.), to * .75 * sp); col = mix(col, C(120., 62., 22.), smoothstep(.74, .90, LIS(o.xz * 30. + 80.)) * .6 * sp);
  h = sqrt(sp) * .016 + n * .0024; ru = mix(.34, .14, sp);` });

/* ── Fetta di melanzana con la sua dadolata, come nella loro foto ── */
export function melanzana() {
  const mPolpa = cibo({ roughness: 0.4, luce: 0.06, glsl: `
    float n = fbm(o.xz * 13. + s * 7.), f = fbm(o.xz * 48.), v = smoothstep(.52, .72, fbm(o.xz * vec2(24., 34.) + 3.));
    col = mix(C(206., 172., 104.), C(158., 112., 58.), n); col = mix(col, C(108., 70., 34.), v * .55); col = mix(col, C(240., 212., 142.), smoothstep(.5, .75, f) * .5); float e = 1. - t.y; col = mix(col, C(118., 66., 28.), smoothstep(.80, .99, e + (n - .5) * .16) * .75);
    h = n * .004 + f * .0016; ru = mix(.20, .5, f);` });
  const mBuccia = cibo({ roughness: 0.25, luce: 0.015, glsl: `
    float n = fbm(o.xz * 22. + o.y * 40.), g = fbm(vec2(t.x * 46., t.y * 2.));
    col = mix(C(34., 13., 28.), C(96., 40., 56.), n * n * 1.5); col = mix(col, C(150., 92., 52.), smoothstep(.62, 1., t.y) * (.35 + .6 * n));
    h = g * .0016 + n * .0016; ru = mix(.26, .50, n);` });
  const mDadi = cibo({ roughness: 0.2, luce: 0.16, glsl: `
    float n = vn3(o * 2.2 + s * 40.), f = vn3(o * 7. + s * 11.);
    vec3 a = mix(C(176., 30., 8.), C(224., 70., 20.), n); vec3 b = mix(C(228., 104., 48.), C(238., 142., 84.), n);
    col = mix(a, b, smoothstep(.70, .98, s) * .7); col = mix(col, C(150., 26., 8.), smoothstep(.22, .0, s) * .7); col = mix(col, C(244., 176., 96.), smoothstep(.55, .9, f) * .28);
    h = n * .010; ru = mix(.10, .26, f);` });
  // polpa di pomodoro cotta: una superficie sola, coi pezzi che affiorano dal sugo
  const mPolpaRossa = cibo({ roughness: 0.2, luce: 0.10, fine: true, glsl: `
    vec2 q = o.xz * 31. + s * 5.; q += (vec2(vn(q * .55), vn(q * .55 + 9.)) - .5) * 1.5; vec2 c = celle(q), d = celle(q * 2.3 + 4.); float pez = smoothstep(.66, .14, c.x), pic = smoothstep(.60, .16, d.x), f = vn(o.xz * 240.);
    vec3 a = mix(C(158., 24., 6.), C(214., 58., 16.), c.y); a = mix(a, C(236., 128., 58.), smoothstep(.80, .98, c.y) * .7);
    col = mix(C(104., 14., 3.), a, clamp(pez * 1.1 + pic * .3, 0., 1.)); col = mix(col, C(234., 150., 60.), smoothstep(.62, .90, vn(o.xz * 26. + 40.)) * .35 * (1. - pez)); /* olio */
    h = sqrt(pez) * .0110 + pic * .0030 + f * .0006; ru = mix(.13, .34, pez * f + (1. - pez) * .1);` });
  const mErba = cibo({ roughness: 0.5, glsl: "col = mix(C(46., 70., 24.), C(24., 28., 14.), s);" });
  const dadi = [1, 2, 3, 4].map((k) => sasso(k, 0.42, 5)), velo = mColata(1.1);

  /** R raggio della fetta, quota dove si appoggia */
  return (R0: number, seme: number, quota: (x: number, z: number) => number) => {
    const rnd = caso(seme * 113), on = rumore(seme * 7), g = new THREE.Group(), R = R0 * 1.06;
    const orlo = (a: number) => R * (1 + on(Math.cos(a) * 1.1, Math.sin(a) * 1.1) * 0.30 + on(Math.cos(a) * 3, Math.sin(a) * 3, 6) * 0.09), onda = (a: number) => 0.034 * on(Math.cos(a) * 1.8 + 5, Math.sin(a) * 1.8);
    const cupola = (q: number) => 0.058 * Math.max(0, 1 - (q / 0.9) ** 2) ** 0.6, q0 = quota(0, 0);
    const base = (a: number, q: number) => 0.020 + onda(a) * q * q;
    const polpa = new THREE.Mesh(trama(64, 14, (u, v) => { const a = -u * TAU, q = 1 - v, r = orlo(a) * q; return [Math.cos(a) * r, base(a, q) + quota(Math.cos(a) * r, Math.sin(a) * r), Math.sin(a) * r]; }, true), mPolpa);
    const buccia = new THREE.Mesh(trama(120, 9, (u, v) => { // la buccia si arriccia: qui è alta e larga, là quasi sparisce sotto il formaggio
      const a = -u * TAU, r = orlo(a), f = 0.5 + 1.1 * on(Math.cos(a) * 2.4, Math.sin(a) * 2.4, 9), k = v * Math.PI * 1.3, x = r + 0.002 + Math.cos(k) * Math.max(0.003, 0.004 + 0.007 * f);
      return [Math.cos(a) * x, Math.max(-0.006, base(a, 1) - 0.018 + v * Math.max(0.006, 0.012 + 0.026 * f) + Math.sin(k) * 0.006) + quota(Math.cos(a) * r, Math.sin(a) * r), Math.sin(a) * x];
    }, true), mBuccia);
    for (const m of [polpa, buccia]) { m.castShadow = m.receiveShadow = true; m.layers.enable(1); g.add(m); }
    const p: Posto[][] = [[], [], [], []];
    const mucchio = new THREE.Mesh(trama(96, 26, (u, v) => { const a = -u * TAU, q = 1 - v, r = orlo(a) * q * 0.90, x = Math.cos(a) * r, z = Math.sin(a) * r; return [x, base(a, q) + q0 + (0.004 + cupola(q * 0.94) * 0.80 + on(x * 30, z * 30, 2) * 0.007) * Math.min(1, (1 - q) * 7), z]; }, true), mPolpaRossa);
    mucchio.castShadow = mucchio.receiveShadow = true; mucchio.layers.enable(1); g.add(mucchio);
    for (let i = 0; i < 62; i++) {
      const q = Math.sqrt(rnd()) * 0.86, a = rnd() * TAU, r = orlo(a) * q, d = lerp(0.026, 0.058, rnd() ** 1.6), alto = rnd();
      p[i % 4].push({ p: [Math.cos(a) * r, base(a, q) + q0 + cupola(q) * (0.62 + 0.30 * alto), Math.sin(a) * r], r: [rnd() * 6, rnd() * 6, rnd() * 6], s: [d, d * lerp(0.5, 0.85, rnd()), d * lerp(0.7, 1.5, rnd())] });
    }
    p.forEach((l, i) => g.add(semina(dadi[i], mDadi, l)));
    const rete = new THREE.Mesh(trama(72, 30, (u, v) => {
      const a = -u * TAU, q = 1 - v, r = orlo(a) * q * 0.99, x = Math.cos(a) * r, z = Math.sin(a) * r;
      return [x, base(a, q) + q0 + 0.010 + cupola(q) * 1.10 + on(x * 26, z * 26) * 0.013 * Math.min(1, (1 - q) * 5) + on(x * 52, z * 52, 4) * 0.005, z];
    }, true), velo);
    const uv = rete.geometry.getAttribute("uv") as THREE.BufferAttribute, po = rete.geometry.getAttribute("position");
    for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + po.getX(i) / (2 * R), 0.5 + po.getZ(i) / (2 * R));
    rete.castShadow = false; rete.receiveShadow = true; g.add(rete);
    g.add(semina(dadi[0], mErba, Array.from({ length: 7 }, () => { const a = rnd() * TAU, q = rnd() * 0.9; return { p: [Math.cos(a) * q * R, base(a, q) + q0 + 0.016 + cupola(q), Math.sin(a) * q * R] as V3, r: [rnd() * 0.6, rnd() * 6, rnd() * 0.6] as V3, s: [0.020, 0.004, 0.011] as V3 }; })));
    return g;
  };
}
let filante: THREE.Material | null = null;
/** Formaggio fuso in fili: lo stesso materiale per tutti */
export const mFili = () => (filante ??= cibo({ roughness: 0.2, luce: 0.10, glsl: `
    float n = vn3(o * 50.); col = mix(C(253., 238., 200.), C(246., 206., 138.), n); h = n * .003; ru = mix(.14, .3, n);` }));
/** Mollica: alveoli fitti, più larghi nel cornicione. crema: colore del ripieno del bordo, se c'è */
export function matMollica(crema?: string, valori?: Record<string, { value: number }>) {
  return cibo({ roughness: 0.85, luce: 0.10, fine: true, valori, glsl: `
    vec2 q = vec2(length(o.xz), o.y); q += (vec2(vn(q * 30.), vn(q * 30. + 7.)) - .5) * .02; float c = t.x, n = vn(q * 60.);
    float grandi = bolle(q * vec2(15., 24.) + 2., .6, 1.3), piccoli = bolle(q * vec2(38., 60.), .55, 1.4), buco = smoothstep(.12, .9, grandi * smoothstep(-.1, .3, c) + piccoli * .75);
    buco *= mix(.30, 1., smoothstep(-.35, .15, c)); /* al centro la pasta è bassa e compatta */
    col = mix(C(250., 230., 188.), C(210., 164., 100.), buco * .85 + (n - .5) * .3); col = mix(col, C(222., 164., 92.), (1. - smoothstep(-.35, .15, c)) * smoothstep(.62, .20, t.y) * .7);
    float pelle = smoothstep(.10, .0, min(t.y, 1. - t.y)); pelle = max(pelle, smoothstep(.86, .99, c)); col = mix(col, C(176., 112., 52.), pelle * .85);
    h = -buco * .009 + n * .001; ru = .85;
    ${crema ?? ""}` });
}

/* ── Mozzarella che fila: ogni filo ha un capo sulla pizza e uno sulla fetta ── */
export function filature(capi: { a: V3; b: V3 }[], seme = 1) {
  const rnd = caso(seme * 37), uM = { value: new THREE.Matrix4() }, pezzi: THREE.BufferGeometry[] = [];
  for (const { a, b } of capi) {
    const g = trama(7, 26, (u, v) => [u, v, 0]), n = g.getAttribute("position").count, A = new Float32Array(n * 3), B = new Float32Array(n * 3), D = new Float32Array(n * 3);
    const d: V3 = [lerp(0.004, 0.026, rnd() ** 3), lerp(0.45, 1.5, rnd()), rnd()]; // grossezza, quanto resiste, seme
    for (let i = 0; i < n; i++) { A.set(a, i * 3); B.set(b, i * 3); D.set(d, i * 3); }
    g.setAttribute("aA", new THREE.BufferAttribute(A, 3)); g.setAttribute("aB", new THREE.BufferAttribute(B, 3)); g.setAttribute("aD", new THREE.BufferAttribute(D, 3));
    pezzi.push(g);
  }
  const m = cibo({ roughness: 0.18, luce: 0.14, glsl: "float n = vn(vec2(t.x * 6., t.y * 24.) + s * 9.); col = mix(C(254., 240., 204.), C(248., 212., 144.), n); ru = mix(.12, .28, n);" }), base = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    base.call(m, sh, r); sh.uniforms.uM = uM;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 aA, aB, aD; uniform mat4 uM;")
      .replace("#include <beginnormal_vertex>", `
        vec3 fB = (uM * vec4(aB, 1.)).xyz, fd = fB - aA; float fl = length(fd), fv = position.y, fc = fv * (1. - fv) * 4.;
        vec3 fT = normalize(fd + vec3(0., (fv * 2. - 1.) * fl * .30, 0.)), fS = normalize(cross(fT, vec3(.13, 1., .07))), fN = cross(fS, fT);
        float fa = -position.x * 6.2831853, vivo = smoothstep(aD.y, aD.y * .72, fl);
        /* larghi dove si attaccano, sottili in mezzo; oltre la loro misura si spezzano */
        float fr = aD.x * (mix(1., .16 + .5 / (1. + fl * 5.), smoothstep(0., .8, fc)) + .45 * pow(1. - fc, 6.)) * (1. - (1. - vivo) * smoothstep(.0, .35, fc)) * smoothstep(.0, .06, fl);
        fr *= 1. + .25 * sin(fv * 21. + aD.z * 40.) * fc;
        vec3 objectNormal = normalize(fS * cos(fa) + fN * sin(fa));`)
      .replace("#include <begin_vertex>", `vec3 transformed = mix(aA, fB, fv) - vec3(0., fc * fl * (.04 + .22 * aD.z * aD.z), 0.) + fS * sin(fv * 9. + aD.z * 30.) * .006 * fc + (fS * cos(fa) * 1.5 + fN * sin(fa)) * fr; vO = transformed; vT2 = uv; vS = aD.z;`);
  };
  const mesh = new THREE.Mesh(mergeGeometries(pezzi), m); mesh.frustumCulled = false; mesh.receiveShadow = true;
  return { mesh, uM };
}
