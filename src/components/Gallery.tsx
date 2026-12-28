import { Link } from 'react-router-dom';
import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Search, ChevronRight, ChevronLeft, MapPin, Briefcase, ArrowLeft, ArrowRight } from 'lucide-react';
import { useContent } from '../contexts/ContentContext';
import { useLanguage } from '../contexts/LanguageContext';
import { optimizeImageUrl, imageSrcSet } from '../lib/imageUrl';
import { PortfolioProject } from '../pages/dashboard/types';
import { DEFAULT_PORTFOLIO_CATALOG, mergePortfolioList } from '../data/seoCatalog';
import {
  qasrHittinImg,
  serviceFacadesImg,
  serviceRailingsImg,
  serviceTemperedImg,
  localImageSrcSet,
} from '../lib/localImages';

type DisplayProject = PortfolioProject & { image?: string };

const defaultProjects: PortfolioProject[] = DEFAULT_PORTFOLIO_CATALOG as unknown as PortfolioProject[];

const PortfolioCard: React.FC<{
  project: DisplayProject;
  index: number;
  onOpen: () => void;
  className?: string;
  fallbackSrc: string;
  isAr: boolean;
}> = ({
  project,
  index,
  onOpen,
  className = '',
  fallbackSrc,
  isAr,
}) => {
  const [imgSrc, setImgSrc] = useState<string>(project.coverImage || project.image || fallbackSrc);

  useEffect(() => {
    setImgSrc(project.coverImage || project.image || fallbackSrc);
  }, [project.coverImage, project.image, fallbackSrc]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.5, delay: (index % 4) * 0.08 }}
      onClick={onOpen}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpen();
        }
      }}
      className={`group relative rg-palace-card rounded-3xl overflow-hidden cursor-pointer border border-[#c39a3b]/45 bg-white/60 shadow-[0_14px_34px_-18px_rgba(68,53,24,0.22)] hover:shadow-[0_22px_44px_-16px_rgba(140,109,46,0.28)] hover:border-[#c39a3b]/80 transition-all duration-500 ${className}`}
    >
      <img width={1200} height={800}
        loading="lazy"
        decoding="async"
        src={optimizeImageUrl(imgSrc, 480)}
        srcSet={imageSrcSet(imgSrc, [320, 480, 640]) || localImageSrcSet(imgSrc)}
        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 400px"
        onError={() => {
          if (imgSrc !== fallbackSrc) setImgSrc(fallbackSrc);
        }}
        alt={project.imageAlt || `${project.title || 'مشروع'} - ${project.category || 'زجاج الرياض'} في الرياض`}
        title={project.imageTitle || project.title || (isAr ? 'مشروع زجاج الرياض' : 'Riyadh Glass project')}
        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
      />
      <div className="rg-glass-caption absolute inset-x-0 bottom-0 px-5 py-3.5 text-start transition-colors duration-300 group-hover:bg-white/80">
        <h3 className="text-base sm:text-lg font-bold text-[#16283f] leading-tight">
          {project.title}
        </h3>
        <p className="text-xs sm:text-sm font-medium text-[#6d7686] mt-0.5">
          {project.category}
        </p>
      </div>
    </motion.div>
  );
};

export default function Gallery({ limit, featuredOnly }: { limit?: number; featuredOnly?: boolean }) {
  const { language } = useLanguage();
  const isAr = language === 'ar';
  const allLabel = isAr ? 'الكل' : 'All';
  const [activeCategory, setActiveCategory] = useState(allLabel);
  const [searchQuery, setSearchQuery] = useState('');
  const [projects, setProjects] = useState<DisplayProject[]>([]);
  const [totalProjects, setTotalProjects] = useState(0);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const { getContent } = useContent();
  const portfolioContent = getContent('premium_portfolio_projects');
  const galleryItemsContent = getContent('gallery_items');
  const mediaMetaContent = getContent('media_meta');

  useEffect(() => {
    setActiveCategory(allLabel);
  }, [allLabel]);

  useEffect(() => {
    let baseProjects: any[] = defaultProjects;

    if (portfolioContent?.body) {
      try {
        const parsed = JSON.parse(portfolioContent.body);
        if (Array.isArray(parsed) && parsed.length > 0) {
          baseProjects = mergePortfolioList(parsed);
        }
      } catch (e) {
        console.error('Failed to parse portfolio projects', e);
      }
    }

    // Panel gallery_items are extra editable gallery cards shown alongside
    // projects; media_meta alt/title/description from the media library
    // fill any project image that has none.
    try {
      const extras = JSON.parse(galleryItemsContent?.body || '[]');
      if (Array.isArray(extras)) {
        const extraCards = extras
          .filter((g: any) => g && g.image && !g.isHidden)
          .map((g: any, i: number) => ({
            id: g.id || `gallery-item-${i}`,
            title: g.title || 'عمل زجاجي بالرياض',
            category: g.category || 'معرض الأعمال',
            description: g.description || '',
            coverImage: g.image,
            image: g.image,
            imageAlt: g.imageAlt || g.title || '',
            imageTitle: g.imageTitle || g.title || '',
            imageDescription: g.imageDescription || g.description || '',
            order: typeof g.order === 'number' ? g.order : -100 + i,
          }));
        baseProjects = [...extraCards, ...baseProjects];
      }
    } catch {}
    try {
      const meta = JSON.parse(mediaMetaContent?.body || '{}');
      if (meta && typeof meta === 'object') {
        baseProjects = baseProjects.map((p: any) => {
          const m = meta[p.coverImage] || meta[p.image];
          if (!m) return p;
          return {
            ...p,
            imageAlt: p.imageAlt || m.alt || p.title,
            imageTitle: p.imageTitle || m.title || p.title,
            imageDescription: p.imageDescription || m.description || p.description,
          };
        });
      }
    } catch {}

    let validProjects = baseProjects.filter((p) => !p.isHidden);
    validProjects.sort((a, b) => (a.order || 0) - (b.order || 0));

    if (featuredOnly) {
      validProjects = validProjects.filter((p) => p.isFeatured !== false);
    }
    setTotalProjects(validProjects.length);

    if (limit) {
      validProjects = validProjects.slice(0, limit);
    }
    setProjects(validProjects);
  }, [portfolioContent, galleryItemsContent, mediaMetaContent, limit, featuredOnly]);

  const categories = useMemo(() => {
    const cats = new Set(projects.map((p) => p.category).filter(Boolean));
    return [allLabel, ...Array.from(cats)];
  }, [projects, allLabel]);

  const filteredProjects = useMemo(() => {
    let result =
      activeCategory === allLabel ? projects : projects.filter((p) => p.category === activeCategory);

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      result = result.filter(
        (p) =>
          p.title?.toLowerCase().includes(query) ||
          p.description?.toLowerCase().includes(query) ||
          p.location?.toLowerCase().includes(query) ||
          p.serviceType?.toLowerCase().includes(query)
      );
    }
    return result;
  }, [projects, activeCategory, searchQuery, allLabel]);

  useEffect(() => {
    if (lightboxIndex !== null) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'auto';
    }
    return () => {
      document.body.style.overflow = 'auto';
    };
  }, [lightboxIndex]);

  const handleNext = () => {
    if (lightboxIndex !== null && lightboxIndex < filteredProjects.length - 1) {
      setLightboxIndex(lightboxIndex + 1);
    }
  };

  const handlePrev = () => {
    if (lightboxIndex !== null && lightboxIndex > 0) {
      setLightboxIndex(lightboxIndex - 1);
    }
  };

  const currentLightboxProject = lightboxIndex !== null ? filteredProjects[lightboxIndex] : null;
  const ArrowIcon = isAr ? ArrowLeft : ArrowRight;

  // Use exact asymmetric 3-column bento layout on homepage when at least 4 projects exist
  const isBentoMode = Boolean(limit || featuredOnly) && filteredProjects.length >= 4;
  const fallbacks = [qasrHittinImg, serviceFacadesImg, serviceRailingsImg, serviceTemperedImg];

  return (
    <section id="gallery" className="py-10 sm:py-12 relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.55 }}
          className="text-center max-w-2xl mx-auto mb-7 sm:mb-9"
        >
          <h2 className="text-3xl sm:text-4xl font-extrabold text-[#16283f] tracking-tight mb-2">
            {isAr ? 'معرض الأعمال' : 'Portfolio'}
          </h2>
          <p className="text-sm sm:text-base font-medium text-[#a37e28]">
            {isAr ? 'مشاريعنا المميزة في الرياض' : 'Our featured projects across Riyadh'}
          </p>
        </motion.div>

        {!limit && (
          <div className="max-w-md mx-auto mb-7 relative">
            <input
              type="text"
              placeholder={isAr ? 'ابحث في المشاريع...' : 'Search projects...'}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="input pe-11 bg-white/70 border-[#c39a3b]/35 focus:border-[#c39a3b]"
              dir={isAr ? 'rtl' : 'ltr'}
            />
            <Search
              className="w-4 h-4 text-[#a37e28] absolute top-1/2 -translate-y-1/2 pointer-events-none"
              style={{ insetInlineEnd: '14px' }}
            />
          </div>
        )}

        {!limit && categories.length > 1 && (
          <div className="flex flex-wrap items-center justify-center gap-2 mb-10" role="tablist">
            {categories.map((category) => (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={activeCategory === category}
                onClick={() => setActiveCategory(category)}
                className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all border ${
                  activeCategory === category
                    ? 'rg-gold-btn border-transparent'
                    : 'bg-white/60 text-[#6d7686] border-[#c39a3b]/30 hover:border-[#c39a3b]/70 hover:text-[#16283f]'
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        )}

        {isBentoMode ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* Right Column (in RTL): Tall Card — قصر حطين */}
            <PortfolioCard
              project={filteredProjects[0]}
              index={0}
              onOpen={() => setLightboxIndex(0)}
              fallbackSrc={fallbacks[0]}
              isAr={isAr}
              className="min-h-[300px] md:min-h-[410px] h-full"
            />

            {/* Middle Column: Tall Card — برج السليمانية */}
            <PortfolioCard
              project={filteredProjects[1]}
              index={1}
              onOpen={() => setLightboxIndex(1)}
              fallbackSrc={fallbacks[1]}
              isAr={isAr}
              className="min-h-[300px] md:min-h-[410px] h-full"
            />

            {/* Left Column (in RTL): Two Stacked Cards — فيلا النخيل & مركز الأعمال */}
            <div className="flex flex-col gap-5 h-full">
              <PortfolioCard
                project={filteredProjects[2]}
                index={2}
                onOpen={() => setLightboxIndex(2)}
                fallbackSrc={fallbacks[2]}
                isAr={isAr}
                className="flex-1 min-h-[195px]"
              />
              <PortfolioCard
                project={filteredProjects[3]}
                index={3}
                onOpen={() => setLightboxIndex(3)}
                fallbackSrc={fallbacks[3]}
                isAr={isAr}
                className="flex-1 min-h-[195px]"
              />
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredProjects.map((project, index) => (
              <PortfolioCard
                key={`${project.id || 'proj'}-${index}`}
                project={project}
                index={index}
                onOpen={() => setLightboxIndex(index)}
                fallbackSrc={fallbacks[index % fallbacks.length]}
                isAr={isAr}
                className="aspect-[4/3] min-h-[260px]"
              />
            ))}
          </div>
        )}

        {!limit && filteredProjects.length === 0 && (
          <div className="rg-glass-panel rounded-2xl text-center py-16 px-6 text-[#6d7686] mt-6">
            {isAr ? 'لا توجد مشاريع في هذا التصنيف حالياً.' : 'No projects found in this category.'}
          </div>
        )}

        {limit && totalProjects > limit && (
          <div className="text-center mt-10">
            <Link to="/portfolio" className="rg-gold-btn inline-flex items-center gap-2 px-7 py-3 rounded-full text-sm font-bold">
              {isAr ? 'عرض جميع المشاريع' : 'View All Projects'}
              <ArrowIcon className="w-4 h-4" />
            </Link>
          </div>
        )}
      </div>

      {/* Fullscreen Lightbox */}
      <AnimatePresence>
        {lightboxIndex !== null && currentLightboxProject && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[1050] flex items-center justify-center bg-[#16283f]/88 backdrop-blur-md p-4"
            onKeyDown={(e) => {
              if (e.key === 'Escape') setLightboxIndex(null);
              if (e.key === 'ArrowRight') handlePrev();
              if (e.key === 'ArrowLeft') handleNext();
            }}
            onClick={(e) => {
              if (e.target === e.currentTarget) setLightboxIndex(null);
            }}
            tabIndex={0}
          >
            <button
              aria-label="Close Lightbox"
              onClick={() => setLightboxIndex(null)}
              className="absolute top-6 right-6 z-[110] bg-white/10 hover:bg-[#c39a3b]/30 border border-[#c39a3b]/40 text-white p-3 rounded-full transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            {lightboxIndex > 0 && (
              <button
                aria-label="Previous"
                onClick={handlePrev}
                className="absolute left-5 top-1/2 -translate-y-1/2 z-[110] bg-white/10 hover:bg-[#c39a3b]/30 border border-[#c39a3b]/40 text-white p-3 rounded-full transition-colors"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
            )}

            {lightboxIndex < filteredProjects.length - 1 && (
              <button
                aria-label="Next"
                onClick={handleNext}
                className="absolute right-5 top-1/2 -translate-y-1/2 z-[110] bg-white/10 hover:bg-[#c39a3b]/30 border border-[#c39a3b]/40 text-white p-3 rounded-full transition-colors"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            )}

            <div className="max-w-5xl w-full flex flex-col md:flex-row gap-6 items-center justify-center py-10">
              <motion.div
                key={currentLightboxProject.id}
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.25 }}
                className="w-full md:w-2/3 max-h-[75vh] flex items-center justify-center"
              >
                <img width={1200} height={800}
                  loading="lazy"
                  decoding="async"
                  src={currentLightboxProject.coverImage || currentLightboxProject.image || fallbacks[lightboxIndex % fallbacks.length]}
                  alt={currentLightboxProject.imageAlt || `${currentLightboxProject.title || 'مشروع'} - زجاج الرياض`}
                  title={currentLightboxProject.imageTitle || currentLightboxProject.title}
                  className="max-w-full max-h-[75vh] object-contain shadow-2xl rounded-2xl border border-[#c39a3b]/35"
                />
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="w-full md:w-1/3 bg-[#faf5ec] border border-[#c39a3b]/40 rounded-2xl p-6 text-[#16283f] shadow-2xl space-y-4"
              >
                <div>
                  <span className="inline-block text-xs font-bold text-[#a37e28] bg-[#f3e7cd] border border-[#c39a3b]/30 px-3 py-1 rounded-full mb-3">
                    {currentLightboxProject.category}
                  </span>
                  <h3 className="text-2xl font-bold mb-2">{currentLightboxProject.title}</h3>
                  <p className="text-[#6d7686] text-sm leading-relaxed">{currentLightboxProject.description}</p>
                </div>

                {(currentLightboxProject.location || currentLightboxProject.serviceType) && (
                  <div className="space-y-2 pt-3 border-t border-[#c39a3b]/25 text-sm">
                    {currentLightboxProject.location && (
                      <div className="flex items-center gap-2 text-[#16283f]">
                        <MapPin className="w-4 h-4 text-[#a37e28]" />
                        <span>{currentLightboxProject.location}</span>
                      </div>
                    )}
                    {currentLightboxProject.serviceType && (
                      <div className="flex items-center gap-2 text-[#16283f]">
                        <Briefcase className="w-4 h-4 text-[#a37e28]" />
                        <span>{currentLightboxProject.serviceType}</span>
                      </div>
                    )}
                  </div>
                )}

                <Link
                  to={`/portfolio/${encodeURIComponent(currentLightboxProject.slug || currentLightboxProject.id)}`}
                  className="rg-gold-btn w-full inline-flex items-center justify-center gap-2 py-3 rounded-full text-sm font-bold"
                  onClick={() => setLightboxIndex(null)}
                >
                  {isAr ? 'التفاصيل الكاملة للمشروع' : 'Full Project Details'}
                  <ArrowIcon className="w-4 h-4" />
                </Link>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
