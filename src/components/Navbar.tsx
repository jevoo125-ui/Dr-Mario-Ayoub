import React, { useState, useEffect } from 'react';
import { BrandLogo } from './BrandLogo';
import { Language } from '../types';
import { Calendar, LayoutDashboard, Menu, X, Globe } from 'lucide-react';

interface NavbarProps {
  lang: Language;
  onToggleLang: () => void;
  onOpenBooking: () => void;
  onOpenPortal: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  lang,
  onToggleLang,
  onOpenBooking,
  onOpenPortal,
}) => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navLinks = [
    { label: lang === 'ar' ? 'د. ماريو أيوب' : 'Dr. Mario', href: '#doctor' },
    { label: lang === 'ar' ? 'الموقع والتواصل' : 'Location', href: '#location' },
    { label: lang === 'ar' ? 'الخدمات التجميلية' : 'Services', href: '#services' },
    { label: lang === 'ar' ? 'حالات المرضى' : 'Patients', href: '#cases' },
  ];

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-40 w-full max-w-full transition-all duration-300 ${
        scrolled
          ? 'bg-[#163623]/95 sm:backdrop-blur-md border-b border-[#d4af37]/25 shadow-[0_10px_30px_-10px_rgba(0,0,0,0.6)] py-2.5 sm:py-3'
          : 'bg-[#163623]/95 lg:bg-[#163623]/85 lg:backdrop-blur-xs border-b border-[#d4af37]/15 lg:border-b-0 py-2.5 sm:py-4 lg:py-5'
      }`}
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 w-full">
        <div className="flex items-center justify-between gap-1.5 sm:gap-4 lg:gap-8 min-w-0">
          {/* Zone 1: Logo matched to Dr. Mario Ayoub wordmark & phone viewport */}
          <a
            href="#"
            className="flex items-center gap-1.5 sm:gap-3 min-w-0 shrink group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4af37]"
            aria-label="Dr. Mario Ayoub Dental Clinic Home"
          >
            <BrandLogo sizeClassName="h-7 sm:h-10 md:h-11" className="shrink-0 origin-center" />
            <span
              className={`${
                lang === 'ar'
                  ? 'font-arabic text-[15px] sm:text-2xl md:text-[28px] leading-[1.45] pt-1 pb-0.5 tracking-normal'
                  : 'font-serif text-[13px] sm:text-2xl md:text-[28px] leading-[1.15] tracking-normal sm:tracking-wider'
              } font-extrabold text-[#fae8b4] group-hover:text-[#d4af37] transition-colors truncate`}
            >
              {lang === 'ar' ? 'د. ماريو أيوب' : 'DR. MARIO AYOUB'}
            </span>
          </a>

          {/* Zone 2: clean text navigation links (Desktop) */}
          <nav
            aria-label="Main Navigation"
            className="hidden lg:flex items-center gap-8 text-xs tracking-widest uppercase font-medium text-[#e4efe6]"
          >
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="relative py-1 hover:text-[#fae8b4] transition-colors whitespace-nowrap shrink-0 group"
              >
                {link.label}
                <span className="absolute bottom-0 left-0 w-0 h-[1.5px] bg-[#d4af37] transition-all duration-200 group-hover:w-full" />
              </a>
            ))}
          </nav>

          {/* Zone 3: Primary Action + Discreet Utilities */}
          <div className="flex items-center gap-1 sm:gap-2.5 shrink-0">
            {/* Language Switcher - Compact on mobile & desktop */}
            <button
              onClick={onToggleLang}
              className="inline-flex items-center gap-1 px-1.5 sm:px-2 py-1 sm:py-1 text-[10px] sm:text-[11px] text-[#e2ede4] hover:text-[#fae8b4] transition-colors border border-[#d4af37]/25 sm:border-transparent hover:border-[#d4af37]/35 rounded-md sm:rounded-lg"
              title={lang === 'ar' ? 'Switch to English' : 'التحويل للعربية'}
              aria-label="Toggle language"
            >
              <Globe className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#d4af37] shrink-0" />
              <span className="font-sans font-medium">{lang === 'ar' ? 'English' : 'عربي'}</span>
            </button>

            {/* Clinic Management Portal Shortcut for Dr. Mario Team Only */}
            <button
              onClick={onOpenPortal}
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#fae8b4] bg-[#1C432C] hover:bg-[#235236] border border-[#d4af37]/35 rounded-lg transition-colors whitespace-nowrap"
              title={lang === 'ar' ? 'مخصص لفريق د. ماريو أيوب فقط' : 'Dr. Mario Team Only Portal'}
            >
              <LayoutDashboard className="w-3.5 h-3.5 text-[#d4af37]" />
              <span>{lang === 'ar' ? 'فريق د. ماريو فقط' : 'Dr. Mario Team'}</span>
            </button>

            {/* Primary Action Button */}
            <button
              onClick={onOpenBooking}
              className="inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3.5 py-1 sm:py-1.5 text-[10px] sm:text-[11px] uppercase tracking-wider font-semibold text-[#09180F] bg-gradient-to-r from-[#fae8b4] via-[#d4af37] to-[#c59b27] hover:from-[#fff0c8] hover:via-[#e6c151] hover:to-[#d4af37] rounded-md sm:rounded-lg transition-all duration-200 shadow-[0_4px_16px_rgba(212,175,55,0.25)] hover:shadow-[0_6px_22px_rgba(212,175,55,0.4)] hover:-translate-y-0.5 whitespace-nowrap shrink-0 active:translate-y-0"
            >
              <Calendar className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#09180F] shrink-0" />
              <span className="sm:hidden">{lang === 'ar' ? 'احجز الآن' : 'Book'}</span>
              <span className="hidden sm:inline">{lang === 'ar' ? 'احجز استشارتك' : 'Book Consultation'}</span>
            </button>

            {/* Mobile menu trigger */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-1 sm:p-2 text-[#e2ede4] hover:text-[#fae8b4] transition-colors shrink-0"
              aria-label="Toggle mobile menu"
            >
              {mobileMenuOpen ? <X className="w-4 h-4 sm:w-5 sm:h-5" /> : <Menu className="w-4 h-4 sm:w-5 sm:h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Horizontally Scrollable Quick-Nav Rail */}
        <nav
          aria-label="Mobile Quick Navigation"
          className="lg:hidden mt-2 pt-2 border-t border-[#d4af37]/20 flex items-center gap-4 overflow-x-auto scrollbar-none text-[11px] tracking-wider uppercase font-medium text-[#dce8df]"
        >
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="whitespace-nowrap shrink-0 py-0.5 hover:text-[#fae8b4] active:text-[#d4af37] transition-colors"
            >
              {link.label}
            </a>
          ))}
          <button
            type="button"
            onClick={onOpenPortal}
            className="whitespace-nowrap shrink-0 py-0.5 text-[#fae8b4] hover:text-[#d4af37] transition-colors inline-flex items-center gap-1"
          >
            <LayoutDashboard className="w-3 h-3 text-[#d4af37]" />
            <span>{lang === 'ar' ? 'فريق د. ماريو' : 'Dr. Mario Team'}</span>
          </button>
        </nav>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-[#1C432C]/98 border-b border-[#d4af37]/25 backdrop-blur-xl px-4 sm:px-6 py-5 mt-2 space-y-4">
          <div className="flex flex-col space-y-3">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="text-sm font-medium text-[#f2f6f3] hover:text-[#d4af37] py-1 border-b border-[#2B6442]"
              >
                {link.label}
              </a>
            ))}
          </div>

          <div className="pt-2 flex items-center justify-between gap-3 border-t border-[#2B6442]">
            <button
              onClick={() => {
                onToggleLang();
                setMobileMenuOpen(false);
              }}
              className="flex items-center gap-2 text-xs text-[#e2ede4] py-2"
            >
              <Globe className="w-4 h-4 text-[#d4af37]" />
              <span>{lang === 'ar' ? 'English Language' : 'اللغة العربية'}</span>
            </button>

            <button
              onClick={() => {
                onOpenPortal();
                setMobileMenuOpen(false);
              }}
              className="flex items-center gap-1.5 text-xs text-[#fae8b4] py-2 px-3 bg-[#163623] rounded border border-[#d4af37]/35"
              title={lang === 'ar' ? 'مخصص لفريق د. ماريو أيوب فقط' : 'Restricted to Dr. Mario Team Only'}
            >
              <LayoutDashboard className="w-3.5 h-3.5 text-[#d4af37]" />
              <span>{lang === 'ar' ? 'بوابة فريق د. ماريو فقط' : 'Dr. Mario Team Only'}</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
