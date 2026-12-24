import * as THREE from "three";
import { LUCE, type Atto, type Luce, type Qualita } from "../atto";
import { cibo, trama } from "../cibo";
import { makeForno } from "../cupola";
import { BUFALINA, condisciBufalina, istanze, posa, segna } from "../dispensa";
import { inforna } from "../forno";
import { DEG, TAU, caso, clamp01, lerp, passo, scalda, smooth } from "../kit";
import { BASE, makePizza, ombreggia } from "../pizza";
import { anelloDiFarina, anelloDiSugo, ciliegino, goccia, mozzarella } from "../saturno";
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

const ZF = -4.4, ALTO = 1.24; // dove sta il forno; a che altezza galleggia la pasta
/** raggio, inclinazione in gradi attorno a x e a z: sugo, bufala, ciliegino, basilico */
const ORBITE = [[1.44, 0, 0], [2.1, 1, -6], [2.52, -4, 5], [2.92, -10, -7]] as const;
/** 2 · La Bufalina è un pianeta col suo anello di sugo: si compone in volo, poi entra nel forno */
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
  // il sistema: anelli di sugo e di farina, gocce, due bufale, sei ciliegini
  const anello = new THREE.Group(), sugo = anelloDiSugo(piccolo), farina = anelloDiFarina(piccolo ? 6000 : 16000, q.obiettivo), rnd = caso(41); anello.add(sugo.mesh, farina.mesh); group.add(anello);
  const gocce = Array.from({ length: piccolo ? 26 : 46 }, () => ({ a: rnd() * TAU, r: 1.44 + (rnd() - 0.42) * 0.95, y: (rnd() - 0.5) * 0.5, s: 0.012 + 0.040 * rnd() ** 2.4, v: rnd() }));
  const rosse = istanze([goccia()], gocce.length, group), palle = istanze([mozzarella()], 2, group), PALLE = [{ a: 0.5, s: 0.30, da: 0, n: 8 }, { a: 3.9, s: 0.215, da: 8, n: inf.ciuffi.length - 8 }];
  const interi = istanze(ciliegino(0.082), Math.ceil(cond.pp.length / 2), group), POMI = interi[0].count, giri = Array.from({ length: POMI }, (_, j) => ({ a: (j / POMI) * TAU + (rnd() - 0.5) * 0.5, r: (rnd() - 0.5) * 0.34, y: (rnd() - 0.5) * 0.34, s: 1.7 + rnd() * 0.75, q: new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd() * 1.2 - 0.3, rnd() * TAU, rnd() * 1.2 - 0.6)), asse: new THREE.Vector3(rnd() - 0.5, 0.8, rnd() - 0.5).normalize() }));
  const faville = makePolvere(piccolo ? 110 : 240, [7, 3.6, 7.5], 0xff8a2a, 1.4); faville.u.uSu.value = 0.35; faville.mesh.position.set(0, 1.4, ZF + 2.6); group.add(faville.mesh);

  await scalda(q.renderer, [{ cosa: farina.mesh, camera: new THREE.PerspectiveCamera(), schermo: true }]);
  const P = new THREE.Vector3(), O = new THREE.Vector3(), S = new THREE.Vector3(), CENTRO = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), M = new THREE.Matrix4(), IN = new THREE.Matrix4(), Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), E = new THREE.Euler(), ROVESCIO = new THREE.Quaternion(1, 0, 0, 0);
  const ancore = [0, 1, 2, 3].map(() => new THREE.Vector3()), nelMondo = new THREE.Vector3(), qui = (i: number) => () => group.localToWorld(nelMondo.copy(ancore[i]));
  // inclinato verso chi guarda e un po' di fianco, come Saturno; ogni orbita ha poi la sua pendenza
  const AZ = 28, CHINO = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(Math.sin(AZ * DEG), 0, Math.cos(AZ * DEG)), -13 * DEG).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(Math.cos(AZ * DEG), 0, -Math.sin(AZ * DEG)), 21 * DEG)), QT = new THREE.Quaternion();
  const PIANI = ORBITE.map(([, x, z]) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x * DEG, 0, z * DEG)));
  const inOrbita = (i: number, a: number, dr = 0, y = 0) => { const r = ORBITE[i][0] + dr; return O.set(Math.cos(a) * r, y, Math.sin(a) * r).applyQuaternion(PIANI[i]).applyQuaternion(QT).add(CENTRO); };
  /** più lontano, più lento: come i pianeti */
  const passoOrbita = (i: number) => (1.5 / ORBITE[i][0]) ** 1.5;
  /** dall'orbita al suo posto sulla pizza: prima si alza, poi cade. O è già nello spazio della pizza */
  const cala = (x: number, y: number, z: number, t: number) => { const s = t * t * (3 - 2 * t); return P.set(lerp(O.x, x, s), lerp(O.y, y, t ** 2.4) + Math.sin(t * Math.PI) * 0.5, lerp(O.z, z, s)); };
  const metti = (mm: THREE.InstancedMesh[], i: number, p: THREE.Vector3, q: THREE.Quaternion, sx: number, sy = sx, sz = sx) => { M.compose(p, q, S.set(sx, sy, sz)); for (const m of mm) m.setMatrixAt(i, M); };
  /** gradi da davanti (0) verso sinistra (90) o dietro (180) → angolo in orbita */
  const verso = (g: number) => (90 - AZ + g) * DEG;
  /** l'etichetta sta su un pezzo in vista: ne segue uno finché non va troppo di lato, poi passa al più vicino */
  const seguiti = [0, 0, 0, 0], prima = [-1, -1, -1, -1], salti = seguiti.map(() => new THREE.Vector3()), segue = (tipo: number, n: number, meta: number, angolo: (x: number) => number) => {
    const da = (x: number) => Math.abs(Math.atan2(Math.sin(angolo(x) - verso(meta)), Math.cos(angolo(x) - verso(meta))));
    if (da(seguiti[tipo]) > (TAU / n) * 0.56) for (let x = 0; x < n; x++) if (da(x) < da(seguiti[tipo])) seguiti[tipo] = x;
    return seguiti[tipo];
  };
  const effetti = { afa: 0, lampo: 0, granelli: true }, pezzo: [number, number, number, number, number] = [0, 0, 0, 1, 0.1], luce: Luce = { ...LUCE, chiave: [...LUCE.chiave] };
  let giro = 0;
  /** quanto è dentro il forno; quanto è sollevata */
  const dentro = (k: number) => passo(0.55, 0.69, k) * (1 - passo(0.83, 0.94, k)), sospesa = (k: number) => 1 - passo(0.30, 0.58, k);
  const atto: Atto = {
    group, effetti, inf, apertura: 0.016, luce, vivo: true,
    banco: { lume: (k) => { const u = 1 / pezzo[3], s = sospesa(k); return [lerp(0.35, 0.9, s) * u, lerp(-70, 60, k), lerp(1.5, 1.9, s) * u, lerp(0.8, 0.5, s) * (1 - dentro(k))]; }, farina: 0.55, pezzo, fuoco: [0, ZF + 0.35, 0, 1] },
    vista: (k, stretto) => {
      const d = dentro(k), s = sospesa(k), lontano = lerp(-14, 12, k) * (1 - d * 0.6);
      return { az: lerp(lontano, AZ + 6 - k * 30, s), el: lerp(lerp(lerp(15, 26, k), 7 + 30 * k, s), 11, d), t: [0, lerp(lerp(0.98, ALTO - 0.04, s), 0.50, d), lerp(0, ZF + 0.6, d)], w: lerp(lerp(stretto ? 2.7 : 3.5, stretto ? 3.3 : 4.5, s), 3.5, d), h: lerp(lerp(4.3, 3.3, s), 2.9, d) };
    },
    etichette: { sugo: [0.01, 0.17, qui(0)], bufala: [0.01, 0.32, qui(1)], ciliegino: [0.01, 0.36, qui(2)], basilico: [0.01, 0.54, qui(3)] },
    update({ k, p, dt, time, drag, mx, my, stretto, fermo }) {
      giro += fermo ? 0 : dt * (0.20 + p * 0.9);
      const g0 = giro + drag * 1.4, d = dentro(k), s = sospesa(k), cotto = Math.min(1, passo(0.62, 0.88, k) + p * 0.15 * d), via = passo(0.88, 0.99, k);
      atto.apertura = lerp(0.016, 0.040, s); atto.vivo = s > 0.01; casa.uGiorno.value = lerp(1, 0.09, s); luce.chiave[1] = lerp(LUCE.chiave[1], 8.6, s); luce.chiave[2] = lerp(LUCE.chiave[2], 46, s);
      const angoloFoglia = (i: number) => ((i + 0.5) / 6) * TAU + g0 * passoOrbita(2), punta = (i: number, x: number, y: number, z: number) => { P.set(x, y, z); if (seguiti[i] !== prima[i]) { if (prima[i] >= 0 && !fermo) salti[i].copy(ancore[i]).sub(P); prima[i] = seguiti[i]; } ancore[i].copy(P).add(salti[i].multiplyScalar(Math.exp(-7 * dt))); };
      // il pianeta: sospeso e inclinato, si raddrizza mentre si completa
      CENTRO.set(0, s * ALTO + (fermo ? 0 : Math.sin(time * 0.7) * 0.022 * s), 0); QT.identity().slerp(CHINO, s); if (s > 0) QT.multiply(Q1.setFromEuler(E.set(my * 0.22 * s, 0, -mx * 0.22 * s)));
      disco.position.set(0, CENTRO.y + (Math.sin(passo(0.55, 0.69, k) * Math.PI) + Math.sin(passo(0.83, 0.94, k) * Math.PI)) * 0.22 + d * 0.02, d * (ZF - 1.35)); disco.quaternion.copy(QT).multiply(Q1.setFromAxisAngle(Y, d * 0.5 - giro * 0.45)); disco.updateMatrix(); IN.copy(disco.matrix).invert();
      pezzo[1] = disco.position.z; pezzo[3] = lerp(1, 0.2, s);
      anello.position.copy(CENTRO); anello.quaternion.copy(QT);

      // sugo: l'anello si svolge e scende a spirale sulla pasta
      const h = clamp01((k - 0.09) / 0.19), steso = smooth(clamp01((h - 0.36) / 0.64));
      sugo.u.uG.value = time * (1 + p); sugo.u.uVia.value = g0 * passoOrbita(0); sugo.u.uH.value = h; sugo.u.uArrivo.value = 0.06 + steso * 0.5; sugo.u.uForza.value = p; sugo.mesh.visible = h < 1;
      pz.calore.uSteso.value = steso; pz.calore.uCotto.value = cotto; pz.calore.uArde.value = d * (0.10 + p * 0.55);
      gocce.forEach((c, i) => { const t = passo(0.11 + c.v * 0.08, 0.19 + c.v * 0.09, k); inOrbita(0, c.a + g0 * passoOrbita(0) + h * 3, lerp(c.r - 1.44, -1.2, t), c.y + (fermo ? 0 : Math.sin(time * 0.6 + c.v * 20) * 0.03) + Math.sin(t * Math.PI) * 0.4); const r = c.s * (1 - passo(0.8, 1, t)), q = 1 + 0.18 * Math.sin(time * 2.2 + c.v * 30); metti(rosse, i, O, QT, r * q, r / q, r); });
      segna(rosse); rosse[0].visible = h < 1; ancore[0].copy(inOrbita(0, verso(62)));

      // bufala: due palle intere; ogni pezzo che si stacca le rimpicciolisce
      PALLE.forEach((b, j) => {
        let resta = 0; for (let i = b.da; i < b.da + b.n; i++) resta += 1 - passo(0, 0.18, clamp01((k - 0.255 - ((i - b.da) / b.n) * 0.075) / 0.075));
        const a = b.a + g0 * passoOrbita(1), r = b.s * Math.cbrt(resta / b.n); inOrbita(1, a); O.y = Math.max(O.y, r + 0.10); // mai a filo della pietra
        Q1.setFromEuler(E.set(0.5 + j, time * 0.16 + j * 2, 0.35)); metti(palle, j, O, Q1, r); if (j === segue(1, 2, 0, (x) => PALLE[x].a + g0 * passoOrbita(1))) punta(1, O.x, O.y + r * 0.7, O.z);
        for (let i = b.da; i < b.da + b.n; i++) { // cade, poi nel forno si affloscia
          const c = inf.ciuffi[i], q = (i - b.da) / b.n, t = clamp01((k - 0.255 - q * 0.075) / 0.075), m = passo(0.10 + (i % 5) * 0.03, 0.70 + (i % 5) * 0.03, cotto), f = c.z * 0.74, gira = (1 - t) * i * 1.3, nasce = passo(0, 0.14, t), v = q * TAU * 1.6;
          inOrbita(1, a); O.x += Math.cos(v) * b.s * 0.55; O.z += Math.sin(v) * b.s * 0.55; O.y += (0.5 - q) * b.s; O.applyMatrix4(IN); cala(c.x, BASE + 0.035 - m * 0.05, c.y, t);
          posa(buf, i, P.x, P.y, P.z, gira, i * 1.7 + gira, 0, f * nasce * (1 + m * 0.42), f * nasce * lerp(1, 0.16, m), f * nasce * (1 + m * 0.42));
        }
      });
      segna(palle); palle[0].visible = k < 0.41; segna(buf); buf[0].visible = cotto < 0.9 && k > 0.25;

      // ciliegini: interi, col picciolo; si aprono in due e cadono dal lato del taglio
      giri.forEach((c, j) => {
        const t = clamp01((k - 0.35 - (j / POMI) * 0.085) / 0.085), apre = passo(0, 0.4, t), a = c.a + g0 * passoOrbita(2);
        inOrbita(2, a, c.r, c.y); O.y = Math.max(O.y, 0.24); Q2.setFromAxisAngle(c.asse, time * 0.28 + j).multiply(c.q); metti([interi[0]], j, O, Q2, t > 0.001 ? 0 : c.s);
        metti([interi[1]], j, P.copy(O).addScaledVector(Y, apre * 0.5), Q2, c.s * (1 - apre)); if (j === segue(2, POMI, stretto ? 0 : 30, (x) => giri[x].a + g0 * passoOrbita(2))) punta(2, O.x, O.y + 0.1, O.z);
        for (let i = j * 2; i < Math.min(j * 2 + 2, cond.pp.length); i++) {
          const f = cond.pomo(i), alto = i % 2 ? 1 : -1; inOrbita(2, a, c.r, c.y); P.set(0, alto * apre * 0.16, 0).applyQuaternion(Q2); O.add(P).applyMatrix4(IN); cala(f.x, f.y, f.z, t);
          Q1.setFromRotationMatrix(IN).multiply(Q2); if (alto > 0) Q1.multiply(ROVESCIO); Q1.slerp(Q2.setFromEuler(E.set(f.rx, f.ry, f.rz)), smooth(t)); Q2.setFromAxisAngle(c.asse, time * 0.28 + j).multiply(c.q);
          metti(cond.pomi, i, P, Q1, t > 0.001 ? lerp(c.s, 1, smooth(t)) : 0);
        }
      });
      segna(interi); segna(cond.pomi); for (const m of interi) m.visible = k < 0.54;

      // basilico: resta fuori, in orbita da solo; va messo dopo la cottura
      if (s < 1) CENTRO.y = lerp(0.42, ALTO, s);
      cond.bb.forEach((_, i) => {
        const f = cond.foglia(i), t = passo(0.91 + i * 0.008, 0.967 + i * 0.006, k), a = angoloFoglia(i), r = 1 - t; // stesso passo dei ciliegini, a metà strada fra l'uno e l'altro: non si toccano mai
        inOrbita(3, a, 0.16 * Math.sin(i * 2.1), 0.10 * Math.sin(i * 1.7)); if (s > 0) O.y = Math.max(O.y, 0.24 * s); if (i === segue(3, 6, 185, angoloFoglia)) punta(3, O.x, O.y + 0.08, O.z); O.applyMatrix4(IN); cala(f.x, f.y, f.z, t);
        posa([cond.basi[i % 3]], Math.floor(i / 3), P.x, P.y, P.z, lerp(0.6 + Math.sin(time * 0.5 + i) * 0.45, f.rx, t), f.ry + r * (time * 0.22 + i * 2), lerp(Math.cos(time * 0.4 + i) * 0.55, f.rz, t), lerp(1.75, 1.05, passo(0, 0.8, Math.max(t, 1 - s))));
      });
      segna(cond.basi);

      farina.u.uG.value = g0; farina.u.uA.value = 1 - passo(0.30, 0.55, k); effetti.granelli = farina.mesh.visible = farina.u.uA.value > 0.01; farina.u.uTela.value.set(q.renderer.domElement.width, q.renderer.domElement.height); { const l = (AZ + 6 + 180 + 46) * DEG; farina.u.uSole.value.set(Math.sin(l) * 0.93, 0.36, Math.cos(l) * 0.93); }
      casa.uT.value = fermo ? 3 : time; casa.uF.value = 0.9 + d * 0.35 + p * 0.7; casa.uA.value = 0.9 + p * 0.9;
      faville.u.uT.value = time * (1 + p * 0.6); faville.u.uA.value = lerp(0.25, 0.55, s) + d * 0.5 + p - via * 0.2;
      effetti.afa = d * 0.5 + p * 0.8 * (1 - s); effetti.lampo = p * 0.2;
    },
  };
  return atto;
}
