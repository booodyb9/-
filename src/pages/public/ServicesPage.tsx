import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Layers, Tag, ArrowLeft } from 'lucide-react';
import SEO from '../../components/SEO';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import SectionCTA from '../../components/SectionCTA';
import Services from '../../components/Services';
import Process from '../../components/Process';
import Maintenance from '../../components/Maintenance';
import { useContent } from '../../contexts/ContentContext';
import { getSiteSettings } from '../../lib/settings';
import {
  SITE_URL,
  resolvePriceGuide,
  resolveThicknessGuide,
  mergeServicesList,
  normalizeSlug,
} from '../../data/seoCatalog';

export default function ServicesPage() {
  const { getContent, contents } = useContent();
  const settings = getSiteSettings(contents);
  const baseUrl = String(settings.siteUrl || SITE_URL).replace(/\/$/, '');

  const cmsServices = useMemo(() => {
    const raw = getContent('services_items')?.body;
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }, [getContent]);

  const services = useMemo(() => mergeServicesList(cmsServices), [cmsServices]);
  const priceGuide = useMemo(() => {
    try { return resolvePriceGuide(JSON.parse(getContent('price_guide')?.body || '[]')); } catch { return resolvePriceGuide([]); }
  }, [getContent]);
  const thicknessGuide = useMemo(() => {
    try { return resolveThicknessGuide(JSON.parse(getContent('thickness_guide')?.body || '[]')); } catch { return resolveThicknessGuide([]); }
  }, [getContent]);

  const structuredData = {
    '@type': 'ItemList',
    name: 'خدمات شركة زجاج الرياض',
    itemListElement: services.map((service: any, index: number) => {
      const srvSlug = service.slug || normalizeSlug(service.title);
      return {
        '@type': 'ListItem',
        position: index + 1,
        item: {
          '@type': 'Service',
          name: service.title,
          description: service.seoDescription || service.description,
          url: `${baseUrl}/services/${encodeURIComponent(srvSlug)}`,
          provider: {
            '@type': 'HomeAndConstructionBusiness',
            name: settings.companyName || 'شركة زجاج الرياض',
          },
        },
      };
    }),
  };

  return (
    <>
      <SEO
        title="خدمات الزجاج بالرياض | واجهات، سيكوريت، شاور ومرايا"
        description="اكتشف خدمات شركة زجاج الرياض: واجهات زجاجية استركشر، قواطع مكتبية، كبائن شاور 10 ملم، أبواب سيكوريت، درابزين كريستال ومرايا مضيئة مع قائمة الأسعار والسماكات."
        keywords="خدمات زجاج الرياض, تركيب واجهات زجاجية, قواطع مكتبية, كبائن شاور الرياض, أبواب زجاج سيكوريت, درابزين زجاج, مرايا ديكورية, أسعار الزجاج الرياض"
        structuredData={structuredData}
      />
      <Navbar />
      <main className="bg-gradient-to-b from-[#faf5ec] via-[#F7F3EC] to-[#f3e7cd]">
        <header className="pt-32 pb-12 text-center px-4">
          <div className="max-w-4xl mx-auto">
            <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/75 border border-[#c39a3b]/40 text-[#a37e28] text-xs font-bold mb-4">
              حلول معمارية متكاملة بالرياض
            </span>
            <h1 className="text-4xl md:text-5xl font-extrabold text-[#16283f] mb-4">
              خدماتنا الزجاجية
            </h1>
            <p
              data-ai-summary="true"
              className="text-base sm:text-lg text-[#6d7686] max-w-2xl mx-auto leading-relaxed"
            >
              توريد وتفصيل وتركيب وصيانة الواجهات الزجاجية، قواطع المكاتب، كبائن الشاور، الأبواب السيكوريت، الدرابزين الكريستال، والمرايا الديكورية في جميع أحياء الرياض.
            </p>
          </div>
        </header>

        <Services />

        {/* Price & Thickness Comparison Tables */}
        <section className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="rg-glass-card rounded-3xl p-6 sm:p-8 overflow-x-auto">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
              <div>
                <h2 className="text-2xl font-extrabold text-[#16283f] flex items-center gap-2.5">
                  <Tag className="w-6 h-6 text-[#a37e28]" />
                  قائمة الأسعار التقديرية لخدمات الزجاج بالرياض
                </h2>
                <p className="text-xs sm:text-sm text-[#6d7686] mt-1">
                  أسعار إرشادية شاملة التوريد والتركيب الأساسي، وتُحدد بدقة بعد رفع المقاسات بالليزر.
                </p>
              </div>
              <Link
                to={`/blog/${encodeURIComponent('أسعار-وسماكات-الزجاج-السيكوريت-في-الرياض')}`}
                className="inline-flex items-center gap-1.5 text-sm font-bold text-[#a37e28] hover:underline whitespace-nowrap"
              >
                دليل الأسعار التفصيلي
                <ArrowLeft className="w-4 h-4" />
              </Link>
            </div>
            <table className="w-full text-sm text-start border-collapse min-w-[600px]">
              <thead>
                <tr className="border-b border-[#c39a3b]/35 text-[#a37e28]">
                  <th className="py-3 pe-4 font-bold">الخدمة</th>
                  <th className="py-3 pe-4 font-bold">المواصفة</th>
                  <th className="py-3 pe-4 font-bold">السعر التقديري</th>
                  <th className="py-3 font-bold">يشمل</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#c39a3b]/15">
                {priceGuide.map((row, idx) => (
                  <tr key={idx} className="hover:bg-white/40 transition-colors">
                    <td className="py-3.5 pe-4 font-bold">
                      <Link
                        to={`/services/${encodeURIComponent(row.slug)}`}
                        className="text-[#16283f] hover:text-[#a37e28] underline decoration-[#c39a3b]/50 underline-offset-4"
                      >
                        {row.service}
                      </Link>
                    </td>
                    <td className="py-3.5 pe-4 text-[#6d7686]">{row.spec}</td>
                    <td className="py-3.5 pe-4 font-bold text-[#a37e28] whitespace-nowrap">
                      {row.estimatedPrice}
                    </td>
                    <td className="py-3.5 text-[#6d7686] text-xs sm:text-sm">{row.includes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="rg-glass-card rounded-3xl p-6 sm:p-8 overflow-x-auto">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
              <div>
                <h2 className="text-2xl font-extrabold text-[#16283f] flex items-center gap-2.5">
                  <Layers className="w-6 h-6 text-[#a37e28]" />
                  دليل سماكات الزجاج واستخداماته
                </h2>
                <p className="text-xs sm:text-sm text-[#6d7686] mt-1">
                  اختر السماكة الأنسب لمشروعك بين المرايا الديكورية والسيكوريت واللامنيتد والدبل جلاس.
                </p>
              </div>
              <Link
                to={`/blog/${encodeURIComponent('دليل-استخدامات-وأنواع-الزجاج-المعماري')}`}
                className="inline-flex items-center gap-1.5 text-sm font-bold text-[#a37e28] hover:underline whitespace-nowrap"
              >
                اقرأ دليل الأنواع الكامل
                <ArrowLeft className="w-4 h-4" />
              </Link>
            </div>
            <table className="w-full text-sm text-start border-collapse min-w-[600px]">
              <thead>
                <tr className="border-b border-[#c39a3b]/35 text-[#a37e28]">
                  <th className="py-3 pe-4 font-bold">السماكة</th>
                  <th className="py-3 pe-4 font-bold">النوع</th>
                  <th className="py-3 pe-4 font-bold">الاستخدامات المثالية</th>
                  <th className="py-3 font-bold">ملاحظات هندسية</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#c39a3b]/15">
                {thicknessGuide.map((row, idx) => (
                  <tr key={idx} className="hover:bg-white/40 transition-colors">
                    <td className="py-3.5 pe-4 font-bold text-[#16283f] whitespace-nowrap">
                      {row.thickness}
                    </td>
                    <td className="py-3.5 pe-4 font-semibold text-[#a37e28]">{row.type}</td>
                    <td className="py-3.5 pe-4 text-[#16283f]">{row.bestUses}</td>
                    <td className="py-3.5 text-[#6d7686] text-xs sm:text-sm">{row.notes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <Process />
        <Maintenance />
        <div className="py-12 border-t border-[#c39a3b]/20">
          <SectionCTA />
        </div>
      </main>
      <Footer />
    </>
  );
}
