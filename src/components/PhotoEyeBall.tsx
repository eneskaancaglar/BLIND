"use client";

/**
 * A photographed eyeball wrapped onto a real 3D sphere (three.js) so the whole
 * ball turns — sclera, veins and iris together — instead of the iris sliding.
 * The photo is a front view, so it is projected onto the front hemisphere:
 * u,v come straight from each vertex's x,y. The ball stays centred; only its
 * orientation changes, gently, toward `lookAt`.
 */

import { useEffect, useRef } from "react";
import * as THREE from "three";

type PhotoEyeBallProps = {
  /** CSS size (px) of the square canvas; the ball fills `ballFraction` of it */
  size: number;
  src: string;
  /** direction to look at, each axis -1…1; null = drift idly */
  lookAt: { x: number; y: number } | null;
  /** extra pixel density when an ancestor is CSS-scaled */
  renderScale?: number;
  /** ball diameter relative to the canvas (matches the frame's almond) */
  ballFraction?: number;
};

const MAX_YAW = (20 * Math.PI) / 180;
const MAX_PITCH = (12 * Math.PI) / 180;

export default function PhotoEyeBall({
  size,
  src,
  lookAt,
  renderScale = 1,
  ballFraction = 71 / 120,
}: PhotoEyeBallProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const lookRef = useRef(lookAt);
  lookRef.current = lookAt;
  const scaleRef = useRef(renderScale);
  scaleRef.current = renderScale;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
    } catch {
      return;
    }
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(0x000000, 0);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(Math.min(dpr * Math.max(1, scaleRef.current) * 1.5, 4));
    renderer.setSize(size, size, false);
    renderer.domElement.style.width = `${size}px`;
    renderer.domElement.style.height = `${size}px`;
    renderer.domElement.className = "photo-eye-canvas";
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    // orthographic: the sphere's silhouette maps exactly onto the photo's circle
    const half = 1 / ballFraction;
    const camera = new THREE.OrthographicCamera(-half, half, half, -half, 0.1, 10);
    camera.position.set(0, 0, 5);

    // project the front-view photo onto the sphere: u,v from x,y
    const geometry = new THREE.SphereGeometry(1, 96, 64);
    const pos = geometry.attributes.position;
    const uv = geometry.attributes.uv;
    for (let i = 0; i < pos.count; i += 1) {
      uv.setXY(i, 0.5 + pos.getX(i) * 0.5, 0.5 + pos.getY(i) * 0.5);
    }
    uv.needsUpdate = true;

    const texture = new THREE.TextureLoader().load(src);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const material = new THREE.MeshBasicMaterial({ map: texture });
    const ball = new THREE.Mesh(geometry, material);
    scene.add(ball);

    const state = { yaw: 0, pitch: 0, vy: 0, vp: 0, tYaw: 0, tPitch: 0, nextWander: 0 };
    const clock = new THREE.Clock();
    let raf = 0;

    const tick = () => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;
      const look = lookRef.current;
      if (look) {
        state.tYaw = Math.max(-1, Math.min(1, look.x)) * MAX_YAW;
        state.tPitch = Math.max(-1, Math.min(1, look.y)) * MAX_PITCH;
      } else if (t > state.nextWander) {
        state.tYaw = (Math.random() - 0.5) * MAX_YAW * 1.4;
        state.tPitch = (Math.random() - 0.5) * MAX_PITCH * 1.4;
        state.nextWander = t + 1.8 + Math.random() * 2.5;
      }
      // critically damped spring: a smooth, deliberate turn
      const k = 60;
      const c = 2 * Math.sqrt(k);
      state.vy += ((state.tYaw - state.yaw) * k - state.vy * c) * dt;
      state.vp += ((state.tPitch - state.pitch) * k - state.vp * c) * dt;
      state.yaw += state.vy * dt;
      state.pitch += state.vp * dt;
      ball.rotation.set(state.pitch, state.yaw, 0, "YXZ");
      renderer.render(scene, camera);
    };
    tick();

    return () => {
      cancelAnimationFrame(raf);
      geometry.dispose();
      material.dispose();
      texture.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [size, src, ballFraction]);

  return <div ref={hostRef} className="photo-eye-ball" style={{ width: size, height: size }} />;
}
