import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import { useContent } from '../contexts/ContentContext';
import { useLanguage } from '../contexts/LanguageContext';

export default function Process() {
  const { language } = useLanguage();
  const isAr = language === 'ar';

  const defaultProcess = [
    {
      title: isAr ? 'الاستشارة والاتفاق' : 'Consultation & Agreement',
      description: isAr
        ? 'تواصل معنا لمناقشة متطلبات مشروعك، وسنقدم لك أفضل الحلول والخيارات المناسبة لميزانيتك وتفضيلاتك.'
        : 'Contact us to discuss your project requirements, and we will provide the best solutions and options fitting your budget and preferences.',
    },
    {
      title: isAr ? 'أخذ المقاسات' : 'Measurements',
      description: isAr
        ? 'يقوم فريقنا الفني بزيارة الموقع لأخذ المقاسات الدقيقة والرفع المساحي لضمان دقة التصنيع.'
        : 'Our technical team visits the site to take precise measurements and surveys to ensure manufacturing accuracy.',
    },
    {
      title: isAr ? 'التصنيع والقص' : 'Manufacturing & Cutting',
      description: isAr
        ? 'يتم قص وتجهيز الزجاج في مصانعنا بأحدث التقنيات لضمان أعلى معايير الجودة والصلابة.'
        : 'Glass is cut and prepared in our factories using the latest technologies to ensure the highest standards of quality and durability.',
    },
    {
      title: isAr ? 'التركيب' : 'Installation',
      description: isAr
        ? 'يقوم فريق التركيب المتخصص لدينا بتركيب الزجاج والإكسسوارات باحترافية عالية وفي الوقت المحدد.'
        : 'Our specialized installation team installs the glass and accessories with high professionalism and on time.',
    },
    {
      title: isAr ? 'التسليم والضمان' : 'Delivery & Warranty',
      description: isAr
        ? 'يتم تنظيف الموقع وتسليم العمل مع تقديم شهادة الضمان الشامل على جودة الزجاج والتركيب.'
        : 'The site is cleaned and the work is delivered along with a comprehensive warranty certificate on glass quality and installation.',
    },
  ];

  const { getContent } = useContent();
  const processContent = getContent('process_items');

  const steps = useMemo(() => {
    if (processContent?.body) {
      try {
        const parsed = JSON.parse(processContent.body);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch (e) {
        console.error('Failed to parse process items', e);
      }
    }
    return defaultProcess;
  }, [processContent, isAr]);

  return (
    <section id="process" className="py-11 sm:py-14 relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.55 }}
          className="text-center max-w-2xl mx-auto mb-8"
        >
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/60 border border-[#C5A059]/40 text-[#8C6D2E] text-xs font-bold tracking-widest uppercase mb-4">
            {isAr ? 'آلية التنفيذ' : 'HOW WE WORK'}
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-[#1A1D24] tracking-tight mb-3">
            {isAr ? 'خطوات العمل لدينا' : 'How We Execute'}
          </h2>
          <p className="text-[#524E46] text-base sm:text-lg leading-relaxed">
            {isAr
              ? 'نتبع منهجية عمل واضحة لضمان تسليم مشاريعكم بأعلى جودة وفي الوقت المحدد.'
              : 'We follow a clear execution methodology to guarantee timely delivery and unmatched quality.'}
          </p>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
          {steps.slice(0, 5).map((step: any, index: number) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.45, delay: index * 0.08 }}
              className="rg-glass-card rounded-2xl p-6 text-center flex flex-col items-center"
            >
              <div className="w-12 h-12 rounded-2xl bg-[#EFE9DE] border border-[#C5A059]/45 text-[#8C6D2E] font-extrabold text-lg flex items-center justify-center mb-4 tabular-nums">
                {String(index + 1).padStart(2, '0')}
              </div>
              <h3 className="text-base font-bold text-[#1A1D24] mb-2">{step.title}</h3>
              <p className="text-xs sm:text-sm text-[#524E46] leading-relaxed">{step.description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
