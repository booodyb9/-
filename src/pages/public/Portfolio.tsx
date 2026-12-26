import React, { useMemo } from 'react';
import SEO from '../../components/SEO';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import SectionCTA from '../../components/SectionCTA';
import Gallery from '../../components/Gallery';
import { useContent } from '../../contexts/ContentContext';
import { getSiteSettings } from '../../lib/settings';
import { SITE_URL, mergePortfolioList } from '../../data/seoCatalog';

export default function Portfolio() {
  const { getContent, contents } = useContent();
  const settings = getSiteSettings(contents);
  const baseUrl = String(settings.siteUrl || SITE_URL).replace(/\/$/, '');

  const cmsProjects = useMemo(() => {
    const raw = getContent('premium_portfolio_projects')?.body;
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }, [getContent]);

  const projects = useMemo(() => mergePortfolioList(cmsProjects), [cmsProjects]);

  const structuredData = {
    '@type': 'ItemList',
    name: 'معرض أعمال شركة زجاج الرياض',
    itemListElement: projects.map((p: any, index: number) => ({
      '@type': 'ListItem',
      position: index + 1,
      item: {
        '@type': 'CreativeWork',
        name: p.title,
        description: p.description,
        image: p.coverImage || p.image,
        url: `${baseUrl}/portfolio/${encodeURIComponent(p.slug || p.id)}`,
      },
    })),
  };

  return (
    <>
      <SEO
        title="معرض أعمال زجاج الرياض | مشاريع واجهات ودرابزين وسيكوريت"
        description="تصفح أحدث مشاريع شركة زجاج الرياض المنفذة في حطين والسليمانية والنخيل وطريق الملك فهد: واجهات هيكلية، زجاج ذكي، درابزين كريستال وقواطع مكتبية."
        keywords="مشاريع زجاج الرياض, معرض أعمال زجاج, صور واجهات زجاجية, درابزين كريستال الرياض, قواطع مكتبية شركات"
        structuredData={structuredData}
      />
      <Navbar />
      <main className="bg-gradient-to-b from-[#FBF9F5] via-[#F7F3EC] to-[#EFE9DE]">
        <header className="pt-32 pb-8 text-center px-4">
          <div className="max-w-4xl mx-auto">
            <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/75 border border-[#C5A059]/40 text-[#8C6D2E] text-xs font-bold mb-4">
              نماذج منفذة في أحياء الرياض
            </span>
            <h1 className="text-4xl md:text-5xl font-extrabold text-[#1A1D24] mb-4">
              معرض الأعمال
            </h1>
            <p
              data-ai-summary="true"
              className="text-base sm:text-lg text-[#524E46] max-w-2xl mx-auto leading-relaxed"
            >
              تصفح مشاريعنا المميزة في القصور والفلل والأبراج والمقار الإدارية بمدينة الرياض، مع تفاصيل المواد المستخدمة وصور التنفيذ.
            </p>
          </div>
        </header>

        <Gallery />
        <div className="py-12 border-t border-[#C5A059]/20">
          <SectionCTA />
        </div>
      </main>
      <Footer />
    </>
  );
}