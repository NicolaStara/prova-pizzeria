import * as THREE from "three";

export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => t * t * (3 - 2 * t);
/** Quanto si è passati da a a b, morbido ai due capi */
export const passo = (a: number, b: number, x: number) => smooth(clamp01((x - a) / (b - a)));
export const TAU = Math.PI * 2;
export const DEG = Math.PI / 180;
/** Schermo da telefono: meno triangoli, trame più piccole */
export const piccolo = () => Math.min(innerWidth, innerHeight) < 600;

/** Caso ripetibile: con lo stesso seme esce sempre la stessa pizza */
export function caso(seme: number) {
  let a = seme | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Rumore usato nei disegni delle superfici e nei materiali */
export const RUMORE = /* glsl */ `
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 h22(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float h31(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
float vn3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
  mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
const mat2 GIRA = mat2(.8, .6, -.6, .8);
float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 5; i++){ s += a * vn(p); p = GIRA * p * 2.03 + 17.1; a *= .5; } return s / .97; }
float f3(vec2 p){ return (vn(p) * .5 + vn(GIRA * p * 2.03 + 17.1) * .25 + vn(p * 4.1 + 51.7) * .16) / .91; } /* come fbm, a tre ottave: per le superfici grandi */
/* distanza dal centro della cella più vicina, e un numero a caso per cella */
vec2 celle(vec2 p){ vec2 i = floor(p), f = fract(p); float d = 9.; vec2 c = vec2(0.);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){ vec2 g = vec2(x, y), o = h22(i + g); float q = length(g + o - f); if (q < d){ d = q; c = i + g; } }
  return vec2(d, h21(c + 7.7)); }
/* bolle tonde sparse: ogni cella ne ha una o nessuna, e dove si toccano si fondono senza tagli. quante 0-1 */
float bolle(vec2 p, float quante, float stretta){ vec2 i = floor(p), f = fract(p); float s = 0.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){ vec2 g = vec2(x, y), o = h22(i + g); float q = length(g + o - f), k = h21(i + g + 3.3);
    s += pow(max(0., 1. - q * q * stretta * (1. + k * 1.5)), 1.6) * smoothstep(1. - quante, 1.15 - quante, k + .15 * o.x); }
  return s; }
`;

/** Studio fotografico caldo: ciò che olio, formaggio e pomodoro riflettono */
/** Una cosa da preparare e la camera che la guarda; schermo: si disegna direttamente sulla pagina */
export type Prova = { cosa: THREE.Object3D; camera: THREE.Camera; schermo?: boolean };
const TELA = new THREE.WebGLRenderTarget(4, 4);
/** Prepara tanti materiali insieme e aspetta senza fermare la pagina. Alla prima visita ognuno costa alla scheda video un decimo di secondo: chiesti uno alla volta, al primo uso, bloccavano tutto per tre secondi */
export async function scalda(renderer: THREE.WebGLRenderer, prove: Prova[]) {
  const old = renderer.getRenderTarget(), attese = prove.map(({ cosa, camera, schermo }) => { renderer.setRenderTarget(schermo ? null : TELA); return renderer.compileAsync(cosa, camera); });
  renderer.setRenderTarget(old); await Promise.all(attese);
}
/** Un quadro per ogni materiale che si disegna a tutto campo */
export const quadri = (mm: THREE.Material[]) => { const s = new THREE.Scene(), g = new THREE.PlaneGeometry(2, 2); s.add(...mm.map((m) => new THREE.Mesh(g, m))); return s; };

export function makeStudio(renderer: THREE.WebGLRenderer) {
  const s = new THREE.Scene();
  const su = { value: new THREE.Color() }, giu = { value: new THREE.Color() };
  s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.ShaderMaterial({
    uniforms: { su, giu }, side: THREE.BackSide,
    vertexShader: "varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: "varying vec3 d; uniform vec3 su, giu; void main(){ gl_FragColor = vec4(mix(giu, su, smoothstep(-.35, .75, normalize(d).y)), 1.); }",
  })));
  const pannello = (w: number, h: number, p: V3, rgb: V3) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(...rgb), side: THREE.DoubleSide, toneMapped: false }));
    m.position.set(...p); m.lookAt(0, 0, 0); s.add(m);
  };
  // finestra grande dietro, a riquadri: sul formaggio unto disegna riflessi veri, non puntini
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) pannello(2.5, 2, [-4.6 + i * 2.8, 3.6 + j * 2.2, -6.5], [9, 8.2, 7]);
  pannello(1.4, 6, [7.5, 3, -1.5], [3.4, 2.5, 1.6]);
  pannello(5, 1.2, [2, 6.5, 4], [1.6, 1.5, 1.4]);
  const pm = new THREE.PMREMGenerator(renderer);
  let rt: THREE.WebGLRenderTarget | null = null;
  return {
    /** compresi i materiali interni dei riflessi: se una versione nuova di three li spostasse, si preparerebbero al primo uso */
    prove(): Prova[] {
      const dentro = pm as unknown as { _setSize?(n: number): void; _allocateTargets?(): THREE.WebGLRenderTarget; _blurMaterial?: THREE.Material; _ggxMaterial?: THREE.Material }, camera = new THREE.PerspectiveCamera();
      dentro._setSize?.(256); dentro._allocateTargets?.().dispose();
      return [{ cosa: s, camera }, { cosa: quadri([dentro._blurMaterial, dentro._ggxMaterial, new THREE.MeshBasicMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false })].filter((m) => !!m)), camera }];
    },
    cuoci(alto: THREE.ColorRepresentation, basso: THREE.ColorRepresentation) {
      su.value.set(alto); giu.value.set(basso);
      const old = rt;
      rt = pm.fromScene(s, 0.02);
      old?.dispose();
      return rt.texture;
    },
    dispose() {
      rt?.dispose(); pm.dispose();
      s.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); o.material.dispose(); } });
    },
  };
}
