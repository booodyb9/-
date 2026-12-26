import { Link } from 'react-router-dom';
import LazyImage from './LazyImage';
import { useMemo } from 'react';
import { motion } from 'motion/react';
import { Calendar, ArrowLeft } from 'lucide-react';
import { useContent } from '../contexts/ContentContext';
import { useLanguage } from '../contexts/LanguageContext';
import { DEFAULT_BLOG_CATALOG, mergeBlogList, normalizeSlug } from '../data/seoCatalog';

export default function Blog() {
  const { language } = useLanguage();
  const isAr = language === 'ar';
  const { getContent } = useContent();
  const introContent = getContent('blog_intro');
  const itemsContent = getContent('blog_items');

  const blogPosts = useMemo(() => {
    if (itemsContent?.body) {
      try {
        const parsed = JSON.parse(itemsContent.body);
        if (Array.isArray(parsed) && parsed.length > 0) return mergeBlogList(parsed);
      } catch (e) {
        console.error('Failed to parse blog items', e);
      }
    }
    return DEFAULT_BLOG_CATALOG;
  }, [itemsContent]);

  return (
    <section id="blog" className="py-11 sm:py-14 relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center max-w-3xl mx-auto mb-8"
        >
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/60 border border-[#C5A059]/40 text-[#8C6D2E] text-xs font-bold tracking-widest uppercase mb-4">
            <span className="w-1.5 h-1.5 rounded-full bg-[#C5A059]" />
            {isAr ? 'المدونة والمعرفة' : 'Blog & Knowledge'}
          </span>
          <h3 className="text-3xl md:text-4xl font-extrabold text-[#1A1D24] leading-tight mb-4 tracking-tight">
            {isAr ? 'أحدث المقالات والنصائح' : 'Latest Articles & Tips'}
          </h3>

          {introContent?.body ? (
            <div className="prose prose-lg mx-auto text-[#524E46] mb-6" dangerouslySetInnerHTML={{ __html: introContent.body }} />
          ) : (
            <p className="text-[#524E46] leading-relaxed text-base sm:text-lg mb-6">
              {isAr
                ? 'اكتشف أحدث اتجاهات صناعة الزجاج، واقرأ أدلة تقنية تساعدك في اتخاذ قرارات أفضل لمشروعك.'
                : 'Discover the latest architectural glass trends and technical guides for smarter project decisions.'}
            </p>
          )}
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {blogPosts.map((post, index) => (
            <motion.article
              key={index}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: index * 0.08 }}
              className="rg-glass-card rounded-3xl overflow-hidden group flex flex-col p-3"
            >
              <div className="relative h-52 overflow-hidden rounded-2xl rg-gold-frame bg-[#EFE9DE]/60">
                {post.image && typeof post.image === 'string' && post.image.trim() !== '' && (
                  <LazyImage
                    src={post.image}
                    alt={post.imageAlt || `${post.title} - مدونة زجاج الرياض`}
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                )}
                <div className="absolute top-3 right-3 bg-white/85 backdrop-blur-md border border-[#C5A059]/35 shadow-sm text-[#8C6D2E] text-xs font-bold px-3.5 py-1 rounded-full">
                  {post.category}
                </div>
              </div>
              <div className="p-4 pt-5 flex flex-col flex-grow">
                <div className="flex items-center text-[#524E46] text-xs sm:text-sm mb-3 tabular-nums">
                  <Calendar className="h-4 w-4 ml-2 text-[#B59044]" strokeWidth={1.6} />
                  <time>{post.date}</time>
                </div>
                <h4 className="text-lg sm:text-xl font-bold text-[#1A1D24] mb-2.5 line-clamp-2 group-hover:text-[#8C6D2E] transition-colors">
                  {post.title}
                </h4>
                <p className="text-[#524E46] mb-5 line-clamp-3 flex-grow leading-relaxed text-sm">
                  {post.excerpt}
                </p>
                <div className="mt-auto pt-3.5 border-t border-[#C5A059]/20">
                  <Link
                    to={`/blog/${encodeURIComponent(post.slug || normalizeSlug(post.title))}`}
                    className="inline-flex items-center text-[#8C6D2E] font-bold hover:text-[#6E5320] transition-colors text-sm"
                  >
                    {isAr ? 'اقرأ المزيد' : 'Read More'}
                    <ArrowLeft className="h-4 w-4 mr-2 transform group-hover:-translate-x-1 transition-transform" />
                  </Link>
                </div>
              </div>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
