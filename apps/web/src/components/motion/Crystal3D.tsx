"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

export function Crystal3D() {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 400;
    const height = container.clientHeight || 400;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.z = 5.2;

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    // Lighting for iridescent quartz prism shine
    const ambient = new THREE.AmbientLight(0xffffff, 0.8);
    scene.add(ambient);

    const cyanLight = new THREE.PointLight(0x22d3ee, 24, 20);
    cyanLight.position.set(3.2, 2.8, 3.8);
    scene.add(cyanLight);

    const goldLight = new THREE.PointLight(0xfbbf24, 22, 20);
    goldLight.position.set(-3.2, 1.8, 3.2);
    scene.add(goldLight);

    const violetLight = new THREE.PointLight(0xa855f7, 20, 20);
    violetLight.position.set(0, -3.2, 2.8);
    scene.add(violetLight);

    const rimLight = new THREE.DirectionalLight(0xffffff, 2.0);
    rimLight.position.set(2, 5, -3);
    scene.add(rimLight);

    const group = new THREE.Group();
    scene.add(group);

    // Outer faceted iridescent dodecahedron quartz crystal
    const outerGeo = new THREE.DodecahedronGeometry(1.58, 0);
    const outerMat = new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      metalness: 0.1,
      roughness: 0.04,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      side: THREE.DoubleSide,
      clearcoat: 1,
      clearcoatRoughness: 0.03,
      iridescence: 1,
      iridescenceIOR: 1.85,
      iridescenceThicknessRange: [120, 720],
      specularIntensity: 1.8,
      flatShading: true,
    });
    const outerMesh = new THREE.Mesh(outerGeo, outerMat);
    group.add(outerMesh);

    // Crisp facet edges
    const edgesGeo = new THREE.EdgesGeometry(outerGeo);
    const edgesMat = new THREE.LineBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.35,
    });
    const edges = new THREE.LineSegments(edgesGeo, edgesMat);
    group.add(edges);

    // Bright center light radiating from inside the crystal
    const centerLight = new THREE.PointLight(0xffffff, 55, 14);
    centerLight.position.set(0, 0, 0);
    group.add(centerLight);

    // Center glowing starlight core + outward flashy flare
    const starGeo = new THREE.SphereGeometry(0.28, 24, 24);
    const starMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.98,
    });
    const starMesh = new THREE.Mesh(starGeo, starMat);
    group.add(starMesh);

    const flareGeo = new THREE.SphereGeometry(0.65, 24, 24);
    const flareMat = new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const flareMesh = new THREE.Mesh(flareGeo, flareMat);
    group.add(flareMesh);

    // Middle prism layer (counter-rotating)
    const midGeo = new THREE.IcosahedronGeometry(1.12, 0);
    const midMat = new THREE.MeshPhysicalMaterial({
      color: 0x818cf8,
      roughness: 0.06,
      metalness: 0.15,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      side: THREE.DoubleSide,
      iridescence: 1,
      flatShading: true,
    });
    const midMesh = new THREE.Mesh(midGeo, midMat);
    group.add(midMesh);

    // Crisp internal layer lines for middle prism
    const midEdges = new THREE.LineSegments(
      new THREE.EdgesGeometry(midGeo),
      new THREE.LineBasicMaterial({ color: 0xa5f3fc, transparent: true, opacity: 0.65 })
    );
    midMesh.add(midEdges);

    // Inner glowing prism core
    const coreGeo = new THREE.OctahedronGeometry(0.72, 0);
    const coreMat = new THREE.MeshPhysicalMaterial({
      color: 0x22d3ee,
      emissive: 0x4f46e5,
      emissiveIntensity: 1.1,
      roughness: 0.15,
      metalness: 0.2,
      flatShading: true,
      transparent: true,
      opacity: 0.85,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    group.add(coreMesh);

    // Crisp internal layer lines for inner prism
    const coreEdges = new THREE.LineSegments(
      new THREE.EdgesGeometry(coreGeo),
      new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 })
    );
    coreMesh.add(coreEdges);

    // Orbiting particles
    const particleCount = 60;
    const positions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const r = 1.9 + Math.random() * 0.65;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = r * Math.cos(phi);
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const pMat = new THREE.PointsMaterial({
      color: 0xa5f3fc,
      size: 0.055,
      transparent: true,
      opacity: 0.85,
    });
    const particles = new THREE.Points(pGeo, pMat);
    group.add(particles);

    // 2 counter-rotating glowing energy rings
    const ring1Geo = new THREE.TorusGeometry(2.05, 0.018, 12, 72);
    const ring1Mat = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.55,
    });
    const ring1 = new THREE.Mesh(ring1Geo, ring1Mat);
    ring1.rotation.x = Math.PI / 3;
    scene.add(ring1);

    const ring2Geo = new THREE.TorusGeometry(2.28, 0.014, 12, 72);
    const ring2Mat = new THREE.MeshBasicMaterial({
      color: 0xa855f7,
      transparent: true,
      opacity: 0.45,
    });
    const ring2 = new THREE.Mesh(ring2Geo, ring2Mat);
    ring2.rotation.y = Math.PI / 3;
    scene.add(ring2);

    // Pointer drag-to-rotate + cursor shimmer + click pulse
    let isDragging = false;
    let moved = false;
    let prevX = 0;
    let prevY = 0;
    let velX = 0.004;
    let velY = 0.006;
    let targetLightX = 2;
    let targetLightY = 5;
    let pulse = 0;

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      moved = false;
      prevX = e.clientX;
      prevY = e.clientY;
    };
    const onPointerMove = (e: PointerEvent) => {
      targetLightX = ((e.clientX / window.innerWidth) - 0.5) * 10;
      targetLightY = -((e.clientY / window.innerHeight) - 0.5) * 10;
      if (!isDragging) return;
      const dx = e.clientX - prevX;
      const dy = e.clientY - prevY;
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) moved = true;
      velY = dx * 0.004;
      velX = dy * 0.004;
      group.rotation.y += velY;
      group.rotation.x += velX;
      prevX = e.clientX;
      prevY = e.clientY;
    };
    const onPointerUp = () => {
      if (isDragging && !moved) {
        pulse = 1;
      }
      isDragging = false;
    };

    const dom = renderer.domElement;
    dom.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);

    let frameId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      // Orbit rainbow prism lights
      cyanLight.position.set(Math.cos(t * 0.8) * 3.6, Math.sin(t * 0.6) * 2.5, 3.5);
      goldLight.position.set(Math.cos(t * 0.8 + 2.1) * 3.6, Math.sin(t * 0.7 + 1.0) * 2.5, 3.2);
      violetLight.position.set(Math.cos(t * 0.8 + 4.2) * 3.6, Math.sin(t * 0.5 + 2.0) * 2.5, 3.0);

      // Cursor-reactive shimmer light
      rimLight.position.x += (targetLightX - rimLight.position.x) * 0.08;
      rimLight.position.y += (targetLightY - rimLight.position.y) * 0.08;

      // Click-to-pulse decay
      pulse *= 0.93;

      if (!isDragging) {
        group.rotation.y += 0.009 + pulse * 0.08;
        group.rotation.x = Math.sin(t * 0.9) * 0.28;
        group.rotation.z = Math.cos(t * 0.7) * 0.12;
      }
      group.position.y = Math.sin(t * 1.4) * 0.14;
      group.scale.setScalar(1 + pulse * 0.12);
      ring1.rotation.z += 0.012 + pulse * 0.05;
      ring1.rotation.y += 0.006;
      ring2.rotation.z -= 0.01 + pulse * 0.05;
      ring2.rotation.x += 0.007;
      midMesh.rotation.y += 0.011;
      midMesh.rotation.z -= 0.008;
      starMesh.scale.setScalar(1 + Math.sin(t * 3.5) * 0.14 + pulse * 0.5);
      flareMesh.scale.setScalar(1 + Math.sin(t * 3.5) * 0.35 + pulse * 0.8);
      flareMat.opacity = 0.22 + Math.abs(Math.sin(t * 3.5)) * 0.22 + pulse * 0.35;
      centerLight.intensity = 55 + Math.sin(t * 3.5) * 18 + pulse * 60;
      coreMesh.rotation.y -= 0.014 + pulse * 0.08;
      coreMesh.rotation.x += 0.008;
      coreMesh.scale.setScalar(1 + Math.sin(t * 2.4) * 0.06 + pulse * 0.25);
      coreMat.emissiveIntensity = 1.1 + pulse * 2.2;
      particles.rotation.y += 0.0025 + pulse * 0.03;

      renderer.render(scene, camera);
    };
    animate();

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 400;
      const h = container.clientHeight || 400;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(frameId);
      dom.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("resize", onResize);
      renderer.dispose();
      outerGeo.dispose();
      outerMat.dispose();
      edgesGeo.dispose();
      edgesMat.dispose();
      coreGeo.dispose();
      coreMat.dispose();
      pGeo.dispose();
      pMat.dispose();
      if (dom.parentNode === container) {
        container.removeChild(dom);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      title="Drag to rotate 3D crystal"
      className="h-full w-full cursor-grab active:cursor-grabbing"
    />
  );
}
