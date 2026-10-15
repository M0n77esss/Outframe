"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";

/** Retícula de meridianos y paralelos, como el globo del logo. */
function useGraticule(radius: number) {
  return useMemo(() => {
    const points: number[] = [];
    const seg = 96;
    // Paralelos cada 20°
    for (let lat = -80; lat <= 80; lat += 20) {
      const phi = THREE.MathUtils.degToRad(lat);
      for (let i = 0; i < seg; i++) {
        const a = (i / seg) * Math.PI * 2;
        const b = ((i + 1) / seg) * Math.PI * 2;
        const r = radius * Math.cos(phi);
        const y = radius * Math.sin(phi);
        points.push(r * Math.cos(a), y, r * Math.sin(a), r * Math.cos(b), y, r * Math.sin(b));
      }
    }
    // Meridianos cada 20°
    for (let lon = 0; lon < 360; lon += 20) {
      const theta = THREE.MathUtils.degToRad(lon);
      for (let i = 0; i < seg; i++) {
        const a = -Math.PI / 2 + (i / seg) * Math.PI;
        const b = -Math.PI / 2 + ((i + 1) / seg) * Math.PI;
        points.push(
          radius * Math.cos(a) * Math.cos(theta),
          radius * Math.sin(a),
          radius * Math.cos(a) * Math.sin(theta),
          radius * Math.cos(b) * Math.cos(theta),
          radius * Math.sin(b),
          radius * Math.cos(b) * Math.sin(theta),
        );
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
    return geometry;
  }, [radius]);
}

/** Puntos "ciudades" repartidos con espiral de Fibonacci, solo en algunas bandas. */
function useDots(radius: number, count: number) {
  return useMemo(() => {
    const positions: number[] = [];
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < count; i++) {
      const y = 1 - (i / (count - 1)) * 2;
      const r = Math.sqrt(1 - y * y);
      const theta = golden * i;
      // Patrón pseudo-continental: descarta puntos según senos para dejar "océanos".
      if (Math.sin(theta * 0.9) * Math.cos(y * 3.1) + Math.sin(y * 5.2 + theta * 0.3) < 0.15)
        continue;
      positions.push(Math.cos(theta) * r * radius, y * radius, Math.sin(theta) * r * radius);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    return geometry;
  }, [radius, count]);
}

function Globe() {
  const group = useRef<THREE.Group>(null);
  const graticule = useGraticule(1.002);
  const dots = useDots(1.01, 2600);

  useFrame((state, delta) => {
    const g = group.current;
    if (!g) return;
    g.rotation.y += delta * 0.12;
    // Inclinación suave siguiendo el puntero.
    g.rotation.x = THREE.MathUtils.lerp(g.rotation.x, 0.35 + state.pointer.y * 0.12, 0.05);
    g.rotation.z = THREE.MathUtils.lerp(g.rotation.z, -0.25 + state.pointer.x * 0.08, 0.05);
  });

  return (
    <group ref={group}>
      <mesh>
        <sphereGeometry args={[1, 64, 64]} />
        <meshBasicMaterial color="#05121c" />
      </mesh>
      <lineSegments geometry={graticule}>
        <lineBasicMaterial color="#209DD7" transparent opacity={0.55} />
      </lineSegments>
      <points geometry={dots}>
        <pointsMaterial color="#C2DCF2" size={0.018} sizeAttenuation transparent opacity={0.9} />
      </points>
      {/* Halo */}
      <mesh scale={1.12}>
        <sphereGeometry args={[1, 48, 48]} />
        <meshBasicMaterial color="#209DD7" transparent opacity={0.08} side={THREE.BackSide} />
      </mesh>
    </group>
  );
}

/** Globo 3D del hero. Se carga en diferido desde HeroGlobe; nunca en el bundle inicial. */
export default function Globe3D({ onReady }: { onReady?: () => void }) {
  // Pausa el render cuando el globo sale de pantalla.
  const wrapper = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const el = wrapper.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(!!e?.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={wrapper} className="size-full">
      <Canvas
        frameloop={visible ? "always" : "never"}
        dpr={[1, 1.75]}
        camera={{ position: [0, 0, 3.1], fov: 40 }}
        gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
        onCreated={() => onReady?.()}
        aria-hidden="true"
      >
        <Globe />
      </Canvas>
    </div>
  );
}
