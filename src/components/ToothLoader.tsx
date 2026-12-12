import React, { useState, useEffect } from 'react';
import { Language } from '../types';

interface ToothLoaderProps {
  lang?: Language;
  fullScreen?: boolean;
  compact?: boolean;
}

const FUNNY_MESSAGES_AR = [
  'بنغسل الضرس بالفرشة والمعجون... لحظة وهنبتسم!',
  'الضرس ده بيتأكد إن لمعانه ذهب قبل ما يطلعلك ✨',
  'بنشيل آخر حتة كوكيز من بين السنان... ثواني!',
  'د. ماريو بيظبط كرسي العيادة على مقاس راحتك 😁',
];

const FUNNY_MESSAGES_EN = [
  'Brushing the pixels minty fresh... almost smiling!',
  'This tooth is checking its golden shine before saying hi ✨',
  'Flossing out the slow internet crumbs... hang tight!',
  'Dr. Mario is fluffing the comfy dental chair 😁',
];

export const ToothLoader: React.FC<ToothLoaderProps> = ({
  lang = 'ar',
  fullScreen = false,
  compact = false,
}) => {
  const isAr = lang === 'ar';
  const messages = isAr ? FUNNY_MESSAGES_AR : FUNNY_MESSAGES_EN;
  const [msgIndex, setMsgIndex] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setMsgIndex((prev) => (prev + 1) % messages.length);
    }, 1800);
    return () => window.clearInterval(id);
  }, [messages.length]);

  const wrapperClass = fullScreen
    ? 'fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0b140e]/95 backdrop-blur-md p-6 text-center'
    : compact
    ? 'w-full py-10 flex flex-col items-center justify-center text-center'
    : 'fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/80 backdrop-blur-md p-6 text-center';

  return (
    <div className={wrapperClass} role="status" aria-live="polite">
      <div className="relative flex flex-col items-center">
        {/* Soft gold glow behind the dancing tooth */}
        <div
          className="absolute -inset-4 rounded-full bg-[#d4af37]/15 blur-2xl animate-pulse pointer-events-none"
          aria-hidden="true"
        />

        {/* Cute Funny Animated Tooth Character with Mini Toothbrush & Mint Bubbles */}
        <div className={compact ? 'w-20 h-20 relative' : 'w-28 h-28 relative'}>
          <svg
            viewBox="0 0 140 140"
            className="w-full h-full overflow-visible drop-shadow-[0_10px_22px_rgba(212,175,55,0.28)]"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Shadow on the floor squashing/stretching */}
            <ellipse
              cx="70"
              cy="126"
              rx="26"
              ry="5"
              fill="#000000"
              fillOpacity="0.45"
              className="origin-center animate-[pulse_0.9s_ease-in-out_infinite]"
            />

            {/* Floating minty foam bubbles */}
            <circle cx="24" cy="40" r="4.5" fill="#7ce8c8" fillOpacity="0.85" className="animate-bounce" />
            <circle
              cx="116"
              cy="34"
              r="3.5"
              fill="#fae8b4"
              fillOpacity="0.9"
              className="animate-[ping_1.5s_ease-in-out_infinite]"
            />
            <circle cx="110" cy="58" r="2.5" fill="#7ce8c8" fillOpacity="0.75" className="animate-pulse" />

            {/* Happy bouncing tooth group */}
            <g className="origin-[70px_90px] animate-[bounce_0.95s_ease-in-out_infinite]">
              {/* Tiny golden crown tilt on top */}
              <path
                d="M57 22 L62 12 L70 18 L78 12 L83 22 Z"
                fill="#d4af37"
                stroke="#fae8b4"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />

              {/* Glossy Tooth Body */}
              <path
                d="M42 42 C36 27 53 20 64 28 C68 31 72 31 76 28 C87 20 104 27 98 42 C93 54 99 76 90 104 C86 114 78 111 74 93 C72 86 68 86 66 93 C62 111 54 114 50 104 C41 76 47 54 42 42 Z"
                fill="url(#toothFill)"
                stroke="#d4af37"
                strokeWidth="3.2"
                strokeLinejoin="round"
              />

              {/* Shine highlight on cheek */}
              <path
                d="M49 41 C48 48 49 55 51 60"
                stroke="#ffffff"
                strokeWidth="3"
                strokeLinecap="round"
                strokeOpacity="0.75"
              />

              {/* Rosy cheeks */}
              <ellipse cx="53" cy="63" rx="5" ry="3" fill="#ff9e9e" fillOpacity="0.6" />
              <ellipse cx="87" cy="63" rx="5" ry="3" fill="#ff9e9e" fillOpacity="0.6" />

              {/* Expressive Cartoon Eyes */}
              <circle cx="58" cy="54" r="4.2" fill="#102014" />
              <circle cx="82" cy="54" r="4.2" fill="#102014" />
              <circle cx="59.3" cy="52.6" r="1.4" fill="#ffffff" />
              <circle cx="83.3" cy="52.6" r="1.4" fill="#ffffff" />

              {/* Cheeky Big Grin */}
              <path
                d="M61 65 Q70 74 79 65"
                stroke="#102014"
                strokeWidth="3"
                strokeLinecap="round"
                fill="none"
              />
              {/* Tiny tongue */}
              <path d="M66 69 Q70 73 74 69 Z" fill="#f47272" />
            </g>

            {/* Animated Toothbrush scrubbing left-right */}
            <g className="animate-[pulse_0.6s_ease-in-out_infinite]">
              <rect x="86" y="75" width="44" height="6" rx="3" fill="#d4af37" transform="rotate(-14 86 75)" />
              <rect x="82" y="71" width="14" height="8" rx="2" fill="#7ce8c8" transform="rotate(-14 82 71)" />
            </g>

            <defs>
              <linearGradient id="toothFill" x1="40" y1="22" x2="100" y2="112" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="70%" stopColor="#f5f1e4" />
                <stop offset="100%" stopColor="#e8dec0" />
              </linearGradient>
            </defs>
          </svg>
        </div>

        {/* Funny Bilingual Status Caption */}
        <p className="mt-3 text-xs sm:text-sm font-semibold text-[#fae8b4] tracking-wide max-w-xs leading-relaxed">
          {messages[msgIndex]}
        </p>
        <div className="mt-2 flex items-center gap-1.5" aria-hidden="true">
          <span className="w-1.5 h-1.5 rounded-full bg-[#d4af37] animate-bounce" />
          <span
            className="w-1.5 h-1.5 rounded-full bg-[#d4af37] animate-bounce"
            style={{ animationDelay: '0.15s' }}
          />
          <span
            className="w-1.5 h-1.5 rounded-full bg-[#d4af37] animate-bounce"
            style={{ animationDelay: '0.3s' }}
          />
        </div>
      </div>
    </div>
  );
};
