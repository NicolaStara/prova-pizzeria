import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { cibo, trama } from "./cibo";
import { filo, rumore, sasso, semina } from "./ingredienti";
import { sopra } from "./condire";
import { TAU, caso, lerp, type V3 } from "./kit";
import { scansione } from "./scansioni";
import { lamina, type Pezzo } from "./terra";

/** Una forma scansionata in numeri semplici, girata e misurata come serve sulla pizza */
async function forma(nome: string, gira: THREE.Matrix4) {
  const f = await scansione(nome), pezzi: { g: THREE.BufferGeometry; m: THREE.MeshStandardMaterial }[] = []; f.scene.updateMatrixWorld(true);
  f.scene.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const g = new THREE.BufferGeometry(); g.setIndex(o.geometry.index!.clone());
    for (const k of ["position", "normal", "uv", "color"]) { const a = o.geometry.getAttribute(k); if (!a) continue; const n = a.itemSize, v = new Float32Array(a.count * n); for (let i = 0; i < v.length; i++) v[i] = a.getComponent(Math.floor(i / n), i % n); g.setAttribute(k, new THREE.Float32BufferAttribute(v, n)); }
    pezzi.push({ g: g.applyMatrix4(gira.clone().multiply(o.matrixWorld)), m: (o.material as THREE.MeshStandardMaterial).clone() });
  });
  return pezzi[0];
}
/** Il mollusco: un cuscino a pieghe, più scuro e arricciato all'orlo */
const mollusco = (l: number, w: number, h: number, seme: number, carne: string): Pezzo => {
  const on = rumore(seme);
  return {
    g: [trama(40, 22, (u, v) => { const a = u * TAU, f = v * Math.PI, sf = Math.sin(f), k = 1 + on(Math.cos(a) * sf * 1.5, Math.cos(f) * 1.5, Math.sin(a) * sf * 1.5) * 0.26 + Math.sin(a * 13) * 0.035 * sf ** 6; return [Math.cos(a) * sf * l * k, Math.cos(f) * h * (1 + on(Math.cos(a) * 2, 4, Math.sin(a) * 2) * 0.35), Math.sin(a) * sf * w * k]; }, true)],
    m: cibo({ roughness: 0.2, luce: 0.10, glsl: `float n = fbm(o.xz * 34. + s * 7.), orlo = smoothstep(.36, .52, t.y) * smoothstep(.70, .54, t.y); ${carne} h = n * .004 + orlo * .002; ru = mix(.10, .26, n);` }),
  };
};
const senza = (e: unknown): Pezzo[] => { console.warn("Conchiglie non disponibili", e); return []; }; // la pizza resta buona anche senza
/** Cozze e vongole aperte, sul loro mezzo guscio */
export const cozze = () => forma("valva", new THREE.Matrix4().makeScale(0.29, 0.29, 0.27)).then(({ g, m }): Pezzo[] => {
  m.side = THREE.DoubleSide; m.roughness = 0.26; m.metalness = 0;
  return [{ g: [g], m }, mollusco(0.092, 0.058, 0.030, 27, "col = mix(C(244., 158., 62.), C(222., 104., 26.), n); col = mix(col, C(74., 44., 34.), orlo * .75);")];
}).catch(senza);
export const vongole = () => forma("guscio", new THREE.Matrix4().makeRotationX(Math.PI / 2).premultiply(new THREE.Matrix4().makeScale(0.185, 0.175, 0.185))).then(({ g, m }): Pezzo[] => {
  m.side = THREE.DoubleSide; m.roughness = 0.34; m.metalness = 0; // dentro il guscio è liscio e color panna
  m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\n if (!gl_FrontFacing) diffuseColor.rgb = mix(vec3(.80, .70, .58), diffuseColor.rgb, .18);"); };
  return [{ g: [g], m }, mollusco(0.055, 0.044, 0.024, 15, "col = mix(C(248., 214., 158.), C(230., 168., 98.), n); col = mix(col, C(196., 108., 52.), orlo * .6);")];
}).catch(senza);

/* ── Gambero rosso: corpo ad anelli lungo un arco, testa, coda a ventaglio, zampe e antenne. Lo scampo è più dritto, chiaro, con le chele ── */
export const scampi = () => gamberoni(true);
export function gamberoni(scampo = false): Pezzo[] {
  const N = 6, L = 0.42;
  const spina = (t: number): [number, number, number] => { if (scampo) return [lerp(-0.13, 0.27, t), 0.048 - 0.014 * t * t + 0.010 * Math.sin(t * 3), 0.045 * Math.sin(t * 3.4) - 0.02]; const a = lerp(2.75, 0.35, t), R = 0.165; return [Math.cos(a) * R * 1.25, 0.045 + 0.012 * Math.sin(t * 3), Math.sin(a) * R - 0.08]; };
  const P = new THREE.Vector3(), T = new THREE.Vector3(), S = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  const curva = new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => new THREE.Vector3(...spina(i / 8))));
  const corpo = trama(26, 96, (u, v) => {
    curva.getPoint(v, P); curva.getTangent(v, T); S.crossVectors(T, Y).normalize();
    const a = -u * TAU, testa = v < 0.30, coda = Math.max(0, (v - 0.30) / 0.70), seg = (coda * N) % 1;
    const grosso = testa ? 0.050 * Math.sin(Math.min(1, v / 0.30 + 0.12) * Math.PI * 0.62) ** 0.7 + 0.004 : 0.048 * (1 - coda * 0.62) * (1 + 0.13 * (1 - seg) ** 2.2);
    return [P.x + S.x * Math.cos(a) * grosso * 0.80, P.y + Math.sin(a) * grosso, P.z + S.z * Math.cos(a) * grosso * 0.80];
  }, true);
  const pezzi: THREE.BufferGeometry[] = [], fine = curva.getPoint(1), tf = curva.getTangent(1), ang = Math.atan2(tf.z, tf.x);
  for (const k of [-0.72, -0.36, 0, 0.36, 0.72]) { // ventaglio della coda
    const f = lamina((a) => 0.045 * (1 + 0.1 * Math.cos(a * 2)), 0.006, (x) => x * x * 1.2, { nu: 22, sx: 1.25, sz: 0.44 });
    f.translate(0.05, 0, 0); f.rotateY(-ang - k); f.translate(fine.x, fine.y - 0.006, fine.z); pezzi.push(f);
  }
  const testa = curva.getPoint(0.02), tt = curva.getTangent(0.02);
  const sottili: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 10; i++) { // zampe raccolte sotto
    const t = 0.16 + i * 0.045, p = curva.getPoint(t), q = curva.getTangent(t), l = i % 2 ? 1 : -1, sx = -q.z * l, sz = q.x * l;
    sottili.push(filo([[p.x + sx * 0.02, p.y - 0.02, p.z + sz * 0.02], [p.x + sx * 0.055 - q.x * 0.02, p.y - 0.012, p.z + sz * 0.055 - q.z * 0.02], [p.x + sx * 0.085 - q.x * 0.05, p.y - 0.040, p.z + sz * 0.085 - q.z * 0.05]] as V3[], 0.0042, 0.0042, 8, 5));
  }
  for (const l of [-1, 1]) sottili.push(filo([[testa.x, testa.y + 0.01, testa.z], [testa.x - tt.x * 0.12 - tt.z * l * 0.05, testa.y + 0.055, testa.z - tt.z * 0.12 + tt.x * l * 0.05], [testa.x - tt.x * 0.24 - tt.z * l * 0.16, testa.y + 0.02, testa.z - tt.z * 0.24 + tt.x * l * 0.16], [testa.x - tt.x * 0.26 - tt.z * l * 0.32, testa.y - 0.02, testa.z - tt.z * 0.26 + tt.x * l * 0.32]] as V3[], 0.0028, 0.0028, 22, 5));
  if (scampo) for (const l of [-1, 1]) { // le chele: braccio, palmo lungo, due dita
    const v = (av: number, la: number, y: number): V3 => [testa.x - tt.x * av - tt.z * l * la, testa.y + y, testa.z - tt.z * av + tt.x * l * la];
    sottili.push(filo([v(-0.05, 0.025, -0.02), v(0.02, 0.085, -0.012), v(0.10, 0.095, -0.004)], 0.0100, 0.0095, 12, 8), filo([v(0.085, 0.098, -0.006), v(0.15, 0.090, 0.002), v(0.235, 0.076, 0)], 0.0230, 0.0170, 20, 12),
      filo([v(0.205, 0.092, 0), v(0.27, 0.092, 0.004), v(0.345, 0.058, 0.002)], 0.0095, 0.0085, 14, 8), filo([v(0.205, 0.066, -0.002), v(0.26, 0.050, 0), v(0.325, 0.050, 0)], 0.0085, 0.0075, 14, 8));
  }
  const rostro = filo([[testa.x + tt.x * 0.05, testa.y + 0.035, testa.z + tt.z * 0.05], [testa.x - tt.x * 0.03, testa.y + 0.042, testa.z - tt.z * 0.03], [testa.x - tt.x * 0.10, testa.y + 0.058, testa.z - tt.z * 0.10]] as V3[], 0.007, 0.005, 10, 6);
  const occhi = [-1, 1].map((l) => new THREE.SphereGeometry(0.0085, 12, 10).translate(testa.x - tt.x * 0.012 - tt.z * l * 0.024, testa.y + 0.022, testa.z - tt.z * 0.012 + tt.x * l * 0.024));
  for (const g of occhi) g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(g.getAttribute("position").count * 2), 2));
  const pelle = (extra: string) => `float n = fbm(vec2(o.x * 26. + s * 9., o.z * 26.) + o.y * 20.), v = t.y; col = ${scampo ? "mix(C(232., 122., 74.), C(250., 186., 140.), n)" : "mix(C(214., 84., 48.), C(240., 150., 106.), n)"}; col = mix(col, ${scampo ? "C(206., 84., 44.)" : "C(170., 52., 30.)"}, smoothstep(.62, .82, fbm(vec2(o.x * 14., o.z * 14.) + s * 7.)) * .5); ${extra} h += n * .0030; ru = mix(.12, .34, n);`;
  return [
    { g: [corpo], m: cibo({ roughness: 0.2, luce: 0.13, glsl: pelle(`float c = max(0., (v - .30) / .70), seg = fract(c * ${N}.); float banda = step(.30, v) * smoothstep(.0, .16, seg) * smoothstep(.55, .25, seg); col = mix(col, C(252., 206., 172.), banda * .62); col = mix(col, C(176., 40., 18.), smoothstep(.12, .0, v) * .7 + step(.30, v) * smoothstep(.10, .0, seg) * .6); h = step(.30, v) * smoothstep(.0, .08, seg) * .004;`) }) },
    { g: [mergeGeometries([...pezzi, ...sottili, rostro])], m: cibo({ roughness: 0.22, luce: 0.15, glsl: pelle("col = mix(col, C(178., 36., 18.), smoothstep(.6, 1., t.y) * .5);") }) },
    { g: [mergeGeometries(occhi)], m: cibo({ roughness: 0.08, luce: 0, glsl: "col = C(10., 8., 10.); ru = .06;" }) },
  ].map((p) => ({ ...p, g: p.g.map((g) => { g.scale(L / 0.42, L / 0.42, L / 0.42); return g; }) }));
}
/** Fette di pesce affumicato: sottili, translucide, adagiate a pieghe */
function affumicato(colori: [V3, V3, V3], semi: number[]): Pezzo {
  const c = (v: V3) => `C(${v.map((x) => x.toFixed(1)).join(", ")})`;
  return {
    g: semi.map((k) => { const n = rumore(k * 7), m = rumore(k * 13 + 2); return lamina((a) => 0.17 * (1 + n(Math.cos(a) * 1.3, Math.sin(a) * 1.3) * 0.75 + n(Math.cos(a) * 4, Math.sin(a) * 4, 7) * 0.12), 0.005, (x, z) => m(x * 7, z * 7) * 0.085 + Math.sin(x * 16 + k) * 0.016 - (x * x + z * z) * 0.7, { nu: 64, sx: 1.3, sz: 0.82 }); }),
    m: cibo({ roughness: 0.2, luce: 0.24, doppia: true, glsl: `
      vec2 q = o.xz * 6. + s * 7.; float f = fbm(vec2(q.x * .7 + q.y * .4, q.y * 1.7 - q.x * .5)), n = fbm(q * 3.4), ven = smoothstep(.80, 1., 1. - abs(fbm(vec2(q.x * .9 + q.y * .5, q.y * 3.4 - q.x)) * 2. - 1.));
      col = mix(${c(colori[0])}, ${c(colori[1])}, smoothstep(.25, .75, f)); col = mix(col, ${c(colori[2])}, ven * .38 + smoothstep(.70, 1., t.y) * .75 * n);
      float bot = smoothstep(.52, .74, fbm(o.xz * 8. + s * 3.)) * smoothstep(.50, .80, vn(o.xz * 170.) * .6 + vn(o.xz * 95. + 4.) * .5); col = mix(col, C(224., 146., 34.), bot);
      h = ven * .0016 + n * .0024 + bot * .0030; ru = mix(mix(.10, .30, n), .6, bot);` }),
  };
}
export const tonno = () => affumicato([[126, 48, 48], [172, 88, 76], [218, 166, 136]], [1, 2, 3]);
export const spada = () => affumicato([[236, 214, 180], [216, 184, 146], [190, 128, 100]], [4, 5, 6]);
/** Anelli di calamaro */
export function calamari(): Pezzo {
  return {
    g: [1, 2].map((k) => { const n = rumore(k * 31); return trama(40, 14, (u, v) => { const a = -u * TAU, b = v * TAU, r = 0.050 * (1 + n(Math.cos(a) * 1.4, Math.sin(a) * 1.4) * 0.35); return [Math.cos(a) * (r + Math.cos(b) * 0.013), Math.sin(b) * 0.021 + 0.018 + n(Math.cos(a) * 2, Math.sin(a) * 2, 4) * 0.012, Math.sin(a) * (r + Math.cos(b) * 0.013)]; }, true); }),
    m: cibo({ roughness: 0.2, luce: 0.18, glsl: "float n = vn3(o * 50. + s * 9.); col = mix(C(252., 240., 226.), C(240., 208., 186.), n); col = mix(col, C(214., 122., 104.), smoothstep(.72, .95, n) * .5); h = n * .003; ru = .12 + n * .2;" }),
  };
}

/** Capesante scottate: la noce dorata sopra e sotto, col suo corallo */
export function capesante(): Pezzo[] {
  const on = rumore(51), pot = (v: number, e: number) => Math.sign(v) * Math.abs(v) ** e;
  const noce = trama(48, 26, (u, v) => { const a = u * TAU, f = v * Math.PI, r = pot(Math.sin(f), 0.42) * 0.094 * (1 + on(Math.cos(a) * 1.4, Math.sin(a) * 1.4) * 0.12); return [Math.cos(a) * r, pot(Math.cos(f), 0.62) * 0.026 + 0.022 + on(Math.cos(a) * r * 18, Math.sin(a) * r * 18, 3) * 0.004, Math.sin(a) * r]; }, true);
  const corallo = trama(30, 18, (u, v) => { const a = u * TAU, f = v * Math.PI, sf = Math.sin(f), g = Math.cos(f) * 1.25 + 0.5, k = 1 - 0.35 * Math.cos(f); return [Math.cos(g) * 0.112 + Math.cos(a) * sf * 0.024 * k * Math.cos(g), 0.022 + Math.sin(a) * sf * 0.020 * k, Math.sin(g) * 0.112 + Math.cos(a) * sf * 0.024 * k * Math.sin(g)]; }, true);
  return [
    { g: [noce], m: cibo({ roughness: 0.3, luce: 0.16, fine: true, glsl: `
      float R = length(o.xz) / .094, a = atan(o.z, o.x), n = fbm(o.xz * 34. + s * 9.), fib = vn(vec2(a * 26., o.y * 30.)) * .6 + vn(vec2(a * 60., o.y * 60.)) * .4, cima = smoothstep(.032, .043, o.y + (n - .5) * .010);
      vec3 cr = mix(C(236., 176., 96.), C(186., 104., 40.), smoothstep(.30, .72, n + R * .22)); cr = mix(cr, C(112., 56., 22.), smoothstep(.62, .86, n * .7 + R * .32)); cr = mix(cr, C(250., 224., 172.), smoothstep(.60, .32, n) * .55);
      col = mix(mix(C(250., 236., 206.), C(240., 216., 176.), fib * .6), cr, cima); h = cima * n * .0034 + (1. - cima) * fib * .0007; ru = mix(.24, .40, n * cima);` }) },
    { g: [corallo], m: cibo({ roughness: 0.2, luce: 0.14, glsl: "float n = fbm(o.xz * 46. + o.y * 30.); col = mix(C(240., 122., 48.), C(206., 72., 26.), n); h = n * .003; ru = .14 + n * .2;" }) },
  ];
}
/** Gamberetti sgusciati, arricciati */
export function gamberetti(): Pezzo {
  return {
    g: [1, 2].map((k) => { const giro = 3.5 + k * 0.45, R = 0.046; return trama(18, 46, (u, v) => {
      const a = 0.4 + v * giro, b = -u * TAU, seg = (v * 6) % 1, g = 0.0245 * (v < 0.08 ? Math.sqrt(v / 0.08) : 1) * (1 - 0.62 * v ** 1.4) * (1 + 0.10 * (1 - seg) ** 2) * (v > 0.985 ? 0.2 : 1), q = v > 0.90 ? 1 + (v - 0.9) * 7 : 1, r = R * (1 + 0.16 * v);
      return [Math.cos(a) * (r + Math.cos(b) * g * q), 0.024 + Math.sin(b) * g / q + 0.008 * Math.sin(v * 4 + k), Math.sin(a) * (r + Math.cos(b) * g * q)];
    }, true); }),
    m: cibo({ roughness: 0.2, luce: 0.18, glsl: `float n = vn3(o * 60. + s * 9.), seg = fract(t.y * 6.), b = smoothstep(.0, .22, seg) * smoothstep(.75, .35, seg), dorso = .5 + .5 * cos(t.x * 6.2831853);
      col = mix(C(250., 226., 206.), C(242., 156., 118.), b * (.45 + .55 * dorso)); col = mix(col, C(224., 92., 52.), b * dorso * smoothstep(.35, .8, n) * .7 + smoothstep(.88, .96, t.y) * .7); h = smoothstep(.0, .1, seg) * .002 + n * .0014; ru = .10 + n * .18;` }),
  };
}
/** Asparagi di mare, la salicornia: rametti verdi a nodi */
export function asparagiDiMare(): Pezzo {
  const Y = new THREE.Vector3(0, 1, 0);
  const ramo = (p: V3[], g: number, nodi: number) => { const c = new THREE.CatmullRomCurve3(p.map((q) => new THREE.Vector3(...q))), P = new THREE.Vector3(), T = new THREE.Vector3(), S = new THREE.Vector3(), N = new THREE.Vector3(); return trama(9, nodi * 7, (u, v) => {
    c.getPoint(v, P); c.getTangent(v, T); S.crossVectors(T, Y).normalize(); N.crossVectors(S, T); const a = -u * TAU, q = (v * nodi) % 1, r = g * (0.74 + 0.34 * Math.sin(q * Math.PI) ** 0.7) * Math.min(1, (1 - v) * 9 + 0.1) ** 0.5;
    return [P.x + (S.x * Math.cos(a) + N.x * Math.sin(a)) * r, P.y + (S.y * Math.cos(a) + N.y * Math.sin(a)) * r, P.z + (S.z * Math.cos(a) + N.z * Math.sin(a)) * r]; }, true); };
  return {
    g: [1, 2, 3].map((k) => { const rnd = caso(k * 41), pezzi = [ramo([[-0.17, 0.014, 0], [-0.05, 0.030, 0.02 * (k - 2)], [0.07, 0.034, -0.015], [0.18, 0.026, 0.03 * (k - 2)]], 0.0125, 9)];
      for (let i = 0; i < 6; i++) { const x = lerp(-0.10, 0.09, i / 5), l = i % 2 ? 1 : -1, L = lerp(0.07, 0.115, rnd()), y = 0.030; pezzi.push(ramo([[x, y, 0], [x + L * 0.45, y + 0.016 * rnd(), l * L * 0.42], [x + L * 0.95, y + 0.022 * rnd(), l * L * 0.62]], 0.0098, 5)); }
      return mergeGeometries(pezzi); }),
    m: cibo({ roughness: 0.3, luce: 0.10, glsl: "float n = vn3(o * 40. + s * 9.), f = vn3(o * 110.); col = mix(C(70., 108., 30.), C(150., 176., 74.), n * .8 + f * .2); col = mix(col, C(206., 206., 126.), smoothstep(.70, .95, f) * .4); col = mix(col, C(88., 62., 26.), smoothstep(.70, .92, n + s * .10) * .55); h = f * .0014; ru = mix(.14, .36, n);" }),
  };
}
/** Bottarga grattugiata: a manciate attorno ai centri, dove cade cade */
export function grattugia(sotto: THREE.Object3D[], centri: number[][], quanti: number, rnd: () => number, largo = 0.13, grande = 1) {
  const punti = Array.from({ length: quanti }, (_, i): [number, number] => { const [x, z] = centri[i % centri.length], a = rnd() * TAU, d = largo * Math.abs(rnd() + rnd() - 1) * 1.5; return [x + Math.cos(a) * d, z + Math.sin(a) * d]; }), grani: { p: V3; r: V3; s: number }[] = [];
  sopra(sotto, punti).forEach((y, i) => { if (y !== undefined) grani.push({ p: [punti[i][0], y + 0.002, punti[i][1]], r: [rnd() * 6, rnd() * 6, 0], s: lerp(0.0028, 0.0072, rnd() ** 2) * grande }); });
  return { posti: grani, mesh: semina(sasso(3, 0.6, 1), cibo({ roughness: 0.55, luce: 0.12, glsl: "col = mix(C(226., 148., 30.), C(240., 184., 74.), s); ru = .5;" }), grani) };
}
