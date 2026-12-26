import { Helmet } from 'react-helmet-async';
import { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { ChevronDown } from 'lucide-react';
import { useContent } from '../contexts/ContentContext';
import { useLanguage } from '../contexts/LanguageContext';

export default function FAQ() {
  const { language } = useLanguage();
  const isAr = language === 'ar';

  const defaultFaqs = [
    {
      question: isAr ? 'ما هي أنواع الزجاج المستخدمة في الواجهات؟' : 'What types of glass are used for facades?',
      answer: isAr
        ? 'نستخدم بشكل أساسي زجاج السيكوريت (المقسى) لمتانته العالية ومقاومته للكسر، والزجاج المزدوج (Double Glass) لعزله الممتاز للحرارة والصوت. يتم اختيار النوع بناءً على متطلبات المشروع والمواصفات الهندسية.'
        : 'We primarily use tempered glass for high durability and double glass for excellent thermal and sound insulation. The type is selected based on project requirements.',
    },
    {
      question: isAr ? 'كم تستغرق عملية التركيب؟' : 'How long does installation take?',
      answer: isAr
        ? 'تعتمد مدة التركيب على حجم المشروع وتفاصيله. المشاريع الصغيرة مثل كبائن الشاور قد تستغرق يوماً واحداً بعد التصنيع، بينما المشاريع التجارية والواجهات قد تستغرق من عدة أيام إلى أسابيع. نقوم بتحديد جدول زمني دقيق بعد المعاينة وأخذ المقاسات.'
        : 'Installation time depends on the project size. Small projects like shower cabins may take a day after manufacturing, while large facades may take weeks. We provide a precise timeline after inspection.',
    },
    {
      question: isAr ? 'كيف يمكنني الحفاظ على نظافة ولمعان الزجاج؟' : 'How can I keep the glass clean and shiny?',
      answer: isAr
        ? 'ينصح بتنظيف الزجاج بانتظام باستخدام منظفات الزجاج المخصصة وقطعة قماش ناعمة (مايكروفايبر). تجنب استخدام المواد الكاشطة أو الأدوات الحادة التي قد تخدش السطح لتجنب تلفه.'
        : 'Clean the glass regularly using dedicated glass cleaners and a soft microfiber cloth. Avoid using abrasive materials or sharp tools that could scratch the surface.',
    },
    {
      question: isAr ? 'هل تقدمون ضماناً على أعمالكم؟' : 'Do you offer a warranty on your work?',
      answer: isAr
        ? 'نعم، نقدم ضماناً شاملاً يصل إلى 10 سنوات على جودة الزجاج المستخدم، وضماناً على جودة التركيب والإكسسوارات المستخدمة لضمان راحة بال عملائنا واستدامة المشروع.'
        : 'Yes, we offer a comprehensive warranty up to 10 years on glass quality, and a warranty on installation and accessories.',
    },
    {
      question: isAr ? 'هل توفرون خدمة الصيانة الدورية؟' : 'Do you provide maintenance services?',
      answer: isAr
        ? 'نعم، لدينا فريق متخصص لخدمات الصيانة الدورية والإصلاحات الطارئة لجميع أنواع الواجهات والأبواب الزجاجية، سواء للمشاريع التي قمنا بتنفيذها أو للمشاريع الأخرى.'
        : 'Yes, we have a specialized team for periodic maintenance and emergency repairs for all types of glass facades and doors.',
    },
  ];

  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const { getContent } = useContent();
  const itemsContent = getContent('faq_items');

  const faqs = useMemo(() => {
    if (itemsContent?.body) {
      try {
        const parsed = JSON.parse(itemsContent.body);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch (e) {
        console.error('Failed to parse FAQ items', e);
      }
    }
    return defaultFaqs;
  }, [itemsContent, isAr]);

  const toggleFAQ = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  return (
    <section id="faq" className="py-11 sm:py-14 relative overflow-hidden">
      <Helmet>
        <script type="application/ld+json">
          {JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: faqs.map((faq: any) => ({
              '@type': 'Question',
              name: faq.question,
              acceptedAnswer: {
                '@type': 'Answer',
                text: faq.answer,
              },
            })),
          })}
        </script>
      </Helmet>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.55 }}
          className="text-center mb-8"
        >
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/60 border border-[#C5A059]/40 text-[#8C6D2E] text-xs font-bold tracking-widest uppercase mb-4">
            {isAr ? 'الأسئلة الشائعة' : 'FAQ'}
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-[#1A1D24] tracking-tight mb-3">
            {isAr ? 'الأسئلة الشائعة' : 'Frequently Asked Questions'}
          </h2>
          <p className="text-[#524E46] text-base sm:text-lg leading-relaxed">
            {isAr
              ? 'إجابات سريعة على أكثر الاستفسارات التي تردنا حول خدمات الزجاج والتركيب والضمان.'
              : 'Quick answers to the most common questions about our glass services, installation, and warranty.'}
          </p>
        </motion.div>

        <div className="space-y-3.5">
          {faqs.map((faq: any, index: number) => {
            const isOpen = openIndex === index;
            return (
              <div
                key={index}
                className={`rg-glass-panel rounded-2xl overflow-hidden transition-all duration-300 ${
                  isOpen ? 'border-[#C5A059]/70 shadow-[0_16px_36px_-18px_rgba(140,109,46,0.22)]' : ''
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggleFAQ(index)}
                  className="w-full px-6 py-4.5 flex items-center justify-between gap-4 font-bold text-[#1A1D24] hover:text-[#8C6D2E] transition-colors text-sm sm:text-base"
                  aria-expanded={isOpen}
                  style={{ textAlign: isAr ? 'right' : 'left' }}
                >
                  <span>{faq.question}</span>
                  <ChevronDown
                    className={`w-5 h-5 text-[#B59044] shrink-0 transition-transform duration-300 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-6 pb-5 pt-1 text-sm text-[#524E46] leading-relaxed border-t border-[#C5A059]/15">
                    {faq.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
