import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { cibo, trama } from "./cibo";
import { FONDO } from "./finale";
import { RUMORE, TAU, caso } from "./kit";

/* ── La Bufalina prima del forno, come un pianeta ──
   L'impasto sta al centro; attorno un anello di sugo liquido, uno di farina, e gli ingredienti interi, lavati, in orbita */

const SUGO = `float n = fbm(vec2(o.x * 4. + o.z * 3., o.y * 4. - o.z * 3.)), f = vn3(o * vec3(26., 26., 40.)), g = vn3(o * vec3(60., 60., 90.)), polpa = smoothstep(.56, .78, vn3(o * 15. + 4.));
  col = mix(C(128., 12., 4.), C(196., 34., 8.), smoothstep(.2, .8, n)); col = mix(col, C(214., 74., 22.), polpa * .5); col = mix(col, C(92., 10., 4.), smoothstep(.66, .84, g) * .5); h = f * .0075 + polpa * .0070 + g * .0022; ru = mix(.07, .26, n * .6 + g * .4);`;
/** gocce d'acqua sulla buccia: bombate, lucide, una sì e una no */
const GOCCE = (fitte: string, alte: string, lucide = ".05") => `{ vec2 c = celle(t * ${fitte}); float R = .14 + .20 * fract(c.y * 7.3), g = c.y > .42 ? sqrt(max(0., 1. - c.x * c.x / (R * R))) : 0.; h += g * ${alte}; ru = mix(ru, ${lucide}, step(.02, g)); col *= 1. - .22 * step(.02, g) * (1. - g); }`;

/** Il nastro di sugo. Ogni punto è (quanto avanti, giro della sezione): la forma la fa la scheda video.
    uH: 0 gira in orbita, 1 è sceso tutto sulla pasta, un capo dietro l'altro come una fune che si svolge */
const NASTRO = /* glsl */ `uniform float uG, uH, uVia, uArrivo, uForza; ${RUMORE}
  vec3 nastro(vec2 st){
    float w = st.x + uH * 2., x = clamp((w - 1.) / .75, 0., 1.), x2 = x * x * (3. - 2. * x), a = w * 6.2831853 + uVia, a0 = st.x * 6.2831853;
    vec3 q = vec3(cos(a0), sin(a0), 0.);
    float n1 = vn3(q * 2.3 + vec3(0., 0., uG * .16)), n2 = vn3(q * 3.7 + vec3(7., 3., uG * .21)), n3 = vn3(q * 1.5 + vec3(3., 9., uG * .12));
    float capi = mix(1., smoothstep(0., .12, st.x) * smoothstep(1., .90, st.x), smoothstep(0., .05, uH)), viva = capi * (1. - smoothstep(.84, 1., x));
    float r = mix(1.44 + (n3 - .5) * .24, uArrivo, x2), y = mix((n1 - .5) * .34, .05, x2) + sin(x * 3.1416) * .46;
    float f = a0 + 2.2 * sin(a0 + 1.3) + (n2 - .5) * 2.4, c = cos(st.y), s = sin(st.y), b = abs(c), lato = c > 0. ? 11. : 0.;
    float dita = vn3(q * 9.5 + vec3(lato, 5. - lato, uG * .26)), lunga = vn3(q * 3.1 + vec3(9., lato, uG * .15)); dita = smoothstep(.52, .84, dita) * smoothstep(.15, .85, lunga);
    /* un velo di liquido: sottile in mezzo, gonfio sui bordi, e dai bordi partono lingue con la punta tonda */ c = sign(c) * pow(b, .72);
    float A = (.060 + .17 * n2) * mix(1., .42, x2) + dita * (.25 + uForza * .10) * smoothstep(.35, .95, b) * (1. - x2), B = .022 + smoothstep(.25, .80, b) * (.030 + .045 * n1 + .055 * dita) + .030 * x2;
    vec3 er = vec3(cos(a), 0., sin(a)), e1 = er * cos(f) + vec3(0., sin(f), 0.), e2 = -er * sin(f) + vec3(0., cos(f), 0.);
    return er * r + vec3(0., y, 0.) + (e1 * A * c + e2 * B * s) * viva;
  }`;
export function anelloDiSugo(piccolo: boolean) {
  const nS = piccolo ? 380 : 680, nT = piccolo ? 18 : 28, st = new Float32Array((nS + 1) * (nT + 1) * 3), uv = new Float32Array((nS + 1) * (nT + 1) * 2), idx: number[] = [];
  for (let i = 0, k = 0; i <= nS; i++) for (let j = 0; j <= nT; j++, k++) {
    st.set([i / nS, (j / nT) * TAU, 0], k * 3); uv.set([i / nS, j / nT], k * 2);
    if (i < nS && j < nT) { const q = k + nT + 1; idx.push(k, k + 1, q, k + 1, q + 1, q); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(st, 3)); g.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(st.length), 3)); g.setIndex(idx);
  const u = { uG: { value: 0 }, uH: { value: 0 }, uVia: { value: 0 }, uArrivo: { value: 0.1 }, uForza: { value: 0 } };
  const m = cibo({ roughness: 0.14, luce: 0.10, fine: true, glsl: SUGO }), base = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    base.call(m, sh, r); Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>\n${NASTRO}`)
      .replace("#include <beginnormal_vertex>", "vec3 qui = nastro(position.xy), objectNormal = normalize(cross(nastro(position.xy + vec2(0., .06)) - qui, nastro(position.xy + vec2(.0011, 0.)) - qui) + vec3(0., 1e-9, 0.));")
      .replace("vO = position;", "transformed = qui; vO = vec3(cos(position.x * 6.2831853) * 1.4, sin(position.x * 6.2831853) * 1.4, position.y * .07);"); // la polpa viaggia col liquido
  };
  const ombra = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
  ombra.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, u); sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>\n${NASTRO}`).replace("#include <begin_vertex>", "vec3 transformed = nastro(position.xy);"); };
  ombra.customProgramCacheKey = () => "nastro di sugo";
  const mesh = new THREE.Mesh(g, m); mesh.customDepthMaterial = ombra; mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
  return { mesh, u };
}
/** goccia di sugo */
export const goccia = (): [THREE.BufferGeometry, THREE.Material] => [new THREE.SphereGeometry(1, 20, 14), cibo({ roughness: 0.12, luce: 0.10, glsl: `o *= .12; ${SUGO}` })];

/** L'anello di farina: granelli veri, con i vuoti e le fasce degli anelli di un pianeta; i più vicini corrono di più */
export function anelloDiFarina(n: number, obiettivo: Record<string, THREE.IUniform>) {
  const rnd = caso(77), pos = new Float32Array(n * 3), k = new Float32Array(n * 3);
  for (let i = 0; i < n; ) {
    const r = 1.22 + rnd() * 1.75, fascia = 0.5 + 0.5 * Math.sin(r * 23 + Math.sin(r * 7) * 2), vuoto = Math.abs(r - 2.02) < 0.07 || Math.abs(r - 2.56) < 0.035;
    if (rnd() > (0.10 + 0.90 * fascia ** 1.8) * (vuoto ? 0.04 : 1) * (1.15 - (r - 1.22) * 0.42)) continue;
    const alto = rnd() < 0.90 ? 0.020 : 0.15;
    pos.set([r, rnd() * TAU, (rnd() + rnd() + rnd() - 1.5) * alto], i * 3); k.set([0.0030 + 0.0090 * rnd() ** 6, rnd(), rnd() * TAU], i * 3); i++;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("k", new THREE.BufferAttribute(k, 3));
  const u = { ...obiettivo, uG: { value: 0 }, uA: { value: 1 }, uTela: { value: new THREE.Vector2(1, 1) }, uSole: { value: new THREE.Vector3(0, 0, -1) } };
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec3 k; uniform float uG, uA; uniform vec2 uTela, uFuoco; uniform vec3 uSole; varying vec4 vC; varying float vZ;
      void main(){ float via = 1. - uA, r = position.x * (1. + via * .55 * k.y), a = position.y + uG * pow(1.5 / position.x, 1.5); vec3 p = vec3(cos(a) * r, position.z + via * via * (k.y - .2) * 1.6, sin(a) * r);
        vec4 w = modelMatrix * vec4(p, 1.), q = viewMatrix * w; vZ = -q.z;
        float contro = pow(max(dot(normalize(w.xyz - cameraPosition), uSole), 0.), 3.), luce = .20 + .55 * contro + 1.5 * pow(max(sin(k.z + uG * (2. + k.y * 4.)), 0.), 20.); /* luccicano quando si girano */
        float grande = max(uTela.y * 2.166 * k.x / vZ, 1.3), f = (vZ - uFuoco.x) / vZ, sfoca = min(max(abs(f) - .035, 0.) * uFuoco.y, .02) * uTela.y * 1.3, s = grande + sfoca; /* fuori fuoco il granello diventa un dischetto, più largo e più pallido */
        vC = vec4(mix(vec3(.86, .68, .44), vec3(1., .94, .82), k.y), min(luce * pow(grande / s, 1.45), 1.) * smoothstep(0., .12, uA - k.y * .9)); gl_Position = projectionMatrix * q; gl_PointSize = s + 1.; }`,
    fragmentShader: `varying vec4 vC; varying float vZ; uniform vec2 uTela; ${FONDO}
      void main(){ float r = length(gl_PointCoord - .5) * 2.; if (r > 1. || dist(gl_FragCoord.xy / uTela) < vZ - .02) discard; gl_FragColor = vec4(vC.rgb * vC.a * smoothstep(1., .55, r), 1.); }` }));
  m.frustumCulled = false; m.layers.set(2);
  return { mesh: m, u };
}

/** Ciliegino intero, appena lavato, col suo picciolo. Stessa misura delle metà che finiscono sulla pizza */
export function ciliegino(r: number): [THREE.BufferGeometry, THREE.Material][] {
  const buccia = trama(56, 36, (u, v) => { // fossetta in alto, appena costoluto
    const a = u * TAU, f = v * Math.PI, s = Math.sin(f), fossa = Math.exp(-((f / 0.36) ** 2)) * 0.20, k = 1 + 0.012 * Math.sin(a * 5) * (1 - v);
    return [Math.cos(a) * s * r * k, (Math.cos(f) - fossa) * r * 0.88, Math.sin(a) * s * r * k];
  }, true);
  const foglie = Array.from({ length: 5 }, (_, i) => trama(6, 10, (u, v) => { // sepali: escono dalla fossetta e si arricciano
    const a = (i / 5) * TAU + 0.3 * Math.sin(i * 4), d = v * r * 0.95, w = (u - 0.5) * r * 0.30 * Math.sin(Math.PI * Math.min(1, v * 0.9 + 0.12)) ** 0.8, y = r * (0.72 + 0.10 * Math.sin(v * 3) + 0.34 * v ** 3 * (0.5 + 0.5 * Math.sin(i * 2.4))) + Math.abs(u - 0.5) * r * 0.06;
    return [Math.cos(a) * d - Math.sin(a) * w, y, Math.sin(a) * d + Math.cos(a) * w];
  }));
  const gambo = trama(8, 8, (u, v) => { const a = -u * TAU, q = r * (0.055 + 0.03 * Math.abs(v - 0.5)); return [Math.cos(a) * q + v * v * r * 0.22, r * (0.68 + v * 0.62), Math.sin(a) * q]; }, true);
  return [
    [buccia, cibo({ roughness: 0.16, luce: 0.10, fine: true, glsl: `float n = vn3(o * 26. + s * 9.), p = vn3(o * 210. + s * 3.); col = mix(C(168., 10., 6.), C(214., 34., 10.), n); col = mix(col, C(226., 96., 26.), smoothstep(.045, .075, o.y) * .55); col *= .94 + .10 * p;
      h = 0.; ru = mix(.12, .20, n); ${GOCCE("vec2(19., 9.)", ".0085")}` })],
    [mergeGeometries([...foglie, gambo]), cibo({ roughness: 0.55, luce: 0.05, doppia: true, glsl: `float n = vn3(o * 60. + s * 9.); col = mix(C(46., 84., 22.), C(112., 142., 48.), n); h = n * .003; ru = .5;` })],
  ];
}

/** Mozzarella di bufala intera: porcellana bagnata, col nodo dove è stata mozzata a mano */
export function mozzarella(): [THREE.BufferGeometry, THREE.Material] {
  const g = trama(72, 48, (u, v) => {
    const a = u * TAU, f = v * Math.PI, s = Math.sin(f), nodo = Math.exp(-((f / 0.30) ** 2)), pieghe = Math.exp(-((f / 0.72) ** 2)) * 0.035 * Math.sin(a * 7 + f * 5), k = 1 + pieghe + 0.030 * Math.sin(a * 2 + 1) * s + 0.018 * Math.sin(a * 3 - f * 3) * s;
    return [Math.cos(a) * s * k, Math.cos(f) * 0.90 + nodo * 0.10, Math.sin(a) * s * k];
  }, true);
  return [g, cibo({ roughness: 0.2, luce: 0.16, fine: true, glsl: `float n = vn3(o * 2.2 + s * 9.), f = vn3(o * vec3(9., 22., 9.) + s * 4.) * .6 + vn3(o * 34.) * .4; col = mix(C(255., 251., 244.), C(246., 238., 222.), n * .8 + f * .2); h = f * .0042 + vn3(o * 5.) * .010; ru = mix(.12, .30, f); ${GOCCE("vec2(17., 8.)", ".006", ".20")}` })];
}
