import { Suspense, useEffect, useMemo, useRef } from "react";
import { useRouter } from "next/router";
import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { featuredWork } from "../data/featuredWork";

let webgl: boolean | undefined; // probe once: every probe costs a GL context
function hasWebGL() {
  try {
    return (webgl ??= !!document.createElement("canvas").getContext("webgl2"));
  } catch {
    return (webgl = false);
  }
}

// The monogram, ring and worlds are modelled in Blender: see blender/monogram.py
const MODEL = "/models/monogram.glb";
const ORBIT_RADIUS = 3.9;

type Props = {
  active: boolean; // false = paused, off-screen or reduced motion: stop the loop
  motion: boolean; // false = reduced motion: no parallax, spin or scroll drift
  hovered: string | null;
  onHover: (slug: string | null) => void;
  onReady: () => void;
};

export default function HeroScene({
  active,
  motion,
  hovered,
  onHover,
  onReady,
}: Props) {
  if (!hasWebGL()) return null; // the Blender poster stays as the fallback (guide ch. 11)
  const small = typeof window !== "undefined" && window.innerWidth < 700;
  return (
    <Canvas
      camera={{ fov: 35, near: 0.1, far: 100, position: [0, 0.4, 15] }}
      dpr={[1, small ? 1.5 : 2]}
      frameloop={active ? "always" : "demand"}
      gl={{ antialias: true, alpha: true }}
      role="img"
      aria-label="3D chrome AZ monogram circled by four glowing worlds, one for each featured project"
    >
      <Studio />
      <directionalLight position={[3, 4, 5]} intensity={2} />
      <directionalLight position={[-5, -1, -3]} intensity={3} color="#ff665e" />
      <Suspense fallback={null}>
        <Monogram
          motion={motion}
          hovered={hovered}
          onHover={onHover}
          onReady={onReady}
        />
      </Suspense>
    </Canvas>
  );
}

// Instant studio reflections without downloading an HDRI (guide ch. 4 + 7)
function Studio() {
  const gl = useThree((state) => state.gl);
  const env = useMemo(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const texture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    return texture;
  }, [gl]);
  useEffect(() => () => env.dispose(), [env]);
  return <primitive object={env} attach="environment" />;
}

function Monogram({
  motion,
  hovered,
  onHover,
  onReady,
}: Omit<Props, "active">) {
  const gltf = useLoader(GLTFLoader, MODEL);
  const router = useRouter();
  const rig = useRef<THREE.Group>(null!);
  const orbit = useRef<THREE.Group>(null!);
  const pointer = useRef({ x: 0, y: 0 });
  const aim = useRef({ x: 0, y: 0 }); // parallax target, frozen while a world is hovered
  const mesh = (name: string) => gltf.scene.getObjectByName(name) as THREE.Mesh;
  const mono = mesh("Monogram");
  const ring = mesh("Ring");

  useEffect(onReady, [onReady]);

  useEffect(() => {
    const move = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = -(e.clientY / window.innerHeight) * 2 + 1;
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, []);

  useFrame(({ camera, size }, delta) => {
    const dt = Math.min(delta, 0.1);
    // Portrait frames pull the camera back so the orbit never clips (guide ch. 11)
    camera.position.z = 15 / Math.min(1, size.width / size.height);
    const { damp } = THREE.MathUtils;
    if (!hovered)
      aim.current = motion ? { ...pointer.current } : { x: 0, y: 0 };
    const p = aim.current; // so the world under the cursor stays put until clicked
    const scroll = motion
      ? Math.min(window.scrollY / window.innerHeight, 1)
      : 0;
    rig.current.rotation.y = damp(
      rig.current.rotation.y,
      p.x * 0.35 - 0.25 + scroll * 1.2,
      4,
      dt,
    );
    rig.current.rotation.x = damp(
      rig.current.rotation.x,
      -p.y * 0.18 + scroll * 0.25,
      4,
      dt,
    );
    rig.current.position.y = damp(rig.current.position.y, scroll * 1.6, 4, dt);
    if (!motion) return;
    if (!hovered) orbit.current.rotation.y += dt * 0.12; // holds still while you aim
    orbit.current.children.forEach((w) => {
      const shape = w.children[0];
      shape.rotation.x = shape.rotation.y += dt * 0.5;
    });
  });

  return (
    <group ref={rig}>
      <mesh geometry={mono.geometry} material={mono.material} />
      <group rotation={[0.24, 0, 0.12]}>
        <mesh geometry={ring.geometry} material={ring.material} />
        <group ref={orbit} rotation={[0, 0.6, 0]}>
          {featuredWork.map((w, i) => {
            const a = (i / featuredWork.length) * Math.PI * 2;
            const on = hovered === w.slug;
            return (
              <group
                key={w.slug}
                position={[
                  Math.cos(a) * ORBIT_RADIUS,
                  0,
                  Math.sin(a) * ORBIT_RADIUS,
                ]}
                onPointerOver={(e) => {
                  e.stopPropagation();
                  onHover(w.slug);
                  document.body.style.cursor = "pointer";
                }}
                onPointerOut={() => {
                  onHover(null);
                  document.body.style.cursor = "";
                }}
                onClick={() => {
                  document.body.style.cursor = "";
                  router.push(`/work/${w.slug}`);
                }}
              >
                <mesh
                  geometry={mesh(`World_${w.slug}`).geometry}
                  scale={on ? 1.35 : 1}
                >
                  <meshStandardMaterial
                    color={w.color}
                    emissive={w.color}
                    emissiveIntensity={on ? 1.1 : 0.22}
                    metalness={0.15}
                    roughness={0.22}
                  />
                </mesh>
                {/* Invisible, still hit target: easy to hover and tap (guide ch. 5C) */}
                <mesh>
                  <sphereGeometry args={[0.6, 12, 8]} />
                  <meshBasicMaterial
                    transparent
                    opacity={0}
                    depthWrite={false}
                  />
                </mesh>
              </group>
            );
          })}
        </group>
      </group>
    </group>
  );
}
