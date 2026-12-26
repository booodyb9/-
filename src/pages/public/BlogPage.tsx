import React, { useMemo } from 'react';
import SEO from '../../components/SEO';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import SectionCTA from '../../components/SectionCTA';
import Blog from '../../components/Blog';
import { useContent } from '../../contexts/ContentContext';
import { getSiteSettings } from '../../lib/settings';
import { SITE_URL, mergeBlogList, normalizeSlug } from '../../data/seoCatalog';

export default function BlogPage() {
  const { getContent, contents } = useContent();
  const settings = getSiteSettings(contents);
  const baseUrl = String(settings.siteUrl || SITE_URL).replace(/\/$/, '');

  const cmsPosts = useMemo(() => {
    const raw = getContent('blog_items')?.body;
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }, [getContent]);

  const posts = useMemo(() => mergeBlogList(cmsPosts), [cmsPosts]);

  const structuredData = {
    '@type': 'Blog',
    name: 'مدونة وأدلة زجاج الرياض',
    description:
      'أدلة متخصصة في أسعار وسماكات الزجاج السيكوريت، تركيب كبائن الشاور، الأبواب الزجاجية، قواطع المكاتب، والواجهات الذكية بالرياض.',
    url: `${baseUrl}/blog`,
    blogPost: posts.map((post: any) => ({
      '@type': 'BlogPosting',
      headline: post.title,
      description: post.excerpt,
      datePublished: post.date,
      image: post.image,
      url: `${baseUrl}/blog/${encodeURIComponent(post.slug || normalizeSlug(post.title))}`,
    })),
  };

  return (
    <>
      <SEO
        title="مدونة زجاج الرياض | أدلة الأسعار والسماكات والتركيب"
        description="اقرأ أدلة زجاج الرياض الشاملة حول أسعار وسماكات الزجاج السيكوريت، طريقة التركيب، أنواع واستخدامات الزجاج، كبائن الشاور، الأبواب الزجاجية وقواطع المكاتب."
        keywords="مدونة زجاج الرياض, اسعار الزجاج السيكوريت, سماكات الزجاج, طريقة تركيب الزجاج السيكوريت, مقال عن كبائن الشاور, مقال عن المكاتب الزجاجية, انواع الزجاج"
        structuredData={structuredData}
      />
      <Navbar />
      <main className="bg-gradient-to-b from-[#FBF9F5] via-[#F7F3EC] to-[#EFE9DE]">
        <header className="pt-32 pb-8 text-center px-4">
          <div className="max-w-4xl mx-auto">
            <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/75 border border-[#C5A059]/40 text-[#8C6D2E] text-xs font-bold mb-4">
              أدلة معرفية وقوائم أسعار ومواصفات
            </span>
            <h1 className="text-4xl md:text-5xl font-extrabold text-[#1A1D24] mb-4">
              المدونة والأدلة التقنية
            </h1>
            <p
              data-ai-summary="true"
              className="text-base sm:text-lg text-[#524E46] max-w-2xl mx-auto leading-relaxed"
            >
              كل ما تحتاجه لاختيار الزجاج المناسب لمشروعك في الرياض: قوائم أسعار، جداول سماكات واستخدامات، وأدلة عملية للشاورات والأبواب والمكاتب والسيكوريت.
            </p>
          </div>
        </header>

        <Blog />
        <div className="py-12 border-t border-[#C5A059]/20">
          <SectionCTA />
        </div>
      </main>
      <Footer />
    </>
  );
}
