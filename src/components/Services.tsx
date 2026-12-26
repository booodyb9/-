import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowLeft } from 'lucide-react';
import { useContent } from '../contexts/ContentContext';
import { useLanguage } from '../contexts/LanguageContext';
import { getSiteSettings, normalizeWhatsAppNumber } from '../lib/settings';
import serviceFacadesImg from '../assets/images/service_facades_1798206861288.jpg';
import serviceRailingsImg from '../assets/images/service_railings_1798206859277.jpg';
import serviceTemperedImg from '../assets/images/service_tempered_1798206860942.jpg';
import serviceBespokeImg from '../assets/images/service_bespoke_1798206861033.jpg';
import qasrHittinImg from '../assets/images/portfolio_qasr_hittin_1798206860978.jpg';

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
  matchKeywords?: string[];
}

export default function Services() {
  const { language } = useLanguage();
  const isAr = language === 'ar';
  const { getContent, contents } = useContent();
  const settings = getSiteSettings(contents);
  const whatsappNumber = normalizeWhatsAppNumber(settings.whatsappNumber || settings.phoneNumber || '966510233706');

  const defaultServices: ServiceItem[] = useMemo(
    () => [
      {
        title: isAr ? 'واجهات زجاجية' : 'Glass Facades',
        subtitle: 'Structural Glazing & Curtain Wall',
        slug: 'واجهات-زجاجية',
        image: serviceFacadesImg,
        fallbackImage: qasrHittinImg,
        altText: isAr ? 'واجهات زجاجية هيكلية واستركشر وكيرتن وول بالرياض' : 'Structural glazing and curtain wall facade',
        matchKeywords: ['واجهات', 'استركشر', 'كيرتن', 'facade', 'curtain'],
      },
      {
        title: isAr ? 'قواطع مكتبية' : 'Office Partitions',
        subtitle: 'Acoustic Glass Partitions & Offices',
        slug: 'قواطع-مكتبية',
        image: serviceTemperedImg,
        fallbackImage: serviceTemperedImg,
        altText: isAr ? 'قواطع مكاتب زجاجية عازلة للصوت بالرياض' : 'Modern acoustic glass office partitions',
        matchKeywords: ['مكتب', 'مكاتب', 'قواطع', 'بارتشن', 'office', 'partition'],
      },
      {
        title: isAr ? 'كبائن شاور' : 'Shower Cabins',
        subtitle: 'Frameless Luxury Shower Enclosures',
        slug: 'كبائن-شاور',
        image: 'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&q=80&w=800',
        fallbackImage: serviceRailingsImg,
        altText: isAr ? 'تفصيل وتركيب كبائن شاور زجاجية فاخرة بالرياض' : 'Frameless luxury glass shower cabin',
        matchKeywords: ['شاور', 'حمام', 'shower'],
      },
      {
        title: isAr ? 'أبواب زجاجية' : 'Glass Doors',
        subtitle: 'Sliding, Hinged & Automatic Doors',
        slug: 'أبواب-زجاجية',
        image: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&q=80&w=800',
        fallbackImage: qasrHittinImg,
        altText: isAr ? 'أبواب زجاجية سيكوريت مفصلية وسحاب وأوتوماتيك' : 'Tempered sliding, hinged and automatic glass doors',
        matchKeywords: ['أبواب', 'ابواب', 'باب', 'door'],
      },
      {
        title: isAr ? 'درابزين زجاجي' : 'Glass Railings',
        subtitle: 'Stairs, Balconies & Pool Fencing',
        slug: 'درابزين-زجاجي',
        image: serviceRailingsImg,
        fallbackImage: serviceRailingsImg,
        altText: isAr ? 'درابزين زجاجي كريستال للسلالم والبلكونات والمسابح' : 'Frameless glass railings for stairs and balconies',
        matchKeywords: ['درابزين', 'سلم', 'سلالم', 'بلكون', 'railing', 'handrail'],
      },
      {
        title: isAr ? 'مرايا ديكورية' : 'Decorative Mirrors',
        subtitle: 'LED & Custom Wall Mirrors',
        slug: 'مرايا-ديكورية',
        image: 'https://images.unsplash.com/photo-1618220179428-22790b461013?auto=format&fit=crop&q=80&w=800',
        fallbackImage: serviceBespokeImg,
        altText: isAr ? 'تفصيل وتركيب مرايا ديكورية ومضيئة بالرياض' : 'Custom LED and decorative wall mirrors',
        matchKeywords: ['مرايا', 'مرآة', 'مرايه', 'mirror'],
      },
      {
        title: isAr ? 'زجاج سيكوريت' : 'Tempered Glass',
        subtitle: 'Toughened & Double Glazed Safety Glass',
        slug: 'زجاج-سيكوريت',
        image: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&q=80&w=800',
        fallbackImage: serviceTemperedImg,
        altText: isAr ? 'توريد وتركيب زجاج سيكوريت مقسى ودبل جلاس عازل' : 'Tempered and toughened double-glazed safety glass',
        matchKeywords: ['سيكوريت', 'مقسى', 'دبل', 'tempered'],
      },
      {
        title: isAr ? 'تصاميم خاصة' : 'Bespoke Glass Art',
        subtitle: 'Sculpted & Decorative Glass Works',
        slug: 'تصاميم-خاصة',
        image: serviceBespokeImg,
        fallbackImage: serviceBespokeImg,
        altText: isAr ? 'تصاميم زجاج فنية وديكورية مخصصة للقصور والمشاريع' : 'Bespoke sculpted decorative glass art wall',
        matchKeywords: ['تصاميم', 'خاص', 'ديكور', 'bespoke', 'art'],
      },
    ],
    [isAr]
  );

  const itemsContent = getContent('services_items');

  const services: ServiceItem[] = useMemo(() => {
    const merged: ServiceItem[] = [];
    if (itemsContent?.body) {
      try {
        const parsed = JSON.parse(itemsContent.body);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const localFallbacks = [
            serviceFacadesImg,
            serviceTemperedImg,
            serviceRailingsImg,
            qasrHittinImg,
            serviceBespokeImg,
          ];
          parsed
            .filter((s: any) => s && !s.isHidden && s.title)
            .forEach((s: any, idx: number) => {
              const titleLower = String(s.title).toLowerCase();
              const matchedDefault = defaultServices.find((d) =>
                d.matchKeywords?.some((kw) => titleLower.includes(kw))
              );
              merged.push({
                title: s.title,
                subtitle: s.subtitle || matchedDefault?.subtitle || s.description,
                description: s.description,
                slug: s.slug || String(s.title).replace(/\s+/g, '-').toLowerCase(),
                image:
                  s.image && typeof s.image === 'string' && s.image.trim() !== ''
                    ? s.image
                    : matchedDefault?.image || localFallbacks[idx % localFallbacks.length],
                fallbackImage: matchedDefault?.fallbackImage || localFallbacks[idx % localFallbacks.length],
                altText: s.imageAlt || s.altText || matchedDefault?.altText || s.title,
                imageAlt: s.imageAlt || s.altText || matchedDefault?.altText || s.title,
                imageTitle: s.imageTitle || s.title,
              });
            });
        }
      } catch (e) {
        console.error('Failed to parse services items', e);
      }
    }

    // Ensure all essential Riyadh Glass categories (offices, showers, doors, railings, mirrors, facades, tempered, bespoke) are represented
    for (const def of defaultServices) {
      const alreadyIncluded = merged.some((item) => {
        const lower = (item.title || '').toLowerCase();
        return def.matchKeywords?.some((kw) => lower.includes(kw));
      });
      if (!alreadyIncluded) {
        merged.push(def);
      }
    }

    return merged;
  }, [itemsContent, defaultServices]);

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
          <h2 className="text-3xl sm:text-4xl font-extrabold text-[#1A1D24] tracking-tight mb-2">
            {isAr ? 'خدماتنا' : 'Our Services'}
          </h2>
          <p className="text-sm sm:text-base font-medium text-[#8C6D2E]">
            {isAr
              ? 'حلول زجاجية متكاملة للواجهات، المكاتب، الشاورات، الأبواب، الدرابزين والمرايا'
              : 'Complete glass solutions for facades, offices, showers, doors, railings, and mirrors'}
          </p>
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
                    <img
                      src={service.image || service.fallbackImage || serviceFacadesImg}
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
