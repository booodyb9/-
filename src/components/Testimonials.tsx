import React, { useMemo } from 'react';
import { optimizeImageUrl } from '../lib/imageUrl';
import { Helmet } from 'react-helmet-async';
import { motion } from 'motion/react';
import { Star } from 'lucide-react';
import { useContent } from '../contexts/ContentContext';
import { useLanguage } from '../contexts/LanguageContext';

export default function Testimonials() {
  const { language } = useLanguage();
  const isAr = language === 'ar';

  const defaultTestimonials = [
    {
      name: isAr ? 'مؤسسة أبعاد التطوير' : 'Abaad Dev Corp',
      role: isAr ? 'مشروع واجهات تجارية' : 'Commercial Facades Project',
      content: isAr
        ? 'تعاملنا مع شركة زجاج الرياض في تنفيذ واجهات مشروعنا التجاري. احترافية عالية في العمل، التزام دقيق بالمواعيد، وجودة تنفيذ تفوق التوقعات.'
        : 'We worked with Riyadh Glass on our commercial project facades. High professionalism, strict adherence to deadlines, and execution quality that exceeded expectations.',
      rating: 5,
    },
    {
      name: isAr ? 'عبدالله السالم' : 'Abdullah Al-Salem',
      role: isAr ? 'فيلا سكنية - الملقا' : 'Residential Villa - Al Malqa',
      content: isAr
        ? 'قمت بتركيب نوافذ وكبائن شاور للفيلا. الشغل جداً نظيف ومرتب، والفريق متعاون جداً في تقديم الاستشارات والتعديلات المطلوبة. أنصح بالتعامل معهم.'
        : 'I installed windows and shower cabins for the villa. The work is very clean and neat, and the team is very cooperative. Highly recommended.',
      rating: 5,
    },
    {
      name: isAr ? 'شركة رؤية المستقبل' : 'Future Vision Co',
      role: isAr ? 'قواطع مكتبية' : 'Office Partitions',
      content: isAr
        ? 'احترافية في التعامل وسرعة في الإنجاز. تم تركيب القواطع الزجاجية لمكاتبنا في وقت قياسي وبجودة عالية جداً تعكس صورة احترافية للشركة.'
        : 'Professionalism and speed. Glass partitions for our offices were installed in record time with very high quality.',
      rating: 5,
    },
  ];

  const { getContent } = useContent();
  const itemsContent = getContent('testimonials_items');

  const testimonials = useMemo(() => {
    if (itemsContent?.body) {
      try {
        const parsed = JSON.parse(itemsContent.body);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch (e) {
        console.error('Failed to parse testimonials items', e);
      }
    }
    return defaultTestimonials;
  }, [itemsContent, isAr]);

  return (
    <section id="testimonials" className="py-11 sm:py-14 relative overflow-hidden">
      <Helmet>
        <script type="application/ld+json">
          {JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'ItemList',
            itemListElement: testimonials.map((t: any, idx: number) => ({
              '@type': 'Review',
              position: idx + 1,
              author: { '@type': 'Person', name: t.name },
              reviewRating: { '@type': 'Rating', ratingValue: t.rating || 5, bestRating: 5 },
              reviewBody: t.content,
              itemReviewed: { '@type': 'HomeAndConstructionBusiness', name: 'شركة زجاج الرياض' },
            })),
          })}
        </script>
      </Helmet>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.55 }}
          className="text-center max-w-2xl mx-auto mb-8"
        >
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/60 border border-[#C5A059]/40 text-[#8C6D2E] text-xs font-bold tracking-widest uppercase mb-4">
            {isAr ? 'آراء العملاء' : 'TESTIMONIALS'}
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-[#1A1D24] tracking-tight mb-3">
            {isAr ? 'آراء عملائنا وشركاء النجاح' : 'What Our Clients Say'}
          </h2>
          <p className="text-[#524E46] text-base sm:text-lg leading-relaxed">
            {isAr
              ? 'نعتز بثقة عملائنا من الأفراد والشركات في مختلف أحياء الرياض.'
              : 'Trusted by homeowners and businesses across Riyadh.'}
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {testimonials.map((t: any, index: number) => {
            const isFeatured = index === 1;
            const ratingCount = Math.max(1, Math.min(5, Number(t.rating) || 5));
            return (
              <motion.article
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: (index % 3) * 0.08 }}
                className={`rg-glass-card rounded-3xl p-7 flex flex-col ${
                  isFeatured ? 'border-[#C5A059]/65 shadow-[0_20px_48px_-18px_rgba(140,109,46,0.28)]' : ''
                }`}
              >
                <div className="flex items-center gap-1 mb-4" aria-label={`${ratingCount} / 5`}>
                  {[...Array(ratingCount)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-[#D4AF37] text-[#D4AF37]" />
                  ))}
                </div>
                <p className="text-[#1A1D24] text-sm sm:text-base leading-relaxed flex-1 mb-6">
                  "{t.content}"
                </p>
                <div className="h-px bg-[#C5A059]/25 mb-5" />
                <div className="flex items-center gap-3.5">
                  {t.image ? (
                    <img width={44} height={44}
                      src={optimizeImageUrl(t.image, 320)}
                      alt={t.name}
                      className="w-11 h-11 rounded-full object-cover border border-[#C5A059]/40"
                      loading="lazy"
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-full bg-[#EFE9DE] border border-[#C5A059]/45 text-[#8C6D2E] font-extrabold flex items-center justify-center">
                      {(t.name || 'ع').charAt(0)}
                    </div>
                  )}
                  <div>
                    <div className="text-sm font-bold text-[#1A1D24]">{t.name}</div>
                    <div className="text-xs text-[#8C6D2E] font-medium">{t.role}</div>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
