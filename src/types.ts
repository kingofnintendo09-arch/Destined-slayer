export enum FishType {
  CLOWN = 'CLOWN',
  SMALL = 'SMALL',
  DOLPHIN = 'DOLPHIN',
  SHARK = 'SHARK',
  WHALE = 'WHALE',
  MOBY_DICK = 'MOBY_DICK',
  NESSIE = 'NESSIE',
  KRAKEN = 'KRAKEN',
}

export interface FishConfig {
  type: FishType;
  name: string;
  hp: number;
  xp: number;
  gold: number;
  minLevel: number;
  speed: number;
  size: number;
  color: string;
}

export interface Weapon {
  id: string;
  name: string;
  damage: number;
  cost: number;
  minLevel: number;
  description: string;
}

export interface PlayerState {
  level: number;
  xp: number;
  gold: number;
  weaponId: string;
  fishCaught: number;
}

export interface ActiveFish {
  id: string;
  type: FishType;
  x: number;
  y: number;
  z: number;
  hp: number;
  maxHp: number;
  rotation: [number, number, number];
  speed: number;
  targetX: number;
  targetY: number;
  targetZ: number;
  state: 'approaching' | 'fleeing';
  lastHitTime: number;
}
