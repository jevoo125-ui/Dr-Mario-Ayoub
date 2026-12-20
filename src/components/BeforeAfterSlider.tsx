import React, { useState, useRef, useEffect } from 'react';
import { CLINICAL_CASES } from '../data/clinicData';
import { Language, ClinicalCase } from '../types';
import {
  Sparkles,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  X,
  Calendar,
  Play,
  Pause,
} from 'lucide-react';
import { motion, AnimatePresence, useScroll, useTransform } from 'motion/react';
import { ScrollReveal, GoldLineReveal } from './ScrollReveal';

interface BeforeAfterSliderProps {
  lang: Language;
  onBookCase: (caseItem: ClinicalCase) => void;
}

// Generous viewing durations: 4.6s on Before (clear view + external arrow entry & pulse), 4.0s on After (smooth crossfade & visual focus)
const BEFORE_VIEW_MS = 4600;
const AFTER_VIEW_MS = 4000;
const TOTAL_CASE_MS = BEFORE_VIEW_MS + AFTER_VIEW_MS;

export const BeforeAfterSlider: React.FC<BeforeAfterSliderProps> = ({ lang, onBookCase }) => {
  const isAr = lang === 'ar';
  const [activeCaseIndex, setActiveCaseIndex] = useState(0);
  const [phase, setPhase] = useState<'before' | 'after'>('before');
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);
  const [cycleKey, setCycleKey] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [dragOffsetX, setDragOffsetX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isInView, setIsInView] = useState(false);

  const sectionRef = useRef<HTMLElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const tabsContainerRef = useRef<HTMLDivElement | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const mouseStartXRef = useRef<number | null>(null);
  const latestDragXRef = useRef(0);
  const didSwipeRef = useRef(false);
  const wasInViewRef = useRef(false);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });
  const glowTopY = useTransform(scrollYProgress, [0, 1], [-40, 40]);
  const glowBottomY = useTransform(scrollYProgress, [0, 1], [40, -40]);

  const currentCase = CLINICAL_CASES[activeCaseIndex] || CLINICAL_CASES[0];
  const beforeImg = currentCase.beforeImageUrl || currentCase.fullCaseImageUrl || '';
  const afterImg = currentCase.afterImageUrl || currentCase.fullCaseImageUrl || '';

  // Detect when the user actually reaches the Before/After stage before auto-scrolling cases
  useEffect(() => {
    const target = stageRef.current || sectionRef.current;
    if (!target || typeof IntersectionObserver === 'undefined') {
      setIsInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        const visible = Boolean(entry?.isIntersecting);
        setIsInView(visible);
        if (visible && !wasInViewRef.current) {
          setPhase('before');
          setCycleKey((k) => k + 1);
        }
        wasInViewRef.current = visible;
      },
      { threshold: 0.25 }
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  // Keep the active case tab horizontally visible without touching vertical page scroll
  useEffect(() => {
    if (!isInView) return;
    const container = tabsContainerRef.current;
    if (!container) return;
    const activeTab = container.querySelector<HTMLButtonElement>(`[data-case-index="${activeCaseIndex}"]`);
    if (!activeTab) return;
    const cRect = container.getBoundingClientRect();
    const tRect = activeTab.getBoundingClientRect();
    const delta = tRect.left + tRect.width / 2 - (cRect.left + cRect.width / 2);
    if (Math.abs(delta) > 8) {
      container.scrollBy({ left: delta, behavior: 'smooth' });
    }
  }, [activeCaseIndex, isInView]);

  // Automated timeline: runs only while the section is in view -> Before (arrow) -> After -> Smooth fade to Next Case
  useEffect(() => {
    if (!isAutoPlaying || !isInView || lightboxOpen) return;

    setPhase('before');

    const toAfterTimer = window.setTimeout(() => {
      setPhase('after');
    }, BEFORE_VIEW_MS);

    const nextCaseTimer = window.setTimeout(() => {
      setActiveCaseIndex((prev) => (prev < CLINICAL_CASES.length - 1 ? prev + 1 : 0));
      setCycleKey((k) => k + 1);
    }, TOTAL_CASE_MS);

    return () => {
      window.clearTimeout(toAfterTimer);
      window.clearTimeout(nextCaseTimer);
    };
  }, [activeCaseIndex, isAutoPlaying, isInView, lightboxOpen, cycleKey]);

  const selectCase = (idx: number) => {
    setActiveCaseIndex(idx);
    setPhase('before');
    setCycleKey((k) => k + 1);
  };

  const handlePrev = () => {
    const prevIdx = activeCaseIndex > 0 ? activeCaseIndex - 1 : CLINICAL_CASES.length - 1;
    selectCase(prevIdx);
  };

  const handleNext = () => {
    const nextIdx = activeCaseIndex < CLINICAL_CASES.length - 1 ? activeCaseIndex + 1 : 0;
    selectCase(nextIdx);
  };

  const handleManualPhase = (targetPhase: 'before' | 'after') => {
    setIsAutoPlaying(false);
    setPhase(targetPhase);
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

  const beforeFocus = currentCase.beforeFocus || {
    x: 50,
    y: 48,
    width: 52,
    height: 26,
    labelAr: 'موضع الحالة قبل العلاج',
    labelEn: 'Initial Condition',
  };

  const afterFocus = currentCase.afterFocus || {
    x: 50,
    y: 48,
    width: 50,
    height: 26,
    labelAr: 'النتيجة النهائية بعد العلاج',
    labelEn: 'Final Restored Result',
  };

  // Compute curved doodle arrow geometry in 400x300 space:
  // Tail enters from the nearest outer frame edge; tip points directly at each case's specific problem (beforeFocus) and stops slightly short so the issue remains uncovered
  const tx = (beforeFocus.x / 100) * 400;
  const ty = (beforeFocus.y / 100) * 300;
  const fromLeft = tx <= 204;
  const tipOffset = 10;
  const tipX = fromLeft ? tx - tipOffset : tx + tipOffset;
  const tipY = ty;
  const doodleScale = 1.95;
  // In local 0..100 doodle space, tip is at (95, 29). Position group so (95, 29) * doodleScale lands at (tipX, tipY).
  const doodleOriginX = fromLeft ? tipX - 95 * doodleScale : tipX + 95 * doodleScale;
  const doodleOriginY = tipY - 29 * doodleScale;

  return (
    <section ref={sectionRef} id="cases" className="py-2.5 sm:py-4 bg-[#ede3d2] relative overflow-hidden">
      {/* Ambient background gold glow */}
      <motion.div
        style={{ y: glowTopY }}
        className="block absolute top-1/4 -right-24 sm:-right-40 w-64 h-64 sm:w-96 sm:h-96 bg-[#d4af37]/12 rounded-full blur-[100px] sm:blur-[120px] pointer-events-none"
        aria-hidden="true"
      />
      <motion.div
        style={{ y: glowBottomY }}
        className="block absolute bottom-1/4 -left-24 sm:-left-40 w-64 h-64 sm:w-96 sm:h-96 bg-[#142319]/[0.04] rounded-full blur-[110px] sm:blur-[140px] pointer-events-none"
        aria-hidden="true"
      />

      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 relative z-10">
        {/* Section Header */}
        <ScrollReveal>
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-3 sm:mb-5 gap-3 sm:gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-[#937015] font-semibold mb-1.5 sm:mb-2">
                <Sparkles className="w-3.5 h-3.5" />
                <span>{isAr ? 'حالات قبل وبعد العلاج' : 'CLINICAL CASE ARCHIVE'}</span>
              </div>
              <h2 className="font-serif text-2xl sm:text-4xl lg:text-5xl text-[#142319] font-bold leading-tight">
                {isAr ? 'نتائج حالات مرضى د. ماريو أيوب' : 'Patient Transformations Before & After'}
              </h2>
              <p className="text-xs sm:text-sm text-[#2c4033] mt-1.5 sm:mt-2 max-w-2xl">
                {isAr
                  ? 'توثيق لحالات تم علاجها وتجميلها داخل عيادة د. ماريو أيوب'
                  : 'Real clinical photography of dental transformations completed at Dr. Mario Ayoub Clinic with highest European sterilization standards.'}
              </p>
            </div>

            {/* Quick Case Navigator & Autoplay Toggle */}
            <div className="flex items-center gap-2 self-start md:self-auto">
              <button
                type="button"
                onClick={() => {
                  setIsAutoPlaying((prev) => !prev);
                  setCycleKey((k) => k + 1);
                }}
                className="px-2.5 py-2 sm:py-2.5 rounded-xl bg-[#142319] border border-[#d4af37]/45 hover:border-[#d4af37]/80 text-[#fae8b4] shadow-sm transition-all inline-flex items-center gap-1.5 text-[11px] font-semibold"
                aria-label={isAutoPlaying ? 'Pause animation' : 'Play animation'}
              >
                {isAutoPlaying ? (
                  <Pause className="w-3.5 h-3.5 text-[#d4af37]" />
                ) : (
                  <Play className="w-3.5 h-3.5 text-[#d4af37]" />
                )}
                <span>{isAr ? (isAutoPlaying ? 'إيقاف تلقائي' : 'تشغيل تلقائي') : isAutoPlaying ? 'Pause' : 'Auto Play'}</span>
              </button>

              <button
                onClick={handlePrev}
                className="p-2 sm:p-2.5 rounded-xl bg-[#142319] border border-[#d4af37]/45 hover:border-[#d4af37]/80 text-[#fae8b4] shadow-sm transition-all"
                aria-label={isAr ? 'الحالة السابقة' : 'Previous clinical case'}
              >
                {isAr ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
              </button>
              <span className="font-mono text-xs tabular-nums text-[#937015] px-2 font-bold">
                {activeCaseIndex + 1} / {CLINICAL_CASES.length}
              </span>
              <button
                onClick={handleNext}
                className="p-2 sm:p-2.5 rounded-xl bg-[#142319] border border-[#d4af37]/45 hover:border-[#d4af37]/80 text-[#fae8b4] shadow-sm transition-all"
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
          <div
            ref={tabsContainerRef}
            className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-1.5 sm:pb-2 scrollbar-none mb-3 sm:mb-4"
          >
            {CLINICAL_CASES.map((item, index) => {
              const isSelected = activeCaseIndex === index;
              return (
                <button
                  key={item.id}
                  data-case-index={index}
                  onClick={() => selectCase(index)}
                  className={`px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-[11px] sm:text-xs font-semibold rounded-xl whitespace-nowrap transition-all duration-200 border flex items-center gap-1.5 sm:gap-2 shrink-0 ${
                    isSelected
                      ? 'bg-[#142319] text-[#fae8b4] border-[#d4af37] shadow-[0_6px_16px_rgba(20,35,25,0.18)]'
                      : 'bg-[#e4d8c3] text-[#142319] border-[#142319]/15 hover:text-[#142319] hover:bg-[#dbccb2] hover:border-[#d4af37]/60'
                  }`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-[#d4af37]" />
                  <span>{isAr ? item.titleAr : item.categoryLabel}</span>
                </button>
              );
            })}
          </div>
        </ScrollReveal>

        {/* Main Case Exhibition Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8 items-start">
          {/* Left/Center: Clean Designated Photo Stage + External Animated Arrows + External Control Bars (lg:col-span-7) */}
          <ScrollReveal delay={0.1} className="lg:col-span-7 flex flex-col gap-3 sm:gap-4 min-w-0">
            <div className="relative rounded-2xl sm:rounded-3xl overflow-hidden border border-[#d4af37]/55 bg-[#142319] shadow-[0_20px_48px_rgba(20,35,25,0.2)] transition-all duration-300 hover:border-[#d4af37]/80 hover:shadow-[0_24px_55px_rgba(212,175,55,0.24)] flex flex-col">
              {/* TOP STAGE BAR (Outside Photo — Zero Text Overlaid on Photo) */}
              <div className="px-3 sm:px-5 py-2.5 sm:py-3 bg-[#142319] border-b border-[#d4af37]/25 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`px-2.5 py-0.5 rounded-md text-[10px] sm:text-xs font-bold tracking-wider uppercase border shrink-0 transition-colors duration-300 ${
                      phase === 'before'
                        ? 'bg-[#2a1f14] text-[#fae8b4] border-[#d4af37]/60'
                        : 'bg-[#113122] text-[#8ff5d4] border-[#4ade80]/50'
                    }`}
                  >
                    {phase === 'before' ? (isAr ? 'قبل العلاج' : 'BEFORE') : isAr ? 'بعد العلاج' : 'AFTER'}
                  </span>
                  <span className="text-[11px] sm:text-xs text-[#dce8df] font-medium truncate">
                    {phase === 'before'
                      ? isAr
                        ? beforeFocus.labelAr
                        : beforeFocus.labelEn
                      : isAr
                      ? afterFocus.labelAr
                      : afterFocus.labelEn}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setLightboxOpen(true)}
                  className="px-2.5 py-1 rounded-lg bg-[#1a2d20] hover:bg-[#223a29] text-[#fae8b4] border border-[#d4af37]/40 transition-colors flex items-center gap-1.5 text-[11px] font-semibold shrink-0"
                  title={isAr ? 'عرض المقارنة بالحجم الكامل' : 'View Full Comparison'}
                >
                  <Maximize2 className="w-3.5 h-3.5 text-[#d4af37]" />
                  <span className="hidden sm:inline">{isAr ? 'تكبير' : 'Expand'}</span>
                </button>
              </div>

              {/* DESIGNATED PHOTO DISPLAY AREA — Pure Photography + External Animated Arrows Only (ZERO Static Text Overlays) */}
              <div
                ref={stageRef}
                dir="ltr"
                className="relative w-full aspect-[4/3] bg-[#101d15] overflow-hidden touch-pan-y select-none cursor-grab active:cursor-grabbing"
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
                <AnimatePresence mode="wait">
                  <motion.div
                    key={currentCase.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.65, ease: 'easeInOut' }}
                    style={{
                      transform: `translateX(${dragOffsetX}px)`,
                      transition: isDragging ? 'none' : 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
                    }}
                    className="relative w-full h-full"
                  >
                    {/* BEFORE PHOTO (Displayed Clearly First) */}
                    <motion.img
                      src={beforeImg}
                      alt={`${isAr ? currentCase.titleAr : currentCase.title} - Before`}
                      draggable={false}
                      initial={false}
                      animate={{
                        opacity: phase === 'before' ? 1 : 0,
                        scale: phase === 'before' ? 1.025 : 1.05,
                      }}
                      transition={{
                        opacity: { duration: 0.85, ease: 'easeInOut' },
                        scale: { duration: 4.5, ease: 'easeOut' },
                      }}
                      className="absolute inset-0 w-full h-full object-cover object-center contrast-[1.03] saturate-[1.03] select-none pointer-events-none"
                      loading="eager"
                      fetchPriority="high"
                      decoding="sync"
                    />

                    {/* AFTER PHOTO (Smooth Crossfade Focusing on Final Result) */}
                    <motion.img
                      src={afterImg}
                      alt={`${isAr ? currentCase.titleAr : currentCase.title} - After`}
                      draggable={false}
                      initial={false}
                      animate={{
                        opacity: phase === 'after' ? 1 : 0,
                        scale: phase === 'after' ? 1.015 : 0.99,
                      }}
                      transition={{
                        opacity: { duration: 0.9, ease: 'easeInOut' },
                        scale: { duration: 3.8, ease: 'easeOut' },
                      }}
                      className="absolute inset-0 w-full h-full object-cover object-[50%_52%] contrast-[1.03] saturate-[1.03] select-none pointer-events-none"
                      loading="eager"
                      fetchPriority="high"
                      decoding="sync"
                    />

                    {/* Luminous Light-Sweep Cue on Transition to After */}
                    <AnimatePresence>
                      {phase === 'after' && (
                        <motion.div
                          key={`sheen-${currentCase.id}`}
                          initial={{ x: '-110%', opacity: 0.7 }}
                          animate={{ x: '220%', opacity: 0 }}
                          transition={{ duration: 1.25, ease: 'easeInOut' }}
                          className="absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-[#fae8b4]/30 to-transparent skew-x-[-18deg] pointer-events-none"
                        />
                      )}
                    </AnimatePresence>

                    {/* PURE VISUAL SVG OVERLAY — External Animated Arrow Entering From Outside Frame (Zero Text) */}
                    <svg
                      viewBox="0 0 400 300"
                      preserveAspectRatio="none"
                      className="absolute inset-0 w-full h-full pointer-events-none z-20"
                      aria-hidden="true"
                    >
                      <defs>
                        <filter id="arrowGlow" x="-40%" y="-40%" width="180%" height="180%">
                          <feDropShadow dx="0" dy="1.5" stdDeviation="2.5" floodColor="#000000" floodOpacity="0.38" />
                          <feDropShadow dx="0" dy="0" stdDeviation="3" floodColor="#d4af37" floodOpacity="0.35" />
                        </filter>
                        <linearGradient id="goldArrowGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="#fff3cb" />
                          <stop offset="55%" stopColor="#d4af37" />
                          <stop offset="100%" stopColor="#fae8b4" />
                        </linearGradient>
                      </defs>

                      {/* BEFORE VISUAL CUE: Curly Doodle Arrow Entering From Nearest Outer Frame Edge Directly to Each Case's Problem */}
                      {phase === 'before' && (
                        <g key={`before-cue-${currentCase.id}-${cycleKey}`}>
                          <motion.g
                            initial={{ x: fromLeft ? -120 : 120, opacity: 0 }}
                            animate={{ x: 0, opacity: 0.56 }}
                            transition={{ delay: 0.45, duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
                            filter="url(#arrowGlow)"
                          >
                            <motion.g
                              animate={{ x: [0, fromLeft ? 5 : -5, 0] }}
                              transition={{ delay: 1.35, duration: 1.25, repeat: Infinity, ease: 'easeInOut' }}
                            >
                              <g
                                transform={`translate(${doodleOriginX}, ${doodleOriginY}) scale(${fromLeft ? doodleScale : -doodleScale}, ${doodleScale})`}
                              >
                                <motion.path
                                  d="M 4 90 C 2 62, 16 44, 34 45 C 50 46, 52 72, 36 74 C 21 75, 18 52, 26 36 C 36 16, 68 10, 95 29"
                                  fill="none"
                                  stroke="url(#goldArrowGrad)"
                                  strokeWidth="2.4"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  initial={{ pathLength: 0.25 }}
                                  animate={{ pathLength: 1 }}
                                  transition={{ delay: 0.5, duration: 0.95, ease: 'easeOut' }}
                                />
                                <motion.path
                                  d="M 90 13 L 96 29 L 83 29"
                                  fill="none"
                                  stroke="#fae8b4"
                                  strokeWidth="2.5"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  initial={{ opacity: 0, scale: 0.7 }}
                                  animate={{ opacity: 1, scale: 1 }}
                                  transition={{ delay: 1.1, duration: 0.3 }}
                                  style={{ transformOrigin: '95px 29px' }}
                                />
                              </g>
                            </motion.g>
                          </motion.g>
                        </g>
                      )}
                    </svg>
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* BOTTOM PROGRESS & CONTROL STRIP (Outside Photo — Zero Text Overlaid on Photo) */}
              <div className="relative px-3 sm:px-5 py-2.5 sm:py-3 bg-[#142319] border-t border-[#d4af37]/25 flex items-center justify-between gap-2">
                {/* Animated Dual-Phase Progress Bar along top edge of bottom bar */}
                {isAutoPlaying && isInView && !lightboxOpen && (
                  <motion.div
                    key={`progress-${activeCaseIndex}-${cycleKey}`}
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: TOTAL_CASE_MS / 1000, ease: 'linear' }}
                    style={{ transformOrigin: isAr ? 'right' : 'left' }}
                    className="absolute top-0 inset-x-0 h-[3px] bg-gradient-to-r from-[#d4af37] via-[#fae8b4] to-[#7ce8c8] pointer-events-none"
                  />
                )}

                {/* Phase Switcher */}
                <div className="flex items-center gap-1 p-0.5 rounded-xl bg-[#101d15] border border-[#d4af37]/30">
                  <button
                    type="button"
                    onClick={() => handleManualPhase('before')}
                    className={`px-3 py-1 rounded-lg text-[11px] sm:text-xs font-bold transition-all ${
                      phase === 'before'
                        ? 'bg-[#d4af37] text-[#0a120c] shadow-sm'
                        : 'text-[#dce8df] hover:text-[#fae8b4]'
                    }`}
                  >
                    {isAr ? 'قبل العلاج' : 'Before'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleManualPhase('after')}
                    className={`px-3 py-1 rounded-lg text-[11px] sm:text-xs font-bold transition-all ${
                      phase === 'after'
                        ? 'bg-[#7ce8c8] text-[#0a120c] shadow-sm'
                        : 'text-[#dce8df] hover:text-[#8ff5d4]'
                    }`}
                  >
                    {isAr ? 'بعد العلاج' : 'After'}
                  </button>
                </div>

                {/* Case Stepper */}
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handlePrev}
                    className="p-1.5 rounded-lg bg-[#1a2d20] hover:bg-[#223a29] text-[#fae8b4] border border-[#d4af37]/35 transition-colors"
                    aria-label={isAr ? 'الحالة السابقة' : 'Previous case'}
                  >
                    {isAr ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
                  </button>
                  <span className="font-mono text-[11px] sm:text-xs text-[#fae8b4] px-1.5 tabular-nums font-bold">
                    {activeCaseIndex + 1} / {CLINICAL_CASES.length}
                  </span>
                  <button
                    type="button"
                    onClick={handleNext}
                    className="p-1.5 rounded-lg bg-[#1a2d20] hover:bg-[#223a29] text-[#fae8b4] border border-[#d4af37]/35 transition-colors"
                    aria-label={isAr ? 'الحالة التالية' : 'Next case'}
                  >
                    {isAr ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>

            {/* Thumbnail Strip of All 7 Clinical Cases */}
            <div className="grid grid-cols-7 gap-1 sm:gap-2 pt-0.5 sm:pt-1">
              {CLINICAL_CASES.map((item, idx) => {
                const isSelected = activeCaseIndex === idx;
                const thumbImg = item.afterImageUrl || item.fullCaseImageUrl || item.beforeImageUrl;
                return (
                  <button
                    key={item.id}
                    onClick={() => selectCase(idx)}
                    className={`relative rounded-lg sm:rounded-xl overflow-hidden border transition-all aspect-square sm:aspect-[4/5] bg-[#142319] ${
                      isSelected
                        ? 'border-[#d4af37] ring-2 ring-[#d4af37]/50 shadow-lg scale-102'
                        : 'border-[#142319]/25 opacity-75 hover:opacity-100 hover:border-[#d4af37]/70'
                    }`}
                    aria-label={isAr ? item.titleAr : item.title}
                  >
                    {thumbImg && (
                      <img
                        src={thumbImg}
                        alt={isAr ? item.titleAr : item.title}
                        loading="eager"
                        decoding="sync"
                        className="w-full h-full object-cover object-center contrast-[1.03] saturate-[1.03]"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </ScrollReveal>

          {/* Right Column: Detailed Clinical Explanation (lg:col-span-5) */}
          <ScrollReveal delay={0.18} className="lg:col-span-5 min-w-0">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentCase.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.45, ease: 'easeOut' }}
                className="flex flex-col gap-3.5 sm:gap-5 p-4 sm:p-7 rounded-2xl sm:rounded-3xl bg-[#142319] border border-[#d4af37]/45 shadow-[0_18px_42px_rgba(20,35,25,0.18)] transition-all duration-300 hover:border-[#d4af37]/70 hover:shadow-[0_22px_48px_rgba(212,175,55,0.22)] min-w-0"
              >
                {/* Header & Category Badge */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="px-2.5 py-0.5 rounded-md bg-[#142319] text-[#fae8b4] border border-[#d4af37]/35 text-[11px] font-semibold uppercase tracking-wider">
                      0{activeCaseIndex + 1} · {isAr ? currentCase.categoryLabelAr : currentCase.categoryLabel}
                    </span>
                  </div>

                  <h3 className="font-serif text-xl sm:text-2xl text-[#f5f8f5] font-bold leading-snug">
                    {isAr ? currentCase.titleAr : currentCase.title}
                  </h3>
                </div>

                {/* Before vs After Clinical Comparison Cards */}
                <div className="space-y-3">
                  {/* BEFORE Status */}
                  <div
                    onClick={() => handleManualPhase('before')}
                    className={`p-3.5 rounded-xl border text-xs cursor-pointer transition-all ${
                      phase === 'before'
                        ? 'bg-[#2A3324] border-[#d4af37] shadow-[0_0_16px_rgba(212,175,55,0.2)]'
                        : 'bg-[#2A3324]/75 border-[#c49b27]/35 hover:border-[#d4af37]/70'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-bold text-[#e8c070] mb-1">
                      <span className="w-2 h-2 rounded-full bg-[#e8c070]" />
                      <span>{isAr ? 'الحالة قبل العلاج (Before):' : 'Initial Presentation (Before):'}</span>
                    </div>
                    {currentCase.clinicalDiagnosis && (
                      <div className="mt-1 text-xs text-[#ebe2d3] leading-relaxed">
                        <span className="font-semibold text-[#fae8b4]">{isAr ? 'التشخيص: ' : 'Diagnosis: '}</span>
                        <span>{isAr ? currentCase.clinicalDiagnosisAr : currentCase.clinicalDiagnosis}</span>
                      </div>
                    )}
                  </div>

                  {/* AFTER Status */}
                  <div
                    onClick={() => handleManualPhase('after')}
                    className={`p-3.5 rounded-xl border text-xs cursor-pointer transition-all ${
                      phase === 'after'
                        ? 'bg-[#1a3324] border-[#7ce8c8]/80 shadow-[0_0_16px_rgba(124,232,200,0.18)]'
                        : 'bg-[#142319] border-[#d4af37]/45 hover:border-[#7ce8c8]/60'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-bold text-[#fae8b4] mb-1">
                      <span className="w-2 h-2 rounded-full bg-[#7ce8c8]" />
                      <span>{isAr ? 'النتيجة بعد العلاج (After):' : 'Clinical Outcome (After):'}</span>
                    </div>
                    <p className="text-[#e3eee5] leading-relaxed">
                      {isAr ? currentCase.afterNotesAr : currentCase.afterNotes}
                    </p>
                    <div className="mt-2 text-[11px] text-[#d5e3d8]">
                      <span className="font-semibold">{isAr ? 'المادة / التقنية: ' : 'Material: '}</span>
                      <span className="text-[#fae8b4]">
                        {isAr ? currentCase.materialAr : currentCase.material}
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
                      ? `احجز كشفاً واستشارة لحالة مشابهة (${currentCase.titleAr})`
                      : `Consult Dr. Mario for This Treatment`}
                  </span>
                </button>
              </motion.div>
            </AnimatePresence>
          </ScrollReveal>
        </div>
      </div>

      {/* High-Resolution Full-Screen Lightbox Modal (Side-by-Side Before & After, Zero Overlays on Photos) */}
      {lightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/90 backdrop-blur-lg"
          onClick={() => setLightboxOpen(false)}
        >
          <div
            className="relative max-w-5xl max-h-[95vh] w-full bg-[#1a2d20] border border-[#d4af37]/50 rounded-2xl sm:rounded-3xl overflow-hidden flex flex-col shadow-[0_30px_90px_rgba(0,0,0,0.85)]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Lightbox Header */}
            <div className="p-4 bg-[#142319] border-b border-[#2b4935] flex items-center justify-between">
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
                className="p-2 rounded-full bg-[#1a2d20] hover:bg-[#203828] text-[#fae8b4] transition-colors"
                aria-label="Close image preview"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* High-Res Before & After Side-by-Side Container */}
            <div className="p-3 sm:p-5 flex-1 grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4 bg-[#101d15] overflow-auto">
              <div className="relative rounded-xl overflow-hidden border border-[#d4af37]/40 bg-[#142319] flex flex-col">
                <span className="px-3 py-1.5 bg-[#2a1f14] text-[#fae8b4] text-xs font-bold border-b border-[#d4af37]/30">
                  {isAr ? 'قبل العلاج (Before)' : 'Before Treatment'}
                </span>
                <div className="flex-1 flex items-center justify-center p-2">
                  <img
                    src={beforeImg}
                    alt={`${currentCase.title} Before`}
                    className="max-h-[55vh] w-auto max-w-full rounded-lg object-contain"
                  />
                </div>
              </div>

              <div className="relative rounded-xl overflow-hidden border border-[#7ce8c8]/50 bg-[#142319] flex flex-col">
                <span className="px-3 py-1.5 bg-[#113122] text-[#8ff5d4] text-xs font-bold border-b border-[#7ce8c8]/30">
                  {isAr ? 'بعد العلاج (After)' : 'After Treatment'}
                </span>
                <div className="flex-1 flex items-center justify-center p-2">
                  <img
                    src={afterImg}
                    alt={`${currentCase.title} After`}
                    className="max-h-[55vh] w-auto max-w-full rounded-lg object-contain"
                  />
                </div>
              </div>
            </div>

            {/* Lightbox Footer with Quick Booking */}
            <div className="p-3.5 bg-[#142319] border-t border-[#2b4935] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
              <span className="text-[#dce8df]">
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
