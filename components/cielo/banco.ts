import * as THREE from "three";
import { RUMORE, type Prova } from "./kit";

/* ── Il mondo, uno solo per tutto il sito ──
   Il loro bancone blu diventa una lastra di pietra lunga quanto il racconto: le pizze ci stanno in fila e la camera ci cammina accanto.
   Un faretto morbido illumina la pietra a tondo e la pizza ci sta davanti: della luce resta una falce, che cambia fase scorrendo. */

/** Venature e manciate di farina, disegnate una volta sola su una piastrella di 12 unità che si ripete senza giunte */
function cuociPietra(renderer: THREE.WebGLRenderer, lato: number) {
  const rt = new THREE.WebGLRenderTarget(lato, lato, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 8 });
  const m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: "varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }",
    fragmentShader: `varying vec2 v; ${RUMORE}
      /* nube, vena, soffio della farina, grana */
      vec4 pietra(vec2 q){ float nube = fbm(q * .9 + 4.); vec2 g = q + (vec2(fbm(q * 2.1), fbm(q * 2.1 + 7.)) - .5) * .9;
        return vec4(nube, pow(1. - abs(fbm(q * 1.5 + nube * 1.6) * 2. - 1.), 7.), fbm(g * vec2(1.5, 2.3) + 3.), fbm(q * 9.)); }
      void main(){ vec2 q = (v - .5) * 12., s = smoothstep(.80, 1., v);
        gl_FragColor = mix(mix(pietra(q), pietra(q - vec2(12., 0.)), s.x), mix(pietra(q - vec2(0., 12.)), pietra(q - 12.), s.x), s.y); }` });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m), s = new THREE.Scene(), c = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); q.frustumCulled = false; s.add(q);
  const cuoci = () => { const old = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.render(s, c); renderer.setRenderTarget(old); };
  return { rt, cuoci, prova: { cosa: s, camera: c } as Prova };
}

/** La notte in una direzione qualsiasi: il cielo la mostra, la pietra la riflette */
const NOTTE = /* glsl */ `
uniform vec3 uS; uniform float uTempo;
vec3 notte(vec3 d){
  float e = max(d.y, 0.);
  vec3 c = mix(vec3(.0084, .0110, .0225), vec3(.0026, .0034, .0078), smoothstep(-.02, .50, e));
  c += vec3(.60, .66, .90) * exp(-e * 16.) * .006; /* un filo di chiaro all'orizzonte, sempre blu */
  c += vec3(.0050, .0068, .0140) * pow(max(dot(d, uS), 0.), 9.); /* un chiarore blu dietro al soggetto, che lo stacca dal fondo */
  return c;
}`;

export type Pezzo = [x: number, z: number, asse: number, raggio: number, alto: number];
export function makeMondoBlu(renderer: THREE.WebGLRenderer, piccolo: boolean) {
  const marmo = new THREE.TextureLoader().load(`/ingredienti/${piccolo ? "tel/" : ""}marmo.webp`); marmo.wrapS = marmo.wrapT = THREE.RepeatWrapping; marmo.anisotropy = 8;
  const pie = cuociPietra(renderer, piccolo ? 1024 : 2048);
  const u = {
    tPietra: { value: pie.rt.texture }, tMarmo: { value: marmo }, uS: { value: new THREE.Vector3(0, 0.4, -1).normalize() }, 
    uTempo: { value: 0 }, uInv: { value: new THREE.Matrix4() }, uStelle: { value: 1 }, /* due pezzi alla volta, quello che esce e quello che entra: di qua e di là da uMezzo */ uPz: { value: [new THREE.Vector4(0, 0, 0, -9), new THREE.Vector4(0, 0, 0, -9)] }, uLume: { value: [new THREE.Vector4(0, 0, 1, 0), new THREE.Vector4(0, 0, 1, 0)] }, uAltro: { value: [new THREE.Vector2(), new THREE.Vector2()] }, uMezzo: { value: 1e4 },
    /* il tratto di mare: centro e mezza larghezza */ uMare: { value: new THREE.Vector2(0, 0) }, uFuoco: { value: new THREE.Vector4(0, 0, -9, 0) }, uBuio: { value: 1 },
  };
  /* ── il cielo ── */
  const cielo = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: u, depthWrite: false, depthFunc: THREE.LessEqualDepth,
    vertexShader: "uniform mat4 uInv; varying vec3 d; void main(){ vec4 p = uInv * vec4(position.xy, 1., 1.); d = p.xyz / p.w - cameraPosition; gl_Position = vec4(position.xy, 1., 1.); }",
    fragmentShader: `varying vec3 d; uniform float uStelle, uBuio; ${RUMORE} ${NOTTE}
      float stelle(vec3 n, float fitte, float quante){ vec3 g = n * fitte, i = floor(g), f = fract(g) - .5; float k = h31(i); vec3 o = vec3(h31(i + 3.), h31(i + 7.), h31(i + 11.)) - .5; return smoothstep(.10 * (.3 + k), 0., length(f - o * .7)) * step(1. - quante, h31(i + 19.)) * (.45 + .55 * sin(uTempo * (.5 + k * 1.4) + k * 60.)); }
      void main(){ vec3 n = normalize(d);
        if (n.y < 0.){ gl_FragColor = vec4(notte(vec3(n.x, -n.y, n.z)) * uBuio, 1.); return; } /* oltre la lastra la pietra continua fino all'orizzonte */
        vec3 c = notte(n);
        /* una via lattea appena accennata, come farina soffiata */
        float fascia = exp(-pow(dot(n, normalize(vec3(.62, .70, .36))) * 2.6, 2.)), neb = fbm(n.xy * 5. + n.z * 3.) * fbm(n.zx * 9. + 4.);
        c += mix(vec3(.05, .08, .30), vec3(.16, .16, .26), fbm(n.yz * 4.)) * fascia * neb * .26 * uStelle * smoothstep(.02, .30, n.y);
        float st = stelle(n, 70., .16) * .9 + stelle(n, 130., .20) * .5 * (.4 + fascia);
        c += mix(vec3(.75, .84, 1.), vec3(1., .86, .62), h21(floor(n.xy * 40.))) * st * uStelle;
        gl_FragColor = vec4(c * uBuio, 1.); }`,
  }));
  cielo.frustumCulled = false; cielo.renderOrder = 10; // per ultimo, solo dove non c'è niente davanti: non si dipinge ciò che poi si copre

  /* ── la lastra ── */
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.62, envMapIntensity: 0 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vW;").replace("#include <begin_vertex>", "#include <begin_vertex>\n vW = (modelMatrix * vec4(position, 1.)).xyz;");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", `#include <common>
        varying vec3 vW; uniform sampler2D tPietra, tMarmo; uniform vec4 uPz[2], uLume[2], uFuoco; uniform vec2 uAltro[2], uMare; uniform float uMezzo, uBuio; ${RUMORE} ${NOTTE}
        float sagoma(vec4 z, vec2 p){ p -= z.xy; p.x -= clamp(p.x, -z.z, z.z); return length(p) - z.w; }
        float onde(vec2 p){ vec2 w = p + (vec2(vn(p * 1.3 + uTempo * .22), vn(p * 1.3 + 9. - uTempo * .19)) - .5) * 1.1; return vn(w * 2.2 + uTempo * .16) * .6 + vn(w * 4.7 - uTempo * .21) * .28 + vn(w * 10. + uTempo * .3) * .07; }`)
      .replace("#include <color_fragment>", `
        vec2 q = vW.xz; float lato = step(uMezzo, q.x); vec4 pz = mix(uPz[0], uPz[1], lato), lume = mix(uLume[0], uLume[1], lato); vec2 altro = mix(uAltro[0], uAltro[1], lato); /* altro: altezza, farina */
        float lontano = length(vW - cameraPosition), da = sagoma(pz, q), acqua = uMare.y > 0. ? smoothstep(uMare.y, uMare.y - 1.1, abs(q.x - uMare.x + (vn(q * vec2(.3, .9)) - .5) * 1.6)) : 0.;
        /* il faretto: tondo, col bordo sfumato */ vec2 ql = q - lume.xy; ql.x -= clamp(ql.x, -pz.z, pz.z); float dl = length(ql) / lume.z, faro = smoothstep(1.35, .45, dl) * lume.w;
        /* marmo blu notte, venato d'oro */
        vec4 pt = texture2D(tPietra, q / 12. + .5); float nube = pt.r, lm = texture2D(tMarmo, mat2(.92, .39, -.39, .92) * q / 7.3).r, vena = smoothstep(.42, .74, lm) * smoothstep(.36, .68, nube) * (1. - acqua), grana = (lm - .33) * (1. - acqua);
        vec3 pietra = vec3(.0052, .0068, .0135) * (.55 + nube * .9 + grana * 2.2);
        /* farina: polvere fitta, manciate e ditate */
        float fa = 0.; if (altro.y > .001 && da < 1.5){ float soffio = pt.b, fine = vn(q * 160.) * .5 + vn(q * 340.) * .5;
          float vicino = smoothstep(1.5, .0, da), dove = smoothstep(.42, .95, soffio + (pt.a - .5) * .30) * vicino; /* un velo soffiato, trasparente, e granelli sparsi */
          fa = clamp((pow(dove, 1.4) * (.18 + .62 * fine * fine) + smoothstep(.80, .96, vn(q * 150.)) * smoothstep(.36, .66, soffio) * vicino * .34) * altro.y * mix(.18, 1., faro), 0., .62); } /* si vede solo dove batte il faretto */
        diffuseColor.rgb = mix(pietra, vec3(.80, .78, .76), fa);
        /* ombra di contatto: niente galleggia */
        float tocco = mix(.16, 1., smoothstep(-.05, .30, da)) * mix(.72, 1., smoothstep(0., 1.1, da)); diffuseColor.rgb *= tocco;`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = .95;")
      .replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\n reflectedLight.directDiffuse *= 1. + faro * mix(vec3(7., 9., 12.), mix(vec3(3.6, 4.5, 5.8), vec3(1.5, 1.75, 2.1), smoothstep(.06, .45, fa)), smoothstep(0., .05, fa)); reflectedLight.directSpecular *= 0.; reflectedLight.indirectSpecular *= 0.; // il lucido è il riflesso del cielo, calcolato sotto")
      .replace("#include <emissivemap_fragment>", `
        { vec3 V = normalize(vW - cameraPosition); float pia = (vn(q * 1.1) - .5) * .010; vec2 pend = vec2(pia, pia * .6);
          if (acqua > .001){ float e = .03, o = onde(q); pend += vec2(onde(q + vec2(e, 0.)) - o, onde(q + vec2(0., e)) - o) / e * .011 * acqua; }
          vec3 N = normalize(vec3(-pend.x, 1., -pend.y)), R = reflect(V, N); R.y = abs(R.y);
          float fr = pow(1. - max(dot(-V, N), 0.), 4.);
          vec3 rif = notte(R);
          /* ciò che è appoggiato si specchia: scuro e caldo, vicino alla base */
          float t = altro.x / max(R.y, .05), cop = 0.; for (int i = 1; i <= 4; i++){ float f = float(i) * .25; cop = max(cop, smoothstep(.05, -.07, sagoma(pz, q + R.xz * t * f) + f * f * altro.x * .5) * (1. - f * .45)); }
          rif = mix(rif, vec3(.016, .014, .015), cop * smoothstep(-.02, .06, da));
          float forza = (.52 + .48 * fr) * mix(.80 + .42 * nube, 1., max(fr, acqua)) * (1. - fa * .92) * mix(.5, 1., smoothstep(-.02, .22, da));
          totalEmissiveRadiance += vec3(.0012, .0017, .0040) * (1. - fa) * tocco + rif * forza + vec3(1., .52, .12) * vena * (.018 + .46 * faro * faro + .08 * fr) * (1. - fa) * tocco; /* l'oro prende la luce del faretto */
          if (acqua > .001){ /* mare di notte: la luce si raccoglie in fili sul fondo e luccica sulle creste */
            float o = onde(q), fili = pow(1. - abs(o * 2. - 1.), 14.) * .8 + pow(1. - abs(onde(q * 1.7 + 5.) * 2. - 1.), 18.) * .5; totalEmissiveRadiance += (vec3(.020, .052, .120) * fili * (.25 + faro) + vec3(.0020, .0060, .0170) * o * (.4 + faro)) * acqua * tocco;
            vec2 lu = celle(q * 22. + pend * 60.); totalEmissiveRadiance += vec3(1., .90, .70) * smoothstep(.13, .02, lu.x) * step(.72, lu.y) * smoothstep(.52, .74, o) * (.5 + .5 * sin(uTempo * 1.7 + lu.y * 90.)) * (.10 + .55 * faro) * acqua * tocco; }
          if (uFuoco.w > .001){ vec2 f = q - uFuoco.xy; float z = f.y - uFuoco.z; float al = exp(-max(z, 0.) * 1.05) * exp(-f.x * f.x / (1.0 + max(z, 0.) * .6)), via = 1. - exp(-al * uFuoco.w * 14.); diffuseColor.rgb *= 1. - .9 * via; totalEmissiveRadiance *= 1. - .94 * via; /* dove arriva il fuoco il blu si spegne: ambra, non viola */ totalEmissiveRadiance += mix(vec3(.80, .42, .12), vec3(1., .36, .05), smoothstep(.0, .5, al)) * al * uFuoco.w * (.16 + fa * .5) * (.75 + .5 * vn(q * vec2(3., 1.) + vec2(0., uTempo * 1.4))); }
        }`)
      .replace("#include <opaque_fragment>", `
        { vec3 V = normalize(vW - cameraPosition); outgoingLight = mix(outgoingLight, notte(vec3(V.x, -V.y, V.z)), smoothstep(10., 34., lontano)) * uBuio; }
        #include <opaque_fragment>`);
  };
  const lastra = new THREE.Mesh(new THREE.CircleGeometry(40, 64).rotateX(-Math.PI / 2), m);
  lastra.receiveShadow = true; lastra.renderOrder = 5; lastra.frustumCulled = false;

  return {
    cielo, lastra, u, prova: pie.prova, cuoci: pie.cuoci,
    /** gradi: dove si schiarisce la notte */
    chiaro(az: number, el: number) { const a = (az * Math.PI) / 180, e = (el * Math.PI) / 180; u.uS.value.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)); },
    dispose() { pie.rt.dispose(); },
  };
}

/** Vapore: veli che salgono dalla pizza calda e prendono la luce da dietro */
export function makeVapore(w = 2.2, h = 2.0) {
  const u = { uT: { value: 0 }, uA: { value: 1 } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    /* sempre di faccia, girando solo attorno alla verticale */
    vertexShader: "varying vec2 v; void main(){ v = uv; vec4 c = modelMatrix * vec4(0., 0., 0., 1.); vec3 g = normalize(vec3(cameraPosition.x - c.x, 0., cameraPosition.z - c.z)); vec3 d = vec3(g.z, 0., -g.x); gl_Position = projectionMatrix * viewMatrix * vec4(c.xyz + d * position.x + vec3(0., position.y, 0.), 1.); }",
    fragmentShader: `varying vec2 v; uniform float uT, uA; ${RUMORE}
      void main(){ vec2 p = vec2((v.x - .5) * 3.2, v.y * 2.1 - uT * .16); p.x += (fbm(vec2(p.x * .7, p.y * .9 + 3.)) - .5) * 1.5 * (.25 + v.y);
        float a = fbm(p * vec2(1.6, .8) + 9.), b = fbm(p * vec2(3.4, 1.5) - uT * .05); float f = pow(smoothstep(.42, .86, a * .72 + b * .42), 1.7);
        f *= smoothstep(0., .16, v.y) * smoothstep(1., .35, v.y) * smoothstep(.5, .16, abs(v.x - .5));
        gl_FragColor = vec4(vec3(1., .88, .74) * f * .075 * uA, 1.); }`,
  }));
  m.frustumCulled = false; m.renderOrder = 20;
  return { mesh: m, u };
}
