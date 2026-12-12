import React, { useEffect, useState } from 'react';

interface ClickSparkle {
  id: number;
  x: number;
  y: number;
  sparks: {
    dx: number;
    dy: number;
    size: number;
    color: string;
  }[];
}

export const ClickMotionEffects: React.FC = () => {
  const [clickBursts, setClickBursts] = useState<ClickSparkle[]>([]);

  useEffect(() => {
    let idCounter = 0;

    const handleClick = (e: MouseEvent) => {
      // Create a luxury gold sparkle burst at click coordinates
      const count = 8;
      const goldColors = ['#fae8b4', '#d4af37', '#ffd700', '#f5d77f', '#ffffff'];

      const sparks = Array.from({ length: count }, () => {
        const angle = Math.random() * Math.PI * 2;
        const velocity = 25 + Math.random() * 45;
        return {
          dx: Math.cos(angle) * velocity,
          dy: Math.sin(angle) * velocity,
          size: 2.5 + Math.random() * 3,
          color: goldColors[Math.floor(Math.random() * goldColors.length)],
        };
      });

      const burstId = ++idCounter;
      const newBurst: ClickSparkle = {
        id: burstId,
        x: e.clientX,
        y: e.clientY,
        sparks,
      };

      setClickBursts((prev) => [...prev.slice(-6), newBurst]);

      // Remove after animation completes
      setTimeout(() => {
        setClickBursts((prev) => prev.filter((b) => b.id !== burstId));
      }, 700);
    };

    window.addEventListener('click', handleClick, { passive: true });
    return () => window.removeEventListener('click', handleClick);
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden" aria-hidden="true">
      {clickBursts.map((burst) => (
        <div
          key={burst.id}
          className="absolute"
          style={{ left: burst.x, top: burst.y }}
        >
          {/* Expanding golden shockwave ring */}
          <div className="absolute -translate-x-1/2 -translate-y-1/2 w-3 h-3 rounded-full border border-[#d4af37] animate-ping opacity-75" />

          {/* Individual gold sparkling flecks radiating outward */}
          {burst.sparks.map((spark, idx) => (
            <div
              key={idx}
              className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full shadow-[0_0_8px_rgba(212,175,55,0.8)] transition-all duration-700 ease-out"
              style={{
                width: spark.size,
                height: spark.size,
                backgroundColor: spark.color,
                transform: `translate(${spark.dx}px, ${spark.dy}px) scale(0)`,
                opacity: 0,
                animation: 'sparkleFade 0.7s cubic-bezier(0.16, 1, 0.3, 1) forwards',
              }}
            />
          ))}
        </div>
      ))}

      <style>{`
        @keyframes sparkleFade {
          0% {
            transform: translate(0, 0) scale(1.5);
            opacity: 1;
          }
          100% {
            opacity: 0;
            transform: translate(var(--tw-translate-x, 0), var(--tw-translate-y, 0)) scale(0);
          }
        }
      `}</style>
    </div>
  );
};
