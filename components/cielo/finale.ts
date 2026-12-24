import * as THREE from "three";
import { RUMORE, quadri, type Prova } from "./kit";

/* ── La macchina fotografica ──
   La scena si disegna una volta; poi, a metà risoluzione: ombre negli angoli, sfocato vero di obiettivo, alone delle alte luci.
   L'ultimo passaggio mette insieme tutto e sviluppa: contrasto da pellicola, blu nelle ombre, oro nelle luci, grana */

const PIENO = "varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }";
export const FONDO = /* glsl */ `
uniform sampler2D tFondo; uniform vec4 uCam; /* vicino, lontano, tan mezza altezza, proporzione */
float dist(vec2 p){ float d = texture2D(tFondo, p).r; return uCam.x * uCam.y / (uCam.y - d * (uCam.y - uCam.x)); }`;

export function makeFinale(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, piccolo: boolean) {
  const scena = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) });
  const tela = (tipo: THREE.TextureDataType = THREE.HalfFloatType) => new THREE.WebGLRenderTarget(4, 4, { type: tipo, depthBuffer: false });
  const meta = tela(), sfoca = tela(), ombre = tela(THREE.UnsignedByteType), ombre2 = tela(THREE.UnsignedByteType), GIU = piccolo ? 4 : 5, giu = Array.from({ length: GIU }, () => tela()), su = Array.from({ length: GIU - 1 }, () => tela());
  const u = { uTempo: { value: 0 }, uAfa: { value: 0 }, uLuce: { value: 1 }, /* dove è a fuoco e quanto è aperto il diaframma */ uFuoco: { value: new THREE.Vector2(6, 0.05) }, uAlone: { value: 0.055 } };
  const cam = { value: new THREE.Vector4() }, px = { value: new THREE.Vector2() }, fondo = { value: scena.depthTexture };
  const passo = (uniforms: Record<string, THREE.IUniform>, fragmentShader: string) => new THREE.ShaderMaterial({ uniforms, vertexShader: PIENO, fragmentShader, depthTest: false, depthWrite: false, toneMapped: false });

  // metà: colore, e nell'alfa quanto è fuori fuoco (negativo davanti)
  const mMeta = passo({ tScena: { value: scena.texture }, tFondo: fondo, uCam: cam, uFuoco: u.uFuoco, px }, `varying vec2 v; uniform sampler2D tScena; uniform vec2 uFuoco, px; ${FONDO}
    void main(){ vec3 c = vec3(0.); float w = 0.; for (int i = 0; i < 4; i++){ vec3 s = texture2D(tScena, v + (vec2(i & 1, i >> 1) - .5) * px * .5).rgb; float k = 1. / (1. + max(s.r, max(s.g, s.b))); c += s * k; w += k; }
      float z = dist(v), f = (z - uFuoco.x) / z; f = sign(f) * max(abs(f) - .035, 0.); gl_FragColor = vec4(min(c / w, vec3(24.)), clamp(f * uFuoco.y, -.020, .020)); }`);
  // sfocato: dischetti di luce, come un obiettivo; ciò che è a fuoco non sporca lo sfondo
  const mSfoca = passo({ t: { value: meta.texture }, uCam: cam }, `varying vec2 v; uniform sampler2D t; uniform vec4 uCam;
    /* un riflesso di un punto solo non deve allargarsi in un quadrato */ float peso(vec3 c){ return 1. / max(1., max(c.r, max(c.g, c.b))); }
    void main(){ vec4 c0 = texture2D(t, v); float r0 = abs(c0.a), giro = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.2832; float w = peso(c0.rgb), pieno = 0.; vec3 c = c0.rgb * w;
      for (int i = 1; i < ${piccolo ? 20 : 34}; i++){ float r = sqrt(float(i) / ${piccolo ? "20." : "34."}) * .020, a = float(i) * 2.39996 + giro; vec4 s = texture2D(t, v + vec2(cos(a) / uCam.w, sin(a)) * r); float rs = abs(s.a); if (s.a > c0.a) rs = min(rs, r0 * 1.6);
        float k = smoothstep(r - .0016, r + .0016, rs), kp = k * peso(s.rgb); c += s.rgb * kp; w += kp; pieno += k * step(s.a, 0.); }
      gl_FragColor = vec4(c / w, max(smoothstep(.0007, .0030, r0), clamp(pieno / ${piccolo ? "9." : "15."}, 0., 1.))); }`);
  // ombre negli angoli: dove due cose si toccano la luce non entra
  const mOmbre = passo({ tFondo: fondo, uCam: cam, px }, `varying vec2 v; uniform vec2 px; ${FONDO}
    vec3 punto(vec2 p){ float z = dist(p); return vec3((p * 2. - 1.) * vec2(uCam.w, 1.) * uCam.z * z, -z); }
    void main(){ vec3 P = punto(v); if (-P.z > 26.){ gl_FragColor = vec4(1., 1., 0., 1.); return; }
      vec3 dx1 = punto(v + vec2(px.x, 0.)) - P, dx2 = P - punto(v - vec2(px.x, 0.)), dy1 = punto(v + vec2(0., px.y)) - P, dy2 = P - punto(v - vec2(0., px.y));
      vec3 N = normalize(cross(abs(dx1.z) < abs(dx2.z) ? dx1 : dx2, abs(dy1.z) < abs(dy2.z) ? dy1 : dy2));
      float g = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), o = 0., R = .30, rs = R / (-P.z * uCam.z * 2.);
      for (int i = 0; i < ${piccolo ? 8 : 14}; i++){ float f = (float(i) + g) / ${piccolo ? "8." : "14."}, a = float(i) * 2.39996 + g * 6.2832; vec3 d = punto(v + vec2(cos(a) / uCam.w, sin(a)) * rs * f * f) - P; float l = length(d); o += max(dot(d / max(l, 1e-4), N) - .08, 0.) * smoothstep(R * 1.3, R * .2, l); }
      gl_FragColor = vec4(clamp(1. - o / ${piccolo ? "8." : "14."} * 2.3, 0., 1.), 0., 0., 1.); }`);
  const mLiscia = passo({ t: { value: ombre.texture }, tFondo: fondo, uCam: cam, px }, `varying vec2 v; uniform sampler2D t; uniform vec2 px; ${FONDO}
    void main(){ float z = dist(v), s = 0., w = 0.; for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++){ vec2 p = v + vec2(x, y) * px; float k = exp(-abs(dist(p) - z) * 14.); s += texture2D(t, p).r * k; w += k; } gl_FragColor = vec4(s / w, 0., 0., 1.); }`);
  // alone: si scende a scalini e si risale
  const mGiu = passo({ t: { value: null }, px, uPrimo: { value: 0 } }, `varying vec2 v; uniform sampler2D t; uniform vec2 px; uniform float uPrimo;
    vec3 a(vec2 o){ return texture2D(t, v + o * px).rgb; } void main(){ vec3 c = a(vec2(0.)) * .25 + (a(vec2(1., 1.)) + a(vec2(-1., 1.)) + a(vec2(1., -1.)) + a(vec2(-1., -1.))) * .125 + (a(vec2(2., 0.)) + a(vec2(-2., 0.)) + a(vec2(0., 2.)) + a(vec2(0., -2.))) * .0625;
      if (uPrimo > .5){ float l = max(c.r, max(c.g, c.b)); c *= smoothstep(.8, 2.2, l); c = min(c, vec3(9.)); } gl_FragColor = vec4(c, 1.); }`);
  const mSu = passo({ t: { value: null }, t2: { value: null }, px }, `varying vec2 v; uniform sampler2D t, t2; uniform vec2 px;
    void main(){ vec3 c = texture2D(t, v).rgb * .25; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) if (x != 0 || y != 0) c += texture2D(t, v + vec2(x, y) * px).rgb * (x == 0 || y == 0 ? .125 : .0625); gl_FragColor = vec4(texture2D(t2, v).rgb + c * .85, 1.); }`);
  const mFine = passo({ ...u, tScena: { value: scena.texture }, tSfoca: { value: sfoca.texture }, tOmbre: { value: ombre2.texture }, tAlone: { value: su[0].texture }, uEsp: { value: 1 } }, `varying vec2 v; uniform sampler2D tScena, tSfoca, tOmbre, tAlone; uniform float uTempo, uAfa, uLuce, uAlone, uEsp; ${RUMORE}
    /* curva da pellicola: spalla morbida, ombre che restano piene */
    vec3 pellicola(vec3 x){ x = mat3(.8424, .0423, .0424, .0784, .8785, .0784, .0792, .0792, .8792) * x; vec3 a = x * (x * 2.45 + .055), b = x * (x * 2.36 + .62) + .135; return clamp(mat3(1.1969, -.0529, -.0530, -.0980, 1.1519, -.0980, -.0990, -.0990, 1.1511) * (a / b), 0., 1.); }
    void main(){ vec2 p = v; if (uAfa > .001) p += (vec2(vn(vec2(p.x * 26., p.y * 11. - uTempo * 2.4)), vn(vec2(p.x * 26. + 40., p.y * 11. - uTempo * 2.1))) - .5) * .010 * uAfa * smoothstep(.15, .8, p.y);
      vec2 m = .75 / vec2(textureSize(tSfoca, 0)); vec4 sf = (texture2D(tSfoca, p + m) + texture2D(tSfoca, p - m) + texture2D(tSfoca, p + vec2(m.x, -m.y)) + texture2D(tSfoca, p + vec2(-m.x, m.y))) * .25; vec3 c = mix(texture2D(tScena, p).rgb, sf.rgb, sf.a);
      float ao = texture2D(tOmbre, p).r; c *= mix(vec3(.10, .07, .09), vec3(1.), ao);
      c += texture2D(tAlone, p).rgb * vec3(1., .80, .58) * uAlone; vec2 z = v - .5; c *= uLuce * uEsp * (1. - dot(z, z) * .55);
      c = pellicola(c); float l = dot(c, vec3(.25, .62, .13)); c = mix(vec3(l), c, 1.06); c += vec3(-.004, -.001, .012) * smoothstep(.35, .0, l) + vec3(.012, .004, -.010) * smoothstep(.45, .95, l);
      c = mix(c * 12.92, 1.055 * pow(max(c, 0.), vec3(1. / 2.4)) - .055, step(.0031308, c));
      float g = h21(gl_FragCoord.xy + fract(uTempo * 7.31) * 311.) + h21(gl_FragCoord.xy * 1.7 + 41.) - 1.; c += g * .013 * (1. - .5 * l); gl_FragColor = vec4(c, 1.); }`);

  const quadro = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mMeta), palco = new THREE.Scene(), occhio = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quadro.frustumCulled = false; palco.add(quadro);
  const stampa = (m: THREE.ShaderMaterial, dove: THREE.WebGLRenderTarget | null, da?: { width: number; height: number }) => { if (da) px.value.set(1 / da.width, 1 / da.height); quadro.material = m; renderer.setRenderTarget(dove); renderer.render(palco, occhio); };
  /** ciò che serve a chi si disegna da solo dopo lo sviluppo: la profondità della scena e la messa a fuoco */
  const obiettivo = { tFondo: fondo, uCam: cam, uFuoco: u.uFuoco };
  return {
    u, obiettivo, prove: [{ cosa: quadri([mMeta, mSfoca, mOmbre, mLiscia, mGiu, mSu]), camera: occhio }, { cosa: quadri([mFine]), camera: occhio, schermo: true }] as Prova[],
    misura(w: number, h: number) {
      scena.setSize(w, h); const a = Math.max(1, w >> 1), b = Math.max(1, h >> 1); for (const t of [meta, sfoca, ombre, ombre2]) t.setSize(a, b);
      giu.forEach((t, i) => t.setSize(Math.max(1, a >> (i + 1)), Math.max(1, b >> (i + 1)))); su.forEach((t, i) => t.setSize(giu[i].width, giu[i].height));
    },
    /** granelli: ci sono polveri sullo strato 2. Sono più piccole di un pixel sfocato: si stampano per ultime, ognuna già sfocata per conto suo */
    disegna(granelli = false) {
      cam.value.set(camera.near, camera.far, Math.tan((camera.fov * Math.PI) / 360), camera.aspect); mFine.uniforms.uEsp.value = renderer.toneMappingExposure;
      const om = renderer.shadowMap.autoUpdate; renderer.setRenderTarget(scena); renderer.render(scene, camera); renderer.shadowMap.autoUpdate = false;
      stampa(mMeta, meta, scena); stampa(mSfoca, sfoca, meta); stampa(mOmbre, ombre, meta); stampa(mLiscia, ombre2, meta);
      let da = meta; giu.forEach((t, i) => { mGiu.uniforms.t.value = da.texture; mGiu.uniforms.uPrimo.value = i ? 0 : 1; stampa(mGiu, t, da); da = t; });
      for (let i = su.length - 1; i >= 0; i--) { mSu.uniforms.t.value = da.texture; mSu.uniforms.t2.value = giu[i].texture; stampa(mSu, su[i], da); da = su[i]; }
      stampa(mFine, null);
      if (granelli) { renderer.autoClear = scene.matrixWorldAutoUpdate = false; camera.layers.set(2); renderer.render(scene, camera); camera.layers.set(0); renderer.autoClear = scene.matrixWorldAutoUpdate = true; }
      renderer.shadowMap.autoUpdate = om;
    },
    async compila(cosa: THREE.Object3D) { renderer.setRenderTarget(scena); const fatto = renderer.compileAsync(cosa, camera, scene); renderer.setRenderTarget(null); await fatto; },
    dispose() { for (const t of [scena, meta, sfoca, ombre, ombre2, ...giu, ...su]) t.dispose(); scena.depthTexture?.dispose(); for (const m of [mMeta, mSfoca, mOmbre, mLiscia, mGiu, mSu, mFine]) m.dispose(); quadro.geometry.dispose(); },
  };
}
