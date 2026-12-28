import React, { useState, useEffect, useMemo } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useLanguage } from '../contexts/LanguageContext';
import { useContent } from '../contexts/ContentContext';
import { safeParseJson } from '../lib/safeJson';
import { mergeServicesList, mergePortfolioList, normalizeSlug } from '../data/seoCatalog';
import { Globe, Search, X, ChevronDown, Briefcase, FolderKanban, Map, ArrowLeft, ArrowRight } from 'lucide-react';

export default function Navbar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [openSections, setOpenSections] = useState<{ services: boolean; projects: boolean }>({
    services: true,
    projects: true,
  });
  const location = useLocation();
  const navigate = useNavigate();
  const isHome = location.pathname === '/';

  const { language, toggleLanguage } = useLanguage();
  const isAr = language === 'ar';
  const { getContent } = useContent();

  const allServices = useMemo(() => {
    const raw = getContent('services_items')?.body;
    return mergeServicesList(safeParseJson<any[]>(raw, []));
  }, [getContent]);

  const allProjects = useMemo(() => {
    const raw = getContent('premium_portfolio_projects')?.body;
    return mergePortfolioList(safeParseJson<any[]>(raw, []));
  }, [getContent]);

  const primaryLinks = isAr
    ? [
        { name: 'الرئيسية', id: 'hero', href: '/' },
        { name: 'خدماتنا', id: 'services', href: '/services' },
        { name: 'معرض الأعمال', id: 'gallery', href: '/portfolio' },
        { name: 'تواصل معنا', id: 'contact', href: '/contact' },
      ]
    : [
        { name: 'Home', id: 'hero', href: '/' },
        { name: 'Services', id: 'services', href: '/services' },
        { name: 'Portfolio', id: 'gallery', href: '/portfolio' },
        { name: 'Contact', id: 'contact', href: '/contact' },
      ];

  // Panel-editable navigation (navigation_links section); code links are
  // only the fallback when the panel has not saved its own list.
  const cmsNavLinks = useMemo(() => {
    const raw = safeParseJson<any[]>(getContent('navigation_links')?.body, []);
    if (!Array.isArray(raw)) return null;
    const links = raw
      .filter((l: any) => l && (l.label || l.name) && (l.href || l.url) && !l.isHidden)
      .map((l: any) => ({ name: String(l.label || l.name), href: String(l.href || l.url) }));
    return links.length ? links : null;
  }, [getContent]);

  const drawerExtraLinks = cmsNavLinks || (isAr
    ? [
        { name: 'من نحن', href: '/about' },
        { name: 'المدونة والأدلة', href: '/blog' },
        { name: 'آراء العملاء', href: '/testimonials' },
        { name: 'الأسئلة الشائعة', href: '/faq' },
        { name: 'اطلب عرض سعر', href: '/request-quote' },
        { name: 'خريطة الموقع', href: '/sitemap' },
      ]
    : [
        { name: 'About Us', href: '/about' },
        { name: 'Blog & Guides', href: '/blog' },
        { name: 'Testimonials', href: '/testimonials' },
        { name: 'FAQ', href: '/faq' },
        { name: 'Request Quote', href: '/request-quote' },
        { name: 'Sitemap', href: '/sitemap' },
      ]);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 24);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (!isMenuOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isMenuOpen]);

  const handleLinkClick = (e: React.MouseEvent, link: { id: string; href: string }) => {
    setIsMenuOpen(false);
    if (isHome) {
      e.preventDefault();
      if (link.id === 'hero') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      const el = document.getElementById(link.id);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
    }
    navigate(link.href);
  };

  const ArrowIcon = isAr ? ArrowLeft : ArrowRight;

  return (
    <>
      <header
        className="fixed top-3 sm:top-4 inset-x-3 sm:inset-x-6 z-[1000] transition-all duration-300 pointer-events-none"
        dir={isAr ? 'rtl' : 'ltr'}
      >
        <div
          className={`pointer-events-auto max-w-6xl mx-auto rg-glass-nav rounded-2xl px-4 sm:px-6 h-16 sm:h-[70px] flex items-center justify-between gap-4 transition-all duration-300 ${
            isScrolled ? 'rg-nav-scrolled shadow-[0_14px_36px_-14px_rgba(10,31,61,0.25)]' : ''
          }`}
        >
          {/* Right Zone: Gold Hexagonal Emblem + Brand Name */}
          <Link
            to="/"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="inline-flex items-center gap-2.5 sm:gap-3 shrink-0 group whitespace-nowrap"
          >
            <svg
              viewBox="0 0 40 40"
              className="w-8 h-8 sm:w-9 sm:h-9 shrink-0 transition-transform duration-300 group-hover:scale-105"
              aria-hidden="true"
            >
              <polygon
                points="20,2.5 35,11.2 35,28.8 20,37.5 5,28.8 5,11.2"
                fill="none"
                stroke="#c39a3b"
                strokeWidth="1.6"
              />
              <polygon
                points="20,7.5 30.5,13.6 30.5,26.4 20,32.5 9.5,26.4 9.5,13.6"
                fill="none"
                stroke="#d9b45c"
                strokeWidth="0.9"
                opacity="0.7"
              />
              <path
                d="M20 7.5 V32.5 M9.5 13.6 L30.5 26.4 M30.5 13.6 L9.5 26.4"
                fill="none"
                stroke="#c39a3b"
                strokeWidth="1.1"
                opacity="0.75"
              />
            </svg>
            <span className="text-lg sm:text-[21px] font-extrabold tracking-tight text-[#a37e28] whitespace-nowrap">
              {isAr ? 'زجاج الرياض' : 'Riyadh Glass'}
            </span>
          </Link>

          {/* Center Zone: Dot-separated Clean Links */}
          <nav
            className="hidden lg:flex items-center gap-4 text-[15px] font-semibold text-[#16283f]"
            aria-label={isAr ? 'التنقل الرئيسي' : 'Primary Navigation'}
          >
            {primaryLinks.map((link, idx) => (
              <React.Fragment key={link.id}>
                {idx > 0 && (
                  <span
                    className="w-1 h-1 rounded-full bg-[#c39a3b]/75 shrink-0"
                    aria-hidden="true"
                  />
                )}
                <a
                  href={link.href}
                  onClick={(e) => handleLinkClick(e, link)}
                  className="hover:text-[#9A7A3A] transition-colors whitespace-nowrap shrink-0 py-1"
                >
                  {link.name}
                </a>
              </React.Fragment>
            ))}
          </nav>

          {/* Left Zone: Search Icon + Sidebar Drawer Button */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => navigate('/search')}
              aria-label={isAr ? 'البحث في الموقع' : 'Search site'}
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center text-[#9A7A3A] hover:bg-[#F5EBD2]/60 transition-colors cursor-pointer"
            >
              <Search className="w-[19px] h-[19px]" strokeWidth={1.7} />
            </button>

            <button
              type="button"
              onClick={() => setIsMenuOpen((prev) => !prev)}
              aria-label={
                isMenuOpen
                  ? isAr
                    ? 'إغلاق القائمة الجانبية'
                    : 'Close sidebar menu'
                  : isAr
                  ? 'فتح القائمة الجانبية لكل الخدمات والمشاريع'
                  : 'Open sidebar menu with all services and projects'
              }
              aria-expanded={isMenuOpen}
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex flex-col items-center justify-center gap-1.5 hover:bg-[#F5EBD2]/60 transition-colors cursor-pointer"
            >
              {isMenuOpen ? (
                <X className="w-5 h-5 text-[#9A7A3A]" strokeWidth={1.7} />
              ) : (
                <>
                  <span className="block w-5 h-[1.8px] rounded-full bg-[#a37e28]" />
                  <span className="block w-5 h-[1.8px] rounded-full bg-[#a37e28]" />
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Full Frosted Glass Sidebar Drawer with ALL Services & ALL Projects */}
      {isMenuOpen && (
        <div className="fixed inset-0 z-[1040]" dir={isAr ? 'rtl' : 'ltr'}>
          <button
            type="button"
            aria-label={isAr ? 'إغلاق القائمة' : 'Close menu'}
            onClick={() => setIsMenuOpen(false)}
            className="absolute inset-0 bg-[#16283f]/30 backdrop-blur-xs"
          />
          <aside
            aria-label={isAr ? 'القائمة الجانبية للخدمات والمشاريع' : 'Services and projects sidebar'}
            className={`fixed inset-y-0 ${
              isAr ? 'left-0 border-r' : 'right-0 border-l'
            } w-[88vw] max-w-sm bg-[#faf5ec]/96 backdrop-blur-xl border-[#c39a3b]/35 shadow-2xl flex flex-col`}
          >
            {/* Sidebar Header */}
            <div className="px-5 py-4 border-b border-[#c39a3b]/25 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#c39a3b]" />
                <span className="font-extrabold text-[#16283f] text-base">
                  {isAr ? 'تصفح الخدمات والمشاريع' : 'Browse Services & Projects'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsMenuOpen(false)}
                aria-label={isAr ? 'إغلاق' : 'Close'}
                className="w-8 h-8 rounded-full bg-white/80 border border-[#c39a3b]/30 flex items-center justify-center text-[#6d7686] hover:text-[#16283f] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Directory */}
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
              {/* Primary Navigation */}
              <div className="grid grid-cols-2 gap-2">
                {primaryLinks.map((link) => (
                  <a
                    key={link.id}
                    href={link.href}
                    onClick={(e) => handleLinkClick(e, link)}
                    className="px-3.5 py-2.5 rounded-xl bg-white/70 border border-[#c39a3b]/25 text-sm font-bold text-[#16283f] hover:border-[#c39a3b] hover:text-[#a37e28] text-center transition-colors"
                  >
                    {link.name}
                  </a>
                ))}
              </div>

              {/* All Services Accordion */}
              <div className="rounded-2xl bg-white/65 border border-[#c39a3b]/30 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenSections((s) => ({ ...s, services: !s.services }))}
                  className="w-full px-4 py-3 flex items-center justify-between text-sm font-extrabold text-[#16283f] hover:bg-[#F5EBD2]/40 transition-colors cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">
                    <Briefcase className="w-4 h-4 text-[#a37e28]" />
                    <span>{isAr ? `جميع الخدمات (${allServices.length})` : `All Services (${allServices.length})`}</span>
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#a37e28] transition-transform ${openSections.services ? 'rotate-180' : ''}`}
                  />
                </button>
                {openSections.services && (
                  <nav aria-label={isAr ? 'قائمة جميع الخدمات' : 'All services links'} className="px-2 pb-2 space-y-1">
                    {allServices.map((service: any, idx: number) => {
                      const slug = service.slug || normalizeSlug(service.title);
                      return (
                        <Link
                          key={`${slug}-${idx}`}
                          to={`/services/${encodeURIComponent(slug)}`}
                          onClick={() => setIsMenuOpen(false)}
                          className="flex items-center justify-between px-3 py-2 rounded-xl text-[13px] font-semibold text-[#3d4c63] hover:bg-[#F5EBD2]/70 hover:text-[#a37e28] transition-colors"
                        >
                          <span className="truncate">{service.title}</span>
                          <ArrowIcon className="w-3.5 h-3.5 text-[#c39a3b] shrink-0" />
                        </Link>
                      );
                    })}
                  </nav>
                )}
              </div>

              {/* All Portfolio Projects Accordion */}
              <div className="rounded-2xl bg-white/65 border border-[#c39a3b]/30 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenSections((s) => ({ ...s, projects: !s.projects }))}
                  className="w-full px-4 py-3 flex items-center justify-between text-sm font-extrabold text-[#16283f] hover:bg-[#F5EBD2]/40 transition-colors cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">
                    <FolderKanban className="w-4 h-4 text-[#a37e28]" />
                    <span>{isAr ? `جميع المشاريع (${allProjects.length})` : `All Projects (${allProjects.length})`}</span>
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#a37e28] transition-transform ${openSections.projects ? 'rotate-180' : ''}`}
                  />
                </button>
                {openSections.projects && (
                  <nav aria-label={isAr ? 'قائمة جميع المشاريع' : 'All projects links'} className="px-2 pb-2 space-y-1">
                    {allProjects.map((project: any, idx: number) => {
                      const slug = project.slug || project.id;
                      return (
                        <Link
                          key={`${slug}-${idx}`}
                          to={`/portfolio/${encodeURIComponent(slug)}`}
                          onClick={() => setIsMenuOpen(false)}
                          className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-[13px] font-semibold text-[#3d4c63] hover:bg-[#F5EBD2]/70 hover:text-[#a37e28] transition-colors"
                        >
                          <div className="min-w-0">
                            <span className="block truncate">{project.title}</span>
                            {project.category && (
                              <span className="block text-[11px] text-[#a37e28]/90 truncate">{project.category}</span>
                            )}
                          </div>
                          <ArrowIcon className="w-3.5 h-3.5 text-[#c39a3b] shrink-0" />
                        </Link>
                      );
                    })}
                  </nav>
                )}
              </div>

              {/* Extra Site Links including Dynamic Sitemap */}
              <div className="pt-2 border-t border-[#c39a3b]/25 space-y-1">
                {drawerExtraLinks.map((link) => (
                  <Link
                    key={link.href}
                    to={link.href}
                    onClick={() => setIsMenuOpen(false)}
                    className="flex items-center justify-between px-3.5 py-2 rounded-xl text-sm font-semibold text-[#4F4940] hover:bg-white/75 hover:text-[#16283f] transition-colors"
                  >
                    <span className="inline-flex items-center gap-2">
                      {link.href === '/sitemap' && <Map className="w-4 h-4 text-[#a37e28]" />}
                      <span>{link.name}</span>
                    </span>
                    <ArrowIcon className="w-3.5 h-3.5 text-[#c39a3b]/80" />
                  </Link>
                ))}
              </div>
            </div>

            {/* Sidebar Footer Controls */}
            <div className="px-5 py-4 border-t border-[#c39a3b]/25 bg-[#faf5ec] flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  toggleLanguage();
                  setIsMenuOpen(false);
                }}
                className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border border-[#c39a3b]/40 bg-white/75 hover:bg-white text-[#16283f] text-sm font-semibold transition-colors cursor-pointer"
              >
                <Globe className="w-4 h-4 text-[#a37e28]" />
                <span>{isAr ? 'English' : 'عربي'}</span>
              </button>
              <Link
                to="/contact"
                onClick={() => setIsMenuOpen(false)}
                className="flex-1 text-center py-2.5 px-3 rounded-xl rg-gold-btn text-sm font-bold whitespace-nowrap"
              >
                {isAr ? 'استشارة مجانية' : 'Free Quote'}
              </Link>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
