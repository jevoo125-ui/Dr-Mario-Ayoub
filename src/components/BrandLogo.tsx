import React from 'react';

interface BrandLogoProps {
  className?: string;
  size?: number;
  showText?: boolean;
  lang?: 'en' | 'ar';
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  className = '',
  size = 40,
  showText = false,
  lang = 'en',
}) => {
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      {/* Precision Gold Tooth with MA Signature Calligraphy */}
      <div
        className="relative shrink-0 flex items-center justify-center"
        style={{ width: size, height: size }}
      >
        <svg
          viewBox="0 0 100 100"
          className="w-full h-full text-[#d4af37] drop-shadow-[0_2px_8px_rgba(212,175,55,0.35)]"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id="goldSheen" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fae8b4" />
              <stop offset="50%" stopColor="#d4af37" />
              <stop offset="100%" stopColor="#aa8215" />
            </linearGradient>
          </defs>

          {/* Tooth Outline matching Dr. Mario's Clinic Emblem */}
          <path
            d="M 28,32 
               C 22,18 36,12 45,20 
               C 48,22 52,22 55,20 
               C 64,12 78,18 72,32 
               C 68,42 74,62 66,84 
               C 62,92 56,90 53,74 
               C 51,68 49,68 47,74 
               C 44,90 38,92 34,84 
               C 26,62 32,42 28,32 Z"
            stroke="url(#goldSheen)"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Calligraphic 'MA' Monogram in Center */}
          {/* Letter M */}
          <path
            d="M 36,54 
               C 37,42 38,36 40,36 
               C 42,36 45,46 47,52 
               C 49,46 51,36 53,36 
               C 54,36 56,44 57,54"
            stroke="url(#goldSheen)"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Letter A with loop */}
          <path
            d="M 58,48 
               C 58,41 63,38 67,42 
               C 71,46 70,55 65,55 
               C 61,55 58,52 58,47 
               C 58,41 62,37 66,37 
               L 67,54 
               C 67,55 69,56 71,55"
            stroke="url(#goldSheen)"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Elegant Horizontal Flow Lines */}
          <path
            d="M 10,48 C 18,48 20,44 26,44"
            stroke="url(#goldSheen)"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M 74,44 C 80,44 82,48 90,48"
            stroke="url(#goldSheen)"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="91" cy="48" r="1.5" fill="url(#goldSheen)" />
        </svg>
      </div>

      {showText && (
        <div className="flex flex-col text-left">
          <span className="font-serif text-lg tracking-wider text-[#fae8b4] font-semibold leading-tight">
            {lang === 'ar' ? 'عيادة د. ماريو أيوب' : 'DR. MARIO AYOUB'}
          </span>
          <span className="text-[10px] tracking-[0.2em] text-[#d4af37]/80 uppercase font-sans">
            {lang === 'ar' ? 'رعاية متكاملة لجميع خدمات الأسنان' : 'Luxury Dental Clinic'}
          </span>
        </div>
      )}
    </div>
  );
};
