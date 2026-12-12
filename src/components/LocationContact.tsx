import React from 'react';
import { CLINIC_INFO } from '../data/clinicData';
import { Language } from '../types';
import { MapPin, Phone, Clock, MessageSquare, ExternalLink, Navigation, Sparkles, ShieldCheck } from 'lucide-react';
import { ScrollReveal, GoldLineReveal } from './ScrollReveal';

interface LocationContactProps {
  lang: Language;
  onOpenBooking: () => void;
}

export const LocationContact: React.FC<LocationContactProps> = ({ lang, onOpenBooking }) => {
  const isAr = lang === 'ar';

  return (
    <section id="location" className="py-10 sm:py-16 md:py-24 bg-[#0a120c] relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-10 lg:gap-12 items-center">
          {/* Left Details (lg:col-span-5) */}
          <ScrollReveal className="lg:col-span-5 space-y-4 sm:space-y-6 min-w-0">
            <div>
              <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-[#d4af37] font-semibold mb-1.5 sm:mb-2">
                <MapPin className="w-3.5 h-3.5" />
                <span>{isAr ? 'الموقع وجدول المواعيد' : 'PRACTICE LOCATION & SCHEDULE'}</span>
              </div>
              <h2 className="font-serif text-2xl sm:text-4xl text-[#f3f7f4] leading-tight">
                {isAr ? 'عيادة د. ماريو أيوب لطب الأسنان' : 'Clinic Location & Consultation Hours'}
              </h2>
              <p className="text-xs sm:text-sm text-[#9eb4a3] mt-1.5 sm:mt-2 leading-relaxed">
                {isAr
                  ? 'نستخدم أحدث التقنيات ونلتزم بأعلى معايير التعقيم. تقع العيادة في موقع مميز بشارع البيطاش الرئيسي، بجوار عصير مكة بعد بنك مصر.'
                  : 'We use the latest technologies and maintain the highest standards of sterilization. Conveniently located on El-Bitash Main Street in Alexandria.'}
              </p>
            </div>

            {/* Address & Hours Card */}
            <div className="p-3.5 sm:p-5 rounded-2xl bg-[#0f1d13] border border-[#d4af37]/25 transition-all duration-300 hover:-translate-y-1 hover:border-[#d4af37]/55 hover:shadow-[0_12px_32px_rgba(212,175,55,0.18)] space-y-3 sm:space-y-3.5 text-[11px] sm:text-xs">
              <div className="flex items-start gap-2.5 sm:gap-3">
                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-[#193321] border border-[#d4af37]/30 flex items-center justify-center shrink-0 text-[#fae8b4]">
                  <MapPin className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#d4af37]" />
                </div>
                <div className="min-w-0">
                  <span className="font-semibold text-[#f5f8f5] block mb-0.5">
                    {isAr ? 'العنوان المعتمد على خرائط جوجل:' : 'Google Maps Location:'}
                  </span>
                  <p className="text-[#c1d5c5] leading-relaxed break-words">
                    {isAr ? CLINIC_INFO.addressAr : CLINIC_INFO.address}
                  </p>
                  <p className="text-[10px] sm:text-[11px] text-[#d4af37] mt-1 font-medium">
                    {isAr ? 'عيادات الفريدة - بعد بنك مصر بجوار عصير مكة - الدور الأول' : 'Al-Farida Clinics, next to Makkah Juice after Banque Misr - 1st Floor'}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5 sm:gap-3 pt-2.5 sm:pt-3 border-t border-[#1a3321]">
                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-[#193321] border border-[#d4af37]/30 flex items-center justify-center shrink-0 text-[#fae8b4]">
                  <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#d4af37]" />
                </div>
                <div className="min-w-0">
                  <span className="font-semibold text-[#f5f8f5] block mb-0.5">
                    {isAr ? 'مواعيد وجدول عمل العيادة:' : 'Clinic Working Schedule:'}
                  </span>
                  <p className="text-[#c1d5c5] font-medium leading-relaxed">
                    {isAr ? CLINIC_INFO.workingHoursAr : CLINIC_INFO.workingHours}
                  </p>
                  <span className="text-[10px] sm:text-[11px] text-[#9eb6a3]">
                    {isAr ? 'حجز مسبق لتنسيق الوقت دون أي انتظار' : 'Appointments scheduled to guarantee zero waiting room delay'}
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-2.5 sm:gap-3 pt-2.5 sm:pt-3 border-t border-[#1a3321]">
                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-[#193321] border border-[#d4af37]/30 flex items-center justify-center shrink-0 text-[#fae8b4]">
                  <Phone className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#d4af37]" />
                </div>
                <div className="min-w-0">
                  <span className="font-semibold text-[#f5f8f5] block mb-0.5">
                    {isAr ? 'هاتف وواتساب العيادة المباشر:' : 'Direct Phone & WhatsApp:'}
                  </span>
                  <a
                    href={`tel:${CLINIC_INFO.phone}`}
                    className="font-mono text-sm text-[#fae8b4] font-bold tracking-wider hover:underline block"
                  >
                    {CLINIC_INFO.phone}
                  </a>
                </div>
              </div>
            </div>

            {/* Direct Communication Buttons */}
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 sm:gap-3">
              <a
                href={CLINIC_INFO.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#fae8b4] via-[#d4af37] to-[#c59b27] text-[#0a120c] text-xs font-semibold tracking-wide transition-all shadow-[0_4px_16px_rgba(212,175,55,0.25)] hover:shadow-[0_6px_22px_rgba(212,175,55,0.4)]"
              >
                <Navigation className="w-4 h-4 text-[#0a120c]" />
                <span>{isAr ? 'الاتجاهات عبر خرائط جوجل' : 'Open in Google Maps'}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>

              <a
                href={CLINIC_INFO.whatsappDirect}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2.5 rounded-xl bg-[#25D366] hover:bg-[#20bd5c] text-[#0a120c] text-xs font-semibold tracking-wide transition-all shadow-[0_4px_16px_rgba(37,211,102,0.25)]"
              >
                <MessageSquare className="w-4 h-4 shrink-0" />
                <span className="truncate">{isAr ? 'واتساب العيادة' : 'WhatsApp Us'}</span>
              </a>

              <button
                onClick={onOpenBooking}
                className="inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2.5 rounded-xl bg-[#14261a] hover:bg-[#1d3725] border border-[#d4af37]/30 hover:border-[#d4af37]/60 text-[#fae8b4] text-xs font-semibold tracking-wide transition-colors"
              >
                <span className="truncate">{isAr ? 'حجز موعد كشف' : 'Book Visit'}</span>
              </button>
            </div>
            <GoldLineReveal />
          </ScrollReveal>

          {/* Right Map Preview & Sterilization Assurance (lg:col-span-7) */}
          <ScrollReveal delay={0.14} className="lg:col-span-7 min-w-0">
            <div className="relative rounded-2xl overflow-hidden border border-[#d4af37]/30 bg-[#0d1710] shadow-[0_20px_50px_rgba(0,0,0,0.8)] transition-all duration-300 hover:-translate-y-1 hover:border-[#d4af37]/55 hover:shadow-[0_24px_55px_rgba(212,175,55,0.18)] p-3 sm:p-6 space-y-3 sm:space-y-5">
              {/* Interactive Google Maps Target Card */}
              <div className="relative rounded-xl overflow-hidden min-h-[185px] sm:aspect-[16/9] bg-[#122216] border border-[#1e3825] flex flex-col items-center justify-center px-3.5 py-4 sm:p-6 text-center">
                <div
                  className="absolute inset-0 opacity-20 bg-[radial-gradient(#d4af37_1px,transparent_1px)] [background-size:16px_16px]"
                  aria-hidden="true"
                />

                <div className="relative z-10 flex flex-col items-center space-y-2.5 sm:space-y-3 w-full max-w-md">
                  <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-[#1e3b26] border-2 border-[#d4af37] shadow-[0_0_20px_rgba(212,175,55,0.6)] flex items-center justify-center text-[#fae8b4] shrink-0">
                    <MapPin className="w-5 h-5 sm:w-6 sm:h-6 text-[#fae8b4] animate-bounce" />
                  </div>
                  <div className="w-full min-w-0">
                    <h3 className="font-serif text-base sm:text-xl text-[#fae8b4] font-semibold leading-snug">
                      {isAr ? CLINIC_INFO.clinicTitleAr : CLINIC_INFO.clinicTitle}
                    </h3>
                    <p className="text-[11px] sm:text-xs text-[#cadacd] mt-1 leading-relaxed break-words">
                      {isAr
                        ? 'شارع البيطاش الرئيسي - عيادات الفريدة - بعد بنك مصر بجوار عصير مكة - الدور الأول'
                        : 'El-Bitash Main St., Al-Farida Clinics, next to Makkah Juice, after Banque Misr - 1st Floor'}
                    </p>
                  </div>

                  <a
                    href={CLINIC_INFO.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-xl bg-[#0a140d]/90 hover:bg-[#152a1b] border border-[#d4af37]/50 text-[11px] sm:text-xs font-semibold text-[#f5f8f5] shadow-lg transition-colors"
                  >
                    <Navigation className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#d4af37] shrink-0" />
                    <span className="truncate">{isAr ? 'عرض الموقع الدقيق على Google Maps' : 'View Exact Location on Google Maps'}</span>
                    <ExternalLink className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#d4af37] shrink-0" />
                  </a>
                </div>
              </div>

              {/* Technologies & Sterilization Assurance */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-3 text-[11px] sm:text-xs text-[#cad8cc]">
                <div className="p-2.5 sm:p-3 rounded-xl bg-[#122015] border border-[#1b3121] transition-all duration-300 hover:-translate-y-1 hover:border-[#d4af37]/50 hover:shadow-[0_8px_22px_rgba(212,175,55,0.15)] flex items-center gap-2">
                  <ShieldCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#d4af37] shrink-0" />
                  <span className="leading-snug">{isAr ? 'أعلى معايير التعقيم الأوروبية' : 'Highest Sterilization Standards'}</span>
                </div>
                <div className="p-2.5 sm:p-3 rounded-xl bg-[#122015] border border-[#1b3121] transition-all duration-300 hover:-translate-y-1 hover:border-[#d4af37]/50 hover:shadow-[0_8px_22px_rgba(212,175,55,0.15)] flex items-center gap-2">
                  <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#d4af37] shrink-0" />
                  <span className="leading-snug">{isAr ? 'أحدث التقنيات وأجهزة الروتاري' : 'Latest Dental Technologies'}</span>
                </div>
                <div className="col-span-2 sm:col-span-1 p-2.5 sm:p-3 rounded-xl bg-[#122015] border border-[#1b3121] transition-all duration-300 hover:-translate-y-1 hover:border-[#d4af37]/50 hover:shadow-[0_8px_22px_rgba(212,175,55,0.15)] flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#d4af37] shrink-0" />
                  <span className="leading-snug">
                    {isAr ? (
                      <>
                        السبت، الإثنين، الثلاثاء: 5–10 م
                        <br />
                        الأحد، الأربعاء، الخميس: 2–8 م · الجمعة: إجازة
                      </>
                    ) : (
                      <>
                        Sat, Mon, Tue: 5–10 PM
                        <br />
                        Sun, Wed, Thu: 2–8 PM · Fri: Off
                      </>
                    )}
                  </span>
                </div>
              </div>
            </div>
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
};
