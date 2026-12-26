import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import { Award, Clock, CheckCircle, Users } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useContent } from '../contexts/ContentContext';

export default function ProjectStats() {
  const { language } = useLanguage();
  const isAr = language === 'ar';
  const { getContent } = useContent();
  const statsContent = getContent('project_stats');

  const defaultStats = [
    { value: isAr ? 'مجانية' : 'Free', label: isAr ? 'معاينة في كل أحياء الرياض' : 'Inspection Across All Riyadh Districts', icon: 'checkcircle' },
    { value: '1–3', label: isAr ? 'أيام تنفيذ تقريبًا' : 'Days Installation (Approx.)', icon: 'clock' },
    { value: '10', label: isAr ? 'سنوات خبرة' : 'Years of Experience', icon: 'users' },
    { value: isAr ? 'سنتان' : '2 Years', label: isAr ? 'ضمان التركيب والإكسسوارات' : 'Installation & Accessories Warranty', icon: 'award' },
  ];

  const stats = useMemo(() => {
    if (statsContent?.body) {
      try {
        const parsed = JSON.parse(statsContent.body);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch {}
    }
    return defaultStats;
  }, [statsContent, isAr]);

  const renderIcon = (icon?: string) => {
    const props = { className: 'w-6 h-6 text-[#B59044]', strokeWidth: 1.6 };
    switch (icon?.toLowerCase()) {
      case 'users':
        return <Users {...props} />;
      case 'checkcircle':
        return <CheckCircle {...props} />;
      case 'clock':
        return <Clock {...props} />;
      default:
        return <Award {...props} />;
    }
  };

  const timelineData = isAr
    ? [
        { name: 'واجهات زجاجية', days: 3, max: 3 },
        { name: 'قواطع مكتبية', days: 3, max: 3 },
        { name: 'درابزين زجاجي', days: 3, max: 3 },
        { name: 'كبائن شاور', days: 3, max: 3 },
        { name: 'مرايا ديكورية', days: 3, max: 3 },
      ]
    : [
        { name: 'Facades', days: 3, max: 3 },
        { name: 'Partitions', days: 3, max: 3 },
        { name: 'Handrails', days: 3, max: 3 },
        { name: 'Shower Cabins', days: 3, max: 3 },
        { name: 'Mirrors', days: 3, max: 3 },
      ];

  const priceData = isAr
    ? [
        { name: 'سيكوريت وواجهات', price: 170 },
        { name: 'مرايا', price: 250 },
        { name: 'أبواب سيكوريت', price: 450 },
        { name: 'مرايا مضيئة', price: 450 },
        { name: 'درابزين مسبح', price: 450 },
      ]
    : [
        { name: 'Tempered & Facades', price: 170 },
        { name: 'Mirrors', price: 250 },
        { name: 'Tempered Doors', price: 450 },
        { name: 'Backlit Mirrors', price: 450 },
        { name: 'Pool Railings', price: 450 },
      ];

  return (
    <section id="stats" className="py-11 sm:py-14 relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center max-w-3xl mx-auto mb-8"
        >
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/60 border border-[#C5A059]/40 text-[#8C6D2E] text-xs font-bold tracking-widest uppercase mb-4">
            {isAr ? 'حقائق وأسعار تقريبية' : 'Facts & Approximate Prices'}
          </span>
          <h3 className="text-3xl md:text-4xl font-extrabold text-[#1A1D24] leading-tight mb-4">
            {isAr ? 'معاينة مجانية وتنفيذ سريع وضمان سنتان' : 'Free Inspection, Fast Installation & Two-Year Warranty'}
          </h3>
          <p className="text-[#524E46] leading-relaxed text-base sm:text-lg">
            {isAr
              ? 'خبرة 10 سنوات، معاينة مجانية في كل أحياء الرياض، تنفيذ عادة خلال 1–3 أيام تقريبًا (والمشاريع الكبيرة جدًا قد تحتاج مدة أطول تُحدد بعد المعاينة)، وضمان سنتان على التركيب والإكسسوارات.'
              : '10 years of experience, free inspection across all Riyadh districts, installation usually in about 1–3 days (very large projects may need longer, confirmed after inspection), and a two-year warranty on installation and accessories.'}
          </p>
        </motion.div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-5 mb-12">
          {stats.map((stat: any, index: number) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: index * 0.08 }}
              className="rg-glass-card rounded-2xl p-6 text-center"
            >
              <div className="mx-auto w-12 h-12 bg-[#EFE9DE]/80 border border-[#C5A059]/35 rounded-xl flex items-center justify-center mb-4">
                {renderIcon(stat.icon)}
              </div>
              <h4 className="text-3xl font-extrabold text-[#1A1D24] mb-1 tabular-nums" dir="ltr">
                {stat.value}
              </h4>
              <p className="text-[#524E46] font-medium text-xs sm:text-sm">{stat.label}</p>
            </motion.div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <motion.div
            initial={{ opacity: 0, x: -16 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.55 }}
            className="rg-glass-panel p-7 sm:p-8 rounded-3xl"
          >
            <h4 className="text-lg sm:text-xl font-bold text-[#1A1D24] mb-6 text-center">
              {isAr ? 'مدة التنفيذ التقريبية (بالأيام)' : 'Approximate Installation Timeline (Days)'}
            </h4>
            <div className="space-y-5">
              {timelineData.map((row) => (
                <div key={row.name} className="space-y-1.5">
                  <div className="flex justify-between text-sm font-bold text-[#1A1D24]">
                    <span>{row.name}</span>
                    <span className="text-[#8C6D2E] tabular-nums">
                      1–3 {isAr ? 'أيام تقريبًا' : 'Days (Approx.)'}
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-[#E6DFD2]/80 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#C5A059] to-[#E8CF8A] rounded-full transition-all duration-700"
                      style={{ width: `${Math.min(100, Math.round((row.days / row.max) * 100))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 16 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.55 }}
            className="rg-glass-panel p-7 sm:p-8 rounded-3xl"
          >
            <h4 className="text-lg sm:text-xl font-bold text-[#1A1D24] mb-6 text-center">
              {isAr ? 'أسعار تقريبية تبدأ من (ر.س/م²)' : 'Approximate Starting Prices (SAR/m²)'}
            </h4>
            <div className="h-56 flex items-end justify-between gap-4 pt-6 px-2" dir="ltr">
              {priceData.map((item) => (
                <div key={item.name} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                  <span className="text-xs font-extrabold text-[#8C6D2E] tabular-nums">{item.price}</span>
                  <div className="w-full max-w-[44px] bg-[#E6DFD2]/75 rounded-t-xl h-40 flex items-end overflow-hidden border border-[#C5A059]/20">
                    <div
                      className="w-full bg-gradient-to-t from-[#B59044] via-[#D4AF37] to-[#EDD99E] rounded-t-xl transition-all duration-700"
                      style={{ height: `${Math.round((item.price / 450) * 100)}%` }}
                    />
                  </div>
                  <span className="text-xs font-bold text-[#524E46] text-center">{item.name}</span>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
