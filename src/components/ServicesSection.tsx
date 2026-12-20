import React from 'react';
import { CLINICAL_SERVICES } from '../data/clinicData';
import { Language, ServiceItem } from '../types';
import { Sparkles, Wand2, ShieldCheck, Sun, Smile, Crown, ArrowRight, Clock, Award, Activity } from 'lucide-react';
import { ScrollReveal, GoldLineReveal } from './ScrollReveal';
import { SCROLL_MOTION } from '../lib/motionConfig';

interface ServicesSectionProps {
  lang: Language;
  onSelectService: (service: ServiceItem) => void;
}

const iconMap: Record<string, React.ReactNode> = {
  Sparkles: <Sparkles className="w-5 h-5 text-[#d4af37]" />,
  Wand2: <Wand2 className="w-5 h-5 text-[#d4af37]" />,
  ShieldCheck: <ShieldCheck className="w-5 h-5 text-[#d4af37]" />,
  Sun: <Sun className="w-5 h-5 text-[#d4af37]" />,
  Smile: <Smile className="w-5 h-5 text-[#d4af37]" />,
  Crown: <Crown className="w-5 h-5 text-[#d4af37]" />,
  Activity: <Activity className="w-5 h-5 text-[#d4af37]" />,
};

export const ServicesSection: React.FC<ServicesSectionProps> = ({ lang, onSelectService }) => {
  const isAr = lang === 'ar';

  return (
    <section id="services" className="py-2.5 sm:py-4 bg-[#ede3d2] relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 relative z-10">
        {/* Header */}
        <ScrollReveal className="max-w-3xl mb-4 sm:mb-6">
          <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-[#937015] font-semibold mb-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isAr ? 'خدمات ورعاية العيادة المتكاملة' : 'CLINICAL SERVICES & EXPERTISE'}</span>
          </div>
          <h2 className="font-serif text-2xl sm:text-4xl lg:text-5xl text-[#142319] font-bold leading-tight">
            {isAr ? 'علاجات متقدمة بأعلى معايير التعقيم' : 'Comprehensive Clinical Offerings'}
          </h2>
          <p className="text-xs sm:text-base text-[#2c4033] mt-1.5 leading-relaxed">
            {isAr
              ? 'نستخدم أحدث التقنيات ونلتزم بأعلى معايير التعقيم لتوفير رعاية متكاملة تشمل علاج كافة أمراض الأسنان، التركيبات الثابتة والمتحركة، خلع الأسنان للأطفال والبالغين، والتنظيف وتجميل الابتسامة.'
              : 'We use the latest technologies and maintain the highest standards of sterilization across restorative prosthetics, preventive hygiene, painless pediatric/adult extractions, and smile makeovers.'}
          </p>
          <GoldLineReveal className="mt-2.5 sm:mt-4 max-w-md" />
        </ScrollReveal>

        {/* Services Grid (8 Service Squares - 2 columns on phone, 4 on desktop) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-5">
          {CLINICAL_SERVICES.map((service, index) => {
            const isMarquee = index === 0 || index === 1;
            return (
              <ScrollReveal
                key={service.id}
                delay={(index % 4) * SCROLL_MOTION.stagger}
                className="min-w-0 flex"
              >
              <div
                className={`w-full relative min-w-0 rounded-xl sm:rounded-2xl p-3 sm:p-6 flex flex-col justify-between transition-all duration-300 border hover:-translate-y-1 ${
                  isMarquee
                    ? 'bg-gradient-to-b from-[#1a2d20] to-[#142319] border-[#d4af37]/55 shadow-[0_12px_28px_rgba(20,35,25,0.16)] hover:border-[#d4af37]/85 hover:shadow-[0_16px_36px_rgba(212,175,55,0.28)]'
                    : 'bg-[#142319] border-[#d4af37]/40 shadow-[0_10px_24px_rgba(20,35,25,0.14)] hover:border-[#d4af37]/75 hover:shadow-[0_14px_32px_rgba(212,175,55,0.24)]'
                }`}
              >
                <div className="min-w-0">
                  {/* Top Bar: Icon + Index */}
                  <div className="flex items-center justify-between mb-2 sm:mb-4">
                    <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-[#142319] border border-[#d4af37]/30 flex items-center justify-center shrink-0">
                      {iconMap[service.iconName] || <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-[#d4af37]" />}
                    </div>
                    <span className="font-mono text-[10px] sm:text-xs text-[#d5e3d8] tabular-nums">
                      0{index + 1}.
                    </span>
                  </div>

                  {/* Title & Subtitle */}
                  <h3 className="font-serif text-[13px] sm:text-lg lg:text-xl text-[#f3f7f4] font-semibold leading-snug">
                    {isAr ? service.titleAr : service.title}
                  </h3>
                  {index !== 5 && index !== 7 && (
                    <p className="text-[10px] sm:text-xs text-[#d4af37] mt-1 font-medium leading-snug sm:leading-relaxed line-clamp-2 sm:line-clamp-none">
                      {isAr ? service.subtitleAr : service.subtitle}
                    </p>
                  )}

                  {/* Description (Full on tablet/desktop to keep phone squares compact) */}
                  <p className="hidden sm:block text-xs text-[#dce8df] mt-2.5 leading-relaxed">
                    {isAr ? service.descriptionAr : service.description}
                  </p>

                  {/* Key metadata points without pills (Zero-Pill Discipline) */}
                  <div className="mt-2.5 sm:mt-4 pt-2 sm:pt-3 border-t border-[#2b4935] space-y-1 sm:space-y-1.5 text-[10px] sm:text-xs">
                    <div className="flex items-center justify-between gap-1 text-[#d5e3d8]">
                      <span className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                        <Clock className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#d4af37]" />
                        <span>{isAr ? 'المدة:' : 'Time:'}</span>
                      </span>
                      <span className="font-medium text-[#eef5ef] truncate text-right">
                        {isAr ? service.durationAr : service.duration}
                      </span>
                    </div>

                    <div className="hidden sm:flex items-center justify-between text-[#d5e3d8]">
                      <span className="flex items-center gap-1.5">
                        <Award className="w-3.5 h-3.5 text-[#d4af37]" />
                        <span>{isAr ? 'المعيار:' : 'Standard:'}</span>
                      </span>
                      <span className="font-medium text-[#fae8b4] truncate max-w-[140px]">
                        {isAr ? service.guaranteeAr : service.guarantee}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Direct Booking Action */}
                <div className="mt-3 sm:mt-5 pt-2 sm:pt-3 border-t border-[#2b4935]">
                  <button
                    onClick={() => onSelectService(service)}
                    className="w-full py-1.5 sm:py-2 px-2 sm:px-3 rounded-lg sm:rounded-xl text-[10px] sm:text-xs font-semibold tracking-wide sm:tracking-wider uppercase bg-[#faf8f2] hover:bg-[#efece2] text-[#142319] border border-[#d4af37]/60 transition-colors duration-200 flex items-center justify-center gap-1 sm:gap-1.5"
                  >
                    <span className="truncate">{isAr ? 'حجز هذا العلاج' : 'Reserve Visit'}</span>
                    <ArrowRight className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#142319] shrink-0" />
                  </button>
                </div>
              </div>
              </ScrollReveal>
            );
          })}
        </div>
      </div>
    </section>
  );
};
