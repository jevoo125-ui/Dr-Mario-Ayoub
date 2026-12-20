import React, { useRef } from 'react';
import { Language } from '../types';
import { CLINIC_INFO } from '../data/clinicData';
import { Calendar, ArrowRight, ShieldCheck, PhoneCall, Award } from 'lucide-react';
import { motion, useScroll, useTransform } from 'motion/react';
import { ScrollReveal } from './ScrollReveal';

interface HeroProps {
  lang: Language;
  onOpenBooking: () => void;
  onExploreCases: () => void;
  doctorPhotoUrl?: string;
}

export const Hero: React.FC<HeroProps> = ({
  lang,
  onOpenBooking,
  onExploreCases,
  doctorPhotoUrl = CLINIC_INFO.doctorPhoto,
}) => {
  const isAr = lang === 'ar';
  const sectionRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  });
  const glowGoldY = useTransform(scrollYProgress, [0, 1], [0, 70]);
  const glowOliveY = useTransform(scrollYProgress, [0, 1], [0, -50]);
  const portraitParallaxY = useTransform(scrollYProgress, [0, 1], [0, 28]);

  return (
    <section ref={sectionRef} className="relative bg-[#ede3d2] pt-24 pb-2.5 sm:pt-24 sm:pb-3 md:pt-28 md:pb-4 overflow-hidden">
      {/* Background radial gold glow behind focal areas (mobile & desktop) */}
      <motion.div
        style={{ y: glowGoldY }}
        className="block absolute top-1/4 left-1/4 -translate-x-1/2 -translate-y-1/2 w-64 h-64 sm:w-[550px] sm:h-[550px] bg-[#d4af37]/14 rounded-full blur-[95px] sm:blur-[130px] pointer-events-none"
        aria-hidden="true"
      />
      <motion.div
        style={{ y: glowOliveY }}
        className="block absolute top-1/3 right-4 sm:right-10 w-56 h-56 sm:w-[450px] sm:h-[450px] bg-[#142319]/[0.04] rounded-full blur-[90px] sm:blur-[110px] pointer-events-none"
        aria-hidden="true"
      />

      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8 lg:gap-10 items-center">
          {/* Left Column: Headline, Value Proposition, Action CTAs */}
          <div className="lg:col-span-7 flex flex-col justify-center space-y-4 sm:space-y-6 min-w-0">
            {/* Editorial kicker */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className={`flex items-center gap-2 sm:gap-3 text-[11px] sm:text-xs text-[#937015] min-w-0 ${
                isAr ? 'tracking-normal' : 'tracking-[0.12em] sm:tracking-[0.25em] uppercase'
              }`}
            >
              <span className="w-5 sm:w-8 h-[1.5px] bg-[#b89326] shrink-0" />
              <span className="font-semibold leading-snug min-w-0">
                {isAr ? 'أحدث التقنيات وأعلى معايير التعقيم' : 'LATEST TECHNOLOGIES & HIGHEST STERILIZATION'}
              </span>
            </motion.div>

            {/* Dominant Display Headline */}
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
              className="font-serif text-2xl sm:text-5xl lg:text-6xl text-[#142319] font-bold leading-[1.16] tracking-tight text-balance"
            >
              {isAr ? (
                <>
                  رعاية متكاملة لجميع خدمات الأسنان بإشراف{' '}
                  <span className="gold-text-gradient font-bold">د. ماريو أيوب</span>
                </>
              ) : (
                <>
                  Sculpting Bespoke Smiles with{' '}
                  <span className="gold-text-gradient font-semibold">Architectural Artistry.</span>
                </>
              )}
            </motion.h1>

            {/* Value Proposition */}
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="text-[#2c4033] text-xs sm:text-base lg:text-lg leading-relaxed max-w-2xl font-normal"
            >
              {isAr
                ? 'نستخدم أحدث التقنيات الطبية ونلتزم بأعلى معايير التعقيم الأوروبية. نقدم لك رعاية متكاملة.'
                : 'We use the latest technologies and maintain the highest standards of sterilization. At Dr. Mario Ayoub’s clinic, experience comprehensive dental care, aesthetic smile transformations, and gentle precision dentistry in Alexandria.'}
            </motion.p>

            {/* Primary Action Buttons & Working Schedule Callout */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-3 pt-1"
            >
              <div className="flex flex-wrap items-center gap-3 sm:gap-4">
                <button
                  onClick={onOpenBooking}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-6 py-3.5 text-xs sm:text-sm font-semibold uppercase tracking-wider text-[#0a120c] bg-gradient-to-r from-[#fae8b4] via-[#d4af37] to-[#c59b27] hover:from-[#fff2cc] hover:via-[#ebd074] hover:to-[#d4af37] rounded-xl shadow-[0_8px_25px_rgba(212,175,55,0.3)] hover:shadow-[0_12px_32px_rgba(212,175,55,0.45)] hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200"
                >
                  <Calendar className="w-4 h-4 text-[#0a120c]" />
                  <span>{isAr ? 'احجز موعد الكشف' : 'Reserve Appointment'}</span>
                </button>

                <button
                  onClick={onExploreCases}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3.5 text-xs sm:text-sm font-medium tracking-wide text-[#faf8f3] hover:text-[#fae8b4] bg-[#142319] hover:bg-[#1a2d20] border border-[#d4af37]/55 hover:border-[#d4af37]/80 rounded-xl shadow-[0_8px_20px_rgba(20,35,25,0.14)] transition-all duration-200"
                >
                  <span>{isAr ? 'استكشف نتائج الحالات' : 'Explore Transformations'}</span>
                  <ArrowRight className="w-4 h-4 text-[#d4af37]" />
                </button>
              </div>
            </motion.div>
          </div>

          {/* Right Column: Prominently Featuring Dr. Mario Ayoub */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
            style={{ y: portraitParallaxY }}
            className="lg:col-span-5 relative"
          >
            {/* Luxury layered frame */}
            <div className="relative rounded-2xl overflow-hidden p-1.5 bg-gradient-to-b from-[#d4af37]/75 via-[#d4af37]/30 to-[#142319] shadow-[0_20px_50px_-15px_rgba(20,35,25,0.28)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_24px_55px_-12px_rgba(212,175,55,0.3)]">
              <div className="relative rounded-xl overflow-hidden bg-[#142319] aspect-[3/4] sm:aspect-[4/4.8]">
                <img
                  src={doctorPhotoUrl}
                  alt={isAr ? 'دكتور ماريو أيوب في عيادته' : 'Dr. Mario Ayoub Dental Clinic'}
                  className="w-full h-full object-cover object-[50%_15%]"
                  loading="eager"
                  fetchPriority="high"
                  decoding="async"
                  referrerPolicy="no-referrer"
                />

                {/* Subtle dark gradient scrim at bottom to guarantee contrast */}
                <div className="absolute inset-0 bg-gradient-to-t from-[#101d15]/95 via-[#101d15]/20 to-transparent pointer-events-none" />

                {/* Bottom Overlay Label */}
                <div className="absolute bottom-3 sm:bottom-4 left-3 sm:left-4 right-3 sm:right-4 flex flex-wrap items-center justify-between gap-2 text-start">
                  <div>
                    <p className="font-serif text-base sm:text-lg font-bold text-[#fae8b4] leading-tight">
                      {isAr ? CLINIC_INFO.doctorNameAr : CLINIC_INFO.doctorName}
                    </p>
                    <p className="text-[11px] sm:text-xs text-[#dce8df] font-light">
                      {isAr ? 'رعاية متكاملة لجميع خدمات الأسنان' : 'Comprehensive Dental & Aesthetic Care'}
                    </p>
                  </div>

                  {/* Direct Contact hotline chip */}
                  <a
                    href={CLINIC_INFO.whatsappDirect}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 bg-[#1a2d20]/90 hover:bg-[#142319] border border-[#d4af37]/45 rounded-lg text-xs font-semibold text-[#f8ecd1] transition-colors shrink-0"
                  >
                    <PhoneCall className="w-3 h-3 text-[#d4af37]" />
                    <span className="font-mono tabular-nums">{CLINIC_INFO.phone}</span>
                  </a>
                </div>
              </div>
            </div>

            {/* Clinic Accreditation Card placed cleanly below the photo */}
            <div className="mt-2.5 sm:mt-3.5 p-2.5 sm:p-4 rounded-xl bg-[#142319] border border-[#d4af37]/45 shadow-[0_12px_28px_rgba(20,35,25,0.16)] transition-all duration-300 hover:-translate-y-1 hover:border-[#d4af37]/70 hover:shadow-[0_16px_34px_rgba(212,175,55,0.22)] w-full">
              <div className="flex items-center gap-2.5 sm:gap-3">
                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-[#1a2d20] flex items-center justify-center shrink-0 border border-[#d4af37]/40">
                  <Award className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#d4af37]" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] sm:text-xs font-semibold text-[#faf8f3] leading-tight truncate">
                    {isAr ? 'عيادات الفريدة - الدور الأول' : 'Al-Farida Clinics, 1st Floor'}
                  </p>
                  <p className="text-[10px] sm:text-[11px] text-[#d5e3d8] mt-0.5 leading-tight truncate">
                    {isAr ? 'شارع البيطاش - العجمي' : 'El-Bitash Main St., Al Ajami'}
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Full-width 3-Column KPI Trust Strip below hero */}
        <ScrollReveal delay={0.1}>
          <div className="mt-4 sm:mt-6 pt-3 sm:pt-4 border-t border-[#d4af37]/30 grid grid-cols-3 gap-2 sm:gap-5 lg:gap-8 items-start">
            <div className="min-w-0">
              <span dir="ltr" className="font-serif text-base sm:text-xl lg:text-2xl font-bold text-[#937015] tabular-nums leading-tight inline-block">
                10+
              </span>
              <p className="text-[9px] sm:text-[11px] uppercase tracking-wide text-[#2c4033] font-medium mt-0.5 leading-snug">
                {isAr ? 'سنوات الخبرة السريرية' : 'Years Clinical Experience'}
              </p>
            </div>
            <div className="min-w-0">
              <span className="font-serif text-base sm:text-xl lg:text-2xl font-bold text-[#937015] tabular-nums leading-tight block">
                1,000+
              </span>
              <p className="text-[9px] sm:text-[11px] uppercase tracking-wide text-[#2c4033] font-medium mt-0.5 leading-snug">
                {isAr ? 'ابتسامة مصممة ومثبتة' : 'Smiles Designed & Placed'}
              </p>
            </div>
            <div className="min-w-0">
              <span className="font-serif text-base sm:text-xl lg:text-2xl font-bold text-[#937015] flex items-center gap-1 leading-tight">
                <ShieldCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#937015] shrink-0" />
                <span className="tabular-nums">100%</span>
              </span>
              <p className="text-[9px] sm:text-[11px] uppercase tracking-wide text-[#2c4033] font-medium mt-0.5 leading-snug">
                {isAr ? 'أعلى معايير التعقيم الأوروبية' : 'Highest Sterilization Standards'}
              </p>
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
};
