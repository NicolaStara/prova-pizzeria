import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { cibo, trama } from "./cibo";
import { filo, rumore } from "./ingredienti";
import { TAU, lerp, type V3 } from "./kit";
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

/* ── Gambero rosso: corpo ad anelli lungo un arco, testa, coda a ventaglio, zampe e antenne ── */
export function gamberoni(): Pezzo[] {
  const N = 6, L = 0.42;
  const spina = (t: number): [number, number, number] => { const a = lerp(2.75, 0.35, t), R = 0.165; return [Math.cos(a) * R * 1.25, 0.045 + 0.012 * Math.sin(t * 3), Math.sin(a) * R - 0.08]; };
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
  const rostro = filo([[testa.x + tt.x * 0.05, testa.y + 0.035, testa.z + tt.z * 0.05], [testa.x - tt.x * 0.03, testa.y + 0.042, testa.z - tt.z * 0.03], [testa.x - tt.x * 0.10, testa.y + 0.058, testa.z - tt.z * 0.10]] as V3[], 0.007, 0.005, 10, 6);
  const occhi = [-1, 1].map((l) => new THREE.SphereGeometry(0.0085, 12, 10).translate(testa.x - tt.x * 0.012 - tt.z * l * 0.024, testa.y + 0.022, testa.z - tt.z * 0.012 + tt.x * l * 0.024));
  for (const g of occhi) g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(g.getAttribute("position").count * 2), 2));
  const pelle = (extra: string) => `float n = fbm(vec2(o.x * 26. + s * 9., o.z * 26.) + o.y * 20.), v = t.y; col = mix(C(214., 84., 48.), C(240., 150., 106.), n); col = mix(col, C(170., 52., 30.), smoothstep(.62, .82, fbm(vec2(o.x * 14., o.z * 14.) + s * 7.)) * .5); ${extra} h += n * .0030; ru = mix(.12, .34, n);`;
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
