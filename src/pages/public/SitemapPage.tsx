import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  FileCode2,
  Image as ImageIcon,
  Bot,
  Globe,
  Layers,
  Briefcase,
  BookOpen,
  FileText,
  ArrowLeft,
} from 'lucide-react';
import SEO from '../../components/SEO';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import { useContent } from '../../contexts/ContentContext';
import {
  mergeServicesList,
  mergePortfolioList,
  mergeBlogList,
  normalizeSlug,
} from '../../data/seoCatalog';

export default function SitemapPage() {
  const { getContent, contents } = useContent();

  const staticPages = [
    { name: 'الرئيسية', path: '/' },
    { name: 'عن الشركة', path: '/about' },
    { name: 'جميع الخدمات', path: '/services' },
    { name: 'معرض الأعمال والمشاريع', path: '/portfolio' },
    { name: 'المدونة والأدلة التقنية', path: '/blog' },
    { name: 'الأسئلة الشائعة', path: '/faq' },
    { name: 'آراء العملاء', path: '/testimonials' },
    { name: 'اتصل بنا', path: '/contact' },
    { name: 'طلب تسعيرة ومعاينة', path: '/request-quote' },
    { name: 'سياسة الخصوصية', path: '/privacy-policy' },
    { name: 'الشروط والأحكام', path: '/terms' },
  ];

  const services = useMemo(() => {
    const raw = getContent('services_items')?.body;
    let parsed: any[] = [];
    if (raw) {
      try {
        const res = JSON.parse(raw);
        if (Array.isArray(res)) parsed = res;
      } catch {}
    }
    return mergeServicesList(parsed);
  }, [getContent]);

  const projects = useMemo(() => {
    const raw = getContent('premium_portfolio_projects')?.body;
    let parsed: any[] = [];
    if (raw) {
      try {
        const res = JSON.parse(raw);
        if (Array.isArray(res)) parsed = res;
      } catch {}
    }
    return mergePortfolioList(parsed);
  }, [getContent]);

  const blogs = useMemo(() => {
    const raw = getContent('blog_items')?.body;
    let parsed: any[] = [];
    if (raw) {
      try {
        const res = JSON.parse(raw);
        if (Array.isArray(res)) parsed = res;
      } catch {}
    }
    return mergeBlogList(parsed);
  }, [getContent]);

  const dynamicPages = useMemo(() => {
    return (contents || [])
      .filter((row) => row.key && row.key.startsWith('page_') && row.body)
      .map((row) => {
        try {
          const parsed = JSON.parse(row.body);
          if (parsed?.isPublished === false || parsed?.status === 'draft') return null;
          const pageSlug = parsed?.slug || row.key.replace(/^page_/, '');
          return {
            name: parsed?.title || row.title || pageSlug,
            path: `/p/${encodeURIComponent(pageSlug)}`,
          };
        } catch {
          return null;
        }
      })
      .filter(Boolean) as { name: string; path: string }[];
  }, [contents]);

  const crawlerLinks = [
    { name: 'خريطة الموقع الديناميكية (XML Sitemap)', href: '/sitemap.xml', icon: FileCode2 },
    { name: 'خريطة الصور لمحركات البحث (Image Sitemap)', href: '/sitemap-images.xml', icon: ImageIcon },
    { name: 'فهرس الموقع بصيغة JSON', href: '/sitemap.json', icon: Globe },
    { name: 'ملف robots.txt لعناكب البحث', href: '/robots.txt', icon: Bot },
    { name: 'ملخص الذكاء الاصطناعي (llms.txt)', href: '/llms.txt', icon: Bot },
    { name: 'المرجع الكامل للذكاء الاصطناعي (llms-full.txt)', href: '/llms-full.txt', icon: FileText },
  ];

  return (
    <>
      <SEO
        title="خريطة الموقع الديناميكية | شركة زجاج الرياض"
        description="تصفح خريطة موقع شركة زجاج الرياض التلقائية للوصول السريع لجميع الخدمات، المشاريع، المقالات، الأدلة التقنية، وملفات الفهرسة XML وAI."
        keywords="خريطة موقع زجاج الرياض, sitemap زجاج الرياض, روابط خدمات الزجاج بالرياض"
      />
      <Navbar />
      <main className="pt-32 pb-24 min-h-screen bg-gradient-to-b from-[#faf5ec] via-[#F7F3EC] to-[#f3e7cd]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <header className="text-center max-w-3xl mx-auto">
            <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/75 border border-[#c39a3b]/40 text-[#a37e28] text-xs font-bold mb-4">
              تُحدّث تلقائياً مع كل خدمة أو مشروع أو مقال جديد
            </span>
            <h1 className="text-4xl font-extrabold text-[#16283f] mb-3">
              خريطة الموقع الديناميكية
            </h1>
            <p className="text-base text-[#6d7686] leading-relaxed">
              دليل شامل ومحدّث تلقائياً لجميع صفحات وخدمات ومشاريع ومقالات شركة زجاج الرياض، مهيأ للزوار ومحركات البحث وأدوات الذكاء الاصطناعي.
            </p>
          </header>

          {/* Services */}
          <section className="rg-glass-card rounded-3xl p-6 sm:p-8">
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#16283f] mb-5 flex items-center gap-2.5">
              <Layers className="w-5 h-5 text-[#a37e28]" />
              الخدمات ({services.length})
            </h2>
            <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {services.map((srv: any, idx: number) => {
                const sSlug = srv.slug || normalizeSlug(srv.title);
                return (
                  <li key={`${sSlug}-${idx}`}>
                    <Link
                      to={`/services/${encodeURIComponent(sSlug)}`}
                      className="flex items-center justify-between gap-2 px-4 py-3.5 rounded-2xl bg-white/80 hover:bg-white border border-[#c39a3b]/30 hover:border-[#c39a3b] text-sm font-bold text-[#16283f] hover:text-[#a37e28] transition-all"
                    >
                      <span className="truncate">{srv.title}</span>
                      <ArrowLeft className="w-4 h-4 text-[#a37e28] shrink-0" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* Projects */}
          <section className="rg-glass-card rounded-3xl p-6 sm:p-8">
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#16283f] mb-5 flex items-center gap-2.5">
              <Briefcase className="w-5 h-5 text-[#a37e28]" />
              المشاريع المنفذة ({projects.length})
            </h2>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {projects.map((proj: any, idx: number) => {
                const pSlug = proj.slug || proj.id || normalizeSlug(proj.title);
                return (
                  <li key={`${pSlug}-${idx}`}>
                    <Link
                      to={`/portfolio/${encodeURIComponent(pSlug)}`}
                      className="flex items-center justify-between gap-3 px-4 py-3.5 rounded-2xl bg-white/80 hover:bg-white border border-[#c39a3b]/30 hover:border-[#c39a3b] text-sm font-bold text-[#16283f] hover:text-[#a37e28] transition-all"
                    >
                      <div className="min-w-0">
                        <div className="truncate">{proj.title}</div>
                        <div className="text-xs font-normal text-[#6d7686] mt-0.5">
                          {proj.category}{proj.location ? ` • ${proj.location}` : ''}
                        </div>
                      </div>
                      <ArrowLeft className="w-4 h-4 text-[#a37e28] shrink-0" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* Blog Guides */}
          <section className="rg-glass-card rounded-3xl p-6 sm:p-8">
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#16283f] mb-5 flex items-center gap-2.5">
              <BookOpen className="w-5 h-5 text-[#a37e28]" />
              المقالات والأدلة التقنية ({blogs.length})
            </h2>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {blogs.map((post: any, idx: number) => {
                const bSlug = post.slug || normalizeSlug(post.title);
                return (
                  <li key={`${bSlug}-${idx}`}>
                    <Link
                      to={`/blog/${encodeURIComponent(bSlug)}`}
                      className="flex items-center justify-between gap-3 px-4 py-3.5 rounded-2xl bg-white/80 hover:bg-white border border-[#c39a3b]/30 hover:border-[#c39a3b] text-sm font-bold text-[#16283f] hover:text-[#a37e28] transition-all"
                    >
                      <div className="min-w-0">
                        <div className="truncate">{post.title}</div>
                        {post.category && (
                          <div className="text-xs font-normal text-[#a37e28] mt-0.5">
                            {post.category}
                          </div>
                        )}
                      </div>
                      <ArrowLeft className="w-4 h-4 text-[#a37e28] shrink-0" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* Static & Dynamic Pages */}
          <section className="rg-glass-card rounded-3xl p-6 sm:p-8">
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#16283f] mb-5 flex items-center gap-2.5">
              <Globe className="w-5 h-5 text-[#a37e28]" />
              الصفحات الرئيسية والإضافية
            </h2>
            <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {[...staticPages, ...dynamicPages].map((link, idx) => (
                <li key={idx}>
                  <Link
                    to={link.path}
                    className="flex items-center justify-between gap-2 px-4 py-3.5 rounded-2xl bg-white/80 hover:bg-white border border-[#c39a3b]/30 hover:border-[#c39a3b] text-sm font-bold text-[#16283f] hover:text-[#a37e28] transition-all"
                  >
                    <span className="truncate">{link.name}</span>
                    <ArrowLeft className="w-4 h-4 text-[#a37e28] shrink-0" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          {/* Machine & AI Discovery Files */}
          <section className="rg-glass-panel rounded-3xl p-6 sm:p-8">
            <h2 className="text-xl font-extrabold text-[#16283f] mb-2 flex items-center gap-2">
              <Bot className="w-5 h-5 text-[#a37e28]" />
              ملفات الفهرسة لعناكب البحث وأدوات الذكاء الاصطناعي
            </h2>
            <p className="text-sm text-[#6d7686] mb-5">
              روابط مباشرة للنسخ الديناميكية المحدّثة لحظياً من قاعدة البيانات:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {crawlerLinks.map((item) => {
                const Icon = item.icon;
                return (
                  <a
                    key={item.href}
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 px-4 py-3.5 rounded-2xl bg-white/85 hover:bg-white border border-[#c39a3b]/35 hover:border-[#c39a3b] text-xs sm:text-sm font-bold text-[#16283f] hover:text-[#a37e28] transition-all"
                  >
                    <Icon className="w-4 h-4 text-[#a37e28] shrink-0" />
                    <span className="truncate">{item.name}</span>
                  </a>
                );
              })}
            </div>
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
