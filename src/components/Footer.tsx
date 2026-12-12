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
    <footer className="bg-[#070d08] border-t border-[#d4af37]/15 py-14 text-xs text-[#9eb6a3] overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-[#15251a]">
          {/* Brand Column (md:col-span-5) */}
          <div className="md:col-span-5 space-y-4">
            <BrandLogo size={42} showText={true} lang={lang} />
            <p className="text-xs text-[#a0b6a5] max-w-sm leading-relaxed mt-2">
              {isAr
                ? 'رعاية متكاملة لجميع خدمات الأسنان، تجميل الابتسامة بالعدسات السويسرية، والزراعة الموجهة بالكمبيوتر بإشراف مباشر من د. ماريو أيوب.'
                : 'Haute couture aesthetic dentistry, digital smile architecture, and computer-guided implantology under the personal clinical direction of Dr. Mario Ayoub.'}
            </p>
            <div className="flex items-center gap-3 pt-2">
              <a
                href={CLINIC_INFO.whatsappDirect}
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 rounded-lg bg-[#112216] hover:bg-[#1a3522] border border-[#23452c] text-[#25D366] transition-colors"
                aria-label="WhatsApp"
              >
                <MessageSquare className="w-4 h-4" />
              </a>
              <a
                href={`tel:${CLINIC_INFO.phone}`}
                className="p-2 rounded-lg bg-[#112216] hover:bg-[#1a3522] border border-[#d4af37]/30 text-[#fae8b4] transition-colors"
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
            <ul className="space-y-2 text-[#cadacd]">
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
                <a href="#philosophy" className="hover:text-[#fae8b4] transition-colors">
                  {isAr ? 'الرؤية والتميز' : 'Philosophy'}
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
            <p className="text-[#cadacd]">
              <strong className="text-[#fae8b4]">{isAr ? 'الهاتف: ' : 'Phone: '}</strong>
              <span dir="ltr" className="font-mono tabular-nums inline-block">
                {isAr ? CLINIC_INFO.phone : CLINIC_INFO.phoneFormatted}
              </span>
            </p>
            <p className="text-[#cadacd] leading-relaxed">
              <strong className="text-[#fae8b4]">{isAr ? 'العنوان: ' : 'Address: '}</strong>
              {isAr ? CLINIC_INFO.addressAr : CLINIC_INFO.address}
            </p>

            <div className="pt-2">
              <button
                onClick={onOpenPortal}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#14261a] hover:bg-[#1f3b28] border border-[#d4af37]/30 text-xs text-[#fae8b4] transition-colors"
              >
                <LayoutDashboard className="w-3.5 h-3.5 text-[#d4af37]" />
                <span>{isAr ? 'بوابة فريق د. ماريو فقط' : 'Dr. Mario Team Only (Sign In)'}</span>
              </button>
            </div>
          </div>
        </div>
        </ScrollReveal>

        {/* Bottom Bar */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-[#7d9782]">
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
