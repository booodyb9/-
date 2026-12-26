import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import SEO from '../../components/SEO';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import { useContent } from '../../contexts/ContentContext';
import { useAuth } from '../../contexts/AuthContext';

// Import all sections we can dynamically render
import Hero from '../../components/Hero';
import Services from '../../components/Services';
import Process from '../../components/Process';
import GlassVisualizer from '../../components/GlassVisualizer';
import ProjectStats from '../../components/ProjectStats';
import Features from '../../components/Features';
import Gallery from '../../components/Gallery';
import Testimonials from '../../components/Testimonials';
import TrustedPartners from '../../components/TrustedPartners';
import FAQ from '../../components/FAQ';
import Maintenance from '../../components/Maintenance';
import Blog from '../../components/Blog';
import Contact from '../../components/Contact';

const SectionMap: Record<string, React.FC> = {
  'Hero': Hero,
  'Services': Services,
  'Process': Process,
  'GlassVisualizer': GlassVisualizer,
  'ProjectStats': ProjectStats,
  'Features': Features,
  'Gallery': Gallery,
  'Testimonials': Testimonials,
  'TrustedPartners': TrustedPartners,
  'FAQ': FAQ,
  'Maintenance': Maintenance,
  'Blog': Blog,
  'Contact': Contact
};

export default function DynamicPage() {
  const { slug } = useParams();
  const { contents, loading } = useContent();
  const { isAdmin } = useAuth();
  const [pageData, setPageData] = useState<any>(null);

  useEffect(() => {
    if (loading) return;
    
    const pages = contents.filter(c => c.key.startsWith('page_') && c.type === 'page');
    for (const p of pages) {
      if (!p.body) continue;
      try {
        const data = JSON.parse(p.body);
        if (data.slug === slug) {
          if (data.status === 'draft' && !isAdmin) {
             setPageData('not_found');
             return;
          }
          setPageData(data);
          return;
        }
      } catch (err) {
        console.error("Error parsing page JSON", err);
      }
    }
    
    setPageData('not_found');
  }, [slug, contents, loading, isAdmin]);

  if (loading || !pageData) {
    return (
      <>
        <Navbar />
        <main className="min-h-screen pt-32 flex items-center justify-center bg-gray-50">
          <div className="w-12 h-12 border-4 border-[#0284C7] border-t-transparent rounded-full animate-spin"></div>
        </main>
        <Footer />
      </>
    );
  }

  if (pageData === 'not_found') {
    return (
      <>
        <SEO title="الصفحة غير موجودة | 404" />
        <Navbar />
        <main className="min-h-screen pt-32 pb-16 px-4 flex flex-col items-center justify-center text-center bg-gray-50">
          <div className="bg-white border border-gray-100 shadow-xl rounded-3xl px-8 py-12 sm:px-14 sm:py-16 max-w-lg w-full">
            <div className="text-8xl sm:text-9xl font-extrabold text-[#0284C7] mb-4">404</div>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0F172A] mb-4">عذراً، الصفحة غير موجودة</h2>
            <p className="text-gray-600 mb-8">يبدو أن الصفحة التي تبحث عنها قد تم نقلها أو حذفها، أو أن الرابط غير صحيح.</p>
            <Link to="/" className="bg-[#0284C7] hover:bg-[#0369A1] text-white inline-flex items-center justify-center px-8 py-3.5 rounded-full font-bold shadow-lg shadow-sky-600/20 transition-all">العودة للرئيسية</Link>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  return (
    <>

      <SEO
        title={`${pageData.seo?.title || pageData.title} | شركة زجاج الرياض`}
        description={pageData.seo?.description}
        keywords={pageData.seo?.keywords}
        canonical={pageData.seo?.canonical}
        image={pageData.seo?.ogImage}
        noindex={pageData.seo?.noindex}
      />

      <Navbar />
      <main className="min-h-screen pt-20 bg-white">

        {pageData.featuredImage && (
            <div className="w-full h-[40vh] md:h-[50vh] relative">
                <img loading="lazy" decoding="async" src={pageData.featuredImage} alt={pageData.title || 'صورة'} className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-[#0F172A]/50 flex items-center justify-center">
                    <h1 className="text-4xl md:text-5xl font-bold text-white px-4 text-center">{pageData.title}</h1>
                </div>
            </div>
        )}

        {!pageData.featuredImage && (
            <div className="bg-[#0F172A] py-16">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <h1 className="text-4xl font-bold text-white">{pageData.title}</h1>
                </div>
            </div>
        )}

        {pageData.content && (
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
                <div className="bg-white border border-gray-100 shadow-sm rounded-3xl p-8 md:p-12 prose prose-lg max-w-none text-gray-600" dangerouslySetInnerHTML={{ __html: pageData.content }} />
            </div>
        )}

        {pageData.sections && pageData.sections.map((sectionName: string, index: number) => {
            if (sectionName === 'CustomHTML') {
                return (
                    <div key={`custom-${index}`} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 text-center text-gray-500 border border-dashed border-gray-300 my-8 rounded-2xl">
                        Custom HTML block (not implemented yet)
                    </div>
                );
            }
            const SectionComponent = SectionMap[sectionName];
            if (SectionComponent) {
                return <SectionComponent key={`${sectionName}-${index}`} />;
            }
            return null;
        })}

      </main>
      <Footer />
    </>
  );
}
