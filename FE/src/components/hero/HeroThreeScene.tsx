'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface HeroThreeSceneProps {
  scrollProgress: number;
}

export default function HeroThreeScene({ scrollProgress }: HeroThreeSceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef(scrollProgress);

  useEffect(() => {
    scrollRef.current = scrollProgress;
  }, [scrollProgress]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    // Probe WebGL silently first so Three.js never triggers an error overlay when contexts are blocked
    const canvas = document.createElement('canvas');
    const gl =
      canvas.getContext('webgl2', { alpha: true, antialias: true }) ||
      canvas.getContext('webgl', { alpha: true, antialias: true });
    if (!gl) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        context: gl,
        alpha: true,
        antialias: true,
        powerPreference: 'default',
      });
    } catch {
      return;
    }

    let rafId = 0;
    const handleContextLost = (e: Event) => {
      e.preventDefault();
      cancelAnimationFrame(rafId);
    };
    canvas.addEventListener('webglcontextlost', handleContextLost, false);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      52,
      container.clientWidth / Math.max(container.clientHeight, 1),
      0.1,
      100,
    );
    camera.position.set(0, 2.2, 11);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    // Subtle 3D particle wave field in Limetra's violet -> teal palette
    const cols = 56;
    const rows = 28;
    const count = cols * rows;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const baseXZ = new Float32Array(count * 2);

    const colorViolet = new THREE.Color('#8B5CF6');
    const colorTeal = new THREE.Color('#2DD4BF');
    const tempColor = new THREE.Color();

    let idx = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const u = c / (cols - 1);
        const v = r / (rows - 1);
        const x = (u - 0.5) * 30;
        const z = (v - 0.5) * 18 - 1;

        baseXZ[idx * 2] = x;
        baseXZ[idx * 2 + 1] = z;

        positions[idx * 3] = x;
        positions[idx * 3 + 1] = -2.2;
        positions[idx * 3 + 2] = z;

        tempColor.copy(colorViolet).lerp(colorTeal, u * 0.75 + v * 0.25);
        colors[idx * 3] = tempColor.r;
        colors[idx * 3 + 1] = tempColor.g;
        colors[idx * 3 + 2] = tempColor.b;
        idx++;
      }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    // Soft circular glow texture so particles look smooth instead of default squares
    const spriteCanvas = document.createElement('canvas');
    spriteCanvas.width = 64;
    spriteCanvas.height = 64;
    const ctx = spriteCanvas.getContext('2d');
    if (ctx) {
      const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      grad.addColorStop(0, 'rgba(255,255,255,1)');
      grad.addColorStop(0.35, 'rgba(255,255,255,0.65)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 64, 64);
    }
    const spriteTexture = new THREE.CanvasTexture(spriteCanvas);

    const material = new THREE.PointsMaterial({
      size: 0.26,
      map: spriteTexture,
      vertexColors: true,
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const points = new THREE.Points(geometry, material);
    points.rotation.x = 0.28;
    scene.add(points);

    // Mouse parallax target
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    const handlePointerMove = (e: PointerEvent) => {
      pointer.tx = (e.clientX / window.innerWidth - 0.5) * 2;
      pointer.ty = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    const resizeObserver = new ResizeObserver(() => {
      const w = container.clientWidth;
      const h = Math.max(container.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime() * 0.55;
      const s = scrollRef.current;

      pointer.x += (pointer.tx - pointer.x) * 0.04;
      pointer.y += (pointer.ty - pointer.y) * 0.04;

      const posAttr = geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < count; i++) {
        const x = baseXZ[i * 2];
        const z = baseXZ[i * 2 + 1];
        const y =
          Math.sin(x * 0.32 + t) * 0.55 +
          Math.cos(z * 0.42 + t * 0.85) * 0.45 -
          2.0;
        posAttr.setY(i, y);
      }
      posAttr.needsUpdate = true;

      // Scroll-driven 3D camera parallax depth
      camera.position.x = pointer.x * 0.9;
      camera.position.y = 2.2 - pointer.y * 0.45 - s * 2.4;
      camera.position.z = 11 - s * 3.8;
      camera.lookAt(0, -1.2 - s * 0.8, 0);

      points.rotation.z = s * 0.08 + pointer.x * 0.025;
      material.opacity = Math.max(0.48 - s * 0.32, 0.12);

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      window.removeEventListener('pointermove', handlePointerMove);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      geometry.dispose();
      material.dispose();
      spriteTexture.dispose();
      renderer.dispose();
      // Release the WebGL context slot cleanly (important with React Strict Mode & route switches)
      renderer.forceContextLoss();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
    />
  );
}
