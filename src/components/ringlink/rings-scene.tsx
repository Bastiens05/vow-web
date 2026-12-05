"use client";

import { Component, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode, type RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import { ringMotion } from "./motion";

const REDUCE_QUERY = "(prefers-reduced-motion: reduce)";
const MOBILE_QUERY = "(max-width: 768px)";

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

function LinkedRings({ reduce, mobile }: { reduce: boolean; mobile: boolean }) {
  const group = useRef<THREE.Group>(null);
  const platinum = useRef<THREE.Mesh>(null);
  const gold = useRef<THREE.Mesh>(null);
  const shown = useRef(0);
  const look = useRef({ x: 0, y: 0 });
  const spin = useRef(0);
  const radial = mobile ? 24 : 40;
  const tubular = mobile ? 84 : 144;
  const restY = mobile ? 0.42 : 0.58;
  const restScale = mobile ? 0.46 : 0.54;
  const apartRest = mobile ? 0.16 : 0.46;
  const invalidate = useThree((state) => state.invalidate);

  useLayoutEffect(() => {
    platinum.current?.position.set(-apartRest, 0, 0);
    platinum.current?.rotation.set(1.12, 0.18, 0.2);
    gold.current?.position.set(apartRest, 0, 0);
    gold.current?.rotation.set(1.08, 1.18, -0.12);
    if (group.current) {
      group.current.position.set(0, restY, 0);
      group.current.scale.setScalar(restScale);
    }
    invalidate();
  }, [apartRest, invalidate, restScale, restY]);

  useFrame((_, delta) => {
    if (reduce || !group.current || !platinum.current || !gold.current) return;
    spin.current += delta * 0.12;
    shown.current = THREE.MathUtils.damp(shown.current, ringMotion.progress, 2.6, delta);
    look.current.x = THREE.MathUtils.damp(look.current.x, ringMotion.px, 2.2, delta);
    look.current.y = THREE.MathUtils.damp(look.current.y, ringMotion.py, 2.2, delta);
    const unite = smoothstep(shown.current);
    const breathe = Math.sin(spin.current * 1.4) * 0.045 * (1 - unite);
    const apart = THREE.MathUtils.lerp(apartRest, 0.04, unite);
    platinum.current.position.set(-apart, breathe, 0);
    gold.current.position.set(apart, -breathe, 0);
    platinum.current.rotation.set(1.12, 0.18 + breathe, 0.2);
    gold.current.rotation.set(1.08, THREE.MathUtils.lerp(1.18, 1.48, unite), -0.12);
    group.current.scale.setScalar(THREE.MathUtils.lerp(restScale, restScale * 0.86, unite));
    group.current.position.set(0, restY, 0);
    const yaw = mobile ? Math.sin(spin.current * 0.35) * 0.12 : spin.current * 0.55;
    group.current.rotation.y = yaw + look.current.x * (mobile ? 0.05 : 0.2);
    group.current.rotation.x = look.current.y * (mobile ? 0.04 : 0.1);
  });

  return (
    <group ref={group} position={[0, 1.05, 0]} scale={0.64}>
      <Band color="#E4E1DA" roughness={0.14} radial={radial} tubular={tubular} meshRef={platinum} />
      <Band color="#C9A96E" roughness={0.22} radial={radial} tubular={tubular} meshRef={gold} />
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
  const dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2);
  return (
    <GlBoundary>
      <Canvas
        className={shown ? "ringlink-canvas is-on" : "ringlink-canvas"}
        dpr={dpr}
        frameloop={reduce ? "demand" : "always"}
        gl={{
          antialias: true,
          alpha: false,
          stencil: false,
          powerPreference: mobile ? "low-power" : "high-performance",
        }}
        camera={{ position: [0, 0.15, mobile ? 7.1 : 6.35], fov: mobile ? 32 : 30 }}
        onCreated={({ gl }) => {
          gl.setClearColor("#0B0B0C", 1);
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.08;
          queueMicrotask(() => {
            setShown(true);
            onReady();
          });
        }}
      >
        <ambientLight intensity={0.22} />
        <directionalLight position={[3.2, 4.2, 4.5]} intensity={1.7} color="#fff6ea" />
        <directionalLight position={[-4.2, 1.2, 3]} intensity={0.55} color="#d5dde8" />
        <directionalLight position={[0.4, -2.4, 3.2]} intensity={0.28} color="#e6d3ae" />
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
