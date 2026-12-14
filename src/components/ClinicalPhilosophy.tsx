import React from 'react';
import { Language } from '../types';
import { Sparkles, Compass, ShieldCheck, Microscope, HeartHandshake } from 'lucide-react';
import { ScrollReveal, GoldLineReveal } from './ScrollReveal';
import { SCROLL_MOTION } from '../lib/motionConfig';

interface ClinicalPhilosophyProps {
  lang: Language;
  embedded?: boolean;
}

export const ClinicalPhilosophy: React.FC<ClinicalPhilosophyProps> = ({ lang, embedded = false }) => {
  const isAr = lang === 'ar';

  const pillars = [
    {
      num: '01',
      title: isAr ? 'الحفاظ البيولوجي على بنية الأسنان' : 'Micro-Invasive Preservation',
      desc: isAr
        ? 'نرفض البرد الجائر للأسنان. نعتمد تقنيات النحت المجهري للحفاظ على أكثر من 95% من مينا الأسنان الطبيعية وحيوية العصب.'
        : 'We strictly reject excessive enamel reduction. Microscopic preparation protocols preserve 95%+ of healthy natural tooth structure.',
      icon: <Microscope className="w-5 h-5 text-[#d4af37]" />,
    },
    {
      num: '02',
      title: isAr ? 'هندسة النسبة الذهبية للوجه' : 'Facial Golden Ratio Architecture',
      desc: isAr
        ? 'لا نصنع أسناناً متشابهة. كل ابتسامة تُصمم وفقاً لزوايا شفتيك، حركة عضلات وجهك، ولون بشرتك لتبدو طبيعية تماماً.'
        : 'We do not produce uniform veneers. Each smile is architected to respect lip dynamics, pupillary horizontal lines, and skin tone.',
      icon: <Compass className="w-5 h-5 text-[#d4af37]" />,
    },
    {
      num: '03',
      title: isAr ? 'خزف وسيراميك سويسري خالي من المعادن' : 'Monolithic Biocompatible Ceramics',
      desc: isAr
        ? 'نستخدم خامات إيماكس وزيركون ألمانية وسويسرية معتمدة عالمياً خالية من أي شوائب معدنية لتفادي تصبغ حواف اللثة.'
        : 'Zero metal usage. We utilize medical-grade IPS e.max and German multilayer zirconia for lifelike light refraction and gum health.',
      icon: <ShieldCheck className="w-5 h-5 text-[#d4af37]" />,
    },
    {
      num: '04',
      title: isAr ? 'تجربة علاجية مريحة خالية من القلق' : 'Pain-Free Sedation & Comfort',
      desc: isAr
        ? 'أجهزة تخدير موضعي إلكترونية غير محسوسة مع بيئة هادئة ومريحة تجعل زيارتك للعيادة تجربة استرخاء ممتعة.'
        : 'Electronic controlled local delivery and acoustic calming make every procedure painless, peaceful, and anxiety-free.',
      icon: <HeartHandshake className="w-5 h-5 text-[#d4af37]" />,
    },
  ];

  const content = (
    <>
      <ScrollReveal className={embedded ? 'max-w-3xl mb-5 sm:mb-8' : 'max-w-3xl mb-7 sm:mb-16'}>
        <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-[#d4af37] font-semibold mb-2">
          <Sparkles className="w-3.5 h-3.5" />
          <span>{isAr ? 'فلسفة د. ماريو أيوب السريرية' : 'THE MARIO AYOUB DOCTRINE'}</span>
        </div>
        <h3 className="font-serif text-xl sm:text-3xl lg:text-4xl text-[#f3f7f4] leading-tight">
          {isAr
            ? 'حيث يلتقي العلم البيولوجي بالذوق الفني الرفيع'
            : 'Where Biological Integrity Meets Refined Facial Aesthetics'}
        </h3>
        <p className="text-xs sm:text-base text-[#a0b8a5] mt-2 sm:mt-3 leading-relaxed">
          {isAr
            ? 'الابتسامة ليست مجرد صف أسنان أبيض، بل هي انعكاس للشخصية والجاذبية. نلتزم في عيادتنا بأعلى المعايير السريرية الدولية لتكون ابتسامتك تحفة فنية طبيعية تدوم لسنوات.'
            : 'A genuine smile is not merely a row of uniform white restorations. It is a signature reflection of your character, facial warmth, and vitality.'}
        </p>
        <GoldLineReveal className="mt-4 sm:mt-6 max-w-md" />
      </ScrollReveal>

      {/* 4 Pillars Grid (2x2 compact squares on phone, 4 on desktop) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-6">
        {pillars.map((pillar, idx) => (
          <ScrollReveal key={pillar.num} delay={idx * SCROLL_MOTION.stagger} className="min-w-0 flex">
            <div
              className="w-full min-w-0 p-3 sm:p-6 rounded-xl sm:rounded-2xl bg-[#1C432C] border border-[#d4af37]/25 hover:-translate-y-1 hover:border-[#d4af37]/60 transition-all duration-300 shadow-[0_6px_20px_rgba(0,0,0,0.4)] hover:shadow-[0_14px_34px_rgba(212,175,55,0.2)] flex flex-col justify-between"
            >
              <div className="min-w-0">
                <div className="flex items-center justify-between mb-2 sm:mb-4">
                  <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-[#193221] border border-[#d4af37]/25 flex items-center justify-center shrink-0">
                    {pillar.icon}
                  </div>
                  <span className="font-mono text-[10px] sm:text-xs font-bold text-[#d4af37] tabular-nums">
                    {pillar.num}
                  </span>
                </div>

                <h4 className="font-serif text-[13px] sm:text-lg text-[#f3f7f4] font-semibold leading-snug mb-1.5 sm:mb-2">
                  {pillar.title}
                </h4>
                <p className="text-[10px] sm:text-xs text-[#a0b6a3] leading-relaxed line-clamp-4 sm:line-clamp-none">
                  {pillar.desc}
                </p>
              </div>

              <div className="mt-3 sm:mt-6 pt-2 sm:pt-3 border-t border-[#172c1c]">
                <span className="text-[9px] sm:text-[10px] uppercase tracking-wider text-[#d4af37]/80 font-medium">
                  {isAr ? 'معيار سريري معتمد' : 'Standard of Care'}
                </span>
              </div>
            </div>
          </ScrollReveal>
        ))}
      </div>
    </>
  );

  if (embedded) {
    return (
      <div id="philosophy" className="pt-2 sm:pt-4 pb-1">
        {content}
      </div>
    );
  }

  return (
    <section id="philosophy" className="py-12 sm:py-20 md:py-28 bg-[#163623] relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        {content}
      </div>
    </section>
  );
};
