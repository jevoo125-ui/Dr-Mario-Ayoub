import React, { useState, useRef } from 'react';
import { CLINICAL_CASES } from '../data/clinicData';
import { Language, ClinicalCase } from '../types';
import {
  Sparkles,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  X,
  Clock,
  Calendar,
} from 'lucide-react';
import { motion, useScroll, useTransform } from 'motion/react';
import { ScrollReveal, GoldLineReveal } from './ScrollReveal';

interface BeforeAfterSliderProps {
  lang: Language;
  onBookCase: (caseItem: ClinicalCase) => void;
}

export const BeforeAfterSlider: React.FC<BeforeAfterSliderProps> = ({ lang, onBookCase }) => {
  const isAr = lang === 'ar';
  const [activeCaseIndex, setActiveCaseIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const sectionRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });
  const glowTopY = useTransform(scrollYProgress, [0, 1], [-40, 40]);
  const glowBottomY = useTransform(scrollYProgress, [0, 1], [40, -40]);

  const currentCase = CLINICAL_CASES[activeCaseIndex] || CLINICAL_CASES[0];

  const handlePrev = () => {
    setActiveCaseIndex((prev) => (prev > 0 ? prev - 1 : CLINICAL_CASES.length - 1));
  };

  const handleNext = () => {
    setActiveCaseIndex((prev) => (prev < CLINICAL_CASES.length - 1 ? prev + 1 : 0));
  };

  return (
    <section ref={sectionRef} id="cases" className="py-10 sm:py-16 md:py-24 bg-[#09100a] relative overflow-hidden">
      {/* Ambient background gold glow */}
      <motion.div
        style={{ y: glowTopY }}
        className="hidden sm:block absolute top-1/4 -right-40 w-96 h-96 bg-[#d4af37]/8 rounded-full blur-[120px] pointer-events-none"
        aria-hidden="true"
      />
      <motion.div
        style={{ y: glowBottomY }}
        className="hidden sm:block absolute bottom-1/4 -left-40 w-96 h-96 bg-[#183622]/20 rounded-full blur-[140px] pointer-events-none"
        aria-hidden="true"
      />

      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 relative z-10">
        {/* Section Header */}
        <ScrollReveal>
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-5 sm:mb-10 gap-4 sm:gap-6">
          <div>
            <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-[#d4af37] font-semibold mb-1.5 sm:mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isAr ? 'حالات حقيقية قبل وبعد العلاج' : 'CLINICAL CASE ARCHIVE'}</span>
            </div>
            <h2 className="font-serif text-2xl sm:text-4xl lg:text-5xl text-[#f3f7f4] leading-tight">
              {isAr ? 'نتائج حالات مرضى د. ماريو أيوب' : 'Patient Transformations Before & After'}
            </h2>
            <p className="text-xs sm:text-sm text-[#9eb5a3] mt-1.5 sm:mt-2 max-w-2xl">
              {isAr
                ? 'توثيق سريري لحالات حقيقية تم علاجها وتجميلها داخل عيادة د. ماريو أيوب بأحدث تقنيات الزيركون والزراعة والتبييض وتنظيف الجير'
                : 'Real clinical photography of dental transformations completed at Dr. Mario Ayoub Clinic with highest European sterilization standards.'}
            </p>
          </div>

          {/* Quick Case Navigator Badges */}
          <div className="flex items-center gap-2 self-start md:self-auto">
            <button
              onClick={handlePrev}
              className="p-2 sm:p-2.5 rounded-xl bg-[#122216] border border-[#d4af37]/30 hover:border-[#d4af37]/70 text-[#fae8b4] transition-all"
              aria-label={isAr ? 'الحالة السابقة' : 'Previous clinical case'}
            >
              {isAr ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
            <span className="font-mono text-xs tabular-nums text-[#d4af37] px-2 font-semibold">
              {activeCaseIndex + 1} / {CLINICAL_CASES.length}
            </span>
            <button
              onClick={handleNext}
              className="p-2 sm:p-2.5 rounded-xl bg-[#122216] border border-[#d4af37]/30 hover:border-[#d4af37]/70 text-[#fae8b4] transition-all"
              aria-label={isAr ? 'الحالة التالية' : 'Next clinical case'}
            >
              {isAr ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            </button>
          </div>
          </div>
        </ScrollReveal>
        <GoldLineReveal className="mb-4 sm:mb-6 max-w-md -mt-2 sm:-mt-5" />

        {/* Case Navigation Tabs */}
        <ScrollReveal delay={0.08}>
          <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-2 sm:pb-4 scrollbar-none mb-4 sm:mb-8">
            {CLINICAL_CASES.map((item, index) => {
              const isSelected = activeCaseIndex === index;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveCaseIndex(index)}
                  className={`px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-[11px] sm:text-xs font-medium rounded-xl whitespace-nowrap transition-all duration-200 border flex items-center gap-1.5 sm:gap-2 shrink-0 ${
                    isSelected
                      ? 'bg-gradient-to-r from-[#1c3823] to-[#122718] text-[#fae8b4] border-[#d4af37] shadow-[0_4px_16px_rgba(212,175,55,0.25)]'
                      : 'bg-[#101b13]/80 text-[#9eb6a3] border-[#d4af37]/15 hover:text-[#fae8b4] hover:bg-[#14261a]'
                  }`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-[#d4af37]" />
                  <span>{isAr ? item.categoryLabelAr : item.categoryLabel}</span>
                </button>
              );
            })}
          </div>
        </ScrollReveal>

        {/* Main Case Exhibition Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8 items-start">
          {/* Left/Center: Real Clinical Photograph Display (lg:col-span-7) */}
          <ScrollReveal delay={0.1} className="lg:col-span-7 flex flex-col gap-3 sm:gap-4 min-w-0">
            <div className="relative rounded-2xl sm:rounded-3xl overflow-hidden border border-[#d4af37]/40 bg-[#0a120c] shadow-[0_25px_60px_rgba(0,0,0,0.85)] transition-all duration-300 hover:-translate-y-1 hover:border-[#d4af37]/70 hover:shadow-[0_25px_65px_rgba(212,175,55,0.22)]">
              {/* Full-bleed Clinical Before & After Photograph from Dr. Mario */}
              {currentCase.fullCaseImageUrl ? (
                <div className="relative w-full bg-[#0a120c] flex items-center justify-center overflow-hidden">
                  <img
                    src={currentCase.fullCaseImageUrl}
                    alt={isAr ? currentCase.titleAr : currentCase.title}
                    className="w-full h-auto max-h-[460px] sm:max-h-[580px] object-contain block"
                    loading="lazy"
                    decoding="async"
                  />

                  {/* Gradient Scrim */}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0a120c]/85 via-transparent to-transparent opacity-60 pointer-events-none" />

                  {/* Click to Enlarge / Full-Screen Button */}
                  <button
                    onClick={() => setLightboxOpen(true)}
                    className="absolute top-3 right-3 sm:top-4 sm:right-4 p-2 sm:p-2.5 rounded-xl bg-[#0e1a12]/90 hover:bg-[#183420] text-[#fae8b4] border border-[#d4af37]/50 shadow-lg transition-all flex items-center gap-1.5 text-xs font-semibold"
                    title={isAr ? 'عرض الصورة بالحجم الكامل' : 'View Full Image'}
                  >
                    <Maximize2 className="w-3.5 h-3.5 text-[#d4af37]" />
                    <span className="hidden sm:inline">{isAr ? 'تكبير الصورة' : 'Full Screen'}</span>
                  </button>
                </div>
              ) : null}
            </div>

            {/* Thumbnail Strip of All 6 Clinical Cases */}
            <div className="grid grid-cols-6 gap-1 sm:gap-2 pt-0.5 sm:pt-1">
              {CLINICAL_CASES.map((item, idx) => {
                const isSelected = activeCaseIndex === idx;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveCaseIndex(idx)}
                    className={`relative rounded-lg sm:rounded-xl overflow-hidden border transition-all aspect-square sm:aspect-[4/5] bg-[#0c160f] ${
                      isSelected
                        ? 'border-[#d4af37] ring-2 ring-[#d4af37]/40 shadow-lg scale-102'
                        : 'border-[#1b3321] opacity-60 hover:opacity-100 hover:border-[#d4af37]/50'
                    }`}
                  >
                    {item.fullCaseImageUrl && (
                      <img
                        src={item.fullCaseImageUrl}
                        alt={item.title}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover"
                      />
                    )}
                    <div className="absolute inset-0 bg-black/25" />
                    <div className="hidden sm:block absolute bottom-0 inset-x-0 bg-[#08120a]/90 text-[9px] text-[#e0ede2] font-semibold text-center py-0.5 truncate px-1">
                      {isAr ? item.categoryLabelAr : item.categoryLabel}
                    </div>
                  </button>
                );
              })}
            </div>
          </ScrollReveal>

          {/* Right Column: Detailed Clinical Explanation (lg:col-span-5) */}
          <ScrollReveal delay={0.18} className="lg:col-span-5 min-w-0">
            <div className="flex flex-col gap-3.5 sm:gap-5 p-4 sm:p-7 rounded-2xl sm:rounded-3xl bg-[#0d1810] border border-[#d4af37]/30 shadow-[0_15px_45px_rgba(0,0,0,0.7)] transition-all duration-300 hover:-translate-y-1 hover:border-[#d4af37]/60 hover:shadow-[0_18px_48px_rgba(212,175,55,0.18)] min-w-0">
            {/* Header & Category Badge */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="px-2.5 py-0.5 rounded-md bg-[#162e1d] text-[#fae8b4] border border-[#d4af37]/30 text-[11px] font-semibold uppercase tracking-wider">
                  {isAr ? currentCase.categoryLabelAr : currentCase.categoryLabel}
                </span>
                <span className="text-xs text-[#9eb5a3] flex items-center gap-1">
                  <Clock className="w-3 h-3 text-[#d4af37]" />
                  <span>{currentCase.duration}</span>
                </span>
              </div>

              <h3 className="font-serif text-xl sm:text-2xl text-[#f5f8f5] font-bold leading-snug">
                {isAr ? currentCase.titleAr : currentCase.title}
              </h3>
            </div>

            {/* Before vs After Clinical Comparison Cards */}
            <div className="space-y-3">
              {/* BEFORE Status */}
              <div className="p-3.5 rounded-xl bg-[#16120b] border border-[#c49b27]/30 text-xs">
                <div className="flex items-center gap-1.5 font-bold text-[#e8c070] mb-1">
                  <span className="w-2 h-2 rounded-full bg-[#e8c070]" />
                  <span>{isAr ? 'الحالة قبل العلاج (Before):' : 'Initial Presentation (Before):'}</span>
                </div>
                <p className="text-[#d8cfbe] leading-relaxed">
                  {isAr ? currentCase.beforeNotesAr : currentCase.beforeNotes}
                </p>
                <div className="mt-2 text-[11px] text-[#b8a88c]">
                  <span className="font-semibold">{isAr ? 'التشخيص: ' : 'Diagnosis: '}</span>
                  <span>{isAr ? currentCase.clinicalDiagnosisAr : currentCase.clinicalDiagnosis}</span>
                </div>
              </div>

              {/* AFTER Status */}
              <div className="p-3.5 rounded-xl bg-[#102417] border border-[#d4af37]/40 text-xs">
                <div className="flex items-center gap-1.5 font-bold text-[#fae8b4] mb-1">
                  <span className="w-2 h-2 rounded-full bg-[#d4af37]" />
                  <span>{isAr ? 'النتيجة بعد العلاج (After):' : 'Clinical Outcome (After):'}</span>
                </div>
                <p className="text-[#cde2d2] leading-relaxed">
                  {isAr ? currentCase.afterNotesAr : currentCase.afterNotes}
                </p>
                <div className="mt-2 text-[11px] text-[#9ebaa2]">
                  <span className="font-semibold">{isAr ? 'المواصفات: ' : 'Restoration: '}</span>
                  <span className="text-[#fae8b4]">
                    {isAr ? currentCase.afterVisual.shade : currentCase.afterVisual.shade}
                  </span>
                </div>
              </div>
            </div>

            {/* Direct Consultation CTA for this Specific Case */}
            <button
              onClick={() => onBookCase(currentCase)}
              className="w-full py-3.5 px-4 rounded-xl text-xs uppercase tracking-wider font-semibold text-[#0a120c] bg-gradient-to-r from-[#fae8b4] via-[#d4af37] to-[#c59b27] hover:from-[#fff0c8] hover:via-[#ebd074] hover:to-[#d4af37] transition-all shadow-[0_6px_20px_rgba(212,175,55,0.3)] flex items-center justify-center gap-2 active:scale-98"
            >
              <Calendar className="w-4 h-4 text-[#0a120c]" />
              <span>
                {isAr
                  ? `احجز كشفاً واستشارة لحالة مشابهة (${currentCase.categoryLabelAr})`
                  : `Consult Dr. Mario for This Treatment`}
              </span>
            </button>
            </div>
          </ScrollReveal>
        </div>
      </div>

      {/* High-Resolution Full-Screen Lightbox Modal */}
      {lightboxOpen && currentCase.fullCaseImageUrl && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/95 backdrop-blur-lg"
          onClick={() => setLightboxOpen(false)}
        >
          <div
            className="relative max-w-4xl max-h-[95vh] w-full bg-[#09120b] border border-[#d4af37]/50 rounded-2xl sm:rounded-3xl overflow-hidden flex flex-col shadow-[0_30px_90px_rgba(0,0,0,0.95)]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Lightbox Header */}
            <div className="p-4 bg-[#0d1810] border-b border-[#1b3522] flex items-center justify-between">
              <div>
                <p className="text-[10px] uppercase tracking-widest text-[#d4af37] font-semibold">
                  {isAr ? 'عيادة د. ماريو أيوب لطب وجراحة الأسنان' : 'DR. MARIO AYOUB DENTAL CLINIC'}
                </p>
                <h3 className="font-serif text-base sm:text-lg font-bold text-[#f5f8f5]">
                  {isAr ? currentCase.titleAr : currentCase.title}
                </h3>
              </div>
              <button
                onClick={() => setLightboxOpen(false)}
                className="p-2 rounded-full bg-[#14261a] hover:bg-[#1f3b28] text-[#fae8b4] transition-colors"
                aria-label="Close image preview"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* High-Res Image Container */}
            <div className="p-3 sm:p-5 flex-1 flex items-center justify-center bg-[#070e08] overflow-auto">
              <img
                src={currentCase.fullCaseImageUrl}
                alt={currentCase.title}
                className="max-h-[75vh] w-auto max-w-full rounded-xl object-contain shadow-2xl"
              />
            </div>

            {/* Lightbox Footer with Quick Booking */}
            <div className="p-3.5 bg-[#0d1810] border-t border-[#1b3522] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
              <span className="text-[#a0b8a5]">
                {isAr ? currentCase.summaryAr : currentCase.summary}
              </span>
              <button
                onClick={() => {
                  setLightboxOpen(false);
                  onBookCase(currentCase);
                }}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#fae8b4] via-[#d4af37] to-[#c59b27] text-[#0a120c] font-semibold text-xs tracking-wider uppercase flex items-center justify-center gap-2 shrink-0"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-[#0a120c]" />
                <span>{isAr ? 'احجز استشارة لهذا العلاج' : 'Book Consultation'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
