import React from 'react';
import { PlayerState, Weapon } from '../types';
import { WEAPONS } from '../constants';
import { ShoppingCart, Lock, Check, Sword } from 'lucide-react';
import { motion } from 'motion/react';

interface ShopProps {
  player: PlayerState;
  onBuy: (weapon: Weapon) => void;
}

export const Shop: React.FC<ShopProps> = ({ player, onBuy }) => {
  return (
    <div className="bg-stone-900/90 backdrop-blur-xl border-t border-amber-900/50 p-6 h-[250px] overflow-y-auto">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center gap-2 mb-4">
          <ShoppingCart className="w-5 h-5 text-amber-500" />
          <h2 className="text-amber-100 font-black uppercase tracking-tighter text-xl italic">Pirate's Armory</h2>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
          {WEAPONS.map((weapon) => {
            const isOwned = player.weaponId === weapon.id;
            const canAfford = player.gold >= weapon.cost;
            const levelMet = player.level >= weapon.minLevel;
            const isLocked = !levelMet;

            return (
              <motion.div
                key={weapon.id}
                whileHover={!isLocked && !isOwned ? { scale: 1.02 } : {}}
                className={`relative p-4 rounded-xl border transition-all ${
                  isOwned 
                    ? 'bg-amber-500/20 border-amber-500' 
                    : isLocked 
                    ? 'bg-black/40 border-white/5 opacity-50' 
                    : 'bg-white/5 border-white/10 hover:border-amber-500/50'
                }`}
              >
                <div className="flex justify-between items-start mb-2">
                  <div className="bg-white/10 p-2 rounded-lg">
                    <Sword className={`w-5 h-5 ${isOwned ? 'text-amber-500' : 'text-white/60'}`} />
                  </div>
                  {isOwned ? (
                    <span className="text-[10px] bg-amber-500 text-black font-black px-2 py-0.5 rounded uppercase">Equipped</span>
                  ) : isLocked ? (
                    <div className="flex items-center gap-1 text-[10px] text-red-400 font-bold uppercase">
                      <Lock className="w-3 h-3" /> Lvl {weapon.minLevel}
                    </div>
                  ) : (
                    <span className="text-sm font-black text-yellow-500">{weapon.cost} G</span>
                  )}
                </div>

                <h3 className="font-bold text-amber-100 mb-1">{weapon.name}</h3>
                <p className="text-[10px] text-white/40 leading-tight mb-3">{weapon.description}</p>
                
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono text-amber-500/80">DMG: {weapon.damage}</span>
                  {!isOwned && !isLocked && (
                    <button
                      onClick={() => onBuy(weapon)}
                      disabled={!canAfford}
                      className={`px-3 py-1 rounded-lg text-xs font-black uppercase transition-colors ${
                        canAfford 
                          ? 'bg-amber-500 text-black hover:bg-amber-400' 
                          : 'bg-white/5 text-white/20 cursor-not-allowed'
                      }`}
                    >
                      Buy
                    </button>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
