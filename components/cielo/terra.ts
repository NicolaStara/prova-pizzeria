import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { cibo, trama } from "./cibo";
import { rumore, sasso } from "./ingredienti";
import { TAU, caso, lerp, type V3 } from "./kit";

/** Un pezzo pronto da seminare: forme diverse, stesso materiale */
export type Pezzo = { g: THREE.BufferGeometry[]; m: THREE.Material };

/** Fetta sottile: dal contorno al centro, sopra, bordo tondo e sotto. quota piega il foglio */
export function lamina(raggio: (a: number) => number, spesso: number, quota: (x: number, z: number) => number, o: { nu?: number; sx?: number; sz?: number } = {}) {
  const { nu = 40, sx = 1, sz = 1 } = o, nv = 14;
  const g = trama(nu, nv, (u, v) => {
    const a = u * TAU, k = v * 2 - 1, q = k < 0 ? Math.min(1, (1 + k) * 1.25) : Math.min(1, (1 - k) * 1.25), tondo = Math.max(0, 1 - Math.abs(k) / 0.2);
    const r = raggio(a) * (q + 0.02 * tondo), x = Math.cos(a) * r * sx, z = Math.sin(a) * r * sz;
    return [x, quota(x, z) + spesso * 0.5 * (Math.abs(k) < 0.2 ? -k / 0.2 : -Math.sign(k)) , z];
  }, true);
  const uv = g.getAttribute("uv") as THREE.BufferAttribute; // u giro, v 0 al centro e 1 sull'orlo
  for (let i = 0; i < uv.count; i++) { const k = uv.getY(i) * 2 - 1; uv.setY(i, k < 0 ? Math.min(1, (1 + k) * 1.25) : Math.min(1, (1 - k) * 1.25)); }
  return g;
}
const pieghe = (seme: number, forza: number, passo: number) => { const n = rumore(seme); return (x: number, z: number) => n(x * passo, z * passo) * forza; };

/* ── Funghi champignon a fette, trifolati ── */
/** Mezzo profilo di uno champignon tagliato per il lungo: cappello, orlo che rientra, lamelle, gambo. Raggio del cappello 1 */
const MEZZO: [number, number][] = [[0, 0.80], [0.36, 0.76], [0.66, 0.60], [0.88, 0.35], [0.99, 0.08], [0.97, -0.08], [0.86, -0.16], [0.64, -0.12], [0.42, -0.06], [0.29, -0.11], [0.25, -0.32], [0.25, -0.60], [0.30, -0.80], [0.20, -0.93], [0, -0.96]], CUORE = 0.12;
const profilo = new THREE.SplineCurve(MEZZO.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(220).map(({ x, y }) => [Math.atan2(y - CUORE, x), Math.hypot(x, y - CUORE)]);
const fungo = (a: number) => { const f = Math.atan2(Math.sin(a), Math.abs(Math.cos(a))), i = Math.max(1, profilo.findIndex(([q]) => q <= f)), [a0, r0] = profilo[i - 1], [a1, r1] = profilo[i]; return lerp(r0, r1, Math.min(1, Math.max(0, (a0 - f) / Math.max(1e-6, a0 - a1)))); };
export function funghi(): Pezzo {
  const R = 0.102;
  return {
    g: [1, 2, 3, 4].map((k) => { const on = rumore(k * 37), p = pieghe(k, 0.016, 11), lato = k % 2 ? 1 : -1; return lamina((a) => fungo(a) * R * (1 + on(Math.cos(a) * 1.2, Math.sin(a) * 1.2) * 0.10), 0.013, (x, z) => p(x, z) + (x * x * 1.5 + z * z * 0.7) * lato, { nu: 132, sz: 0.94 + 0.03 * k }); }),
    m: cibo({ roughness: 0.34, luce: 0.10, glsl: `
      vec2 q = o.xz / ${R.toFixed(3)}; q.y += ${CUORE.toFixed(2)}; float X = abs(q.x), n = fbm(o.xz * 30. + s * 17.), f = fbm(vec2(o.x * 90. + s * 5., o.z * 16.)), g = vn(o.xz * 210.);
      float gambo = smoothstep(.31, .24, X) * smoothstep(.02, -.08, q.y), sotto = mix(-.10, -.15, smoothstep(.3, .8, X)), lam = smoothstep(sotto + .22, sotto + .12, q.y + (n - .5) * .09) * smoothstep(.25, .31, X) * smoothstep(1., .90, X);
      float pelle = smoothstep(.84, .97, t.y) * smoothstep(-.10, .02, q.y), oro = smoothstep(.42, .80, n * .75 + t.y * .30 + s * .16);
      col = mix(C(244., 228., 196.), C(226., 194., 146.), n); col = mix(col, C(236., 214., 176.), gambo * (.4 + .6 * f)); col = mix(col, C(196., 138., 76.), oro * .72); col = mix(col, C(134., 80., 38.), smoothstep(.66, .92, n * .7 + t.y * .32) * .60);
      float riga = .5 + .5 * sin(X * 128. + n * 5.); col = mix(col, mix(C(120., 78., 50.), C(158., 112., 74.), riga * .6 + n * .4), lam * (.55 + .35 * n)); col = mix(col, C(126., 78., 42.), pelle * .85);
      h = f * .0008 * gambo + n * .0030 + g * .0004 - lam * (.0014 + .0003 * riga); ru = mix(.14, .40, n);` }),
  };
}
/** Cardoncelli: listelli carnosi, dorati ai bordi */
export function cardoncelli(): Pezzo {
  return {
    g: [1, 2, 3].map((k) => lamina((a) => { let r = 0; // sezione per il lungo: cappello largo a destra, gambo carnoso a sinistra
      for (const da of [-0.10, 0, 0.10]) { const c = Math.cos(a + da), s = Math.sin(a + da), A = (c / 0.040) ** 2 + (s / 0.088) ** 2, B = (-2 * c * 0.050) / 0.040 ** 2, D = B * B - 4 * A * ((0.050 / 0.040) ** 2 - 1), capo = D > 0 ? (-B + Math.sqrt(D)) / 2 / A : 0, gambo = Math.min(0.036 / Math.max(Math.abs(s), 1e-3), (c > 0 ? 0.07 : 0.125) / Math.max(Math.abs(c), 1e-3)); r += Math.max(capo, gambo) / 3; }
      return r * (1 + 0.04 * Math.sin(a * 5 + k)); }, 0.015, pieghe(k, 0.055, 9), { nu: 84 })),
    m: cibo({ roughness: 0.36, luce: 0.14, glsl: `
      float f = fbm(vec2(o.x * 12. + s * 9., o.z * 62.)), n = fbm(o.xz * 22. + s * 5.), orlo = smoothstep(.74, 1., t.y), testa = smoothstep(.040, .070, o.x);
      col = mix(C(250., 236., 202.), C(232., 196., 138.), n * .8 + f * .2); col = mix(col, C(222., 166., 92.), clamp(orlo * .45 + smoothstep(.50, .80, n) * .6, 0., 1.)); col = mix(col, C(150., 96., 54.), testa * orlo * .75);
      col = mix(col, C(116., 62., 26.), smoothstep(.70, .90, fbm(o.xz * 30. + s * 17.)) * .6); h = f * .0016 + n * .0030; ru = mix(.14, .40, n);` }),
  };
}
/* ── Peperoncini tondi ripieni ── */
export function peperoncini(): Pezzo[] {
  const r = 0.075;
  const corpo = trama(44, 26, (u, v) => {
    const a = u * TAU, f = 0.62 + v * (Math.PI - 0.62), k = 1 + 0.035 * Math.cos(a * 4) * Math.sin(f), ris = v < 0.12 ? (0.12 - v) * 0.12 : 0;
    return [Math.cos(a) * (Math.sin(f) * r * k - ris * 0.2), Math.cos(f) * r * 0.92 - ris * 0.35, Math.sin(a) * (Math.sin(f) * r * k - ris * 0.2)];
  }, true);
  const on = rumore(8), ripieno = trama(30, 10, (u, v) => { const a = -u * TAU, q = (1 - v) * r * 0.60; return [Math.cos(a) * q, r * 0.70 + (1 - (1 - v) ** 2) * 0.022 + on(Math.cos(a) * q * 60, Math.sin(a) * q * 60) * 0.006, Math.sin(a) * q]; }, true);
  return [
    { g: [corpo], m: cibo({ roughness: 0.14, luce: 0.10, glsl: `
      float n = vn3(o * 26. + s * 9.), f = vn3(o * 80.), g = vn3(o * vec3(52., 14., 52.) + s * 5.); col = mix(C(160., 20., 12.), C(214., 54., 20.), n * .8 + g * .2); col = mix(col, C(84., 20., 10.), smoothstep(.50, .80, vn3(o * 30. + s * 31.)) * .85); col = mix(col, C(226., 112., 40.), smoothstep(.62, .86, vn3(o * 19. + s * 13.)) * .5);
      h = vn3(o * vec3(34., 60., 34.)) * .0060 + g * .0085; ru = mix(.22, .48, f * .5 + g * .5);` }) },
    { g: [ripieno], m: cibo({ roughness: 0.5, luce: 0.10, glsl: `
      float n = fbm(o.xz * 90. + s * 7.); col = mix(C(236., 206., 160.), C(204., 150., 98.), n); col = mix(col, C(150., 90., 44.), smoothstep(.62, .8, n) * .7); h = n * .006; ru = .42;` }) },
  ];
}
/** Cardi: coste chiare tagliate a tocchi, stufate finché non prendono colore */
export function cardi(): Pezzo {
  return {
    g: [1, 2, 3].map((k) => { const l = 0.055 + k * 0.012, on = rumore(k * 5); return trama(26, 18, (u, v) => {
      const a = -u * TAU, x = (v - 0.5) * 2 * l, chiudi = Math.min(1, Math.min(v, 1 - v) * 9) ** 0.4, su = Math.sin(a), cav = su < 0 ? 0.3 : 1, w = 0.036 * (1 + 0.16 * on(x * 20, k));
      return [x + on(su * 2, Math.cos(a) * 2, k) * 0.008, su * 0.015 * chiudi * cav + on(x * 11, 0) * 0.016 + 0.007 * Math.cos(a) ** 2, (Math.cos(a) * w + 0.0005 * Math.cos(a * 7)) * chiudi + on(x * 9, 3) * 0.024];
    }, true); }),
    m: cibo({ roughness: 0.3, luce: 0.16, glsl: `
      float n = fbm(o.xz * 26. + s * 3.), f = fbm(vec2(o.x * 7. + s * 5., o.z * 58.)); col = mix(C(226., 214., 152.), C(190., 178., 104.), n); col = mix(col, C(240., 232., 190.), f * .45);
      col = mix(col, C(176., 118., 48.), smoothstep(.42, .72, n + s * .16) * .75); col = mix(col, C(104., 60., 24.), smoothstep(.70, .88, n + s * .10) * .6); h = f * .0014 + n * .0028; ru = mix(.12, .34, n);` }),
  };
}
/** Fetta di salume tagliata sottile: strisce di grasso e magro, orli croccanti */
export function salume(o: { lungo: number; largo: number; magro: V3; magro2: V3; onda: number }): Pezzo {
  return {
    g: [1, 2, 3, 4].map((k) => { const n = rumore(k * 11), m = rumore(k * 3 + 1); return trama(64, 12, (u, v) => {
      const x = (u - 0.5) * 2 * o.lungo, b = (v - 0.5) * 2, lato = o.largo * (1 + 0.45 * n(u * 3.2, 1)) * Math.min(1, Math.min(u, 1 - u) * 9 + 0.45);
      const piega = Math.max(0, n(u * o.onda * 2.1, k)) ** 1.3 * 0.080; // si alza dove il calore l'ha fatta ritirare
      return [x * (1 - piega * 1.6) + n(u * 3, 4) * 0.03, piega * (1 + b * 0.35 * m(u * 4, 2)) + m(x * 14, b * 1.6) * 0.012 + 0.004, b * lato + n(u * 2.6, 8) * 0.075];
    }); }),
    m: cibo({ roughness: 0.28, luce: 0.16, doppia: true, glsl: `
      vec2 w = vec2(t.x * 5. + s * 19., t.y * 2.); float v = t.y + (fbm(w) - .5) * .85, n = fbm(vec2(t.x * 22., t.y * 6.) + s * 5.);
      float magro = smoothstep(.24, .34, v) * smoothstep(.60, .50, v) + smoothstep(.72, .80, v); magro = clamp(magro * (.75 + n * .6), 0., 1.);
      col = mix(mix(C(250., 224., 188.), C(238., 184., 128.), n), mix(C(${o.magro.join("., ")}.), C(${o.magro2.join("., ")}.), n), magro);
      float bordo = smoothstep(.20, .0, min(min(t.y, 1. - t.y), min(t.x, 1. - t.x) * 3.)), arso = smoothstep(.55, .80, fbm(vec2(t.x * 8., t.y * 3.) + s * 31.)); col = mix(col, C(150., 74., 30.), clamp(bordo * (.3 + n) + arso * .7, 0., .85)); col = mix(col, C(74., 32., 16.), bordo * arso * .7);
      h = magro * -.0034 + n * .0034; ru = mix(.10, .36, n);` }),
  };
}
export const guanciale = () => salume({ lungo: 0.15, largo: 0.036, magro: [198, 86, 62], magro2: [164, 58, 42], onda: 3.4 });
/** Scaglie di pecorino */
export function scaglie(): Pezzo {
  return {
    g: [1, 2, 3].map((k) => { const n = rumore(k * 17); return lamina((a) => { const l = [3, 4, 5][k - 1], f = ((a + k) % (TAU / l)) - TAU / l / 2; return 0.052 * (Math.cos(TAU / l / 2) / Math.cos(f)) ** 0.8 * (1 + n(Math.cos(a) * 3.4, Math.sin(a) * 3.4) * 0.30); }, 0.0050, (x, z) => x * x * (6 + k * 3) + n(x * 26, z * 26) * 0.007, { nu: 44, sx: 1.25, sz: 0.82 }); }),
    m: cibo({ roughness: 0.46, luce: 0.05, glsl: `float n = fbm(o.xz * 46. + s * 9.), r = fbm(vec2(o.x * 14. + s * 4., o.z * 40.)), g = smoothstep(.66, .84, vn(o.xz * 120. + s * 7.)); col = mix(C(238., 212., 152.), C(212., 170., 96.), n * .7 + r * .4); col = mix(col, C(250., 236., 198.), g * .6); col = mix(col, C(178., 122., 58.), smoothstep(.80, 1., t.y) * .55); h = n * .0030 + r * .0008 + g * .0009; ru = .34 + n * .3;` }),
  };
}
/** Anelli di cipolla appassita */
export function cipolla(): Pezzo {
  return {
    g: [1, 2, 3].map((k) => { const n = rumore(k * 23), R = 0.06 + k * 0.016; return trama(40, 8, (u, v) => {
      const a = -u * TAU, b = v * TAU, r = R * (1 + n(Math.cos(a) * 1.4, Math.sin(a) * 1.4) * 0.5);
      const w = 0.0150 * (1 + n(Math.cos(a) * 3, Math.sin(a) * 3, 9) * 0.5); return [Math.cos(a) * (r + Math.cos(b) * w), Math.sin(b) * 0.0042 + n(Math.cos(a) * 2, Math.sin(a) * 2, 5) * 0.012 + 0.006, Math.sin(a) * (r + Math.cos(b) * w)];
    }, true); }),
    m: cibo({ roughness: 0.2, luce: 0.30, glsl: `float n = vn3(o * 30. + s * 9.), f = .5 + .5 * sin(length(o.xz) * 900.); col = mix(C(252., 232., 180.), C(226., 164., 84.), n * .8 + s * .2); col = mix(col, C(154., 78., 28.), smoothstep(.58, .90, n + s * .22) * .75); col *= .92 + .08 * f; h = n * .002 + f * .0003; ru = .08 + n * .18;` }),
  };
}
/** Salsiccia fresca sbriciolata: nasce grande uno, la misura la dà chi la sparge */
export function salsiccia(): Pezzo {
  return {
    g: [21, 22, 23, 24].map((k) => { const g = sasso(k, 0.1, 8), p = g.getAttribute("position") as THREE.BufferAttribute, a = rumore(k * 3), b = rumore(k * 7); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = 1 + a(x * 5, y * 5, z * 5) * 0.30 + b(x * 11, y * 11, z * 11) * 0.16; p.setXYZ(i, x * q * 1.25, y * q * 0.8, z * q); } return liscia(g); }),
    m: cibo({ roughness: 0.4, luce: 0.12, glsl: `float n = vn3(o * 4. + s * 21.), f = vn3(o * 13. + s * 3.), g = vn3(o * 34.); col = mix(C(226., 160., 126.), C(190., 118., 84.), n); col = mix(col, C(244., 214., 184.), smoothstep(.58, .74, f) * .75); col = mix(col, C(120., 64., 36.), smoothstep(.60, .88, n * .75 + f * .2 + s * .14) * .62); h = f * .0055 + g * .0009; ru = mix(.16, .40, f);` }),
  };
}
/** Rifà le normali senza lasciare cuciture dove i vertici coincidono */
function liscia(g: THREE.BufferGeometry) {
  g.computeVertexNormals();
  const p = g.getAttribute("position"), n = g.getAttribute("normal") as THREE.BufferAttribute, m = new Map<string, THREE.Vector3>(), k = (i: number) => `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`;
  for (let i = 0; i < p.count; i++) { const v = m.get(k(i)) ?? new THREE.Vector3(); v.x += n.getX(i); v.y += n.getY(i); v.z += n.getZ(i); m.set(k(i), v); }
  for (const v of m.values()) v.normalize();
  for (let i = 0; i < p.count; i++) { const v = m.get(k(i))!; n.setXYZ(i, v.x, v.y, v.z); }
  return g;
}
/** Fette di patata */
export function patate(): Pezzo {
  return {
    g: [1, 2].map((k) => { const n = rumore(k * 29); return lamina((a) => 0.088 * (1 + n(Math.cos(a), Math.sin(a)) * 0.22), 0.012, pieghe(k + 40, 0.024, 9), { nu: 36, sx: 1.15 }); }),
    m: cibo({ roughness: 0.34, luce: 0.12, glsl: `float n = fbm(o.xz * 26. + s * 9.), e = smoothstep(.72, 1., t.y); col = mix(C(250., 222., 138.), C(232., 188., 88.), n); col = mix(col, C(176., 106., 36.), e * .7 + smoothstep(.62, .82, n) * .5); h = n * .0026; ru = mix(.18, .4, n);` }),
  };
}
/** Spicchi di carciofo: foglie a punta una sull'altra, chiare alla base e brune in cima */
export function carciofi(): Pezzo {
  return {
    g: [1, 2, 3].map((k) => { const rnd = caso(k * 19), foglie: THREE.BufferGeometry[] = [];
      for (let i = 0; i < 7; i++) {
        const apre = (i - 3) * 0.19 + (rnd() - 0.5) * 0.12, L = lerp(0.150, 0.215, rnd()) * (1 - Math.abs(i - 3) * 0.07), W = lerp(0.030, 0.042, rnd()), alza = lerp(0.02, 0.07, rnd()), su = 0.012 + (3 - Math.abs(i - 3)) * 0.009, c = Math.cos(apre), s = Math.sin(apre);
        foglie.push(trama(10, 16, (u, v) => { const b = u * 2 - 1, w = W * Math.sin(Math.PI * (0.16 + v * 0.80)) ** 0.8, x = v * L - 0.085, z = b * w, y = su + alza * v * v + (1 - b * b) * w * 0.55 + 0.004 * Math.sin(v * 15 + i); return [x * c - z * s, y, x * s + z * c]; }));
      }
      return mergeGeometries(foglie);
    }),
    m: cibo({ roughness: 0.42, luce: 0.12, doppia: true, glsl: `float f = .5 + .5 * sin(t.x * 44.), n = fbm(o.xz * 32. + s * 7.); col = mix(C(236., 222., 158.), C(152., 152., 78.), smoothstep(.20, .75, t.y + (n - .5) * .5)); col = mix(col, C(112., 84., 42.), smoothstep(.70, 1., t.y + (n - .5) * .5) * .85);
      col = mix(col, C(120., 74., 30.), smoothstep(.60, .85, n + s * .12) * .55); float e = smoothstep(.86, 1., abs(t.x * 2. - 1.)); col = mix(col, C(96., 66., 32.), e * .5); h = f * .0006 + n * .002; ru = mix(.34, .56, n);` }),
  };
}
/** Rondelle di zucchina grigliate */
export function zucchine(): Pezzo {
  return {
    g: [1, 2, 3].map((k) => { const n = rumore(k * 43); return lamina((a) => 0.092 * (1 + n(Math.cos(a), Math.sin(a)) * 0.10), 0.011, pieghe(k + 60, 0.020, 8), { nu: 44, sx: 1.08 }); }),
    m: cibo({ roughness: 0.32, luce: 0.14, glsl: `
      float R = t.y, a = t.x * 6.2831853, n = fbm(o.xz * 28. + s * 9.), f = fbm(o.xz * 80. + 5.); col = mix(C(244., 236., 170.), C(206., 206., 108.), n); col = mix(col, C(250., 244., 200.), smoothstep(.52, .20, R) * .5);
      vec2 c = celle(vec2(a * 2.6, R * 5. + s * 3.)); float seme = smoothstep(.30, .16, c.x) * smoothstep(.62, .50, R) * smoothstep(.16, .28, R); col = mix(col, C(232., 220., 150.), seme * .8);
      float riga = smoothstep(.62, .92, .5 + .5 * sin((o.x + (n - .5) * .012) * 150. + s * 6.)); col = mix(col, C(128., 76., 26.), riga * smoothstep(.95, .70, R) * (.35 + .55 * n)); col = mix(col, C(196., 142., 58.), smoothstep(.56, .80, n) * .5);
      col = mix(col, mix(C(40., 74., 22.), C(84., 122., 40.), f), smoothstep(.86, .93, R)); h = n * .0026 - riga * .0012 + seme * .0014; ru = mix(.14, .40, n);` }),
  };
}
/** Pomodoro a fette, coi suoi spicchi di semi */
export function pomodoro(): Pezzo {
  return {
    g: [1, 2, 3].map((k) => { const n = rumore(k * 47); return lamina((a) => 0.142 * (1 + n(Math.cos(a), Math.sin(a)) * 0.10 + 0.018 * Math.cos(a * 5 + k)), 0.014, pieghe(k + 70, 0.018, 7), { nu: 56 }); }),
    m: cibo({ roughness: 0.2, luce: 0.12, fine: true, glsl: `
      float R = t.y, a = t.x * 6.2831853 + s * 6.28, n = fbm(o.xz * 40. + s * 7.), setti = abs(sin(a * 2.5 + (n - .5) * .5)), gelo = smoothstep(.84, .74, R) * smoothstep(.20, .34, R) * smoothstep(.20, .42, setti);
      vec3 polpa = mix(C(206., 44., 20.), C(236., 104., 56.), smoothstep(.3, .8, n)); polpa = mix(polpa, C(244., 168., 118.), smoothstep(.24, .08, R) * .6);
      vec2 c = celle(vec2(a * 2.6, R * 6.)); float seme = smoothstep(.30, .18, c.x) * step(.35, c.y) * smoothstep(.3, .8, gelo); col = mix(polpa, mix(C(188., 38., 10.), C(224., 98., 24.), n), gelo); col = mix(col, C(242., 210., 134.), seme * .85); col = mix(col, C(176., 22., 10.), smoothstep(.90, .98, R));
      col = mix(col, C(110., 34., 12.), smoothstep(.62, .85, fbm(o.xz * 22. + s * 23.)) * smoothstep(.5, 1., R) * .6); h = -gelo * .0045 + seme * .0030 + n * .0022; ru = mix(.30, .07, gelo * (1. - seme));` }),
  };
}
/** Prosciutto crudo: fette larghe e sottili lasciate cadere, col filo di grasso da un lato */
export function crudo(): Pezzo {
  return {
    g: [1, 2, 3, 4].map((k) => { const n = rumore(k * 53), m = rumore(k * 59 + 1); return trama(96, 26, (u, v) => {
      const b = v * 2 - 1, a = u * 2 - 1, orlo = Math.sqrt(Math.max(0, 1 - Math.abs(a) ** 3.2)) * (1 + 0.16 * n(a * 2, 1)), x = a * 0.27, z = b * 0.135 * orlo;
      const dune = m(a * 2.6 + b * 0.8, b * 0.9, k), grinza = Math.max(0, dune) ** 1.4 * 0.115, arriccia = Math.max(0, Math.abs(b) - 0.62) ** 1.5 * (0.10 + 0.12 * n(a * 5, b, 3));
      return [x * (1 - grinza * 1.9) + n(b * 1.2, a, 5) * 0.030, 0.004 + grinza + Math.max(0, arriccia) + n(a * 7, b * 5, 8) * 0.0045, z + m(a * 1.6, 7) * 0.065];
    }); }),
    m: cibo({ roughness: 0.26, luce: 0.20, doppia: true, glsl: `
      vec2 q = vec2(t.x * 3.6 + s * 11., t.y * 1.5); float n = fbm(q * 1.3), f = fbm(vec2(q.x * 1.1 + s * 3., q.y * 13.)), orlo = t.y + (fbm(vec2(q.x * .9, s * 9.)) - .5) * .20, grasso = smoothstep(.86, .91, orlo), vena = smoothstep(.84, .98, 1. - abs(fbm(vec2(q.x * .55 + s * 5., q.y * 2.4)) * 2. - 1.));
      col = mix(C(158., 42., 44.), C(206., 92., 82.), smoothstep(.25, .8, n * .7 + f * .3)); col = mix(col, C(234., 164., 146.), vena * .42); col = mix(col, mix(C(250., 228., 208.), C(240., 198., 172.), n), grasso); col = mix(col, C(120., 30., 32.), smoothstep(.10, .0, orlo) * .5);
      h = f * .0009 + n * .0018; ru = mix(.14, .36, n);` }),
  };
}
/** Gocce d'olio al peperoncino */
export function olioPiccante(): Pezzo {
  return {
    g: [1, 2, 3].map((k) => { const n = rumore(k * 61); return trama(24, 8, (u, v) => { const a = -u * TAU, q = 1 - v, r = 0.042 * (1 + n(Math.cos(a) * 1.5, Math.sin(a) * 1.5) * 0.55) * q; return [Math.cos(a) * r * 1.2, 0.0075 * (1 - q ** 3), Math.sin(a) * r]; }, true); }),
    m: cibo({ roughness: 0.06, luce: 0.16, glsl: "float n = vn(o.xz * 90. + s * 7.); col = mix(C(226., 92., 10.), C(196., 44., 8.), smoothstep(.35, .8, n)); ru = .05;" }),
  };
}
/** Metà carciofo tagliato per il lungo: gambo, cuore, fieno, e le foglie una dentro l'altra fino alla punta */
const TAGLIO: [number, number][] = [[0, 1.18], [0.09, 1.02], [0.15, 0.91], [0.29, 0.86], [0.32, 0.67], [0.49, 0.58], [0.50, 0.38], [0.62, 0.24], [0.61, -0.05], [0.51, -0.36], [0.31, -0.55], [0.17, -0.63], [0.155, -0.90], [0, -0.94]];
const mezzoCarciofo = new THREE.SplineCurve(TAGLIO.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(200).map(({ x, y }) => [Math.atan2(y - 0.05, x), Math.hypot(x, y - 0.05)]);
const carciofo = (a: number) => { const f = Math.atan2(Math.sin(a), Math.abs(Math.cos(a))), i = Math.max(1, mezzoCarciofo.findIndex(([q]) => q <= f)), [a0, r0] = mezzoCarciofo[i - 1], [a1, r1] = mezzoCarciofo[i]; return lerp(r0, r1, Math.min(1, Math.max(0, (a0 - f) / Math.max(1e-6, a0 - a1)))); };
export function carciofiAMeta(): Pezzo {
  const R = 0.150;
  return {
    g: [1, 2, 3].map((k) => { const n = rumore(k * 67), p = pieghe(k + 80, 0.022, 8); return lamina((a) => carciofo(a) * R * (1 + n(Math.cos(a), Math.sin(a)) * 0.10), 0.026, (x, z) => p(x, z) - x * x * 1.6, { nu: 150 }); }),
    m: cibo({ roughness: 0.34, luce: 0.12, fine: true, glsl: `
      vec2 q = o.xz / ${R.toFixed(3)}; q.y += .05; float n = fbm(o.xz * 30. + s * 9.), f = fbm(vec2(o.x * 150. + s * 5., o.z * 26.)), X = abs(q.x + (n - .5) * .06);
      float su = q.y > 0. ? q.y / 1.20 : -q.y / .66, largo = .66 * pow(max(0., 1. - su * su), q.y > 0. ? .72 : .5) + .001, k = X / largo;
      float strato = k * 4.6 + n * .35, giu = fract(strato), af = fwidth(strato), nitido = 1. - smoothstep(.22, .55, af), piega = smoothstep(.0, max(.14, af * 1.6), 1. - giu) * giu, riga = smoothstep(.50, .04, giu) * smoothstep(.0, max(.10, af * 1.4), giu) * smoothstep(.85, 1.05, strato) * nitido, fuori = smoothstep(.45, 1., k);
      float cuore = smoothstep(.40, .33, length(vec2(q.x * .92, q.y + .36))), gambo = smoothstep(.19, .15, X) * smoothstep(-.52, -.62, q.y), fieno = smoothstep(.24, .15, length(vec2(q.x, (q.y - .06) * .72))) * (1. - cuore);
      col = mix(C(238., 228., 164.), C(188., 192., 104.), piega); col = mix(col, C(118., 134., 58.), fuori * .72); col = mix(col, C(134., 84., 92.), smoothstep(.30, .85, q.y) * smoothstep(.75, .25, k) * .42);
      col = mix(col, C(96., 98., 40.), riga * .72); col = mix(col, C(250., 240., 200.), max(cuore, gambo) * .88); col = mix(col, mix(C(214., 178., 140.), C(166., 120., 104.), f), fieno * .85);
      float griglia = smoothstep(.70, .95, .5 + .5 * sin(o.z * 128. + s * 9.)) * smoothstep(.32, .60, n), orlo = smoothstep(.86, 1., t.y); col = mix(col, C(110., 62., 24.), clamp(griglia * .55 + orlo * (.25 + .5 * smoothstep(.2, 1., q.y)) + smoothstep(.66, .84, n + s * .08) * .5, 0., .85));
      h = -riga * .0022 + f * .0010 * (fieno + .3) + n * .0022; ru = mix(.16, .44, n);` }),
  };
}
/** Olive nere, intere, con il buco */
export function olive(): Pezzo {
  return {
    g: [trama(28, 18, (u, v) => { const a = -u * TAU, b = v * TAU; return [Math.cos(a) * (0.026 + Math.cos(b) * 0.018), Math.sin(b) * 0.032, Math.sin(a) * (0.026 + Math.cos(b) * 0.018)]; }, true)],
    m: cibo({ roughness: 0.14, luce: 0.02, glsl: "float n = vn3(o * 60. + s * 7.); col = mix(C(20., 14., 18.), C(58., 34., 38.), n * n); h = n * .003; ru = mix(.08, .3, n);" }),
  };
}

/** Sparge n pezzi in un disco, più fitti dove si vuole. Ogni posto tiene il suo giro */
export function spargi(n: number, seme: number, dentro: (rnd: () => number) => [number, number], dist: number) {
  const rnd = caso(seme), out: { x: number; z: number; k: number; giro: number }[] = [];
  for (let i = 0; i < n * 60 && out.length < n; i++) { const [x, z] = dentro(rnd); if (out.every((p) => Math.hypot(p.x - x, p.z - z) > dist)) out.push({ x, z, k: rnd(), giro: rnd() * TAU }); }
  return out;
}
export const nelDisco = (R: number, r0 = 0) => (rnd: () => number): [number, number] => { const a = rnd() * TAU, q = Math.sqrt(lerp((r0 / R) ** 2, 1, rnd())) * R; return [Math.cos(a) * q, Math.sin(a) * q]; };
