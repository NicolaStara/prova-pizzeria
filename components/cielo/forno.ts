import * as THREE from "three";
import { RUMORE, TAU, caso, clamp01, lerp, quadri, type Prova } from "./kit";

/* ── Il forno: disegna sulla scheda video le superfici di una pizza, cruda e cotta ──
   Tutto è in unità di raggio: la pizza va da 0 a circa 1. La superficie è srotolata: oltre il piatto, la distanza dal centro
   continua lungo la curva del cornicione, così anche il fianco ha la sua trama e non quella stirata dall'alto. */

export const LATO = 1.3; // la mappa copre da -LATO a LATO
export type Ricetta = {
  seme: number;
  /** larghezza e altezza del cornicione */
  bordo: [number, number];
  /** quanto la mozzarella copre il sugo, 0-1 */
  velo: number;
  sugo: number;
  /** ciuffi di mozzarella o bufala: numero, raggio */
  ciuffi: [number, number];
  /** quanto è bruciacchiata, 0-1 */
  brace: number;
  /** quanto la mozzarella è gialla e filata: 0 bufala, 1 fior di latte ben cotto */
  giallo?: number;
  /** mezza lunghezza dell'asse: 0 pizza tonda, di più pizza al metro */
  asse?: number;
  /** contorno a ventaglio, con la cerniera dietro */
  conchiglia?: boolean;
  /** quanti denti ha l'orlo: i dischi del Nuraghe sono intagliati */
  denti?: number;
  /** tinta di ciò che sta sotto la mozzarella quando non c'è sugo */
  fondo?: THREE.ColorRepresentation;
};
export type Forma = { Ri: Float32Array; W: Float32Array; H: Float32Array; L: Float32Array; asse: number };
export type Teglia = { alt: THREE.Texture; col: THREE.Texture; quota: (x: number, z: number) => number };
export type Infornata = { forma: Forma; ciuffi: THREE.Vector4[]; cotta: Teglia; cruda: Teglia | null; ricetta: Ricetta; rifai: () => void; dispose: () => void };

const NF = 256;
/** Contorno della pizza: mai un cerchio, mai un cornicione tutto uguale */
export function makeForma(r: Ricetta): Forma {
  const rnd = caso(r.seme * 977 + 5);
  const onda = (n0: number, n1: number, calo: number) => {
    const t = Array.from({ length: n1 - n0 + 1 }, (_, i) => [n0 + i, rnd() * TAU, (0.6 + rnd()) / (n0 + i) ** calo]);
    const tot = t.reduce((s, q) => s + q[2], 0);
    return (a: number) => t.reduce((s, [n, f, k]) => s + Math.sin(a * n + f) * k, 0) / tot;
  };
  const hl = r.asse ?? 0, m = Math.round((TAU + 4 * hl) / TAU), giro = onda(2 * m, 9 * m, 1.1), largo = onda(3 * m, 17 * m, 0.6), alto = onda(3 * m, 14 * m, 0.7);
  const f: Forma = { Ri: new Float32Array(NF), W: new Float32Array(NF), H: new Float32Array(NF), L: new Float32Array(NF), asse: hl };
  for (let i = 0; i < NF; i++) {
    const a = (i / NF) * TAU, w = r.bordo[0] * (1 + largo(a) * 0.55);
    f.W[i] = w;
    let R = 0.985 + giro(a) * 0.05;
    if (hl) { const [, x, z] = raggio(f, a); R = (0.95 + giro(a) * 0.05) * (Math.abs(x) ** 6 + Math.abs(z) ** 6) ** (-1 / 6); }
    if (r.conchiglia) { // valva di capasanta: ventaglio a coste davanti, fianchi dritti, cerniera corta dietro
      const x = Math.abs(Math.cos(a)), z = Math.sin(a), lato = Math.max(0.05, 0.696 * x - 0.718 * z) / 0.78, retro = Math.max(0.05, -z) / 0.74, davanti = 1 / (1 + 0.030 * Math.cos((a - TAU / 4) * 11) * Math.max(0, z + 0.4));
      R = (davanti ** 9 + lato ** 9 + retro ** 9) ** (-1 / 9);
    }
    if (r.denti) { const t = Math.cos(a * r.denti); R *= 0.955 + 0.062 * Math.sign(t) * Math.abs(t) ** 0.5; }
    f.Ri[i] = R - w;
    f.H[i] = r.bordo[1] * (1 + alto(a) * 0.5);
    f.L[i] = w * 1.25 + f.H[i] * 0.9;
  }
  return f;
}
/** Il giro del contorno, da 0 a 2π, in un punto dell'asse e una direzione: [x dell'asse, direzione x, direzione z]. Per una pizza tonda il giro è l'angolo */
export function raggio({ asse: h }: Forma, a: number): [number, number, number] {
  if (!h) return [0, Math.cos(a), Math.sin(a)];
  const T = TAU + 4 * h, s = ((((a / TAU) % 1) + 1) % 1) * T, q = TAU / 4;
  if (s < q) return [h, Math.cos(s), Math.sin(s)];
  if (s < q + 2 * h) return [h - (s - q), 0, 1];
  if (s < 3 * q + 2 * h) return [-h, Math.cos(s - 2 * h), Math.sin(s - 2 * h)];
  if (s < 3 * q + 4 * h) return [-h + (s - 3 * q - 2 * h), 0, -1];
  return [h, Math.cos(s - 4 * h), Math.sin(s - 4 * h)];
}
/** Quanto si allontana la mappa dall'asse, nelle due direzioni */
export const campo = (f: Forma): [number, number] => [LATO + f.asse, LATO];
/** Le quattro misure del contorno in una direzione: raggio del piatto, larghezza, altezza e lunghezza del cornicione */
export const colonna = (f: Forma, a: number) => [leggi(f.Ri, a), leggi(f.W, a), leggi(f.H, a), leggi(f.L, a)] as const;
export const leggi = (v: Float32Array, a: number) => {
  const x = (((a / TAU) % 1) + 1) % 1 * NF, i = Math.floor(x);
  return lerp(v[i % NF], v[(i + 1) % NF], x - i);
};

const TESTA = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D uForma; uniform vec4 uCiuffi[48]; uniform int uN;
uniform vec2 uCampo; uniform float uAsse;
uniform float uSeme, uVelo, uSugo, uCotta, uBrace, uGiallo; uniform vec3 uFondo;
${RUMORE}
/* Ri, larghezza, altezza, lunghezza srotolata */
vec2 dallAsse(vec2 p){ return p - vec2(clamp(p.x, -uAsse, uAsse), 0.); }
float giro(vec2 p){ vec2 v = dallAsse(p); float h = uAsse, a = atan(v.y, v.x); if (a < 0.) a += 6.2831853;
  if (h > .001){ if (p.x >= h) a += v.y < 0. ? 4. * h : 0.; else if (p.x <= -h) a += 2. * h; else a = p.y > 0. ? 1.5707963 + h - p.x : 4.7123890 + 3. * h + p.x; }
  return a / (6.2831853 + 4. * h); }
vec4 forma(vec2 p){ return texture2D(uForma, vec2(giro(p) + .5 / 256., .5)); }
`;
/** Altezze e maschere: x altezza, y sugo, z mozzarella, w bolle del cornicione */
const ALTEZZE = /* glsl */ `${TESTA}
void main(){
  vec2 p = (vUv * 2. - 1.) * uCampo, s = p + uSeme * 3.17;
  float r = length(dallAsse(p)); vec4 f = forma(p);
  float c = (r - f.x) / f.w;                       // 0 al piede interno del cornicione, 1 sotto il fianco
  float orlo = smoothstep(-.05, .16, c);           // dove comincia la pasta nuda
  float mosso = fbm(s * 5.) - .5;

  /* pasta: bolle grandi e piccole, grana */
    float bolla = bolle(s * 6.4 + mosso * 1.1, .5, 1.5);
  float bollicina = bolle(s * 16. + mosso * 1.6, .34, 1.7);
  float grinze = fbm(s * 15.) - .5;
  float cotta = bolla * .026 + bollicina * .008 + grinze * .0075 + (fbm(s * 62.) - .5) * .0022;
  float cruda = (fbm(s * 4.) - .5) * .02 + (fbm(s * 38.) - .5) * .0022;
  float pasta = mix(cruda, cotta, uCotta);

  /* sugo: polpa a pezzetti, si ferma prima del bordo con un contorno sbavato */
  float su = smoothstep(.82 - uSugo, 1.02 - uSugo, fbm(s * 1.9 + 60.)) * smoothstep(.06, -.10, c + (fbm(s * 7. + 3.) - .5) * .5 + (vn(s * 26.) - .5) * .16);
    float polpa = (fbm(s * 9.) - .5) * .014 + bolle(s * 14. + mosso * 2., .3, 1.8) * .005 + (fbm(s * 46.) - .5) * .0026;

  /* mozzarella stesa: un velo con strappi da cui si vede il sugo */
  vec2 w = s + vec2(fbm(s * 5. + 9.), fbm(s * 5. - 4.)) * mix(.12, .26, uCotta);
  float buchi = smoothstep(.06, .42, celle(w * 5.2).x + (vn(w * 17.) - .5) * .22);
  float velo = smoothstep(.98 - uVelo, 1.22 - uVelo, fbm(w * 2.7 + 5.) * .72 + buchi * .34);
  velo *= smoothstep(.05, -.09, c - uGiallo * .26 + (fbm(s * 8. - 5.) - .5) * mix(.42, .62, uGiallo));
  /* ciuffi: si allargano sciogliendosi */
  float ciuffo = 0.;
  vec2 q = p + (vec2(fbm(s * 7. + 2.), fbm(s * 7. + 31.)) - .5) * mix(.03, .13, uCotta);
  for (int i = 0; i < 48; i++){ if (i >= uN) break;
    float R = uCiuffi[i].z * mix(.78, 1.2, uCotta), d = length(q - uCiuffi[i].xy) / R;
    float k = max(0., 1. - d * d); ciuffo += k * k * mix(1.5, 1., uCotta); }
  float cf = smoothstep(.015, .5, ciuffo);
  float spesso = mix((1. - exp(-ciuffo * 1.5)) * .075 + (fbm(s * 13.) - .5) * .014 * cf, (1. - exp(-ciuffo * 2.6)) * .040 + (fbm(s * 6.5) - .5) * .012 * cf, uCotta);
  float mz = max(velo * mix(.62, .9, uGiallo), cf);

  /* bolle e crateri della mozzarella tostata */
    float gonfio = bolle(s * 12. + mosso * 2., .34, 1.6) * mz * uCotta;
  float trito = mix((celle(s * 24.).x - .4) * .02, 0., uCotta) * velo; // cruda: è a scaglie
  float mozza = velo * (mix(.02, .013, uCotta) + uCotta * uGiallo * ((fbm(w * 4.5) - .5) * .030 + (fbm(w * vec2(13., 8.)) - .5) * .010)) + spesso + trito + gonfio * .008 + (fbm(s * 21.) - .5) * .0030 * mz;

  float dentro = su * (.006 + polpa) + mozza + (1. - su) * (1. - mz) * (pasta * .45);
  float h = mix(dentro, pasta, orlo) + mozza * orlo * .6;
  gl_FragColor = vec4(h, su, mz, mix(cruda, bolla * .7 + bollicina * .45, uCotta) );
}`;
/** Dalle altezze: altezza, pendenza nelle due direzioni, ombra negli incavi */
const PENDENZE = /* glsl */ `
precision highp float; varying vec2 vUv; uniform sampler2D uAlt; uniform vec2 uPx, uCampo;
float H(vec2 o){ return texture2D(uAlt, vUv + o).x; }
void main(){
  vec2 e = uPx; float h = H(vec2(0.)), dx = (H(vec2(e.x, 0.)) - H(vec2(-e.x, 0.))) / (4. * e.x * uCampo.x), dy = (H(vec2(0., e.y)) - H(vec2(0., -e.y))) / (4. * e.y * uCampo.y);
  float o = 0.;
  for (int i = 0; i < 12; i++){ float a = float(i) * 2.399, R = .004 + .0021 * float(i); o += max(0., H(vec2(cos(a) * uCampo.y / uCampo.x, sin(a)) * R) - h - R * .25); }
  gl_FragColor = vec4(h, dx, dy, exp(-o * 7.5));
}`;
const COLORI = /* glsl */ `${TESTA}
uniform sampler2D uAlt, uPend;
vec3 C(float r, float g, float b){ return pow(vec3(r, g, b) / 255., vec3(2.2)); }
void main(){
  vec2 p = (vUv * 2. - 1.) * uCampo, s = p + uSeme * 3.17;
  float r = length(dallAsse(p)), a = giro(p) * 6.2831853; vec4 f = forma(p), m = texture2D(uAlt, vUv);
  float ao = texture2D(uPend, vUv).w, c = (r - f.x) / f.w, orlo = smoothstep(-.05, .16, c);
  float n1 = fbm(s * 4.5 + 11.), n2 = fbm(s * 15. - 3.), n3 = vn(s * 60.), fine = vn(s * 170.);

  /* ── pasta ── */
  float cima = smoothstep(.0, .32, c) * smoothstep(1.02, .55, c);
  float zona = fbm(vec2(cos(a), sin(a)) * (1.7 + uAsse) + uSeme * 1.3);                 // il forno non scalda uguale dappertutto
  float t = .17 + cima * .36 + (n1 - .5) * .85 + m.w * .42 + (n2 - .5) * .36 + (zona - .5) * .55;
  vec3 cotta = mix(C(246., 224., 180.), C(230., 182., 112.), smoothstep(.12, .44, t));
  cotta = mix(cotta, C(196., 128., 62.), smoothstep(.42, .72, t));
  cotta = mix(cotta, C(116., 60., 24.), smoothstep(.72, 1.02, t));
  /* macchie scure: sulle bolle, a gruppi, coi bordi sfrangiati */
    float gruppi = smoothstep(.40, .74, zona + (n1 - .5) * .55);
  float nero = bolle(s * 7.4 + (n2 - .5) * 1.5 + 4., .62, 1.5) * (.16 + gruppi * 1.0) + bolle(s * 17. + (n2 - .5) * 1.6, .42, 1.5) * (.12 + gruppi * .8) + (n3 - .5) * .22;
  nero = clamp(nero * uBrace * smoothstep(.02, .24, c) * smoothstep(1.2, .7, c), 0., 1.);
  cotta = mix(cotta, C(150., 82., 34.), smoothstep(.04, .34, nero) * .8);
  cotta = mix(cotta, C(74., 36., 16.), smoothstep(.26, .52, nero));
  cotta = mix(cotta, C(24., 14., 10.), smoothstep(.48, .80, nero));
  float farina = smoothstep(.55, .8, fbm(s * 9. + 40.)) * smoothstep(.35, .9, c) * (.4 + .6 * fine);
  cotta = mix(cotta, C(250., 240., 220.), farina * .34 * (1. - nero));
  vec3 cruda = mix(C(247., 233., 205.), C(238., 218., 180.), n1);
  cruda = mix(cruda, C(253., 248., 236.), smoothstep(.42, .72, fbm(s * 8.)) * .75);
  vec3 pasta = mix(cruda, cotta, uCotta);
  float rP = mix(.9, mix(.66, .88, nero), uCotta);

  /* ── sugo ── */
  vec3 sugo = mix(C(144., 24., 3.), C(210., 62., 8.), smoothstep(.25, .8, n1 * .5 + n2 * .5)) * mix(.8, 1., uCotta);
  sugo = mix(sugo, C(232., 118., 22.), smoothstep(.5, .85, fbm(s * 8. + 8.)) * .6 * uCotta);
  sugo = mix(sugo, C(104., 20., 8.), uCotta * smoothstep(-.30, .02, c) * .75);   // vicino al bordo si asciuga
  float rS = mix(.30, .46, n2);

  /* ── mozzarella ── */
  float mz = m.z, bordoM = smoothstep(.0, .55, mz) * (1. - smoothstep(.55, .95, mz));
  vec3 latte = mix(C(253., 246., 230.), C(250., 228., 170.), smoothstep(.38, .78, n1 * .6 + n2 * .4) * uCotta);
  latte = mix(latte, mix(C(252., 236., 176.), C(238., 184., 84.), smoothstep(.36, .70, fbm(s * 3.4 + 70.) * .6 + n2 * .4)), uGiallo * uCotta * .85);
  latte = mix(latte, C(226., 122., 52.), uGiallo * m.y * uCotta * smoothstep(.38, .70, fbm(s * 5.5 + 3.)) * .62); // il sugo che affiora
  latte = mix(latte, C(238., 170., 92.), bordoM * .62 * uCotta * m.y);           // dove è sottile traspare il sugo
    float tosta = (bolle(s * 12. + (fbm(s * 5.) - .5) * 2., .4, 1.5) * (.35 + smoothstep(.4, .7, n1) * .9 + smoothstep(-.9, .0, c) * .5 * uGiallo) + (n3 - .5) * .22) * smoothstep(.35, .7, mz);
  tosta = clamp(tosta * uCotta * (.35 + uBrace * .8), 0., 1.);
  latte = mix(latte, C(232., 176., 92.), smoothstep(.02, .36, tosta) * .9);
  latte = mix(latte, C(134., 70., 26.), smoothstep(.42, .85, tosta));
  latte = mix(latte, C(58., 28., 14.), smoothstep(.86, 1., tosta) * .8);
  /* olio: pozzette lucide e aranciate */
  float olio = smoothstep(.52 - uGiallo * .14, .68, fbm(s * 6.5 + 21.)) * uCotta;
  latte = mix(latte, latte * C(255., 214., 140.), olio * .7);
  float rM = mix(mix(.46, .30, uCotta), .12, olio);

  /* focaccia: unta d'olio, dorata a chiazze, con le bolle abbrustolite */
  float bl = bolle(s * 9. + (n2 - .5) * 1.4 + 2., .46, 1.5) * (.35 + gruppi) + (n3 - .5) * .18;
  vec3 nudo = mix(uFondo, C(222., 164., 88.), smoothstep(.36, .74, n1 * .55 + n2 * .45) * uCotta); nudo = mix(nudo, nudo * C(255., 212., 130.), olio * .8);
  nudo = mix(nudo, C(186., 112., 48.), smoothstep(.06, .40, bl) * .8 * uCotta); nudo = mix(nudo, C(88., 44., 18.), smoothstep(.42, .86, bl) * .8 * uCotta);
  vec3 fondo = mix(nudo, sugo, m.y);
  float rF = mix(mix(rP * .8, .18, olio), mix(rS, .16, olio * .8), m.y);
  float cop = smoothstep(.02, .42, mz);
  vec3 dentro = mix(fondo, latte, cop);
  vec3 col = mix(dentro, pasta, orlo * (1. - cop));
  float ru = mix(mix(rF, rM, cop), rP, orlo * (1. - cop));
  col *= mix(vec3(1.), vec3(ao, ao * ao, ao * ao), .72);
  gl_FragColor = vec4(col, clamp(ru + (fine - .5) * .07, .06, 1.));
}`;
const IMPACCHETTA = /* glsl */ `
precision highp float; varying vec2 vUv; uniform sampler2D uAlt;
void main(){ float h = clamp(texture2D(uAlt, vUv).x * 4. + .5, 0., .99999), a = floor(h * 255.) / 255.; gl_FragColor = vec4(a, fract(h * 255.), 0., 1.); }`;

/** I quattro passaggi di cottura si preparano una volta per tutte le pizze: rifarli ogni volta fermerebbe la pagina */
const passaggi = new WeakMap<THREE.WebGLRenderer, { mats: THREE.ShaderMaterial[]; uniforms: Record<string, THREE.IUniform> }>();
function passaggiDi(renderer: THREE.WebGLRenderer) {
  let p = passaggi.get(renderer);
  if (!p) {
    const uniforms = Object.fromEntries(["uForma", "uCiuffi", "uN", "uSeme", "uVelo", "uSugo", "uCotta", "uBrace", "uGiallo", "uFondo", "uAlt", "uPend", "uPx", "uCampo", "uAsse"].map((k) => [k, { value: null }]));
    p = { uniforms, mats: [ALTEZZE, PENDENZE, COLORI, IMPACCHETTA].map((fragmentShader) => new THREE.ShaderMaterial({ uniforms, fragmentShader, depthTest: false, depthWrite: false, vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }" })) };
    passaggi.set(renderer, p);
  }
  return p;
}
export const provaForno = (renderer: THREE.WebGLRenderer): Prova => ({ cosa: quadri(passaggiDi(renderer).mats), camera: new THREE.OrthographicCamera() });
/** Inforna una ricetta: restituisce le superfici e la quota di ogni punto, che serve per appoggiarci gli ingredienti */
export async function inforna(renderer: THREE.WebGLRenderer, r: Ricetta, lato: number, ancheCruda = false): Promise<Infornata> {
  const forma = makeForma(r), rnd = caso(r.seme * 31 + 7);
  const ciuffi: THREE.Vector4[] = [];
  for (let i = 0; i < r.ciuffi[0]; i++) { // sparsi, non a griglia: di venti posti a caso si tiene il più libero
    let best = new THREE.Vector4(), lontano = -1;
    for (let k = 0; k < 20; k++) {
      const a = rnd() * TAU, q = Math.sqrt(rnd()) * 0.7, v = new THREE.Vector4(Math.cos(a) * q, Math.sin(a) * q, r.ciuffi[1] * lerp(0.62, 1.35, rnd()), 0);
      const d = Math.min(...ciuffi.map((o) => Math.hypot(o.x - v.x, o.y - v.y) - o.z * 0.4), 9);
      if (d > lontano) { lontano = d; best = v; }
    }
    ciuffi.push(best);
  }
  const dati = new Float32Array(NF * 4);
  for (let i = 0; i < NF; i++) dati.set([forma.Ri[i], forma.W[i], forma.H[i], forma.L[i]], i * 4);
  const tForma = new THREE.DataTexture(dati, NF, 1, THREE.RGBAFormat, THREE.FloatType);
  // le texture a virgola mobile piena non si interpolano ovunque: si converte in mezza precisione
  tForma.type = THREE.HalfFloatType;
  (tForma as unknown as { image: { data: Uint16Array } }).image.data = Uint16Array.from(dati, (v) => THREE.DataUtils.toHalfFloat(v));
  tForma.wrapS = THREE.RepeatWrapping; tForma.minFilter = tForma.magFilter = THREE.LinearFilter; tForma.needsUpdate = true;

  const cc = campo(forma), largoT = Math.min(4096, Math.round((lato * cc[0]) / cc[1] / 4) * 4), altoT = Math.round((largoT * cc[1]) / cc[0]);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quadro = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), sc = new THREE.Scene();
  quadro.frustumCulled = false; sc.add(quadro);
  const uniforms = {
    uForma: { value: tForma }, uCiuffi: { value: [...ciuffi, ...Array.from({ length: 48 - ciuffi.length }, () => new THREE.Vector4())] }, uN: { value: ciuffi.length },
    uSeme: { value: r.seme }, uVelo: { value: r.velo }, uSugo: { value: r.sugo }, uCotta: { value: 1 }, uBrace: { value: r.brace }, uGiallo: { value: r.giallo ?? 0 }, uFondo: { value: new THREE.Color(r.fondo ?? 0xf3dcae) },
    uAlt: { value: null as THREE.Texture | null }, uPend: { value: null as THREE.Texture | null }, uPx: { value: new THREE.Vector2(1 / largoT, 1 / altoT) }, uCampo: { value: new THREE.Vector2(...cc) }, uAsse: { value: forma.asse },
  };
  const { mats, uniforms: comuni } = passaggiDi(renderer);
  const rt = (w: number, h: number, tipo: THREE.TextureDataType, finale: boolean) => new THREE.WebGLRenderTarget(w, h, {
    type: tipo, depthBuffer: false, generateMipmaps: finale, minFilter: finale ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter, magFilter: THREE.LinearFilter, anisotropy: finale ? 8 : 1,
  });
  const Q = 256, QX = forma.asse ? 768 : Q, gradi = ancheCruda ? [1, 0] : [1];
  const piani = gradi.map((g) => {
    const alt = rt(largoT, altoT, THREE.HalfFloatType, true), col = rt(largoT, altoT, THREE.UnsignedByteType, true);
    col.texture.colorSpace = THREE.SRGBColorSpace;
    return { g, alt, col, quote: new Uint8Array(QX * Q * 4) };
  });
  const cuoci = async () => {
    const bozza = rt(largoT, altoT, THREE.HalfFloatType, false), piccolo = rt(QX, Q, THREE.UnsignedByteType, false);
    const passa = (m: THREE.Material, t: THREE.WebGLRenderTarget) => { quadro.material = m as THREE.MeshBasicMaterial; renderer.setRenderTarget(t); renderer.render(sc, cam); };
    for (const { g, alt, col, quote } of piani) {
      const old = renderer.getRenderTarget(), ae = renderer.autoClear; renderer.autoClear = true;
      for (const [k, u] of Object.entries(uniforms)) comuni[k].value = u.value;
      comuni.uCotta.value = g; comuni.uN.value = g ? ciuffi.length : 0; comuni.uAlt.value = null; comuni.uPend.value = null;
      passa(mats[0], bozza);
      comuni.uAlt.value = bozza.texture;
      passa(mats[1], alt);
      comuni.uPend.value = alt.texture;
      passa(mats[2], col);
      passa(mats[3], piccolo);
      renderer.setRenderTarget(old); renderer.autoClear = ae;
      await renderer.readRenderTargetPixelsAsync(piccolo, 0, 0, QX, Q, quote); // si aspetta la scheda video senza fermare la pagina
    }
    bozza.dispose(); piccolo.dispose();
  };
  await cuoci();
  const teglia = ({ alt, col, quote }: (typeof piani)[number]): Teglia => {
    const q = (i: number, j: number) => { const k = (Math.min(Q - 1, Math.max(0, j)) * QX + Math.min(QX - 1, Math.max(0, i))) * 4; return ((quote[k] + quote[k + 1] / 255) / 255 - 0.5) / 4; };
    return {
      alt: alt.texture, col: col.texture,
      quota(x, z) {
        const u = clamp01((x / cc[0] + 1) / 2) * QX - 0.5, v = clamp01((z / cc[1] + 1) / 2) * Q - 0.5, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j;
        return lerp(lerp(q(i, j), q(i + 1, j), a), lerp(q(i, j + 1), q(i + 1, j + 1), a), b);
      },
    };
  };
  return {
    forma, ciuffi, ricetta: r, cotta: teglia(piani[0]), cruda: piani[1] ? teglia(piani[1]) : null,
    /** Dopo che il telefono ha tolto e ridato la scheda video le superfici vanno rifatte */
    rifai: () => void cuoci(),
    dispose() { for (const { alt, col } of piani) { alt.dispose(); col.dispose(); } tForma.dispose(); quadro.geometry.dispose(); },
  };
}
