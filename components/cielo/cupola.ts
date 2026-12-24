import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { cibo, trama } from "./cibo";
import { semina, type Posto } from "./ingredienti";
import { RUMORE, TAU, caso, lerp } from "./kit";

/* ── Il loro forno: cupola a mosaico sabbia, arco di mattoni rosso scuro, fuoco di legna ──
   Qui è un pianeta: una sfera intera, con la bocca che brucia. La bocca guarda +z, il piano è a y = 0 */
export const BOCCA = 1.42, FRONTE = 0.35;
const TESSERE = /* glsl */ `
  vec3 tessera(vec2 g, out float fuga, out float lucida){
    vec2 c = floor(g), f = fract(g) - .5; float k = h21(c), b = max(abs(f.x), abs(f.y)); fuga = smoothstep(.40, .46, b); lucida = k;
    vec3 t = k < .30 ? C(222., 200., 158.) : k < .52 ? C(201., 170., 118.) : k < .70 ? C(176., 138., 84.) : k < .86 ? C(236., 222., 188.) : C(142., 104., 60.);
    return mix(t * (.88 + .24 * h21(c + 9.)), C(214., 202., 180.), fuga); }`;
export function makeForno(piccolo: boolean, uLuce = { value: 0.05 }) {
  const g = new THREE.Group(), R = 3.1, zc = -R - 0.55, uT = { value: 0 }, uF = { value: 1 }, /* quanta luce prende la muratura da fuori */ uGiorno = { value: 1 };
  // la funzione delle tessere sta fuori dalla pelle: si aggancia in testa al materiale
  const mosaico = (piega: string) => {
    const m = cibo({ roughness: 0.3, valori: { uLuce, uGiorno }, fine: true, glsl: `vec2 g; ${piega} float fu, lu; col = tessera(g, fu, lu); h = -fu * .010 + (lu - .5) * .003; ru = mix(.40 + lu * .20, .85, fu); col *= uGiorno;` }), base = m.onBeforeCompile;
    m.onBeforeCompile = (sh, r) => { base.call(m, sh, r); sh.fragmentShader = sh.fragmentShader.replace("float cA = 1.;", `${TESSERE}\nfloat cA = 1.;`); };
    return m;
  };
  const sfera = new THREE.Mesh(new THREE.SphereGeometry(R, 96, 64), mosaico(`if (o.z > 0. && o.y > -.10 && length(o.xy) < ${(BOCCA + 0.2).toFixed(2)}) discard; vec3 d = normalize(o); float la = asin(clamp(d.y, -1., 1.)), rig = floor(la * 21.); float col0 = floor(cos((rig + .5) / 21.) * 132.); g = vec2((atan(d.x, d.z) / 6.2831853 + .5) * max(col0, 4.), la * 21.);`));
  sfera.position.set(0, 0, zc);
  // il fronte: un arco di mattoni profondo, che entra nella cupola; sotto, la malta
  const MALTA = new THREE.MeshStandardMaterial({ color: 0x8d7a62, roughness: 0.95 });
  g.add(sfera, new THREE.Mesh(trama(72, 2, (u, v) => { const a = Math.PI * u; return [Math.cos(a) * (BOCCA + 0.385), Math.sin(a) * (BOCCA + 0.385), lerp(-1.5, FRONTE, v)]; }), MALTA));
  // mattoni a cuneo
  const N = 17, posti: Posto[] = [], rnd = caso(12), RM = BOCCA + 0.21;
  for (let i = 0; i < N; i++) { const a = (Math.PI * (i + 0.5)) / N; posti.push({ p: [Math.cos(a) * RM, Math.sin(a) * RM, FRONTE - 0.70 + (rnd() - 0.5) * 0.03], r: [0, 0, a + (rnd() - 0.5) * 0.02] }); }
  const lm = (Math.PI * RM) / N, matt = new THREE.BoxGeometry(0.40, lm * 0.93, 1.56, 6, 4, 14), pm = matt.getAttribute("position") as THREE.BufferAttribute;
  for (let i = 0; i < pm.count; i++) { // cuneo, spigoli smussati
    const x = pm.getX(i), y = pm.getY(i), z = pm.getZ(i), k = 1 + (x / RM) * 0.9, b = (v: number, m: number) => Math.max(0, Math.abs(v) - m + 0.03) / 0.03, sm = 1 - 0.018 * (b(x, 0.20) + b(y, lm * 0.45) + b(z, 0.78));
    pm.setXYZ(i, x * sm, y * k * sm, z * sm);
  }
  matt.computeVertexNormals();
  g.add(semina(matt, cibo({ roughness: 0.75, valori: { uLuce, uGiorno }, glsl: `
    float n = vn3(o * 11. + s * 30.), f = vn3(o * 46. + s * 9.); col = mix(C(122., 42., 32.), C(158., 66., 48.), n * .7 + s * .3); col = mix(col, C(70., 26., 24.), smoothstep(.6, .9, n) * .5); col = mix(col, C(52., 30., 28.), smoothstep(-.12, -.20, o.x) * .75); h = f * .010 + n * .008; ru = .62 + f * .25; col *= mix(.4, 1., uGiorno);` }), posti));
  const malta = new THREE.Mesh(trama(72, 1, (u, v) => { const a = Math.PI * u, r = lerp(BOCCA + 0.02, BOCCA + 0.42, v); return [Math.cos(a) * r, Math.sin(a) * r, FRONTE - 0.02]; }), MALTA); g.add(malta);
  // dentro: volta di mattoni refrattari accesa dal fuoco, piano di pietra
  const DENTRO = /* glsl */ `uniform float uT, uF; varying vec3 q; ${RUMORE}
    vec3 brace(vec3 p, vec2 m, vec2 passo){ vec2 g = m / passo; g.x += .5 * mod(floor(g.y), 2.); vec2 f = abs(fract(g) - .5); f += (vec2(vn(m * 14.), vn(m * 14. + 7.)) - .5) * .05; float fuga = smoothstep(.40, .49, max(f.x, f.y)), k = h21(floor(g)), k2 = h21(floor(g) + 5.);
      float dal = length(p - vec3(-1.05, .25, -2.5)), calore = exp(-dal * .98) * (.86 + .14 * vn(vec2(uT * 5., 1.)) + .08 * sin(uT * 11.)), n = vn3(p * 9.) * .5 + vn3(p * 31.) * .5;
      vec3 c = mix(vec3(.17, .055, .022), vec3(.58, .27, .11), k * .75 + n * .45 - .1) * (1. - fuga * .82) * (.72 + .5 * k2); c = mix(c, vec3(.035, .022, .016), smoothstep(.40, .80, fbm(p.xz * 1.1 + p.y * .7) + p.y * .16) * .75); /* fuliggine in alto */ c *= mix(.42, 1., smoothstep(-.06, .34, p.y) + step(p.y, -.05) * smoothstep(2.5, 1.4, length(p.xz - vec2(0., -2.45)))); return c * (calore * 9.0 * uF + .05) * vec3(1., .62, .34) + vec3(1., .32, .05) * calore * calore * .9 * uF; }`;
  const matDentro = (corpo: string, side: THREE.Side) => new THREE.ShaderMaterial({ uniforms: { uT, uF }, side, vertexShader: "varying vec3 q; void main(){ q = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader: `${DENTRO} void main(){ ${corpo} }` });
  const volta = new THREE.SphereGeometry(2.5, 56, 28, 0, TAU, 0, Math.PI / 2).scale(1, 0.78, 1).translate(0, -0.06, -2.45);
  g.add(new THREE.Mesh(volta, matDentro("vec3 p = q - vec3(0., 0., -2.45); gl_FragColor = vec4(brace(q, vec2(atan(p.x, p.z) * 2.5, q.y), vec2(.42, .19)), 1.);", THREE.BackSide)));
  const canna = trama(48, 6, (u, v) => { const a = Math.PI * u; return [Math.cos(a) * BOCCA, Math.sin(a) * BOCCA, lerp(-0.36, -1.5, v)]; });
  g.add(new THREE.Mesh(canna, matDentro("gl_FragColor = vec4(brace(q, vec2(atan(q.y, q.x) * 1.5, q.z), vec2(.30, .22)), 1.);", THREE.DoubleSide)));
  const piano = new THREE.Mesh(mergeGeometries([new THREE.PlaneGeometry(BOCCA * 2, 1.5).rotateX(-Math.PI / 2).translate(0, -0.055, FRONTE - 0.75), new THREE.CircleGeometry(2.48, 48).rotateX(-Math.PI / 2).translate(0, -0.056, -2.45)]), matDentro("gl_FragColor = vec4(brace(q, q.xz, vec2(.62, .62)) * .85, 1.);", THREE.FrontSide)); g.add(piano);
  // legna e fiamme, a sinistra come nei forni veri
  const ceppo = new THREE.CylinderGeometry(0.10, 0.12, 1.25, 14, 6), legna: Posto[] = [[-1.25, 0.06, -2.7, 0.3, 1.45], [-1.0, 0.08, -2.4, -0.5, 1.5], [-1.15, 0.24, -2.55, 0.9, 1.42], [-0.9, 0.05, -2.85, 1.3, 1.52]].map(([x, y, z, a, b]) => ({ p: [x, y, z], r: [0, a, b] }));
  g.add(semina(ceppo, cibo({ roughness: 0.95, glsl: `float n = fbm(vec2(t.x * 20., t.y * 5.) + s * 9.), b = smoothstep(.45, .8, vn3(o * 13. + s * 7.)); col = mix(C(58., 38., 26.), C(16., 10., 8.), n); col += vec3(1.5, .36, .04) * b * 1.6; h = n * .012;` }), legna));
  const uA = { value: 1 }, fiamme = new THREE.Group(), mF = (k: number) => new THREE.ShaderMaterial({
    uniforms: { uT, uA, uK: { value: k } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: "varying vec2 v; void main(){ v = uv; vec4 c = modelViewMatrix * vec4(0., 0., 0., 1.); vec3 s = vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), 1.); gl_Position = projectionMatrix * (c + vec4(position.x * s.x, position.y * s.y, 0., 0.)); }",
    fragmentShader: `varying vec2 v; uniform float uT, uK, uA; ${RUMORE}
      void main(){ vec2 p = vec2(v.x * 2. - 1., v.y); float t = uT * 1.5 + uK * 7.; p.x += (fbm(vec2(p.x * 1.3 + uK, p.y * 1.7 - t)) - .5) * (.25 + p.y * 1.1);
        float f = fbm(vec2(p.x * 2.6 + uK * 3., p.y * 1.9 - t * 1.35)), w = (1. - p.y) * .75 + .06, k = smoothstep(w, w * .15, abs(p.x)) * smoothstep(1., .25, p.y) * smoothstep(-.02, .08, p.y); k *= smoothstep(.20, .78, f + (1. - p.y) * .42);
        vec3 c = mix(vec3(1.1, .16, .01), vec3(2.2, .85, .14), smoothstep(.15, .6, k)); c = mix(c, vec3(3., 2.1, .9), smoothstep(.6, 1., k)); gl_FragColor = vec4(c * k * uA * .62 * smoothstep(1., .72, abs(v.x * 2. - 1.)), 1.); }`,
  });
  ([[-0.98, 0.06, -2.25, 1.25, 1.35], [-0.66, 0.03, -2.15, 0.8, 0.95], [-1.28, 0.03, -2.2, 0.8, 0.9], [-0.95, 0.08, -2.5, 1.1, 1.2]]).forEach(([x, y, z, w, h], k) => { const f = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), mF(k)); f.position.set(x, y, z); f.scale.set(w, h, 1); f.frustumCulled = false; fiamme.add(f); });
  g.add(fiamme);
  if (piccolo) g.remove(malta);
  g.traverse((o) => { if (o instanceof THREE.Mesh && o.material instanceof THREE.MeshStandardMaterial) o.receiveShadow = true; });
  return { group: g, uT, uF, uA, uGiorno, R };
}
