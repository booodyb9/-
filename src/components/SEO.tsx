import { useLocation } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { useLanguage } from '../contexts/LanguageContext';
import { useContent } from '../contexts/ContentContext';
import { getSiteSettings } from '../lib/settings';
import { DEFAULT_SERVICES_CATALOG, RIYADH_DISTRICTS, SITE_URL } from '../data/seoCatalog';

interface SEOProps {
  noindex?: boolean;
  title?: string;
  description?: string;
  keywords?: string;
  canonical?: string;
  image?: string;
  imageAlt?: string;
  ogType?: 'website' | 'article';
  structuredData?: any;
}

const BREADCRUMB_LABELS_AR: Record<string, string> = {
  about: 'من نحن',
  services: 'خدماتنا',
  portfolio: 'معرض الأعمال',
  blog: 'المدونة',
  faq: 'الأسئلة الشائعة',
  testimonials: 'آراء العملاء',
  contact: 'تواصل معنا',
  'request-quote': 'طلب عرض سعر',
  quote: 'طلب عرض سعر',
  'privacy-policy': 'سياسة الخصوصية',
  terms: 'الشروط والأحكام',
  sitemap: 'خريطة الموقع',
  search: 'البحث',
};

export default function SEO({
  noindex,
  title,
  description,
  keywords,
  canonical,
  image,
  imageAlt,
  ogType = 'website',
  structuredData,
}: SEOProps) {
  const { language } = useLanguage();
  const { contents } = useContent();
  const location = useLocation();
  const settings = getSiteSettings(contents);

  const baseUrl = String(settings.siteUrl || SITE_URL).replace(/\/$/, '');
  const cleanPath = location.pathname === '/' ? '' : location.pathname.replace(/\/$/, '');
  const url = `${baseUrl}${cleanPath || '/'}`;

  const defaults =
    language === 'ar'
      ? {
          title: String(
            settings.defaultMetaTitle ||
              'شركة زجاج الرياض | واجهات زجاجية، سيكوريت، كبائن شاور ومرايا'
          ),
          description: String(
            settings.defaultMetaDescription ||
              'شركة زجاج الرياض لتفصيل وتركيب الواجهات الزجاجية، زجاج سيكوريت، قواطع مكتبية، كبائن شاور، أبواب زجاج، درابزين ومرايا ديكورية بالرياض.'
          ),
          keywords: String(
            settings.defaultKeywords ||
              'شركة زجاج الرياض, تركيب زجاج بالرياض, زجاج سيكوريت الرياض, كبائن شاور زجاج, واجهات زجاجية الرياض, قواطع مكتبية زجاجية, ابواب زجاج الرياض, تفصيل مرايا الرياض, درابزين زجاج'
          ),
        }
      : {
          title: 'Riyadh Glass | Architectural Glass Facades, Tempered Glass & Mirrors',
          description:
            'Riyadh Glass provides luxury architectural glass installation, curtain walls, tempered glass doors, office partitions, shower cabins, railings, and custom mirrors in Riyadh.',
          keywords:
            'Riyadh glass, glass installation Riyadh, tempered glass Riyadh, glass facades Saudi Arabia, shower enclosures Riyadh, office glass partitions, glass railings Riyadh',
        };

  const pageTitle = title || defaults.title;
  const pageDescription = description || defaults.description;
  const pageKeywords = keywords || defaults.keywords;
  const rawOgImage = image || String(settings.ogImage || '/og-image.jpg');
  const ogImage = rawOgImage.startsWith('http')
    ? rawOgImage
    : `${baseUrl}${rawOgImage.startsWith('/') ? '' : '/'}${rawOgImage}`;
  const resolvedImageAlt =
    imageAlt ||
    (language === 'ar'
      ? `${pageTitle} - شركة زجاج الرياض`
      : `${pageTitle} - Riyadh Glass`);

  const pathParts = location.pathname.split('/').filter(Boolean);
  const sameAs = Object.values((settings.socialLinks || {}) as Record<string, string>).filter(Boolean);
  const phone = settings.phoneNumber || '+966510233706';

  const graph: any[] = [
    {
      '@type': ['HomeAndConstructionBusiness', 'LocalBusiness'],
      '@id': `${baseUrl}/#organization`,
      name: settings.companyName || 'شركة زجاج الرياض',
      alternateName: ['زجاج الرياض', 'Riyadh Glass'],
      url: baseUrl,
      logo: settings.logoUrl || ogImage,
      image: ogImage,
      description: pageDescription,
      telephone: phone,
      email: settings.email || 'glassalriyad.ksa@gmail.com',
      priceRange: settings.priceRange || '$$',
      address: {
        '@type': 'PostalAddress',
        streetAddress: settings.address || 'الرياض',
        addressLocality: String(settings.addressLocality || 'الرياض'),
        addressRegion: String(settings.addressRegion || 'منطقة الرياض'),
        postalCode: settings.postalCode ? String(settings.postalCode) : '11564',
        addressCountry: 'SA',
      },
      geo: {
        '@type': 'GeoCoordinates',
        latitude: 24.7136,
        longitude: 46.6753,
      },
      openingHoursSpecification: [
        {
          '@type': 'OpeningHoursSpecification',
          dayOfWeek: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Saturday'],
          opens: '08:00',
          closes: '20:00',
        },
      ],
      areaServed: [
        { '@type': 'City', name: String(settings.areaServed || 'الرياض') },
        ...RIYADH_DISTRICTS.map((d) => ({ '@type': 'Place', name: `${d}، الرياض` })),
      ],
      knowsAbout: ['زجاج الرياض', 'تركيب زجاج سيكوريت بالرياض', 'زجاج سيكوريت بالرياض', 'واجهات زجاج سيكوريت', 'قواطع مكاتب زجاجية الرياض', 'شاور زجاج الرياض', 'درابزين زجاجي الرياض', ...DEFAULT_SERVICES_CATALOG.map((s) => `${s.title} في الرياض`)],
      hasOfferCatalog: {
        '@type': 'OfferCatalog',
        name: language === 'ar' ? 'خدمات الزجاج المعماري بالرياض' : 'Architectural Glass Services in Riyadh',
        itemListElement: DEFAULT_SERVICES_CATALOG.map((s) => ({
          '@type': 'Offer',
          itemOffered: {
            '@type': 'Service',
            name: s.title,
            description: s.description,
            url: `${baseUrl}/services/${encodeURIComponent(s.slug)}`,
            areaServed: 'الرياض',
          },
        })),
      },
      sameAs: sameAs.length ? sameAs : undefined,
      contactPoint: {
        '@type': 'ContactPoint',
        telephone: phone,
        contactType: 'customer service',
        areaServed: 'SA',
        availableLanguage: ['Arabic', 'English'],
      },
    },
    {
      '@type': 'WebSite',
      '@id': `${baseUrl}/#website`,
      url: baseUrl,
      name: settings.companyName || 'شركة زجاج الرياض',
      alternateName: ['زجاج الرياض', 'Riyadh Glass'],
      publisher: { '@id': `${baseUrl}/#organization` },
      inLanguage: language === 'ar' ? 'ar-SA' : 'en-US',
      potentialAction: {
        '@type': 'SearchAction',
        target: `${baseUrl}/search?q={search_term_string}`,
        'query-input': 'required name=search_term_string',
      },
    },
    {
      '@type': 'WebPage',
      '@id': `${url}#webpage`,
      url,
      name: pageTitle,
      isPartOf: { '@id': `${baseUrl}/#website` },
      about: { '@id': `${baseUrl}/#organization` },
      description: pageDescription,
      inLanguage: language === 'ar' ? 'ar-SA' : 'en-US',
      image: {
        '@type': 'ImageObject',
        url: ogImage,
        width: 1200,
        height: 630,
        caption: resolvedImageAlt,
      },
      primaryImageOfPage: {
        '@type': 'ImageObject',
        url: ogImage,
        width: 1200,
        height: 630,
        caption: resolvedImageAlt,
      },
      speakable: {
        '@type': 'SpeakableSpecification',
        cssSelector: ['h1', '[data-ai-summary="true"]'],
      },
    },
    {
      '@type': 'BreadcrumbList',
      '@id': `${url}#breadcrumb`,
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: language === 'ar' ? 'الرئيسية' : 'Home',
          item: `${baseUrl}/`,
        },
        ...pathParts.map((part, index) => {
          const decoded = decodeURIComponent(part);
          const readableName =
            language === 'ar' ? BREADCRUMB_LABELS_AR[decoded] || decoded : decoded;
          return {
            '@type': 'ListItem',
            position: index + 2,
            name: readableName,
            item: `${baseUrl}/${pathParts.slice(0, index + 1).join('/')}`,
          };
        }),
      ],
    },
  ];

  if (structuredData) {
    graph.push(...(Array.isArray(structuredData) ? structuredData : [structuredData]));
  }

  return (
    <Helmet htmlAttributes={{ lang: language, dir: language === 'ar' ? 'rtl' : 'ltr' }}>
      <title>{pageTitle}</title>
      <meta name="description" content={pageDescription} />
      <meta name="keywords" content={pageKeywords} />
      <meta name="author" content={String(settings.companyName || 'شركة زجاج الرياض')} />
      <meta name="google-site-verification" content="fDAXcSUws--VipnkqaDbj574LpBOVvs-jTNC4wZQW7w" />

      <meta name="geo.region" content="SA-01" />
      <meta name="geo.placename" content="Riyadh" />
      <meta name="geo.position" content="24.7136;46.6753" />
      <meta name="ICBM" content="24.7136, 46.6753" />

      <meta property="og:type" content={ogType} />
      <meta property="og:url" content={url} />
      <meta property="og:title" content={pageTitle} />
      <meta property="og:description" content={pageDescription} />
      <meta property="og:image" content={ogImage} />
      <meta property="og:image:secure_url" content={ogImage} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:image:alt" content={resolvedImageAlt} />
      <meta property="og:site_name" content={String(settings.companyName || 'شركة زجاج الرياض')} />
      <meta property="og:locale" content={language === 'ar' ? 'ar_SA' : 'en_US'} />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:url" content={url} />
      <meta name="twitter:title" content={pageTitle} />
      <meta name="twitter:description" content={pageDescription} />
      <meta name="twitter:image" content={ogImage} />
      <meta name="twitter:image:alt" content={resolvedImageAlt} />

      <link rel="canonical" href={canonical || url} />
      <link rel="alternate" href={url} hrefLang="ar-SA" />
      <link rel="alternate" href={url} hrefLang="en" />
      <link rel="alternate" href={url} hrefLang="x-default" />
      <link rel="sitemap" type="application/xml" title="Sitemap" href="/sitemap.xml" />
      <link rel="alternate" type="text/plain" title="LLMs Summary" href="/llms.txt" />

      {noindex ? (
        <meta name="robots" content="noindex, follow" />
      ) : (
        <meta
          name="robots"
          content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1"
        />
      )}

      <script type="application/ld+json">
        {JSON.stringify({ '@context': 'https://schema.org', '@graph': graph })}
      </script>
    </Helmet>
  );
}
