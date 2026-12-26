import React from 'react';
import SEO from '../../components/SEO';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import SectionCTA from '../../components/SectionCTA';
import Features from '../../components/Features';
import ProjectStats from '../../components/ProjectStats';
import TrustedPartners from '../../components/TrustedPartners';
import { useContent } from '../../contexts/ContentContext';

export default function About() {
  const { getContent } = useContent();
  const aboutContent = getContent('about_content');

  return (
    <>
      <SEO
        title="من نحن | شركة زجاج الرياض للزجاج المعماري والسيكوريت"
        description="تعرف على شركة زجاج الرياض: خبرة هندسية متخصصة في توريد وتفصيل وتركيب الواجهات الزجاجية، زجاج السيكوريت، كبائن الشاور، القواطع المكتبية والمرايا في جميع أحياء الرياض."
        keywords="عن شركة زجاج الرياض, أفضل شركة زجاج بالرياض, متخصصون في الزجاج المعماري, مقاول زجاج الرياض"
      />
      <Navbar />
      <main className="pt-20 min-h-screen bg-gradient-to-b from-[#FBF9F5] via-[#F7F3EC] to-[#EFE9DE]">
        <section className="py-16 sm:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl mx-auto text-center rg-glass-card rounded-3xl p-8 sm:p-12">
              {aboutContent?.body ? (
                <div
                  className="prose prose-lg mx-auto text-[#3D3A34] prose-headings:text-[#1A1D24]"
                  dangerouslySetInnerHTML={{ __html: aboutContent.body }}
                />
              ) : (
                <>
                  <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/80 border border-[#C5A059]/40 text-[#8C6D2E] text-xs font-bold mb-5">
                    خبرة هندسية ودقة في التنفيذ
                  </span>
                  <h1 className="text-3xl sm:text-5xl font-extrabold text-[#1A1D24] mb-6 leading-tight">
                    عن شركة زجاج الرياض
                  </h1>
                  <p
                    data-ai-summary="true"
                    className="text-base sm:text-lg text-[#524E46] leading-relaxed"
                  >
                    نحن شركة متخصصة في توريد وتفصيل وتركيب وصيانة الزجاج المعماري وزجاج السيكوريت في مدينة الرياض. نقدم حلولاً زجاجية متكاملة للفلل والقصور والشركات والمحلات التجارية تشمل الواجهات الهيكلية، القواطع المكتبية، كبائن الشاور، الأبواب، الدرابزين الكريستال والمرايا الديكورية وفق أرقى المعايير الهندسية والجمالية.
                  </p>
                </>
              )}
            </div>
          </div>
        </section>
        <Features />
        <ProjectStats />
        <TrustedPartners />
        <div className="py-12 border-t border-[#C5A059]/20">
          <SectionCTA />
        </div>
      </main>
      <Footer />
    </>
  );
}