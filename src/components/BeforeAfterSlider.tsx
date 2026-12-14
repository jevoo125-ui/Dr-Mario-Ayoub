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
  const [dragOffsetX, setDragOffsetX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const sectionRef = useRef<HTMLElement | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const mouseStartXRef = useRef<number | null>(null);
  const latestDragXRef = useRef(0);
  const didSwipeRef = useRef(false);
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

  const finishSwipe = (deltaX: number) => {
    if (Math.abs(deltaX) >= 32) {
      didSwipeRef.current = true;
      if (isAr) {
        if (deltaX > 0) handleNext();
        else handlePrev();
      } else {
        if (deltaX < 0) handleNext();
        else handlePrev();
      }
      window.setTimeout(() => {
        didSwipeRef.current = false;
      }, 250);
    }
    latestDragXRef.current = 0;
    setDragOffsetX(0);
    setIsDragging(false);
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length !== 1) return;
    didSwipeRef.current = false;
    latestDragXRef.current = 0;
    touchStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    setIsDragging(true);
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!touchStartRef.current || e.touches.length !== 1) return;
    const dx = e.touches[0].clientX - touchStartRef.current.x;
    const dy = e.touches[0].clientY - touchStartRef.current.y;
    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 8) {
      didSwipeRef.current = true;
      const clamped = Math.max(-96, Math.min(96, dx));
      latestDragXRef.current = clamped;
      setDragOffsetX(clamped);
    }
  };

  const handleTouchEnd = () => {
    if (!touchStartRef.current) return;
    touchStartRef.current = null;
    finishSwipe(latestDragXRef.current);
  };

  const handleTouchCancel = () => {
    touchStartRef.current = null;
    latestDragXRef.current = 0;
    setDragOffsetX(0);
    setIsDragging(false);
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    didSwipeRef.current = false;
    latestDragXRef.current = 0;
    mouseStartXRef.current = e.clientX;
    setIsDragging(true);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (mouseStartXRef.current === null) return;
    const dx = e.clientX - mouseStartXRef.current;
    if (Math.abs(dx) > 8) {
      didSwipeRef.current = true;
      const clamped = Math.max(-96, Math.min(96, dx));
      latestDragXRef.current = clamped;
      setDragOffsetX(clamped);
    }
  };

  const handleMouseEnd = () => {
    if (mouseStartXRef.current === null) return;
    mouseStartXRef.current = null;
    finishSwipe(latestDragXRef.current);
  };

  return (
    <section ref={sectionRef} id="cases" className="py-6 sm:py-8 md:py-10 bg-[#163623] relative overflow-hidden">
      {/* Ambient background gold glow */}
      <motion.div
        style={{ y: glowTopY }}
        className="block absolute top-1/4 -right-24 sm:-right-40 w-64 h-64 sm:w-96 sm:h-96 bg-[#d4af37]/12 rounded-full blur-[100px] sm:blur-[120px] pointer-events-none"
        aria-hidden="true"
      />
      <motion.div
        style={{ y: glowBottomY }}
        className="block absolute bottom-1/4 -left-24 sm:-left-40 w-64 h-64 sm:w-96 sm:h-96 bg-[#2B6442]/35 rounded-full blur-[110px] sm:blur-[140px] pointer-events-none"
        aria-hidden="true"
      />

      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 relative z-10">
        {/* Section Header */}
        <ScrollReveal>
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-4 sm:mb-6 gap-3 sm:gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-[#d4af37] font-semibold mb-1.5 sm:mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isAr ? 'حالات حقيقية قبل وبعد العلاج' : 'CLINICAL CASE ARCHIVE'}</span>
            </div>
            <h2 className="font-serif text-2xl sm:text-4xl lg:text-5xl text-[#f3f7f4] leading-tight">
              {isAr ? 'نتائج حالات مرضى د. ماريو أيوب' : 'Patient Transformations Before & After'}
            </h2>
            <p className="text-xs sm:text-sm text-[#dce8df] mt-1.5 sm:mt-2 max-w-2xl">
              {isAr
                ? 'توثيق سريري لحالات حقيقية تم علاجها وتجميلها داخل عيادة د. ماريو أيوب بأحدث تقنيات الزيركون والزراعة والتبييض وتنظيف الجير'
                : 'Real clinical photography of dental transformations completed at Dr. Mario Ayoub Clinic with highest European sterilization standards.'}
            </p>
          </div>

          {/* Quick Case Navigator Badges */}
          <div className="flex items-center gap-2 self-start md:self-auto">
            <button
              onClick={handlePrev}
              className="p-2 sm:p-2.5 rounded-xl bg-[#1C432C] border border-[#d4af37]/35 hover:border-[#d4af37]/70 text-[#fae8b4] transition-all"
              aria-label={isAr ? 'الحالة السابقة' : 'Previous clinical case'}
            >
              {isAr ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
            <span className="font-mono text-xs tabular-nums text-[#d4af37] px-2 font-semibold">
              {activeCaseIndex + 1} / {CLINICAL_CASES.length}
            </span>
            <button
              onClick={handleNext}
              className="p-2 sm:p-2.5 rounded-xl bg-[#1C432C] border border-[#d4af37]/35 hover:border-[#d4af37]/70 text-[#fae8b4] transition-all"
              aria-label={isAr ? 'الحالة التالية' : 'Next clinical case'}
            >
              {isAr ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            </button>
          </div>
          </div>
        </ScrollReveal>
        <GoldLineReveal className="mb-3 sm:mb-4 max-w-md" />

        {/* Case Navigation Tabs */}
        <ScrollReveal delay={0.08}>
          <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-1.5 sm:pb-2 scrollbar-none mb-3 sm:mb-4">
            {CLINICAL_CASES.map((item, index) => {
              const isSelected = activeCaseIndex === index;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveCaseIndex(index)}
                  className={`px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-[11px] sm:text-xs font-medium rounded-xl whitespace-nowrap transition-all duration-200 border flex items-center gap-1.5 sm:gap-2 shrink-0 ${
                    isSelected
                      ? 'bg-[#1C432C] text-[#fae8b4] border-[#d4af37] shadow-[0_4px_16px_rgba(212,175,55,0.28)]'
                      : 'bg-[#235236]/90 text-[#dce8df] border-[#d4af37]/20 hover:text-[#fae8b4] hover:bg-[#1C432C]'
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
            <div className="relative rounded-2xl sm:rounded-3xl overflow-hidden border border-[#d4af37]/40 bg-[#1C432C] shadow-[0_25px_60px_rgba(0,0,0,0.45)] transition-all duration-300 sm:hover:-translate-y-1 hover:border-[#d4af37]/70 hover:shadow-[0_25px_65px_rgba(212,175,55,0.22)]">
              {/* Full-bleed Clinical Before & After Photograph from Dr. Mario */}
              {currentCase.fullCaseImageUrl ? (
                <div
                  className="relative w-full bg-[#1C432C] flex items-center justify-center overflow-hidden touch-pan-y select-none cursor-grab active:cursor-grabbing"
                  onTouchStart={handleTouchStart}
                  onTouchMove={handleTouchMove}
                  onTouchEnd={handleTouchEnd}
                  onTouchCancel={handleTouchCancel}
                  onMouseDown={handleMouseDown}
                  onMouseMove={handleMouseMove}
                  onMouseUp={handleMouseEnd}
                  onMouseLeave={handleMouseEnd}
                  onClick={() => {
                    if (!didSwipeRef.current) setLightboxOpen(true);
                  }}
                >
                  <img
                    src={currentCase.fullCaseImageUrl}
                    alt={isAr ? currentCase.titleAr : currentCase.title}
                    draggable={false}
                    style={{
                      transform: `translateX(${dragOffsetX}px)`,
                      transition: isDragging ? 'none' : 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
                    }}
                    className="w-full h-auto max-h-[48dvh] sm:max-h-[580px] object-contain mx-auto block select-none pointer-events-none"
                    loading="lazy"
                    decoding="async"
                  />

                  {/* Gradient Scrim */}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0E2417]/75 via-transparent to-transparent opacity-60 pointer-events-none" />

                  {/* Overlaid Left / Right Case Navigation Arrows */}
                  <button
                    type="button"
                    onTouchStart={(e) => e.stopPropagation()}
                    onMouseDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (isAr) handleNext();
                      else handlePrev();
                    }}
                    className="absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 z-20 p-2 sm:p-2.5 rounded-full bg-[#163623]/85 hover:bg-[#1C432C] active:scale-95 text-[#fae8b4] border border-[#d4af37]/50 shadow-lg backdrop-blur-xs transition-all"
                    aria-label={isAr ? 'الحالة التالية' : 'Previous clinical case'}
                  >
                    <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
                  </button>

                  <button
                    type="button"
                    onTouchStart={(e) => e.stopPropagation()}
                    onMouseDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (isAr) handlePrev();
                      else handleNext();
                    }}
                    className="absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 z-20 p-2 sm:p-2.5 rounded-full bg-[#163623]/85 hover:bg-[#1C432C] active:scale-95 text-[#fae8b4] border border-[#d4af37]/50 shadow-lg backdrop-blur-xs transition-all"
                    aria-label={isAr ? 'الحالة السابقة' : 'Next clinical case'}
                  >
                    <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
                  </button>

                  {/* Compact Case Index Counter on Phone/Desktop */}
                  <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 z-20 px-2.5 py-0.5 rounded-full bg-[#163623]/85 border border-[#d4af37]/40 text-[10px] sm:text-xs font-mono text-[#fae8b4] pointer-events-none backdrop-blur-xs">
                    {activeCaseIndex + 1} / {CLINICAL_CASES.length}
                  </div>

                  {/* Click to Enlarge / Full-Screen Button */}
                  <button
                    type="button"
                    onTouchStart={(e) => e.stopPropagation()}
                    onMouseDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      setLightboxOpen(true);
                    }}
                    className="absolute top-2.5 right-2.5 sm:top-4 sm:right-4 z-20 p-2 sm:p-2.5 rounded-xl bg-[#163623]/90 hover:bg-[#1C432C] text-[#fae8b4] border border-[#d4af37]/50 shadow-lg transition-all flex items-center gap-1.5 text-xs font-semibold"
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
                    className={`relative rounded-lg sm:rounded-xl overflow-hidden border transition-all aspect-square sm:aspect-[4/5] bg-[#1C432C] ${
                      isSelected
                        ? 'border-[#d4af37] ring-2 ring-[#d4af37]/45 shadow-lg scale-102'
                        : 'border-[#2B6442] opacity-70 hover:opacity-100 hover:border-[#d4af37]/55'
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
                    <div className="absolute inset-0 bg-black/20" />
                    <div className="hidden sm:block absolute bottom-0 inset-x-0 bg-[#1C432C]/90 text-[9px] text-[#e7f0e9] font-semibold text-center py-0.5 truncate px-1">
                      {isAr ? item.categoryLabelAr : item.categoryLabel}
                    </div>
                  </button>
                );
              })}
            </div>
          </ScrollReveal>

          {/* Right Column: Detailed Clinical Explanation (lg:col-span-5) */}
          <ScrollReveal delay={0.18} className="lg:col-span-5 min-w-0">
            <div className="flex flex-col gap-3.5 sm:gap-5 p-4 sm:p-7 rounded-2xl sm:rounded-3xl bg-[#1C432C] border border-[#d4af37]/35 shadow-[0_15px_45px_rgba(0,0,0,0.45)] transition-all duration-300 hover:-translate-y-1 hover:border-[#d4af37]/65 hover:shadow-[0_18px_48px_rgba(212,175,55,0.2)] min-w-0">
            {/* Header & Category Badge */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="px-2.5 py-0.5 rounded-md bg-[#163623] text-[#fae8b4] border border-[#d4af37]/35 text-[11px] font-semibold uppercase tracking-wider">
                  {isAr ? currentCase.categoryLabelAr : currentCase.categoryLabel}
                </span>
                <span className="text-xs text-[#d5e3d8] flex items-center gap-1">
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
              <div className="p-3.5 rounded-xl bg-[#2A3324] border border-[#c49b27]/35 text-xs">
                <div className="flex items-center gap-1.5 font-bold text-[#e8c070] mb-1">
                  <span className="w-2 h-2 rounded-full bg-[#e8c070]" />
                  <span>{isAr ? 'الحالة قبل العلاج (Before):' : 'Initial Presentation (Before):'}</span>
                </div>
                <p className="text-[#ebe2d3] leading-relaxed">
                  {isAr ? currentCase.beforeNotesAr : currentCase.beforeNotes}
                </p>
                <div className="mt-2 text-[11px] text-[#d6c7ad]">
                  <span className="font-semibold">{isAr ? 'التشخيص: ' : 'Diagnosis: '}</span>
                  <span>{isAr ? currentCase.clinicalDiagnosisAr : currentCase.clinicalDiagnosis}</span>
                </div>
              </div>

              {/* AFTER Status */}
              <div className="p-3.5 rounded-xl bg-[#163623] border border-[#d4af37]/45 text-xs">
                <div className="flex items-center gap-1.5 font-bold text-[#fae8b4] mb-1">
                  <span className="w-2 h-2 rounded-full bg-[#d4af37]" />
                  <span>{isAr ? 'النتيجة بعد العلاج (After):' : 'Clinical Outcome (After):'}</span>
                </div>
                <p className="text-[#e3eee5] leading-relaxed">
                  {isAr ? currentCase.afterNotesAr : currentCase.afterNotes}
                </p>
                <div className="mt-2 text-[11px] text-[#d5e3d8]">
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
              className="w-full py-3.5 px-4 rounded-xl text-xs uppercase tracking-wider font-semibold text-[#09180F] bg-gradient-to-r from-[#fae8b4] via-[#d4af37] to-[#c59b27] hover:from-[#fff0c8] hover:via-[#ebd074] hover:to-[#d4af37] transition-all shadow-[0_6px_20px_rgba(212,175,55,0.3)] flex items-center justify-center gap-2 active:scale-98"
            >
              <Calendar className="w-4 h-4 text-[#09180F]" />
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
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/90 backdrop-blur-lg"
          onClick={() => setLightboxOpen(false)}
        >
          <div
            className="relative max-w-4xl max-h-[95vh] w-full bg-[#1C432C] border border-[#d4af37]/50 rounded-2xl sm:rounded-3xl overflow-hidden flex flex-col shadow-[0_30px_90px_rgba(0,0,0,0.85)]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Lightbox Header */}
            <div className="p-4 bg-[#163623] border-b border-[#2B6442] flex items-center justify-between">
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
                className="p-2 rounded-full bg-[#1C432C] hover:bg-[#235236] text-[#fae8b4] transition-colors"
                aria-label="Close image preview"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* High-Res Image Container */}
            <div className="p-3 sm:p-5 flex-1 flex items-center justify-center bg-[#0E2417] overflow-auto">
              <img
                src={currentCase.fullCaseImageUrl}
                alt={currentCase.title}
                className="max-h-[75vh] w-auto max-w-full rounded-xl object-contain shadow-2xl"
              />
            </div>

            {/* Lightbox Footer with Quick Booking */}
            <div className="p-3.5 bg-[#163623] border-t border-[#2B6442] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
              <span className="text-[#dce8df]">
                {isAr ? currentCase.summaryAr : currentCase.summary}
              </span>
              <button
                onClick={() => {
                  setLightboxOpen(false);
                  onBookCase(currentCase);
                }}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#fae8b4] via-[#d4af37] to-[#c59b27] text-[#09180F] font-semibold text-xs tracking-wider uppercase flex items-center justify-center gap-2 shrink-0"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-[#09180F]" />
                <span>{isAr ? 'احجز استشارة لهذا العلاج' : 'Book Consultation'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
