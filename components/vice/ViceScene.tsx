import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import * as THREE from "three";

// One fixed full-screen canvas behind the whole page (guide ch. 5D). It shows
// two painted key-art scenes of Abdallah (sunset beachfront, neon marina night)
// and brings them to life in GLSL: mouse parallax by depth, rippling water,
// a breathing sun, and an ink-burn dissolve from day to night as you scroll.

let webgl: boolean | undefined; // probe once: every probe costs a GL context
export function hasWebGL() {
  try {
    return (webgl ??= !!document.createElement("canvas").getContext("webgl2"));
  } catch {
    return (webgl = false);
  }
}

// page: inner pages sit on the night scene
type Props = { motion: boolean; onReady: () => void; page?: boolean };

// Phones: the shader runs on every pixel, so render at 1x, ~30fps, and
// sample half-size paintings. The painted look survives; the battery too.
const phone = () => matchMedia("(max-width: 768px), (pointer: coarse)").matches;

export default function ViceScene({ motion, onReady, page }: Props) {
  if (!hasWebGL()) return null; // the CSS key-art poster stays as fallback
  const small = phone();
  return (
    <Canvas
      orthographic
      camera={{ position: [0, 0, 5], zoom: 1 }}
      dpr={small ? 1 : [1, 1.5]} // full-screen fragment shader: 1.5 is the sweet spot (guide ch. 10)
      frameloop={motion && !small ? "always" : "demand"}
      gl={{ antialias: false, alpha: false, powerPreference: "low-power" }}
    >
      <KeyArt motion={motion} page={!!page} onReady={onReady} small={small} />
      {motion && small && <Tick fps={30} />}
    </Canvas>
  );
}

const vert = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

const frag = /* glsl */ `
precision highp float;
uniform sampler2D uDay, uNight, uBoss;
uniform vec2 uRes, uImg, uMouse;
uniform float uTime, uMix, uBossMix, uZoom, uFocus;
varying vec2 vUv;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
             mix(hash(i + vec2(0, 1)), hash(i + 1.0), f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.02; a *= 0.5; }
  return v;
}

// object-fit: cover, anchored on the focus point, with room to move
vec2 cover(vec2 uv) {
  float s = max(uRes.x / uImg.x, uRes.y / uImg.y) * uZoom;
  vec2 size = uImg * s;
  vec2 p = (uv * uRes - (uRes - size) * vec2(uFocus, 0.5)) / size;
  // parallax: the bottom of the painting (the man, the street) is nearer than the sky
  float near = smoothstep(0.85, 0.05, p.y);
  return p - uMouse * (0.004 + 0.014 * near);
}

vec3 paint(sampler2D tex, vec2 p) {
  // water in the lower-left shimmers
  float water = smoothstep(0.42, 0.36, p.y) * smoothstep(0.52, 0.4, p.x);
  p.x += sin(p.y * 420.0 + uTime * 2.2) * 0.0012 * water;
  p.y += sin(p.x * 90.0 + uTime * 1.3) * 0.0008 * water;
  return texture2D(tex, p).rgb;
}

void main() {
  vec2 p = cover(vUv);

  // the day-to-night burn: a ragged edge that glows like a lit fuse
  float n = fbm(vUv * vec2(uRes.x / uRes.y, 1.0) * 3.0 + uTime * 0.03);
  float m = smoothstep(n - 0.04, n + 0.04, uMix * 1.3 - 0.15);
  float edge = pow(1.0 - abs(m - 0.5) * 2.0, 6.0) * step(0.001, uMix) * step(uMix, 0.999);
  vec2 warp = vec2(0.0, (m * (1.0 - m)) * 0.06);

  vec3 day = uMix < 0.999 ? paint(uDay, p + warp) : vec3(0.0);
  vec3 night = uMix > 0.001 ? paint(uNight, p - warp) : vec3(0.0);

  // the low sun breathes
  vec2 sun = vec2(0.47, 0.53);
  float sd = length((p - sun) * vec2(uImg.x / uImg.y, 1.0));
  day += vec3(1.0, 0.55, 0.25) * exp(-sd * 7.0) * (0.14 + 0.05 * sin(uTime * 0.8));

  vec3 col = mix(day, night, m);
  col += vec3(1.0, 0.42, 0.32) * edge * 1.4;

  // second burn, night to the boss's penthouse, along a gold fuse
  float m2 = smoothstep(n - 0.04, n + 0.04, uBossMix * 1.3 - 0.15);
  float edge2 = pow(1.0 - abs(m2 - 0.5) * 2.0, 6.0) * step(0.001, uBossMix) * step(uBossMix, 0.999);
  if (uBossMix > 0.001) col = mix(col, paint(uBoss, p - warp) * (1.0 + 0.28 * uMix), m2);
  col += vec3(1.0, 0.75, 0.3) * edge2 * 1.4;

  // gentle dim so copy reads over the night scene
  col *= 1.0 - 0.28 * uMix;

  // lens: slight chromatic fringe toward the edges, grain, vignette
  vec2 c = vUv - 0.5;
  float r = dot(c, c);
  col.r *= 1.0 + r * 0.25;
  col.b *= 1.0 - r * 0.15;
  col += (hash(vUv * uRes + fract(uTime) * 91.0) - 0.5) * 0.05;
  col *= 1.0 - r * 0.85;
  gl_FragColor = vec4(col, 1.0);
}
`;

// a capped frame clock for frameloop="demand"
function Tick({ fps }: { fps: number }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    const id = setInterval(() => invalidate(), 1000 / fps);
    return () => clearInterval(id);
  }, [invalidate, fps]);
  return null;
}

function KeyArt({
  motion,
  page,
  onReady,
  small,
}: {
  motion: boolean;
  page: boolean;
  onReady: () => void;
  small: boolean;
}) {
  const v = small ? "-m" : "";
  const [day, night, boss] = useLoader(THREE.TextureLoader, [
    `/art/key-hero${v}.webp`,
    `/art/key-night${v}.webp`,
    `/art/key-boss${v}.webp`,
  ]);
  const size = useThree((s) => s.size);
  const mat = useRef<THREE.ShaderMaterial>(null!);
  const target = useRef(new THREE.Vector2());
  const uniforms = useMemo(
    () => ({
      uDay: { value: day },
      uNight: { value: night },
      uBoss: { value: boss },
      uBossMix: { value: 0 },
      uRes: { value: new THREE.Vector2(1, 1) },
      uImg: { value: new THREE.Vector2(2400, 1357) },
      uMouse: { value: new THREE.Vector2() },
      uTime: { value: 0 },
      uMix: { value: page ? 1 : 0 },
      uZoom: { value: 1.06 },
      uFocus: { value: 0.5 },
    }),
    [day, night, boss, page],
  );

  // useLoader suspends until both paintings are in, so this means "ready"
  useEffect(onReady, [onReady]);

  useEffect(() => {
    const move = (e: PointerEvent) =>
      target.current.set(
        (e.clientX / innerWidth) * 2 - 1,
        -(e.clientY / innerHeight) * 2 + 1,
      );
    addEventListener("pointermove", move, { passive: true });
    return () => removeEventListener("pointermove", move);
  }, []);

  useFrame(({ clock }, delta) => {
    const u = mat.current.uniforms;
    const dt = Math.min(delta, 0.1);
    const vh = innerHeight;
    u.uRes.value.set(size.width, size.height);
    // on tall screens keep the man (right third of the painting) in frame
    u.uFocus.value = size.width < size.height ? 0.8 : 0.5;
    u.uTime.value = motion ? clock.elapsedTime : 4;
    // day turns to night as the missions come up
    u.uMix.value = page
      ? 1
      : THREE.MathUtils.clamp((scrollY - vh * 3.0) / vh, 0, 1);
    // the boss takes over once the rap sheet comes up
    const cards = page ? null : document.getElementById("story");
    u.uBossMix.value = cards
      ? THREE.MathUtils.clamp(
          (vh - cards.getBoundingClientRect().top) / (vh * 0.9),
          0,
          1,
        )
      : 0;
    // a slow push-in while the hero scrolls away
    const hero = THREE.MathUtils.clamp((scrollY - vh * 2.2) / vh, 0, 1);
    u.uZoom.value = 1.06 + hero * 0.1;
    if (motion) {
      const m = u.uMouse.value;
      m.x = THREE.MathUtils.damp(m.x, target.current.x, 3, dt);
      m.y = THREE.MathUtils.damp(m.y, target.current.y, 3, dt);
    }
  });

  return (
    <mesh frustumCulled={false}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial
        ref={mat}
        vertexShader={vert}
        fragmentShader={frag}
        uniforms={uniforms}
        depthTest={false}
        depthWrite={false}
      />
    </mesh>
  );
}
