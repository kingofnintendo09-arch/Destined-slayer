import React, { useState, useEffect, useCallback } from 'react';
import { Game3D } from './components/Game3D';
import { Shop } from './components/Shop';
import { PlayerState, ActiveFish, Weapon } from './types';
import { FISH_CONFIGS, getXpForLevel, WEAPONS } from './constants';
import { motion, AnimatePresence } from 'motion/react';
import confetti from 'canvas-confetti';
import { Skull, Waves, Sword, MousePointer2 } from 'lucide-react';

export default function App() {
  const [player, setPlayer] = useState<PlayerState>({
    level: 1,
    xp: 0,
    gold: 0,
    weaponId: 'harpoon_rusty',
    fishCaught: 0,
  });

  const [gameStarted, setGameStarted] = useState(false);
  const [levelUp, setLevelUp] = useState(false);

  const currentWeapon = WEAPONS.find(w => w.id === player.weaponId)!;

  const handleFishKill = useCallback((fish: ActiveFish) => {
    const config = FISH_CONFIGS[fish.type];
    
    setPlayer(prev => {
      const newXp = prev.xp + config.xp;
      const newGold = prev.gold + config.gold;
      let newLevel = prev.level;
      
      // Check for level up
      while (newXp >= getXpForLevel(newLevel) && newLevel < 100) {
        newLevel++;
        setLevelUp(true);
        confetti({
          particleCount: 150,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#f59e0b', '#fbbf24', '#ffffff']
        });
      }

      return {
        ...prev,
        xp: newXp,
        gold: newGold,
        level: newLevel,
        fishCaught: prev.fishCaught + 1,
      };
    });
  }, []);

  const handleFishHit = useCallback((fish: ActiveFish, damage: number) => {
    // Visual feedback could be added here
  }, []);

  const handleBuyWeapon = (weapon: Weapon) => {
    if (player.gold >= weapon.cost && player.level >= weapon.minLevel) {
      setPlayer(prev => ({
        ...prev,
        gold: prev.gold - weapon.cost,
        weaponId: weapon.id,
      }));
    }
  };

  useEffect(() => {
    if (levelUp) {
      const timer = setTimeout(() => setLevelUp(false), 3000);
      return () => clearTimeout(timer);
    }
  }, [levelUp]);

  if (!gameStarted) {
    return (
      <div className="h-screen w-screen bg-[#0a192f] flex items-center justify-center p-6 relative overflow-hidden">
        {/* Background Waves */}
        <div className="absolute inset-0 opacity-20">
          <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_50%_50%,#1e3a8a_0%,transparent_100%)]" />
        </div>

        <motion.div 
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="max-w-xl w-full text-center z-10"
        >
          <div className="flex justify-center mb-6">
            <div className="bg-amber-500 p-6 rounded-full shadow-[0_0_50px_rgba(245,158,11,0.3)]">
              <Skull className="w-16 h-16 text-black" />
            </div>
          </div>
          
          <h1 className="text-6xl font-black text-amber-100 mb-4 italic tracking-tighter uppercase">
            Pirate's Bounty 3D
          </h1>
          <p className="text-amber-200/60 mb-8 font-medium leading-relaxed">
            Experience the hunt in full 3D. Use the joystick to navigate the waters, 
            aim with your mouse, and click to strike your prey.
          </p>

          <div className="grid grid-cols-3 gap-4 mb-10">
            <div className="bg-white/5 border border-white/10 p-4 rounded-2xl">
              <div className="text-amber-500 font-black text-xl">3D</div>
              <div className="text-[10px] uppercase tracking-widest opacity-50">World</div>
            </div>
            <div className="bg-white/5 border border-white/10 p-4 rounded-2xl">
              <div className="text-amber-500 font-black text-xl">JOYSTICK</div>
              <div className="text-[10px] uppercase tracking-widest opacity-50">Controls</div>
            </div>
            <div className="bg-white/5 border border-white/10 p-4 rounded-2xl">
              <div className="text-amber-500 font-black text-xl">REALISTIC</div>
              <div className="text-[10px] uppercase tracking-widest opacity-50">Fish</div>
            </div>
          </div>

          <button
            onClick={() => setGameStarted(true)}
            className="group relative px-12 py-4 bg-amber-500 text-black font-black text-xl uppercase tracking-widest rounded-full hover:bg-amber-400 transition-all hover:scale-105 active:scale-95 shadow-[0_10px_30px_rgba(245,158,11,0.4)]"
          >
            Set Sail
            <Waves className="absolute -right-8 top-1/2 -translate-y-1/2 w-6 h-6 text-amber-500 opacity-0 group-hover:opacity-100 transition-all group-hover:-right-12" />
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="h-screen w-screen bg-[#0a192f] flex flex-col overflow-hidden select-none">
      {/* Game Area */}
      <div className="flex-1 relative">
        <Game3D 
          player={player} 
          onFishKill={handleFishKill} 
          onFishHit={handleFishHit}
          damage={currentWeapon.damage}
        />
        
        <AnimatePresence>
          {levelUp && (
            <motion.div
              initial={{ scale: 0.5, opacity: 0, y: 50 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 1.5, opacity: 0, y: -50 }}
              className="absolute inset-0 flex items-center justify-center pointer-events-none z-50"
            >
              <div className="bg-amber-500 text-black px-12 py-6 rounded-3xl shadow-[0_0_100px_rgba(245,158,11,0.5)] border-4 border-white">
                <div className="text-sm uppercase font-black tracking-[0.3em] mb-1">Level Up!</div>
                <div className="text-7xl font-black italic tracking-tighter">LEVEL {player.level}</div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Instructions */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-4 pointer-events-none">
          <div className="bg-black/40 backdrop-blur-sm px-4 py-2 rounded-full border border-white/10 text-[10px] text-white/40 uppercase tracking-widest font-bold flex items-center gap-2">
            <MousePointer2 className="w-3 h-3" /> Click to Lock Camera & Aim
          </div>
          <div className="bg-black/40 backdrop-blur-sm px-4 py-2 rounded-full border border-white/10 text-[10px] text-white/40 uppercase tracking-widest font-bold">
            Joystick to move • Click fish to hunt
          </div>
        </div>
      </div>

      {/* Shop Area */}
      <Shop player={player} onBuy={handleBuyWeapon} />
    </div>
  );
}
