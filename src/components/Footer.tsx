import React from 'react';
import { BrandLogo } from './BrandLogo';
import { CLINIC_INFO } from '../data/clinicData';
import { Language } from '../types';
import { Phone } from 'lucide-react';
import { ScrollReveal } from './ScrollReveal';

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

interface FooterProps {
  lang: Language;
  onOpenPortal?: () => void;
  onOpenBooking?: () => void;
}

export const Footer: React.FC<FooterProps> = ({ lang }) => {
  const isAr = lang === 'ar';

  return (
    <footer className="bg-[#e4d8c3] border-t border-[#d4af37]/40 py-5 sm:py-6 text-xs text-[#2c4033] relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <ScrollReveal>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 pb-5 border-b border-[#d4af37]/30">
          {/* Brand Column (md:col-span-5) */}
          <div className="md:col-span-5 space-y-4">
            <BrandLogo size={42} showText={true} lang={lang} textVariant="dark" />
            <div className="flex items-center gap-3 pt-2">
              <a
                href={CLINIC_INFO.whatsappDirect}
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 rounded-lg bg-[#142319] hover:bg-[#1a2d20] border border-[#d4af37]/40 text-[#25D366] transition-colors"
                aria-label="WhatsApp"
              >
                <WhatsAppIcon className="w-4 h-4" />
              </a>
              <a
                href={`tel:${CLINIC_INFO.phone}`}
                className="p-2 rounded-lg bg-[#142319] hover:bg-[#1a2d20] border border-[#d4af37]/45 text-[#fae8b4] transition-colors"
                aria-label="Phone"
              >
                <Phone className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Quick Links (md:col-span-3) */}
          <div className="md:col-span-3 space-y-3">
            <span className="font-bold uppercase tracking-wider text-[#937015] block">
              {isAr ? 'روابط الوصول السريع' : 'Navigation'}
            </span>
            <ul className="space-y-2 text-[#142319] font-medium">
              <li>
                <a href="#doctor" className="hover:text-[#937015] transition-colors">
                  {isAr ? 'عن دكتور ماريو' : 'Dr. Mario'}
                </a>
              </li>
              <li>
                <a href="#location" className="hover:text-[#937015] transition-colors">
                  {isAr ? 'الموقع والعنوان' : 'Location'}
                </a>
              </li>
              <li>
                <a href="#services" className="hover:text-[#937015] transition-colors">
                  {isAr ? 'الخدمات التجميلية' : 'Services'}
                </a>
              </li>
              <li>
                <a href="#cases" className="hover:text-[#937015] transition-colors">
                  {isAr ? 'حالات المرضى' : 'Patients'}
                </a>
              </li>
            </ul>
          </div>

          {/* Clinic Contact & Staff (md:col-span-4) */}
          <div className="md:col-span-4 space-y-3">
            <span className="font-bold uppercase tracking-wider text-[#937015] block">
              {isAr ? 'بيانات الاتصال المعتمدة' : 'Official Clinic Contact'}
            </span>
            <p className="text-[#2c4033]">
              <strong className="text-[#142319] font-bold">{isAr ? 'الهاتف: ' : 'Phone: '}</strong>
              <span dir="ltr" className="font-mono tabular-nums inline-block text-[#142319] font-semibold">
                {isAr ? CLINIC_INFO.phone : CLINIC_INFO.phoneFormatted}
              </span>
            </p>
            <p className="text-[#2c4033] leading-relaxed">
              <strong className="text-[#142319] font-bold">{isAr ? 'العنوان: ' : 'Address: '}</strong>
              {isAr ? CLINIC_INFO.addressAr : CLINIC_INFO.address}
            </p>
          </div>
        </div>
        </ScrollReveal>

        {/* Bottom Bar */}
        <div className="pt-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-[#3a4f41] font-medium">
          <p>
            © {new Date().getFullYear()} {isAr ? 'عيادة الدكتور ماريو ايوب لطب وجراحة الأسنان' : CLINIC_INFO.clinicTitle}. {isAr ? 'جميع الحقوق محفوظة.' : 'All rights reserved.'}
          </p>
          <div className="flex items-center gap-4">
            <span>{isAr ? 'الإسكندرية، مصر' : 'Alexandria, Egypt'}</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
