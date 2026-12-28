import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import { Award, CalendarCheck, BadgeCheck } from 'lucide-react';
import { useContent } from '../contexts/ContentContext';
import { useLanguage } from '../contexts/LanguageContext';

interface HighlightItem {
  label: string;
  icon: 'award' | 'calendar' | 'badge';
}

const renderThinGoldIcon = (icon: string) => {
  const props = { className: 'w-6 h-6 text-[#a37e28] shrink-0', strokeWidth: 1.5 };
  switch (icon) {
    case 'calendar':
      return <CalendarCheck {...props} />;
    case 'badge':
      return <BadgeCheck {...props} />;
    default:
      return <Award {...props} />;
  }
};

export default function Features() {
  const { language } = useLanguage();
  const isAr = language === 'ar';
  const { getContent } = useContent();
  const itemsContent = getContent('features_items');
  const introContent = getContent('features_intro');

  const highlights: HighlightItem[] = useMemo(() => {
    const defaults: HighlightItem[] = [
      {
        icon: 'award',
        label: isAr ? 'تميز في أعمال الزجاج المعماري' : 'Excellence in Architectural Glass',
      },
      {
        icon: 'calendar',
        label: isAr ? 'تنفيذ في كل أحياء الرياض' : 'Installation Across All Riyadh Districts',
      },
      {
        icon: 'badge',
        label: isAr ? 'ضمان سنتان على التركيب والإكسسوارات' : 'Two-Year Installation & Accessories Warranty',
      },
    ];

    if (itemsContent?.body) {
      try {
        const parsed = JSON.parse(itemsContent.body);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const icons: Array<'award' | 'calendar' | 'badge'> = ['award', 'calendar', 'badge'];
          return parsed.map((item: any, idx: number) => ({
            icon: icons[idx % 3],
            label: item.title || item.label || defaults[idx % defaults.length].label,
          }));
        }
      } catch {
        // fall back to reference highlights
      }
    }
    return defaults;
  }, [itemsContent, isAr]);

  return (
    <section id="why" className="rg-palace-why navy-pattern py-12 sm:py-16 relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.55 }}
          className="text-center mb-6 sm:mb-8"
        >
          {introContent?.body ? (
            <div className="prose max-w-none [&_h2]:text-3xl [&_h2]:sm:text-4xl [&_h2]:font-extrabold [&_h2]:text-[#16283f] [&_p]:text-sm [&_p]:text-[#a37e28]" dangerouslySetInnerHTML={{ __html: introContent.body }} />
          ) : (
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#16283f] tracking-tight">
              {isAr ? 'لماذا زجاج الرياض؟' : 'Why Riyadh Glass?'}
            </h2>
          )}
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {highlights.map((item, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.45, delay: index * 0.08 }}
              className="rg-palace-why-card rounded-3xl px-6 py-5 flex items-center justify-center gap-3.5 text-center"
            >
              {renderThinGoldIcon(item.icon)}
              <span
                className="text-base sm:text-lg font-bold text-[#16283f] tracking-tight"
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                {item.label}
              </span>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
