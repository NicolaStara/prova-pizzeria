"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

export default function PizzaScene() {
  const mountRef  = useRef<HTMLDivElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const hoverRef  = useRef(false);
  const [visible, setVisible] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { setVisible(true); observer.disconnect(); } },
      { threshold: 0.1 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!visible) return;
    const el = mountRef.current;
    if (!el) return;

    // ── Renderer ────────────────────────────────────────────────────────────
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(el.clientWidth, el.clientHeight);
    renderer.setClearColor(0x000000, 0);
    renderer.shadowMap.enabled = true;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.4;
    el.appendChild(renderer.domElement);

    // ── Scene + Camera ───────────────────────────────────────────────────
    const scene  = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, el.clientWidth / el.clientHeight, 0.01, 100);
    camera.position.set(0, 3.5, 6.5);
    camera.lookAt(0, 0, 0);

    // ── Lights ───────────────────────────────────────────────────────────
    scene.add(new THREE.AmbientLight(0xfff3e0, 0.5));
    const keyLight = new THREE.DirectionalLight(0xfff0cc, 3.5);
    keyLight.position.set(4, 8, 5);
    keyLight.castShadow = true;
    scene.add(keyLight);
    const fillLight = new THREE.DirectionalLight(0xff8c00, 0.8);
    fillLight.position.set(-5, 2, -3);
    scene.add(fillLight);
    const warmGlow = new THREE.PointLight(0xff6b35, 0, 20);
    warmGlow.position.set(0, 1, 0);
    scene.add(warmGlow);
    const amberGlow = new THREE.PointLight(0xf59e0b, 2, 15);
    amberGlow.position.set(0, -1, 2);
    scene.add(amberGlow);

    // ── Pizza Group ──────────────────────────────────────────────────────
    const pizzaGroup = new THREE.Group();
    scene.add(pizzaGroup);

    // Dough base
    const doughGeo = new THREE.CylinderGeometry(2.0, 2.1, 0.22, 64);
    const doughMat = new THREE.MeshStandardMaterial({ color: 0xC4832A, roughness: 0.88, metalness: 0.0 });
    const dough = new THREE.Mesh(doughGeo, doughMat);
    dough.castShadow = true;
    dough.receiveShadow = true;
    pizzaGroup.add(dough);

    // Crust ring
    const crustGeo = new THREE.TorusGeometry(2.0, 0.22, 16, 64);
    const crustMat = new THREE.MeshStandardMaterial({ color: 0xAD6520, roughness: 0.92, metalness: 0.0 });
    const crust = new THREE.Mesh(crustGeo, crustMat);
    crust.rotation.x = Math.PI / 2;
    crust.position.y = 0.11;
    crust.castShadow = true;
    pizzaGroup.add(crust);

    // Tomato sauce layer
    const sauceGeo = new THREE.CylinderGeometry(1.75, 1.75, 0.08, 64);
    const sauceMat = new THREE.MeshStandardMaterial({
      color: 0xC0392B,
      roughness: 0.75,
      metalness: 0.0,
      emissive: new THREE.Color(0x7B1010),
      emissiveIntensity: 0.2,
    });
    const sauce = new THREE.Mesh(sauceGeo, sauceMat);
    sauce.position.y = 0.14;
    pizzaGroup.add(sauce);

    // Mozzarella blobs
    const mozzaMat = new THREE.MeshStandardMaterial({ color: 0xF5F0DC, roughness: 0.65, metalness: 0.0 });
    const mozzaPositions = [
      [0, 0.5], [1.0, 0.3], [-0.8, 0.8], [0.5, -1.1],
      [-1.1, -0.4], [1.2, -0.9], [-0.3, 1.3], [0.9, 1.0],
      [-1.3, 0.6], [0.3, -0.3], [-0.5, -1.2], [1.4, 0.1],
    ];
    mozzaPositions.forEach(([x, z]) => {
      const size = 0.14 + Math.random() * 0.18;
      const geo = new THREE.SphereGeometry(size, 10, 10);
      const blob = new THREE.Mesh(geo, mozzaMat);
      blob.position.set(x!, 0.22 + size * 0.4, z!);
      blob.scale.y = 0.65;
      blob.castShadow = true;
      pizzaGroup.add(blob);
    });

    // Cherry tomatoes
    const tomatoMat = new THREE.MeshStandardMaterial({
      color: 0xE74C3C,
      roughness: 0.4,
      metalness: 0.05,
      emissive: new THREE.Color(0x7B0000),
      emissiveIntensity: 0.1,
    });
    [[0.6, 0.7], [-0.7, -0.8], [1.0, -0.3], [-1.0, 0.5], [0.1, 1.2]].forEach(([x, z]) => {
      const geo = new THREE.SphereGeometry(0.13, 10, 10);
      const tom = new THREE.Mesh(geo, tomatoMat);
      tom.position.set(x!, 0.26, z!);
      tom.castShadow = true;
      pizzaGroup.add(tom);
    });

    // Basil leaves (flat emerald planes)
    const basilMat = new THREE.MeshStandardMaterial({
      color: 0x2D7A3A,
      roughness: 0.8,
      metalness: 0.0,
      side: THREE.DoubleSide,
    });
    [[0.3, -0.6], [-0.4, 0.9], [1.1, 0.6]].forEach(([x, z]) => {
      const geo = new THREE.PlaneGeometry(0.35, 0.22);
      const leaf = new THREE.Mesh(geo, basilMat);
      leaf.position.set(x!, 0.25, z!);
      leaf.rotation.x = -Math.PI / 2 + (Math.random() - 0.5) * 0.4;
      leaf.rotation.z = Math.random() * Math.PI;
      leaf.castShadow = true;
      pizzaGroup.add(leaf);
    });

    // ── Steam Particles ──────────────────────────────────────────────────
    const STEAM_COUNT = 120;
    const sGeo = new THREE.BufferGeometry();
    const sPos = new Float32Array(STEAM_COUNT * 3);
    const sVel: { x: number; y: number; z: number; life: number; maxLife: number }[] = [];
    for (let i = 0; i < STEAM_COUNT; i++) {
      const angle = Math.random() * Math.PI * 2;
      const r = Math.random() * 1.8;
      sPos[i * 3]     = Math.cos(angle) * r;
      sPos[i * 3 + 1] = Math.random() * 0.5;
      sPos[i * 3 + 2] = Math.sin(angle) * r;
      sVel.push({ x: (Math.random() - 0.5) * 0.01, y: 0.015 + Math.random() * 0.02, z: (Math.random() - 0.5) * 0.01, life: Math.random(), maxLife: 1 });
    }
    sGeo.setAttribute("position", new THREE.BufferAttribute(sPos, 3));
    const sMat = new THREE.PointsMaterial({
      color: 0xFFE4B5, size: 0.08, transparent: true, opacity: 0,
      blending: THREE.AdditiveBlending, depthWrite: false,
    });
    const steamParticles = new THREE.Points(sGeo, sMat);
    scene.add(steamParticles);

    // ── Ambient floating particles (flour dust) ──────────────────────────
    const DUST_COUNT = 60;
    const dGeo = new THREE.BufferGeometry();
    const dPos = new Float32Array(DUST_COUNT * 3);
    for (let i = 0; i < DUST_COUNT; i++) {
      dPos[i * 3]     = (Math.random() - 0.5) * 8;
      dPos[i * 3 + 1] = (Math.random() - 0.5) * 4;
      dPos[i * 3 + 2] = (Math.random() - 0.5) * 8;
    }
    dGeo.setAttribute("position", new THREE.BufferAttribute(dPos, 3));
    const dMat = new THREE.PointsMaterial({
      color: 0xF5DEB3, size: 0.04, transparent: true, opacity: 0.25,
      blending: THREE.AdditiveBlending, depthWrite: false,
    });
    const dust = new THREE.Points(dGeo, dMat);
    scene.add(dust);

    setLoaded(true);

    // ��─ Animation ────────────────────────────────────────────────────────
    let raf: number;
    let t = 0;
    let hoverT = 0;

    const easeCubic = (x: number) => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;

    const animate = () => {
      raf = requestAnimationFrame(animate);
      t += 0.016;

      const hovering = hoverRef.current;
      if (hovering) hoverT = Math.min(1, hoverT + 0.03);
      else hoverT = Math.max(0, hoverT - 0.02);

      const e = easeCubic(hoverT);

      // Pizza slow rotation + tilt
      pizzaGroup.rotation.y = t * (0.25 + e * 0.6);
      pizzaGroup.rotation.x = Math.sin(t * 0.4) * 0.08 + e * 0.15;
      pizzaGroup.position.y = Math.sin(t * 0.6) * 0.08 + e * 0.35;

      // Warm glow pulses on hover
      warmGlow.intensity = e * 12 + Math.sin(t * 2) * e * 3;

      // Steam particles
      const posAttr = sGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < STEAM_COUNT; i++) {
        const v = sVel[i]!;
        v.life += 0.012 + e * 0.015;
        if (v.life >= 1) {
          const angle = Math.random() * Math.PI * 2;
          const r = Math.random() * 1.6;
          posAttr.setXYZ(i, Math.cos(angle) * r, 0.3, Math.sin(angle) * r);
          v.life = 0;
        } else {
          const lifeEase = Math.sin(v.life * Math.PI);
          posAttr.setX(i, posAttr.getX(i) + v.x * lifeEase);
          posAttr.setY(i, posAttr.getY(i) + v.y * (0.5 + e * 0.5));
          posAttr.setZ(i, posAttr.getZ(i) + v.z * lifeEase);
        }
      }
      posAttr.needsUpdate = true;
      sMat.opacity = 0.15 + e * 0.55;

      // Dust slowly drifts
      dust.rotation.y = t * 0.03;

      renderer.render(scene, camera);
    };
    animate();

    // ── Hover events ────────────────────────────────────────────────────
    el.addEventListener("mouseenter", () => { hoverRef.current = true; });
    el.addEventListener("mouseleave", () => { hoverRef.current = false; });

    // ── Resize ──────────────────────────────────────────────────────────
    const onResize = () => {
      renderer.setSize(el.clientWidth, el.clientHeight);
      camera.aspect = el.clientWidth / el.clientHeight;
      camera.updateProjectionMatrix();
    };
    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      renderer.dispose();
      if (renderer.domElement.parentNode === el) el.removeChild(renderer.domElement);
    };
  }, [visible]);

  return (
    <div ref={wrapperRef} style={{ width: "100%", height: "100%", position: "relative" }}>
      {!loaded && (
        <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center" }}>
          <div style={{ position: "relative", width: 64, height: 64 }}>
            <div style={{
              position: "absolute", inset: 0, borderRadius: "50%",
              background: "rgba(245, 158, 11, 0.15)",
              animation: "pizzaSpinnerPulse 1.5s ease-in-out infinite",
            }} />
            <div style={{
              position: "absolute", inset: 8, borderRadius: "50%",
              border: "2px solid transparent",
              borderTopColor: "var(--amber)",
              borderRightColor: "rgba(245, 158, 11, 0.3)",
              animation: "pizzaSpinnerSpin 0.9s linear infinite",
            }} />
            <style>{`
              @keyframes pizzaSpinnerPulse { 0%,100%{transform:scale(1);opacity:0.6} 50%{transform:scale(1.3);opacity:1} }
              @keyframes pizzaSpinnerSpin  { to{transform:rotate(360deg)} }
            `}</style>
          </div>
        </div>
      )}
      <div
        ref={mountRef}
        style={{ width: "100%", height: "100%", opacity: loaded ? 1 : 0, transition: "opacity 0.8s ease", cursor: "pointer" }}
      />
    </div>
  );
}
