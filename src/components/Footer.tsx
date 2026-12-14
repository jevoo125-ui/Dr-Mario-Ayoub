import React from 'react';
import { BrandLogo } from './BrandLogo';
import { CLINIC_INFO } from '../data/clinicData';
import { Language } from '../types';
import { Phone, MessageSquare, LayoutDashboard } from 'lucide-react';
import { ScrollReveal } from './ScrollReveal';

interface FooterProps {
  lang: Language;
  onOpenPortal: () => void;
  onOpenBooking: () => void;
}

export const Footer: React.FC<FooterProps> = ({ lang, onOpenPortal, onOpenBooking }) => {
  const isAr = lang === 'ar';

  return (
    <footer className="bg-[#1C432C] border-t border-[#d4af37]/25 py-8 sm:py-10 text-xs text-[#d5e3d8] relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <ScrollReveal>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-7 border-b border-[#2B6442]">
          {/* Brand Column (md:col-span-5) */}
          <div className="md:col-span-5 space-y-4">
            <BrandLogo size={42} showText={true} lang={lang} />
            <p className="text-xs text-[#dce8df] max-w-sm leading-relaxed mt-2">
              {isAr
                ? 'رعاية متكاملة لجميع خدمات الأسنان، تجميل الابتسامة بالعدسات السويسرية، والزراعة الموجهة بالكمبيوتر بإشراف مباشر من د. ماريو أيوب.'
                : 'Haute couture aesthetic dentistry, digital smile architecture, and computer-guided implantology under the personal clinical direction of Dr. Mario Ayoub.'}
            </p>
            <div className="flex items-center gap-3 pt-2">
              <a
                href={CLINIC_INFO.whatsappDirect}
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 rounded-lg bg-[#163623] hover:bg-[#235236] border border-[#2B6442] text-[#25D366] transition-colors"
                aria-label="WhatsApp"
              >
                <MessageSquare className="w-4 h-4" />
              </a>
              <a
                href={`tel:${CLINIC_INFO.phone}`}
                className="p-2 rounded-lg bg-[#163623] hover:bg-[#235236] border border-[#d4af37]/35 text-[#fae8b4] transition-colors"
                aria-label="Phone"
              >
                <Phone className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Quick Links (md:col-span-3) */}
          <div className="md:col-span-3 space-y-3">
            <span className="font-semibold uppercase tracking-wider text-[#d4af37] block">
              {isAr ? 'روابط الوصول السريع' : 'Navigation'}
            </span>
            <ul className="space-y-2 text-[#e4efe6]">
              <li>
                <a href="#doctor" className="hover:text-[#fae8b4] transition-colors">
                  {isAr ? 'عن دكتور ماريو' : 'Dr. Mario'}
                </a>
              </li>
              <li>
                <a href="#location" className="hover:text-[#fae8b4] transition-colors">
                  {isAr ? 'الموقع والعنوان' : 'Location'}
                </a>
              </li>
              <li>
                <a href="#services" className="hover:text-[#fae8b4] transition-colors">
                  {isAr ? 'الخدمات التجميلية' : 'Services'}
                </a>
              </li>
              <li>
                <a href="#cases" className="hover:text-[#fae8b4] transition-colors">
                  {isAr ? 'حالات المرضى' : 'Patients'}
                </a>
              </li>
            </ul>
          </div>

          {/* Clinic Contact & Staff (md:col-span-4) */}
          <div className="md:col-span-4 space-y-3">
            <span className="font-semibold uppercase tracking-wider text-[#d4af37] block">
              {isAr ? 'بيانات الاتصال المعتمدة' : 'Official Clinic Contact'}
            </span>
            <p className="text-[#e4efe6]">
              <strong className="text-[#fae8b4]">{isAr ? 'الهاتف: ' : 'Phone: '}</strong>
              <span dir="ltr" className="font-mono tabular-nums inline-block">
                {isAr ? CLINIC_INFO.phone : CLINIC_INFO.phoneFormatted}
              </span>
            </p>
            <p className="text-[#e4efe6] leading-relaxed">
              <strong className="text-[#fae8b4]">{isAr ? 'العنوان: ' : 'Address: '}</strong>
              {isAr ? CLINIC_INFO.addressAr : CLINIC_INFO.address}
            </p>

            <div className="pt-2">
              <button
                onClick={onOpenPortal}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#163623] hover:bg-[#235236] border border-[#d4af37]/35 text-xs text-[#fae8b4] transition-colors"
              >
                <LayoutDashboard className="w-3.5 h-3.5 text-[#d4af37]" />
                <span>{isAr ? 'بوابة فريق د. ماريو فقط' : 'Dr. Mario Team Only (Sign In)'}</span>
              </button>
            </div>
          </div>
        </div>
        </ScrollReveal>

        {/* Bottom Bar */}
        <div className="pt-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-[#cfe0d3]">
          <p>
            © {new Date().getFullYear()} {isAr ? CLINIC_INFO.clinicTitleAr : CLINIC_INFO.clinicTitle}. {isAr ? 'جميع الحقوق محفوظة.' : 'All rights reserved.'}
          </p>
          <div className="flex items-center gap-4">
            <button onClick={onOpenBooking} className="hover:text-[#d4af37] transition-colors">
              {isAr ? 'حجز موعد' : 'Appointment Booking'}
            </button>
            <span>·</span>
            <span>{isAr ? 'الإسكندرية، مصر' : 'Alexandria, Egypt'}</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
