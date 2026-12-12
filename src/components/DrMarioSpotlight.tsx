import React, { useRef } from 'react';
import { CLINIC_INFO } from '../data/clinicData';
import { Language } from '../types';
import { Award, CheckCircle2, PhoneCall, MapPin, Clock, MessageSquare, ExternalLink } from 'lucide-react';
import { motion, useScroll, useTransform } from 'motion/react';
import { ScrollReveal, GoldLineReveal } from './ScrollReveal';
import { SCROLL_MOTION } from '../lib/motionConfig';

interface DrMarioSpotlightProps {
  lang: Language;
  onOpenBooking: () => void;
}

export const DrMarioSpotlight: React.FC<DrMarioSpotlightProps> = ({ lang, onOpenBooking }) => {
  const isAr = lang === 'ar';
  const sectionRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });
  const glowY = useTransform(scrollYProgress, [0, 1], [-45, 45]);

  return (
    <section ref={sectionRef} id="doctor" className="py-10 sm:py-16 md:py-24 bg-[#0c160f] relative overflow-hidden">
      {/* Subtle gold ambient glow */}
      <motion.div
        style={{ y: glowY }}
        className="hidden sm:block absolute top-1/2 right-0 -translate-y-1/2 w-96 h-96 bg-[#d4af37]/6 rounded-full blur-[140px] pointer-events-none"
        aria-hidden="true"
      />

      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-10 lg:gap-14 items-start">
          {/* Left Column: Doctor Biography & Philosophy */}
          <ScrollReveal className="lg:col-span-6 space-y-4 sm:space-y-6 min-w-0">
            <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-[#d4af37] font-semibold">
              <Award className="w-3.5 h-3.5" />
              <span>{isAr ? 'الطبيب والمؤسس' : 'FOUNDER & CLINICAL DIRECTOR'}</span>
            </div>

            <div>
              <h2 className="font-serif text-2xl sm:text-4xl text-[#f3f7f4] leading-tight">
                {isAr ? CLINIC_INFO.doctorNameAr : CLINIC_INFO.doctorName}
              </h2>
              <p className="text-xs sm:text-sm text-[#d4af37] font-medium mt-1">
                {isAr
                  ? 'رعاية متكاملة لجميع خدمات الأسنان وتجميل الابتسامة'
                  : 'Comprehensive Dental Care & Advanced Aesthetic Implantology'}
              </p>
            </div>

            <p className="text-[#b2c6b6] text-xs sm:text-base leading-relaxed">
              {isAr
                ? 'يتبنى دكتور ماريو أيوب فلسفة طبية تقوم على التناغم التام بين صحة الفم والأسنان البيولوجية والجمال الطبيعي للوجه. باستخدام أحدث تقنيات تصميم الابتسامة الرقمي (DSD) والنحت المجهري، نضمن لك علاجاً خالياً من الألم مع أعلى مستويات الدقة والمتانة للتركيبات وعدسات الأسنان.'
                : 'Dr. Mario Ayoub bridges the boundary between dental biology and fine art. By employing microscopic tooth-preserving preparations, digital 3D face analysis, and biocompatible Swiss ceramics, each patient receives a tailor-made smile designed to last a lifetime.'}
            </p>

            <p className="text-[#d6e4d9] text-xs sm:text-sm leading-relaxed border-s-2 border-[#d4af37]/60 ps-3 py-0.5">
              {isAr ? (
                <>
                  <strong className="text-[#fae8b4] font-semibold">يعمل د. ماريو أيوب أيضاً في: </strong>
                  <span>مستشفى العجمي التخصصي · مستوصف سان سيريل · مستوصف سانت آن</span>
                </>
              ) : (
                <>
                  <strong className="text-[#fae8b4] font-semibold">Dr. Mario Ayoub also practices at: </strong>
                  <span>Al Ajami Specialized Hospital · Saint Cyril Polyclinic · Saint Anne Polyclinic</span>
                </>
              )}
            </p>

            {/* Primary CTA & Direct Communication Channels */}
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 sm:gap-3 pt-1">
              <button
                onClick={onOpenBooking}
                className="col-span-2 sm:col-span-1 w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 sm:px-6 py-2.5 sm:py-3 rounded-xl text-xs sm:text-sm uppercase tracking-wider font-semibold text-[#0a120c] bg-gradient-to-r from-[#fae8b4] via-[#d4af37] to-[#c59b27] hover:from-[#fff0c8] hover:via-[#ebd074] hover:to-[#d4af37] transition-all duration-200 shadow-[0_4px_16px_rgba(212,175,55,0.25)]"
              >
                <span className="truncate">{isAr ? 'حجز موعد كشف مع د. ماريو' : 'Schedule Consultation with Dr. Mario'}</span>
              </button>

              <a
                href={CLINIC_INFO.whatsappDirect}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 sm:gap-2 py-2.5 sm:py-3 px-3 sm:px-4 rounded-xl bg-[#132718] hover:bg-[#1a3521] border border-[#2e5938] hover:border-[#d4af37]/50 text-[11px] sm:text-xs font-semibold text-[#e8f3ea] transition-all duration-200"
              >
                <MessageSquare className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#25D366] shrink-0" />
                <span className="truncate">{isAr ? 'تواصل عبر واتساب' : 'Direct WhatsApp'}</span>
              </a>

              <a
                href={`tel:${CLINIC_INFO.phone}`}
                className="inline-flex items-center justify-center gap-1.5 sm:gap-2 py-2.5 sm:py-3 px-3 sm:px-4 rounded-xl bg-[#16271a] hover:bg-[#1f3725] border border-[#d4af37]/30 hover:border-[#d4af37]/60 text-[11px] sm:text-xs font-semibold text-[#fae8b4] transition-all duration-200"
              >
                <PhoneCall className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#d4af37] shrink-0" />
                <span className="truncate">{isAr ? 'اتصال مباشر بالعيادة' : 'Call 01118628855'}</span>
              </a>
            </div>
            <GoldLineReveal className="mt-2" />
          </ScrollReveal>

          {/* Right Column: Official Credentials & Clinic Logistics */}
          <div className="lg:col-span-6 space-y-3.5 sm:space-y-5 min-w-0">
            {/* Official Credentials Checklist */}
            <div className="grid grid-cols-2 gap-2 sm:gap-3">
              {CLINIC_INFO.credentials.map((cred, idx) => (
                <ScrollReveal key={idx} delay={idx * SCROLL_MOTION.stagger} className="min-w-0 flex">
                  <div
                    className="w-full flex items-start gap-2 p-2.5 sm:p-3.5 rounded-xl bg-[#0f1b13] border border-[#d4af37]/20 transition-all duration-300 hover:-translate-y-1 hover:border-[#d4af37]/55 hover:shadow-[0_10px_28px_rgba(212,175,55,0.18)] text-[11px] sm:text-xs text-[#dce7de] min-w-0"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#d4af37] shrink-0 mt-0.5" />
                    <span className="font-medium leading-snug">
                      {isAr ? cred.titleAr : cred.title}
                    </span>
                  </div>
                </ScrollReveal>
              ))}
            </div>

            {/* Clinic Logistics & Location Box */}
            <ScrollReveal delay={0.22}>
              <div className="p-3 sm:p-4 rounded-xl bg-[#112115] border border-[#d4af37]/30 transition-all duration-300 hover:-translate-y-1 hover:border-[#d4af37]/60 hover:shadow-[0_12px_32px_rgba(212,175,55,0.18)] space-y-2.5 text-[11px] sm:text-xs">
              <div className="flex items-start justify-between gap-2 text-[#cad8cc]">
                <div className="flex items-start gap-2 min-w-0">
                  <MapPin className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#d4af37] shrink-0 mt-0.5" />
                  <span className="leading-relaxed break-words">
                    <strong className="text-[#fae8b4]">{isAr ? 'العنوان: ' : 'Address: '}</strong>
                    {isAr ? CLINIC_INFO.addressAr : CLINIC_INFO.address}
                  </span>
                </div>
                <a
                  href={CLINIC_INFO.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 p-1 rounded bg-[#162e1d] hover:bg-[#1f3d28] text-[#fae8b4] transition-colors"
                  title="Google Maps"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
              <div className="flex items-start sm:items-center gap-2 text-[#cad8cc] pt-2 border-t border-[#1a3321]">
                <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#d4af37] shrink-0 mt-0.5 sm:mt-0" />
                <span className="leading-relaxed">
                  <strong className="text-[#fae8b4]">{isAr ? 'المواعيد: ' : 'Hours: '}</strong>
                  {isAr ? CLINIC_INFO.workingHoursAr : CLINIC_INFO.workingHours}
                </span>
              </div>
            </div>
            </ScrollReveal>
          </div>
        </div>
      </div>
    </section>
  );
};
