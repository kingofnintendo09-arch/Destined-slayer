import React, { useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ActiveFish, FishType } from '../types';
import { FISH_CONFIGS } from '../constants';
import { Html } from '@react-three/drei';

interface Fish3DProps {
  fish: ActiveFish;
  onClick: () => void;
}

export const Fish3D: React.FC<Fish3DProps> = ({ fish, onClick }) => {
  const meshRef = useRef<THREE.Group>(null);
  const [isHit, setIsHit] = useState(false);
  const config = FISH_CONFIGS[fish.type];

  useFrame((state) => {
    if (!meshRef.current) return;
    
    // Smoothly move towards position
    meshRef.current.position.lerp(new THREE.Vector3(fish.x, fish.y, fish.z), 0.1);
    
    // Look at target direction
    const targetDir = new THREE.Vector3(fish.targetX, fish.targetY, fish.targetZ);
    meshRef.current.lookAt(targetDir);

    // Swimming animation
    const time = state.clock.getElapsedTime();
    const tail = meshRef.current.getObjectByName('tail');
    if (tail) {
      tail.rotation.y = Math.sin(time * 10 * fish.speed) * 0.5;
    }
    
    meshRef.current.position.y += Math.sin(time * 2) * 0.05;
  });

  const handleHit = (e?: any) => {
    if (e && e.stopPropagation) e.stopPropagation();
    setIsHit(true);
    setTimeout(() => setIsHit(false), 100);
    onClick();
  };

  return (
    <group 
      ref={meshRef} 
      position={[fish.x, fish.y, fish.z]} 
      userData={{ isFish: true, onHit: handleHit }}
      scale={isHit ? 1.2 : 1}
    >
      {/* Invisible Hitbox - much larger for easier clicking */}
      <mesh onClick={handleHit}>
        <sphereGeometry args={[config.size / 20 + 2]} />
        <meshBasicMaterial transparent opacity={0} />
      </mesh>

      {/* Subtle Glow */}
      <pointLight color={isHit ? "white" : config.color} intensity={isHit ? 2 : 0.5} distance={3} />
      
      {/* Sonar Ping Ring */}
      {fish.state === 'approaching' && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} onClick={handleHit}>
          <ringGeometry args={[0.5, 0.6, 32]} />
          <meshBasicMaterial color="white" transparent opacity={0.1} />
        </mesh>
      )}

      {/* Body */}
      <mesh castShadow onClick={handleHit}>
        <capsuleGeometry args={[config.size / 120, config.size / 60, 8, 16]} />
        <meshStandardMaterial 
          color={isHit ? "white" : config.color} 
          emissive={isHit ? "white" : config.color}
          emissiveIntensity={isHit ? 1 : 0.2}
          roughness={0.3} 
          metalness={0.2} 
        />
      </mesh>

      {/* Long Neck for Nessie */}
      {fish.type === FishType.NESSIE && (
        <group position={[0, 0, config.size / 60]}>
          <mesh rotation={[Math.PI / 4, 0, 0]}>
            <capsuleGeometry args={[config.size / 200, config.size / 40, 4, 8]} />
            <meshStandardMaterial color={config.color} />
          </mesh>
          {/* Head */}
          <mesh position={[0, config.size / 40, config.size / 40]}>
            <sphereGeometry args={[config.size / 150, 8, 8]} />
            <meshStandardMaterial color={config.color} />
          </mesh>
        </group>
      )}

      {/* Tail */}
      <group name="tail" position={[0, 0, -config.size / 60]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <coneGeometry args={[config.size / 100, config.size / 40, 4]} />
          <meshStandardMaterial color={config.color} />
        </mesh>
        {/* Flukes for Whales */}
        {(fish.type === FishType.WHALE || fish.type === FishType.MOBY_DICK) && (
          <mesh position={[0, 0, -config.size / 80]} rotation={[0, 0, Math.PI / 2]}>
            <boxGeometry args={[config.size / 40, config.size / 100, config.size / 200]} />
            <meshStandardMaterial color={config.color} />
          </mesh>
        )}
      </group>

      {/* Dorsal Fin */}
      <mesh 
        position={[0, fish.type === FishType.SHARK ? config.size / 50 : config.size / 100, -config.size / 200]} 
        rotation={[Math.PI / 4, 0, 0]}
      >
        <boxGeometry args={[
          config.size / 1000, 
          fish.type === FishType.SHARK ? config.size / 40 : config.size / 80, 
          fish.type === FishType.SHARK ? config.size / 50 : config.size / 100
        ]} />
        <meshStandardMaterial color={config.color} />
      </mesh>

      {/* Pectoral Fins */}
      <mesh position={[config.size / 100, 0, config.size / 200]} rotation={[0, 0, Math.PI / 4]}>
        <boxGeometry args={[
          (fish.type === FishType.WHALE || fish.type === FishType.MOBY_DICK) ? config.size / 50 : config.size / 200, 
          config.size / 150, 
          config.size / 1000
        ]} />
        <meshStandardMaterial color={config.color} />
      </mesh>
      <mesh position={[-config.size / 100, 0, config.size / 200]} rotation={[0, 0, -Math.PI / 4]}>
        <boxGeometry args={[
          (fish.type === FishType.WHALE || fish.type === FishType.MOBY_DICK) ? config.size / 50 : config.size / 200, 
          config.size / 150, 
          config.size / 1000
        ]} />
        <meshStandardMaterial color={config.color} />
      </mesh>

      {/* Eyes */}
      <mesh position={[config.size / 200, config.size / 200, config.size / 50]}>
        <sphereGeometry args={[config.size / 500, 8, 8]} />
        <meshStandardMaterial color="white" />
      </mesh>
      <mesh position={[-config.size / 200, config.size / 200, config.size / 50]}>
        <sphereGeometry args={[config.size / 500, 8, 8]} />
        <meshStandardMaterial color="white" />
      </mesh>

      {/* Blowhole for Whales */}
      {(fish.type === FishType.WHALE || fish.type === FishType.MOBY_DICK) && (
        <group position={[0, config.size / 80, config.size / 100]}>
          <pointLight color="white" intensity={0.2} distance={2} />
          {/* Simple particle-like mesh for blowhole spray */}
          <mesh position={[0, 0.5, 0]}>
            <cylinderGeometry args={[0.01, 0.2, 1, 8]} />
            <meshBasicMaterial color="white" transparent opacity={0.2} />
          </mesh>
        </group>
      )}

      {/* HP Bar */}
      {fish.hp < fish.maxHp && (
        <Html position={[0, config.size / 50 + 0.5, 0]} center>
          <div className="w-12 h-1 bg-black/50 rounded-full overflow-hidden">
            <div 
              className="h-full bg-red-500 transition-all duration-300" 
              style={{ width: `${(fish.hp / fish.maxHp) * 100}%` }}
            />
          </div>
        </Html>
      )}
    </group>
  );
};
