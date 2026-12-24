import * as THREE from "three";
import { trama } from "./cibo";
import { RUMORE, type Prova } from "./kit";

/* ── La luna di pasta ──
   All'apertura è la luna che copre la pizza; scorrendo scende sul bancone ed è la palla dell'impasto. Sempre lo stesso oggetto */

/** La corona del loro bancone, centrata in q = 0 */
const CORONA = /* glsl */ `
vec3 corona(vec2 q, float R, float giro, float t){
  float d = length(q) / R; vec2 n = q / max(length(q), 1e-4);
  float fuori = max(d - 1., 0.), c = cos(giro), s = sin(giro); n = mat2(c, s, -s, c) * n;
  /* pennacchi: lunghi ai fianchi, corti ai poli, come nelle foto vere */
  float largo = .45 + .55 * n.x * n.x;
  float raggi = fbm(n * 2.3 + vec2(3.1, t * .010)), fili = fbm(n * 9. + vec2(fuori * .55, -t * .016)), sottili = fbm(n * 27. + vec2(fuori * .9, t * .02));
  float k = exp(-fuori * mix(7.5, 1.5, clamp(raggi * largo * 1.5, 0., 1.)));
  float luce = k * (.30 + .95 * fili * fili + .5 * sottili * sottili) + exp(-fuori * 16.) * 1.5 + exp(-fuori * 1.6) * .030;
  vec3 col = mix(vec3(1., .80, .55), vec3(1., .96, .90), exp(-fuori * 3.));
  /* lontano dal bordo i raggi vanno dall'oro all'arancio */
  col = mix(col, col * mix(vec3(1.05, .50, .20), vec3(1.05, .86, .50), smoothstep(.3, .7, fbm(n * 3.1 + 7.))), smoothstep(.04, .8, fuori) * .85);
  col *= luce;
  float prot = smoothstep(.62, .84, fbm(n * 5.5 + 9.)) * .035;
  col += vec3(1., .20, .05) * 2.6 * smoothstep(.012 + prot, .0, fuori) * (.35 + prot * 26.);
  return col * smoothstep(.985, 1.0, d);
}`;

/** Crateri sulla sfera: x rilievo (conca e orlo), y polvere chiara attorno */
const CRATERI = /* glsl */ `
vec2 cratere(vec3 p){ vec3 i = floor(p), f = fract(p); vec2 s = vec2(0.);
  for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){ vec3 g = vec3(x, y, z), c = i + g; float k = h31(c + 3.7); if (k < .52) continue;
    vec3 o = vec3(h31(c), h31(c + 11.), h31(c + 23.)) * .7 + .15; float r = mix(.16, .46, h31(c + 31.)), d = length(g + o - f) / r;
    if (d < 1.9){ s.x += (d < 1. ? mix(-1., .42, smoothstep(.45, 1., d)) : .42 * smoothstep(1.5, 1., d)) * r * 1.6; s.y += smoothstep(1.9, .95, d) * smoothstep(.55, .95, d) * step(.8, k); } }
  return s; }`;

/* La massa: una palla che si schiaccia in disco. La forma si calcola nello shader, così cede e torna indietro senza rifare la geometria */
const MASSA = /* glsl */ `
uniform float uS, uOnda, uLuna; ${RUMORE}
vec3 massa(vec2 q){ // q.x giro 0-1, q.y dal colmo (0) al fondo (1)
  float a = q.x * 6.2831853, f = q.y * 3.14159265, s = uS;
  float R = mix(.40, 1.06, s), h = mix(mix(.74, .80, uLuna), .085, pow(s, .55));
  float e = mix(1., .42, s), sf = sin(f), cf = cos(f);
  float r = R * pow(max(sf, 0.), e), y = h * .5 * (1. + sign(cf) * pow(abs(cf), mix(mix(.92, 1., uLuna), .55, s)));
  vec2 n = vec2(cos(a), sin(a));
  float bordo = 1. + (vn(n * 1.6 + 4.) - .5) * .13 * s + (vn(n * 4. + 9.) - .5) * .05 * s;
  r *= bordo + uOnda * sin(a * 2.) * .05 * s;
  float sopra = smoothstep(.02, -.02, cf * -1.);
  float cresta = exp(-pow((r / R - .90) / .10, 2.)) * .055 * smoothstep(.25, 1., s) * sopra;             // il bordo resta più alto
  float dita = (vn(n * r * 5.2 + 2.) - .5) * .045 * smoothstep(.15, .7, s) * sopra * smoothstep(R, R * .6, r); // impronte delle dita
  y += cresta + dita + uOnda * .05 * sin(r * 5.) * sopra;
  y += (vn3(vec3(n * sf, cf) * 1.7 + 5.) - .5) * .05 * (1. - s) * (1. - uLuna) * smoothstep(1., .6, q.y);
  return vec3(n.x * r, max(y, 0.), n.y * r);
}`;

/** La palla: uS quanto è stesa, uLuna quanto è ancora luna */
export function makePalla(piccolo: boolean) {
  const u = { uS: { value: 0 }, uOnda: { value: 0 }, uLuna: { value: 1 }, uOrlo: { value: 0 }, uAcceso: { value: 0 } };
  const geo = trama(piccolo ? 96 : 160, piccolo ? 56 : 90, (a, b) => [a, b, 0], false, true);
  const vert = (sh: { vertexShader: string; uniforms: Record<string, unknown> }) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>\n${MASSA}\nvarying vec3 vDir;`)
      .replace("#include <begin_vertex>", "vec3 transformed = massa(uv);")
      .replace("#include <beginnormal_vertex>", `vec2 e = vec2(.006, .012); vec2 qq = vec2(uv.x, clamp(uv.y, .015, .985));
        vec3 da = massa(qq + vec2(e.x, 0.)) - massa(qq - vec2(e.x, 0.)), db = massa(qq + vec2(0., e.y)) - massa(qq - vec2(0., e.y));
        vec3 objectNormal = normalize(cross(da, db) + vec3(0., 1e-6, 0.)); float f0 = uv.y * 3.14159265, a0 = uv.x * 6.2831853;
        vDir = vec3(cos(a0) * sin(f0), cos(f0), sin(a0) * sin(f0));`);
  };
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78, side: THREE.DoubleSide });
  mat.onBeforeCompile = (sh) => {
    vert(sh);
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vDir; uniform float uS, uLuna, uOrlo, uAcceso; ${RUMORE}\n${CRATERI}\nvec3 C(float r, float g, float b){ return pow(vec3(r, g, b) / 255., vec3(2.2)); }`)
      .replace("#include <color_fragment>", `
        float n = vn3(vDir * 3.) * .6 + vn3(vDir * 9.) * .4, far = smoothstep(.34, .84, vn3(vDir * 4. + 8.) * .62 + vn3(vDir * 26.) * .22 + vn3(vDir * 90.) * .16);
        vec3 crat = vDir * 6.; float bol = smoothstep(.55, 1., vn3(crat + 3.));                      // bolle sotto pelle
        diffuseColor.rgb = mix(C(246., 230., 196.), C(238., 214., 168.), n); diffuseColor.rgb = mix(diffuseColor.rgb, C(254., 250., 242.), far * .70);
        float cH = bol * .0030 + vn3(vDir * 44.) * .0006 * (1. - uS * .5) + far * .0006;
        if (uLuna > .004){ /* da lontano è una luna: mari scuri, crateri e raggi di farina */
          vec2 c1 = cratere(vDir * 3.1), c2 = cratere(vDir * 7.3 + 5.), c3 = cratere(vDir * 17. + 9.); float mari = smoothstep(.44, .64, vn3(vDir * 1.9 + 2.) * .66 + vn3(vDir * 5.) * .24 + vn3(vDir * 15.) * .10);
          vec3 suolo = mix(C(238., 226., 202.), C(150., 134., 116.), mari * .82); suolo = mix(suolo, C(255., 248., 232.), clamp(c1.y * .5 + c2.y * .42 + c3.y * .25, 0., .8)); suolo *= .90 + .20 * vn3(vDir * 40.);
          diffuseColor.rgb = mix(diffuseColor.rgb, suolo, uLuna); cH = mix(cH, c1.x * .030 + c2.x * .013 + c3.x * .005 + vn3(vDir * 60.) * .0010, uLuna); }`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = mix(.62, .95, far);")
      .replace("#include <normal_fragment_maps>", `{ vec2 dH = vec2(dFdx(cH), dFdy(cH)); vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
        vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1); normal = normalize(abs(det) * normal - sign(det) * (dH.x * r1 + dH.y * r2)); }`)
      .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += diffuseColor.rgb * vec3(1., .70, .44) * .11 * (1. - uLuna);")
      .replace("#include <opaque_fragment>", `{ float orlo = pow(1. - clamp(dot(normalize(vViewPosition), normal), 0., 1.), 3.5); outgoingLight = outgoingLight * uAcceso + vec3(1., .62, .26) * orlo * uOrlo; }\n#include <opaque_fragment>`);
  };
  const buio = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  buio.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, u); sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>\n${MASSA}`).replace("#include <begin_vertex>", "vec3 transformed = massa(uv);"); };
  const palla = new THREE.Mesh(geo, mat);
  palla.castShadow = palla.receiveShadow = true; palla.customDepthMaterial = buio; palla.frustumCulled = false;
  return { mesh: palla, u };
}

/** La corona sta su un velo dietro la palla: ne esce sempre dal bordo vero, qualunque forma abbia */
export function makeCorona(renderer: THREE.WebGLRenderer, lato: number) {
  const rt = new THREE.WebGLRenderTarget(lato, lato, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
  const m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: "varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }",
    fragmentShader: `varying vec2 v; ${RUMORE} ${CORONA} void main(){ vec2 q = (v - .5) * 9.; float d = length(q); q *= max(d, 1.004) / max(d, 1e-4); gl_FragColor = vec4(min(corona(q, 1., .35, 0.), vec3(6.)) * smoothstep(4.4, 2.6, d), 1.); }` });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m), s = new THREE.Scene(), c = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); q.frustumCulled = false; s.add(q);
  const cuoci = () => { const old = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.render(s, c); renderer.setRenderTarget(old); };
  const u = { tC: { value: rt.texture }, uA: { value: 0 }, uD: { value: 0 }, uV: { value: new THREE.Vector2(-0.7, -0.7) }, uGiro: { value: 0 } };
  const velo = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: "varying vec2 q; void main(){ q = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `varying vec2 q; uniform sampler2D tC; uniform float uA, uD, uGiro; uniform vec2 uV;
      void main(){ float c = cos(uGiro), s = sin(uGiro); vec3 col = texture2D(tC, mat2(c, s, -s, c) * q / 9. + .5).rgb * vec3(1., .84, .58) * uA;
        /* anello di diamante: il primo raggio che scappa dal bordo */
        if (uD > .001){ vec2 b = q - uV; float r = length(b); col += vec3(1., .88, .66) * uD * (.010 / (r * r + .0016) + .05 / (r + .05) * (.55 + .45 * abs(cos(atan(b.y, b.x) * 3. + .6)))) * smoothstep(3., .6, r); }
        gl_FragColor = vec4(col, 1.); }`,
  }));
  velo.frustumCulled = false; velo.renderOrder = 15;
  return { mesh: velo, u, cuoci, prova: { cosa: s, camera: c } as Prova, dispose() { rt.dispose(); } };
}

/** L'ombra della luna sulla pizza: x, y, raggio e sfumatura, nello spazio di chi guarda. Vale per i materiali passati da qui */
export const ECLISSE = { value: new THREE.Vector4(99, 0, 1, 0.1) };
export function sottoLuna(radice: THREE.Object3D) {
  const fatti = new Set<THREE.Material>();
  radice.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    for (const m of (Array.isArray(o.material) ? o.material : [o.material]) as THREE.Material[]) {
      if (fatti.has(m) || !(m instanceof THREE.MeshStandardMaterial)) continue;
      fatti.add(m); const prima = m.onBeforeCompile, chiave = m.customProgramCacheKey.call(m);
      m.customProgramCacheKey = () => `${chiave} sotto la luna`; // se no le altre pizze, col materiale uguale, si prendono anche l'eclissi
      m.onBeforeCompile = (sh, r) => {
        prima.call(m, sh, r); sh.uniforms.uEclisse = ECLISSE;
        /* al limite dell'ombra la luce passa per il rosso della brace, come nelle eclissi di luna */
        sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform vec4 uEclisse;")
          .replace("#include <opaque_fragment>", `{ float fuori = smoothstep(-uEclisse.w, uEclisse.w, length(-vViewPosition.xy - uEclisse.xy) - uEclisse.z); outgoingLight *= mix(vec3(.030, .010, .006), vec3(1.), pow(vec3(fuori), vec3(.75, 1.35, 1.7))); }\n#include <opaque_fragment>`);
      };
      m.needsUpdate = true;
    }
  });
}
