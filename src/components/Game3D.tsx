import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Sky, Stars, Environment, PerspectiveCamera, Html } from '@react-three/drei';
import { motion, AnimatePresence } from 'motion/react';
import * as THREE from 'three';
import { ActiveFish, FishType, PlayerState } from '../types';
import { FISH_CONFIGS } from '../constants';
import { Fish3D } from './Fish3D';
import { Joystick } from './Joystick';
import { Radar } from './Radar';
import { HUD } from './HUD';

interface Game3DProps {
  player: PlayerState;
  onFishKill: (fish: ActiveFish) => void;
  onFishHit: (fish: ActiveFish, damage: number) => void;
  damage: number;
}

const SPAWN_INTERVAL = 1500;
const MAX_FISH = 40;
const WORLD_SIZE = 200;

const PlayerController = ({ moveVector, cameraMode, playerPos, zoom }: { moveVector: { x: number; y: number }, cameraMode: '1st' | '3rd', playerPos: React.RefObject<THREE.Vector3>, zoom: number }) => {
  const { camera } = useThree();
  const shipRef = useRef<THREE.Group>(null);
  const pirateRef = useRef<THREE.Group>(null);
  const [keys, setKeys] = useState<{ [key: string]: boolean }>({});

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => setKeys(prev => ({ ...prev, [e.key]: true }));
    const handleKeyUp = (e: KeyboardEvent) => setKeys(prev => ({ ...prev, [e.key]: false }));
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  useFrame((state, delta) => {
    if (!playerPos.current) return;
    
    // Combine joystick and keyboard input
    const keyboardX = (keys['ArrowRight'] || keys['d'] || keys['D'] ? 1 : 0) - (keys['ArrowLeft'] || keys['a'] || keys['A'] ? 1 : 0);
    const keyboardY = (keys['ArrowUp'] || keys['w'] || keys['W'] ? 1 : 0) - (keys['ArrowDown'] || keys['s'] || keys['S'] ? 1 : 0);
    
    const finalX = moveVector.x || keyboardX;
    const finalY = moveVector.y || keyboardY;

    const speed = 10;
    
    // Calculate movement relative to camera direction
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
    
    forward.y = 0;
    right.y = 0;
    forward.normalize();
    right.normalize();

    const moveX = right.multiplyScalar(finalX * speed * delta);
    const moveZ = forward.multiplyScalar(finalY * speed * delta);
    
    playerPos.current.add(moveX).add(moveZ);

    // Keep player within bounds
    playerPos.current.x = THREE.MathUtils.clamp(playerPos.current.x, -WORLD_SIZE, WORLD_SIZE);
    playerPos.current.z = THREE.MathUtils.clamp(playerPos.current.z, -WORLD_SIZE, WORLD_SIZE);

    // Update ship position
    if (shipRef.current) {
      shipRef.current.position.set(playerPos.current.x, 0, playerPos.current.z);
      
      // Rotate ship towards movement direction
      if (finalX !== 0 || finalY !== 0) {
        const targetRotation = Math.atan2(finalX, finalY);
        shipRef.current.rotation.y = THREE.MathUtils.lerp(shipRef.current.rotation.y, targetRotation, 0.1);
      }
    }

    // Update camera position based on mode
    if (cameraMode === '3rd') {
      const back = new THREE.Vector3(0, 0, 1).applyQuaternion(camera.quaternion);
      back.y = 0;
      back.normalize();
      // Use dynamic zoom
      const targetCamPos = playerPos.current.clone().add(back.multiplyScalar(zoom)).add(new THREE.Vector3(0, zoom * 0.6, 0));
      camera.position.lerp(targetCamPos, 0.1);
    } else {
      camera.position.copy(playerPos.current).add(new THREE.Vector3(0, 2, 0));
    }
  });

  return (
    <group ref={shipRef}>
      {/* Simple Pirate Ship Shape */}
      <mesh position={[0, 0.5, 0]} castShadow>
        <boxGeometry args={[1.2, 0.8, 3]} />
        <meshStandardMaterial color="#4a2c1a" />
      </mesh>
      
      {/* Pirate Character */}
      <group position={[0, 0.9, 0.5]} ref={pirateRef}>
        {/* Body */}
        <mesh castShadow>
          <capsuleGeometry args={[0.2, 0.4, 4, 8]} />
          <meshStandardMaterial color="#3b82f6" />
        </mesh>
        {/* Head */}
        <mesh position={[0, 0.45, 0]} castShadow>
          <sphereGeometry args={[0.15, 16, 16]} />
          <meshStandardMaterial color="#fcd34d" />
        </mesh>
        {/* Hat */}
        <mesh position={[0, 0.6, 0]} castShadow>
          <coneGeometry args={[0.2, 0.2, 3]} />
          <meshStandardMaterial color="black" />
        </mesh>
        {/* Arms */}
        <mesh position={[0.25, 0.1, 0]} rotation={[0, 0, -Math.PI / 4]}>
          <capsuleGeometry args={[0.05, 0.3, 4, 8]} />
          <meshStandardMaterial color="#fcd34d" />
        </mesh>
        <mesh position={[-0.25, 0.1, 0]} rotation={[0, 0, Math.PI / 4]}>
          <capsuleGeometry args={[0.05, 0.3, 4, 8]} />
          <meshStandardMaterial color="#fcd34d" />
        </mesh>
      </group>

      <mesh position={[0, 1.5, 0]} castShadow>
        <boxGeometry args={[0.1, 2, 0.1]} />
        <meshStandardMaterial color="#2d1a0f" />
      </mesh>
      <mesh position={[0, 2.5, 0.5]} castShadow>
        <planeGeometry args={[1.5, 1]} />
        <meshStandardMaterial color="white" side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
};

const AimControls = ({ lookVector, onZoom, onShot }: { lookVector: { x: number; y: number }, onZoom: (delta: number) => void, onShot?: () => void }) => {
  const { camera, gl } = useThree();
  const isLocked = useRef(false);
  const isDragging = useRef(false);
  const lastMousePos = useRef({ x: 0, y: 0 });

  // Handle joystick look
  useFrame(() => {
    if (Math.abs(lookVector.x) > 0.1 || Math.abs(lookVector.y) > 0.1) {
      const euler = new THREE.Euler(0, 0, 0, 'YXZ');
      euler.setFromQuaternion(camera.quaternion);

      euler.y -= lookVector.x * 0.05;
      euler.x += lookVector.y * 0.05;

      euler.x = Math.max(-Math.PI / 2.2, Math.min(Math.PI / 2.2, euler.x));
      camera.quaternion.setFromEuler(euler);
    }
  });

  useEffect(() => {
    const handleWheel = (e: WheelEvent) => {
      onZoom(e.deltaY);
    };

    const rotateCamera = (movementX: number, movementY: number) => {
      const euler = new THREE.Euler(0, 0, 0, 'YXZ');
      euler.setFromQuaternion(camera.quaternion);

      euler.y -= movementX * 0.002;
      euler.x -= movementY * 0.002;

      euler.x = Math.max(-Math.PI / 2.2, Math.min(Math.PI / 2.2, euler.x));
      camera.quaternion.setFromEuler(euler);
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (isLocked.current) {
        rotateCamera(e.movementX, e.movementY);
      } else if (isDragging.current) {
        const dx = e.clientX - lastMousePos.current.x;
        const dy = e.clientY - lastMousePos.current.y;
        rotateCamera(dx, dy);
        lastMousePos.current = { x: e.clientX, y: e.clientY };
      }
    };

    const handleMouseDown = (e: MouseEvent) => {
      if (e.button === 0) { // Left click
        isDragging.current = true;
        lastMousePos.current = { x: e.clientX, y: e.clientY };
      }
    };

    const handleMouseUp = () => {
      isDragging.current = false;
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        const touch = e.touches[0];
        const dx = touch.clientX - lastMousePos.current.x;
        const dy = touch.clientY - lastMousePos.current.y;
        
        // Only rotate if not on a joystick
        const target = e.target as HTMLElement;
        if (!target.closest('.nipple')) {
          rotateCamera(dx, dy);
        }
        
        lastMousePos.current = { x: touch.clientX, y: touch.clientY };
      }
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        lastMousePos.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      }
    };

    const handleLockChange = () => {
      isLocked.current = document.pointerLockElement === gl.domElement;
    };

    const handleClick = (e: MouseEvent) => {
      // Double click to lock for FPS mode
      if (e.detail === 2 && gl.domElement && typeof gl.domElement.requestPointerLock === 'function') {
        gl.domElement.requestPointerLock();
      }
      
      if (onShot) onShot();

      // If locked, we can trigger a click at the center of the screen
      // This helps with hit detection in FPS mode
      if (isLocked.current) {
        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
        
        // Get all objects in the scene
        let scene: THREE.Scene | null = null;
        camera.traverseAncestors((a) => {
          if (a instanceof THREE.Scene) scene = a;
        });

        if (scene) {
          const intersects = raycaster.intersectObjects((scene as THREE.Scene).children, true);
          
          for (const intersect of intersects) {
            // Find the fish group
            let obj: THREE.Object3D | null = intersect.object;
            while (obj && !obj.userData.isFish) {
              obj = obj.parent;
            }
            
            if (obj && obj.userData.onHit) {
              obj.userData.onHit();
              return; // Only hit one fish per click
            }
          }
        }
      }
    };

    const domElement = gl.domElement;
    domElement.addEventListener('click', handleClick);
    domElement.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mouseup', handleMouseUp);
    domElement.addEventListener('wheel', handleWheel);
    domElement.addEventListener('touchstart', handleTouchStart);
    domElement.addEventListener('touchmove', handleTouchMove);
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('pointerlockchange', handleLockChange);

    return () => {
      domElement.removeEventListener('click', handleClick);
      domElement.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mouseup', handleMouseUp);
      domElement.removeEventListener('wheel', handleWheel);
      domElement.removeEventListener('touchstart', handleTouchStart);
      domElement.removeEventListener('touchmove', handleTouchMove);
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('pointerlockchange', handleLockChange);
    };
  }, [camera, gl, onZoom]);

  return null;
};

export const Game3D: React.FC<Game3DProps> = ({ player, onFishKill, onFishHit, damage }) => {
  const [fish, setFish] = useState<ActiveFish[]>([]);
  const [moveVector, setMoveVector] = useState({ x: 0, y: 0 });
  const [lookVector, setLookVector] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(12);
  const [cameraMode, setCameraMode] = useState<'1st' | '3rd'>('3rd');
  const [damageTexts, setDamageTexts] = useState<{ id: string; x: number; y: number; z: number; value: number }[]>([]);
  const playerPos = useRef(new THREE.Vector3(0, 0, 0));
  const [radarPos, setRadarPos] = useState({ x: 0, z: 0 });
  const [nearestDist, setNearestDist] = useState<number | undefined>(undefined);
  const [lastHitTime, setLastHitTime] = useState(0);
  const [lastShotTime, setLastShotTime] = useState(0);

  const handleMove = useCallback((data: { vector: { x: number; y: number } }) => {
    setMoveVector({ x: data.vector.x, y: data.vector.y });
  }, []);

  const handleMoveEnd = useCallback(() => {
    setMoveVector({ x: 0, y: 0 });
  }, []);

  const handleLook = useCallback((data: { vector: { x: number; y: number } }) => {
    setLookVector({ x: data.vector.x, y: data.vector.y });
  }, []);

  const handleLookEnd = useCallback(() => {
    setLookVector({ x: 0, y: 0 });
  }, []);

  // Sync player position for radar and distance
  useEffect(() => {
    const interval = setInterval(() => {
      setRadarPos({ x: playerPos.current.x, z: playerPos.current.z });
      
      setFish(currentFish => {
        if (currentFish.length === 0) {
          setNearestDist(undefined);
          return currentFish;
        }
        
        let minD = Infinity;
        currentFish.forEach(f => {
          const d = Math.sqrt(
            Math.pow(f.x - playerPos.current.x, 2) + 
            Math.pow(f.z - playerPos.current.z, 2)
          );
          if (d < minD) minD = d;
        });
        setNearestDist(minD);
        return currentFish;
      });
    }, 100);
    return () => clearInterval(interval);
  }, []);

  // Spawn fish
  useEffect(() => {
    const interval = setInterval(() => {
      setFish((prev) => {
        if (prev.length >= MAX_FISH) return prev;

        const availableTypes = Object.values(FishType).filter(
          (type) => FISH_CONFIGS[type].minLevel <= player.level
        );
        
        // Weighted selection
        const weights: Record<string, number> = {
          [FishType.CLOWN]: 10,
          [FishType.SMALL]: 8,
          [FishType.DOLPHIN]: 4,
          [FishType.SHARK]: 2,
          [FishType.WHALE]: 1,
          [FishType.MOBY_DICK]: 0.2,
          [FishType.NESSIE]: 0.1,
          [FishType.KRAKEN]: 0.05,
        };

        const totalWeight = availableTypes.reduce((sum, type) => sum + (weights[type] || 1), 0);
        let random = Math.random() * totalWeight;
        let type = availableTypes[0];
        
        for (const t of availableTypes) {
          random -= (weights[t] || 1);
          if (random <= 0) {
            type = t;
            break;
          }
        }

        const config = FISH_CONFIGS[type];

        // Only one of each boss at a time
        if ((type === FishType.KRAKEN || type === FishType.MOBY_DICK || type === FishType.NESSIE) && 
            prev.some(f => f.type === type)) return prev;

        const angle = Math.random() * Math.PI * 2;
        const spawnDist = 40 + Math.random() * 20;
        const x = playerPos.current.x + Math.cos(angle) * spawnDist;
        const z = playerPos.current.z + Math.sin(angle) * spawnDist;
        const y = -Math.random() * 8 - 2; // Fish are underwater

        const newFish: ActiveFish = {
          id: Math.random().toString(36).substr(2, 9),
          type,
          x,
          y,
          z,
          hp: config.hp,
          maxHp: config.hp,
          rotation: [0, 0, 0],
          speed: config.speed * 0.1,
          targetX: playerPos.current.x,
          targetY: -Math.random() * 10 - 2,
          targetZ: playerPos.current.z,
          state: 'approaching',
          lastHitTime: 0,
        };

        return [...prev, newFish];
      });
    }, SPAWN_INTERVAL);

    return () => clearInterval(interval);
  }, [player.level]);

  // Update fish positions
  useEffect(() => {
    const interval = setInterval(() => {
      setFish((prev) =>
        prev.map((f) => {
          const config = FISH_CONFIGS[f.type];
          let targetX = f.targetX;
          let targetY = f.targetY;
          let targetZ = f.targetZ;

          if (f.state === 'approaching') {
            // Move towards player
            targetX = playerPos.current.x;
            targetZ = playerPos.current.z;
          } else {
            // Fleeing: move away from player
            const fleeDir = new THREE.Vector3(f.x - playerPos.current.x, 0, f.z - playerPos.current.z).normalize();
            // Higher level fish flee faster and more erratically
            const fleeSpeedMult = 1 + (config.minLevel / 20);
            targetX = f.x + fleeDir.x * 10 * fleeSpeedMult;
            targetZ = f.z + fleeDir.z * 10 * fleeSpeedMult;
            
            // Return to approaching after some time
            if (Date.now() - f.lastHitTime > 5000) {
              return { ...f, state: 'approaching' };
            }
          }

          const dx = targetX - f.x;
          const dy = targetY - f.y;
          const dz = targetZ - f.z;
          
          const angle = Math.atan2(dz, dx);
          const currentSpeed = f.state === 'fleeing' ? f.speed * (1.5 + config.minLevel / 50) : f.speed;
          
          const vx = Math.cos(angle) * currentSpeed;
          const vz = Math.sin(angle) * currentSpeed;
          const vy = (targetY - f.y) * 0.01;

          return {
            ...f,
            x: f.x + vx,
            y: f.y + vy,
            z: f.z + vz,
            targetX,
            targetY,
            targetZ,
          };
        })
      );
    }, 16);
    return () => clearInterval(interval);
  }, []);

  const handleFishClick = (clickedFish: ActiveFish) => {
    setLastHitTime(Date.now());
    
    setFish((prev) => {
      const fishToHit = prev.find(f => f.id === clickedFish.id);
      if (!fishToHit) return prev;
      
      const newHp = fishToHit.hp - damage;
      
      // Add damage text
      const textId = Math.random().toString(36).substr(2, 9);
      setDamageTexts(dt => [...dt, { id: textId, x: fishToHit.x, y: fishToHit.y, z: fishToHit.z, value: damage }]);
      setTimeout(() => {
        setDamageTexts(dt => dt.filter(t => t.id !== textId));
      }, 1000);

      if (newHp <= 0) {
        onFishKill(fishToHit);
        return prev.filter((f) => f.id !== fishToHit.id);
      } else {
        onFishHit(fishToHit, damage);
        return prev.map((f) => (f.id === fishToHit.id ? { ...f, hp: newHp, state: 'fleeing', lastHitTime: Date.now() } : f));
      }
    });
  };

  return (
    <div className="w-full h-full bg-blue-950 relative">
      <Canvas shadows>
        <PerspectiveCamera makeDefault position={[0, 5, 10]} />
        <AimControls 
          lookVector={lookVector} 
          onZoom={(delta) => setZoom(prev => Math.max(5, Math.min(30, prev + delta * 0.01)))} 
          onShot={() => setLastShotTime(Date.now())}
        />
        
        <Sky sunPosition={[100, 10, 100]} />
        <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />
        <Environment preset="dawn" />

        <ambientLight intensity={0.8} />
        <pointLight position={[10, 20, 10]} intensity={2} castShadow />

        {/* Water Surface */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow raycast={() => null}>
          <planeGeometry args={[WORLD_SIZE * 4, WORLD_SIZE * 4]} />
          <meshStandardMaterial 
            color="#00a8e8" 
            transparent 
            opacity={0.4} 
            roughness={0.05} 
            metalness={0.8} 
          />
        </mesh>

        {/* Sea Floor */}
        <mesh position={[0, -20, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow raycast={() => null}>
          <planeGeometry args={[WORLD_SIZE * 4, WORLD_SIZE * 4]} />
          <meshStandardMaterial color="#c2b280" />
        </mesh>

        <PlayerController moveVector={moveVector} cameraMode={cameraMode} playerPos={playerPos} zoom={zoom} />

        {fish.map((f) => (
          <Fish3D key={f.id} fish={f} onClick={() => handleFishClick(f)} />
        ))}

        <AnimatePresence>
          {damageTexts.map((dt) => (
            <Html key={dt.id} position={[dt.x, dt.y + 2, dt.z]} center>
              <motion.div 
                initial={{ scale: 0.5, opacity: 0, y: 0 }}
                animate={{ scale: 1.5, opacity: 1, y: -20 }}
                exit={{ opacity: 0, scale: 2 }}
                className="text-red-500 font-black text-2xl pointer-events-none drop-shadow-[0_0_10px_rgba(0,0,0,0.8)] whitespace-nowrap"
              >
                -{dt.value}
              </motion.div>
            </Html>
          ))}
        </AnimatePresence>
      </Canvas>

      <HUD player={player} nearestFishDistance={nearestDist} />

      <Joystick 
        side="left"
        label="Move"
        onMove={handleMove}
        onEnd={handleMoveEnd}
      />

      <Joystick 
        side="right"
        label="Look"
        onMove={handleLook}
        onEnd={handleLookEnd}
      />

      <div className="absolute top-20 right-4 flex flex-col gap-4 items-end z-50">
        <button
          onClick={() => setCameraMode(prev => prev === '1st' ? '3rd' : '1st')}
          className="bg-black/60 backdrop-blur-md border border-amber-500/30 p-3 rounded-xl text-amber-100 text-xs font-black uppercase tracking-widest hover:bg-amber-500 hover:text-black transition-all shadow-lg"
        >
          {cameraMode === '1st' ? '3rd Person' : '1st Person'}
        </button>
        
        {/* Zoom Controls */}
        <div className="flex gap-2">
          <button
            onClick={() => setZoom(prev => Math.max(5, prev - 2))}
            className="bg-black/60 backdrop-blur-md border border-amber-500/30 w-10 h-10 rounded-xl text-amber-100 font-black hover:bg-amber-500 hover:text-black transition-all shadow-lg"
          >
            +
          </button>
          <button
            onClick={() => setZoom(prev => Math.min(30, prev + 2))}
            className="bg-black/60 backdrop-blur-md border border-amber-500/30 w-10 h-10 rounded-xl text-amber-100 font-black hover:bg-amber-500 hover:text-black transition-all shadow-lg"
          >
            -
          </button>
        </div>
      </div>

      {/* Radar moved to top left, below HUD stats */}
      <div className="absolute top-48 left-4 z-50">
        <Radar playerPos={radarPos} fish={fish} worldSize={60} />
      </div>

      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none">
        <div className="relative">
          {/* Muzzle Flash */}
          {Date.now() - lastShotTime < 50 && (
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-20 h-20 bg-amber-500/20 rounded-full blur-xl animate-pulse" />
          )}

          <div className={`w-10 h-10 border-2 rounded-full transition-colors duration-100 ${Date.now() - lastHitTime < 100 ? 'border-red-500 scale-110' : 'border-white/20'}`} />
          <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full shadow-[0_0_8px_rgba(245,158,11,0.8)] transition-colors duration-100 ${Date.now() - lastHitTime < 100 ? 'bg-red-500' : 'bg-amber-500'}`} />
          
          {/* Hit Markers */}
          {Date.now() - lastHitTime < 100 && (
            <>
              <div className="absolute -top-4 -left-4 w-3 h-[2px] bg-red-500 rotate-45" />
              <div className="absolute -top-4 -right-4 w-3 h-[2px] bg-red-500 -rotate-45" />
              <div className="absolute -bottom-4 -left-4 w-3 h-[2px] bg-red-500 -rotate-45" />
              <div className="absolute -bottom-4 -right-4 w-3 h-[2px] bg-red-500 rotate-45" />
            </>
          )}

          <div className="absolute -top-2 left-1/2 -translate-x-1/2 w-[2px] h-3 bg-white/40" />
          <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-[2px] h-3 bg-white/40" />
          <div className="absolute -left-2 top-1/2 -translate-y-1/2 h-[2px] w-3 bg-white/40" />
          <div className="absolute -right-2 top-1/2 -translate-y-1/2 h-[2px] w-3 bg-white/40" />
        </div>
      </div>
    </div>
  );
};
