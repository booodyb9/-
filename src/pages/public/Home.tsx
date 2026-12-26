import React, { useEffect, useMemo, useState, Suspense } from 'react';
import { useLanguage } from '../../contexts/LanguageContext';
import { useContent } from '../../contexts/ContentContext';
import { safeParseJson } from '../../lib/safeJson';
import SEO from '../../components/SEO';
import Navbar from '../../components/Navbar';
import Hero from '../../components/Hero';

// Lazy load below-the-fold sections independently so Swiper & Motion don't block initial hydration
const GallerySlider = React.lazy(() => import('../../components/GallerySlider'));
const Services = React.lazy(() => import('../../components/Services'));
const Gallery = React.lazy(() => import('../../components/Gallery'));
const Features = React.lazy(() => import('../../components/Features'));
const Process = React.lazy(() => import('../../components/Process'));
const ProjectStats = React.lazy(() => import('../../components/ProjectStats'));
const TrustedPartners = React.lazy(() => import('../../components/TrustedPartners'));
const Testimonials = React.lazy(() => import('../../components/Testimonials'));
const FAQ = React.lazy(() => import('../../components/FAQ'));
const Blog = React.lazy(() => import('../../components/Blog'));
const CostCalculator = React.lazy(() => import('../../components/CostCalculator'));
const Contact = React.lazy(() => import('../../components/Contact'));
const Footer = React.lazy(() => import('../../components/Footer'));

type SectionConfig = { id: string; label?: string; isVisible?: boolean };

const DEFAULT_SECTION_ORDER: SectionConfig[] = [
  { id: 'hero', isVisible: true },
  { id: 'services', isVisible: true },
  { id: 'portfolio', isVisible: true },
  { id: 'blog', isVisible: true },
  { id: 'features', isVisible: true },
  { id: 'stats', isVisible: true },
  { id: 'process', isVisible: true },
  { id: 'gallery_slider', isVisible: true },
  { id: 'partners', isVisible: true },
  { id: 'testimonials', isVisible: true },
  { id: 'faq', isVisible: true },
  { id: 'calculator', isVisible: true },
  { id: 'contact', isVisible: true },
];

function DeferredSection({
  children,
  minHeight = '320px',
  eager = false,
}: {
  children: React.ReactNode;
  minHeight?: string;
  eager?: boolean;
}) {
  const [shouldRender, setShouldRender] = useState(eager);
  const containerRef = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (shouldRender) return;
    const node = containerRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setShouldRender(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldRender(true);
          observer.disconnect();
        }
      },
      { rootMargin: '250px 0px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [shouldRender]);

  return (
    <div ref={containerRef} style={shouldRender ? undefined : { minHeight }}>
      {shouldRender ? (
        <Suspense fallback={<div className="w-full bg-transparent" style={{ minHeight }} />}>
          {children}
        </Suspense>
      ) : null}
    </div>
  );
}

export default function Home() {
  const { language } = useLanguage();
  const { getContent } = useContent();
  const isAr = language === 'ar';
  const homepageSectionsBody = getContent('homepage_sections')?.body;

  const activeSections = useMemo(() => {
    const parsed = safeParseJson<SectionConfig[]>(homepageSectionsBody, []);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return DEFAULT_SECTION_ORDER;
    }
    const knownIds = new Set(DEFAULT_SECTION_ORDER.map((s) => s.id));
    const seenIds = new Set<string>();
    const normalized: SectionConfig[] = [];

    for (const s of parsed) {
      if (!s || typeof s.id !== 'string') continue;
      // Map legacy 'gallery' alias to 'portfolio' and deduplicate
      const mappedId = s.id === 'gallery' ? 'portfolio' : s.id;
      if (!knownIds.has(mappedId) || seenIds.has(mappedId)) continue;
      seenIds.add(mappedId);
      normalized.push({ id: mappedId, isVisible: s.isVisible !== false });
    }

    const missing = DEFAULT_SECTION_ORDER.filter((s) => !seenIds.has(s.id));
    const combined = [...normalized, ...missing];

    // Enforce requested primary flow: hero -> services -> portfolio -> blog
    const priorityIds = ['hero', 'services', 'portfolio', 'blog'];
    const byId = new Map(combined.map((item) => [item.id, item]));
    const pinned = priorityIds
      .map((id) => byId.get(id))
      .filter((item): item is SectionConfig => Boolean(item));
    const rest = combined.filter((item) => !priorityIds.includes(item.id));

    return [...pinned, ...rest].filter((s) => s.isVisible !== false);
  }, [homepageSectionsBody]);

  const renderSection = (sectionId: string, index: number) => {
    const isNearTop = index === 0;
    switch (sectionId) {
      case 'hero':
        return <Hero />;
      case 'gallery_slider':
        return (
          <DeferredSection eager={isNearTop} minHeight="480px">
            <GallerySlider />
          </DeferredSection>
        );
      case 'services':
        return (
          <DeferredSection eager={isNearTop} minHeight="520px">
            <Services />
          </DeferredSection>
        );
      case 'portfolio':
        return (
          <DeferredSection minHeight="500px">
            <Gallery limit={6} featuredOnly />
          </DeferredSection>
        );
      case 'features':
        return (
          <DeferredSection minHeight="440px">
            <Features />
          </DeferredSection>
        );
      case 'process':
        return (
          <DeferredSection minHeight="380px">
            <Process />
          </DeferredSection>
        );
      case 'stats':
        return (
          <DeferredSection minHeight="420px">
            <ProjectStats />
          </DeferredSection>
        );
      case 'partners':
        return (
          <DeferredSection minHeight="240px">
            <TrustedPartners />
          </DeferredSection>
        );
      case 'testimonials':
        return (
          <DeferredSection minHeight="440px">
            <Testimonials />
          </DeferredSection>
        );
      case 'faq':
        return (
          <DeferredSection minHeight="420px">
            <FAQ />
          </DeferredSection>
        );
      case 'blog':
        return (
          <DeferredSection minHeight="460px">
            <Blog />
          </DeferredSection>
        );
      case 'calculator':
        return (
          <DeferredSection minHeight="480px">
            <section id="calculator" className="py-11 sm:py-14 bg-transparent px-4 sm:px-6 lg:px-8">
              <CostCalculator />
            </section>
          </DeferredSection>
        );
      case 'contact':
        return (
          <DeferredSection minHeight="560px">
            <Contact />
          </DeferredSection>
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-transparent pb-20">
      <SEO
        title={
          isAr
            ? 'شركة زجاج الرياض | تركيب واجهات زجاجية، سيكوريت، كبائن شاور ومرايا'
            : 'Riyadh Glass | Architectural Glass Facades, Tempered Glass & Mirrors'
        }
        description={
          isAr
            ? 'شركة زجاج الرياض لتصميم وتنفيذ الواجهات الزجاجية، زجاج سيكوريت، قواطع مكتبية، كبائن شاور، درابزين زجاج ومرايا ديكورية بالرياض، بخبرة 10 سنوات ومعاينة مجانية في كل أحياء الرياض وتنفيذ خلال 1–3 أيام تقريبًا وضمان سنتان على التركيب والإكسسوارات.'
            : 'Riyadh Glass specializes in curtain walls, tempered glass doors, office partitions, shower enclosures, and custom mirrors in Riyadh, with 10 years of experience, free inspection across all Riyadh districts, installation in about 1–3 days, and a two-year warranty on installation and accessories.'
        }
        keywords={
          isAr
            ? 'شركة زجاج الرياض, تركيب زجاج بالرياض, واجهات زجاجية الرياض, زجاج سيكوريت الرياض, كبائن شاور زجاج, قواطع مكتبية زجاجية, درابزين زجاج, تفصيل مرايا الرياض'
            : 'Riyadh Glass, architectural glass Riyadh, tempered glass Saudi Arabia, glass facades Riyadh, shower glass enclosures, office glass partitions'
        }
      />

      <Navbar />

      <main>
        {activeSections.map((sec, idx) => (
          <React.Fragment key={sec.id}>{renderSection(sec.id, idx)}</React.Fragment>
        ))}
      </main>

      <DeferredSection eager minHeight="320px">
        <Footer />
      </DeferredSection>
    </div>
  );
}
