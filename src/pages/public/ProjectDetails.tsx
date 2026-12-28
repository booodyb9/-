import React, { useEffect, useState, useRef, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowRight,
  ArrowLeft,
  Calendar,
  MapPin,
  Briefcase,
  User,
  Wrench,
  Phone,
  MessageCircle,
  X,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  BookOpen,
  Layers,
  ChevronDown,
} from 'lucide-react';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Navigation, Thumbs, FreeMode } from 'swiper/modules';

import 'swiper/css';
import 'swiper/css/navigation';
import 'swiper/css/pagination';
import 'swiper/css/thumbs';
import 'swiper/css/free-mode';

import SEO from '../../components/SEO';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import { useContent } from '../../contexts/ContentContext';
import { getSiteSettings, normalizeWhatsAppNumber } from '../../lib/settings';
import {
  SITE_URL,
  mergePortfolioList,
  mergeServicesList,
  mergeBlogList,
  normalizeSlug,
  normalizeGalleryImages,
  parseStringArray,
  GalleryImageMeta,
  FAQItem,
} from '../../data/seoCatalog';

export default function ProjectDetails() {
  const { slug } = useParams();
  const { getContent, contents } = useContent();
  const settings = getSiteSettings(contents);
  const phoneDisplay = String(settings.phoneNumber || '0510233706');
  const phoneHref = `tel:${phoneDisplay.replace(/\s+/g, '')}`;
  const whatsappNumber = normalizeWhatsAppNumber(settings.whatsappNumber || phoneDisplay);

  const [thumbsSwiper, setThumbsSwiper] = useState<any>(null);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  // Before/After state
  const [sliderPosition, setSliderPosition] = useState(50);
  const sliderRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);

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

  const allProjects = useMemo(() => mergePortfolioList(cmsProjects), [cmsProjects]);
  const allServices = useMemo(() => mergeServicesList(cmsServices), [cmsServices]);
  const allBlogs = useMemo(() => mergeBlogList(cmsBlogs), [cmsBlogs]);

  const project = useMemo(() => {
    const decoded = decodeURIComponent(slug || '').trim();
    const targetNorm = normalizeSlug(decoded);
    return (
      allProjects.find(
        (p: any) =>
          p.slug === decoded ||
          p.legacySlug === decoded ||
          p.id === decoded ||
          normalizeSlug(p.slug || '') === targetNorm ||
          normalizeSlug(p.legacySlug || '') === targetNorm ||
          normalizeSlug(p.title || '') === targetNorm
      ) || null
    );
  }, [slug, allProjects]);

  const relatedProjects = useMemo(() => {
    if (!project) return [];
    const sameCat = allProjects.filter(
      (p: any) => p.id !== project.id && p.slug !== project.slug && p.category === project.category && !p.isHidden
    );
    if (sameCat.length >= 3) return sameCat.slice(0, 3);
    const others = allProjects.filter(
      (p: any) => p.id !== project.id && p.slug !== project.slug && !p.isHidden && !sameCat.includes(p)
    );
    return [...sameCat, ...others].slice(0, 3);
  }, [project, allProjects]);

  const linkedServices = useMemo(() => {
    if (!project) return [];
    const refs = parseStringArray(project.relatedServices).map((r) => normalizeSlug(r));
    const explicit = allServices.filter((s: any) =>
      refs.some(
        (ref) =>
          normalizeSlug(s.slug || '') === ref ||
          normalizeSlug(s.title || '') === ref ||
          normalizeSlug(s.id || '') === ref
      )
    );
    if (explicit.length > 0) return explicit;
    const catNorm = normalizeSlug(project.serviceType || project.category || '');
    return allServices.filter((s: any) => normalizeSlug(s.title || '').includes(catNorm) || catNorm.includes(normalizeSlug(s.title || ''))).slice(0, 3);
  }, [project, allServices]);

  const linkedBlogs = useMemo(() => {
    if (!project) return [];
    const refs = parseStringArray(project.relatedBlogs).map((r) => normalizeSlug(r));
    return allBlogs.filter((b: any) =>
      refs.some(
        (ref) =>
          normalizeSlug(b.slug || '') === ref ||
          normalizeSlug(b.legacySlug || '') === ref ||
          normalizeSlug(b.id || '') === ref ||
          normalizeSlug(b.title || '') === ref
      )
    );
  }, [project, allBlogs]);

  const allImages: GalleryImageMeta[] = useMemo(() => {
    if (!project) return [];
    const coverUrl = project.coverImage || project.image;
    const metaList = normalizeGalleryImages(
      project.galleryMeta && project.galleryMeta.length > 0
        ? project.galleryMeta
        : project.galleryImages || [],
      project.galleryMeta,
      project.title
    );
    const result: GalleryImageMeta[] = [];
    if (coverUrl) {
      result.push({
        url: coverUrl,
        alt: project.imageAlt || `${project.title} - ${project.category} في ${project.location || 'الرياض'}`,
        title: project.imageTitle || project.title,
        description: project.imageDescription || project.description,
      });
    }
    metaList.forEach((m) => {
      if (!result.some((existing) => existing.url === m.url)) {
        result.push(m);
      }
    });
    return result;
  }, [project]);

  const handleMove = (clientX: number) => {
    if (!sliderRef.current || !isDragging) return;
    const rect = sliderRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(clientX - rect.left, rect.width));
    const percent = Math.max(0, Math.min((x / rect.width) * 100, 100));
    setSliderPosition(percent);
  };

  useEffect(() => {
    const handleMouseUp = () => setIsDragging(false);
    window.addEventListener('mouseup', handleMouseUp);
    window.addEventListener('touchend', handleMouseUp);
    return () => {
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('touchend', handleMouseUp);
    };
  }, []);

  useEffect(() => {
    setLightboxOpen(false);
    setLightboxIndex(0);
    setOpenFaq(0);
  }, [slug]);

  if (!project) {
    return (
      <>
        <Navbar />
        <main className="min-h-screen pt-32 pb-16 px-4 flex flex-col items-center justify-center bg-gradient-to-b from-[#faf5ec] to-[#f3e7cd]">
          <div className="rg-glass-card rounded-3xl px-10 py-12 text-center max-w-md">
            <h1 className="text-2xl font-extrabold text-[#16283f] mb-4">المشروع غير موجود</h1>
            <p className="text-[#6d7686] mb-6 text-sm leading-relaxed">
              عذراً، لم يتم العثور على تفاصيل هذا المشروع. يمكنك تصفح جميع مشاريعنا المنفذة بالرياض.
            </p>
            <Link to="/portfolio" className="rg-gold-btn inline-flex items-center gap-2 px-7 py-3 rounded-full font-bold text-sm">
              <ArrowRight className="w-4 h-4" />
              العودة لمعرض الأعمال
            </Link>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  const baseUrl = String(settings.siteUrl || SITE_URL).replace(/\/$/, '');
  const projectSlug = project.slug || project.id;
  const projectUrl = `${baseUrl}/portfolio/${encodeURIComponent(projectSlug)}`;
  const faqs: FAQItem[] = Array.isArray(project.faqs) ? project.faqs.filter((f: any) => f?.question && f?.answer) : [];

  const structuredData: any[] = [
    {
      '@type': 'CreativeWork',
      '@id': `${projectUrl}#project`,
      name: project.title,
      description: project.seoDescription || project.description,
      url: projectUrl,
      image: allImages.map((img) => img.url),
      dateCreated: project.completionDate || project.date || undefined,
      locationCreated: {
        '@type': 'Place',
        name: project.location || 'الرياض، المملكة العربية السعودية',
      },
      material: project.materialsUsed || undefined,
      genre: project.category || project.serviceType || 'زجاج معماري',
      author: {
        '@type': 'HomeAndConstructionBusiness',
        '@id': `${baseUrl}/#organization`,
        name: settings.companyName || 'شركة زجاج الرياض',
      },
    },
    ...allImages.slice(0, 6).map((img) => ({
      '@type': 'ImageObject',
      contentUrl: img.url.startsWith('http') ? img.url : `${baseUrl}${img.url}`,
      name: img.title || project.title,
      caption: img.alt || img.description || project.title,
      description: img.description || img.alt || project.description,
    })),
  ];

  if (faqs.length > 0) {
    structuredData.push({
      '@type': 'FAQPage',
      mainEntity: faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: { '@type': 'Answer', text: faq.answer },
      })),
    });
  }

  const openLightbox = (index: number) => {
    setLightboxIndex(index);
    setLightboxOpen(true);
    document.body.style.overflow = 'hidden';
  };

  const closeLightbox = () => {
    setLightboxOpen(false);
    document.body.style.overflow = 'auto';
  };

  const prevLightboxImage = () =>
    setLightboxIndex((prev) => (prev > 0 ? prev - 1 : allImages.length - 1));
  const nextLightboxImage = () =>
    setLightboxIndex((prev) => (prev < allImages.length - 1 ? prev + 1 : 0));

  return (
    <>
      <SEO
        title={project.seoTitle || `${project.title} | مشاريع شركة زجاج الرياض`}
        description={project.seoDescription || project.description}
        keywords={project.seoKeywords}
        canonical={project.seoCanonical || projectUrl}
        image={project.seoImage || project.coverImage || project.image}
        imageAlt={
          project.seoImageAlt ||
          project.imageAlt ||
          `${project.title} - ${project.category} في الرياض`
        }
        noindex={project.seoNoIndex}
        structuredData={structuredData}
      />

      <Navbar />

      {/* Hero Banner with Cover Image */}
      <section className="relative pt-24 lg:pt-28 min-h-[58vh] flex flex-col justify-end overflow-hidden">
        <div className="absolute inset-0 z-0">
          <img width={1200} height={800}
            loading="eager"
            decoding="async"
            fetchPriority="high"
            src={project.coverImage || project.image}
            alt={project.imageAlt || `${project.title} - مشروع زجاج الرياض`}
            title={project.imageTitle || project.title}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#16283f]/90 via-[#16283f]/50 to-[#16283f]/25" />
        </div>

        <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12 sm:pb-16">
          <Link
            to="/portfolio"
            className="inline-flex items-center gap-2 text-white/85 hover:text-[#d9b45c] mb-5 text-sm font-semibold transition-colors"
          >
            <ArrowRight className="w-4 h-4" />
            <span>العودة لمعرض الأعمال</span>
          </Link>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
          >
            <div className="flex flex-wrap items-center gap-3 mb-4">
              {project.category && (
                <span className="rg-gold-btn px-4 py-1.5 rounded-full text-xs sm:text-sm font-bold">
                  {project.category}
                </span>
              )}
              {project.serviceType && project.serviceType !== project.category && (
                <span className="bg-white/15 backdrop-blur-md text-white px-4 py-1.5 rounded-full text-xs sm:text-sm font-bold border border-[#d9b45c]/40">
                  {project.serviceType}
                </span>
              )}
            </div>

            <h1 className="text-3xl sm:text-5xl md:text-6xl font-extrabold text-white leading-tight mb-5">
              {project.title}
            </h1>

            <div className="flex flex-wrap gap-6 text-[#f3e7cd] text-sm sm:text-base font-medium">
              {project.location && (
                <div className="flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-[#d9b45c]" />
                  <span>{project.location}</span>
                </div>
              )}
              {project.completionDate && (
                <div className="flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-[#d9b45c]" />
                  <span dir="ltr">{project.completionDate}</span>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      </section>

      <main className="py-14 bg-gradient-to-b from-[#faf5ec] via-[#F7F3EC] to-[#f3e7cd]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 lg:gap-12">
            {/* Details Sidebar */}
            <div className="lg:col-span-1 order-2 lg:order-1 space-y-6">
              <div className="rg-glass-card rounded-3xl p-6 sm:p-8 lg:sticky lg:top-24">
                <h2 className="text-xl font-extrabold text-[#16283f] mb-5 border-b border-[#c39a3b]/25 pb-4">
                  بطاقة المشروع
                </h2>
                <ul className="space-y-5">
                  {project.client && (
                    <li className="flex gap-3.5">
                      <div className="bg-[#f3e7cd] border border-[#c39a3b]/35 p-2.5 rounded-xl h-fit text-[#a37e28]">
                        <User className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-[#a37e28] mb-0.5">العميل</p>
                        <p className="font-bold text-sm text-[#16283f]">{project.client}</p>
                      </div>
                    </li>
                  )}
                  {project.materialsUsed && (
                    <li className="flex gap-3.5">
                      <div className="bg-[#f3e7cd] border border-[#c39a3b]/35 p-2.5 rounded-xl h-fit text-[#a37e28]">
                        <Wrench className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-[#a37e28] mb-0.5">المواد والمواصفات</p>
                        <p className="font-bold text-sm text-[#16283f] leading-relaxed">{project.materialsUsed}</p>
                      </div>
                    </li>
                  )}
                  {project.serviceType && (
                    <li className="flex gap-3.5">
                      <div className="bg-[#f3e7cd] border border-[#c39a3b]/35 p-2.5 rounded-xl h-fit text-[#a37e28]">
                        <Briefcase className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-[#a37e28] mb-0.5">نوع الخدمة</p>
                        <p className="font-bold text-sm text-[#16283f]">{project.serviceType}</p>
                      </div>
                    </li>
                  )}
                  {project.location && (
                    <li className="flex gap-3.5">
                      <div className="bg-[#f3e7cd] border border-[#c39a3b]/35 p-2.5 rounded-xl h-fit text-[#a37e28]">
                        <MapPin className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-[#a37e28] mb-0.5">الموقع</p>
                        <p className="font-bold text-sm text-[#16283f]">{project.location}</p>
                      </div>
                    </li>
                  )}
                </ul>

                <div className="mt-7 pt-6 border-t border-[#c39a3b]/25 space-y-3">
                  <a
                    href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(`مرحباً، أود الاستفسار عن مشروع مشابه لـ: ${project.title}`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-2 w-full bg-[#25D366] hover:bg-[#1fb85a] text-white py-3 px-4 rounded-full font-bold text-sm transition-all shadow-sm"
                  >
                    <MessageCircle className="w-4 h-4" />
                    تواصل عبر واتساب
                  </a>
                  <a
                    href={phoneHref}
                    className="bg-white/85 hover:bg-white border border-[#c39a3b]/45 text-[#16283f] flex items-center justify-center gap-2 w-full py-3 px-4 rounded-full font-bold text-sm transition-all"
                  >
                    <Phone className="w-4 h-4 text-[#a37e28]" />
                    <span dir="ltr">{phoneDisplay}</span>
                  </a>
                  <Link
                    to="/request-quote"
                    className="rg-gold-btn flex items-center justify-center gap-2 w-full py-3 px-4 rounded-full font-bold text-sm"
                  >
                    طلب تسعيرة لمشروع مشابه
                  </Link>
                </div>
              </div>
            </div>

            {/* Content & Gallery */}
            <div className="lg:col-span-2 order-1 lg:order-2 space-y-10">
              {project.summaryForAI && (
                <div
                  data-ai-summary="true"
                  className="rg-glass-panel rounded-2xl p-5 border border-[#c39a3b]/40 bg-white/75"
                >
                  <div className="flex items-center gap-2 text-xs font-bold text-[#a37e28] mb-1.5">
                    <Sparkles className="w-4 h-4" />
                    ملخص المشروع السريع
                  </div>
                  <p className="text-sm sm:text-base text-[#16283f] leading-relaxed">
                    {project.summaryForAI}
                  </p>
                </div>
              )}

              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="rg-glass-card rounded-3xl p-6 sm:p-10"
              >
                <h2 className="text-2xl sm:text-3xl font-extrabold text-[#16283f] mb-5">عن المشروع</h2>
                <div className="prose prose-lg text-[#3D3A34] max-w-none leading-relaxed whitespace-pre-line">
                  {project.description}
                </div>
              </motion.div>

              {/* Before/After Slider */}
              {project.beforeImage && project.afterImage && (
                <div>
                  <h2 className="text-2xl font-extrabold text-[#16283f] mb-5">قبل وبعد التنفيذ</h2>
                  <div
                    ref={sliderRef}
                    className="relative w-full h-80 md:h-[460px] rounded-3xl overflow-hidden cursor-ew-resize select-none shadow-xl border border-[#c39a3b]/45"
                    onMouseMove={(e) => isDragging && handleMove(e.clientX)}
                    onTouchMove={(e) => isDragging && handleMove(e.touches[0].clientX)}
                    onMouseDown={(e) => {
                      setIsDragging(true);
                      handleMove(e.clientX);
                    }}
                    onTouchStart={(e) => {
                      setIsDragging(true);
                      handleMove(e.touches[0].clientX);
                    }}
                  >
                    <img width={1200} height={800}
                      loading="lazy"
                      decoding="async"
                      src={project.afterImage}
                      alt={`${project.title} - بعد التنفيذ`}
                      className="absolute inset-0 w-full h-full object-cover"
                      draggable={false}
                    />
                    <div className="absolute top-4 left-4 bg-white/90 backdrop-blur-sm text-[#16283f] font-bold px-4 py-1.5 rounded-full shadow-sm z-10 text-xs">
                      بعد التنفيذ
                    </div>

                    <div
                      className="absolute inset-y-0 right-0 overflow-hidden"
                      style={{ width: `${100 - sliderPosition}%` }}
                    >
                      <img width={1200} height={800}
                        loading="lazy"
                        decoding="async"
                        src={project.beforeImage}
                        alt={`${project.title} - قبل التنفيذ`}
                        className="absolute inset-y-0 right-0 h-full object-cover max-w-none"
                        style={{ width: `${sliderRef.current?.offsetWidth || 0}px` }}
                        draggable={false}
                      />
                      <div className="absolute top-4 right-4 bg-[#16283f]/85 backdrop-blur-sm text-white font-bold px-4 py-1.5 rounded-full shadow-sm z-10 text-xs">
                        قبل التنفيذ
                      </div>
                    </div>

                    <div
                      className="absolute inset-y-0 w-1 bg-[#d9b45c] shadow-[0_0_10px_rgba(0,0,0,0.4)] z-20 flex items-center justify-center transform -translate-x-1/2"
                      style={{ right: `${100 - sliderPosition}%` }}
                    >
                      <div className="w-10 h-10 bg-white border border-[#c39a3b] rounded-full flex items-center justify-center shadow-lg text-[#a37e28]">
                        <ChevronLeft className="w-4 h-4" />
                        <ChevronRight className="w-4 h-4" />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Image Gallery */}
              {allImages.length > 0 && (
                <div>
                  <h2 className="text-2xl font-extrabold text-[#16283f] mb-5">معرض صور المشروع</h2>

                  <Swiper
                    style={{ '--swiper-navigation-color': '#d9b45c', '--swiper-pagination-color': '#d9b45c' } as any}
                    spaceBetween={12}
                    navigation={true}
                    loop={false}
                    thumbs={{ swiper: thumbsSwiper && !thumbsSwiper.destroyed ? thumbsSwiper : null }}
                    modules={[FreeMode, Navigation, Thumbs]}
                    className="rounded-2xl overflow-hidden shadow-lg mb-4 group aspect-[16/10] border border-[#c39a3b]/35"
                  >
                    {allImages.map((img, index) => (
                      <SwiperSlide key={`${img.url}-${index}`} className="cursor-pointer relative" onClick={() => openLightbox(index)}>
                        <img width={1200} height={800}
                          loading="lazy"
                          decoding="async"
                          src={img.url}
                          title={img.title || project.title}
                          className="w-full h-full object-cover hover:scale-105 transition-transform duration-700"
                          alt={img.alt || `${project.title} - صورة تنفيذ ${index + 1}`}
                        />
                        {(img.title || img.description) && (
                          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#16283f]/85 via-[#16283f]/40 to-transparent px-5 py-4 text-white text-start">
                            {img.title && <div className="font-bold text-sm sm:text-base">{img.title}</div>}
                            {img.description && <div className="text-xs text-white/80 mt-0.5 line-clamp-2">{img.description}</div>}
                          </div>
                        )}
                      </SwiperSlide>
                    ))}
                  </Swiper>

                  {allImages.length > 1 && (
                    <Swiper
                      onSwiper={setThumbsSwiper}
                      spaceBetween={10}
                      slidesPerView={4}
                      freeMode={true}
                      loop={false}
                      watchSlidesProgress={true}
                      modules={[FreeMode, Navigation, Thumbs]}
                      className="thumbs-swiper"
                      breakpoints={{
                        640: { slidesPerView: 5 },
                        768: { slidesPerView: 6 },
                      }}
                    >
                      {allImages.map((img, index) => (
                        <SwiperSlide
                          key={`thumb-${img.url}-${index}`}
                          className="rounded-xl overflow-hidden cursor-pointer opacity-60 hover:opacity-100 [&.swiper-slide-thumb-active]:opacity-100 [&.swiper-slide-thumb-active]:border-2 [&.swiper-slide-thumb-active]:border-[#c39a3b] transition-all h-20"
                        >
                          <img width={1200} height={800}
                            loading="lazy"
                            decoding="async"
                            src={img.url}
                            className="w-full h-full object-cover"
                            alt={img.alt || `${project.title} - معاينة ${index + 1}`}
                          />
                        </SwiperSlide>
                      ))}
                    </Swiper>
                  )}
                </div>
              )}

              {/* Linked Services */}
              {linkedServices.length > 0 && (
                <div className="rg-glass-panel rounded-3xl p-6 sm:p-8">
                  <h2 className="text-xl font-extrabold text-[#16283f] mb-4 flex items-center gap-2">
                    <Layers className="w-5 h-5 text-[#a37e28]" />
                    الخدمات المرتبطة بهذا المشروع
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {linkedServices.map((srv: any) => (
                      <Link
                        key={srv.slug || srv.title}
                        to={`/services/${encodeURIComponent(srv.slug || normalizeSlug(srv.title))}`}
                        className="group bg-white/80 hover:bg-white border border-[#c39a3b]/30 hover:border-[#c39a3b] rounded-2xl p-3 flex items-center gap-3.5 transition-all"
                      >
                        <img width={1200} height={800}
                          loading="lazy"
                          src={srv.image}
                          alt={srv.imageAlt || srv.title}
                          className="w-16 h-16 rounded-xl object-cover shrink-0 border border-[#c39a3b]/30"
                        />
                        <div className="min-w-0">
                          <div className="font-bold text-sm text-[#16283f] group-hover:text-[#a37e28]">
                            {srv.title}
                          </div>
                          <p className="text-xs text-[#6d7686] line-clamp-2 mt-0.5">{srv.description}</p>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* Linked Blog Guides */}
              {linkedBlogs.length > 0 && (
                <div className="rg-glass-panel rounded-3xl p-6 sm:p-8">
                  <h2 className="text-xl font-extrabold text-[#16283f] mb-4 flex items-center gap-2">
                    <BookOpen className="w-5 h-5 text-[#a37e28]" />
                    مقالات وأدلة مرتبطة
                  </h2>
                  <div className="space-y-3">
                    {linkedBlogs.map((b: any) => (
                      <Link
                        key={b.slug || b.id}
                        to={`/blog/${encodeURIComponent(b.slug || normalizeSlug(b.title))}`}
                        className="group flex items-center justify-between gap-4 bg-white/80 hover:bg-white border border-[#c39a3b]/25 hover:border-[#c39a3b] rounded-2xl px-4 py-3.5 transition-all"
                      >
                        <div>
                          <div className="text-xs font-bold text-[#a37e28]">{b.category}</div>
                          <div className="font-bold text-sm text-[#16283f] group-hover:text-[#a37e28] mt-0.5">
                            {b.title}
                          </div>
                        </div>
                        <ArrowLeft className="w-4 h-4 text-[#a37e28] shrink-0 group-hover:-translate-x-1 transition-transform" />
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* Project FAQs */}
              {faqs.length > 0 && (
                <div className="rg-glass-card rounded-3xl p-6 sm:p-8">
                  <h2 className="text-xl font-extrabold text-[#16283f] mb-4">أسئلة شائعة عن المشروع</h2>
                  <div className="space-y-3">
                    {faqs.map((faq, idx) => {
                      const isOpen = openFaq === idx;
                      return (
                        <div key={idx} className="rounded-2xl border border-[#c39a3b]/30 bg-white/80 overflow-hidden">
                          <button
                            type="button"
                            onClick={() => setOpenFaq(isOpen ? null : idx)}
                            className="w-full px-5 py-3.5 text-start flex items-center justify-between gap-3 font-bold text-sm text-[#16283f]"
                          >
                            <span>{faq.question}</span>
                            <ChevronDown className={`w-4 h-4 text-[#a37e28] transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                          </button>
                          {isOpen && (
                            <div className="px-5 pb-4 text-sm text-[#6d7686] leading-relaxed border-t border-[#c39a3b]/15 pt-3">
                              {faq.answer}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Related Projects */}
      {relatedProjects.length > 0 && (
        <section className="py-16 bg-[#faf5ec] border-t border-[#c39a3b]/25">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#16283f] mb-8 text-center">
              مشاريع أخرى ذات صلة
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {relatedProjects.map((relProject: any) => (
                <Link
                  to={`/portfolio/${encodeURIComponent(relProject.slug || relProject.id)}`}
                  key={relProject.id || relProject.slug}
                  className="group rg-glass-card rounded-3xl overflow-hidden p-3 flex flex-col"
                >
                  <div className="rg-gold-frame rounded-2xl h-56 overflow-hidden bg-[#f3e7cd]">
                    <img width={1200} height={800}
                      loading="lazy"
                      decoding="async"
                      src={relProject.coverImage || relProject.image}
                      alt={relProject.imageAlt || `${relProject.title} - مشروع زجاج بالرياض`}
                      title={relProject.imageTitle || relProject.title}
                      className="w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-700"
                    />
                  </div>
                  <div className="p-3 pt-4">
                    <span className="text-xs font-bold text-[#a37e28]">{relProject.category}</span>
                    <h3 className="font-bold text-lg text-[#16283f] mt-1 mb-1.5 group-hover:text-[#a37e28] transition-colors">
                      {relProject.title}
                    </h3>
                    <p className="text-[#6d7686] text-xs sm:text-sm line-clamp-2">{relProject.description}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Fullscreen Lightbox */}
      <AnimatePresence>
        {lightboxOpen && allImages[lightboxIndex] && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[1050] bg-[#16283f]/95 flex items-center justify-center backdrop-blur-md p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) closeLightbox();
            }}
          >
            <button
              onClick={closeLightbox}
              aria-label="إغلاق"
              className="absolute top-6 right-6 text-white/80 hover:text-white bg-white/10 hover:bg-[#c39a3b]/30 border border-[#c39a3b]/40 p-2.5 rounded-full transition-colors z-[110]"
            >
              <X className="w-7 h-7" />
            </button>

            <button
              onClick={prevLightboxImage}
              aria-label="السابق"
              className="absolute left-4 md:left-10 text-white/80 hover:text-white bg-white/10 hover:bg-[#c39a3b]/30 border border-[#c39a3b]/40 p-3 rounded-full transition-colors z-[110]"
            >
              <ChevronLeft className="w-7 h-7" />
            </button>
            <button
              onClick={nextLightboxImage}
              aria-label="التالي"
              className="absolute right-4 md:right-10 text-white/80 hover:text-white bg-white/10 hover:bg-[#c39a3b]/30 border border-[#c39a3b]/40 p-3 rounded-full transition-colors z-[110]"
            >
              <ChevronRight className="w-7 h-7" />
            </button>

            <div className="flex flex-col items-center gap-4 max-w-5xl w-full">
              <motion.img width={1200} height={800}
                key={lightboxIndex}
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.94 }}
                transition={{ duration: 0.25 }}
                src={allImages[lightboxIndex].url}
                className="max-w-full max-h-[78vh] object-contain select-none rounded-2xl border border-[#c39a3b]/40"
                alt={allImages[lightboxIndex].alt || `${project.title} - صورة ${lightboxIndex + 1}`}
              />
              <div className="text-center text-white">
                <div className="font-bold text-sm">{allImages[lightboxIndex].title || project.title}</div>
                {allImages[lightboxIndex].description && (
                  <p className="text-xs text-white/75 mt-1 max-w-xl">{allImages[lightboxIndex].description}</p>
                )}
                <div className="text-xs text-[#d9b45c] mt-1.5">
                  {lightboxIndex + 1} / {allImages.length}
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
