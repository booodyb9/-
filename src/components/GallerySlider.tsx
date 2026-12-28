import React, { useMemo } from 'react';
import { Swiper, SwiperSlide } from 'swiper/react';
import { EffectCoverflow, Pagination, Navigation, Autoplay } from 'swiper/modules';
import { useLanguage } from '../contexts/LanguageContext';
import { useContent } from '../contexts/ContentContext';
import LazyImage from './LazyImage';
import 'swiper/css';
import 'swiper/css/effect-coverflow';
import 'swiper/css/pagination';
import 'swiper/css/navigation';

export default function GallerySlider() {
  const { language } = useLanguage();
  const isAr = language === 'ar';
  const { getContent } = useContent();
  const portfolioContent = getContent('premium_portfolio_projects');

  const slides = useMemo(() => {
    let parsed: any[] = [];
    if (portfolioContent?.body) {
      try {
        parsed = JSON.parse(portfolioContent.body);
      } catch {}
    }

    if (!parsed || parsed.length === 0) {
      return [
        {
          img: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=640&q=65&fm=webp',
          title: 'واجهات أبراج الرياض',
          subtitle: 'FACADES',
        },
        {
          img: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=640&q=65&fm=webp',
          title: 'قواطع مكتبية عازلة',
          subtitle: 'PARTITIONS',
        },
        {
          img: 'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=640&q=65&fm=webp',
          title: 'شاور بوكس فاخر',
          subtitle: 'SHOWER',
        },
        {
          img: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=640&q=65&fm=webp',
          title: 'واجهات بانورامية',
          subtitle: 'FACADES',
        },
        {
          img: 'https://images.unsplash.com/photo-1600607686527-6fb886090705?auto=format&fit=crop&w=640&q=65&fm=webp',
          title: 'درابزين زجاجي للسلم',
          subtitle: 'RAILINGS',
        },
      ];
    }

    return parsed
      .filter((p: any) => !p.isHidden)
      .slice(0, 8)
      .map((p: any) => ({
        img: p.coverImage || p.image || 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=640&q=65&fm=webp',
        title: p.title,
        subtitle: p.category || 'PROJECT',
      }));
  }, [portfolioContent]);

  return (
    <section id="gallery-slider" className="py-11 sm:py-14 overflow-hidden relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-7 text-center relative z-10">
        <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/60 border border-[#c39a3b]/40 text-[#a37e28] text-xs font-bold uppercase tracking-widest mb-4">
          {isAr ? 'معرض تفاعلي' : 'Interactive Showcase'}
        </span>
        <h2 className="text-3xl md:text-4xl font-extrabold text-[#16283f] mb-3 tracking-tight">
          {isAr ? 'جولة في أعمالنا المميزة' : 'Tour Our Featured Works'}
        </h2>
        <p className="text-base sm:text-lg text-[#6d7686] max-w-2xl mx-auto leading-relaxed">
          {isAr
            ? 'تصفح أبرز المشاريع التي قمنا بتنفيذها مؤخراً باستخدام أحدث تقنيات الزجاج'
            : 'Browse our top recently executed projects built with advanced architectural glass technologies'}
        </p>
      </div>

      <div className="w-full [--swiper-theme-color:#c39a3b] [--swiper-pagination-bullet-inactive-color:#c39a3b]">
        <Swiper
          effect="coverflow"
          grabCursor
          centeredSlides
          loop={slides.length > 3}
          slidesPerView="auto"
          coverflowEffect={{
            rotate: 18,
            stretch: 0,
            depth: 180,
            modifier: 1,
            slideShadows: true,
          }}
          autoplay={{
            delay: 2800,
            disableOnInteraction: false,
          }}
          pagination={{ clickable: true }}
          navigation
          modules={[EffectCoverflow, Pagination, Navigation, Autoplay]}
          className="w-full max-w-7xl px-4 py-12"
        >
          {slides.map((slide, index) => (
            <SwiperSlide
              key={index}
              className="!w-[290px] !h-[380px] md:!w-[460px] md:!h-[460px] relative rounded-3xl overflow-hidden shadow-2xl border border-[#c39a3b]/45 group"
            >
              <LazyImage
                src={slide.img}
                alt={slide.title}
                className="!absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                loading="lazy"
                decoding="async"
              />
              <div className="rg-glass-caption !absolute inset-x-0 bottom-0 px-6 py-4">
                <span className="text-[#a37e28] font-bold text-xs tracking-wider uppercase mb-0.5 block">
                  {slide.subtitle}
                </span>
                <h3 className="text-[#16283f] text-lg md:text-xl font-bold">{slide.title}</h3>
              </div>
            </SwiperSlide>
          ))}
        </Swiper>
      </div>
    </section>
  );
}
