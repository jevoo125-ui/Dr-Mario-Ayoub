import React, { useId } from 'react';

interface BrandLogoProps {
  className?: string;
  size?: number;
  sizeClassName?: string;
  showText?: boolean;
  lang?: 'en' | 'ar';
  textVariant?: 'light' | 'dark';
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  className = '',
  size = 42,
  sizeClassName,
  showText = false,
  lang = 'en',
  textVariant = 'light',
}) => {
  const uid = useId().replace(/:/g, '');
  const gradTooth = `ma-tooth-grad-${uid}`;
  const gradMonogram = `ma-mono-grad-${uid}`;

  return (
    <div className={`inline-flex items-center gap-1.5 sm:gap-3 ${className}`}>
      {/* Transparent Vector Tracing of the Official Gold Tooth + MA Calligraphy Emblem */}
      <div
        className={`relative shrink-0 inline-flex items-center justify-center ${sizeClassName || ''}`}
        style={sizeClassName ? undefined : { height: size }}
      >
        <svg
          viewBox="0 0 210 124"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-full w-auto block overflow-visible drop-shadow-[0_2px_8px_rgba(212,175,55,0.28)]"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={gradTooth} x1="44" y1="18" x2="162" y2="116" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#c9982c" />
              <stop offset="28%" stopColor="#fae8b4" />
              <stop offset="52%" stopColor="#d4af37" />
              <stop offset="78%" stopColor="#f6df96" />
              <stop offset="100%" stopColor="#b8891f" />
            </linearGradient>
            <linearGradient id={gradMonogram} x1="10" y1="45" x2="198" y2="98" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#c9982c" />
              <stop offset="22%" stopColor="#fae8b4" />
              <stop offset="48%" stopColor="#d4af37" />
              <stop offset="76%" stopColor="#f8e3a0" />
              <stop offset="100%" stopColor="#bf9024" />
            </linearGradient>
          </defs>

          {/* Left Crown, Gap for Entry Tail, and Twin Root Silhouette */}
          <path
            d="M116 38 C100 39 87 26 73 21 C54 15 41 30 47 52 C49 58 51 63 52 67"
            stroke={`url(#${gradTooth})`}
            strokeWidth="4.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M55 76 C58 93 68 115 81 115 C92 115 97 96 106 96 C115 96 119 115 130 115 C137 115 142 108 145 99"
            stroke={`url(#${gradTooth})`}
            strokeWidth="4.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Right Overlapping Crown & Side Wall Contour */}
          <path
            d="M104 31 C119 33 128 21 141 21 C158 21 163 38 157 58 C154 67 151 77 149 86"
            stroke={`url(#${gradTooth})`}
            strokeWidth="4.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Flowing Left Swirl into 3-Stem Calligraphic M + A Monogram & Right Exit Tail */}
          <path
            d="M10 80 C22 68 38 72 53 68 C61 65 66 56 70 52 C71 60 69 78 67 88 C71 71 78 52 84 51 C86 58 83 78 81 88 C86 70 95 50 101 49 C103 57 99 77 97 88 C96 93 100 94 104 88 C112 73 123 48 128 45 C131 44 132 48 131 56 C130 68 129 81 129 89 C129 98 137 100 150 96 C164 91 182 97 197 87"
            stroke={`url(#${gradMonogram})`}
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Delicate Curved Crossbar of 'A' */}
          <path
            d="M108 73 C117 70 128 71 136 74"
            stroke={`url(#${gradMonogram})`}
            strokeWidth="3.2"
            strokeLinecap="round"
          />
        </svg>
      </div>

      {showText && (
        <div className="flex flex-col text-start">
          <span
            className={`${
              lang === 'ar'
                ? 'font-arabic leading-[1.4] pt-0.5 tracking-normal'
                : 'font-serif leading-tight tracking-wider'
            } text-lg sm:text-xl font-bold ${
              textVariant === 'dark' ? 'text-[#142319]' : 'text-[#fae8b4]'
            }`}
          >
            {lang === 'ar' ? 'عيادة الدكتور ماريو ايوب' : 'DR. MARIO AYOUB CLINIC'}
          </span>
          <span
            className={`text-[10px] tracking-[0.2em] uppercase font-sans ${
              textVariant === 'dark' ? 'text-[#937015] font-semibold' : 'text-[#d4af37]/90'
            }`}
          >
            {lang === 'ar' ? 'رعاية متكاملة لجميع خدمات الأسنان' : 'Luxury Dental Clinic'}
          </span>
        </div>
      )}
    </div>
  );
};
