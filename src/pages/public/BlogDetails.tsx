import React, { useMemo, useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  Calendar,
  Clock,
  RefreshCw,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  Layers,
  Briefcase,
  Tag,
  ChevronDown,
  Share2,
} from 'lucide-react';
import SEO from '../../components/SEO';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import WhatsAppInlineCTA from '../../components/WhatsAppInlineCTA';
import { useContent } from '../../contexts/ContentContext';
import { getSiteSettings } from '../../lib/settings';
import {
  SITE_URL,
  resolvePriceGuide,
  resolveThicknessGuide,
  mergeBlogList,
  mergeServicesList,
  mergePortfolioList,
  normalizeSlug,
  parseStringArray,
  FAQItem,
} from '../../data/seoCatalog';

export default function BlogDetails() {
  const { slug } = useParams();
  const { getContent, contents } = useContent();
  const priceGuide = useMemo(() => {
    try { return resolvePriceGuide(JSON.parse(getContent('price_guide')?.body || '[]')); } catch { return resolvePriceGuide([]); }
  }, [getContent]);
  const thicknessGuide = useMemo(() => {
    try { return resolveThicknessGuide(JSON.parse(getContent('thickness_guide')?.body || '[]')); } catch { return resolveThicknessGuide([]); }
  }, [getContent]);
  const settings = getSiteSettings(contents);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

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

  const allPosts = useMemo(() => mergeBlogList(cmsBlogs), [cmsBlogs]);
  const allServices = useMemo(() => mergeServicesList(cmsServices), [cmsServices]);
  const allProjects = useMemo(() => mergePortfolioList(cmsProjects), [cmsProjects]);

  const post = useMemo(() => {
    const decoded = decodeURIComponent(slug || '').trim();
    const targetNorm = normalizeSlug(decoded);
    return (
      allPosts.find(
        (p: any) =>
          p.slug === decoded ||
          p.legacySlug === decoded ||
          p.id === decoded ||
          normalizeSlug(p.slug || '') === targetNorm ||
          normalizeSlug(p.legacySlug || '') === targetNorm ||
          normalizeSlug(p.title || '') === targetNorm
      ) || null
    );
  }, [slug, allPosts]);

  useEffect(() => {
    setOpenFaq(0);
  }, [slug]);

  const linkedServices = useMemo(() => {
    if (!post) return [];
    const refs = parseStringArray(post.relatedServices).map((r) => normalizeSlug(r));
    return allServices.filter((s: any) =>
      refs.some(
        (ref) =>
          normalizeSlug(s.slug || '') === ref ||
          normalizeSlug(s.title || '') === ref ||
          normalizeSlug(s.id || '') === ref
      )
    );
  }, [post, allServices]);

  const linkedProjects = useMemo(() => {
    if (!post) return [];
    const refs = parseStringArray(post.relatedProjects).map((r) => normalizeSlug(r));
    return allProjects.filter((p: any) =>
      refs.some(
        (ref) =>
          normalizeSlug(p.slug || '') === ref ||
          normalizeSlug(p.legacySlug || '') === ref ||
          normalizeSlug(p.id || '') === ref ||
          normalizeSlug(p.title || '') === ref
      )
    );
  }, [post, allProjects]);

  const otherPosts = useMemo(() => {
    if (!post) return [];
    return allPosts
      .filter((p: any) => normalizeSlug(p.slug || p.title) !== normalizeSlug(post.slug || post.title))
      .slice(0, 3);
  }, [post, allPosts]);

  const addInternalLinks = (html: string) => {
    if (!html) return '';
    let linked = html;
    const keywordMap = [
      { word: 'واجهات زجاجية', link: `/services/${encodeURIComponent('واجهات-زجاجية')}` },
      { word: 'قواطع مكاتب', link: `/services/${encodeURIComponent('قواطع-مكتبية')}` },
      { word: 'مكاتب زجاجية', link: `/services/${encodeURIComponent('قواطع-مكتبية')}` },
      { word: 'كبائن الشاور', link: `/services/${encodeURIComponent('كبائن-شاور')}` },
      { word: 'كابينة الشاور', link: `/services/${encodeURIComponent('كبائن-شاور')}` },
      { word: 'أبواب زجاجية', link: `/services/${encodeURIComponent('أبواب-زجاجية')}` },
      { word: 'أبواب زجاج سيكوريت', link: `/services/${encodeURIComponent('أبواب-زجاجية')}` },
      { word: 'درابزين زجاجي', link: `/services/${encodeURIComponent('درابزين-زجاجي')}` },
      { word: 'مرايا ديكورية', link: `/services/${encodeURIComponent('مرايا-ديكورية')}` },
      { word: 'زجاج سيكوريت', link: `/services/${encodeURIComponent('زجاج-سيكوريت')}` },
      { word: 'شركة زجاج الرياض', link: '/' },
    ];

    const usedWords = new Set<string>();
    keywordMap.forEach(({ word, link }) => {
      if (usedWords.has(word)) return;
      // Replace only the first occurrence outside HTML tags/links
      const regex = new RegExp(`(?![^<]*>|[^<>]*</a>)${word}`);
      if (regex.test(linked)) {
        linked = linked.replace(
          regex,
          `<a href="${link}" class="text-[#a37e28] hover:text-[#6E5320] font-bold underline decoration-[#c39a3b]/60 underline-offset-4" title="${word}">${word}</a>`
        );
        usedWords.add(word);
      }
    });
    return linked;
  };

  const getReadingTime = (text: string) => {
    const wordsPerMinute = 180;
    const noHTML = text.replace(/<[^>]*>?/gm, '');
    const words = noHTML.trim().split(/\s+/).filter(Boolean).length;
    const time = Math.max(1, Math.ceil(words / wordsPerMinute));
    return `${time} دقيقة قراءة`;
  };

  if (!post) {
    return (
      <>
        <Navbar />
        <main className="min-h-screen pt-32 pb-16 px-4 flex flex-col items-center justify-center bg-gradient-to-b from-[#faf5ec] to-[#f3e7cd]">
          <div className="rg-glass-card rounded-3xl px-10 py-12 text-center max-w-md">
            <h1 className="text-2xl font-extrabold text-[#16283f] mb-4">المقال غير موجود</h1>
            <p className="text-[#6d7686] mb-6 text-sm">
              عذراً، لم يتم العثور على المقال المطلوب. تصفح أحدث الأدلة والمقالات في مدونة زجاج الرياض.
            </p>
            <Link to="/blog" className="rg-gold-btn inline-flex items-center gap-2 px-7 py-3 rounded-full font-bold text-sm">
              <ArrowRight className="w-4 h-4" />
              العودة للمدونة
            </Link>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  const baseUrl = String(settings.siteUrl || SITE_URL).replace(/\/$/, '');
  const postSlug = post.slug || normalizeSlug(post.title);
  const postUrl = `${baseUrl}/blog/${encodeURIComponent(postSlug)}`;
  const faqs: FAQItem[] = Array.isArray(post.faqs) ? post.faqs.filter((f: any) => f?.question && f?.answer) : [];

  const showPriceAndThicknessTables = /أسعار|سماكات|أنواع|استخدامات/.test(
    `${post.title} ${post.slug || ''}`
  );

  const structuredData: any[] = [
    {
      '@type': 'BlogPosting',
      '@id': `${postUrl}#article`,
      headline: post.title,
      description: post.seoDescription || post.excerpt,
      image: post.image,
      datePublished: post.date,
      dateModified: post.lastModified || post.date,
      mainEntityOfPage: { '@type': 'WebPage', '@id': postUrl },
      articleSection: post.category || 'أدلة الزجاج',
      keywords: post.seoKeywords || undefined,
      inLanguage: 'ar-SA',
      author: {
        '@type': 'Organization',
        name: settings.companyName || 'شركة زجاج الرياض',
        url: baseUrl,
      },
      publisher: {
        '@type': 'Organization',
        name: settings.companyName || 'شركة زجاج الرياض',
        logo: {
          '@type': 'ImageObject',
          url: `${baseUrl}/og-image.jpg`,
        },
      },
    },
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

  const shareUrl = typeof window !== 'undefined' ? window.location.href : postUrl;

  return (
    <>
      <SEO
        title={post.seoTitle || `${post.title} | مدونة زجاج الرياض`}
        description={post.seoDescription || post.excerpt}
        keywords={post.seoKeywords}
        canonical={post.seoCanonical || postUrl}
        image={post.seoImage || post.image}
        imageAlt={post.seoImageAlt || post.imageAlt || `${post.title} - شركة زجاج الرياض`}
        ogType="article"
        noindex={post.seoNoIndex}
        structuredData={structuredData}
      />

      <Navbar />

      <main className="min-h-screen pt-28 pb-20 px-4 bg-gradient-to-b from-[#faf5ec] via-[#F7F3EC] to-[#f3e7cd]">
        <div className="max-w-4xl mx-auto space-y-10">
          <nav aria-label="مسار التنقل" className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-[#6d7686]">
            <Link to="/" className="hover:text-[#a37e28] transition-colors">الرئيسية</Link>
            <span>/</span>
            <Link to="/blog" className="hover:text-[#a37e28] transition-colors">المدونة والأدلة</Link>
            <span>/</span>
            <span className="text-[#a37e28] font-bold line-clamp-1">{post.title}</span>
          </nav>

          <article className="rg-glass-card rounded-3xl overflow-hidden">
            {post.image && (
              <div className="h-[300px] sm:h-[420px] w-full overflow-hidden border-b border-[#c39a3b]/25 bg-[#f3e7cd]">
                <img width={1200} height={800}
                  loading="eager"
                  src={post.image}
                  alt={post.imageAlt || `${post.title} - زجاج الرياض`}
                  title={post.imageTitle || post.title}
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            <div className="p-6 sm:p-10 md:p-12">
              <div className="flex flex-wrap gap-3 sm:gap-4 items-center text-xs sm:text-sm text-[#6d7686] mb-5">
                {post.category && (
                  <span className="bg-[#f3e7cd] border border-[#c39a3b]/40 text-[#a37e28] px-3.5 py-1 rounded-full font-bold">
                    {post.category}
                  </span>
                )}
                {post.date && (
                  <span className="flex items-center gap-1.5 tabular-nums">
                    <Calendar className="w-4 h-4 text-[#a37e28]" />
                    نُشر: {post.date}
                  </span>
                )}
                {post.lastModified && (
                  <span className="flex items-center gap-1.5 tabular-nums">
                    <RefreshCw className="w-3.5 h-3.5 text-[#a37e28]" />
                    تحديث: {post.lastModified}
                  </span>
                )}
                <span className="flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-[#a37e28]" />
                  {getReadingTime(post.content || post.excerpt || '')}
                </span>
              </div>

              <h1 className="text-2xl sm:text-4xl font-extrabold text-[#16283f] mb-6 leading-tight">
                {post.title}
              </h1>

              {post.summaryForAI && (
                <div
                  data-ai-summary="true"
                  className="rounded-2xl p-4 sm:p-5 border border-[#c39a3b]/40 bg-[#faf5ec] mb-7"
                >
                  <div className="flex items-center gap-2 text-xs font-bold text-[#a37e28] mb-1.5">
                    <Sparkles className="w-4 h-4" />
                    الخلاصة السريعة
                  </div>
                  <p className="text-sm sm:text-base text-[#16283f] leading-relaxed">{post.summaryForAI}</p>
                </div>
              )}

              <div
                className="prose prose-lg max-w-none text-[#3D3A34] prose-headings:text-[#16283f] prose-headings:font-extrabold prose-strong:text-[#16283f] prose-li:marker:text-[#c39a3b] leading-relaxed"
                dangerouslySetInnerHTML={{
                  __html: addInternalLinks(post.content || post.excerpt || ''),
                }}
              />

              {/* Structured Price & Thickness Tables for Guides */}
              {showPriceAndThicknessTables && (
                <div className="mt-10 space-y-8">
                  <div className="rounded-2xl border border-[#c39a3b]/35 bg-[#faf5ec] p-5 sm:p-6 overflow-x-auto">
                    <h2 className="text-xl font-extrabold text-[#16283f] mb-4 flex items-center gap-2">
                      <Layers className="w-5 h-5 text-[#a37e28]" />
                      جدول سماكات الزجاج واستخداماتها في الرياض
                    </h2>
                    <table className="w-full text-sm text-start border-collapse min-w-[540px]">
                      <thead>
                        <tr className="border-b border-[#c39a3b]/35 text-[#a37e28]">
                          <th className="py-2.5 pe-3 font-bold">السماكة</th>
                          <th className="py-2.5 pe-3 font-bold">النوع</th>
                          <th className="py-2.5 pe-3 font-bold">الاستخدامات المناسبة</th>
                          <th className="py-2.5 font-bold">مستوى التحمل</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#c39a3b]/15">
                        {thicknessGuide.map((row, idx) => (
                          <tr key={idx}>
                            <td className="py-3 pe-3 font-bold text-[#16283f] whitespace-nowrap">{row.thickness}</td>
                            <td className="py-3 pe-3 font-semibold text-[#a37e28]">{row.type}</td>
                            <td className="py-3 pe-3 text-[#6d7686]">{row.bestUses}</td>
                            <td className="py-3 text-[#16283f] text-xs font-semibold">{row.strengthLevel}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="rounded-2xl border border-[#c39a3b]/35 bg-[#faf5ec] p-5 sm:p-6 overflow-x-auto">
                    <h2 className="text-xl font-extrabold text-[#16283f] mb-4 flex items-center gap-2">
                      <Tag className="w-5 h-5 text-[#a37e28]" />
                      قائمة أسعار الزجاج والتركيب التقديرية بالرياض
                    </h2>
                    <table className="w-full text-sm text-start border-collapse min-w-[560px]">
                      <thead>
                        <tr className="border-b border-[#c39a3b]/35 text-[#a37e28]">
                          <th className="py-2.5 pe-3 font-bold">الخدمة</th>
                          <th className="py-2.5 pe-3 font-bold">المواصفة</th>
                          <th className="py-2.5 pe-3 font-bold">السعر التقديري</th>
                          <th className="py-2.5 font-bold">يشمل</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#c39a3b]/15">
                        {priceGuide.map((row, idx) => (
                          <tr key={idx}>
                            <td className="py-3 pe-3 font-bold">
                              <Link
                                to={`/services/${encodeURIComponent(row.slug)}`}
                                className="text-[#16283f] hover:text-[#a37e28] underline decoration-[#c39a3b]/50 underline-offset-4"
                              >
                                {row.service}
                              </Link>
                            </td>
                            <td className="py-3 pe-3 text-[#6d7686]">{row.spec}</td>
                            <td className="py-3 pe-3 font-bold text-[#a37e28] whitespace-nowrap">{row.estimatedPrice}</td>
                            <td className="py-3 text-[#6d7686] text-xs">{row.includes}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Article FAQs */}
              {faqs.length > 0 && (
                <div className="mt-10 pt-8 border-t border-[#c39a3b]/25">
                  <h2 className="text-xl sm:text-2xl font-extrabold text-[#16283f] mb-5">
                    أسئلة شائعة حول هذا الموضوع
                  </h2>
                  <div className="space-y-3">
                    {faqs.map((faq, idx) => {
                      const isOpen = openFaq === idx;
                      return (
                        <div key={idx} className="rounded-2xl border border-[#c39a3b]/30 bg-white/80 overflow-hidden">
                          <button
                            type="button"
                            onClick={() => setOpenFaq(isOpen ? null : idx)}
                            className="w-full px-5 py-4 text-start flex items-center justify-between gap-3 font-bold text-sm sm:text-base text-[#16283f]"
                          >
                            <span>{faq.question}</span>
                            <ChevronDown className={`w-5 h-5 text-[#a37e28] shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                          </button>
                          <AnimatePresence initial={false}>
                            {isOpen && (
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.2 }}
                                className="overflow-hidden"
                              >
                                <div className="px-5 pb-4 text-sm text-[#6d7686] leading-relaxed border-t border-[#c39a3b]/15 pt-3">
                                  {faq.answer}
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="mt-8">
                <WhatsAppInlineCTA message={`مرحباً، أود الاستفسار بخصوص: ${post.title}`} />
              </div>

              <div className="mt-10 pt-6 border-t border-[#c39a3b]/25 flex flex-wrap gap-4 justify-between items-center">
                <a
                  href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(post.title)}&url=${encodeURIComponent(shareUrl)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-sm font-bold text-[#6d7686] hover:text-[#a37e28] transition-colors"
                >
                  <Share2 className="w-4 h-4" />
                  مشاركة على X
                </a>
                <Link
                  to="/blog"
                  className="inline-flex items-center gap-2 text-sm font-bold text-[#a37e28] hover:text-[#6E5320] transition-colors"
                >
                  العودة لجميع المقالات
                  <ArrowLeft className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </article>

          {/* Linked Services */}
          {linkedServices.length > 0 && (
            <section className="rg-glass-panel rounded-3xl p-6 sm:p-8">
              <h2 className="text-xl font-extrabold text-[#16283f] mb-4 flex items-center gap-2">
                <Layers className="w-5 h-5 text-[#a37e28]" />
                الخدمات المرتبطة بهذا الدليل
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {linkedServices.map((srv: any) => (
                  <Link
                    key={srv.slug || srv.title}
                    to={`/services/${encodeURIComponent(srv.slug || normalizeSlug(srv.title))}`}
                    className="group bg-white/80 hover:bg-white border border-[#c39a3b]/30 hover:border-[#c39a3b] rounded-2xl p-3 flex items-center gap-3 transition-all"
                  >
                    <img width={1200} height={800}
                      loading="lazy"
                      src={srv.image}
                      alt={srv.imageAlt || srv.title}
                      className="w-14 h-14 rounded-xl object-cover shrink-0 border border-[#c39a3b]/30"
                    />
                    <div className="min-w-0">
                      <div className="font-bold text-sm text-[#16283f] group-hover:text-[#a37e28] truncate">
                        {srv.title}
                      </div>
                      <div className="text-xs text-[#6d7686] mt-0.5">اطلب معاينة ←</div>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Linked Projects */}
          {linkedProjects.length > 0 && (
            <section className="rg-glass-panel rounded-3xl p-6 sm:p-8">
              <h2 className="text-xl font-extrabold text-[#16283f] mb-4 flex items-center gap-2">
                <Briefcase className="w-5 h-5 text-[#a37e28]" />
                مشاريع منفذة ذات صلة
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {linkedProjects.map((proj: any) => (
                  <Link
                    key={proj.slug || proj.id}
                    to={`/portfolio/${encodeURIComponent(proj.slug || proj.id)}`}
                    className="group bg-white/80 hover:bg-white border border-[#c39a3b]/30 hover:border-[#c39a3b] rounded-2xl p-3 flex items-center gap-3.5 transition-all"
                  >
                    <img width={1200} height={800}
                      loading="lazy"
                      src={proj.coverImage || proj.image}
                      alt={proj.imageAlt || proj.title}
                      className="w-16 h-16 rounded-xl object-cover shrink-0 border border-[#c39a3b]/30"
                    />
                    <div>
                      <div className="text-xs font-bold text-[#a37e28]">{proj.category}</div>
                      <div className="font-bold text-sm text-[#16283f] group-hover:text-[#a37e28]">{proj.title}</div>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Other Articles */}
          {otherPosts.length > 0 && (
            <section>
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#16283f] mb-5">مقالات وأدلة أخرى</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {otherPosts.map((other: any) => (
                  <Link
                    key={other.slug || other.title}
                    to={`/blog/${encodeURIComponent(other.slug || normalizeSlug(other.title))}`}
                    className="group rg-glass-card rounded-2xl p-3 flex flex-col"
                  >
                    <div className="rg-gold-frame rounded-xl overflow-hidden h-36 bg-[#f3e7cd]">
                      <img width={1200} height={800}
                        loading="lazy"
                        src={other.image}
                        alt={other.imageAlt || other.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                      />
                    </div>
                    <div className="p-2 pt-3">
                      <span className="text-xs font-bold text-[#a37e28]">{other.category}</span>
                      <h3 className="font-bold text-sm text-[#16283f] group-hover:text-[#a37e28] mt-1 line-clamp-2">
                        {other.title}
                      </h3>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      </main>

      <Footer />
    </>
  );
}
