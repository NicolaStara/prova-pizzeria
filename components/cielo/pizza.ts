import * as THREE from "three";
import { campo, colonna, raggio, type Infornata } from "./forno";
import { RUMORE, TAU, lerp, quadri, type Prova } from "./kit";

export const BASE = 0.032; // spessore del disco sotto il condimento

const pot = (v: number, e: number) => Math.sign(v) * Math.abs(v) ** e;
/** Dalla superficie srotolata al punto vero: disco piatto, poi su per il cornicione e giù per il fianco. gonfio: 0 cruda, 1 cotta */
function punto([Ri, W, H1, L]: readonly [number, number, number, number], q: number, [ax, dx, dz]: [number, number, number], a: number, gonfio: number, out: THREE.Vector3) {
  const H = H1 * lerp(0.3, 1, gonfio);
  let r = q, y = BASE;
  if (q > Ri) {
    const c = (q - Ri) / L, k = Math.PI * (1 - c * 1.2), s = Math.sin(k);
    r = Ri + (W / 2) * (1 + pot(Math.cos(k), 0.9));
    y = s >= 0 ? BASE + H * (c < 0.42 ? s ** 1.5 : s ** 0.8) : BASE * (1 + s * 1.7);
  } else y = BASE - 0.006 * (1 - (q / Ri) ** 2) + 0.004 * Math.sin(a * 3 + q * 5) * (q / Ri);
  return out.set(ax + dx * r, y, dz * r);
}

export type Opz = { da?: number; a?: number; raggi?: number; giri?: number };
/** La pelle della pizza, o di una fetta: posizione cotta e cruda, normale e tangente della forma liscia. Il dettaglio lo aggiunge il materiale */
export function pelle(inf: Infornata, { da = 0, a = TAU, raggi = 96, giri = 320 }: Opz = {}) {
  const { forma: f, cotta, cruda } = inf, intera = a - da > TAU - 1e-4;
  const nI = Math.round(raggi * 0.55), nC = raggi - nI, na = Math.max(8, Math.round((giri * (a - da)) / TAU)), nv = (raggi + 1) * (na + 1);
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), tan = new Float32Array(nv * 3), dir = new Float32Array(nv * 2), cc = campo(f), uv = new Float32Array(nv * 2), crudo = cruda ? new Float32Array(nv * 3) : null;
  const P = new THREE.Vector3(), Q = new THREE.Vector3(), R = new THREE.Vector3(), T = new THREE.Vector3(), B = new THREE.Vector3(), N = new THREE.Vector3();
  let i = 0;
  for (let j = 0; j <= na; j++) {
    const an = da + ((a - da) * j) / na, qui = colonna(f, an), su = colonna(f, an + 0.01), giu = colonna(f, an - 0.01), [Ri, , , L] = qui, v0 = raggio(f, an), v1 = raggio(f, an + 0.01), v2 = raggio(f, an - 0.01);
    for (let k = 0; k <= raggi; k++, i++) {
      const q = k <= nI ? Ri * (0.004 + 0.996 * (k / nI)) : Ri + L * ((k - nI) / nC);
      const u = v0[0] + v0[1] * q, v = v0[2] * q;
      const posa = (gonfio: number, h: number, dst: Float32Array, anche: boolean) => {
        punto(qui, q, v0, an, gonfio, P);
        punto(qui, q + 0.004, v0, an, gonfio, Q); punto(qui, q - 0.004, v0, an, gonfio, R); T.subVectors(Q, R).normalize();
        punto(su, q, v1, an + 0.01, gonfio, Q); punto(giu, q, v2, an - 0.01, gonfio, R); B.subVectors(Q, R).normalize();
        N.crossVectors(B, T).normalize();
        if (q < 0.02) N.set(0, 1, 0);
        dst.set([P.x + N.x * h, Math.max(0.0005, P.y + N.y * h), P.z + N.z * h], i * 3);
        if (anche) { nor.set([N.x, N.y, N.z], i * 3); tan.set([T.x, T.y, T.z], i * 3); }
      };
      posa(1, cotta.quota(u, v), pos, true);
      if (crudo && cruda) posa(0, cruda.quota(u, v), crudo, false);
      uv.set([(u / cc[0] + 1) / 2, (v / cc[1] + 1) / 2], i * 2); dir.set([v0[1], v0[2]], i * 2);
    }
  }
  const idx: number[] = [];
  for (let j = 0; j < na; j++) for (let k = 0; k < raggi; k++) {
    const p = j * (raggi + 1) + k, q = p + raggi + 1;
    idx.push(p, q, p + 1, q, q + 1, p + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  g.setAttribute("aT", new THREE.BufferAttribute(tan, 3));
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.setAttribute("aD", new THREE.BufferAttribute(dir, 2));
  if (crudo) g.setAttribute("aCrudo", new THREE.BufferAttribute(crudo, 3));
  g.setIndex(idx);
  g.userData.intera = intera;
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1.25 + f.asse);
  return g;
}

/** Il sotto: piatto, dorato, con le macchie del piano del forno */
export function sotto(inf: Infornata, { da = 0, a = TAU, giri = 160 }: Opz = {}) {
  const f = inf.forma, na = Math.max(6, Math.round((giri * (a - da)) / TAU)), pos = [0, 0.001, 0], idx: number[] = [], P = new THREE.Vector3();
  for (let j = 0; j <= na; j++) {
    const an = da + ((a - da) * j) / na;
    const c = colonna(f, an);
    punto(c, c[0] + c[3], raggio(f, an), an, 1, P);
    pos.push(P.x, 0.001, P.z);
    if (j < na) idx.push(0, j + 1, j + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

/* ── Ombra di contatto: dove poggia un condimento la pizza è più scura e più unta. Si guarda la pizza dall'alto e si sfuma ── */
const BIANCO = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); BIANCO.needsUpdate = true;
export type Contatto = { value: THREE.Texture };
const nero = () => new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.DoubleSide }), sfumatura = (uniforms: Record<string, THREE.IUniform>) => new THREE.ShaderMaterial({
  uniforms, depthTest: false, vertexShader: "varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }",
  // u specchiata: la camera che guarda in giù vede la x al contrario
  fragmentShader: "varying vec2 v; uniform sampler2D t; uniform vec2 k; void main(){ float s = 0., n = 0.; for (int i = 0; i < 40; i++){ float f = (float(i) + .5) / 40., r = f * f * .085, a = float(i) * 2.39996, w = 1.4 - f; s += texture2D(t, vec2(1. - v.x, v.y) + vec2(cos(a), sin(a)) * r * k).r * w; n += w; } gl_FragColor = vec4(vec3(s / n), 1.); }",
});
/** i materiali dell’ombra di contatto, da preparare prima della prima pizza */
export const provaContatto = (): Prova => { const s = quadri([sfumatura({ t: { value: null }, k: { value: null } }), nero()]); s.add(new THREE.InstancedMesh(new THREE.PlaneGeometry(), nero(), 1)); return { cosa: s, camera: new THREE.OrthographicCamera() }; };
export function ombreggia(renderer: THREE.WebGLRenderer, inf: Infornata, cosa: THREE.Object3D, dove: Contatto) {
  const [cx, cz] = campo(inf.forma), W = Math.round((512 * cx) / cz), rt = () => new THREE.WebGLRenderTarget(W, 512, { depthBuffer: false, minFilter: THREE.LinearFilter }), a = rt(), b = rt();
  const cam = new THREE.OrthographicCamera(-cx, cx, cz, -cz, 0, 8); cam.position.y = 4; cam.up.set(0, 0, 1); cam.lookAt(0, 0, 0); cam.layers.set(1); cam.updateMatrixWorld();
  const sfuma = sfumatura({ t: { value: a.texture }, k: { value: new THREE.Vector2(0.5 / cx, 0.5 / cz) } });
  const foto = new THREE.Scene(), quadro = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), sfuma), finale = new THREE.Scene(); quadro.frustumCulled = false; quadro.layers.enable(1); finale.add(quadro); foto.overrideMaterial = nero(); foto.background = new THREE.Color(0xffffff);
  const cuoci = () => {
    const casa = cosa.parent, old = renderer.getRenderTarget(), vista = cosa.visible, p = cosa.position.clone(), r = cosa.rotation.clone(); cosa.visible = true; cosa.position.set(0, 0, 0); cosa.rotation.set(0, 0, 0); foto.add(cosa); foto.updateMatrixWorld(true);
    renderer.setRenderTarget(a); renderer.render(foto, cam); renderer.setRenderTarget(b); renderer.render(finale, cam); renderer.setRenderTarget(old);
    foto.remove(cosa); casa?.add(cosa); cosa.visible = vista; cosa.position.copy(p); cosa.rotation.copy(r);
  };
  cuoci(); dove.value = b.texture;
  const rifai = inf.rifai, butta = inf.dispose; inf.rifai = () => { rifai(); cuoci(); }; inf.dispose = () => { butta(); a.dispose(); b.dispose(); };
  return cuoci;
}

export type Calore = { uCotto: { value: number }; uSteso: { value: number }; uArde: { value: number }; uLuce: { value: number };
  /** pioggia dei condimenti: fronte, quanto è caduta, mezza larghezza della pizza. L'ombra arriva col pezzo */ uPosa: { value: THREE.Vector3 } };
const VERT = "attribute vec3 aT; attribute vec2 aD; varying vec3 vT, vB; varying vec2 vP, vD;";
const CRUDA_V = "attribute vec3 aCrudo; uniform float uCotto;";
/** Il materiale: legge le superfici sfornate e passa da crudo a cotto a macchie, non tutto insieme */
export function matPizza(inf: Infornata, c: Calore, tO: Contatto = { value: BIANCO }) {
  const { cotta, cruda } = inf, m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, c, { tO, tA: { value: cotta.alt }, tC: { value: cotta.col }, tA0: { value: cruda?.alt ?? null }, tC0: { value: cruda?.col ?? null } });
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", `#include <common>\n${VERT}${cruda ? CRUDA_V : ""}`)
      .replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\n vP = uv; vD = aD; vT = normalize(normalMatrix * aT); vB = normalize(normalMatrix * cross(aT, normal));")
      .replace("#include <begin_vertex>", cruda ? "vec3 transformed = mix(aCrudo, position, smoothstep(.0, 1., uCotto));" : "vec3 transformed = position;");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", `#include <common>
        varying vec3 vT, vB; varying vec2 vP, vD; uniform sampler2D tA, tC, tO; uniform float uArde, uLuce; uniform vec3 uPosa;
        ${cruda ? "uniform sampler2D tA0, tC0; uniform float uCotto, uSteso;" : ""}
        ${RUMORE}`)
      .replace("#include <map_fragment>", `
        vec4 pc = texture2D(tC, vP), pa = texture2D(tA, vP);
        ${cruda ? `float mk = smoothstep(.0, .42, uCotto * 1.42 - fbm(vP * 13.) * .42);
        vec4 pc0 = texture2D(tC0, vP), pa0 = texture2D(tA0, vP);
        if (uSteso < 1.) { vec2 q = vP * 2. - 1.; float giro = fract(atan(q.y, q.x) / 6.2831853), via = length(q) * 1.35 + giro * .16 + (fbm(vP * 16.) - .5) * .10;
          float steso = smoothstep(.0, .012, uSteso * 1.35 - via), orlo = smoothstep(.62, .70, length(q)); // prima del sugo c'è solo la pasta
          vec3 pasta = pow(vec3(.955, .895, .775), vec3(2.2)) * (.90 + .2 * fbm(vP * 40.));
          pc0 = mix(mix(vec4(pasta, .88), pc0, orlo), pc0, steso); pa0.yz *= mix(mix(.35, 1., orlo), 1., steso);
          pa0.yz += normalize(q + 1e-4) * -.5 * smoothstep(.0, .012, uSteso * 1.35 - via) * smoothstep(.05, .012, uSteso * 1.35 - via) * (1. - orlo); }
        pc = mix(pc0, pc, mk); pa = mix(pa0, pa, mk);` : ""}
        float oc = texture2D(tO, vP).r, xo = (vP.x * 2. - 1.) * uPosa.z; oc = mix(1., oc * oc, smoothstep(.55, .95, min((uPosa.x - xo) / 1.1, uPosa.y * 2.2 - (xo + 3.) * .2))); ${cruda ? "oc = mix(1., oc, smoothstep(.0, .5, uCotto));" : ""} diffuseColor.rgb *= pc.rgb * mix(vec3(.34, .17, .10), vec3(1.), oc);`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = pc.a * mix(.62, 1., oc);")
      .replace("#include <normal_fragment_maps>", `
        { vec2 d = normalize(vD + 1e-5);
          float gr = dot(pa.yz, d), gt = dot(pa.yz, vec2(-d.y, d.x));
          normal = normalize(normal - (gr * vT + gt * vB) * 1.15); }`)
      .replace("#include <emissivemap_fragment>", `
        /* pasta e formaggio lasciano passare la luce: le ombre restano calde */
        totalEmissiveRadiance += diffuseColor.rgb * vec3(1., .56, .30) * uLuce;
        { float bordo = smoothstep(.62, .80, length(vP * 2. - 1.)); // cornicione rovente
          totalEmissiveRadiance += mix(vec3(1., .16, .01), vec3(1., .5, .12), pc.g) * uArde * bordo * (.25 + pc.r); }`);
  };
  m.customProgramCacheKey = () => `pizza ${!!cruda}`;
  return m;
}
/** L'ombra segue la pasta che si gonfia */
export function matOmbra(c: Calore) {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uCotto = c.uCotto;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>\n${CRUDA_V}`).replace("#include <begin_vertex>", "vec3 transformed = mix(aCrudo, position, smoothstep(.0, 1., uCotto));");
  };
  return m;
}

export function makePizza(inf: Infornata, opz: Opz = {}) {
  const calore: Calore = { uCotto: { value: 1 }, uSteso: { value: 1 }, uArde: { value: 0 }, uLuce: { value: 0.05 }, uPosa: { value: new THREE.Vector3(99, 9, campo(inf.forma)[0]) } };
  const contatto: Contatto = { value: BIANCO }, mat = matPizza(inf, calore, contatto), g = new THREE.Group();
  const su = new THREE.Mesh(pelle(inf, opz), mat);
  su.castShadow = su.receiveShadow = true;
  if (inf.cruda) su.customDepthMaterial = matOmbra(calore);
  const fondo = new THREE.Mesh(sotto(inf, opz), new THREE.MeshStandardMaterial({ color: 0xb98247, roughness: 0.9, side: THREE.BackSide }));
  fondo.castShadow = true;
  g.add(su, fondo);
  return { group: g, su, fondo, mat, calore, contatto };
}

/* ── Il taglio di una fetta: mollica, alveoli, crosta sottile sopra e sotto ── */
export function taglio(inf: Infornata, a: number, verso: 1 | -1, ripieno = 0) {
  const { forma: f, cotta } = inf, nr = 90, nv = 6, pos: number[] = [], uv: number[] = [], idx: number[] = [], P = new THREE.Vector3(), Q = new THREE.Vector3(), R = new THREE.Vector3();
  const col = colonna(f, a), [Ri, W, , L] = col, ax = raggio(f, a), c = ax[1], s = ax[2], fine = Ri + W;
  // profilo superiore come funzione del raggio vero, letto dalla stessa curva della pelle
  const prof: [number, number][] = [];
  for (let k = 0; k <= 260; k++) {
    const q = k < 130 ? Ri * (k / 130) : Ri + L * ((k - 130) / 130);
    punto(col, q, ax, a, 1, P); punto(col, q + 0.004, ax, a, 1, Q); punto(col, Math.max(0, q - 0.004), ax, a, 1, R);
    const dist = (V: THREE.Vector3) => Math.hypot(V.x - ax[0], V.z), tr = dist(Q) - dist(R), ty = Q.y - R.y, l = Math.hypot(tr, ty) || 1, h = cotta.quota(ax[0] + c * q, s * q);
    prof.push([dist(P) - (ty / l) * h, P.y + (tr / l) * h]);
  }
  const alto = (r: number) => { let y = 0; for (let i = 1; i < prof.length; i++) { const [r0, y0] = prof[i - 1], [r1, y1] = prof[i]; if ((r0 <= r && r1 >= r) || (r0 >= r && r1 <= r)) y = Math.max(y, lerp(y0, y1, Math.abs(r1 - r0) < 1e-6 ? 0 : (r - r0) / (r1 - r0))); } return y; };
  const rMax = Math.max(...prof.map((p) => p[0]));
  for (let i = 0; i <= nr; i++) {
    const r = Math.min(rMax * 0.999, (i / nr) * rMax), y = Math.max(0.002, alto(r));
    for (let j = 0; j <= nv; j++) { pos.push(ax[0] + c * r, (y * j) / nv, s * r); uv.push((r - Ri) / (fine - Ri), j / nv); }
    if (i < nr) for (let j = 0; j < nv; j++) { const p = i * (nv + 1) + j, q = p + nv + 1; if (verso > 0) idx.push(p, p + 1, q, q, p + 1, q + 1); else idx.push(p, q, p + 1, q, q + 1, p + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals(); g.userData.ripieno = ripieno;
  return g;
}
