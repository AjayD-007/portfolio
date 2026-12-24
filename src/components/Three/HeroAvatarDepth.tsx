"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import { useTheme } from "next-themes";
import { LinearFilter, MathUtils, NoColorSpace, SRGBColorSpace, Vector2 } from "three";
import type { Mesh, ShaderMaterial, Texture } from "three";

// How far (in UV units) the nearest and farthest points slide apart.
const PARALLAX_X = 0.065;
const PARALLAX_Y = 0.04;
// Maximum rotation of the whole card, in radians.
const TILT = 0.13;

const vertexShader = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const fragmentShader = `
uniform sampler2D uPencil;
uniform sampler2D uColor;
uniform sampler2D uDepth;
uniform vec2 uLook;
uniform vec2 uMouse;
uniform float uReveal;
uniform float uBrightness;
uniform float uTime;

varying vec2 vUv;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}

void main() {
  // Near pixels slide toward the cursor, far pixels slide away. The second
  // lookup reads the depth where the pixel comes from, which reduces smearing.
  vec2 shift = uLook * vec2(${PARALLAX_X}, ${PARALLAX_Y});
  float depth = texture2D(uDepth, vUv).r;
  depth = texture2D(uDepth, vUv - shift * (depth - 0.55)).r;
  vec2 uv = vUv - shift * (depth - 0.55);

  vec4 pencil = texture2D(uPencil, uv);
  vec4 color = texture2D(uColor, uv);

  // Soft circle around the cursor, with a wobbly hand-drawn edge.
  float dist = distance(vUv * vec2(0.75, 1.0), uMouse * vec2(0.75, 1.0));
  dist += (noise(vUv * 14.0 + uTime * 0.6) - 0.5) * 0.09;
  float reveal = uReveal * (1.0 - smoothstep(0.17, 0.27, dist));

  vec3 rgb = mix(pencil.rgb * uBrightness, color.rgb, reveal);

  float fade = smoothstep(0.07, 0.36, vUv.y)
             * smoothstep(0.0, 0.08, vUv.x)
             * smoothstep(0.0, 0.08, 1.0 - vUv.x);
  float alpha = mix(pencil.a, color.a, reveal) * fade;
  if (alpha < 0.01) discard;

  gl_FragColor = vec4(rgb, alpha);
  #include <colorspace_fragment>
}
`;

function useMediaQuery(query: string) {
  const [matches, setMatches] = useState(false);
  useEffect(() => {
    const list = window.matchMedia(query);
    const update = () => setMatches(list.matches);
    update();
    list.addEventListener("change", update);
    return () => list.removeEventListener("change", update);
  }, [query]);
  return matches;
}

function configureTextures([pencil, color, depth]: Texture[]) {
  [pencil, color, depth].forEach((texture) => {
    texture.colorSpace = texture === depth ? NoColorSpace : SRGBColorSpace;
    texture.minFilter = LinearFilter;
    texture.generateMipmaps = false;
    texture.needsUpdate = true;
  });
}

function Portrait({ onReady }: { onReady: () => void }) {
  const { resolvedTheme } = useTheme();
  const isTouch = useMediaQuery("(hover: none), (pointer: coarse)");
  const reduceMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const canvas = useThree((state) => state.gl.domElement);

  const meshRef = useRef<Mesh>(null);
  const materialRef = useRef<ShaderMaterial>(null);
  const lookTarget = useRef(new Vector2());
  const lookScaled = useRef(new Vector2());
  const mouseTarget = useRef(new Vector2(0.5, 0.6));
  const hovering = useRef(false);

  const [pencil, color, depth] = useTexture(
    ["/avatar/pencil.webp", "/avatar/color.webp", "/avatar/depth.webp"],
    (textures) => configureTextures(textures as Texture[]),
  );

  const uniforms = useMemo(
    () => ({
      uPencil: { value: pencil },
      uColor: { value: color },
      uDepth: { value: depth },
      uLook: { value: new Vector2() },
      uMouse: { value: new Vector2(0.5, 0.6) },
      uReveal: { value: 0 },
      uBrightness: { value: 1 },
      uTime: { value: 0 },
    }),
    [pencil, color, depth],
  );

  useEffect(() => onReady(), [onReady]);

  // The head follows the cursor anywhere on the page, not only over the portrait.
  useEffect(() => {
    const follow = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const rect = canvas.getBoundingClientRect();
      const x = (event.clientX - (rect.left + rect.width / 2)) / (window.innerWidth / 2);
      const y = (rect.top + rect.height * 0.4 - event.clientY) / (window.innerHeight / 2);
      lookTarget.current.set(MathUtils.clamp(x, -1, 1), MathUtils.clamp(y, -1, 1));
    };
    const rest = () => lookTarget.current.set(0, 0);
    window.addEventListener("pointermove", follow);
    document.documentElement.addEventListener("pointerleave", rest);
    return () => {
      window.removeEventListener("pointermove", follow);
      document.documentElement.removeEventListener("pointerleave", rest);
    };
  }, [canvas]);

  useFrame(({ clock }, delta) => {
    const material = materialRef.current;
    const mesh = meshRef.current;
    if (!material || !mesh) return;

    const time = clock.getElapsedTime();
    // Touch screens have no cursor, so the head sways slowly on its own.
    if (isTouch) lookTarget.current.set(Math.sin(time * 0.5) * 0.6, Math.sin(time * 0.33) * 0.25);
    // With reduced motion: no automatic sway, and less cursor movement.
    const strength = reduceMotion ? (isTouch ? 0 : 0.6) : 1;

    const u = material.uniforms;
    const ease = 1 - Math.exp(-delta * 6);
    lookScaled.current.copy(lookTarget.current).multiplyScalar(strength);
    u.uLook.value.lerp(lookScaled.current, ease);
    u.uMouse.value.lerp(mouseTarget.current, 1 - Math.exp(-delta * 16));
    u.uReveal.value = MathUtils.lerp(u.uReveal.value, hovering.current ? 1 : 0, ease);
    u.uBrightness.value = resolvedTheme === "dark" ? 0.5 : 1;
    u.uTime.value = time;

    mesh.rotation.y = u.uLook.value.x * TILT;
    mesh.rotation.x = -u.uLook.value.y * TILT * 0.6;
  });

  const handleMove = (event: ThreeEvent<PointerEvent>) => {
    if (!event.uv || isTouch) return;
    // Appear where the cursor enters, not where it last left.
    if (!hovering.current) materialRef.current?.uniforms.uMouse.value.copy(event.uv);
    hovering.current = true;
    mouseTarget.current.copy(event.uv);
  };

  return (
    <mesh ref={meshRef} onPointerMove={handleMove} onPointerOut={() => (hovering.current = false)}>
      <planeGeometry args={[3, 4]} />
      <shaderMaterial
        ref={materialRef}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
        transparent
        depthWrite={false}
      />
    </mesh>
  );
}

export function HeroAvatarDepthCanvas() {
  const [ready, setReady] = useState(false);
  const onReady = useCallback(() => setReady(true), []);

  return (
    <div
      className={`w-full h-full relative z-10 pointer-events-auto touch-pan-y transition-opacity duration-1000 ease-in-out ${ready ? "opacity-100" : "opacity-0"}`}
      aria-hidden="true"
    >
      <Canvas camera={{ position: [0, 0, 4.8], fov: 45 }} dpr={[1, 2]}>
        <Suspense fallback={null}>
          <Portrait onReady={onReady} />
        </Suspense>
      </Canvas>
    </div>
  );
}
