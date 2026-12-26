import React, { useState, useEffect, useMemo, useRef, Suspense } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  Phone,
  ShieldCheck,
  MapPin,
  MessageCircle,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useContent } from '../contexts/ContentContext';
import { safeParseJson } from '../lib/safeJson';
import { getSiteSettings, normalizePhoneForHref, normalizeWhatsAppNumber } from '../lib/settings';
import { optimizeImageUrl, imageSrcSet } from '../lib/imageUrl';
import qasrHittinImg from '../assets/images/portfolio_qasr_hittin_1798206860978.jpg';
import serviceFacadesImg from '../assets/images/service_facades_1798206861288.jpg';
import serviceRailingsImg from '../assets/images/service_railings_1798206859277.jpg';
import serviceTemperedImg from '../assets/images/service_tempered_1798206860942.jpg';
import serviceBespokeImg from '../assets/images/service_bespoke_1798206861033.jpg';

const AIVisionAssistant = React.lazy(() => import('./AIVisionAssistant'));

interface HeroSlide {
  url: string;
  alt: string;
  title: string;
  subtitle: string;
  ctaText?: string;
  ctaLink?: string;
}

function cleanSlideTitle(rawTitle?: string, fallback?: string): string {
  const trimmed = (rawTitle || '').trim();
  if (!trimmed) return fallback || '';
  // Skip raw phone camera / numeric IDs such as "1000069194" or "IMG_20250101"
  if (/^\d{5,}$/.test(trimmed) || /^(img|dsc|vid|screenshot)[-_ ]?\d+/i.test(trimmed)) {
    return fallback || '';
  }
  return trimmed;
}

export default function Hero() {
  const [isAiVisionOpen, setIsAiVisionOpen] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const heroRef = useRef<HTMLElement>(null);

  // Lightweight scroll parallax (no animation library in the initial bundle):
  // same visual effect, driven by rAF-throttled scroll + CSS transforms.
  const photoRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const node = heroRef.current;
      if (!node) return;
      const rect = node.getBoundingClientRect();
      const progress = Math.min(1, Math.max(0, -rect.top / Math.max(1, rect.height)));
      if (photoRef.current) {
        photoRef.current.style.transform = `translateY(${progress * 14}%) scale(${1 + progress * 0.09})`;
        photoRef.current.style.opacity = String(1 - progress * 0.16);
      }
      if (copyRef.current) {
        copyRef.current.style.transform = `translateY(${progress * -24}px)`;
        copyRef.current.style.opacity = String(1 - Math.min(1, progress / 0.88) * 0.28);
      }
    };
    const onScroll = () => { if (!raf) raf = window.requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, []);

  const { language } = useLanguage();
  const isAr = language === 'ar';
  const { getContent, contents } = useContent();

  const settings = getSiteSettings(contents);
  const phoneDisplay = settings.phoneNumber || '0510233706';
  const phoneHref = normalizePhoneForHref(phoneDisplay) || '+966510233706';
  const whatsappNumber = normalizeWhatsAppNumber(settings.whatsappNumber || settings.phoneNumber || '966510233706');
  const heroContent = getContent('hero_content');
  const heroImagesRaw = getContent('hero_images')?.body;
  const portfolioRaw = getContent('premium_portfolio_projects')?.body;

  const defaultSlides: HeroSlide[] = useMemo(
    () => [
      {
        url: qasrHittinImg,
        alt: isAr
          ? 'تركيب واجهات زجاجية هيكلية واستركشر فاخرة لفلل وقصور حي حطين في الرياض'
          : 'Structural glass facade installation for luxury villas in Hittin, Riyadh',
        title: isAr ? 'واجهات زجاجية واستركشر' : 'Structural Glass Facades',
        subtitle: isAr ? 'تنفيذ فلل وقصور ومعارض • الرياض' : 'Luxury villas & commercial facades',
      },
      {
        url: serviceFacadesImg,
        alt: isAr
          ? 'واجهات كيرتن وول وزجاج سبايدر عازل للحرارة والصوت للمباني التجارية بالرياض'
          : 'Double-glazed curtain wall and spider glass facade in Riyadh',
        title: isAr ? 'واجهات كيرتن وول وسبايدر' : 'Curtain Wall & Spider Systems',
        subtitle: isAr ? 'زجاج مزدوج عازل للحرارة والصوت' : 'Double-glazed thermal & sound insulation',
      },
      {
        url: serviceRailingsImg,
        alt: isAr
          ? 'تفصيل درابزين زجاجي كريستال وكبائن شاور سيكوريت فاخرة بإكسسوارات ستانلس ستيل بالرياض'
          : 'Frameless glass railings and luxury shower cabins with stainless steel fittings in Riyadh',
        title: isAr ? 'درابزين كريستال وكبائن شاور' : 'Glass Railings & Shower Cabins',
        subtitle: isAr ? 'إكسسوارات ستانلس ستيل مقاومة للصدأ' : 'Stainless steel rust-proof hardware',
      },
      {
        url: serviceTemperedImg,
        alt: isAr
          ? 'تركيب قواطع مكتبية زجاجية عازلة للصوت وأبواب زجاج سيكوريت مفصلية وسحاب للشركات بالرياض'
          : 'Acoustic office glass partitions and tempered doors for corporate offices in Riyadh',
        title: isAr ? 'قواطع مكتبية وأبواب سيكوريت' : 'Office Partitions & Tempered Doors',
        subtitle: isAr ? 'تصميم عصري مع خيارات خصوصية ومصنفر' : 'Modern frosted & acoustic partition options',
      },
      {
        url: serviceBespokeImg,
        alt: isAr
          ? 'تفصيل مرايا ديكورية فاخرة بإضاءة LED وتصاميم زجاج معماري خاصة في الرياض'
          : 'Custom LED decorative mirrors and bespoke architectural glass art in Riyadh',
        title: isAr ? 'مرايا ديكورية وتصاميم خاصة' : 'Decorative Mirrors & Bespoke Art',
        subtitle: isAr ? 'قص وتفصيل دقيق حسب مقاسات موقعك' : 'Custom cut & precision fitted',
      },
    ],
    [isAr]
  );

  const slides: HeroSlide[] = useMemo(() => {
    const cmsHero = safeParseJson<any[]>(heroImagesRaw, []);
    if (Array.isArray(cmsHero) && cmsHero.length > 0) {
      const visible = cmsHero.filter(
        (img) => img && img.visible !== false && typeof img.url === 'string' && img.url.trim() !== ''
      );
      if (visible.length > 0) {
        visible.sort((a, b) => Number(Boolean(b.isDefault)) - Number(Boolean(a.isDefault)));
        return visible.map((img, i) => {
          const fallback = defaultSlides[i % defaultSlides.length];
          const cleanTitle = cleanSlideTitle(img.title, fallback.title);
          return {
            url: img.url,
            alt: img.alt || cleanTitle || fallback.alt,
            title: cleanTitle,
            subtitle: img.description || fallback.subtitle,
            ctaText: img.ctaText,
            ctaLink: img.ctaLink,
          };
        });
      }
    }

    const cmsProjects = safeParseJson<any[]>(portfolioRaw, []);
    if (Array.isArray(cmsProjects) && cmsProjects.length > 0) {
      const valid = cmsProjects.filter((p) => p && !p.isHidden && (p.coverImage || p.image));
      if (valid.length > 0) {
        return valid.slice(0, 6).map((p, i) => {
          const fallback = defaultSlides[i % defaultSlides.length];
          const cleanTitle = cleanSlideTitle(p.title, p.category || fallback.title);
          return {
            url: p.coverImage || p.image,
            alt: cleanTitle || fallback.alt,
            title: cleanTitle,
            subtitle:
              cleanTitle !== p.category && p.category
                ? p.category
                : p.location || (isAr ? 'تنفيذ زجاج الرياض' : 'Riyadh Glass Execution'),
          };
        });
      }
    }

    return defaultSlides;
  }, [heroImagesRaw, portfolioRaw, defaultSlides, isAr]);

  const safeIndex = currentIndex % Math.max(1, slides.length);
  const activeSlide = slides[safeIndex] || defaultSlides[0];

  useEffect(() => {
    if (slides.length <= 1 || isPaused) return;
    const timer = window.setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % slides.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [slides.length, isPaused]);

  const goNext = () => setCurrentIndex((prev) => (prev + 1) % slides.length);
  const goPrev = () => setCurrentIndex((prev) => (prev - 1 + slides.length) % slides.length);

  const scrollToContact = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const el = document.getElementById('contact');
    if (el) {
      e.preventDefault();
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const whatsappQuickUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
    isAr
      ? 'السلام عليكم، أود الاستفسار وطلب عرض سعر من زجاج الرياض. نوع الخدمة المطلوبة: '
      : 'Hello Riyadh Glass, I would like to request a quote.'
  )}`;

  return (
    <section
      ref={heroRef}
      id="hero"
      className="relative w-full overflow-x-clip lg:min-h-[690px] lg:flex lg:items-center"
      dir={isAr ? 'rtl' : 'ltr'}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {/* Full-bleed Seamless Tall Photo Layer with scroll-linked parallax */}
      <div className="relative w-full h-[470px] sm:h-[530px] lg:h-full lg:w-[68%] lg:absolute lg:inset-y-0 lg:left-0 overflow-hidden bg-[#EFE9DE]">
        <div
          ref={photoRef}
          className="absolute inset-0 w-full h-full will-change-transform"
        >
            <img width={1200} height={800}
              key={`${activeSlide.url}-${safeIndex}`}
              src={optimizeImageUrl(activeSlide.url, 828, 62)}
              srcSet={imageSrcSet(activeSlide.url, [640, 828, 1080, 1600], 62)}
              sizes="(max-width: 1024px) 100vw, 68vw"
              alt={activeSlide.alt}
              title={activeSlide.title}
              loading="eager"
              decoding="async"
              fetchPriority="high"
              className="hero-slide-img w-full h-full object-cover object-center"
            />
        </div>

        {/* Top soft veil so the floating glass navbar reads gracefully over photos */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#FBF9F5]/80 via-[#FBF9F5]/25 to-transparent"
          aria-hidden="true"
        />

        {/* Bottom seamless merge into the warm ivory canvas */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-48 sm:h-52 lg:h-32 bg-gradient-to-t from-[#FBF9F5] via-[#FBF9F5]/72 to-transparent"
          aria-hidden="true"
        />

        {/* Desktop side seamless merge into the right typography column */}
        <div
          className={`pointer-events-none hidden lg:block absolute inset-y-0 ${
            isAr
              ? 'right-0 w-[44%] bg-gradient-to-l'
              : 'left-0 w-[44%] bg-gradient-to-r'
          } from-[#FBF9F5] via-[#FBF9F5]/75 to-transparent`}
          aria-hidden="true"
        />

        {/* Subtle warm tint to harmonize every photo with ivory/gold branding */}
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-[#C5A059]/10 via-transparent to-[#FBF9F5]/10 mix-blend-multiply"
          aria-hidden="true"
        />

        {/* Minimal Floating Prev / Next Controls */}
        {slides.length > 1 && (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label={isAr ? 'الصورة السابقة' : 'Previous slide'}
              className="absolute top-1/2 -translate-y-1/2 start-3 sm:start-5 z-20 w-9 h-9 rounded-full bg-white/55 hover:bg-white/85 border border-[#C5A059]/40 text-[#1A1D24] flex items-center justify-center backdrop-blur-md shadow-sm transition-all cursor-pointer"
            >
              {isAr ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label={isAr ? 'الصورة التالية' : 'Next slide'}
              className="absolute top-1/2 -translate-y-1/2 end-3 sm:end-5 z-20 w-9 h-9 rounded-full bg-white/55 hover:bg-white/85 border border-[#C5A059]/40 text-[#1A1D24] flex items-center justify-center backdrop-blur-md shadow-sm transition-all cursor-pointer"
            >
              {isAr ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            </button>
          </>
        )}

        {/* Quiet Floating Caption + Indicators blended softly at lower corner */}
        <div className="absolute bottom-5 sm:bottom-6 inset-x-4 sm:inset-x-6 lg:inset-x-8 z-20 flex items-end justify-between gap-3">
          <div className="min-w-0 max-w-[70%]">
            {activeSlide.title && (
              <p className="text-sm sm:text-base font-extrabold text-[#1A1D24] drop-shadow-[0_1px_8px_rgba(251,249,245,0.95)] truncate">
                {activeSlide.title}
              </p>
            )}
            {activeSlide.subtitle && (
              <p className="text-[11px] sm:text-xs font-semibold text-[#524E46] drop-shadow-[0_1px_6px_rgba(251,249,245,0.95)] truncate">
                {activeSlide.subtitle}
              </p>
            )}
          </div>

          {slides.length > 1 && (
            <div className="flex items-center shrink-0 -mb-4" role="tablist" aria-label={isAr ? 'شرائح الأعمال' : 'Project slides'}>
              {slides.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  role="tab"
                  aria-selected={idx === safeIndex}
                  aria-label={`${isAr ? 'شريحة' : 'Slide'} ${idx + 1}`}
                  onClick={() => setCurrentIndex(idx)}
                  className="flex h-11 min-w-8 items-center justify-center px-1 cursor-pointer"
                >
                  <span
                    className={`block h-1.5 rounded-full transition-all duration-300 ${
                      idx === safeIndex
                        ? 'w-6 bg-[#B59044] shadow-sm'
                        : 'w-1.5 bg-[#1A1D24]/30 hover:bg-[#B59044]/75'
                    }`}
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Editorial Copy Layer — seamlessly sits over/below the blended image */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full -mt-6 lg:mt-0 pb-6 sm:pb-10 lg:pt-32 lg:pb-16">
        <div
          ref={copyRef}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className={`max-w-xl flex flex-col will-change-transform ${
            isAr ? 'items-start text-right' : 'items-start text-left'
          }`}
        >
          <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full rg-glass-panel text-[#8C6D2E] text-xs font-semibold mb-4">
            <MapPin className="w-3.5 h-3.5 text-[#B59044]" strokeWidth={1.8} />
            <span>
              {isAr
                ? 'توريد وتركيب • تغطية جميع أحياء الرياض'
                : 'Supply & Installation • Serving All Riyadh Districts'}
            </span>
          </span>

          {heroContent?.body ? (
            <div
              className="mb-5 text-[#1A1D24] [&_h1]:text-3xl sm:[&_h1]:text-4xl lg:[&_h1]:text-[48px] [&_h1]:font-extrabold [&_h1]:leading-[1.18] [&_h1]:mb-3 [&_p]:text-sm sm:[&_p]:text-base [&_p]:text-[#3E3B36] [&_p]:leading-relaxed [&_p]:max-w-xl"
              dangerouslySetInnerHTML={{
                __html: String(heroContent.body)
                  .replace(/#0284c7|#0369a1|#0ea5e9|#38bdf8|#2b8bbf/gi, '#8C6D2E')
                  .replace(/text-\[#0284c7\]|text-\[#0369a1\]|text-sky-\d+/gi, 'text-[#8C6D2E]')
                  .replace(/bg-\[#0284c7\]|bg-\[#0369a1\]|bg-sky-\d+/gi, 'bg-[#C5A059]'),
              }}
            />
          ) : (
            <>
              <h1 className="text-[32px] sm:text-[42px] lg:text-[48px] font-extrabold leading-[1.18] tracking-tight text-[#1A1D24] mb-3.5">
                {isAr ? (
                  <>
                    <span className="block">تفصيل وتركيب</span>
                    <span className="block rg-gold-text mt-0.5">الزجاج المعماري والسيكوريت</span>
                  </>
                ) : (
                  <>
                    <span className="block">Custom Architectural</span>
                    <span className="block rg-gold-text mt-0.5">& Tempered Glass in Riyadh</span>
                  </>
                )}
              </h1>

              <p className="text-sm sm:text-base lg:text-[17px] text-[#3E3B36] leading-relaxed max-w-lg mb-5 font-medium">
                {isAr
                  ? 'واجهات زجاجية واستركشر، أبواب سيكوريت مفصلية وسحاب، قواطع مكتبية، كبائن شاور، درابزين زجاج، ومرايا ديكورية — تنفيذ دقيق وإكسسوارات أصلية مع معاينة مجانية وتقدير سريع عبر الواتساب.'
                  : 'Structural & curtain wall facades, tempered sliding and hinged doors, office partitions, shower cabins, glass railings, and custom mirrors — precision installation with free site consultation.'}
              </p>
            </>
          )}

          <div className="flex flex-wrap items-center gap-3 mb-4">
            <a
              href={activeSlide.ctaLink || '#contact'}
              onClick={activeSlide.ctaLink ? undefined : scrollToContact}
              className="rg-gold-btn inline-flex items-center justify-center gap-2.5 px-6 sm:px-7 py-3 rounded-full text-sm sm:text-[15px] font-bold whitespace-nowrap"
            >
              <span>
                {activeSlide.ctaText || (isAr ? 'اطلب استشارة مجانية' : 'Request Free Consultation')}
              </span>
              {isAr ? (
                <ArrowLeft className="w-4 h-4" strokeWidth={2} />
              ) : (
                <ArrowRight className="w-4 h-4" strokeWidth={2} />
              )}
            </a>

            <a
              href={whatsappQuickUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="rg-glass-panel inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full text-sm font-bold text-[#1A1D24] hover:border-[#C5A059] transition-colors whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4 text-[#1DA851]" strokeWidth={2} />
              <span>{isAr ? 'واتساب سريع' : 'WhatsApp'}</span>
            </a>

            <button
              type="button"
              onClick={() => setIsAiVisionOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-semibold text-[#7A612B] hover:text-[#1A1D24] transition-colors cursor-pointer whitespace-nowrap"
            >
              <ImageIcon className="w-4 h-4" strokeWidth={1.7} />
              <span>{isAr ? 'أرسل صورة لفكرتك' : 'Send Idea Image'}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-3 border-t border-[#C5A059]/25 w-full max-w-lg text-xs sm:text-[13px] font-semibold text-[#524E46]">
            <a
              href={`tel:${phoneHref}`}
              className="inline-flex items-center gap-1.5 text-[#1A1D24] hover:text-[#8C6D2E] transition-colors tabular-nums"
              dir="ltr"
            >
              <Phone className="w-3.5 h-3.5 text-[#B59044]" strokeWidth={1.8} />
              <span>{phoneDisplay}</span>
            </a>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#B59044]" strokeWidth={1.8} />
              <span>{isAr ? 'ضمان سنتان على التركيب والإكسسوارات' : 'Two-Year Installation & Accessories Warranty'}</span>
            </span>
          </div>
        </div>
      </div>

      {isAiVisionOpen && (
        <Suspense fallback={null}>
          <AIVisionAssistant onClose={() => setIsAiVisionOpen(false)} />
        </Suspense>
      )}
    </section>
  );
}
