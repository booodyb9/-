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
    { value: '+850', label: isAr ? 'مشروع منجز بالرياض' : 'Completed Projects', icon: 'checkcircle' },
    { value: '+2,500', label: isAr ? 'عميل راضٍ' : 'Satisfied Clients', icon: 'users' },
    { value: '15+', label: isAr ? 'عاماً من الخبرة' : 'Years of Experience', icon: 'clock' },
    { value: '10', label: isAr ? 'سنوات ضمان شامل' : 'Years Warranty', icon: 'award' },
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
        { name: 'واجهات زجاجية', days: 14, max: 16 },
        { name: 'قواطع مكتبية', days: 7, max: 16 },
        { name: 'درابزين زجاجي', days: 5, max: 16 },
        { name: 'كبائن شاور', days: 3, max: 16 },
        { name: 'مرايا ديكورية', days: 2, max: 16 },
      ]
    : [
        { name: 'Facades', days: 14, max: 16 },
        { name: 'Partitions', days: 7, max: 16 },
        { name: 'Handrails', days: 5, max: 16 },
        { name: 'Shower Cabins', days: 3, max: 16 },
        { name: 'Mirrors', days: 2, max: 16 },
      ];

  const efficiencyData = [
    { year: '2021', efficiency: 88, savings: 15 },
    { year: '2022', efficiency: 92, savings: 20 },
    { year: '2023', efficiency: 96, savings: 25 },
    { year: '2024', efficiency: 98, savings: 28 },
    { year: '2025', efficiency: 99, savings: 32 },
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
            {isAr ? 'إحصائيات وكفاءة' : 'Stats & Efficiency'}
          </span>
          <h3 className="text-3xl md:text-4xl font-extrabold text-[#1A1D24] leading-tight mb-4">
            {isAr ? 'أداء مثبت وتوفير مستدام' : 'Proven Performance & Sustainable Savings'}
          </h3>
          <p className="text-[#524E46] leading-relaxed text-base sm:text-lg">
            {isAr
              ? 'نلتزم بتقديم أسرع أوقات للتنفيذ مع أعلى معايير الكفاءة في استخدام المواد وتقليل الهدر، مما يضمن لك توفيراً في الوقت والتكلفة.'
              : 'We commit to providing the fastest execution times with the highest standards of material efficiency and waste reduction, ensuring you save time and money.'}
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
              {isAr ? 'متوسط وقت تنفيذ المشاريع (بالأيام)' : 'Average Project Timeline (Days)'}
            </h4>
            <div className="space-y-5">
              {timelineData.map((row) => (
                <div key={row.name} className="space-y-1.5">
                  <div className="flex justify-between text-sm font-bold text-[#1A1D24]">
                    <span>{row.name}</span>
                    <span className="text-[#8C6D2E] tabular-nums">
                      {row.days} {isAr ? 'أيام' : 'Days'}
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
              {isAr ? 'تطور كفاءة العزل الحراري والتوفير (%)' : 'Thermal Insulation Efficiency & Energy Savings (%)'}
            </h4>
            <div className="h-56 flex items-end justify-between gap-4 pt-6 px-2" dir="ltr">
              {efficiencyData.map((item) => (
                <div key={item.year} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                  <span className="text-xs font-extrabold text-[#8C6D2E] tabular-nums">{item.efficiency}%</span>
                  <div className="w-full max-w-[44px] bg-[#E6DFD2]/75 rounded-t-xl h-40 flex items-end overflow-hidden border border-[#C5A059]/20">
                    <div
                      className="w-full bg-gradient-to-t from-[#B59044] via-[#D4AF37] to-[#EDD99E] rounded-t-xl transition-all duration-700"
                      style={{ height: `${item.efficiency}%` }}
                    />
                  </div>
                  <span className="text-xs font-bold text-[#524E46] tabular-nums">{item.year}</span>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
