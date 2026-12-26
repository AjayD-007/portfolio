import { useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { CORRIDOR } from "@/config/corridor";

function draw(width: number, height: number, paint: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext("2d")!);
  return new THREE.CanvasTexture(canvas);
}

// Both textures are drawn once in the browser, so nothing extra is downloaded
let textures: { tubes: THREE.CanvasTexture; glow: THREE.CanvasTexture } | null = null;
function getTextures() {
  textures ??= {
    // Two tubes showing through a frosted cover, dimmer towards the ends
    tubes: draw(256, 64, (ctx) => {
      ctx.fillStyle = "#4a4a4a";
      ctx.fillRect(0, 0, 256, 64);
      ctx.filter = "blur(4px)";
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(14, 12, 228, 13);
      ctx.fillRect(14, 39, 228, 13);
    }),
    // Soft round falloff for the bloom around the fitting
    glow: draw(128, 128, (ctx) => {
      const fade = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
      fade.addColorStop(0, "rgba(255,255,255,1)");
      fade.addColorStop(0.3, "rgba(255,255,255,0.4)");
      fade.addColorStop(0.65, "rgba(255,255,255,0.08)");
      fade.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = fade;
      ctx.fillRect(0, 0, 128, 128);
    }),
  };
  return textures;
}

const BLOOM = 0.5;
const SPILL = 0.3;

/**
 * A surface-mounted tube light: dark casing, lit cover, a bloom in the air and a
 * spill on the ceiling. Its light is thrown downwards, so it pools on the floor
 * and arcs across the walls.
 */
export function CeilingLamp({ lightRef, materialRef, intensity, transparent }: {
  lightRef: RefObject<THREE.SpotLight | null>;
  materialRef: RefObject<THREE.MeshStandardMaterial | null>;
  intensity: number;
  transparent?: boolean;
}) {
  const { L, H } = CORRIDOR.geometry;
  const { tubes, glow } = getTextures();
  // Lives in the same group as the lamp, so it moves with the segment
  const target = useMemo(() => new THREE.Object3D(), []);
  const bloomRef = useRef<THREE.SpriteMaterial>(null);
  const spillRef = useRef<THREE.MeshBasicMaterial>(null);
  const spriteRef = useRef<THREE.Sprite>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const casingRef = useRef<THREE.MeshStandardMaterial>(null);
  const position = useMemo(() => new THREE.Vector3(), []);

  // The glow follows the cover, so it flickers and fades along with it
  useFrame(() => {
    const cover = materialRef.current;
    if (!cover) return;
    const opacity = cover.transparent ? cover.opacity : 1;
    const strength = opacity * (cover.emissiveIntensity / 3);
    // The stand-in lamp fades as a whole. Once invisible it must not be drawn at
    // all, or it still hides the lamp behind it
    if (casingRef.current) casingRef.current.opacity = opacity;
    if (bodyRef.current) bodyRef.current.visible = opacity > 0.01;
    if (bloomRef.current) bloomRef.current.opacity = BLOOM * strength;
    if (spillRef.current) spillRef.current.opacity = SPILL * strength;
    // The bloom is drawn over everything, so hide it once the lamp is past the end wall
    if (spriteRef.current) spriteRef.current.visible = spriteRef.current.getWorldPosition(position).z > -2 * L;
  });

  return (
    <group position={[0, H - 0.05, -L / 2]}>
      <group ref={bodyRef}>
        {/* Casing, slightly wider than the cover */}
        <mesh position={[0, 0.025, 0]}>
          <boxGeometry args={[1.62, 0.05, 0.5]} />
          <meshStandardMaterial ref={casingRef} transparent={transparent} color="#3a3d42" metalness={0.5} roughness={0.5} />
        </mesh>
        <mesh position={[0, -0.03, 0]}>
          <boxGeometry args={[1.5, 0.07, 0.38]} />
          <meshStandardMaterial ref={materialRef} transparent={transparent} color="#222222" emissive={CORRIDOR.colors.ceilingLight} emissiveMap={tubes} emissiveIntensity={3} />
        </mesh>
      </group>
      <mesh position={[0, 0.044, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[3.4, 2.2]} />
        <meshBasicMaterial ref={spillRef} map={glow} color={CORRIDOR.colors.ceilingLight} transparent opacity={SPILL} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      {/* Faces the camera. No depth test, or the ceiling would slice it in half */}
      <sprite ref={spriteRef} position={[0, -0.07, 0]} scale={[2.8, 0.9, 1]} renderOrder={10}>
        <spriteMaterial ref={bloomRef} map={glow} color={CORRIDOR.colors.ceilingLight} transparent opacity={BLOOM} blending={THREE.AdditiveBlending} depthWrite={false} depthTest={false} />
      </sprite>
      <primitive object={target} position={[0, -H, 0]} />
      <spotLight
        ref={lightRef}
        target={target}
        position={[0, -0.1, 0]}
        angle={1.3}
        penumbra={1}
        distance={CORRIDOR.lights.ceilingDistance}
        intensity={intensity}
        color={CORRIDOR.colors.ceilingLight}
      />
    </group>
  );
}
