import { Text } from "@react-three/drei";
import { CORRIDOR } from "@/config/corridor";

const BRASS = { color: "#c39a4e", metalness: 0.45, roughness: 0.3 };

// A raised centre field inside a moulding
function RaisedPanel({ y, height, wood }: any) {
   const width = 0.72;
   const strip = 0.035;
   const strips = [
      [height / 2, 0, strip, width + strip],
      [-height / 2, 0, strip, width + strip],
      [0, width / 2, height, strip],
      [0, -width / 2, height, strip],
   ];

   return (
      <group position={[-0.018, y, 0]}>
         {strips.map(([sy, sz, h, w], i) => (
            <mesh key={i} position={[-0.006, sy, sz]}>
               <boxGeometry args={[0.018, h, w]} />
               <meshStandardMaterial {...wood} color="#ffdcb4" roughness={0.38} />
            </mesh>
         ))}
         <mesh>
            <boxGeometry args={[0.012, height - 0.14, width - 0.14]} />
            <meshStandardMaterial {...wood} color="#e2a878" roughness={0.38} />
         </mesh>
      </group>
   );
}

export function RecessedDoorAssembly({ wood, cycleIndex, doorGroupRef, textRef }: any) {
   const { L, W } = CORRIDOR.geometry;
   const roomNumber = 427 + cycleIndex;

   return (
      <group position={[-W / 2, 1.125, -L / 2]} rotation={[0, Math.PI, 0]} ref={doorGroupRef}>
         <mesh position={[0.1, -0.05, 0]}>
            <boxGeometry args={[0.01, 2.2, 1.15]} />
            <meshBasicMaterial color="#000000" transparent opacity={0.3} depthWrite={false} />
         </mesh>

         <group position={[0.02, 0, 0]}>
            <mesh position={[0, 0, -0.575]}>
               <boxGeometry args={[0.04, 2.3, 0.1]} />
               <meshStandardMaterial {...wood} color="#5e493c" />
            </mesh>
            <mesh position={[0, 0, 0.575]}>
               <boxGeometry args={[0.04, 2.3, 0.1]} />
               <meshStandardMaterial {...wood} color="#5e493c" />
            </mesh>
            <mesh position={[0, 1.1, 0]}>
               <boxGeometry args={[0.04, 0.1, 1.25]} />
               <meshStandardMaterial {...wood} color="#5e493c" />
            </mesh>
         </group>

         <group position={[0.07, -0.025, 0]}>
            <mesh position={[0, 0, -0.525]}>
               <boxGeometry args={[0.08, 2.25, 0.1]} />
               <meshStandardMaterial color="#8b725c" roughness={0.9} />
            </mesh>
            <mesh position={[0, 0, 0.525]}>
               <boxGeometry args={[0.08, 2.25, 0.1]} />
               <meshStandardMaterial color="#8b725c" roughness={0.9} />
            </mesh>
            <mesh position={[0, 1.075, 0]}>
               <boxGeometry args={[0.08, 0.1, 1.15]} />
               <meshStandardMaterial color="#8b725c" roughness={0.9} />
            </mesh>
         </group>

         <mesh position={[0.125, -0.05, 0]}>
            <boxGeometry args={[0.03, 2.2, 1.05]} />
            <meshStandardMaterial {...wood} color="#ffd4a8" roughness={0.38} />

            <RaisedPanel y={0.67} height={0.6} wood={wood} />
            <RaisedPanel y={-0.55} height={0.8} wood={wood} />

            {/* Lever handle on its backplate */}
            <group position={[-0.02, -0.03, -0.4]}>
               <mesh>
                  <boxGeometry args={[0.01, 0.22, 0.06]} />
                  <meshStandardMaterial {...BRASS} />
               </mesh>
               <mesh position={[-0.025, 0.03, 0]} rotation={[0, 0, Math.PI / 2]}>
                  <cylinderGeometry args={[0.012, 0.012, 0.05, 10]} />
                  <meshStandardMaterial {...BRASS} />
               </mesh>
               <mesh position={[-0.05, 0.03, 0.06]} rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.014, 0.014, 0.14, 10]} />
                  <meshStandardMaterial {...BRASS} />
               </mesh>
            </group>

            {/* Hinges */}
            {[0.82, 0.05, -0.8].map((y) => (
               <mesh key={y} position={[-0.022, y, 0.505]}>
                  <cylinderGeometry args={[0.012, 0.012, 0.12, 10]} />
                  <meshStandardMaterial {...BRASS} />
               </mesh>
            ))}

            <group position={[-0.016, 0.25, 0]} rotation={[0, -Math.PI / 2, cycleIndex === 0 ? 0.08 : 0]}>
               <mesh position={[0, 0, 0]}>
                  <boxGeometry args={[0.3, 0.14, 0.005]} />
                  <meshStandardMaterial color="#1a1a1a" roughness={0.5} />
               </mesh>
               <Text ref={textRef} position={[0, 0, 0.003]} fontSize={0.08} color="#d4af37" anchorX="center" anchorY="middle">
                  {roomNumber}
               </Text>
            </group>
         </mesh>
      </group>
   );
}
