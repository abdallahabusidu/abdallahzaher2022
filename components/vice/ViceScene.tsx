import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import * as THREE from "three";

// One fixed full-screen canvas behind the whole page (guide ch. 5D):
// a GLSL sunset over a palm-lined coast that dissolves into a neon night
// drive as you scroll, and your portrait rendered as poster art.

let webgl: boolean | undefined; // probe once: every probe costs a GL context
export function hasWebGL() {
  try {
    return (webgl ??= !!document.createElement("canvas").getContext("webgl2"));
  } catch {
    return (webgl = false);
  }
}

// page: inner pages skip the sunset and portrait and sit on the night drive
type Props = { motion: boolean; onReady: () => void; page?: boolean };

export default function ViceScene({ motion, onReady, page }: Props) {
  if (!hasWebGL()) return null; // the CSS sunset + <img> portrait stay as fallback
  return (
    <Canvas
      orthographic
      camera={{ position: [0, 0, 5], zoom: 1 }}
      dpr={[1, 1.5]} // full-screen fragment shader: 1.5 is the sweet spot (guide ch. 10)
      frameloop={motion ? "always" : "demand"}
      gl={{
        antialias: false,
        alpha: false,
        powerPreference: "high-performance",
      }}
      onCreated={onReady}
    >
      <Sky motion={motion} page={!!page} />
      {!page && <Portrait motion={motion} />}
    </Canvas>
  );
}

// Shared inputs: scroll progress through the page and an eased pointer
const input = { scroll: 0, hero: 0, scene: 0, mouse: new THREE.Vector2() };
function useInput(motion: boolean, page: boolean) {
  const target = useRef(new THREE.Vector2());
  useEffect(() => {
    const move = (e: PointerEvent) =>
      target.current.set(
        (e.clientX / innerWidth) * 2 - 1,
        -(e.clientY / innerHeight) * 2 + 1,
      );
    addEventListener("pointermove", move, { passive: true });
    return () => removeEventListener("pointermove", move);
  }, []);
  useFrame((_, delta) => {
    const max = document.documentElement.scrollHeight - innerHeight;
    input.scroll = max > 0 ? scrollY / max : 0;
    // the opening shot is pinned for 85vh, then the hero scrolls away
    input.hero = THREE.MathUtils.clamp(
      (scrollY - innerHeight * 0.85) / innerHeight,
      0,
      1,
    );
    // sunset coast -> night drive, as the missions come up
    input.scene = page
      ? 1
      : THREE.MathUtils.clamp(
          (scrollY - innerHeight * 1.75) / innerHeight,
          0,
          1,
        );
    const dt = Math.min(delta, 0.1);
    if (motion) {
      input.mouse.x = THREE.MathUtils.damp(
        input.mouse.x,
        target.current.x,
        3,
        dt,
      );
      input.mouse.y = THREE.MathUtils.damp(
        input.mouse.y,
        target.current.y,
        3,
        dt,
      );
    }
  });
}

const fullscreenVert = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

const skyFrag = /* glsl */ `
precision highp float;
uniform float uTime, uScroll, uAspect, uScene;
uniform vec2 uMouse;
varying vec2 vUv;

float hash(float n) { return fract(sin(n) * 43758.5453); }
float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash2(i), hash2(i + vec2(1, 0)), f.x),
             mix(hash2(i + vec2(0, 1)), hash2(i + 1.0), f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; }
  return v;
}

const float HORIZON = 0.33;

// night = 0 at golden hour, 1 at neon midnight
vec3 sky(vec2 uv, float night, bool reflection) {
  vec2 p = vec2((uv.x - 0.5) * uAspect, uv.y);
  float t = clamp((uv.y - HORIZON) / (1.0 - HORIZON), 0.0, 1.0);
  vec3 top = mix(vec3(0.27, 0.10, 0.40), vec3(0.02, 0.01, 0.07), night);
  vec3 mid = mix(vec3(0.98, 0.33, 0.43), vec3(0.28, 0.05, 0.33), night);
  vec3 low = mix(vec3(1.00, 0.70, 0.36), vec3(0.93, 0.20, 0.47), night);
  vec3 col = mix(low, mid, smoothstep(0.0, 0.32, t));
  col = mix(col, top, smoothstep(0.28, 1.0, t));

  // The sun: sinks as night falls, sliced by drifting bands near the horizon
  vec2 sun = vec2(uMouse.x * 0.04, HORIZON + 0.17 - night * 0.30);
  float r = 0.16;
  float d = length(p - sun);
  float sy = (uv.y - sun.y) / r;
  float band = fract(uv.y * 42.0 - uTime * 0.35);
  float gap = smoothstep(0.15, -1.0, sy) * 0.75;
  float disc = smoothstep(r, r - 0.004, d) * step(gap, band);
  vec3 sunCol = mix(vec3(1.0, 0.93, 0.58), vec3(1.0, 0.30, 0.52), smoothstep(0.7, -1.0, sy));
  col += sunCol * exp(-d * 5.5) * 0.45 * (1.0 - night * 0.4);
  col = mix(col, sunCol, disc * (uv.y > HORIZON ? 1.0 : 0.0));

  // Wind-streaked clouds, lit from below by the sun
  float c = fbm(vec2(p.x * 2.2 + uTime * 0.015 + uMouse.x * 0.05, uv.y * 8.0));
  float layer = smoothstep(0.45, 0.62, uv.y) * smoothstep(0.98, 0.7, uv.y);
  vec3 cloudCol = mix(vec3(1.0, 0.55, 0.45), vec3(0.45, 0.12, 0.45), night) * (0.7 + 0.5 * (1.0 - t));
  col = mix(col, cloudCol, smoothstep(0.55, 0.78, c) * layer * 0.75);

  // Stars come out at night
  vec2 g = floor(uv * vec2(260.0 * uAspect, 260.0));
  float star = step(0.9965, hash2(g)) * (0.5 + 0.5 * sin(uTime * 2.0 + hash2(g) * 40.0));
  col += star * night * t * 0.9;

  if (!reflection) {
    // Skyline: towers whose windows switch on as the sun goes down
    float x = uv.x + uMouse.x * 0.006;
    float cell = floor(x * 70.0);
    float h = HORIZON + 0.012 + hash(cell) * hash(cell * 1.7 + 3.0) * 0.11;
    if (uv.y > HORIZON && uv.y < h) {
      col = mix(vec3(0.20, 0.07, 0.24), vec3(0.04, 0.02, 0.08), night);
      vec2 w = uv * vec2(70.0 * 7.0, 340.0);
      vec2 wf = fract(w);
      float lit = step(0.55, hash2(floor(w) + cell)) * step(0.25, wf.x) * step(0.3, wf.y);
      vec3 neon = mix(vec3(1.0, 0.75, 0.45), mix(vec3(0.2, 0.95, 0.95), vec3(1.0, 0.3, 0.7), hash(cell)), 0.6);
      col += lit * neon * smoothstep(0.15, 0.8, night) * 0.9;
    }
  }
  return col;
}

// A palm silhouette: a leaning trunk and drooping fronds. p and base in aspect space.
float palm(vec2 p, vec2 base, float h, float lean, float sway) {
  float y = (p.y - base.y) / h;
  if (y < -0.05 || y > 1.45 || abs(p.x - base.x) > h * 0.9) return 0.0;
  float tx = base.x + lean * y * y * h;
  float tw = h * (0.022 - y * 0.008);
  float m = (1.0 - smoothstep(tw * 0.7, tw, abs(p.x - tx))) * step(0.0, y) * step(y, 1.0);
  vec2 top = vec2(base.x + lean * h, base.y + h);
  for (int i = 0; i < 8; i++) {
    float a = float(i) / 8.0 * 6.2832 + sway + 0.3;
    vec2 dir = vec2(cos(a) * 1.25, sin(a) * 0.55 + 0.25);
    vec2 d = p - top;
    float t = clamp(dot(d, dir) / dot(dir, dir) / (0.42 * h), 0.0, 1.0);
    vec2 c = top + dir * t * 0.42 * h - vec2(0.0, t * t * 0.3 * h);
    float w = h * (0.045 * sin(t * 3.1416) + 0.004);
    m = max(m, 1.0 - smoothstep(w * 0.55, w, length(p - c)));
  }
  return m;
}

// Scene two: driving a palm-lined coastal highway at night
vec3 highway(vec2 uv) {
  const float H = 0.42;
  vec2 p = vec2((uv.x - 0.5) * uAspect, uv.y);
  float t = clamp((uv.y - H) / (1.0 - H), 0.0, 1.0);
  vec3 col = mix(vec3(0.85, 0.16, 0.45), vec3(0.20, 0.03, 0.30), smoothstep(0.0, 0.35, t));
  col = mix(col, vec3(0.02, 0.01, 0.06), smoothstep(0.3, 1.0, t));
  // neon sun on the horizon, sliced
  vec2 sun = vec2(0.0, H + 0.13);
  float d = length(p - sun);
  float band = step(0.35 * smoothstep(sun.y + 0.04, H, uv.y), fract(uv.y * 38.0 + uTime * 0.2));
  vec3 sunCol = mix(vec3(1.0, 0.25, 0.55), vec3(1.0, 0.85, 0.35), smoothstep(H, H + 0.25, uv.y));
  col += sunCol * exp(-d * 4.0) * 0.35;
  if (uv.y > H) col = mix(col, sunCol, smoothstep(0.2, 0.195, d) * band);
  vec2 g = floor(uv * vec2(240.0 * uAspect, 240.0));
  col += step(0.997, hash2(g)) * t * 0.8;
  // distant hills
  float hill = H + 0.03 + fbm(vec2(p.x * 3.0, 1.0)) * 0.06;
  if (uv.y > H && uv.y < hill) col = vec3(0.09, 0.02, 0.14);

  if (uv.y < H) {
    float z = 0.12 / (H - uv.y);                 // depth along the road
    float x = p.x * z * 2.2;                     // world x on the ground
    float zt = z + uTime * 2.4;                  // we are driving forward
    float fog = exp(-z * 0.05);
    vec3 ground = vec3(0.05, 0.01, 0.09);
    vec2 grid = abs(fract(vec2(x * 0.5, zt * 0.5)) - 0.5);
    float gl = 1.0 - smoothstep(0.0, 0.03 * z * 0.4 + 0.01, min(grid.x, grid.y));
    ground += vec3(0.9, 0.15, 0.75) * gl * 0.45;
    if (abs(x) < 1.6) {
      ground = vec3(0.07, 0.04, 0.10);
      float dash = step(0.5, fract(zt * 0.25)) * (1.0 - smoothstep(0.03, 0.05, abs(x)));
      float edge = 1.0 - smoothstep(0.03, 0.07, abs(abs(x) - 1.5));
      ground += vec3(1.0, 0.8, 0.4) * dash + vec3(0.2, 0.9, 1.0) * edge;
    }
    col = mix(col, ground, fog);
  }
  // palms rush past on both sides
  for (int i = 0; i < 6; i++) {
    float k = fract(float(i) / 6.0 + uTime * 0.09);
    float z = mix(14.0, 0.7, k * k);
    float h = 0.55 / z;
    for (int s = -1; s <= 1; s += 2) {
      vec2 base = vec2(float(s) * (0.25 + 0.95 / z) * uAspect * 0.6, H - 0.12 / z);
      float m = palm(p, base, h * 2.2, float(s) * 0.12, float(i) * 1.7);
      col = mix(col, vec3(0.03, 0.0, 0.05), m * smoothstep(14.0, 9.0, z));
    }
  }
  return col;
}

void main() {
  vec2 uv = vUv;
  vec2 ap = vec2((uv.x - 0.5) * uAspect, uv.y);
  float night = uScene * 0.8;
  vec3 col;
  if (uScene > 0.999) {
    col = highway(uv);
  } else {
  if (uv.y >= HORIZON) {
    col = sky(uv, night, false);
  } else {
    // Ocean: a rippled mirror of the sky with a glittering sun path
    float depth = (HORIZON - uv.y) / HORIZON;
    vec2 ruv = vec2(uv.x, HORIZON + (HORIZON - uv.y) * 1.6);
    ruv.x += sin(uv.y * 160.0 / (depth + 0.15) + uTime * 1.6) * 0.004 * depth;
    col = sky(ruv, night, true) * mix(vec3(0.85, 0.7, 0.85), vec3(0.25, 0.15, 0.4), depth);
    float path = exp(-abs((uv.x - 0.5) * uAspect - uMouse.x * 0.04) * (9.0 + depth * 8.0));
    float glint = step(0.82, noise(vec2(uv.x * 220.0, uv.y * 900.0 / (depth + 0.2) - uTime * 2.0)));
    col += path * glint * mix(vec3(1.0, 0.8, 0.5), vec3(1.0, 0.35, 0.65), night) * 1.2;
    col = mix(col, vec3(0.05, 0.02, 0.1), depth * 0.55);
  }
  // palms framing the coast
  float sway = sin(uTime * 0.6) * 0.05;
  float pm = palm(ap, vec2(-0.5 * uAspect + 0.06, -0.02), 0.62, 0.14, sway);
  pm = max(pm, palm(ap, vec2(-0.5 * uAspect + 0.2, -0.05), 0.45, -0.1, sway + 1.0));
  pm = max(pm, palm(ap, vec2(0.5 * uAspect - 0.05, -0.03), 0.55, -0.16, sway + 2.0));
  col = mix(col, mix(vec3(0.12, 0.03, 0.14), vec3(0.02, 0.0, 0.04), night), pm);
  if (uScene > 0.001) {
    // the coast dissolves into the night drive in ragged patches
    float n = fbm(uv * vec2(uAspect, 1.0) * 5.0);
    col = mix(col, highway(uv), smoothstep(n - 0.08, n + 0.08, uScene * 1.25 - 0.1));
  }
  }
  // Film grain and vignette
  col += (hash2(uv * 900.0 + fract(uTime) * 50.0) - 0.5) * 0.045;
  vec2 v = uv - 0.5;
  col *= 1.0 - dot(v, v) * 0.9;
  gl_FragColor = vec4(col, 1.0);
}
`;

function Sky({ motion, page }: { motion: boolean; page: boolean }) {
  useInput(motion, page);
  const size = useThree((s) => s.size);
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uScroll: { value: 0 },
      uAspect: { value: 1 },
      uScene: { value: 0 },
      uMouse: { value: input.mouse },
    }),
    [],
  );
  const mat = useRef<THREE.ShaderMaterial>(null!);
  useFrame(({ clock }) => {
    const u = mat.current.uniforms;
    u.uTime.value = motion ? clock.elapsedTime : 12;
    u.uScroll.value = input.scroll;
    u.uScene.value = input.scene;
    u.uAspect.value = size.width / size.height;
  });
  return (
    <mesh frustumCulled={false} renderOrder={-1}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial
        ref={mat}
        vertexShader={fullscreenVert}
        fragmentShader={skyFrag}
        uniforms={uniforms}
        depthTest={false}
        depthWrite={false}
      />
    </mesh>
  );
}

const portraitVert = /* glsl */ `
uniform vec2 uMouse;
uniform float uOut;
varying vec2 vUv;
void main() {
  vUv = uv;
  vec3 p = position;
  // the poster leans toward the cursor and bends as it flies out on scroll
  p.x += uMouse.x * 0.03 * uv.y;
  p.y += sin(uv.x * 3.1416) * uOut * 0.08;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}
`;

const portraitFrag = /* glsl */ `
precision highp float;
uniform sampler2D uMap;
uniform vec2 uTexel, uMouse;
uniform float uOut, uNight;
varying vec2 vUv;

float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }

void main() {
  // Chromatic split grows as the portrait leaves the hero
  float split = 0.003 + uOut * 0.03;
  vec4 tex = texture2D(uMap, vUv);
  float rr = texture2D(uMap, vUv + vec2(split, 0.0)).r;
  float bb = texture2D(uMap, vUv - vec2(split, 0.0)).b;
  tex.rgb = vec3(rr, tex.g, bb);

  // Ink outline from the alpha + luma edges
  float e = 0.0;
  vec2 o = uTexel * 2.0;
  for (int i = 0; i < 4; i++) {
    vec2 dir = i == 0 ? vec2(1, 0) : i == 1 ? vec2(-1, 0) : i == 2 ? vec2(0, 1) : vec2(0, -1);
    vec4 s = texture2D(uMap, vUv + dir * o);
    e += abs(s.a - tex.a) + abs(luma(s.rgb) - luma(tex.rgb)) * 0.6;
  }

  // Poster art: four flat tones mapped onto a sunset gradient
  float l = luma(tex.rgb);
  float q = floor(l * 4.0 + 0.5) / 4.0;
  vec3 shadow = mix(vec3(0.16, 0.05, 0.25), vec3(0.06, 0.03, 0.18), uNight);
  vec3 midTone = mix(vec3(0.78, 0.24, 0.42), vec3(0.55, 0.12, 0.55), uNight);
  vec3 light = mix(vec3(1.0, 0.62, 0.36), vec3(0.3, 0.85, 0.95), uNight);
  vec3 ramp = mix(shadow, midTone, smoothstep(0.0, 0.45, q));
  ramp = mix(ramp, light, smoothstep(0.45, 1.0, q));
  vec3 col = mix(ramp, tex.rgb * vec3(1.05, 0.9, 0.95), 0.32);

  // Halftone dots in the shadows
  vec2 grid = mat2(0.707, -0.707, 0.707, 0.707) * gl_FragCoord.xy / 5.0;
  float dotR = (1.0 - l) * 0.55;
  col *= mix(1.0, 0.72, step(length(fract(grid) - 0.5), dotR) * (1.0 - smoothstep(0.2, 0.5, l)));

  // Sun rim light on the side facing the sun, follows the cursor
  float rim = smoothstep(0.05, 0.6, e) * smoothstep(0.7, 0.2, vUv.x + uMouse.x * 0.15);
  col += rim * mix(vec3(1.0, 0.55, 0.3), vec3(1.0, 0.25, 0.7), uNight) * 0.9;
  col = mix(col, vec3(0.05, 0.02, 0.08), smoothstep(0.35, 0.9, e) * 0.55);

  float a = tex.a * (1.0 - uOut);
  if (a < 0.02) discard;
  gl_FragColor = vec4(col, a);
}
`;

function Portrait({ motion }: { motion: boolean }) {
  const map = useLoader(THREE.TextureLoader, "/art/hero-portrait.webp");
  const mesh = useRef<THREE.Mesh>(null!);
  const size = useThree((s) => s.size);
  const uniforms = useMemo(
    () => ({
      uMap: { value: map },
      uTexel: { value: new THREE.Vector2(1 / 937, 1 / 1250) },
      uMouse: { value: motion ? input.mouse : new THREE.Vector2() },
      uOut: { value: 0 },
      uNight: { value: 0 },
    }),
    [map, motion],
  );
  const mat = useRef<THREE.ShaderMaterial>(null!);
  useFrame(() => {
    // orthographic zoom 1: one unit is one CSS pixel
    const { width: w, height: h } = size;
    const small = w < 800;
    const height = small ? h * 0.52 : h * 0.98;
    const out = THREE.MathUtils.smoothstep(input.hero, 0.25, 0.95);
    mesh.current.scale.set(height * 0.75, height, 1); // texture is 937 x 1250
    mesh.current.position.set(
      small ? 0 : w * 0.2 - input.mouse.x * 12,
      (small ? -h * 0.24 : -h * 0.01) + input.hero * h * 0.35,
      0,
    );
    mesh.current.visible = out < 0.99;
    const u = mat.current.uniforms;
    u.uOut.value = out;
    u.uNight.value = input.scene * 0.8;
  });
  return (
    <mesh ref={mesh}>
      <planeGeometry args={[1, 1, 24, 24]} />
      <shaderMaterial
        ref={mat}
        vertexShader={portraitVert}
        fragmentShader={portraitFrag}
        uniforms={uniforms}
        transparent
        depthTest={false}
      />
    </mesh>
  );
}
