import React, { useMemo } from 'react';
import SEO from '../../components/SEO';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import FAQ from '../../components/FAQ';
import SectionCTA from '../../components/SectionCTA';
import { useContent } from '../../contexts/ContentContext';

export default function FAQPage() {
  const { getContent } = useContent();

  const faqSchema = useMemo(() => {
    const raw = getContent('faq_items')?.body;
    let items: any[] = [];
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) items = parsed;
      } catch {
        items = [];
      }
    }
    if (items.length === 0) return undefined;
    return {
      '@type': 'FAQPage',
      mainEntity: items
        .filter((f) => (f.q || f.question) && (f.a || f.answer))
        .map((f) => ({
          '@type': 'Question',
          name: f.q || f.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: f.a || f.answer,
          },
        })),
    };
  }, [getContent]);

  return (
    <>
      <SEO
        title="الأسئلة الشائعة | شركة زجاج الرياض"
        description="إجابات وافية حول أسعار وتركيب زجاج السيكوريت، كبائن الشاور، الواجهات الزجاجية، قواطع المكاتب، مدة التنفيذ والضمان في مدينة الرياض."
        keywords="أسئلة شائعة زجاج الرياض, كم سعر متر الزجاج السيكوريت, مدة تفصيل كابينة شاور, ضمان تركيب الزجاج الرياض"
        structuredData={faqSchema}
      />
      <Navbar />
      <main className="min-h-screen bg-gradient-to-b from-[#FBF9F5] via-[#F7F3EC] to-[#EFE9DE]">
        <header className="pt-32 pb-8 text-center px-4">
          <div className="max-w-4xl mx-auto">
            <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/75 border border-[#C5A059]/40 text-[#8C6D2E] text-xs font-bold mb-4">
              كل ما تريد معرفته قبل التنفيذ
            </span>
            <h1 className="text-4xl md:text-5xl font-extrabold text-[#1A1D24] mb-4">
              الأسئلة الشائعة
            </h1>
            <p className="text-base sm:text-lg text-[#524E46] max-w-2xl mx-auto leading-relaxed">
              إجابات مباشرة حول السماكات المناسبة، الأسعار التقديرية، الصيانة، والضمان لجميع خدمات زجاج الرياض.
            </p>
          </div>
        </header>

        <div className="py-4">
          <FAQ />
        </div>
        <div className="py-12 border-t border-[#C5A059]/20">
          <SectionCTA />
        </div>
      </main>
      <Footer />
    </>
  );
}