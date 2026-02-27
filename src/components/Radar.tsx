import React from 'react';
import { ActiveFish, PlayerState } from '../types';
import { FISH_CONFIGS } from '../constants';

interface RadarProps {
  playerPos: { x: number; z: number };
  fish: ActiveFish[];
  worldSize: number;
}

export const Radar: React.FC<RadarProps> = ({ playerPos, fish, worldSize }) => {
  const radarSize = 150;
  const scale = radarSize / (worldSize * 2.5);

  return (
    <div 
      className="relative bg-black/80 backdrop-blur-xl border-2 border-amber-500/50 rounded-full overflow-hidden shadow-[0_0_30px_rgba(0,0,0,0.5)]"
      style={{ width: radarSize, height: radarSize }}
    >
      {/* Compass Directions */}
      <div className="absolute top-1 left-1/2 -translate-x-1/2 text-[10px] font-black text-amber-500/80">N</div>
      <div className="absolute bottom-1 left-1/2 -translate-x-1/2 text-[10px] font-black text-amber-500/80">S</div>
      <div className="absolute left-1 top-1/2 -translate-y-1/2 text-[10px] font-black text-amber-500/80">W</div>
      <div className="absolute right-1 top-1/2 -translate-y-1/2 text-[10px] font-black text-amber-500/80">E</div>

      {/* Radar Grid Lines */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="w-full h-[1px] bg-amber-500/10" />
        <div className="h-full w-[1px] bg-amber-500/10" />
        <div className="absolute inset-0 border border-amber-500/10 rounded-full" />
        <div className="absolute inset-[25%] border border-amber-500/10 rounded-full" />
        <div className="absolute inset-[50%] border border-amber-500/10 rounded-full" />
      </div>

      {/* Radar Sweep Effect */}
      <div className="absolute inset-0 bg-[conic-gradient(from_0deg,transparent_0%,rgba(245,158,11,0.1)_50%,transparent_100%)] animate-[spin_4s_linear_infinite]" />

      {/* Fish Dots */}
      {fish.map((f) => {
        const dx = (f.x - playerPos.x) * scale;
        const dz = (f.z - playerPos.z) * scale;
        
        // Clamp to radar circle
        const dist = Math.sqrt(dx * dx + dz * dz);
        if (dist > radarSize / 2 - 5) return null;

        const config = FISH_CONFIGS[f.type];

        return (
          <div
            key={f.id}
            className="absolute w-2.5 h-2.5 rounded-full shadow-[0_0_8px_rgba(255,255,255,0.8)] transition-all duration-300 z-20"
            style={{
              left: radarSize / 2 + dx - 5,
              top: radarSize / 2 + dz - 5,
              backgroundColor: config.color,
              opacity: f.state === 'fleeing' ? 0.6 : 1,
              transform: f.state === 'fleeing' ? 'scale(0.8)' : 'scale(1.2)',
              border: '1px solid white'
            }}
          >
            {f.state === 'approaching' && (
              <div className="absolute inset-0 animate-ping bg-white rounded-full opacity-30" />
            )}
          </div>
        );
      })}

      {/* Player Dot (Center) */}
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-2 h-2 bg-white rounded-full shadow-[0_0_8px_white] z-10">
        <div className="absolute inset-0 animate-ping bg-white rounded-full opacity-50" />
      </div>

      {/* Labels */}
      <div className="absolute bottom-1 left-1/2 -translate-x-1/2 text-[8px] font-black text-amber-500/50 uppercase tracking-tighter">
        Sonar Active
      </div>
    </div>
  );
};
