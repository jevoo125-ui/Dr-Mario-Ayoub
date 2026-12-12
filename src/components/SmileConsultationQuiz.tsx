import React, { useState } from 'react';
import { Language, ServiceItem } from '../types';
import { CLINICAL_SERVICES } from '../data/clinicData';
import { Sparkles, Check, ArrowRight, RotateCcw, Calendar } from 'lucide-react';
import { ScrollReveal } from './ScrollReveal';

interface SmileConsultationQuizProps {
  lang: Language;
  onBookRecommended: (serviceId: string, notes: string) => void;
}

export const SmileConsultationQuiz: React.FC<SmileConsultationQuizProps> = ({
  lang,
  onBookRecommended,
}) => {
  const isAr = lang === 'ar';
  const [step, setStep] = useState(1);
  const [selectedGoal, setSelectedGoal] = useState<string>('hollywood');
  const [selectedTimeline, setSelectedTimeline] = useState<string>('soon');
  const [selectedComfort, setSelectedComfort] = useState<string>('gentle');

  const goals = [
    {
      id: 'hollywood',
      label: isAr ? 'ابتسامة هوليوود المتكاملة (تغيير شامل)' : 'Complete Hollywood Smile Makeover',
      desc: isAr ? 'إغلاق الفراغات، تعديل الحواف، ولون ناصع ودائم' : 'Fix gaps, uneven shapes, and permanent pearly white shade',
      serviceId: 'hollywood-veneers',
    },
    {
      id: 'implant',
      label: isAr ? 'تعويض سن أو أضراس مفقودة' : 'Replace Missing Tooth / Teeth',
      desc: isAr ? 'زراعة فورية موجهة بدون شق جراحي' : 'Flapless guided computer implant with natural chewing strength',
      serviceId: 'guided-implants',
    },
    {
      id: 'alignment',
      label: isAr ? 'تعديل اعوجاج وتزاحم الأسنان' : 'Straighten Teeth Discretely',
      desc: isAr ? 'تقويم شفاف غير مرئي بدون أسلاك معدنية' : 'Removable invisible polymer aligners without metal brackets',
      serviceId: 'clear-aligners',
    },
    {
      id: 'scaling',
      label: isAr ? 'تنظيف وتلميع وإزالة الجير' : 'Dental Scaling & Stain Polishing',
      desc: isAr ? 'إزالة ترسبات الجير بالموجات الصوتية ونظافة تامة للثة' : 'Ultrasonic calculus removal and stain polishing',
      serviceId: 'scaling-polishing',
    },
    {
      id: 'prosthetics',
      label: isAr ? 'تركيبات ثابتة ومتحركة (تيجان وجسور)' : 'Fixed Crowns, Bridges & Dentures',
      desc: isAr ? 'تيجان زيركون وإعادة كفاءة المضغ وتأهيل الأسنان' : 'Zirconia crowns, bridges, and durable prosthetics',
      serviceId: 'prosthetics',
    },
  ];

  const timelines = [
    { id: 'urgent', label: isAr ? 'في أقرب وقت ممكن (هذا الأسبوع)' : 'As soon as possible (This week)' },
    { id: 'soon', label: isAr ? 'خلال أسبوعين إلى شهر' : 'Within 2 to 4 weeks' },
    { id: 'event', label: isAr ? 'لدي مناسبة أو فرح قادم' : 'Preparing for upcoming wedding/special event' },
  ];

  const comfortPreferences = [
    { id: 'gentle', label: isAr ? 'أفضل علاج بدون أي ألم وتقنية لطيفة' : 'Maximum comfort & gentle, pain-free technique' },
    { id: 'preview', label: isAr ? 'أرغب برؤية شكل أسناني ثلاثي الأبعاد أولاً' : 'I want to see a 3D digital simulation first' },
    { id: 'express', label: isAr ? 'أفضل أقل عدد ممكن من الزيارات' : 'Prefer minimal sessions / express delivery' },
  ];

  // Matched recommendation based on goal
  const matchedService = CLINICAL_SERVICES.find((s) => s.id === (
    selectedGoal === 'hollywood' ? 'hollywood-veneers' :
    selectedGoal === 'scaling' ? 'scaling-polishing' :
    selectedGoal === 'prosthetics' ? 'prosthetics' :
    selectedGoal === 'implant' ? 'guided-implants' : 'clear-aligners'
  )) || CLINICAL_SERVICES[0];

  const handleFinish = () => {
    const consultationNotes = `Virtual Assessment: Goal: ${selectedGoal}, Timeline: ${selectedTimeline}, Preference: ${selectedComfort}`;
    onBookRecommended(matchedService.id, consultationNotes);
  };

  const handleReset = () => {
    setStep(1);
    setSelectedGoal('hollywood');
    setSelectedTimeline('soon');
    setSelectedComfort('gentle');
  };

  return (
    <section className="py-10 sm:py-16 md:py-24 bg-[#0a130c] relative overflow-hidden">
      <div className="max-w-4xl mx-auto px-3 sm:px-6 lg:px-8">
        <ScrollReveal>
          <div className="rounded-2xl sm:rounded-3xl p-4 sm:p-10 bg-gradient-to-b from-[#14261a] to-[#0d1810] border border-[#d4af37]/30 shadow-[0_20px_50px_rgba(0,0,0,0.7)] transition-all duration-300 hover:-translate-y-1 hover:border-[#d4af37]/55 hover:shadow-[0_24px_55px_rgba(212,175,55,0.2)]">
          {/* Header */}
          <div className="text-center max-w-xl mx-auto mb-5 sm:mb-8">
            <div className="inline-flex items-center gap-2 text-[11px] sm:text-xs uppercase tracking-widest text-[#d4af37] font-semibold mb-1.5 sm:mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isAr ? 'تقييم الابتسامة التفاعلي' : 'VIRTUAL SMILE CONSULTATION'}</span>
            </div>
            <h2 className="font-serif text-xl sm:text-3xl lg:text-4xl text-[#f3f7f4] leading-tight">
              {isAr ? 'اكتشف خطة العلاج المثالية لابتسامتك' : 'Discover Your Personalized Smile Blueprint'}
            </h2>
            <p className="text-xs sm:text-sm text-[#9eb5a3] mt-1.5 sm:mt-2">
              {isAr
                ? 'أجب عن 3 أسئلة سريعة ليقدم لك د. ماريو التوصية السريرية الأنسب لحالتك'
                : 'Answer 3 brief questions to receive Dr. Mario Ayoub’s customized clinical treatment path'}
            </p>
          </div>

          {/* Progress Indicator */}
          <div className="flex items-center justify-center gap-2.5 sm:gap-3 mb-5 sm:mb-8">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  step === i
                    ? 'w-10 bg-[#d4af37]'
                    : step > i
                    ? 'w-5 bg-[#3c6145]'
                    : 'w-5 bg-[#1a2d1e]'
                }`}
              />
            ))}
          </div>

          {/* Step 1: Goal */}
          {step === 1 && (
            <div className="space-y-3 sm:space-y-4">
              <p className="text-xs sm:text-sm font-medium text-[#fae8b4] text-center mb-2 sm:mb-4">
                {isAr ? '١. ما هو هدفك الأساسي لابتسامتك؟' : '1. What is your primary aesthetic or restorative goal?'}
              </p>
              <div className="grid grid-cols-2 gap-2 sm:gap-3">
                {goals.map((g) => (
                  <button
                    key={g.id}
                    onClick={() => setSelectedGoal(g.id)}
                    className={`min-w-0 last:odd:col-span-2 p-2.5 sm:p-4 rounded-xl text-left transition-all duration-200 border flex flex-col justify-between ${
                      selectedGoal === g.id
                        ? 'bg-[#1b3623] border-[#d4af37] shadow-[0_0_15px_rgba(212,175,55,0.25)] text-[#f5f8f5]'
                        : 'bg-[#0f1b13] border-[#d4af37]/15 hover:border-[#d4af37]/40 text-[#c2d4c6]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-1">
                      <span className="font-serif text-xs sm:text-base font-semibold text-[#f5f8f5] leading-snug">
                        {g.label}
                      </span>
                      {selectedGoal === g.id && (
                        <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#d4af37] shrink-0 mt-0.5" />
                      )}
                    </div>
                    <span className="text-[10px] sm:text-xs text-[#9eb5a3] mt-1.5 sm:mt-2 line-clamp-2 sm:line-clamp-none leading-snug">
                      {g.desc}
                    </span>
                  </button>
                ))}
              </div>
              <div className="flex justify-end pt-4">
                <button
                  onClick={() => setStep(2)}
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#fae8b4] via-[#d4af37] to-[#c59b27] text-[#0a120c] font-semibold text-xs tracking-wider uppercase flex items-center gap-2 hover:shadow-[0_4px_16px_rgba(212,175,55,0.3)] transition-all"
                >
                  <span>{isAr ? 'التالي' : 'Continue'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Step 2: Timeline */}
          {step === 2 && (
            <div className="space-y-4">
              <p className="text-sm font-medium text-[#fae8b4] text-center mb-4">
                {isAr ? '٢. ما هو الوقت المفضل لبدء العلاج؟' : '2. What is your preferred start timeline?'}
              </p>
              <div className="space-y-2.5 max-w-lg mx-auto">
                {timelines.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setSelectedTimeline(t.id)}
                    className={`w-full p-4 rounded-xl text-left transition-all duration-200 border flex items-center justify-between ${
                      selectedTimeline === t.id
                        ? 'bg-[#1b3623] border-[#d4af37] shadow-[0_0_15px_rgba(212,175,55,0.25)] text-[#f5f8f5]'
                        : 'bg-[#0f1b13] border-[#d4af37]/15 hover:border-[#d4af37]/40 text-[#c2d4c6]'
                    }`}
                  >
                    <span className="text-sm font-medium">{t.label}</span>
                    {selectedTimeline === t.id && (
                      <Check className="w-4 h-4 text-[#d4af37] shrink-0" />
                    )}
                  </button>
                ))}
              </div>
              <div className="flex justify-between pt-4">
                <button
                  onClick={() => setStep(1)}
                  className="px-4 py-2 text-xs text-[#a0b6a3] hover:text-[#fae8b4] transition-colors"
                >
                  {isAr ? 'السابق' : 'Back'}
                </button>
                <button
                  onClick={() => setStep(3)}
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#fae8b4] via-[#d4af37] to-[#c59b27] text-[#0a120c] font-semibold text-xs tracking-wider uppercase flex items-center gap-2 hover:shadow-[0_4px_16px_rgba(212,175,55,0.3)] transition-all"
                >
                  <span>{isAr ? 'التالي' : 'Continue'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Step 3: Comfort & Preferences */}
          {step === 3 && (
            <div className="space-y-4">
              <p className="text-sm font-medium text-[#fae8b4] text-center mb-4">
                {isAr ? '٣. ما الذي يهمك أكثر أثناء جلسات العلاج؟' : '3. What matters most during your clinical visits?'}
              </p>
              <div className="space-y-2.5 max-w-lg mx-auto">
                {comfortPreferences.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => setSelectedComfort(c.id)}
                    className={`w-full p-4 rounded-xl text-left transition-all duration-200 border flex items-center justify-between ${
                      selectedComfort === c.id
                        ? 'bg-[#1b3623] border-[#d4af37] shadow-[0_0_15px_rgba(212,175,55,0.25)] text-[#f5f8f5]'
                        : 'bg-[#0f1b13] border-[#d4af37]/15 hover:border-[#d4af37]/40 text-[#c2d4c6]'
                    }`}
                  >
                    <span className="text-sm font-medium">{c.label}</span>
                    {selectedComfort === c.id && (
                      <Check className="w-4 h-4 text-[#d4af37] shrink-0" />
                    )}
                  </button>
                ))}
              </div>
              <div className="flex justify-between pt-4">
                <button
                  onClick={() => setStep(2)}
                  className="px-4 py-2 text-xs text-[#a0b6a3] hover:text-[#fae8b4] transition-colors"
                >
                  {isAr ? 'السابق' : 'Back'}
                </button>
                <button
                  onClick={() => setStep(4)}
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#fae8b4] via-[#d4af37] to-[#c59b27] text-[#0a120c] font-semibold text-xs tracking-wider uppercase flex items-center gap-2 hover:shadow-[0_4px_16px_rgba(212,175,55,0.3)] transition-all"
                >
                  <span>{isAr ? 'عرض توصية د. ماريو' : 'See Dr. Mario’s Recommendation'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Step 4: Personalized Recommendation */}
          {step === 4 && (
            <div className="space-y-6 text-center max-w-xl mx-auto">
              <div className="w-12 h-12 rounded-full bg-[#1e3d26] border border-[#d4af37]/40 flex items-center justify-center mx-auto text-[#fae8b4]">
                <Sparkles className="w-6 h-6 text-[#d4af37]" />
              </div>

              <div>
                <span className="text-xs uppercase tracking-widest text-[#d4af37] font-semibold">
                  {isAr ? 'التوصية السريرية المخصصة لك' : 'YOUR CLINICAL RECOMMENDATION'}
                </span>
                <h3 className="font-serif text-2xl sm:text-3xl text-[#f3f7f4] mt-1">
                  {isAr ? matchedService.titleAr : matchedService.title}
                </h3>
                <p className="text-xs text-[#a0b8a5] mt-1 font-medium">
                  {isAr ? matchedService.subtitleAr : matchedService.subtitle}
                </p>
              </div>

              <div className="p-4 rounded-xl bg-[#0e1911] border border-[#d4af37]/25 text-xs text-[#cfded3] text-left space-y-2">
                <p className="leading-relaxed">
                  {isAr ? matchedService.descriptionAr : matchedService.description}
                </p>
                <div className="pt-2 border-t border-[#1a3320] flex flex-wrap items-center justify-between gap-2 text-[#fae8b4]">
                  <span>{isAr ? 'المدة المتوقعة:' : 'Estimated Sessions:'} {isAr ? matchedService.durationAr : matchedService.duration}</span>
                  <span>{isAr ? 'الضمان:' : 'Guarantee:'} {isAr ? matchedService.guaranteeAr : matchedService.guarantee}</span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                <button
                  onClick={handleFinish}
                  className="w-full sm:w-auto px-6 py-3 rounded-xl bg-gradient-to-r from-[#fae8b4] via-[#d4af37] to-[#c59b27] text-[#0a120c] font-semibold text-xs tracking-wider uppercase flex items-center justify-center gap-2 shadow-[0_6px_20px_rgba(212,175,55,0.3)] hover:scale-102 transition-all"
                >
                  <Calendar className="w-4 h-4 text-[#0a120c]" />
                  <span>{isAr ? 'حجز موعد بناءً على هذا التقييم' : 'Book with This Recommendation'}</span>
                </button>

                <button
                  onClick={handleReset}
                  className="w-full sm:w-auto px-4 py-3 rounded-xl bg-[#122216] border border-[#d4af37]/25 text-[#a0b8a5] hover:text-[#fae8b4] text-xs font-medium flex items-center justify-center gap-1.5 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{isAr ? 'إعادة التقييم' : 'Start Over'}</span>
                </button>
              </div>
            </div>
          )}
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
};
