import * as THREE from "three";
import { LUCE, type Atto, type Luce, type Qualita, type Vista } from "./atto";
import { forno } from "./atti/forno";
import { impasto } from "./atti/impasto";
import { conchiglia, eclisse, metro, nuraghe } from "./atti/speciali";
import { stasera } from "./atti/stasera";
import { totalita, vistaEroe } from "./atti/totalita";
import { makeMondoBlu } from "./banco";
import { bus } from "./bus";
import { makeFinale } from "./finale";
import { provaForno } from "./forno";
import { DEG, clamp01, lerp, makeStudio, passo, piccolo as telefono, scalda, smooth, type V3 } from "./kit";
import { ECLISSE, makeCorona, makePalla } from "./luna";
import { makeNatura } from "./natura";
import { provaContatto } from "./pizza";

/* u = posizione nel racconto. Ogni atto i occupa [i, i+.5] mentre si legge e [i+.5, i+1] mentre si cammina verso il prossimo:
   le scene stanno in fila sullo stesso bancone e la camera non stacca mai. La luna dell'apertura scende e diventa la palla di pasta.
   Gli atti si costruiscono in sottofondo: se si arriva dove non è ancora pronto, la pietra resta in penombra finché non c'è */
const FABBRICHE: ((q: Qualita) => Promise<Atto>)[] = [totalita, impasto, forno, eclisse, nuraghe, conchiglia, metro, stasera];
/** dove sta ogni scena; il mare è attorno alla Conchiglia */
const POSTI: V3[] = [[0, 1.5, 0], [8, 0, 0], [17, 0, 0], [25.5, 0, 0], [35, 0, 0], [43.5, 0, 0], [53.5, 0, 0], [67.5, 0, 0]], MARE = 5;
const ATTESA: Vista = { az: -10, el: 24, t: [0, 0.3, 0], w: 2.8, h: 2.4 };
const ULTIMO = FABBRICHE.length - 1, PRIMA_DEL_MENU = ULTIMO - 1; // tra questi due c'è il menu, che copre la scena
export type Campo = { x: number; y: number; w: number; h: number };
export type MondoApi = { setTarget(u: number): void; pronto(n: number): boolean; setVisible(v: boolean): void; setCampi(c: Campo[]): void; resize(): void; dispose(): void };
type Opz = { reduced: boolean; tags: Record<string, HTMLElement | null>; onPrimo: () => void; onAperto: () => void; onFrame: (p: number) => void; onAtto: (n: number) => void };
const FOV = 26, TAN = Math.tan((FOV / 2) * DEG);

export function createMondo(canvas: HTMLCanvasElement, opts: Opz): MondoApi {
  const piccolo = telefono();
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance", stencil: false });
  renderer.toneMapping = THREE.NoToneMapping; renderer.toneMappingExposure = 1; // sviluppa il finale
  renderer.debug.checkShaderErrors = process.env.NODE_ENV !== "production"; // chiedere gli errori ferma la scheda video
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 90);
  const fx = makeFinale(renderer, scene, camera, piccolo), blu = makeMondoBlu(renderer, piccolo), luna = makePalla(piccolo), corona = makeCorona(renderer, piccolo ? 1024 : 2048), natura = makeNatura(POSTI, piccolo);
  blu.u.uMare.value.set(POSTI[5][0], MARE);
  // sempre tutte in scena: se cambia il numero di luci si ricompila ogni materiale
  const chiave = new THREE.DirectionalLight(), contro = new THREE.DirectionalLight(), cielo = new THREE.HemisphereLight();
  chiave.castShadow = true;
  chiave.shadow.mapSize.setScalar(piccolo ? 1024 : 2048);
  chiave.shadow.bias = -0.0005; chiave.shadow.normalBias = 0.013; chiave.shadow.radius = 4;
  Object.assign(chiave.shadow.camera, { near: 1, far: 24 });
  scene.add(blu.cielo, blu.lastra, luna.mesh, corona.mesh, natura.group, chiave, chiave.target, contro, contro.target, cielo);

  const atti: (Atto | undefined)[] = [], pronti: boolean[] = [], studio = makeStudio(renderer), rifletti = () => { scene.environment = studio.cuoci(LUCE.studio[0], LUCE.studio[1]); };

  /** come le ombre disegnano ogni forma: una o tante copie, un lato o due, con tinta o con buchi. Stessi parametri di three, così i programmi sono gli stessi */
  const ombre = new THREE.Group(), pezzo = new THREE.PlaneGeometry(), bianco = new THREE.Texture();
  for (const o of [{ side: THREE.BackSide }, { side: THREE.DoubleSide }, { side: THREE.DoubleSide, alphaTest: 0.5 }, { side: THREE.BackSide, map: bianco }, { side: THREE.DoubleSide, map: bianco }]) { const m = new THREE.MeshDepthMaterial(o); ombre.add(new THREE.Mesh(pezzo, m)); if (!("map" in o)) ombre.add(new THREE.InstancedMesh(pezzo, m.clone(), 1)); }
  if (luna.mesh.customDepthMaterial) ombre.add(new THREE.Mesh(luna.mesh.geometry, luna.mesh.customDepthMaterial));

  /* ── misure ── */
  let W = 1, H = 1, stretto = false, dpr = Math.min(devicePixelRatio || 1, piccolo ? 1.75 : 2), campi: Campo[] = [];
  function resize() {
    W = canvas.clientWidth || innerWidth; H = canvas.clientHeight || innerHeight; stretto = W / H < 0.8;
    dpr = Math.min(dpr, Math.sqrt(2.7e6 / (W * H)));
    renderer.setPixelRatio(dpr); renderer.setSize(W, H, false);
    fx.misura(Math.round(W * dpr), Math.round(H * dpr));
    camera.aspect = W / H;
  }

  /* ── dove si guarda ── */
  type Posa = { az: number; el: number; r: number; t: V3; c: Campo };
  const T = new THREE.Vector3(), V = new THREE.Vector3();
  /** La distanza è quella che fa stare il soggetto nel riquadro che la pagina gli lascia */
  function posa(n: number, k: number): Posa {
    const c = campi[n] ?? { x: 0, y: 0, w: W, h: H }, a = atti[n], v = a ? a.vista(k, stretto) : n ? ATTESA : vistaEroe(k, stretto), p = POSTI[n];
    return { az: v.az * DEG, el: v.el * DEG, r: Math.max((v.w * H) / (2 * TAN * c.w), (v.h * H) / (2 * TAN * c.h)), t: [p[0] + v.t[0], p[1] + v.t[1], p[2] + v.t[2]], c };
  }
  /** Da una scena all'altra: un passo di lato, un po' indietro, senza staccare */
  function cammina(a: Posa, b: Posa, s: number): Posa {
    const q = (x: number, y: number) => lerp(x, y, s), arco = Math.sin(Math.PI * s);
    return { az: q(a.az, b.az), el: q(a.el, b.el), r: q(a.r, b.r) * (1 + arco * 0.10), t: [q(a.t[0], b.t[0]), q(a.t[1], b.t[1]), q(a.t[2], b.t[2])], c: { x: q(a.c.x, b.c.x), y: q(a.c.y, b.c.y), w: q(a.c.w, b.c.w), h: q(a.c.h, b.c.h) } };
  }
  function inquadra({ az, el, r, t, c }: Posa) {
    T.set(...t);
    camera.position.set(T.x + Math.sin(az) * Math.cos(el) * r, T.y + Math.sin(el) * r, T.z + Math.cos(az) * Math.cos(el) * r);
    camera.lookAt(T);
    camera.setViewOffset(W, H, W / 2 - (c.x + c.w / 2), H / 2 - (c.y + c.h / 2), W, H);
    camera.updateMatrixWorld();
  }

  /* ── luci: una sola serie, che cammina con la camera e sfuma da una scena all'altra ── */
  const C2 = new THREE.Color(), tinta = (dove: THREE.Color, a: THREE.ColorRepresentation, b: THREE.ColorRepresentation, s: number) => { dove.set(a); if (s) dove.lerp(C2.set(b), s); };
  const verso = (l: THREE.DirectionalLight, az: number, el: number) => {
    l.target.position.copy(T);
    l.position.set(T.x + Math.sin(az * DEG) * Math.cos(el * DEG) * 12, T.y + Math.sin(el * DEG) * 12, T.z + Math.cos(az * DEG) * Math.cos(el * DEG) * 12);
  };
  function illumina(a: Luce, b: Luce, s: number, az: number, forza: number, via: number) {
    tinta(chiave.color, a.chiave[0], b.chiave[0], s); tinta(contro.color, a.contro[0], b.contro[0], s); tinta(cielo.color, a.cielo[0], b.cielo[0], s); tinta(cielo.groundColor, a.cielo[1], b.cielo[1], s);
    chiave.intensity = lerp(a.chiave[1], b.chiave[1], s) * forza; contro.intensity = lerp(a.contro[1], b.contro[1], s) * forza; cielo.intensity = lerp(a.cielo[2], b.cielo[2], s) * forza; scene.environmentIntensity = lerp(a.studio[2], b.studio[2], s) * forza;
    verso(chiave, az + 180 + lerp(a.chiave[2], b.chiave[2], s), lerp(a.chiave[3], b.chiave[3], s)); verso(contro, az + lerp(a.contro[2], b.contro[2], s), lerp(a.contro[3], b.contro[3], s));
    scene.environmentRotation.set(0, az * DEG, 0);
    const o = lerp(a.ombra, b.ombra, s) + via, z = chiave.shadow.camera; // mentre si cammina le ombre devono coprire tutte e due le scene
    if (Math.abs(z.right - o) > 1e-3) { Object.assign(z, { left: -o, right: o, top: o, bottom: -o }); z.updateProjectionMatrix(); }
  }
  /** la pietra sotto la scena n: sagoma, farina, faretto. posata: 0 finché l'oggetto è in aria */
  function apparecchia(posto: 0 | 1, n: number, k: number, az: number, luce: number, posata = 1) {
    const b = atti[n]?.banco, [px, , pz] = POSTI[n], { uPz, uAltro, uLume, uFuoco } = blu.u;
    if (!b) { uPz.value[posto].set(px, pz, 0, -9); uAltro.value[posto].set(0, 0); uLume.value[posto].set(px, pz, 1, 0); return; }
    const [x, z, asse, raggio, alto] = b.pezzo, un = raggio > 0 ? raggio : 1, [d, giro, r, f] = b.lume?.(k) ?? [0, 0, 1, 0], g = az + (180 + giro) * DEG;
    uPz.value[posto].set(px + x, pz + z, asse, lerp(-0.7, raggio, posata)); uAltro.value[posto].set(alto, b.farina ?? 0);
    uLume.value[posto].set(px + x + Math.sin(g) * d * un, pz + z + Math.cos(g) * d * un, r * un, f * luce);
    if (b.fuoco) uFuoco.value.set(px + b.fuoco[0], pz + b.fuoco[1], b.fuoco[2], b.fuoco[3] * luce);
  }

  /* ── la luna: sta appesa a chi guarda, copre la pizza e se ne va in un angolo; poi scende e si posa ── */
  const L = new THREE.Vector3();
  function muoviLuna(i: number, tr: number, coperta: number, p: Posa, time: number) {
    const su = i < 1 || (i === 1 && tr < 1); luna.mesh.visible = su; corona.mesh.visible = false; ECLISSE.value.set(99, 0, 1, 0.1);
    if (!su) return;
    const lu = luna.u; let scala = 1;
    if (i === 0) {
      const { c, r } = p, px = (2 * TAN) / H, m = 1 - coperta, va = smooth(m), pizza = 1.10 / (r - 0.1) / px; // m: quanto si è già scostata; pizza: il suo raggio sullo schermo
      const dx = va * (c.w * 0.5 - pizza * 0.16), dy = va * (-c.h * 0.5 + pizza * 0.16) * (0.6 + 0.4 * m) - Math.sin(m * Math.PI) * c.h * 0.03, d = lerp(r * 0.42, r * 0.90, va), raggio = lerp(pizza * 1.02, pizza * 0.22, va ** 0.8);
      L.set(dx * px * d, -dy * px * d, -d).applyMatrix4(camera.matrixWorld);
      const atterra = tr > 0 ? smooth(tr) : 0; scala = lerp((raggio * px * d) / 0.4, 1, atterra);
      if (atterra) { const [x, , z] = POSTI[1]; L.set(lerp(L.x, x, atterra), lerp(L.y, 0.37, atterra ** 1.5) + Math.sin(atterra * Math.PI) * 0.25, lerp(L.z, z, atterra)); }
      // l'ombra corre davanti alla luna e spazza la pizza
      const o = va * 1.95; if (tr === 0) ECLISSE.value.set((dx * px * r) * o, (-dy * px * r) * o, 1.16, 0.05 + 0.30 * m);
      const kc = (1 - passo(0.02, 0.55, m)) * (tr > 0 ? 0 : 1);
      if (kc > 0.003) { const v = corona.mesh; v.visible = true; v.quaternion.copy(camera.quaternion); v.position.copy(L).addScaledVector(V.set(0, 0, -1).applyQuaternion(camera.quaternion), 0.06); v.scale.setScalar((raggio * px * (d + 0.06)) * 0.985); const n = Math.hypot(dx, dy) || 1; corona.u.uV.value.set(n > 1 ? -dx / n : -0.72, n > 1 ? dy / n : -0.69); }
      corona.u.uA.value = kc * 1.15; corona.u.uD.value = passo(0.015, 0.07, m) * (1 - passo(0.10, 0.34, m)) * 1.1; corona.u.uGiro.value = time * 0.012;
      lu.uOrlo.value = kc * 0.55; lu.uAcceso.value = 0.02 + 0.98 * passo(0.08, 0.62, m); lu.uLuna.value = 1 - passo(0.25, 0.92, tr); lu.uS.value = 0; luna.mesh.rotation.y = 0.6 + time * 0.03;
    } else { L.set(POSTI[1][0], 0.37, POSTI[1][2]); lu.uLuna.value = 0; lu.uOrlo.value = 0; lu.uAcceso.value = 1; }
    luna.mesh.scale.setScalar(scala); luna.mesh.position.copy(L); luna.mesh.position.y -= lerp(0.37, 0.4, lu.uLuna.value) * scala;
  }

  /* ── preparazione: il primo disegno di ogni materiale ferma la scena, quindi lo si fa prima, uno per fotogramma ── */
  const coda: THREE.Object3D[] = [], viste = new Set<string>(), prova = new THREE.Group();
  prova.scale.setScalar(1e-4); scene.add(prova);
  const prepara = (radice: THREE.Object3D) => radice.traverse((o) => {
    const { material, geometry } = o as THREE.Mesh;
    if (!material || !geometry) return;
    const chi = `${(material as THREE.Material).uuid} ${geometry.uuid}`;
    if (viste.has(chi)) return;
    viste.add(chi);
    const c = o.clone(false);
    c.position.setScalar(0); c.visible = true; c.frustumCulled = false;
    if (o instanceof THREE.Mesh && o.customDepthMaterial) (c as THREE.Mesh).customDepthMaterial = o.customDepthMaterial;
    coda.push(c);
  });

  let target = 0, u = 0, raf = 0, last = 0, visible = true, disposed = false, pronto = false, salta = true, attesa = 0;
  let time = 0, p = 0, drag = 0, lento = 0, apri = 0, aperto = false, acceso = -1, mosso = 0, lavoro = 0, fatica = false, conta = 0, accesa = false;
  const larghe: Record<string, number> = {}, saliti: Record<string, number> = {}, mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  const onMouse = (e: PointerEvent) => { if (e.pointerType === "mouse") { mouse.x = e.clientX / innerWidth - 0.5; mouse.y = e.clientY / innerHeight - 0.5; } };
  addEventListener("pointermove", onMouse, { passive: true });
  function frame(now: number) {
    raf = 0;
    if (disposed || !visible || document.hidden) return;
    // schermi a 120 Hz: metà dei fotogrammi, ma tutti alla stessa distanza. E dopo venti secondi senza un gesto ne bastano trenta al secondo
    const riposo = now - mosso > 20000;
    if (now - last < (riposo ? 30 : 9.5)) { raf = requestAnimationFrame(frame); return; }
    const raw = Math.max(0, now - last) / 1000, dt = Math.min(raw || 0.016, 1 / 30);
    last = now; time += opts.reduced ? 0 : dt;
    const segui = (v: number) => 1 - Math.exp(-v * dt);
    fx.u.uTempo.value = blu.u.uTempo.value = time;

    for (const c of prova.children.slice()) { prova.remove(c); if (c instanceof THREE.InstancedMesh) c.dispose(); }
    for (let n = pronto ? 1 : 4; n && coda.length; n--) prova.add(coda.shift()!);
    if (pronto && !riposo && raw < 0.2 && now - lavoro > 200) lento = lerp(lento, raw > 0.022 ? 1 : 0, 0.02); // se la macchina fatica cala la risoluzione, non la scena. I fotogrammi persi per costruire non contano
    if (lento > (dpr > 1.1 ? 0.35 : 0.6) && dpr > 0.8) { dpr = Math.max(0.8, dpr - 0.2); lento = 0; fatica = true; resize(); }

    u = opts.reduced || salta || Math.abs(target - u) > 2.5 ? target : lerp(u, target, segui(7.5));
    salta = false;
    p = lerp(p, bus.press ? 1 : 0, segui(bus.press ? 3.4 : 2.2));
    if (!bus.press && p < 0.0005) p = 0;
    if (Math.abs(target - u) > 0.002 || p || bus.dragging || Math.abs(bus.drag) > 0.002 || apri < 1 || attesa || Math.abs(mouse.x - mouse.sx) + Math.abs(mouse.y - mouse.sy) > 0.004) mosso = now;
    if (pronto) apri = opts.reduced || u > 0.6 ? 1 : Math.min(1, apri + Math.min(raw, 0.1) / 3.0);
    if (!aperto && apri > 0.45) { aperto = true; opts.onAperto(); }

    /* ── quale atto, a che punto ── */
    const i = Math.min(ULTIMO, Math.floor(u + 1e-4)), f = Math.max(0, u - i), tr = i >= PRIMA_DEL_MENU ? 0 : clamp01((f - 0.5) * 2), n = tr < 0.5 ? i : i + 1, s = opts.reduced ? (tr < 0.5 ? 0 : 1) : tr * tr * tr * (tr * (tr * 6 - 15) + 10);
    mouse.sx = lerp(mouse.sx, opts.reduced ? 0 : mouse.x, segui(3)); mouse.sy = lerp(mouse.sy, opts.reduced ? 0 : mouse.y, segui(3));
    drag = lerp(drag, bus.drag, segui(9)); if (!bus.dragging) bus.drag = lerp(bus.drag, 0, segui(0.9));
    attesa = pronti[n] ? lerp(attesa, 0, segui(3)) : lerp(attesa, 1, segui(5)); if (attesa < 0.004) attesa = 0;
    if (n !== acceso) { acceso = n; opts.onAtto(n); }

    /* ── le scene in vista: quella che si lascia e quella dove si va ── */
    const k = i >= PRIMA_DEL_MENU ? f : clamp01(f * 2), coperta = i === 0 && tr === 0 ? (opts.reduced ? smooth(p) : Math.max(1 - passo(0, 1, apri), smooth(p))) : 0;
    const comune = { dt, time, drag, mx: mouse.sx, my: mouse.sy, stretto, fermo: opts.reduced };
    atti.forEach((a, x) => {
      if (!a) return; const qui = x === i || (tr > 0 && x === i + 1); a.group.visible = qui && !!pronti[x]; if (!qui) return;
      a.update({ ...comune, k: x === i ? k : 0, e: x === i ? tr : tr - 1, p: x === n ? (x ? p : coperta) : 0 });
    });
    const v = tr > 0 ? cammina(posa(i, 1), posa(i + 1, 0), s) : posa(i, k), az0 = v.az;
    v.az += mouse.sx * 7 * DEG + drag; v.el = Math.min(1.45, Math.max(0.01, v.el + mouse.sy * 5 * DEG + coperta * 23 * DEG)); if (n) v.r *= 1 - p * 0.03;
    inquadra(v);
    const luce = 1 - attesa, buio = (1 - coperta * 0.94) * (1 - attesa * 0.55), A = atti[i]?.luce ?? LUCE, B = tr > 0 ? atti[i + 1]?.luce ?? LUCE : A;
    illumina(A, B, s, v.az / DEG, luce, tr > 0 ? Math.sin(Math.PI * s) * 4 : 0);
    blu.u.uFuoco.value.w = 0; blu.u.uMezzo.value = tr > 0 ? (POSTI[i][0] + POSTI[i + 1][0]) / 2 : 1e4; blu.lastra.position.x = T.x;
    apparecchia(0, i, k, az0, luce); if (tr > 0) apparecchia(1, i + 1, 0, az0, luce, i ? 1 : passo(0.72, 1, tr));
    muoviLuna(i, tr, coperta, v, time); natura.mostra(i, tr > 0, 1 - coperta * 0.97);
    blu.chiaro(v.az / DEG + 180, v.el / DEG); blu.u.uBuio.value = buio;
    blu.u.uInv.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
    const ef = atti[n]?.effetti; fx.u.uAfa.value = opts.reduced ? 0 : (ef?.afa ?? 0) * (1 - (tr < 0.5 ? tr : 1 - tr) * 2); fx.u.uLuce.value = 1 + (ef?.lampo ?? 0);
    fx.u.uFuoco.value.set(v.r - 0.12, lerp(atti[i]?.apertura ?? 0.05, tr > 0 ? atti[i + 1]?.apertura ?? 0.05 : 0, tr > 0 ? s : 0) + (tr > 0 ? Math.sin(Math.PI * s) * 0.05 : 0));
    // le ombre costano quanto un'altra scena: a camera ferma le pizze girano così piano che basta rifarle ogni tre fotogrammi
    renderer.shadowMap.autoUpdate = conta++ % (atti[n]?.vivo || prova.children.length ? 1 : now - mosso > 400 ? 3 : fatica ? 2 : 1) === 0;
    fx.disegna(atti.some((a) => a?.group.visible && a.effetti?.granelli));

    /* ── etichette ── */
    const fk = n === i ? k : 0, fe = n === i ? tr * 2 : (tr - 1) * 2, et = (pronti[n] && atti[n]?.etichette) || {}, posti: [number, number, number][] = [];
    for (const id in opts.tags) {
      const el2 = opts.tags[id], d = et[id];
      if (!el2) continue;
      const quando = d ? passo(d[0], d[0] + 0.06, fk + Math.min(0, fe)) * (1 - passo(d[1] - 0.06, d[1], fk + Math.max(0, fe))) : 0;
      const q = d && quando > 0.001 ? V.copy(d[2]()).project(camera) : V, o = quando && quando * (1 - passo(1, 1.06, Math.abs(q.x))); // ciò che è uscito di lato non ha più etichetta
      if (el2.dataset.o !== o.toFixed(2)) { el2.dataset.o = o.toFixed(2); el2.style.opacity = o.toFixed(3); el2.style.visibility = o < 0.01 ? "hidden" : "visible"; }
      if (o < 0.01 || !d) continue;
      // dentro lo schermo; e se due cartellini si coprono, il secondo sale con un gambo più lungo
      const lato = d[3] ?? 0, mezza = (larghe[id] ??= (el2.firstElementChild as HTMLElement).offsetWidth / 2), prima = lato < 0 ? mezza * 2 + 34 : lato ? 8 : mezza + 10, dopo = lato > 0 ? mezza * 2 + 34 : lato ? 8 : mezza + 10;
      const x = Math.min(W - dopo, Math.max(prima, ((q.x + 1) / 2) * W)), y = ((1 - q.y) / 2) * H;
      if (!lato) { let su = 0; for (const [px, py, pm] of posti) if (Math.abs(px - x) < pm + mezza + 6 && Math.abs(py - (y - su)) < 36) su = y - py + 38; posti.push([x, y - su, mezza]); saliti[id] = lerp(saliti[id] ?? su, su, segui(8)); el2.style.setProperty("--su", `${saliti[id].toFixed(1)}px`); }
      el2.dataset.lato ??= String(lato); el2.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
    }
    opts.onFrame(p);
    raf = requestAnimationFrame(frame);
  }
  const via = () => { if (!raf && accesa && visible && !document.hidden && !disposed) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  document.addEventListener("visibilitychange", via);
  const rifai = () => { blu.cuoci(); corona.cuoci(); rifletti(); atti.forEach((x) => x?.inf?.rifai()); via(); };
  canvas.addEventListener("webglcontextrestored", rifai);

  resize();
  /* ── accensione: i materiali di base si chiedono tutti insieme e si aspetta senza fermare la pagina; intanto c’è l’eclissi in fotografia ── */
  const base = scalda(renderer, [...fx.prove, blu.prova, corona.prova, provaForno(renderer), provaContatto()]);
  const accensione = (async () => {
    await scalda(renderer, studio.prove()); if (disposed) return;
    rifletti(); scene.add(ombre);
    const scena = fx.compila(scene); await base; await scena; if (disposed) return;
    scene.remove(ombre); blu.cuoci(); corona.cuoci(); prepara(blu.lastra); prepara(luna.mesh); prepara(corona.mesh);
    accesa = true; via(); opts.onPrimo();
  })();
  /** Gli ingredienti sparsi si scaricano fino a due scene avanti a chi guarda, non tutti subito */
  const forniti = new Set<number>(), rifornisci = (sola?: number) => Promise.all(POSTI.map((_, i) => {
    if (forniti.has(i) || (sola === undefined ? i < target - 1.5 || i > target + 2 : i !== sola)) return;
    forniti.add(i); return natura.carica(i, async (o) => { await fx.compila(o); prepara(o); });
  }));
  /* ── cantiere: un atto alla volta, a pezzi. Il primo apre il sito, gli altri si fanno mentre si guarda ── */
  let inCorso = 0;
  const giro = () => new Promise<void>((ok) => { if (document.hidden) setTimeout(ok, 30); else requestAnimationFrame(() => setTimeout(ok, 0)); });
  /** Mentre chi guarda si muove si lavora solo alla scena che ha davanti o a quella dopo: il resto aspetta che si fermi. Se però è lui ad aspettare una scena (attesa), si va avanti senza pause */
  const pausa = async () => { do await giro(); while (!disposed && pronto && !attesa && Math.abs(inCorso - target - 0.5) > 1 && performance.now() - mosso < 260); lavoro = performance.now(); };
  const q: Qualita = { renderer, piccolo, pausa, luna, obiettivo: fx.obiettivo, ...(piccolo ? { mappa: 1024, raggi: 64, giri: 220 } : { mappa: 2048, raggi: 92, giri: 340 }) };
  void (async () => {
    await base;
    const t0 = performance.now(), daFare = FABBRICHE.map((_, i) => i);
    while (daFare.length && !disposed) {
      // prima quello che si sta per vedere
      const qui = Math.floor(target + 0.5), i = daFare.reduce((m, x) => (Math.abs(x - qui) + (x < qui ? 0.5 : 0) < Math.abs(m - qui) + (m < qui ? 0.5 : 0) ? x : m));
      daFare.splice(daFare.indexOf(i), 1); inCorso = i;
      await pausa(); if (disposed) return;
      const vere = pronto ? null : rifornisci(i), a = await FABBRICHE[i](q); if (disposed) return;
      a.group.visible = false; a.group.position.set(...POSTI[i]); atti[i] = a; scene.add(a.group);
      await accensione; await pausa(); if (disposed) return;
      await Promise.race([fx.compila(a.group), new Promise((ok) => setTimeout(ok, 6000))]);
      if (disposed) return;
      prepara(a.group);
      while (coda.length && !disposed) { if (!visible || document.hidden) coda.length = 0; await pausa(); }
      if (vere) await Promise.race([vere, new Promise((ok) => setTimeout(ok, 1200))]);
      pronti[i] = true; pronto = true; via(); rifornisci();
      if (process.env.NODE_ENV !== "production") console.info("atto", i, "pronto a", Math.round(performance.now() - t0), "ms");
    }
  })();

  return {
    setTarget(n) { target = n; if (pronto) void rifornisci(); },
    pronto: (n) => !!pronti[n],
    setVisible(n) { if (n && !visible) salta = true; visible = n; if (n) via(); },
    setCampi(c) { campi = c; },
    resize,
    dispose() {
      disposed = true; cancelAnimationFrame(raf);
      removeEventListener("pointermove", onMouse); document.removeEventListener("visibilitychange", via); canvas.removeEventListener("webglcontextrestored", rifai);
      scene.traverse((o) => { if (o instanceof THREE.Mesh || o instanceof THREE.Points) { o.geometry.dispose(); for (const m of Array.isArray(o.material) ? o.material : [o.material]) m.dispose(); } });
      blu.dispose(); corona.dispose(); studio.dispose(); atti.forEach((a) => a?.inf?.dispose()); fx.dispose(); renderer.dispose();
    },
  };
}
