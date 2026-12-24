import * as THREE from "three";
import { LUCE, type Atto, type Qualita } from "../atto";
import { cibo, trama } from "../cibo";
import { makeForno } from "../cupola";
import { BUFALINA, condisciBufalina, istanze, posa, segna } from "../dispensa";
import { inforna } from "../forno";
import { RUMORE, TAU, lerp, passo } from "../kit";
import { BASE, makePizza, ombreggia } from "../pizza";
import { makePolvere } from "../scenografia";

/** Un pezzo di bufala strappato a mano */
function pezzoBufala(): [THREE.BufferGeometry, THREE.Material] {
  const g = trama(26, 18, (u, v) => {
    const a = u * TAU, f = v * Math.PI, d = 1 + 0.10 * Math.sin(a * 2 + 1) * Math.sin(f) + 0.07 * Math.sin(a * 3 + f * 4) + 0.05 * Math.sin(a * 5 - f * 6 + 2) * Math.sin(f);
    return [Math.cos(a) * Math.sin(f) * d, Math.cos(f) * 0.62 * d, Math.sin(a) * Math.sin(f) * d];
  }, true);
  return [g, cibo({ roughness: 0.3, luce: 0.12, glsl: `
    float n = vn3(o * 2.4 + s * 9.), f = fbm(o.xz * 5. + o.y * 3. + s * 4.);
    col = mix(C(255., 251., 243.), C(246., 236., 214.), n); h = f * .008 + vn3(o * vec3(7., 18., 7.)) * .003; ru = mix(.16, .42, f);` })];
}

const ORBITE = [1.42, 1.72, 2.12, 2.55], ZF = -4.4; // sugo, bufala, ciliegino, basilico; dove sta il forno
/** 2 · In orbita la Bufalina si compone, poi entra nel forno: la bocca accesa è il sole */
export async function forno(q: Qualita): Promise<Atto> {
  const { piccolo } = q, group = new THREE.Group(), inf = await inforna(q.renderer, BUFALINA, piccolo ? 1024 : 2048, true);
  await q.pausa();
  const pz = makePizza(inf, { raggi: Math.round(q.raggi * 0.85), giri: Math.round(q.giri * 0.8) }), disco = new THREE.Group();
  await q.pausa();
  disco.add(pz.group); group.add(disco);
  const cond = condisciBufalina(inf, disco), buf = istanze([pezzoBufala()], inf.ciuffi.length, disco);
  { // le ombre di contatto si prendono coi pomodorini già al loro posto
    cond.pp.forEach((_, i) => { const f = cond.pomo(i); posa(cond.pomi, i, f.x, f.y, f.z, f.rx, f.ry, f.rz, 1); }); segna(cond.pomi);
    disco.traverse((o) => { if (o instanceof THREE.InstancedMesh && cond.pomi.includes(o)) o.layers.enable(1); else o.layers.disable(1); }); ombreggia(q.renderer, inf, disco, pz.contatto);
  }
  const casa = makeForno(piccolo); casa.group.position.set(0, 0.06, ZF); group.add(casa.group);
  { // sotto la cupola la pietra resta al buio: il forno pesa sul bancone
    const o = new THREE.Mesh(new THREE.CircleGeometry(casa.R * 1.5, 64).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: "varying vec2 v; void main(){ v = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader: "varying vec2 v; void main(){ gl_FragColor = vec4(vec3(.0006, .0010, .0040), smoothstep(1., .58, length(v)) * .94); }" }));
    o.position.set(0, 0.004, ZF - casa.R - 0.55); o.renderOrder = -5; group.add(o);
  }
  await q.pausa();
  const uG = { value: 0 }, mSugo = cibo({ roughness: 0.16, luce: 0.12, glsl: "float n = vn3(o * 9.); col = mix(C(168., 26., 4.), C(222., 74., 10.), n); h = n * .012; ru = .14 + n * .16;" }), base = mSugo.onBeforeCompile;
  mSugo.onBeforeCompile = (sh, r) => {
    base.call(mSugo, sh, r); sh.uniforms.uG = uG;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>\nuniform float uG; ${RUMORE}`)
      .replace("vO = position;", "transformed = position * (1. + (vn3(position * 7. + uG * .9) - .5) * .5); vO = position;");
  };
  const goccia = new THREE.Mesh(new THREE.SphereGeometry(0.2, 48, 32), mSugo);
  goccia.castShadow = true; disco.add(goccia);
  const cerchi = ORBITE.map((r, i) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.0035, 6, 200).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf6d21e, transparent: true, depthWrite: false }));
    m.rotation.set(0.10 * Math.cos(i * 1.9), 0, 0.10 * Math.sin(i * 1.9)); m.position.y = 0.16; group.add(m);
    return m;
  });
  const faville = makePolvere(piccolo ? 90 : 200, [5, 3.4, 5], 0xff8a2a, 1.4); faville.u.uSu.value = 0.35; faville.mesh.position.set(0, 1.2, ZF + 1.6); group.add(faville.mesh);

  const P = new THREE.Vector3(), O = new THREE.Vector3(), ancore = [0, 1, 2, 3].map(() => new THREE.Vector3()), nelMondo = new THREE.Vector3(), qui = (i: number) => () => group.localToWorld(nelMondo.copy(ancore[i]));
  const inOrbita = (giro: number, i: number) => O.set(Math.cos(giro) * ORBITE[i], 0, Math.sin(giro) * ORBITE[i]).applyEuler(cerchi[i].rotation).setY(O.y + 0.16);
  /** scende con un arco: prima si alza, poi cade al suo posto */
  const cala = (x: number, y: number, z: number, t: number) => { const s = t * t * (3 - 2 * t); return P.set(lerp(O.x, x, s), lerp(O.y, y, t ** 2.4) + Math.sin(t * Math.PI) * 0.5, lerp(O.z, z, s)); };
  const effetti = { afa: 0, lampo: 0 }, pezzo: [number, number, number, number, number] = [0, 0, 0, 1, 0.1];
  let giro = 0;
  /** quanto è dentro il forno */
  const dentro = (k: number) => passo(0.46, 0.62, k) * (1 - passo(0.80, 0.93, k));
  return {
    group, effetti, inf, apertura: 0.016,
    luce: LUCE, banco: { lume: (k) => [0.35, lerp(-70, 60, k), 1.5, 0.8 * (1 - dentro(k))], farina: 0.55, pezzo, fuoco: [0, ZF + 0.35, 0, 1] },
    vista: (k, stretto) => {
      const d = dentro(k);
      return { az: lerp(-14, 12, k) * (1 - d * 0.6), el: lerp(lerp(15, 26, k), 11, d), t: [0, lerp(0.98, 0.50, d), lerp(0, ZF + 0.6, d)], w: lerp(stretto ? lerp(3.4, 2.7, passo(0, 0.45, k)) : lerp(5.0, 3.5, passo(0, 0.45, k)), 3.5, d), h: lerp(4.3, 2.9, d) };
    },
    etichette: { sugo: [0.01, 0.16, qui(0)], bufala: [0.01, 0.28, qui(1)], ciliegino: [0.01, 0.38, qui(2)], basilico: [0.01, 0.5, qui(3)] },
    update({ k, p, dt, time, drag, fermo }) {
      giro += fermo ? 0 : dt * 0.16; uG.value = time;
      const g0 = giro + drag * 1.2, d = dentro(k), cotto = Math.min(1, passo(0.56, 0.86, k) + p * 0.15 * d);
      disco.position.set(0, Math.sin(passo(0.46, 0.62, k) * Math.PI) * 0.22 + Math.sin(passo(0.80, 0.93, k) * Math.PI) * 0.22 + d * 0.02, d * (ZF - 1.35)); disco.rotation.y = d * 0.5; pezzo[1] = disco.position.z;
      // sugo: una goccia grande che cade e si apre
      inOrbita(g0 * 1.6 + 2.2, 0); cala(0, BASE + 0.03, 0, passo(0.04, 0.12, k)); goccia.position.copy(P); ancore[0].copy(P);
      const piatta = passo(0.10, 0.16, k); goccia.scale.set(1 + piatta * 1.6, 1 - piatta * 0.92, 1 + piatta * 1.6); goccia.visible = piatta < 0.99;
      pz.calore.uSteso.value = passo(0.10, 0.22, k); pz.calore.uCotto.value = cotto; pz.calore.uArde.value = d * (0.10 + p * 0.55);
      inf.ciuffi.forEach((c, i) => { // la bufala: cade, poi nel forno si affloscia
        const n = inf.ciuffi.length, t = passo(0.17 + (i / n) * 0.08, 0.23 + (i / n) * 0.08, k), m = passo(0.10 + (i % 5) * 0.03, 0.70 + (i % 5) * 0.03, cotto), r = c.z * 0.74, gira = (1 - t) * (time * 0.5 + i);
        inOrbita(-g0 * 1.15 + (i / n) * TAU, 1); cala(c.x, BASE + 0.035 - m * 0.05, c.y, t);
        posa(buf, i, P.x, P.y, P.z, gira, i * 1.7 + gira, 0, r * (1 + m * 0.42), r * lerp(1, 0.16, m), r * (1 + m * 0.42));
        if (i === 3) ancore[1].copy(P);
      });
      segna(buf); buf[0].visible = cotto < 0.9;
      cond.pp.forEach((_, i) => {
        const n = cond.pp.length, t = passo(0.28 + (i / n) * 0.09, 0.34 + (i / n) * 0.09, k), f = cond.pomo(i), gira = (1 - t) * (time * 0.6 + i * 2);
        inOrbita(g0 * 0.8 + (i / n) * TAU + 0.4, 2); cala(f.x, f.y, f.z, t);
        posa(cond.pomi, i, P.x, P.y, P.z, f.rx + gira, f.ry + gira * 0.7, f.rz, 1 + (1 - t) * 0.25);
        if (i === 5) ancore[2].copy(P);
      });
      segna(cond.pomi);
      cond.bb.forEach((_, i) => { // il basilico aspetta fuori: va messo dopo la cottura
        const f = cond.foglia(i), t = passo(0.90 + i * 0.008, 0.965 + i * 0.006, k);
        inOrbita(-g0 * 0.62 + (i / 6) * TAU + 1.0, 3); if (d > 0) O.z -= disco.position.z; cala(f.x, f.y, f.z, t);
        const s = 1 - t; posa([cond.basi[i % 3]], Math.floor(i / 3), P.x, P.y, P.z, lerp(0.5 + Math.sin(time * 0.7 + i) * 0.4, f.rx, t), f.ry + s * (time * 0.3 + i * 2), lerp(Math.cos(time * 0.6 + i) * 0.5, f.rz, t), 1.05);
        if (i === 1) ancore[3].copy(P);
      });
      segna(cond.basi);
      cerchi.forEach((c, i) => { c.material.opacity = 0.55 * (1 - passo([0.06, 0.26, 0.36, 0.44][i], [0.14, 0.32, 0.42, 0.50][i], k)); c.visible = c.material.opacity > 0.01; });
      casa.uT.value = fermo ? 3 : time; casa.uF.value = 0.9 + d * 0.35 + p * 0.7; casa.uA.value = 0.9 + p * 0.9;
      faville.u.uT.value = time * (1 + p * 0.6); faville.u.uA.value = 0.25 + d * 0.5 + p;
      effetti.afa = d * 0.5 + p * 0.8; effetti.lampo = p * 0.2;
    },
  };
}
