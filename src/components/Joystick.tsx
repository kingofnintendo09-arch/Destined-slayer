import React, { useEffect, useRef } from 'react';
import nipplejs from 'nipplejs';

interface JoystickProps {
  onMove: (data: { vector: { x: number; y: number }; distance: number }) => void;
  onEnd: () => void;
  side: 'left' | 'right';
  label?: string;
}

export const Joystick: React.FC<JoystickProps> = React.memo(({ onMove, onEnd, side, label }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const onMoveRef = useRef(onMove);
  const onEndRef = useRef(onEnd);

  useEffect(() => {
    onMoveRef.current = onMove;
    onEndRef.current = onEnd;
  }, [onMove, onEnd]);

  useEffect(() => {
    if (!containerRef.current) return;

    const manager = nipplejs.create({
      zone: containerRef.current,
      mode: 'static',
      position: side === 'left' ? { left: '100px', bottom: '100px' } : { right: '100px', bottom: '100px' },
      color: side === 'left' ? 'white' : '#f59e0b',
      size: 120,
      threshold: 0.1,
      fadeTime: 0,
      multitouch: true,
    });

    manager.on('move', (evt, data) => {
      if (data.vector) {
        onMoveRef.current({
          vector: { x: data.vector.x, y: data.vector.y },
          distance: data.distance / 50, // Normalize to 0-1
        });
      }
    });

    manager.on('end', () => {
      onEndRef.current();
    });

    return () => {
      manager.destroy();
    };
  }, [side]);

  return (
    <div 
      ref={containerRef} 
      className={`fixed bottom-0 ${side === 'left' ? 'left-0' : 'right-0'} w-[200px] h-[200px] z-50 pointer-events-auto`}
      style={{ touchAction: 'none' }}
    >
      {/* Visual Guide for the joystick zone */}
      <div className={`absolute bottom-[40px] ${side === 'left' ? 'left-[40px]' : 'right-[40px]'} w-[120px] h-[120px] rounded-full border-2 border-white/5 bg-white/5 pointer-events-none`} />
      
      {label && (
        <div className={`absolute bottom-4 ${side === 'left' ? 'left-20' : 'right-20'} -translate-x-1/2 text-[10px] font-black text-white/30 uppercase tracking-widest pointer-events-none`}>
          {label}
        </div>
      )}
    </div>
  );
});
