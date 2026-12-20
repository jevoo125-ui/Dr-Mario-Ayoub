import React, { useState } from 'react';
import { Language } from '../types';
import { Sparkles, Check, ArrowRight, Eye } from 'lucide-react';

interface SmileShadeSimulatorProps {
  lang: Language;
  onSelectShadeForBooking: (shadeName: string) => void;
}

interface ShadeOption {
  code: string;
  name: string;
  nameAr: string;
  category: 'bleach' | 'natural';
  hex: string;
  gradient: string;
  vibe: string;
  vibeAr: string;
  recommendation: string;
  recommendationAr: string;
}

const SHADES: ShadeOption[] = [
  {
    code: 'BL1',
    name: 'Hollywood Ultra-Bright (BL1)',
    nameAr: 'هوليوود الترا برايت (BL1)',
    category: 'bleach',
    hex: '#ffffff',
    gradient: 'from-[#ffffff] via-[#fbfcfb] to-[#f0f4f0]',
    vibe: 'Dazzling, luminescent, high-impact cinema presence',
    vibeAr: 'بياض ناصع جداً، إشراقة سينمائية ملفتة للأنظار',
    recommendation: 'Popular for media professionals and prominent smile displays',
    recommendationAr: 'المفضل لنجوم الشاشة والشخصيات العامة',
  },
  {
    code: 'BL2',
    name: 'Natural Hollywood (BL2)',
    nameAr: 'هوليوود الطبيعي الراقي (BL2)',
    category: 'bleach',
    hex: '#fbfcf8',
    gradient: 'from-[#fdfefc] via-[#f7f9f5] to-[#ebf0e9]',
    vibe: 'Our #1 Most Requested Luxury Smile Shade',
    vibeAr: 'الدرجة الأكثر طلباً في عيادة د. ماريو',
    recommendation: 'Bright pearlescent tone with biological enamel depth and translucency',
    recommendationAr: 'بياض فخم متألق مع الحفاظ الكامل على الشفافية الطبيعية',
  },
  {
    code: 'BL3',
    name: 'Subtle Bleach (BL3)',
    nameAr: 'بليتش هادئ ناعم (BL3)',
    category: 'bleach',
    hex: '#f7f7f0',
    gradient: 'from-[#f9f9f4] via-[#f3f4ec] to-[#e4e6db]',
    vibe: 'Refined distinction without conspicuous brightness',
    vibeAr: 'إشراقة أنيقة بدون مبالغة',
    recommendation: 'Excellent for warm olive skin tones and subtle elegance',
    recommendationAr: 'مثالي للبشرة الحنطية والزيتونية الدافئة',
  },
  {
    code: 'A1',
    name: 'European Natural Ivory (A1)',
    nameAr: 'العاجي الأوروبي الطبيعي (A1)',
    category: 'natural',
    hex: '#f5f3e9',
    gradient: 'from-[#faf8f0] via-[#f0ede0] to-[#dfdac8]',
    vibe: 'Authentic youthful adult natural tooth shade',
    vibeAr: 'درجة الأسنان الطبيعية النقية للشخص البالغ',
    recommendation: 'Completely undetectable as cosmetic work; looks like genetics',
    recommendationAr: 'تبدو وكأنها أسنانك الطبيعية تماماً منذ الولادة',
  },
  {
    code: 'B1',
    name: 'Light Cream Amber (B1)',
    nameAr: 'العاجي الفاتح المتألق (B1)',
    category: 'natural',
    hex: '#f7f4ea',
    gradient: 'from-[#fbf8ef] via-[#f2ece0] to-[#e3d9c7]',
    vibe: 'Warm yellow undertone with bright reflective incisal edge',
    vibeAr: 'نقاء دافئ مع لمعة حافة القواطع الشفافة',
    recommendation: 'Harmonizes seamlessly with fair to medium complexions',
    recommendationAr: 'يتناغم بسلاسة مع درجات البشرة الفاتحة والمتوسطة',
  },
];

export const SmileShadeSimulator: React.FC<SmileShadeSimulatorProps> = ({
  lang,
  onSelectShadeForBooking,
}) => {
  const isAr = lang === 'ar';
  const [selectedShade, setSelectedShade] = useState<ShadeOption>(SHADES[1]); // default BL2
  const [finishType, setFinishType] = useState<'glaze' | 'micro' | 'satin'>('micro');

  return (
    <section className="py-16 md:py-28 bg-[#142319] relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mb-12">
          <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-[#d4af37] font-semibold mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isAr ? 'محاكي ألوان درجات الابتسامة' : 'DIGITAL SHADE EXPLORER'}</span>
          </div>
          <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl text-[#f3f7f4] leading-tight">
            {isAr ? 'اختر درجة البياض المناسبة لملامحك' : 'Discover Your Optimal Ceramic Shade'}
          </h2>
          <p className="text-xs sm:text-sm text-[#9eb6a3] mt-2">
            {isAr
              ? 'يقوم دكتور ماريو بمطابقة درجات الخزف السويسري مع لون عينيك وبشرتك لضمان التناسق التام'
              : 'Dr. Mario precisely balances ceramic hue, chroma, and light translucency to ensure your smile harmonizes with your eye sclera and facial undertones.'}
          </p>
        </div>

        {/* Shade Simulator Interactive Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left: Shade Swatch Picker (lg:col-span-7) */}
          <div className="lg:col-span-7 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {SHADES.map((shade) => {
                const isSelected = selectedShade.code === shade.code;
                return (
                  <button
                    key={shade.code}
                    onClick={() => setSelectedShade(shade)}
                    className={`p-4 rounded-xl text-left transition-all duration-200 border flex items-center justify-between ${
                      isSelected
                        ? 'bg-[#183321] border-[#d4af37] shadow-[0_0_15px_rgba(212,175,55,0.25)]'
                        : 'bg-[#1a2d20] border-[#d4af37]/20 hover:border-[#d4af37]/45'
                    }`}
                  >
                    <div className="flex items-center gap-3.5">
                      {/* Realistic Ceramic Tooth Swatch */}
                      <div
                        className={`w-9 h-11 rounded-t-sm rounded-b-md shadow-md border border-white/40 shrink-0 bg-gradient-to-b ${shade.gradient} relative overflow-hidden`}
                      >
                        <div className="absolute top-0.5 inset-x-0.5 h-2 bg-white/60 rounded-full blur-[0.5px]" />
                      </div>

                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-[#fae8b4] tabular-nums">
                            {shade.code}
                          </span>
                          <span className="text-xs font-semibold text-[#f5f8f5]">
                            {isAr ? shade.nameAr : shade.name}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#9eb6a3] mt-0.5">
                          {isAr ? shade.vibeAr : shade.vibe}
                        </p>
                      </div>
                    </div>

                    {isSelected && <Check className="w-4 h-4 text-[#d4af37] shrink-0 ml-2" />}
                  </button>
                );
              })}
            </div>

            {/* Surface Texture Finish Tabs */}
            <div className="p-3.5 sm:p-4 rounded-xl bg-[#1a2d20] border border-[#d4af37]/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <span className="text-[#dce8df] font-medium">
                {isAr ? 'مستوى لمعان المينا الخزفية:' : 'Ceramic Surface Micro-Texture:'}
              </span>
              <div className="flex items-center gap-1.5 p-1 bg-[#203828] rounded-lg overflow-x-auto scrollbar-none max-w-full">
                <button
                  onClick={() => setFinishType('glaze')}
                  className={`px-2.5 sm:px-3 py-1 rounded text-xs whitespace-nowrap shrink-0 transition-colors ${
                    finishType === 'glaze'
                      ? 'bg-[#1e3b26] text-[#fae8b4] font-semibold'
                      : 'text-[#9eb5a3] hover:text-[#f5f8f5]'
                  }`}
                >
                  {isAr ? 'عالي اللمعان (High Glaze)' : 'Mirror Glaze'}
                </button>
                <button
                  onClick={() => setFinishType('micro')}
                  className={`px-2.5 sm:px-3 py-1 rounded text-xs whitespace-nowrap shrink-0 transition-colors ${
                    finishType === 'micro'
                      ? 'bg-[#1e3b26] text-[#fae8b4] font-semibold'
                      : 'text-[#9eb5a3] hover:text-[#f5f8f5]'
                  }`}
                >
                  {isAr ? 'ميكرو طبيعي (Natural)' : 'Natural Micro'}
                </button>
                <button
                  onClick={() => setFinishType('satin')}
                  className={`px-2.5 sm:px-3 py-1 rounded text-xs whitespace-nowrap shrink-0 transition-colors ${
                    finishType === 'satin'
                      ? 'bg-[#1e3b26] text-[#fae8b4] font-semibold'
                      : 'text-[#9eb5a3] hover:text-[#f5f8f5]'
                  }`}
                >
                  {isAr ? 'مات ساتان (Satin)' : 'Satin Silk'}
                </button>
              </div>
            </div>
          </div>

          {/* Right: Realistic Smile Preview Rendering Card (lg:col-span-5) */}
          <div className="lg:col-span-5">
            <div className="p-6 sm:p-7 rounded-2xl bg-gradient-to-b from-[#203828] to-[#16261c] border border-[#d4af37]/30 shadow-[0_15px_40px_rgba(0,0,0,0.45)] text-center space-y-6">
              <div>
                <span className="text-xs uppercase tracking-widest text-[#d4af37] font-semibold">
                  {isAr ? 'المعاينة السريرية المباشرة' : 'DIGITAL SHADE PREVIEW'}
                </span>
                <h3 className="font-serif text-2xl text-[#f5f8f5] mt-1 font-semibold">
                  {isAr ? selectedShade.nameAr : selectedShade.name}
                </h3>
              </div>

              {/* Rendered Tooth Arch Simulation */}
              <div className="relative py-8 px-4 rounded-2xl bg-[#142319] border border-[#2b4935] flex flex-col items-center justify-center">
                <div className="flex items-center justify-center gap-1.5 sm:gap-2">
                  {[1, 2, 3, 4, 5, 6].map((i) => (
                    <div
                      key={i}
                      className={`h-16 sm:h-20 w-7 sm:w-9 rounded-t-md rounded-b-xl shadow-lg border-t border-white/60 relative bg-gradient-to-b ${selectedShade.gradient} transition-all duration-300 transform hover:-translate-y-1`}
                    >
                      {/* Translucency incisal edge reflection */}
                      <div
                        className={`absolute bottom-0 inset-x-0 h-4 rounded-b-xl ${
                          finishType === 'glaze'
                            ? 'bg-blue-100/30'
                            : finishType === 'micro'
                            ? 'bg-cyan-50/20'
                            : 'bg-white/10'
                        }`}
                      />
                      <div className="absolute top-1 inset-x-1 h-3 bg-white/70 rounded-full blur-[1px]" />
                    </div>
                  ))}
                </div>
                <span className="text-[11px] text-[#9eb6a3] mt-4 font-mono">
                  {isAr ? 'الدرجة المختارة: ' : 'Active Shade: '}
                  <strong className="text-[#fae8b4]">{selectedShade.code}</strong>
                </span>
              </div>

              {/* Doctor recommendation advice */}
              <div className="p-3.5 rounded-xl bg-[#1a2d20] border border-[#d4af37]/25 text-xs text-[#dce8df] text-left">
                <p className="font-semibold text-[#fae8b4] mb-0.5">
                  {isAr ? 'رأي دكتور ماريو في هذه الدرجة:' : "Dr. Mario's Recommendation:"}
                </p>
                <p className="leading-relaxed">
                  {isAr ? selectedShade.recommendationAr : selectedShade.recommendation}
                </p>
              </div>

              {/* Action Button */}
              <button
                onClick={() => onSelectShadeForBooking(selectedShade.name)}
                className="w-full py-3 px-4 rounded-xl text-xs uppercase tracking-wider font-semibold text-[#0a120c] bg-gradient-to-r from-[#fae8b4] via-[#d4af37] to-[#c59b27] hover:from-[#fff0c8] hover:via-[#ebd074] hover:to-[#d4af37] transition-all shadow-[0_4px_16px_rgba(212,175,55,0.25)] flex items-center justify-center gap-2"
              >
                <Eye className="w-4 h-4 text-[#0a120c]" />
                <span>{isAr ? 'طلب معاينة هذه الدرجة عند الحجز' : 'Request This Shade in Consultation'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
