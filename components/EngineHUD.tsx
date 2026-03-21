"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

export default function EngineHUD() {
  const mountRef  = useRef<HTMLDivElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const hoverRef  = useRef(false);
  const [visible, setVisible] = useState(false);
  const [loaded, setLoaded] = useState(false);

  // IntersectionObserver: only initialize Three.js when in viewport
  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!visible) return;

    const el = mountRef.current;
    if (!el) return;

    // ── Renderer ────────────────────────────────────────────────────────
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(el.clientWidth, el.clientHeight);
    renderer.setClearColor(0x000000, 0);
    renderer.shadowMap.enabled = true;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.5;
    el.appendChild(renderer.domElement);

    // ── Scene + Camera ───────────────────────────────────────────────────
    const scene  = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, el.clientWidth / el.clientHeight, 0.01, 1000);
    camera.position.set(0.4, 0.9, 7.0);
    camera.lookAt(0, 0, 0);

    // ── IBL Environment ──────────────────────────────────────────────────
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // ── Lights ───────────────────────────────────────────────────────────
    scene.add(new THREE.AmbientLight(0xffffff, 0.4));
    const key = new THREE.DirectionalLight(0xffffff, 3.5);
    key.position.set(5, 9, 6); key.castShadow = true; scene.add(key);
    const fill = new THREE.DirectionalLight(0x4488ff, 0.9);
    fill.position.set(-6, 2, -4); scene.add(fill);
    const rim = new THREE.DirectionalLight(0xffffff, 1.2);
    rim.position.set(-3, 5, -6); scene.add(rim);
    const redGlow = new THREE.PointLight(0xe8102e, 0, 18);
    redGlow.position.set(0, -2, 1); scene.add(redGlow);

    // ── Particles ────────────────────────────────────────────────────────
    const PARTICLE_COUNT = 180;
    const pGeo = new THREE.BufferGeometry();
    const pPos = new Float32Array(PARTICLE_COUNT * 3);
    const pVel: THREE.Vector3[] = [];
    const pOrigins: THREE.Vector3[] = [];
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      pPos[i * 3]     = (Math.random() - 0.5) * 0.5;
      pPos[i * 3 + 1] = (Math.random() - 0.5) * 0.5;
      pPos[i * 3 + 2] = (Math.random() - 0.5) * 0.5;
      pOrigins.push(new THREE.Vector3(pPos[i*3], pPos[i*3+1], pPos[i*3+2]));
      pVel.push(new THREE.Vector3(
        (Math.random() - 0.5) * 4,
        (Math.random() - 0.5) * 4,
        (Math.random() - 0.5) * 4,
      ));
    }
    pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
    const pMat = new THREE.PointsMaterial({
      color: 0xe8102e, size: 0.04, transparent: true, opacity: 0,
      blending: THREE.AdditiveBlending, depthWrite: false,
    });
    const particles = new THREE.Points(pGeo, pMat);
    scene.add(particles);

    // ── Model ────────────────────────────────────────────────────────────
    const modelGroup = new THREE.Group();
    scene.add(modelGroup);

    type Part = { obj: THREE.Object3D; origin: THREE.Vector3; dir: THREE.Vector3; rotAxis: THREE.Vector3; rotSpeed: number };
    let parts: Part[] = [];
    let modelLoaded = false;

    new GLTFLoader().load("/engine.glb", (gltf) => {
      const model = gltf.scene;
      const box   = new THREE.Box3().setFromObject(model);
      const ctr   = box.getCenter(new THREE.Vector3());
      const size  = box.getSize(new THREE.Vector3());
      const scale = 1.8 / Math.max(size.x, size.y, size.z);
      model.scale.setScalar(scale);
      model.position.sub(ctr.multiplyScalar(scale));
      model.updateMatrixWorld(true);

      model.traverse((child) => {
        if (!(child as THREE.Mesh).isMesh) return;
        const mesh = child as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        const r = Math.random();
        const mat = new THREE.MeshStandardMaterial({
          color: r > 0.82
            ? new THREE.Color(0xe8102e)
            : r > 0.55
              ? new THREE.Color(0x1a1a20)
              : new THREE.Color(0x808088),
          metalness: r > 0.82 ? 0.6 : 0.93,
          roughness:  r > 0.82 ? 0.3 : 0.14,
          emissive:   r > 0.82 ? new THREE.Color(0xe8102e) : new THREE.Color(0x000000),
          emissiveIntensity: r > 0.82 ? 0.15 : 0,
          envMapIntensity: 1.3,
        });
        mesh.material = mat;

        const wp = new THREE.Vector3();
        mesh.getWorldPosition(wp);
        const dir = wp.clone().normalize();
        if (dir.length() < 0.05)
          dir.set(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize();

        parts.push({
          obj: mesh,
          origin: mesh.position.clone(),
          dir,
          rotAxis: new THREE.Vector3(Math.random()-.5, Math.random()-.5, Math.random()-.5).normalize(),
          rotSpeed: (Math.random() - .5) * 0.04,
        });
      });

      modelGroup.add(model);
      modelLoaded = true;
      setLoaded(true);
    });

    // ── Animation ────────────────────────────────────────────────────────
    let raf: number, t = 0;
    let explodeT = 0;
    let pAlpha   = 0;

    const partRots: THREE.Euler[] = [];

    const easeCubic = (x: number) => x < 0.5 ? 4*x*x*x : 1 - Math.pow(-2*x+2,3)/2;

    const animate = () => {
      raf = requestAnimationFrame(animate);
      t += 0.016;

      const hovering = hoverRef.current;

      if (hovering) {
        explodeT = Math.min(1, explodeT + 0.028);
      } else {
        explodeT = Math.max(0, explodeT - 0.018);
      }

      const e = easeCubic(explodeT);
      const assembled = explodeT < 0.001;

      modelGroup.rotation.y = t * 0.20;
      modelGroup.rotation.x = Math.sin(t * 0.13) * 0.07;

      if (modelLoaded) {
        if (partRots.length === 0) {
          parts.forEach(() => partRots.push(new THREE.Euler(0, 0, 0)));
        }

        parts.forEach(({ obj, origin, dir, rotAxis, rotSpeed }, i) => {
          const dist = e * 2.2;

          if (assembled) {
            obj.position.copy(origin);
            obj.rotation.set(0, 0, 0);
            partRots[i].set(0, 0, 0);
          } else {
            obj.position.set(
              origin.x + dir.x * dist,
              origin.y + dir.y * dist,
              origin.z + dir.z * dist,
            );
            if (hovering && e > 0.05) {
              partRots[i].x += rotAxis.x * rotSpeed * e;
              partRots[i].y += rotAxis.y * rotSpeed * e;
              partRots[i].z += rotAxis.z * rotSpeed * e;
            } else if (!hovering) {
              partRots[i].x *= 0.88;
              partRots[i].y *= 0.88;
              partRots[i].z *= 0.88;
            }
            obj.rotation.set(partRots[i].x, partRots[i].y, partRots[i].z);
          }
        });
      }

      redGlow.intensity = e * 9;

      pAlpha += (e > 0.25 ? 0.1 : -0.08);
      pAlpha  = Math.max(0, Math.min(1, pAlpha));
      pMat.opacity = pAlpha * 0.75;

      const posAttr = pGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        posAttr.setXYZ(i,
          pOrigins[i].x + pVel[i].x * e * 0.45,
          pOrigins[i].y + pVel[i].y * e * 0.45,
          pOrigins[i].z + pVel[i].z * e * 0.45,
        );
      }
      posAttr.needsUpdate = true;
      particles.rotation.y = modelGroup.rotation.y;

      renderer.render(scene, camera);
    };
    animate();

    // ── Hover events ─────────────────────────────────────────────────────
    const onEnter = () => { hoverRef.current = true; };
    const onLeave = () => { hoverRef.current = false; };
    el.addEventListener("mouseenter", onEnter);
    el.addEventListener("mouseleave", onLeave);

    // ── Resize ───────────────────────────────────────────────────────────
    const onResize = () => {
      renderer.setSize(el.clientWidth, el.clientHeight);
      camera.aspect = el.clientWidth / el.clientHeight;
      camera.updateProjectionMatrix();
    };
    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener("mouseenter", onEnter);
      el.removeEventListener("mouseleave", onLeave);
      window.removeEventListener("resize", onResize);
      renderer.dispose();
      if (renderer.domElement.parentNode === el) el.removeChild(renderer.domElement);
    };
  }, [visible]);

  return (
    <div ref={wrapperRef} style={{ width: "100%", height: "100%", position: "relative" }}>
      {/* Spinner placeholder — shown until Three.js model is loaded */}
      {!loaded && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "grid",
            placeItems: "center",
            background: "transparent",
            zIndex: 1,
          }}
        >
          <div style={{ position: "relative", width: 64, height: 64 }}>
            <div
              style={{
                position: "absolute",
                inset: 0,
                borderRadius: "50%",
                background: "rgba(232, 16, 46, 0.15)",
                animation: "engineSpinnerPulse 1.5s ease-in-out infinite",
              }}
            />
            <div
              style={{
                position: "absolute",
                inset: 8,
                borderRadius: "50%",
                border: "2px solid transparent",
                borderTopColor: "var(--red)",
                borderRightColor: "rgba(232, 16, 46, 0.3)",
                animation: "engineSpinnerSpin 0.9s linear infinite",
              }}
            />
            <style>{`
              @keyframes engineSpinnerPulse {
                0%, 100% { transform: scale(1); opacity: 0.6; }
                50% { transform: scale(1.3); opacity: 1; }
              }
              @keyframes engineSpinnerSpin {
                to { transform: rotate(360deg); }
              }
            `}</style>
          </div>
        </div>
      )}
      {/* Three.js mount target */}
      <div
        ref={mountRef}
        style={{
          width: "100%",
          height: "100%",
          opacity: loaded ? 1 : 0,
          transition: "opacity 0.6s ease",
        }}
      />
    </div>
  );
}
