import React from 'react';
import { PlayerState, Weapon } from '../types';
import { getXpForLevel, WEAPONS } from '../constants';
import { Trophy, Coins, Sword, Anchor } from 'lucide-react';
import { motion } from 'motion/react';

interface HUDProps {
  player: PlayerState;
  nearestFishDistance?: number;
}

export const HUD: React.FC<HUDProps> = ({ player, nearestFishDistance }) => {
  const nextLevelXp = getXpForLevel(player.level);
  const currentLevelXp = getXpForLevel(player.level - 1 || 0);
  const progress = ((player.xp - currentLevelXp) / (nextLevelXp - currentLevelXp)) * 100;
  const currentWeapon = WEAPONS.find(w => w.id === player.weaponId);

  return (
    <div className="fixed top-0 left-0 right-0 p-4 flex flex-col gap-2 z-10 pointer-events-none">
      <div className="flex justify-between items-start">
        {/* Player Stats */}
        <div className="flex flex-col gap-2 pointer-events-auto">
          <motion.div 
            initial={{ x: -20, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            className="bg-black/60 backdrop-blur-md border border-amber-500/30 p-3 rounded-xl flex items-center gap-4 text-amber-100"
          >
            <div className="bg-amber-500/20 p-2 rounded-lg">
              <Anchor className="w-6 h-6 text-amber-500" />
            </div>
            <div>
              <div className="text-xs uppercase tracking-widest opacity-60 font-bold">Pirate Level</div>
              <div className="text-2xl font-black">{player.level}</div>
              <div className="text-[10px] text-amber-500/60 font-mono">
                FISH CAUGHT: {player.fishCaught} 
                {player.fishCaught < 800 && ` / 800`}
              </div>
            </div>
          </motion.div>

          <div className="w-64 bg-black/40 h-2 rounded-full overflow-hidden border border-white/10">
            <motion.div 
              className="h-full bg-amber-500"
              initial={{ width: 0 }}
              animate={{ width: `${Math.min(100, progress)}%` }}
            />
          </div>
          <div className="text-[10px] text-amber-200/60 uppercase font-mono">
            XP: {player.xp} / {nextLevelXp}
          </div>

          {nearestFishDistance !== undefined && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="mt-2 bg-black/40 border border-amber-500/20 px-3 py-1 rounded-full text-[10px] text-amber-500 font-mono uppercase tracking-widest"
            >
              Nearest Prey: {Math.round(nearestFishDistance)}m
            </motion.div>
          )}
        </div>

        {/* Currency & Weapon */}
        <div className="flex flex-col gap-2 items-end pointer-events-auto">
          <motion.div 
            initial={{ x: 20, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            className="bg-black/60 backdrop-blur-md border border-yellow-500/30 p-3 rounded-xl flex items-center gap-4 text-yellow-100"
          >
            <div>
              <div className="text-xs uppercase tracking-widest opacity-60 font-bold text-right">Gold Doubloons</div>
              <div className="text-2xl font-black text-right">{player.gold}</div>
            </div>
            <div className="bg-yellow-500/20 p-2 rounded-lg">
              <Coins className="w-6 h-6 text-yellow-500" />
            </div>
          </motion.div>

          <motion.div 
            initial={{ x: 20, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ delay: 0.1 }}
            className="bg-black/60 backdrop-blur-md border border-blue-500/30 p-3 rounded-xl flex items-center gap-4 text-blue-100"
          >
            <div>
              <div className="text-xs uppercase tracking-widest opacity-60 font-bold text-right">Current Weapon</div>
              <div className="text-lg font-bold text-right">{currentWeapon?.name}</div>
              <div className="text-[10px] text-blue-300/60 text-right uppercase">DMG: {currentWeapon?.damage}</div>
            </div>
            <div className="bg-blue-500/20 p-2 rounded-lg">
              <Sword className="w-6 h-6 text-blue-500" />
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
};
