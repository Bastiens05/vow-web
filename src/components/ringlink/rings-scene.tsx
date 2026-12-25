"use client";

import { Component, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode, type RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import { ringMotion } from "./motion";

const REDUCE_QUERY = "(prefers-reduced-motion: reduce)";
const MOBILE_QUERY = "(max-width: 899px)";

function subscribeMedia(query: string, onChange: () => void) {
  const media = window.matchMedia(query);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

function useMediaQuery(query: string) {
  return useSyncExternalStore(
    (onChange) => subscribeMedia(query, onChange),
    () => window.matchMedia(query).matches,
    () => false,
  );
}

let webgl: boolean | null = null;

function webglAvailable() {
  if (webgl !== null) return webgl;
  try {
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
    if (!context) {
      webgl = false;
      return false;
    }
    context.getExtension("WEBGL_lose_context")?.loseContext();
    webgl = true;
  } catch {
    webgl = false;
  }
  return webgl;
}

function smoothstep(value: number) {
  const t = THREE.MathUtils.clamp(value, 0, 1);
  return t * t * (3 - 2 * t);
}

function Band({
  color,
  roughness,
  radial,
  tubular,
  meshRef,
}: {
  color: string;
  roughness: number;
  radial: number;
  tubular: number;
  meshRef: RefObject<THREE.Mesh | null>;
}) {
  return (
    <mesh ref={meshRef}>
      <torusGeometry args={[1, 0.052, radial, tubular]} />
      <meshStandardMaterial color={color} metalness={1} roughness={roughness} envMapIntensity={1.35} />
    </mesh>
  );
}

function Reflections({ reduce }: { reduce: boolean }) {
  const scene = useThree((state) => state.scene);
  const light = useRef<THREE.DirectionalLight>(null);
  const spin = useRef(0);

  useFrame((_, delta) => {
    if (reduce) return;
    const step = Math.min(delta, 1 / 30);
    spin.current += step * 0.7;
    scene.environmentRotation?.set(0.15, spin.current, 0);
    if (!light.current) return;
    const angle = spin.current * 1.35;
    light.current.position.set(Math.cos(angle) * 4.4, 2.6 + Math.sin(angle * 0.5) * 0.8, Math.sin(angle) * 4.4);
  });

  return <directionalLight ref={light} intensity={2.1} color="#fff4e4" />;
}

function heroSlotWorldY(distance: number, fov: number, lookY: number, fallback: number) {
  const slot = document.querySelector(".ringlink-hero-slot");
  const scroller = document.querySelector(".ringlink");
  if (!(slot instanceof HTMLElement) || !(scroller instanceof HTMLElement) || slot.offsetHeight < 8) return fallback;
  const scrollerTop = scroller.getBoundingClientRect().top;
  const center = slot.getBoundingClientRect().top - scrollerTop + scroller.scrollTop + slot.offsetHeight * 0.42;
  const ndcY = 1 - (2 * center) / window.innerHeight;
  const half = Math.tan(THREE.MathUtils.degToRad(fov / 2)) * distance;
  return lookY + ndcY * half;
}

function LinkedRings({ reduce, mobile }: { reduce: boolean; mobile: boolean }) {
  const group = useRef<THREE.Group>(null);
  const platinum = useRef<THREE.Mesh>(null);
  const gold = useRef<THREE.Mesh>(null);
  const shown = useRef(0);
  const idle = useRef(0);
  const look = useRef({ x: 0, y: 0 });
  const getThree = useThree((state) => state.get);
  const invalidate = useThree((state) => state.invalidate);
  const radial = mobile ? 24 : 40;
  const tubular = mobile ? 80 : 128;
  const restY = mobile ? 0.95 : 0.58;
  const restScale = mobile ? 0.36 : 0.52;
  const baseZ = mobile ? 7.15 : 6.4;
  const lookY = mobile ? 0.08 : restY * 0.35;

  useLayoutEffect(() => {
    platinum.current?.position.set(-0.62, 0, 0);
    platinum.current?.rotation.set(1.05, 0.05, 0.12);
    gold.current?.position.set(0.62, 0, 0);
    gold.current?.rotation.set(1.02, 0.28, -0.08);
    if (group.current) {
      group.current.position.set(0, restY, 0);
      group.current.scale.setScalar(restScale);
      group.current.rotation.set(0, 0, 0);
    }
    getThree().camera.position.set(0, 0.12, baseZ);
    getThree().camera.lookAt(0, lookY, 0);
    invalidate();
  }, [baseZ, getThree, invalidate, lookY, restScale, restY]);

  useEffect(() => {
    if (!reduce) return;
    const poke = () => invalidate();
    ringMotion.onScroll = poke;
    poke();
    return () => {
      if (ringMotion.onScroll === poke) ringMotion.onScroll = null;
    };
  }, [invalidate, reduce]);

  useFrame((state, delta) => {
    if (!group.current || !platinum.current || !gold.current) return;
    const step = Math.min(delta, 1 / 30);
    const progress = reduce ? ringMotion.progress : (shown.current = THREE.MathUtils.damp(shown.current, ringMotion.progress, 5.5, step));
    if (!reduce) {
      idle.current += step * 0.38;
      look.current.x = THREE.MathUtils.damp(look.current.x, ringMotion.dragging ? 0 : ringMotion.px, 3.2, step);
      look.current.y = THREE.MathUtils.damp(look.current.y, ringMotion.dragging ? 0 : ringMotion.py, 3.2, step);
      if (!ringMotion.dragging) {
        ringMotion.dragYaw += ringMotion.velocity * step;
        ringMotion.velocity *= Math.exp(-0.45 * step);
        if (Math.abs(ringMotion.velocity) < 0.015) ringMotion.velocity = 0;
      }
    }
    const unite = smoothstep(progress);
    const apart = THREE.MathUtils.lerp(0.62, 0.02, unite);
    const link = THREE.MathUtils.lerp(0.28, 1.68, unite);
    const breathe = reduce ? 0 : Math.sin(idle.current * 1.6) * 0.03 * (1 - unite);
    const lookX = reduce ? 0 : look.current.x;
    const lookY = reduce ? 0 : look.current.y;

    const lift =
      (reduce ? smoothstep(Math.min(1, progress / 0.18)) * 0.95 : 0) +
      (mobile ? 0 : smoothstep(Math.max(0, (progress - 0.68) / 0.2)) * 1.05);
    const anchorY = mobile ? heroSlotWorldY(baseZ, 32, lookY, restY) : restY;
    platinum.current.position.set(-apart, breathe, 0);
    gold.current.position.set(apart, -breathe, 0);
    platinum.current.rotation.set(1.05, 0.08, 0.12);
    gold.current.rotation.set(1.02 + unite * 0.22, link, -0.08);
    group.current.position.set(lookX * 0.08, anchorY + lift, 0);
    group.current.scale.setScalar(restScale);
    group.current.rotation.y = (reduce ? 0 : idle.current) + progress * Math.PI * 1.45 + ringMotion.dragYaw + lookX * 0.28;
    group.current.rotation.x = lookY * 0.2;
    group.current.rotation.z = lookX * -0.08;

    const zoom = THREE.MathUtils.lerp(1, 0.78, unite);
    const camera = state.camera;
    if (reduce) {
      camera.position.set(0, 0.12, baseZ * zoom);
    } else {
      camera.position.z = THREE.MathUtils.damp(camera.position.z, baseZ * zoom, 4, step);
      camera.position.x = THREE.MathUtils.damp(camera.position.x, lookX * 0.18, 3, step);
    }
    camera.lookAt(0, lookY, 0);
  });

  return (
    <group ref={group} position={[0, restY, 0]} scale={restScale}>
      <Band color="#121417" roughness={0.28} radial={radial} tubular={tubular} meshRef={platinum} />
      <Band color="#1F4E79" roughness={0.22} radial={radial} tubular={tubular} meshRef={gold} />
    </group>
  );
}

class GlBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (this.state.failed) return null;
    return this.props.children;
  }
}

export function RingsScene({ onReady }: { onReady: () => void }) {
  const reduce = useMediaQuery(REDUCE_QUERY);
  const mobile = useMediaQuery(MOBILE_QUERY);
  const [shown, setShown] = useState(false);
  if (!webglAvailable()) return null;
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  return (
    <GlBoundary>
      <Canvas
        className={shown ? "ringlink-canvas is-on" : "ringlink-canvas"}
        dpr={dpr}
        frameloop={reduce ? "demand" : "always"}
        gl={{
          antialias: true,
          alpha: true,
          premultipliedAlpha: true,
          stencil: false,
          powerPreference: mobile ? "low-power" : "high-performance",
        }}
        camera={{ position: [0, 0.15, mobile ? 7.1 : 6.35], fov: mobile ? 32 : 30 }}
        style={{ background: "transparent" }}
        onCreated={({ gl }) => {
          gl.setClearColor(0x000000, 0);
          gl.domElement.style.background = "transparent";
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.08;
          queueMicrotask(() => {
            setShown(true);
            onReady();
          });
        }}
      >
        <ambientLight intensity={0.22} />
        <Reflections reduce={reduce} />
        <directionalLight position={[-4.2, 1.2, 3]} intensity={0.45} color="#d5dde8" />
        <LinkedRings reduce={reduce} mobile={mobile} />
        <Environment frames={1} resolution={mobile ? 128 : 256} environmentIntensity={1.15}>
          <Lightformer form="rect" intensity={3.4} color="#fff8ef" position={[0, 2.2, 3]} scale={[6, 3, 1]} />
          <Lightformer form="rect" intensity={1.5} color="#e7eef8" position={[-4, 1, 1]} scale={[2, 4, 1]} />
          <Lightformer form="rect" intensity={1.7} color="#f0e2c4" position={[4, 0.4, -1]} scale={[2, 3, 1]} />
          <Lightformer form="rect" intensity={0.45} color="#9aa3ad" position={[0, -3, 2]} scale={[8, 2, 1]} />
        </Environment>
      </Canvas>
    </GlBoundary>
  );
}
