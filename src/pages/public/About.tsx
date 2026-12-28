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
      <main className="pt-20 min-h-screen bg-gradient-to-b from-[#faf5ec] via-[#F7F3EC] to-[#f3e7cd]">
        <section className="py-16 sm:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl mx-auto text-center rg-glass-card rounded-3xl p-8 sm:p-12">
              {aboutContent?.body ? (
                <div
                  className="prose prose-lg mx-auto text-[#3D3A34] prose-headings:text-[#16283f]"
                  dangerouslySetInnerHTML={{ __html: aboutContent.body }}
                />
              ) : (
                <>
                  <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/80 border border-[#c39a3b]/40 text-[#a37e28] text-xs font-bold mb-5">
                    خبرة هندسية ودقة في التنفيذ
                  </span>
                  <h1 className="text-3xl sm:text-5xl font-extrabold text-[#16283f] mb-6 leading-tight">
                    عن شركة زجاج الرياض
                  </h1>
                  <p
                    data-ai-summary="true"
                    className="text-base sm:text-lg text-[#6d7686] leading-relaxed"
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
        <div className="py-12 border-t border-[#c39a3b]/20">
          <SectionCTA />
        </div>
      </main>
      <Footer />
    </>
  );
}