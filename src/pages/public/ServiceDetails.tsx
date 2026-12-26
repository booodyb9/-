import React, { useMemo, useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Phone,
  MessageCircle,
  BookOpen,
  Layers,
  Sparkles,
  X,
  Briefcase,
  Tag,
} from 'lucide-react';
import SEO from '../../components/SEO';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import WhatsAppInlineCTA from '../../components/WhatsAppInlineCTA';
import SectionCTA from '../../components/SectionCTA';
import { useContent } from '../../contexts/ContentContext';
import { getSiteSettings, normalizeWhatsAppNumber } from '../../lib/settings';
import {
  SITE_URL,
  RIYADH_DISTRICTS,
  resolvePriceGuide,
  resolveThicknessGuide,
  findServiceInCatalogOrCms,
  mergeServicesList,
  mergePortfolioList,
  mergeBlogList,
  normalizeGalleryImages,
  normalizeSlug,
  GalleryImageMeta,
  FAQItem,
} from '../../data/seoCatalog';

export default function ServiceDetails() {
  const { slug } = useParams();
  const { getContent, contents } = useContent();
  const priceGuide = useMemo(() => {
    try { return resolvePriceGuide(JSON.parse(getContent('price_guide')?.body || '[]')); } catch { return resolvePriceGuide([]); }
  }, [getContent]);
  const thicknessGuide = useMemo(() => {
    try { return resolveThicknessGuide(JSON.parse(getContent('thickness_guide')?.body || '[]')); } catch { return resolveThicknessGuide([]); }
  }, [getContent]);
  const settings = getSiteSettings(contents);
  const phoneDisplay = String(settings.phoneNumber || '0510233706');
  const phoneHref = `tel:${phoneDisplay.replace(/\s+/g, '')}`;
  const whatsappNumber = normalizeWhatsAppNumber(settings.whatsappNumber || phoneDisplay);

  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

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

  const cmsBlogs = useMemo(() => {
    const raw = getContent('blog_items')?.body;
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }, [getContent]);

  const matchResult = useMemo(
    () => findServiceInCatalogOrCms(slug, cmsServices),
    [slug, cmsServices]
  );
  const service = matchResult?.item || null;

  const allServices = useMemo(() => mergeServicesList(cmsServices), [cmsServices]);
  const allProjects = useMemo(() => mergePortfolioList(cmsProjects), [cmsProjects]);
  const allBlogs = useMemo(() => mergeBlogList(cmsBlogs), [cmsBlogs]);

  const galleryImages: GalleryImageMeta[] = useMemo(() => {
    if (!service) return [];
    const normalized = normalizeGalleryImages(
      service.galleryImages,
      matchResult?.catalogMatch?.galleryImages,
      service.title
    );
    if (service.image && !normalized.some((img) => img.url === service.image)) {
      return [
        {
          url: service.image,
          alt: service.imageAlt || service.altText || `${service.title} بالرياض - شركة زجاج الرياض`,
          title: service.imageTitle || service.title,
          description: service.imageDescription || service.description,
        },
        ...normalized,
      ];
    }
    return normalized;
  }, [service, matchResult]);

  const linkedProjects = useMemo(() => {
    if (!service) return [];
    const targetRefs = (service.relatedProjects || []).map((r: string) => normalizeSlug(r));
    const explicit = allProjects.filter((p: any) =>
      targetRefs.some(
        (ref: string) =>
          normalizeSlug(p.slug || '') === ref ||
          normalizeSlug(p.legacySlug || '') === ref ||
          normalizeSlug(p.id || '') === ref ||
          normalizeSlug(p.title || '') === ref
      )
    );
    if (explicit.length > 0) return explicit.slice(0, 4);
    const serviceNorm = normalizeSlug(service.slug || service.title || '');
    return allProjects
      .filter((p: any) =>
        (p.relatedServices || []).some((rs: string) => normalizeSlug(rs) === serviceNorm)
      )
      .slice(0, 4);
  }, [service, allProjects]);

  const linkedBlogs = useMemo(() => {
    if (!service) return [];
    const targetRefs = (service.relatedBlogs || []).map((r: string) => normalizeSlug(r));
    const explicit = allBlogs.filter((b: any) =>
      targetRefs.some(
        (ref: string) =>
          normalizeSlug(b.slug || '') === ref ||
          normalizeSlug(b.legacySlug || '') === ref ||
          normalizeSlug(b.id || '') === ref ||
          normalizeSlug(b.title || '') === ref
      )
    );
    if (explicit.length > 0) return explicit.slice(0, 4);
    const serviceNorm = normalizeSlug(service.slug || service.title || '');
    return allBlogs
      .filter((b: any) =>
        (b.relatedServices || []).some((rs: string) => normalizeSlug(rs) === serviceNorm)
      )
      .slice(0, 4);
  }, [service, allBlogs]);

  const relatedServices = useMemo(() => {
    if (!service) return [];
    const targetRefs = (service.relatedServices || []).map((r: string) => normalizeSlug(r));
    const currentSlug = normalizeSlug(service.slug || service.title || '');
    const explicit = allServices.filter(
      (s: any) =>
        normalizeSlug(s.slug || s.title || '') !== currentSlug &&
        targetRefs.some(
          (ref: string) =>
            normalizeSlug(s.slug || '') === ref ||
            normalizeSlug(s.title || '') === ref ||
            normalizeSlug(s.id || '') === ref
        )
    );
    if (explicit.length > 0) return explicit.slice(0, 4);
    return allServices
      .filter((s: any) => normalizeSlug(s.slug || s.title || '') !== currentSlug)
      .slice(0, 4);
  }, [service, allServices]);

  const relevantPrices = useMemo(() => {
    if (!service) return [];
    const currentSlug = normalizeSlug(service.slug || service.title || '');
    const matched = priceGuide.filter((row) => normalizeSlug(row.slug) === currentSlug);
    return matched.length > 0 ? matched : priceGuide.slice(0, 4);
  }, [service]);

  useEffect(() => {
    if (lightboxIndex !== null) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'auto';
    }
    return () => {
      document.body.style.overflow = 'auto';
    };
  }, [lightboxIndex]);

  useEffect(() => {
    setOpenFaq(0);
    setLightboxIndex(null);
  }, [slug]);

  if (!service) {
    return (
      <>
        <Navbar />
        <main className="min-h-screen pt-32 pb-16 px-4 flex flex-col items-center justify-center bg-gradient-to-b from-[#FBF9F5] to-[#EFE9DE]">
          <div className="rg-glass-card rounded-3xl px-10 py-12 text-center max-w-md">
            <h1 className="text-2xl font-extrabold text-[#1A1D24] mb-4">الخدمة غير موجودة</h1>
            <p className="text-[#524E46] mb-6 text-sm leading-relaxed">
              عذراً، لم يتم العثور على الخدمة المطلوبة. يمكنك استعراض جميع خدمات زجاج الرياض المتاحة.
            </p>
            <Link to="/services" className="rg-gold-btn inline-flex items-center gap-2 px-7 py-3 rounded-full font-bold text-sm">
              <ArrowRight className="w-4 h-4" />
              العودة لجميع الخدمات
            </Link>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  const baseUrl = String(settings.siteUrl || SITE_URL).replace(/\/$/, '');
  const serviceSlug = service.slug || normalizeSlug(service.title);
  const serviceUrl = `${baseUrl}/services/${encodeURIComponent(serviceSlug)}`;
  const faqs: FAQItem[] = Array.isArray(service.faqs) ? service.faqs.filter((f: any) => f?.question && f?.answer) : [];

  const structuredData: any[] = [
    {
      '@type': 'Service',
      '@id': `${serviceUrl}#service`,
      name: service.title,
      alternateName: service.subtitle || undefined,
      serviceType: service.focusTopic || service.title,
      description: service.seoDescription || service.description,
      url: serviceUrl,
      image: galleryImages.map((g) => g.url),
      provider: {
        '@type': 'HomeAndConstructionBusiness',
        '@id': `${baseUrl}/#organization`,
        name: settings.companyName || 'شركة زجاج الرياض',
        telephone: phoneDisplay,
        url: baseUrl,
      },
      areaServed: [
        { '@type': 'City', name: 'الرياض' },
        ...RIYADH_DISTRICTS.slice(0, 6).map((d) => ({ '@type': 'Place', name: `${d}، الرياض` })),
      ],
      hasOfferCatalog: relevantPrices.length
        ? {
            '@type': 'OfferCatalog',
            name: `باقات ${service.title} بالرياض`,
            itemListElement: relevantPrices.map((row) => ({
              '@type': 'Offer',
              name: `${row.service} - ${row.spec}`,
              description: `${row.estimatedPrice} (${row.includes})`,
            })),
          }
        : undefined,
    },
    ...galleryImages.slice(0, 6).map((img) => ({
      '@type': 'ImageObject',
      contentUrl: img.url.startsWith('http') ? img.url : `${baseUrl}${img.url}`,
      name: img.title || service.title,
      caption: img.alt || img.description || service.title,
      description: img.description || img.alt || service.description,
    })),
  ];

  if (faqs.length > 0) {
    structuredData.push({
      '@type': 'FAQPage',
      '@id': `${serviceUrl}#faq`,
      mainEntity: faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.answer,
        },
      })),
    });
  }

  return (
    <>
      <SEO
        title={service.seoTitle || `${service.title} بالرياض | شركة زجاج الرياض`}
        description={service.seoDescription || service.description}
        keywords={service.seoKeywords}
        canonical={service.seoCanonical || serviceUrl}
        image={service.seoImage || service.image}
        imageAlt={service.seoImageAlt || service.imageAlt || `${service.title} - شركة زجاج الرياض`}
        noindex={service.seoNoIndex}
        structuredData={structuredData}
      />

      <Navbar />

      <main className="min-h-screen bg-gradient-to-b from-[#FBF9F5] via-[#F7F3EC] to-[#EFE9DE] pt-24 pb-20">
        {/* Hero Header */}
        <section className="relative overflow-hidden pb-12 pt-6">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <nav aria-label="مسار التنقل" className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-[#524E46] mb-6">
              <Link to="/" className="hover:text-[#8C6D2E] transition-colors">الرئيسية</Link>
              <span>/</span>
              <Link to="/services" className="hover:text-[#8C6D2E] transition-colors">الخدمات</Link>
              <span>/</span>
              <span className="text-[#8C6D2E] font-bold">{service.title}</span>
            </nav>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55 }}
                className="lg:col-span-6 space-y-5"
              >
                {service.subtitle && (
                  <p
                    className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/75 border border-[#C5A059]/40 text-[#8C6D2E] text-xs font-bold tracking-wider"
                    dir="ltr"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#C5A059]" />
                    {service.subtitle}
                  </p>
                )}

                <h1 className="text-3xl sm:text-5xl font-extrabold text-[#1A1D24] leading-tight">
                  {service.title} بالرياض
                </h1>

                <p className="text-base sm:text-lg text-[#524E46] leading-relaxed">
                  {service.description}
                </p>

                {service.summaryForAI && (
                  <div
                    data-ai-summary="true"
                    className="rg-glass-panel rounded-2xl p-4 sm:p-5 border border-[#C5A059]/35 bg-white/70"
                  >
                    <div className="flex items-center gap-2 text-xs font-bold text-[#8C6D2E] mb-1.5">
                      <Sparkles className="w-3.5 h-3.5" />
                      ملخص تنفيذي سريع
                    </div>
                    <p className="text-sm text-[#1A1D24] leading-relaxed">{service.summaryForAI}</p>
                  </div>
                )}

                <div className="flex flex-wrap gap-3 pt-2">
                  <a
                    href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(`مرحباً، أود طلب معاينة وتسعيرة لخدمة: ${service.title} بالرياض`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rg-gold-btn inline-flex items-center gap-2 px-6 py-3.5 rounded-full font-bold text-sm"
                  >
                    <MessageCircle className="w-4 h-4" />
                    اطلب عرض سعر عبر واتساب
                  </a>
                  <a
                    href={phoneHref}
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full font-bold text-sm bg-white/80 hover:bg-white text-[#1A1D24] border border-[#C5A059]/45 transition-colors"
                  >
                    <Phone className="w-4 h-4 text-[#8C6D2E]" />
                    <span dir="ltr">{phoneDisplay}</span>
                  </a>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.6 }}
                className="lg:col-span-6"
              >
                <div className="rg-gold-frame rounded-3xl overflow-hidden shadow-[0_24px_55px_-22px_rgba(68,53,24,0.3)] bg-[#EFE9DE]">
                  <img width={1200} height={800}
                    src={service.image}
                    alt={service.imageAlt || service.altText || `${service.title} بالرياض`}
                    title={service.imageTitle || service.title}
                    fetchPriority="high"
                    className="w-full h-[320px] sm:h-[420px] object-cover cursor-pointer hover:scale-105 transition-transform duration-700"
                    onClick={() => galleryImages.length > 0 && setLightboxIndex(0)}
                  />
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* Main Content Grid */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          {/* Technical Specs & Benefits */}
          {(service.specs?.length > 0 || service.benefits?.length > 0) && (
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {service.specs?.length > 0 && (
                <div className="lg:col-span-7 rg-glass-card rounded-3xl p-6 sm:p-8">
                  <h2 className="text-xl sm:text-2xl font-extrabold text-[#1A1D24] mb-5 flex items-center gap-2.5">
                    <Layers className="w-5 h-5 text-[#B59044]" />
                    المواصفات الفنية المعتمدة
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {service.specs.map((spec: any, idx: number) => (
                      <div
                        key={idx}
                        className="rounded-2xl bg-white/75 border border-[#C5A059]/25 p-4"
                      >
                        <div className="text-xs font-bold text-[#8C6D2E] mb-1">{spec.label}</div>
                        <div className="text-sm sm:text-base font-bold text-[#1A1D24]">{spec.value}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {service.benefits?.length > 0 && (
                <div className="lg:col-span-5 rg-glass-card rounded-3xl p-6 sm:p-8">
                  <h2 className="text-xl sm:text-2xl font-extrabold text-[#1A1D24] mb-5 flex items-center gap-2.5">
                    <CheckCircle2 className="w-5 h-5 text-[#B59044]" />
                    لماذا تختارنا؟
                  </h2>
                  <ul className="space-y-3.5">
                    {service.benefits.map((benefit: string, idx: number) => (
                      <li key={idx} className="flex items-start gap-3 text-sm sm:text-base text-[#1A1D24]">
                        <CheckCircle2 className="w-5 h-5 text-[#C5A059] shrink-0 mt-0.5" />
                        <span className="leading-relaxed">{benefit}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          )}

          {/* Full Rich Description */}
          <section className="rg-glass-card rounded-3xl p-6 sm:p-10">
            <div
              className="prose prose-lg max-w-none text-[#3D3A34] prose-headings:text-[#1A1D24] prose-headings:font-extrabold prose-strong:text-[#1A1D24] prose-li:marker:text-[#C5A059] prose-a:text-[#8C6D2E] hover:prose-a:text-[#6E5320] leading-relaxed"
              dangerouslySetInnerHTML={{ __html: service.full_description || service.description }}
            />
            <div className="mt-8">
              <WhatsAppInlineCTA message={`مرحباً، أود الاستفسار عن خدمة: ${service.title} بالرياض`} />
            </div>
          </section>

          {/* Service Image Gallery */}
          {galleryImages.length > 0 && (
            <section>
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
                <div>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-[#1A1D24]">
                    معرض صور {service.title}
                  </h2>
                  <p className="text-sm text-[#8C6D2E] mt-1">
                    نماذج مختارة من أعمال التركيب والتنفيذ في مدينة الرياض
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {galleryImages.map((img, idx) => (
                  <figure
                    key={`${img.url}-${idx}`}
                    onClick={() => setLightboxIndex(idx)}
                    className="group cursor-pointer rg-glass-card rounded-2xl overflow-hidden p-2.5 flex flex-col"
                  >
                    <div className="rg-gold-frame rounded-xl overflow-hidden aspect-[4/3] bg-[#EFE9DE]">
                      <img width={1200} height={800}
                        loading="lazy"
                        decoding="async"
                        src={img.url}
                        alt={img.alt || `${service.title} - صورة تنفيذ ${idx + 1} بالرياض`}
                        title={img.title || service.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                      />
                    </div>
                    {(img.title || img.description) && (
                      <figcaption className="px-2 pt-3 pb-1 text-start">
                        {img.title && (
                          <div className="font-bold text-sm text-[#1A1D24] group-hover:text-[#8C6D2E] transition-colors">
                            {img.title}
                          </div>
                        )}
                        {img.description && (
                          <p className="text-xs text-[#524E46] mt-1 line-clamp-2 leading-relaxed">
                            {img.description}
                          </p>
                        )}
                      </figcaption>
                    )}
                  </figure>
                ))}
              </div>
            </section>
          )}

          {/* Price & Thickness Quick Guide */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rg-glass-card rounded-3xl p-6 sm:p-8 overflow-x-auto">
              <div className="flex items-center justify-between gap-3 mb-4">
                <h2 className="text-xl font-extrabold text-[#1A1D24] flex items-center gap-2">
                  <Tag className="w-5 h-5 text-[#B59044]" />
                  الأسعار التقديرية بالرياض
                </h2>
                <Link
                  to={`/blog/${encodeURIComponent('أسعار-وسماكات-الزجاج-السيكوريت-في-الرياض')}`}
                  className="text-xs font-bold text-[#8C6D2E] hover:underline whitespace-nowrap"
                >
                  قائمة الأسعار الكاملة ←
                </Link>
              </div>
              <table className="w-full text-sm text-start border-collapse">
                <thead>
                  <tr className="border-b border-[#C5A059]/30 text-[#8C6D2E]">
                    <th className="py-2.5 pe-3 font-bold">الخدمة / المواصفة</th>
                    <th className="py-2.5 font-bold whitespace-nowrap">السعر التقديري</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#C5A059]/15">
                  {relevantPrices.map((row, idx) => (
                    <tr key={idx}>
                      <td className="py-3 pe-3">
                        <div className="font-bold text-[#1A1D24]">{row.service}</div>
                        <div className="text-xs text-[#524E46]">{row.spec}</div>
                      </td>
                      <td className="py-3 font-bold text-[#8C6D2E] whitespace-nowrap">
                        {row.estimatedPrice}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="text-xs text-[#524E46] mt-4">
                * الأسعار إرشادية وتُحدد بدقة بعد المعاينة ورفع المقاسات بالليزر ونوع الإكسسوارات.
              </p>
            </div>

            <div className="rg-glass-card rounded-3xl p-6 sm:p-8 overflow-x-auto">
              <div className="flex items-center justify-between gap-3 mb-4">
                <h2 className="text-xl font-extrabold text-[#1A1D24] flex items-center gap-2">
                  <Layers className="w-5 h-5 text-[#B59044]" />
                  دليل السماكات والاستخدامات
                </h2>
                <Link
                  to={`/blog/${encodeURIComponent('دليل-استخدامات-وأنواع-الزجاج-المعماري')}`}
                  className="text-xs font-bold text-[#8C6D2E] hover:underline whitespace-nowrap"
                >
                  اقرأ الدليل الكامل ←
                </Link>
              </div>
              <table className="w-full text-sm text-start border-collapse">
                <thead>
                  <tr className="border-b border-[#C5A059]/30 text-[#8C6D2E]">
                    <th className="py-2.5 pe-3 font-bold whitespace-nowrap">السماكة</th>
                    <th className="py-2.5 font-bold">أفضل استخدام</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#C5A059]/15">
                  {thicknessGuide.slice(0, 5).map((row, idx) => (
                    <tr key={idx}>
                      <td className="py-3 pe-3 font-bold text-[#1A1D24] whitespace-nowrap">
                        {row.thickness}
                      </td>
                      <td className="py-3 text-[#524E46] text-xs sm:text-sm leading-relaxed">
                        <span className="font-semibold text-[#8C6D2E]">{row.type}: </span>
                        {row.bestUses}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Linked Projects */}
          {linkedProjects.length > 0 && (
            <section>
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl sm:text-3xl font-extrabold text-[#1A1D24] flex items-center gap-2.5">
                  <Briefcase className="w-6 h-6 text-[#B59044]" />
                  مشاريع منفذة ضمن {service.title}
                </h2>
                <Link to="/portfolio" className="text-sm font-bold text-[#8C6D2E] hover:underline">
                  كل المشاريع ←
                </Link>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {linkedProjects.map((project: any) => (
                  <Link
                    key={project.id || project.slug}
                    to={`/portfolio/${encodeURIComponent(project.slug || project.id)}`}
                    className="group rg-glass-card rounded-2xl p-2.5 overflow-hidden flex flex-col"
                  >
                    <div className="rg-gold-frame rounded-xl overflow-hidden aspect-[4/3] bg-[#EFE9DE]">
                      <img width={1200} height={800}
                        loading="lazy"
                        decoding="async"
                        src={project.coverImage || project.image}
                        alt={project.imageAlt || `${project.title} - مشروع زجاج بالرياض`}
                        title={project.imageTitle || project.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                      />
                    </div>
                    <div className="p-2 pt-3 flex-1 flex flex-col">
                      <span className="text-xs font-bold text-[#8C6D2E]">{project.category}</span>
                      <h3 className="font-bold text-base text-[#1A1D24] group-hover:text-[#8C6D2E] transition-colors mt-1">
                        {project.title}
                      </h3>
                      {project.location && (
                        <p className="text-xs text-[#524E46] mt-1.5 flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-[#C5A059]" />
                          {project.location}
                        </p>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Linked Articles */}
          {linkedBlogs.length > 0 && (
            <section>
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl sm:text-3xl font-extrabold text-[#1A1D24] flex items-center gap-2.5">
                  <BookOpen className="w-6 h-6 text-[#B59044]" />
                  أدلة ومقالات مرتبطة بالخدمة
                </h2>
                <Link to="/blog" className="text-sm font-bold text-[#8C6D2E] hover:underline">
                  كل المقالات ←
                </Link>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {linkedBlogs.map((post: any) => (
                  <Link
                    key={post.id || post.slug}
                    to={`/blog/${encodeURIComponent(post.slug || normalizeSlug(post.title))}`}
                    className="group rg-glass-card rounded-2xl p-3 flex flex-col"
                  >
                    <div className="rg-gold-frame rounded-xl overflow-hidden h-44 bg-[#EFE9DE]">
                      <img width={1200} height={800}
                        loading="lazy"
                        decoding="async"
                        src={post.image}
                        alt={post.imageAlt || post.title}
                        title={post.imageTitle || post.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                      />
                    </div>
                    <div className="p-2 pt-3 flex-1 flex flex-col">
                      <span className="text-xs font-bold text-[#8C6D2E]">{post.category}</span>
                      <h3 className="font-bold text-base text-[#1A1D24] group-hover:text-[#8C6D2E] transition-colors mt-1 line-clamp-2">
                        {post.title}
                      </h3>
                      <p className="text-xs text-[#524E46] mt-2 line-clamp-2 leading-relaxed flex-1">
                        {post.excerpt}
                      </p>
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#8C6D2E] mt-3">
                        اقرأ الدليل
                        <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-1 transition-transform" />
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Related Services */}
          {relatedServices.length > 0 && (
            <section className="rg-glass-panel rounded-3xl p-6 sm:p-8">
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#1A1D24] mb-5">
                خدمات أخرى مرتبطة بـ {service.title}
              </h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {relatedServices.map((rel: any) => (
                  <Link
                    key={rel.slug || rel.title}
                    to={`/services/${encodeURIComponent(rel.slug || normalizeSlug(rel.title))}`}
                    className="group bg-white/75 hover:bg-white border border-[#C5A059]/30 hover:border-[#C5A059] rounded-2xl p-3 flex items-center gap-3 transition-all"
                  >
                    <img width={1200} height={800}
                      loading="lazy"
                      decoding="async"
                      src={rel.image}
                      alt={rel.imageAlt || rel.title}
                      className="w-14 h-14 rounded-xl object-cover shrink-0 border border-[#C5A059]/30"
                    />
                    <div className="min-w-0">
                      <div className="font-bold text-sm text-[#1A1D24] group-hover:text-[#8C6D2E] truncate">
                        {rel.title}
                      </div>
                      <div className="text-[11px] text-[#524E46] mt-0.5">عرض التفاصيل ←</div>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Riyadh Districts Coverage */}
          <section className="rg-glass-panel rounded-3xl p-6 sm:p-8">
            <h2 className="text-xl font-extrabold text-[#1A1D24] mb-3 flex items-center gap-2">
              <MapPin className="w-5 h-5 text-[#B59044]" />
              نخدم جميع أحياء مدينة الرياض
            </h2>
            <p className="text-sm text-[#524E46] mb-4">
              فريق المعاينة والتركيب يصل إلى موقعك في شمال وشرق ووسط وغرب الرياض لرفع المقاسات وتنفيذ {service.title}:
            </p>
            <div className="flex flex-wrap gap-2">
              {RIYADH_DISTRICTS.map((district) => (
                <span
                  key={district}
                  className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-white/80 border border-[#C5A059]/30 text-[#1A1D24]"
                >
                  {district}
                </span>
              ))}
            </div>
          </section>

          {/* FAQs Accordion */}
          {faqs.length > 0 && (
            <section className="rg-glass-card rounded-3xl p-6 sm:p-8">
              <h2 className="text-2xl font-extrabold text-[#1A1D24] mb-6">
                الأسئلة الشائعة حول {service.title}
              </h2>
              <div className="space-y-3">
                {faqs.map((faq, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div
                      key={idx}
                      className="rounded-2xl border border-[#C5A059]/30 bg-white/75 overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                        className="w-full px-5 py-4 text-start flex items-center justify-between gap-4 font-bold text-[#1A1D24] hover:text-[#8C6D2E] transition-colors"
                      >
                        <span className="text-sm sm:text-base">{faq.question}</span>
                        <ChevronDown
                          className={`w-5 h-5 text-[#B59044] shrink-0 transition-transform ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.25 }}
                            className="overflow-hidden"
                          >
                            <div className="px-5 pb-5 text-sm sm:text-base text-[#524E46] leading-relaxed border-t border-[#C5A059]/15 pt-3">
                              {faq.answer}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Bottom CTA */}
          <SectionCTA />
          <div className="text-center">
            <Link
              to="/services"
              className="inline-flex items-center gap-2 px-8 py-3 rounded-full bg-white/80 hover:bg-white border border-[#C5A059]/45 text-[#1A1D24] font-bold text-sm transition-colors"
            >
              <ArrowRight className="w-4 h-4 text-[#8C6D2E]" />
              العودة إلى جميع الخدمات
            </Link>
          </div>
        </div>
      </main>

      {/* Gallery Lightbox */}
      <AnimatePresence>
        {lightboxIndex !== null && galleryImages[lightboxIndex] && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[1050] bg-[#1A1D24]/92 backdrop-blur-md flex items-center justify-center p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) setLightboxIndex(null);
            }}
          >
            <button
              type="button"
              aria-label="إغلاق"
              onClick={() => setLightboxIndex(null)}
              className="absolute top-6 right-6 text-white/80 hover:text-white bg-white/10 hover:bg-[#C5A059]/30 border border-[#C5A059]/40 p-2.5 rounded-full transition-colors"
            >
              <X className="w-6 h-6" />
            </button>

            {galleryImages.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="السابق"
                  onClick={() =>
                    setLightboxIndex((prev) =>
                      prev !== null ? (prev > 0 ? prev - 1 : galleryImages.length - 1) : 0
                    )
                  }
                  className="absolute left-4 md:left-8 text-white/80 hover:text-white bg-white/10 hover:bg-[#C5A059]/30 border border-[#C5A059]/40 p-3 rounded-full transition-colors"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
                <button
                  type="button"
                  aria-label="التالي"
                  onClick={() =>
                    setLightboxIndex((prev) =>
                      prev !== null ? (prev < galleryImages.length - 1 ? prev + 1 : 0) : 0
                    )
                  }
                  className="absolute right-4 md:right-8 text-white/80 hover:text-white bg-white/10 hover:bg-[#C5A059]/30 border border-[#C5A059]/40 p-3 rounded-full transition-colors"
                >
                  <ChevronRight className="w-6 h-6" />
                </button>
              </>
            )}

            <div className="max-w-4xl w-full flex flex-col items-center gap-4">
              <img width={1200} height={800}
                src={galleryImages[lightboxIndex].url}
                alt={galleryImages[lightboxIndex].alt || service.title}
                className="max-w-full max-h-[75vh] object-contain rounded-2xl border border-[#C5A059]/40 shadow-2xl"
              />
              <div className="text-center text-white px-4">
                <div className="font-bold text-base">
                  {galleryImages[lightboxIndex].title || service.title}
                </div>
                {galleryImages[lightboxIndex].description && (
                  <p className="text-sm text-white/75 mt-1 max-w-xl mx-auto">
                    {galleryImages[lightboxIndex].description}
                  </p>
                )}
                <div className="text-xs text-[#D4AF37] mt-2">
                  {lightboxIndex + 1} / {galleryImages.length}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <Footer />
    </>
  );
}
