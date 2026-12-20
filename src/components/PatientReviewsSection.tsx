import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion } from 'framer-motion';
import { PATIENT_REVIEWS } from '../data/clinicData';
import { Language, PatientReview } from '../types';
import {
  Star,
  Quote,
  Play,
  Pause,
  X,
  ZoomIn,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { ScrollReveal, GoldLineReveal } from './ScrollReveal';

interface PatientReviewsSectionProps {
  lang: Language;
}

const SLIDE_OFFSETS = [-2, -1, 0, 1, 2] as const;

export const PatientReviewsSection: React.FC<PatientReviewsSectionProps> = ({ lang }) => {
  const isAr = lang === 'ar';
  const total = PATIENT_REVIEWS.length;

  const [virtualIndex, setVirtualIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [selectedReview, setSelectedReview] = useState<PatientReview | null>(null);
  const [viewportWidth, setViewportWidth] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1200
  );

  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    const handleResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const stepNext = useCallback(() => {
    setVirtualIndex((prev) => prev + 1);
  }, []);

  const stepPrev = useCallback(() => {
    setVirtualIndex((prev) => prev - 1);
  }, []);

  // Seamless infinite timed auto-scroll
  useEffect(() => {
    if (isPaused || isHovered || selectedReview) return;
    const timer = window.setInterval(() => {
      setVirtualIndex((prev) => prev + 1);
    }, 4200);
    return () => window.clearInterval(timer);
  }, [isPaused, isHovered, selectedReview]);

  // Responsive card width so photos are large and readable while adjacent side cards peek visibly
  const cardWidth =
    viewportWidth < 640
      ? Math.min(Math.round(viewportWidth * 0.86), 360)
      : viewportWidth < 1024
        ? 520
        : 600;
  const cardGap = viewportWidth < 640 ? 12 : 24;
  const stride = cardWidth + cardGap;

  const activeRealIndex = ((virtualIndex % total) + total) % total;

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const deltaX = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(deltaX) > 40) {
      if (deltaX < 0) {
        stepNext();
      } else {
        stepPrev();
      }
    }
  };

  return (
    <section id="reviews" className="py-4 sm:py-6 bg-[#ede3d2] relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 relative z-10">
        {/* Header */}
        <ScrollReveal>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-4 sm:mb-6">
            <div className="max-w-2xl">
              <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-[#937015] font-semibold mb-1.5">
                <Star className="w-3.5 h-3.5 fill-[#d4af37] text-[#d4af37]" />
                <span>{isAr ? 'آراء وتجارب مرضى العيادة' : 'PATIENT FEEDBACK & REVIEWS'}</span>
              </div>
              <h2 className="font-serif text-2xl sm:text-4xl lg:text-5xl text-[#142319] font-bold leading-tight">
                {isAr ? 'ثقة مرضى د. ماريو أيوب' : 'What Our Patients Say'}
              </h2>
              <p className="text-xs sm:text-sm text-[#2c4033] mt-1.5 leading-relaxed">
                {isAr
                  ? 'انطباعات وتعليقات من مرضانا بعد تجربتهم العلاجية داخل العيادة'
                  : 'Comments and messages shared by our patients after their visits.'}
              </p>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setIsPaused((prev) => !prev)}
                className="px-3 py-1.5 rounded-xl bg-[#142319] border border-[#d4af37]/45 hover:border-[#d4af37]/80 text-[#fae8b4] text-[11px] font-semibold inline-flex items-center gap-1.5 shadow-sm transition-colors"
                aria-label={isPaused ? 'Resume reviews scrolling' : 'Pause reviews scrolling'}
              >
                {isPaused ? (
                  <Play className="w-3.5 h-3.5 text-[#d4af37]" />
                ) : (
                  <Pause className="w-3.5 h-3.5 text-[#d4af37]" />
                )}
                <span>{isAr ? (isPaused ? 'تشغيل' : 'إيقاف') : isPaused ? 'Play' : 'Pause'}</span>
              </button>
            </div>
          </div>
        </ScrollReveal>
        <GoldLineReveal className="mb-4 sm:mb-6 max-w-md" />
      </div>

      {/* Infinite Seamless Center-Focused Carousel with Adjacent Side Cards */}
      <div
        className="relative w-full overflow-hidden py-3 sm:py-4 select-none"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {/* Subtle Edge Masks Blending Adjacent Cards into Warm Beige Background */}
        <div
          className="pointer-events-none absolute inset-y-0 left-0 w-5 sm:w-16 lg:w-24 bg-gradient-to-r from-[#ede3d2] via-[#ede3d2]/55 to-transparent z-30"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-y-0 right-0 w-5 sm:w-16 lg:w-24 bg-gradient-to-l from-[#ede3d2] via-[#ede3d2]/55 to-transparent z-30"
          aria-hidden="true"
        />

        {/* Side Navigation Arrows */}
        <button
          type="button"
          onClick={stepPrev}
          aria-label={isAr ? 'التقييم السابق' : 'Previous review'}
          className="hidden sm:flex items-center justify-center w-10 h-10 rounded-full bg-[#142319]/90 hover:bg-[#142319] border border-[#d4af37]/60 text-[#fae8b4] shadow-lg absolute left-4 lg:left-8 top-1/2 -translate-y-1/2 z-40 transition-transform hover:scale-105"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={stepNext}
          aria-label={isAr ? 'التقييم التالي' : 'Next review'}
          className="hidden sm:flex items-center justify-center w-10 h-10 rounded-full bg-[#142319]/90 hover:bg-[#142319] border border-[#d4af37]/60 text-[#fae8b4] shadow-lg absolute right-4 lg:right-8 top-1/2 -translate-y-1/2 z-40 transition-transform hover:scale-105"
        >
          <ChevronRight className="w-5 h-5" />
        </button>

        {/* Stage */}
        <div
          dir="ltr"
          className="relative w-full h-[455px] sm:h-[515px]"
        >
          {SLIDE_OFFSETS.map((offset) => {
            const slotIndex = virtualIndex + offset;
            const realIndex = ((slotIndex % total) + total) % total;
            const review = PATIENT_REVIEWS[realIndex];

            const isCenter = offset === 0;
            const isAdjacent = Math.abs(offset) === 1;
            const targetScale = isCenter ? 1 : isAdjacent ? 0.88 : 0.76;
            const targetOpacity = isCenter ? 1 : isAdjacent ? 0.62 : 0;
            const targetZIndex = isCenter ? 25 : isAdjacent ? 15 : 5;

            return (
              <motion.div
                key={slotIndex}
                initial={false}
                animate={{
                  x: offset * stride,
                  scale: targetScale,
                  opacity: targetOpacity,
                }}
                transition={{
                  x: { type: 'spring', stiffness: 210, damping: 28, mass: 0.9 },
                  scale: { duration: 0.45, ease: [0.22, 1, 0.36, 1] },
                  opacity: { duration: 0.4, ease: 'easeOut' },
                }}
                style={{
                  width: cardWidth,
                  left: '50%',
                  marginLeft: -cardWidth / 2,
                  zIndex: targetZIndex,
                }}
                className={`absolute top-0 bottom-0 flex items-center ${
                  Math.abs(offset) > 1 ? 'pointer-events-none' : ''
                }`}
              >
                <article
                  dir={isAr ? 'rtl' : 'ltr'}
                  onClick={() => {
                    if (isCenter) {
                      setSelectedReview(review);
                    } else {
                      setVirtualIndex((prev) => prev + offset);
                    }
                  }}
                  className={`w-full h-[435px] sm:h-[490px] rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 flex flex-col justify-between cursor-pointer transition-colors duration-300 ${
                    isCenter
                      ? 'bg-[#142319] border-2 border-[#d4af37]/85 shadow-[0_22px_52px_rgba(20,35,25,0.34)]'
                      : 'bg-[#182a1e] border border-[#d4af37]/30 shadow-[0_12px_26px_rgba(20,35,25,0.16)]'
                  }`}
                >
                  {/* Main Review Content */}
                  <div className="flex flex-col flex-1 min-h-0">
                    {/* Large, Legible Enhanced Original Comment / Message Screenshot */}
                    <div className="relative flex-1 min-h-0 w-full rounded-xl bg-white border border-[#d4af37]/35 p-1 sm:p-1.5 overflow-hidden shadow-inner mb-2.5 flex items-center justify-center group">
                      <img
                        src={review.screenshotUrl}
                        alt={
                          isAr
                            ? `تعليق ${review.patientNameAr} الأصلي`
                            : `Original comment from ${review.patientName}`
                        }
                        className="w-full h-full object-contain mx-auto"
                        loading="lazy"
                      />
                      {isCenter && (
                        <span className="absolute bottom-2 left-2 w-7 h-7 rounded-full bg-[#142319]/80 text-[#fae8b4] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-md">
                          <ZoomIn className="w-3.5 h-3.5" />
                        </span>
                      )}
                    </div>

                    {/* Concise Readable Transcript Quote */}
                    <div className="flex items-start gap-1.5 shrink-0 mb-2">
                      <Quote className="w-3.5 h-3.5 text-[#d4af37]/60 shrink-0 mt-0.5" aria-hidden="true" />
                      <p className="text-[11px] sm:text-xs text-[#e8efe9] leading-relaxed line-clamp-2">
                        {isAr ? review.feedbackAr : review.feedbackEn}
                      </p>
                    </div>
                  </div>

                  {/* Bottom Footer: Treatment Context */}
                  <div className="pt-2 border-t border-[#2b4935] flex items-center justify-between gap-2 text-[10px] sm:text-[11px] shrink-0">
                    <span className="text-[#fae8b4] font-medium truncate">
                      {isAr ? review.treatmentAr : review.treatmentEn}
                    </span>
                    <span className="text-[#d4af37] shrink-0 font-semibold">
                      {isCenter
                        ? isAr
                          ? 'اضغط للتكبير'
                          : 'Tap to enlarge'
                        : isAr
                          ? 'عرض'
                          : 'Focus'}
                    </span>
                  </div>
                </article>
              </motion.div>
            );
          })}
        </div>

        {/* Mobile Side-Aligned Arrows + Progress Indicators (Explicit LTR so Left Arrow stays Left & Right Arrow stays Right) */}
        <div
          dir="ltr"
          className="mt-3 sm:mt-4 max-w-xs sm:max-w-sm mx-auto px-4 flex items-center justify-between sm:justify-center gap-3 relative z-30"
        >
          <button
            type="button"
            onClick={stepPrev}
            aria-label={isAr ? 'السابق' : 'Previous'}
            className="sm:hidden w-9 h-9 rounded-full bg-[#142319] hover:bg-[#1e3526] border border-[#d4af37]/60 text-[#fae8b4] flex items-center justify-center shadow-md transition-transform active:scale-95"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-1.5">
            {PATIENT_REVIEWS.map((item, idx) => {
              const isActive = idx === activeRealIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    const diff = idx - activeRealIndex;
                    if (diff !== 0) {
                      setVirtualIndex((prev) => prev + diff);
                    }
                  }}
                  aria-label={`Review ${idx + 1}`}
                  className={`h-2 rounded-full transition-all duration-300 ${
                    isActive ? 'w-6 bg-[#142319]' : 'w-2 bg-[#142319]/30 hover:bg-[#142319]/60'
                  }`}
                />
              );
            })}
          </div>

          <button
            type="button"
            onClick={stepNext}
            aria-label={isAr ? 'التالي' : 'Next'}
            className="sm:hidden w-9 h-9 rounded-full bg-[#142319] hover:bg-[#1e3526] border border-[#d4af37]/60 text-[#fae8b4] flex items-center justify-center shadow-md transition-transform active:scale-95"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Full Original Screenshot Preview Modal */}
      {selectedReview && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md"
          onClick={() => setSelectedReview(null)}
        >
          <div
            dir={isAr ? 'rtl' : 'ltr'}
            className="relative max-w-xl w-full max-h-[90dvh] overflow-y-auto bg-[#142319] border border-[#d4af37]/55 rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-[0_25px_75px_rgba(0,0,0,0.75)] space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#2b4935] pb-3">
              <div>
                <h3 className="font-serif text-lg sm:text-xl font-bold text-[#fae8b4]">
                  {isAr ? selectedReview.patientNameAr : selectedReview.patientName}
                </h3>
                <p className="text-xs text-[#cde0d1]">
                  {isAr ? selectedReview.treatmentAr : selectedReview.treatmentEn}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedReview(null)}
                className="p-2 rounded-full bg-[#1a2d20] hover:bg-[#223a29] text-[#fae8b4] transition-colors"
                aria-label="Close review"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-xl overflow-hidden border border-[#d4af37]/40 bg-white p-2">
              <img
                src={selectedReview.screenshotUrl}
                alt={
                  isAr
                    ? `رأي ${selectedReview.patientNameAr}`
                    : `Review by ${selectedReview.patientName}`
                }
                className="w-full h-auto object-contain max-h-[52vh] mx-auto"
              />
            </div>

            <p className="text-xs sm:text-sm text-[#eef4ef] leading-relaxed">
              {isAr ? selectedReview.feedbackAr : selectedReview.feedbackEn}
            </p>
          </div>
        </div>
      )}
    </section>
  );
};
