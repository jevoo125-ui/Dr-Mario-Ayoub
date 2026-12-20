import React from 'react';
import { CLINIC_INFO } from '../data/clinicData';
import { Language } from '../types';
import { MapPin, Clock, ExternalLink, Navigation } from 'lucide-react';
import { ScrollReveal, GoldLineReveal } from './ScrollReveal';

const WhatsAppIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path d="M12.031 2c-5.516 0-9.969 4.453-9.969 9.969 0 1.766.469 3.484 1.344 5l-1.406 5.156 5.281-1.375c1.469.797 3.109 1.219 4.75 1.219 5.516 0 9.969-4.453 9.969-9.969S17.547 2 12.031 2zm5.813 14.125c-.25.703-1.438 1.344-2 1.422-.516.078-1.172.109-1.891-.125-.438-.141-1-.328-1.719-.641-3.016-1.297-4.984-4.344-5.141-4.547-.141-.203-1.219-1.625-1.219-3.109 0-1.484.766-2.203 1.047-2.516.281-.313.609-.391.813-.391.203 0 .406 0 .578.016.188.016.438-.078.688.516.25.609.859 2.094.938 2.25.078.156.125.344.031.547-.109.203-.156.328-.313.5-.156.172-.328.391-.469.516-.156.156-.328.328-.141.641.188.313.844 1.391 1.813 2.25 1.25 1.109 2.297 1.453 2.609 1.609.313.156.5.125.688-.094.188-.219.797-.938 1.016-1.266.219-.328.438-.266.734-.156.297.109 1.891.891 2.219 1.047.328.156.547.234.625.375.078.141.078.813-.172 1.516z" />
  </svg>
);

interface LocationContactProps {
  lang: Language;
  onOpenBooking: () => void;
}

export const LocationContact: React.FC<LocationContactProps> = ({ lang, onOpenBooking }) => {
  const isAr = lang === 'ar';

  return (
    <section id="location" className="py-2.5 sm:py-4 bg-[#ede3d2] relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-8 items-center">
          {/* Left Details (lg:col-span-5) */}
          <ScrollReveal className="lg:col-span-5 space-y-3 sm:space-y-4 min-w-0">
            <div>
              <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-[#937015] font-semibold mb-1.5 sm:mb-2">
                <MapPin className="w-3.5 h-3.5" />
                <span>{isAr ? 'الموقع وجدول المواعيد' : 'PRACTICE LOCATION & SCHEDULE'}</span>
              </div>
              <h2 className="font-serif text-2xl sm:text-4xl text-[#142319] font-bold leading-tight">
                {isAr ? 'عيادة الدكتور ماريو ايوب لطب الأسنان' : 'Clinic Location & Consultation Hours'}
              </h2>
            </div>

            {/* Address & Hours Card */}
            <div className="p-3.5 sm:p-5 rounded-2xl bg-[#142319] border border-[#d4af37]/45 shadow-[0_12px_28px_rgba(20,35,25,0.14)] transition-all duration-300 hover:-translate-y-1 hover:border-[#d4af37]/70 hover:shadow-[0_16px_34px_rgba(212,175,55,0.22)] space-y-3 sm:space-y-3.5 text-[11px] sm:text-xs">
              <div className="flex items-start gap-2.5 sm:gap-3">
                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-[#142319] border border-[#d4af37]/35 flex items-center justify-center shrink-0 text-[#fae8b4]">
                  <MapPin className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#d4af37]" />
                </div>
                <div className="min-w-0">
                  <span className="font-semibold text-[#f5f8f5] block mb-0.5">
                    {isAr ? 'العنوان المعتمد على خرائط جوجل:' : 'Google Maps Location:'}
                  </span>
                  <p className="text-[#dce8df] leading-relaxed break-words">
                    {isAr ? CLINIC_INFO.addressAr : CLINIC_INFO.address}
                  </p>
                  <p className="text-[10px] sm:text-[11px] text-[#fae8b4] mt-1 font-medium">
                    {isAr ? 'عيادات الفريدة - بعد بنك مصر بجوار عصير مكة - الدور الأول' : 'Al-Farida Clinics, next to Makkah Juice after Banque Misr - 1st Floor'}
                  </p>
                </div>
              </div>

              <div className="pt-2.5 sm:pt-3 border-t border-[#2b4935] space-y-2.5">
                <div className="flex items-center gap-2.5 sm:gap-3">
                  <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-[#142319] border border-[#d4af37]/35 flex items-center justify-center shrink-0 text-[#fae8b4]">
                    <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#d4af37]" />
                  </div>
                  <span className="font-semibold text-[#f5f8f5]">
                    {isAr ? 'مواعيد وجدول عمل العيادة:' : 'Clinic Working Schedule:'}
                  </span>
                </div>
                <div className="space-y-1.5 ps-0.5">
                  {[
                    { dayAr: 'السبت', dayEn: 'Saturday', timeAr: '5 – 10 مساءً', timeEn: '5:00 – 10:00 PM', closed: false },
                    { dayAr: 'الأحد', dayEn: 'Sunday', timeAr: '2 – 8 مساءً', timeEn: '2:00 – 8:00 PM', closed: false },
                    { dayAr: 'الإثنين', dayEn: 'Monday', timeAr: '5 – 10 مساءً', timeEn: '5:00 – 10:00 PM', closed: false },
                    { dayAr: 'الثلاثاء', dayEn: 'Tuesday', timeAr: '5 – 10 مساءً', timeEn: '5:00 – 10:00 PM', closed: false },
                    { dayAr: 'الأربعاء', dayEn: 'Wednesday', timeAr: '2 – 8 مساءً', timeEn: '2:00 – 8:00 PM', closed: false },
                    { dayAr: 'الخميس', dayEn: 'Thursday', timeAr: '2 – 8 مساءً', timeEn: '2:00 – 8:00 PM', closed: false },
                    { dayAr: 'الجمعة', dayEn: 'Friday', timeAr: 'إجازة', timeEn: 'Closed', closed: true },
                  ].map((row) => (
                    <div
                      key={row.dayEn}
                      className={`flex items-center justify-between gap-3 rounded-lg border px-2.5 py-1.5 text-[11px] sm:text-xs ${
                        row.closed
                          ? 'bg-[#1b2f22]/60 border-[#d4af37]/15'
                          : 'bg-[#1b2f22] border-[#d4af37]/20'
                      }`}
                    >
                      <span className="font-semibold text-[#fae8b4]">
                        {isAr ? row.dayAr : row.dayEn}
                      </span>
                      <span className={`tabular-nums font-medium ${row.closed ? 'text-[#e5b963]' : 'text-[#eef5ef]'}`}>
                        {isAr ? row.timeAr : row.timeEn}
                      </span>
                    </div>
                  ))}
                  <span className="text-[10px] sm:text-[11px] text-[#cfe0d3] block pt-1">
                    {isAr ? 'حجز مسبق لتنسيق الوقت دون أي انتظار' : 'Appointments scheduled to guarantee zero waiting room delay'}
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-2.5 sm:gap-3 pt-2.5 sm:pt-3 border-t border-[#2b4935]">
                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-[#142319] border border-[#d4af37]/35 flex items-center justify-center shrink-0 text-[#25D366]">
                  <WhatsAppIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#25D366]" />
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
                className="inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2.5 rounded-xl bg-[#25D366] hover:bg-[#20bd5c] text-white text-xs font-semibold tracking-wide transition-all shadow-[0_4px_16px_rgba(37,211,102,0.25)]"
              >
                <WhatsAppIcon className="w-4 h-4 shrink-0 text-white" />
                <span className="truncate">{isAr ? 'واتساب العيادة' : 'WhatsApp Us'}</span>
              </a>

              <button
                onClick={onOpenBooking}
                className="inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2.5 rounded-xl bg-[#142319] hover:bg-[#1a2d20] border border-[#d4af37]/45 hover:border-[#d4af37]/75 text-[#fae8b4] text-xs font-semibold tracking-wide shadow-[0_6px_16px_rgba(20,35,25,0.12)] transition-colors"
              >
                <span className="truncate">{isAr ? 'حجز موعد كشف' : 'Book Visit'}</span>
              </button>
            </div>
            <GoldLineReveal />
          </ScrollReveal>

          {/* Right Map Preview & Sterilization Assurance (lg:col-span-7) */}
          <ScrollReveal delay={0.14} className="lg:col-span-7 min-w-0">
            <div className="relative rounded-2xl overflow-hidden border border-[#d4af37]/45 bg-[#142319] shadow-[0_18px_42px_rgba(20,35,25,0.16)] transition-all duration-300 hover:-translate-y-1 hover:border-[#d4af37]/70 hover:shadow-[0_22px_50px_rgba(212,175,55,0.22)] p-3 sm:p-6 space-y-3 sm:space-y-5">
              {/* Interactive Google Maps Target Card */}
              <div className="relative rounded-xl overflow-hidden min-h-[185px] sm:aspect-[16/9] bg-[#142319] border border-[#2b4935] flex flex-col items-center justify-center px-3.5 py-4 sm:p-6 text-center">
                <div
                  className="absolute inset-0 opacity-20 bg-[radial-gradient(#d4af37_1px,transparent_1px)] [background-size:16px_16px]"
                  aria-hidden="true"
                />

                <div className="relative z-10 flex flex-col items-center space-y-2.5 sm:space-y-3 w-full max-w-md">
                  <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-[#1a2d20] border-2 border-[#d4af37] shadow-[0_0_20px_rgba(212,175,55,0.6)] flex items-center justify-center text-[#fae8b4] shrink-0">
                    <MapPin className="w-5 h-5 sm:w-6 sm:h-6 text-[#fae8b4] animate-bounce" />
                  </div>
                  <div className="w-full min-w-0">
                    <h3 className="font-serif text-base sm:text-xl text-[#fae8b4] font-semibold leading-snug">
                      {isAr ? CLINIC_INFO.clinicTitleAr : CLINIC_INFO.clinicTitle}
                    </h3>
                    <p className="text-[11px] sm:text-xs text-[#e2ede4] mt-1 leading-relaxed break-words">
                      {isAr
                        ? 'شارع البيطاش الرئيسي - عيادات الفريدة - بعد بنك مصر بجوار عصير مكة - الدور الأول'
                        : 'El-Bitash Main St., Al-Farida Clinics, next to Makkah Juice, after Banque Misr - 1st Floor'}
                    </p>
                  </div>

                  <a
                    href={CLINIC_INFO.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-xl bg-[#1a2d20] hover:bg-[#203828] border border-[#d4af37]/50 text-[11px] sm:text-xs font-semibold text-[#f5f8f5] shadow-lg transition-colors"
                  >
                    <Navigation className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#d4af37] shrink-0" />
                    <span className="truncate">{isAr ? 'عرض الموقع الدقيق على Google Maps' : 'View Exact Location on Google Maps'}</span>
                    <ExternalLink className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#d4af37] shrink-0" />
                  </a>
                </div>
              </div>
            </div>
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
};
