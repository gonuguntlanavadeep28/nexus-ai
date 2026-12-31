"use client";

import * as React from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";

/**
 * Cinematic 3D hero — procedural liquid-chrome torus knot (the Concept H
 * form, now real-time). Realistic PBR metal lit by a locally-rendered
 * Lightformer environment (no external HDR download), warm key light to
 * match the duotone campus photo, lime rim lights (the one accent),
 * soft contact shadow, idle float/rotation, damped pointer parallax and
 * scroll-linked camera drift. Transparent canvas over the photograph.
 */

function ChromeKnot({ compact }: { compact: boolean }) {
  const group = React.useRef<THREE.Group>(null);
  const mesh = React.useRef<THREE.Mesh>(null);
  const pointer = React.useRef({ x: 0, y: 0 });

  React.useEffect(() => {
    const onMove = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const scroll = Math.min(window.scrollY / Math.max(window.innerHeight, 1), 1);
    if (mesh.current) {
      mesh.current.rotation.y += delta * 0.16;
      mesh.current.rotation.x = Math.sin(t * 0.24) * 0.16 + scroll * 0.55;
    }
    if (group.current) {
      group.current.position.y = Math.sin(t * 0.7) * 0.09 + scroll * 0.7;
      group.current.rotation.z = scroll * -0.22;
    }
    // Damped pointer parallax + scroll camera drift (one system, no GSAP fight).
    const targetX = pointer.current.x * (compact ? 0.18 : 0.42);
    const targetY = -pointer.current.y * 0.26 + scroll * 0.5;
    state.camera.position.x = THREE.MathUtils.damp(state.camera.position.x, targetX, 2.4, delta);
    state.camera.position.y = THREE.MathUtils.damp(state.camera.position.y, targetY, 2.4, delta);
    state.camera.lookAt(0, 0, 0);
  });

  return (
    <group ref={group} rotation={[0.35, -0.4, 0.12]} scale={compact ? 0.85 : 0.98}>
      <mesh ref={mesh} castShadow receiveShadow>
        <torusKnotGeometry args={[1, 0.27, compact ? 140 : 260, compact ? 24 : 40, 2, 3]} />
        <meshPhysicalMaterial
          color="#f4f6f8"
          metalness={1}
          roughness={0.035}
          clearcoat={0.6}
          clearcoatRoughness={0.18}
          envMapIntensity={2.4}
        />
      </mesh>
    </group>
  );
}

export default function HeroScene({
  compact,
  active,
}: {
  compact: boolean;
  active: boolean;
}) {
  return (
    <Canvas
      aria-hidden
      dpr={compact ? [1, 1.5] : [1, 1.75]}
      frameloop={active ? "always" : "never"}
      gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
      camera={{ position: [0, 0, 6.4], fov: 38, near: 0.1, far: 40 }}
      shadows
      style={{ background: "transparent", pointerEvents: "none" }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.35;
      }}
    >
      {/* Warm key matching the sepia photo + lime rim accents */}
      <directionalLight position={[4, 5, 4]} intensity={2.2} color="#ffd9a8" castShadow />
      <pointLight position={[-4, -2, 2]} intensity={26} color="#c8f31d" />
      <pointLight position={[3, -3, 1]} intensity={12} color="#c8f31d" />
      <ambientLight intensity={0.18} />
      <React.Suspense fallback={null}>
        <ChromeKnot compact={compact} />
        {/* Locally rendered studio environment — no external HDR fetch */}
        <Environment resolution={256}>
          <group rotation={[-Math.PI / 3, 0, 0]}>
            <Lightformer form="circle" intensity={9} position={[0, 5, -9]} scale={3} />
            <Lightformer intensity={5} position={[0, 0, 6]} scale={[8, 3]} />
            <Lightformer intensity={4} position={[-6, 3, 2]} rotation-y={Math.PI / 2} scale={[6, 2]} />
            <Lightformer intensity={4} position={[6, 3, 2]} rotation-y={-Math.PI / 2} scale={[6, 2]} />
            <Lightformer intensity={4} position={[-5, 1, -1]} scale={[3, 0.6]} />
            <Lightformer intensity={4} position={[5, -1, -1]} scale={[3, 0.6]} />
            <Lightformer color="#c8f31d" intensity={1.6} position={[0, -5, 0]} scale={[6, 1]} />
            <Lightformer color="#ffb066" intensity={1.4} position={[4, 3, 2]} scale={[2, 2]} />
          </group>
        </Environment>
        <ContactShadows position={[0, -1.75, 0]} opacity={0.42} scale={7} blur={2.6} far={3.2} />
      </React.Suspense>
    </Canvas>
  );
}
