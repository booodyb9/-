import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowLeft } from 'lucide-react';
import { useContent } from '../contexts/ContentContext';
import { useLanguage } from '../contexts/LanguageContext';
import { getSiteSettings, normalizeWhatsAppNumber } from '../lib/settings';
import { safeParseJson } from '../lib/safeJson';
import { optimizeImageUrl, imageSrcSet } from '../lib/imageUrl';
import { mergeServicesList } from '../data/seoCatalog';
import { serviceFacadesImg, localImageSrcSet } from '../lib/localImages';

interface ServiceItem {
  title: string;
  subtitle?: string;
  description?: string;
  slug?: string;
  image?: string;
  fallbackImage?: string;
  altText?: string;
  imageAlt?: string;
  imageTitle?: string;
  isHidden?: boolean;
}

export default function Services() {
  const { language } = useLanguage();
  const isAr = language === 'ar';
  const { getContent, contents } = useContent();
  const settings = getSiteSettings(contents);
  const whatsappNumber = normalizeWhatsAppNumber(settings.whatsappNumber || settings.phoneNumber || '966510233706');

  const itemsContent = getContent('services_items');
  const introContent = getContent('services_intro');

  const services: ServiceItem[] = useMemo(() => {
    const raw = safeParseJson<any[]>(itemsContent?.body, []);
    const merged = mergeServicesList(Array.isArray(raw) ? raw : []);
    return merged.map((s: any) => ({
      title: isAr ? s.title : s.subtitle || s.title,
      subtitle: s.subtitle || s.description,
      description: s.description,
      slug: s.slug || String(s.title || '').replace(/\s+/g, '-').toLowerCase(),
      image: s.image || s.fallbackImage || serviceFacadesImg,
      fallbackImage: s.fallbackImage || serviceFacadesImg,
      altText: s.imageAlt || s.altText || s.title,
      imageAlt: s.imageAlt || s.altText || s.title,
      imageTitle: s.imageTitle || s.title,
    }));
  }, [itemsContent?.body, isAr]);

  return (
    <section id="services" className="py-10 sm:py-12 relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.55 }}
          className="text-center max-w-2xl mx-auto mb-7 sm:mb-9"
        >
          {introContent?.body ? (
            <div className="prose max-w-none [&_h2]:text-3xl [&_h2]:sm:text-4xl [&_h2]:font-extrabold [&_h2]:text-[#1A1D24] [&_p]:text-sm [&_p]:sm:text-base [&_p]:font-medium [&_p]:text-[#8C6D2E]" dangerouslySetInnerHTML={{ __html: introContent.body }} />
          ) : (
            <>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-[#1A1D24] tracking-tight mb-2">
                {isAr ? 'خدماتنا' : 'Our Services'}
              </h2>
              <p className="text-sm sm:text-base font-medium text-[#8C6D2E]">
                {isAr
                  ? 'حلول زجاجية متكاملة للواجهات، المكاتب، الشاورات، الأبواب، الدرابزين والمرايا'
                  : 'Complete glass solutions for facades, offices, showers, doors, railings, and mirrors'}
              </p>
            </>
          )}
        </motion.div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5">
          {services.slice(0, 8).map((service, index) => {
            const slug = service.slug || (service.title ? service.title.replace(/\s+/g, '-').toLowerCase() : '');
            return (
              <motion.div
                key={`${slug}-${index}`}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ duration: 0.45, delay: (index % 4) * 0.06 }}
                className="h-full"
              >
                <Link
                  to={`/services/${encodeURIComponent(slug)}`}
                  className="rg-glass-card rounded-2xl p-2.5 sm:p-3 flex flex-col items-center text-center h-full group"
                >
                  <div className="rg-gold-frame rounded-xl overflow-hidden w-full aspect-[4/3] bg-[#EFE9DE]/60">
                    <img width={1200} height={800}
                      src={optimizeImageUrl(service.image || service.fallbackImage || serviceFacadesImg, 480)}
                      srcSet={imageSrcSet(service.image || service.fallbackImage || serviceFacadesImg, [320, 480, 640]) || localImageSrcSet(service.image || service.fallbackImage || serviceFacadesImg)}
                      sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 400px"
                      alt={service.imageAlt || service.altText || `${service.title} بالرياض`}
                      title={service.imageTitle || service.title}
                      loading="lazy"
                      decoding="async"
                      onError={(e) => {
                        const target = e.currentTarget;
                        const fb = service.fallbackImage || serviceFacadesImg;
                        if (target.src !== fb) target.src = fb;
                      }}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                    />
                  </div>
                  <div className="pt-3 sm:pt-3.5 pb-1.5 px-1 flex-1 flex flex-col justify-center">
                    <h3 className="text-sm sm:text-base lg:text-lg font-bold text-[#1A1D24] group-hover:text-[#8C6D2E] transition-colors mb-0.5 leading-snug">
                      {service.title}
                    </h3>
                    <p
                      className="text-[10px] sm:text-xs text-[#524E46] leading-snug font-medium line-clamp-2"
                      dir="ltr"
                      style={{ fontFamily: "'Inter', sans-serif" }}
                    >
                      {service.subtitle || service.description}
                    </p>
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </div>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.12 }}
          className="mt-7 flex justify-center"
        >
          <a
            href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent('مرحباً، أود الاستفسار عن حلول زجاجية مخصصة لمشروعي.')}`}
            target="_blank"
            rel="noopener noreferrer"
            className="rg-glass-panel rounded-full px-5 py-2.5 inline-flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-[#1A1D24] hover:border-[#C5A059] transition-colors group"
          >
            <span>
              {isAr ? 'تحتاج تصميماً خاصاً لمشروعك؟ تحدث مع مهندس مختص' : 'Need a bespoke solution? Speak with our specialist'}
            </span>
            <ArrowLeft className="w-3.5 h-3.5 text-[#8C6D2E] group-hover:-translate-x-0.5 transition-transform" />
          </a>
        </motion.div>
      </div>
    </section>
  );
}
