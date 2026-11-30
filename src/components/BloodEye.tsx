"use client";

/**
 * A real-time 3D eyeball (three.js): bloodshot sclera, crimson iris, a wet
 * refracting cornea and fleshy lids that blink. It turns to look at a target:
 * a point on the table, the viewer, the mouse/finger, or wanders when idle.
 */

import { useEffect, useRef, useState, type MutableRefObject } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { paintEyeTexture } from "@/lib/eyeTextures";

export type EyeGaze =
  | { kind: "idle" }
  /** stare straight out of the screen at the player */
  | { kind: "viewer" }
  /** look at a point, given as an offset from the eye centre (same px space as `reach`) */
  | { kind: "point"; x: number; y: number; reach?: number }
  /** follow the mouse / finger anywhere on the page */
  | { kind: "pointer" };

export type EyeMood = "calm" | "tense" | "dread";

type BloodEyeProps = {
  /** CSS size in px (layout space) */
  size: number;
  gaze: EyeGaze;
  mood?: EyeMood;
  /** extra resolution factor when an ancestor is CSS-scaled (e.g. the table frame) */
  renderScale?: number;
  className?: string;
  onUnsupported?: () => void;
  /**
   * "socket": the whole eyeball sits in a hollow (table).
   * "window": a close-up through an almond lid opening, fading into darkness (menu).
   */
  framing?: "socket" | "window";
  /**
   * "flesh": skin lids; "felt": the table cloth closing over the eye;
   * "dark": blackened, wet socket flesh — the eye fused into the table
   */
  lidStyle?: "flesh" | "felt" | "dark";
  /** receives the live gaze each frame (drives the cloth wrinkles) */
  gazeSink?: MutableRefObject<{ yaw: number; pitch: number; blink: number }>;
};

const MAX_YAW = 0.72;
const MAX_PITCH = 0.55;

function clamp(v: number, lo: number, hi: number) {
  return Math.min(hi, Math.max(lo, v));
}

function makePupil(angle: number) {
  const g = new THREE.SphereGeometry(1.004, 48, 6, 0, Math.PI * 2, 0, angle);
  g.rotateX(Math.PI / 2);
  return g;
}

export default function BloodEye({
  size,
  gaze,
  mood = "calm",
  renderScale = 1,
  className = "",
  onUnsupported,
  framing = "socket",
  lidStyle = "flesh",
  gazeSink,
}: BloodEyeProps) {
  const sinkRef = useRef(gazeSink);
  sinkRef.current = gazeSink;
  const isWindow = framing === "window";
  const height = isWindow ? Math.round(size * 0.5) : size;
  const hostRef = useRef<HTMLDivElement>(null);
  const gazeRef = useRef(gaze);
  const moodRef = useRef(mood);
  const scaleRef = useRef(renderScale);
  const resizeRef = useRef<(() => void) | null>(null);
  const [failed, setFailed] = useState(false);

  gazeRef.current = gaze;
  moodRef.current = mood;

  useEffect(() => {
    scaleRef.current = renderScale;
    resizeRef.current?.();
  }, [renderScale, size]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
    } catch {
      setFailed(true);
      onUnsupported?.();
      return;
    }

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.95;
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.className = "blood-eye-canvas";
    host.appendChild(renderer.domElement);

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      // render 1.5× denser than displayed and let the browser downsample: crisp edges & veins
      renderer.setPixelRatio(Math.min(dpr * Math.max(0.5, scaleRef.current) * 1.5, 4));
      renderer.setSize(size, height, false);
      renderer.domElement.style.width = `${size}px`;
      renderer.domElement.style.height = `${height}px`;
    };
    resizeRef.current = resize;
    resize();

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(26, size / height, 0.1, 50);
    // close-up for the menu window, full eyeball for the table socket
    camera.position.set(0, 0, isWindow ? 2.7 : 4.75);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    scene.environmentIntensity = 0.45;

    // --- lights: warm candle key, cold fill, blood-red rim, a catch-light by the camera
    scene.add(new THREE.AmbientLight(0x401014, 0.6));
    const key = new THREE.DirectionalLight(0xffd2a0, 2.2);
    key.position.set(-2.5, 3, 4);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0x8090c0, 0.35);
    fill.position.set(3, -1, 2);
    scene.add(fill);
    const rim = new THREE.PointLight(0xff1830, 18, 10);
    rim.position.set(2.2, -1.6, -1.5);
    scene.add(rim);
    const catchLight = new THREE.PointLight(0xffffff, 9, 10);
    catchLight.position.set(1.1, 1.4, 4.2);
    scene.add(catchLight);

    // --- eyeball
    const eye = new THREE.Group();
    scene.add(eye);

    const texCanvas = paintEyeTexture({ width: 2048 });
    const texture = new THREE.CanvasTexture(texCanvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

    const scleraGeo = new THREE.SphereGeometry(1, 96, 64);
    const scleraMat = new THREE.MeshPhysicalMaterial({
      map: texture,
      roughness: 0.32,
      clearcoat: 1,
      clearcoatRoughness: 0.05,
      envMapIntensity: 0.55,
      sheen: 0.4,
      sheenColor: new THREE.Color(0xff6060),
    });
    const sclera = new THREE.Mesh(scleraGeo, scleraMat);
    eye.add(sclera);

    let pupilAngle = 0.15;
    let pupilGeo = makePupil(pupilAngle);
    const pupilMat = new THREE.MeshPhysicalMaterial({ color: 0x020000, roughness: 0.15, clearcoat: 1 });
    const pupil = new THREE.Mesh(pupilGeo, pupilMat);
    eye.add(pupil);

    // wet, refracting cornea bulging over the iris
    const corneaGeo = new THREE.SphereGeometry(0.6, 64, 48);
    const corneaMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transmission: 1,
      thickness: 0.35,
      ior: 1.376,
      roughness: 0,
      clearcoat: 1,
      clearcoatRoughness: 0,
      specularIntensity: 1,
      envMapIntensity: 0.55,
      transparent: true,
    });
    const cornea = new THREE.Mesh(corneaGeo, corneaMat);
    cornea.position.z = 0.5;
    eye.add(cornea);

    // a thin tear film over everything for that glistening look
    const filmGeo = new THREE.SphereGeometry(1.008, 96, 64);
    const filmMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.05,
      roughness: 0.02,
      clearcoat: 1,
      envMapIntensity: 0.8,
      depthWrite: false,
    });
    eye.add(new THREE.Mesh(filmGeo, filmMat));

    // --- fleshy lids with a wrinkled skin bump
    const skinCanvas = document.createElement("canvas");
    skinCanvas.width = 256;
    skinCanvas.height = 256;
    const skinCtx = skinCanvas.getContext("2d")!;
    const skinImg = skinCtx.createImageData(256, 256);
    for (let i = 0; i < 256 * 256; i += 1) {
      const y = Math.floor(i / 256);
      const v = 128 + Math.sin(y * 0.55 + Math.sin(i * 0.013) * 2) * 40 + (Math.random() - 0.5) * 70;
      skinImg.data[i * 4] = skinImg.data[i * 4 + 1] = skinImg.data[i * 4 + 2] = v;
      skinImg.data[i * 4 + 3] = 255;
    }
    skinCtx.putImageData(skinImg, 0, 0);
    const skinBump = new THREE.CanvasTexture(skinCanvas);
    skinBump.wrapS = skinBump.wrapT = THREE.RepeatWrapping;
    skinBump.repeat.set(3, 2);
    const lidMat = new THREE.MeshPhysicalMaterial({
      color: 0x5a1519,
      roughness: 0.55,
      bumpMap: skinBump,
      bumpScale: 0.025,
      clearcoat: 0.45,
      clearcoatRoughness: 0.35,
      sheen: 0.8,
      sheenColor: new THREE.Color(0xa63a3a),
      side: THREE.DoubleSide,
      envMapIntensity: 0.18,
    });
    if (lidStyle === "dark") {
      lidMat.color.set(0x220506);
      lidMat.roughness = 0.38;
      lidMat.clearcoat = 0.9;
      lidMat.clearcoatRoughness = 0.18;
      lidMat.sheen = 0.7;
      lidMat.sheenColor.set(0x6a1418);
      lidMat.bumpScale = 0.03;
      lidMat.envMapIntensity = 0.35;
      skinBump.repeat.set(5, 3);
    }
    if (lidStyle === "felt") {
      // the oxblood cloth itself closes over the eye
      lidMat.color.set(0x6c171f);
      lidMat.roughness = 0.92;
      lidMat.clearcoat = 0;
      lidMat.sheen = 1;
      lidMat.sheenRoughness = 0.8;
      lidMat.sheenColor.set(0x9a3038);
      lidMat.bumpScale = 0.012;
      lidMat.envMapIntensity = 0.05;
      skinBump.repeat.set(14, 7);
    }
    if (isWindow) {
      // in the dark the lids read as shadowed skin, not as a shell
      lidMat.color.set(0x2c080b);
      lidMat.sheenColor.set(0x6a1c1f);
    }
    const upperGeo = new THREE.SphereGeometry(1.07, 96, 32, 0, Math.PI * 2, 0, Math.PI / 2);
    const lowerGeo = new THREE.SphereGeometry(1.07, 96, 32, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
    const upperLid = new THREE.Mesh(upperGeo, lidMat);
    const lowerLid = new THREE.Mesh(lowerGeo, lidMat);
    scene.add(upperLid, lowerLid);

    // wet red rims along the lid edges
    const rimMat = new THREE.MeshPhysicalMaterial(
      lidStyle === "felt"
        ? { color: 0x2a050a, roughness: 0.9, envMapIntensity: 0.05 }
        : lidStyle === "dark"
          ? { color: 0x7a1016, roughness: 0.15, clearcoat: 1, envMapIntensity: 0.7 }
          : { color: 0x6a0d12, roughness: 0.25, clearcoat: 1, envMapIntensity: 0.5 }
    );
    const rimGeo = new THREE.TorusGeometry(1.07, 0.035, 12, 96);
    rimGeo.rotateX(Math.PI / 2);
    const upperRim = new THREE.Mesh(rimGeo, rimMat);
    const lowerRim = new THREE.Mesh(rimGeo, rimMat);
    upperLid.add(upperRim);
    lowerLid.add(lowerRim);

    // --- motion state (critically damped springs)
    const state = {
      yaw: 0,
      pitch: 0,
      vYaw: 0,
      vPitch: 0,
      tYaw: 0,
      tPitch: 0,
      jitterYaw: 0,
      jitterPitch: 0,
      nextJitter: 0,
      nextWander: 0,
      blink: 0, // 0 open … 1 closed
      blinkStart: -1,
      nextBlink: 1.5 + Math.random() * 3,
      pupil: 0.15,
      lastKind: "",
    };

    const pointer = { x: window.innerWidth / 2, y: window.innerHeight / 3, seen: false };
    const onPointer = (e: PointerEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.seen = true;
    };
    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("pointerdown", onPointer, { passive: true });

    const clock = new THREE.Clock();
    let raf = 0;
    let disposed = false;

    const tick = () => {
      if (disposed) return;
      raf = requestAnimationFrame(tick);
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;
      const g = gazeRef.current;
      const m = moodRef.current;

      // ---- where to look
      let targetYaw = 0;
      let targetPitch = 0;
      let pupilTarget = m === "dread" ? 0.22 : m === "tense" ? 0.13 : 0.16;

      if (g.kind === "viewer") {
        pupilTarget = 0.075; // pin-prick stare
      } else if (g.kind === "point") {
        const reach = g.reach ?? 260;
        targetYaw = Math.atan2(g.x, reach);
        targetPitch = Math.atan2(g.y, reach);
      } else if (g.kind === "pointer") {
        const rect = host.getBoundingClientRect();
        if (pointer.seen) {
          const dx = pointer.x - (rect.left + rect.width / 2);
          const dy = pointer.y - (rect.top + rect.height / 2);
          targetYaw = Math.atan2(dx, isWindow ? 520 : 420);
          targetPitch = Math.atan2(dy, isWindow ? 700 : 420);
          if (Math.hypot(dx, dy) < rect.width * 0.6) pupilTarget = 0.09; // you got too close
        } else if (t > state.nextWander) {
          state.tYaw = (Math.random() - 0.5) * 0.9;
          state.tPitch = (Math.random() - 0.5) * 0.5;
          state.nextWander = t + 1.6 + Math.random() * 2.4;
        }
        if (!pointer.seen) {
          targetYaw = state.tYaw;
          targetPitch = state.tPitch;
        }
      } else {
        if (t > state.nextWander) {
          state.tYaw = (Math.random() - 0.5) * 1.0;
          state.tPitch = (Math.random() - 0.5) * 0.6;
          state.nextWander = t + 1.2 + Math.random() * 2.8;
        }
        targetYaw = state.tYaw;
        targetPitch = state.tPitch;
      }

      // a new target sometimes triggers a blink, like a real saccade
      const kindKey = g.kind === "point" ? `p${Math.round(g.x / 20)}:${Math.round(g.y / 20)}` : g.kind;
      if (kindKey !== state.lastKind) {
        if (state.lastKind && Math.random() < 0.6 && state.blinkStart < 0) state.blinkStart = t;
        state.lastKind = kindKey;
      }

      // micro-saccades; nervous tremor when tense/dread
      if (!reduceMotion && t > state.nextJitter) {
        const amp = m === "dread" ? 0.05 : m === "tense" ? 0.03 : 0.015;
        state.jitterYaw = (Math.random() - 0.5) * amp;
        state.jitterPitch = (Math.random() - 0.5) * amp;
        state.nextJitter = t + (m === "calm" ? 0.5 + Math.random() * 1.2 : 0.12 + Math.random() * 0.3);
      }

      // through the narrow menu window the iris must never hide behind the lids
      const maxYaw = isWindow ? 0.42 : MAX_YAW;
      const maxPitch = isWindow ? 0.2 : MAX_PITCH;
      targetYaw = clamp(targetYaw + state.jitterYaw, -maxYaw, maxYaw);
      targetPitch = clamp(targetPitch + state.jitterPitch, -maxPitch, maxPitch);

      const k = reduceMotion ? 40 : 160;
      const c = 2 * Math.sqrt(k);
      state.vYaw += ((targetYaw - state.yaw) * k - state.vYaw * c) * dt;
      state.vPitch += ((targetPitch - state.pitch) * k - state.vPitch * c) * dt;
      state.yaw += state.vYaw * dt;
      state.pitch += state.vPitch * dt;
      eye.rotation.set(state.pitch, state.yaw, 0, "YXZ");

      // ---- pupil
      state.pupil += (pupilTarget - state.pupil) * Math.min(1, dt * 6);
      if (Math.abs(state.pupil - pupilAngle) > 0.002) {
        pupilAngle = state.pupil;
        pupil.geometry.dispose();
        pupilGeo = makePupil(pupilAngle);
        pupil.geometry = pupilGeo;
      }

      // ---- blinking
      if (state.blinkStart < 0 && t > state.nextBlink) {
        state.blinkStart = t;
      }
      if (state.blinkStart >= 0) {
        const p = (t - state.blinkStart) / 0.22;
        state.blink = p < 0.45 ? p / 0.45 : p < 1 ? 1 - (p - 0.45) / 0.55 : 0;
        if (p >= 1) {
          state.blinkStart = -1;
          state.nextBlink = t + (m === "dread" ? 1.2 : 2.5) + Math.random() * 4;
        }
      }

      // lids: open angles follow the gaze a little, close together on a blink
      // almond opening; it widens in dread, narrows to a glare when tense
      const underCloth = lidStyle === "felt" || lidStyle === "dark";
      const baseUpper = isWindow ? 0.5 : underCloth ? 0.48 : 0.6;
      const baseLower = isWindow ? 0.42 : underCloth ? 0.42 : 0.62;
      // under the cloth the eyeball is always framed by felt: lids never fully retract
      const maxUpper = underCloth ? 0.72 : 1.05;
      const maxLower = underCloth ? 0.6 : 0.9;
      const openUpper = clamp(baseUpper - state.pitch * 0.6, 0.3, maxUpper) + (m === "dread" ? 0.14 : m === "tense" ? -0.06 : 0);
      const openLower = clamp(baseLower + state.pitch * 0.2, 0.3, maxLower) + (m === "dread" ? 0.1 : 0);
      upperLid.rotation.x = -openUpper * (1 - state.blink) + 0.06 * state.blink;
      lowerLid.rotation.x = openLower * (1 - state.blink) - 0.06 * state.blink;
      upperLid.rotation.y = state.yaw * 0.15;
      lowerLid.rotation.y = state.yaw * 0.15;

      const sink = sinkRef.current;
      if (sink) {
        sink.current.yaw = state.yaw;
        sink.current.pitch = state.pitch;
        sink.current.blink = state.blink;
      }

      // breathing rim light
      rim.intensity = 18 + Math.sin(t * (m === "calm" ? 1.2 : 3)) * 6;

      renderer.render(scene, camera);
    };
    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("pointerdown", onPointer);
      resizeRef.current = null;
      [scleraGeo, pupilGeo, corneaGeo, filmGeo, upperGeo, lowerGeo, rimGeo].forEach((geo) => geo.dispose());
      [scleraMat, pupilMat, corneaMat, filmMat, lidMat, rimMat].forEach((mat) => mat.dispose());
      texture.dispose();
      skinBump.dispose();
      envTexture.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
    // size changes rebuild the renderer; gaze/mood/scale are read through refs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size, framing, lidStyle]);

  if (failed) return null;

  return <div ref={hostRef} className={`blood-eye ${className}`} style={{ width: size, height }} />;
}
