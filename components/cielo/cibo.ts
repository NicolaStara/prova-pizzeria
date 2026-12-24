import * as THREE from "three";
import { RUMORE, TAU, caso, lerp, piccolo, type V3 } from "./kit";

/* ── Ingredienti: forme e pelle. Le misure sono quelle della pizza, raggio 1 = circa 16 cm ── */

type Pelle = {
  /** corpo di: void pelle(vec3 o, vec2 t, float s, inout vec3 col, inout float ru, inout float h) — o punto, t uv, s seme del pezzo, h rilievo */
  glsl: string; color?: THREE.ColorRepresentation; roughness?: number; luce?: number; doppia?: boolean; vernice?: boolean;
  /** ha dei buchi: nella pelle si scrive anche cA, da 0 (vuoto) a 1 */ rete?: boolean;
  /** valori che cambiano da fuori, dichiarati anche nel glsl */ valori?: Record<string, { value: number }>;
  /** rilievo calcolato con cura: costa il triplo, solo dove si guarda da vicino */ fine?: boolean;
};
let serie = 0;
/** Materiale da mangiare: colore, lucido e rilievo scritti punto per punto, più un po' di luce che attraversa */
export function cibo(p: Pelle) {
  const m = new THREE.MeshStandardMaterial({ color: p.color ?? 0xffffff, roughness: p.roughness ?? 0.4, side: p.doppia ? THREE.DoubleSide : THREE.FrontSide, vertexColors: p.vernice ?? false });
  m.alphaToCoverage = p.rete ?? false;
  const id = `cibo ${serie++}`;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, p.valori);
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vO; varying vec2 vT2; varying float vS; varying float vY;")
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        vO = position; vT2 = uv; vS = 0.; vY = 9.;
        #ifdef USE_INSTANCING
          vS = fract(dot(instanceMatrix[3].xyz, vec3(7.13, 3.71, 11.9))); vY = (instanceMatrix * vec4(position, 1.)).y;
        #endif`);
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vO; varying vec2 vT2; varying float vS; varying float vY;\n${RUMORE}
        vec3 C(float r, float g, float b){ return pow(vec3(r, g, b) / 255., vec3(2.2)); }
        float cA = 1.; ${Object.keys(p.valori ?? {}).map((k) => `uniform float ${k};`).join(" ")}
        void pelle(vec3 o, vec2 t, float s, inout vec3 col, inout float ru, inout float h){ ${p.glsl} }`)
      .replace("#include <color_fragment>", `#include <color_fragment>\n float cRu = roughness, cH = 0.; pelle(vO, vT2, vS, diffuseColor.rgb, cRu, cH); diffuseColor.rgb *= mix(vec3(.58, .44, .36), vec3(1.), max(smoothstep(.022, .070, vY), smoothstep(-.02, -.06, vY))); /* in basso, contro la pizza, arriva meno luce; più giù è in volo, non appoggiato */${p.rete ? ' diffuseColor.a = cA; if (cA < .02) discard;' : ''}`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = clamp(cRu, .05, 1.);")
      .replace("#include <normal_fragment_maps>", `
        { ${p.fine ? `vec3 cx = vec3(0.); float rx = 0., hx = 0., hy = 0.;
          pelle(vO + dFdx(vO), vT2 + dFdx(vT2), vS, cx, rx, hx); pelle(vO + dFdy(vO), vT2 + dFdy(vT2), vS, cx, rx, hy); vec2 dH = vec2(hx - cH, hy - cH);` : 'vec2 dH = vec2(dFdx(cH), dFdy(cH));'} vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
          vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1) * faceDirection;
          normal = normalize(abs(det) * normal - sign(det) * (dH.x * r1 + dH.y * r2)); }`)
      .replace("#include <emissivemap_fragment>", `totalEmissiveRadiance += diffuseColor.rgb * vec3(1., .62, .38) * ${p.valori?.uLuce ? "uLuce" : (p.luce ?? 0.06).toFixed(3)};`);
  };
  m.customProgramCacheKey = () => id;
  return m;
}

/** Superficie da una funzione (u, v) → punto. Sul telefono la maglia è più larga, se non è fissa */
export function trama(nu: number, nv: number, f: (u: number, v: number) => V3, chiusa = false, fissa = false) {
  if (!fissa && piccolo()) { if (nu > 12) nu = Math.round(nu * 0.72); if (nv > 12) nv = Math.round(nv * 0.72); }
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    pos.push(...f(i / nu, j / nv)); uv.push(i / nu, j / nv);
    if (i < nu && j < nv) { const p = j * (nu + 1) + i, q = p + nu + 1; idx.push(p, p + 1, q, p + 1, q + 1, q); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  if (chiusa) { // la cucitura del giro non si deve vedere
    const n = g.getAttribute("normal") as THREE.BufferAttribute;
    for (let j = 0; j <= nv; j++) {
      const a = j * (nu + 1), b = a + nu, v = new THREE.Vector3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize();
      n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z);
    }
  }
  return g;
}

/* ── Pomodorino tagliato a metà ── */
export function pomodorino() {
  const r = 0.082;
  const buccia = trama(40, 14, (u, v) => { // calotta: il taglio guarda in alto
    const a = u * TAU, b = (v * Math.PI) / 2, k = Math.cos(b) ** 0.92, grinza = 1 + 0.018 * Math.sin(a * 5 + 1) * Math.cos(b);
    return [Math.cos(a) * k * r * grinza, -Math.sin(b) * r * 0.86, Math.sin(a) * k * r * grinza];
  }, true);
  const taglio = trama(40, 12, (u, v) => {
    const a = u * TAU, q = 1 - v, grinza = 1 + 0.018 * Math.sin(a * 5 + 1);
    return [Math.cos(a) * q * r * grinza, 0.004 * Math.sin(Math.min(1, v * 3.5) * Math.PI) - 0.012 * (1 - q) ** 2 + (q > 0.97 ? 0 : 0.002), Math.sin(-a) * q * r * grinza];
  }, true);
  const mBuccia = cibo({ roughness: 0.2, luce: 0.09, glsl: `
    float n = vn3(o * 60. + s * 9.); col = mix(C(186., 34., 6.), C(224., 84., 14.), smoothstep(.3, .9, n) * .6 + smoothstep(-.06, .0, o.y) * .3);
    float b = smoothstep(.62, .8, vn3(o * 34. + s * 31.)); col = mix(col, C(70., 18., 8.), b * .55);
    h = vn3(o * vec3(46., 120., 46.) + s * 5.) * .0035; ru = mix(.16, .34, n);` });
  const mTaglio = cibo({ roughness: 0.25, luce: 0.1, glsl: `
    float R = length(o.xz) / ${r}, a = atan(o.z, o.x) + s * 6.28;
    float setti = abs(sin(a * 1.5)) , gelo = smoothstep(.80, .70, R) * smoothstep(.16, .30, R) * smoothstep(.16, .34, setti);
    float n = fbm(o.xz * 70. + s * 7.);
    vec3 polpa = mix(C(214., 58., 26.), C(238., 116., 58.), smoothstep(.3, .8, n)); polpa = mix(polpa, C(190., 30., 14.), smoothstep(.86, 1., R));
    vec3 gel = mix(C(196., 44., 12.), C(222., 96., 22.), n);
    vec2 g = vec2(a * 1.75, R * 3.4 + a), c = celle(g); float seme = smoothstep(.27, .17, c.x) * step(.3, c.y) * smoothstep(.2, .7, gelo);
    col = mix(mix(polpa, gel, gelo), C(240., 206., 128.), seme * .8);
    float arso = smoothstep(.55, .85, fbm(o.xz * 32. + s * 23.)); col = mix(col, C(112., 32., 10.), arso * .5 * smoothstep(.55, 1., R));
    h = -gelo * .004 + seme * .003 + n * .0022; ru = mix(.34, .09, gelo * (1. - seme));` });
  return { buccia, taglio, mBuccia, mTaglio, r };
}

/* ── Basilico: lamina bombata fra le nervature ── */
export function basilico(seme = 1) {
  const rnd = caso(seme * 71), piega = lerp(0.25, 0.55, rnd()), torce = (rnd() - 0.5) * 0.5, L = 0.3;
  const g = trama(28, 40, (u, v) => {
    const x = u * 2 - 1, w = 0.34 * Math.sin(Math.PI * Math.min(1, v * 0.985 + 0.015) ** 0.72) ** 0.8 * (1 - 0.25 * v);
    const nerv = Math.sin((v - Math.abs(x) * 0.16) * Math.PI * 7) ** 2, gonfia = nerv * (1 - Math.abs(x) ** 3) * Math.min(1, Math.abs(x) * 3) * 0.03 * Math.sin(Math.PI * v);
    const onda = 0.02 * Math.sin(v * 9 + x * 2 + seme) * Math.abs(x);
    const y = -piega * w * x * x * 0.9 + gonfia + onda + 0.10 * Math.sin(v * Math.PI) - 0.10 * v * v + torce * x * w * (v - 0.4);
    return [x * w * L * 1.05, y * L, (v - 0.5) * L];
  });
  const m = cibo({ roughness: 0.42, luce: 0.05, doppia: true, glsl: `
    float x = abs(t.x * 2. - 1.), v = t.y;
    float cent = smoothstep(.055, .01, x), f = abs(fract((v - x * .16) * 7.) - .0); f = min(f, 1. - f);
    float nerv = max(cent, smoothstep(.055, .0, f) * smoothstep(1., .5, x) * .7);
    float n = fbm(t * vec2(9., 16.) + s * 13.);
    col = mix(C(44., 96., 24.), C(104., 156., 48.), n * .75 + .1); col = mix(col, C(136., 170., 84.), nerv * .55);
    float appassito = smoothstep(.62, .85, fbm(t * vec2(4., 6.) + s * 41.) + smoothstep(.7, 1., x) * .22); col = mix(col, C(44., 40., 14.), appassito * .7);
    if (!gl_FrontFacing) col = mix(col, C(128., 154., 96.), .5);
    h = n * .0030; ru = mix(.30, .48, n);` });
  return { g, m };
}
