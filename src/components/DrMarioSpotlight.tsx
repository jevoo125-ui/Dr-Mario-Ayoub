import React, { useRef } from 'react';
import { CLINIC_INFO } from '../data/clinicData';
import { Language } from '../types';
import { Award } from 'lucide-react';
import { motion, useScroll, useTransform } from 'motion/react';
import { ScrollReveal, GoldLineReveal } from './ScrollReveal';

interface DrMarioSpotlightProps {
  lang: Language;
  onOpenBooking?: () => void;
}

export const DrMarioSpotlight: React.FC<DrMarioSpotlightProps> = ({ lang }) => {
  const isAr = lang === 'ar';
  const sectionRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });
  const glowY = useTransform(scrollYProgress, [0, 1], [-45, 45]);

  return (
    <section ref={sectionRef} id="doctor" className="py-2.5 sm:py-4 bg-[#ede3d2] relative overflow-hidden">
      {/* Subtle gold ambient glow */}
      <motion.div
        style={{ y: glowY }}
        className="absolute top-1/2 right-0 -translate-y-1/2 w-64 h-64 sm:w-96 sm:h-96 bg-[#d4af37]/12 rounded-full blur-[110px] sm:blur-[140px] pointer-events-none"
        aria-hidden="true"
      />

      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 relative z-10">
        <div className="space-y-3 sm:space-y-4 min-w-0">
          <ScrollReveal className="space-y-3 sm:space-y-4 min-w-0">
            <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-[#937015] font-semibold">
              <Award className="w-3.5 h-3.5" />
              <span>{isAr ? 'الطبيب والمؤسس' : 'FOUNDER & CLINICAL DIRECTOR'}</span>
            </div>

            <div>
              <h2 className="font-serif text-2xl sm:text-4xl text-[#142319] font-bold leading-tight">
                {isAr ? CLINIC_INFO.doctorNameAr : CLINIC_INFO.doctorName}
              </h2>
              <p className="text-xs sm:text-sm text-[#937015] font-semibold mt-1">
                {isAr
                  ? 'رعاية متكاملة لجميع خدمات الأسنان وتجميل الابتسامة'
                  : 'Comprehensive Dental Care & Advanced Aesthetic Implantology'}
              </p>
            </div>

            <p className="text-[#2c4033] text-xs sm:text-base leading-relaxed max-w-4xl">
              {isAr
                ? 'يتبنى دكتور ماريو أيوب فلسفة طبية تقوم على التناغم التام بين صحة الفم والأسنان البيولوجية والجمال الطبيعي للوجه. باستخدام أحدث تقنيات تصميم الابتسامة الرقمي (DSD)، نضمن لك علاجاً خالياً من الألم مع أعلى مستويات الدقة والمتانة للتركيبات وعدسات الأسنان.'
                : 'Dr. Mario Ayoub bridges the boundary between dental biology and fine art. By employing microscopic tooth-preserving preparations, digital 3D face analysis, and biocompatible Swiss ceramics, each patient receives a tailor-made smile designed to last a lifetime.'}
            </p>

            <p className="text-[#243629] text-sm sm:text-base md:text-lg leading-relaxed border-s-2 border-[#b89326] ps-3.5 py-1 font-medium">
              {isAr ? (
                <>
                  <strong className="text-[#142319] font-bold">يعمل د. ماريو أيوب أيضاً في: </strong>
                  <span>مستشفى العجمي التخصصي · مستوصف سان سيريل · مستوصف سانت آن</span>
                </>
              ) : (
                <>
                  <strong className="text-[#142319] font-bold">Dr. Mario Ayoub also practices at: </strong>
                  <span>Al Ajami Specialized Hospital · Saint Cyril Polyclinic · Saint Anne Polyclinic</span>
                </>
              )}
            </p>
          </ScrollReveal>

          <GoldLineReveal className="mt-2" />
        </div>
      </div>
    </section>
  );
};
