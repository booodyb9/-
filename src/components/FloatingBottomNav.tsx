import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Home, Shapes, Briefcase, Phone, Search } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

interface NavItem {
  id: string;
  sectionId: string;
  labelAr: string;
  labelEn: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'home', sectionId: 'hero', labelAr: 'الرئيسية', labelEn: 'Home', icon: Home },
  { id: 'services', sectionId: 'services', labelAr: 'الخدمات', labelEn: 'Services', icon: Shapes },
  { id: 'portfolio', sectionId: 'gallery', labelAr: 'الأعمال', labelEn: 'Works', icon: Briefcase },
  { id: 'contact', sectionId: 'contact', labelAr: 'تواصل', labelEn: 'Contact', icon: Phone },
];

export default function FloatingBottomNav() {
  const { language } = useLanguage();
  const isAr = language === 'ar';
  const location = useLocation();
  const navigate = useNavigate();
  const [activeId, setActiveId] = useState('home');

  const isAdminRoute =
    location.pathname.startsWith('/dashboard') ||
    location.pathname.startsWith('/admin') ||
    location.pathname.startsWith('/cms');

  useEffect(() => {
    if (isAdminRoute) return;
    if (location.pathname !== '/') {
      if (location.pathname.startsWith('/services')) setActiveId('services');
      else if (location.pathname.startsWith('/portfolio')) setActiveId('portfolio');
      else if (location.pathname.startsWith('/contact') || location.pathname.startsWith('/quote')) setActiveId('contact');
      else setActiveId('home');
      return;
    }

    const handleScroll = () => {
      const scrollPos = window.scrollY + window.innerHeight * 0.35;
      const ordered = [...NAV_ITEMS].reverse();
      for (const item of ordered) {
        const el = document.getElementById(item.sectionId);
        if (el && el.offsetTop <= scrollPos) {
          setActiveId(item.id);
          return;
        }
      }
      setActiveId('home');
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [location.pathname, isAdminRoute]);

  if (isAdminRoute) return null;

  const handleClick = (item: NavItem) => {
    setActiveId(item.id);
    if (location.pathname === '/') {
      if (item.id === 'home') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      const el = document.getElementById(item.sectionId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
    }
    if (item.id === 'home') navigate('/');
    else if (item.id === 'services') navigate('/services');
    else if (item.id === 'portfolio') navigate('/portfolio');
    else navigate('/contact');
  };

  return (
    <nav
      aria-label={isAr ? 'التنقل السفلي السريع' : 'Quick Bottom Navigation'}
      className="fixed bottom-3 left-1/2 -translate-x-1/2 z-[950] rg-palace-dock rounded-[1.8rem] px-2 py-1.5 flex items-end gap-1 sm:gap-2 max-w-[calc(100vw-1.5rem)]"
      dir={isAr ? 'rtl' : 'ltr'}
    >
      {NAV_ITEMS.map((item, idx) => {
        const Icon = item.icon;
        const isActive = activeId === item.id;
        return (
          <React.Fragment key={item.id}>
          <button
            key={item.id}
            type="button"
            onClick={() => handleClick(item)}
            aria-current={isActive ? 'page' : undefined}
            className={`inline-flex items-center justify-center gap-2 px-3 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-all duration-200 cursor-pointer ${
              isActive
                ? 'bg-[#F5EBD2]/90 border border-[#c39a3b]/45 text-[#8A6B29] shadow-[inset_0_1px_0_rgba(255,255,255,0.85)]'
                : 'text-[#3B3934] border border-transparent hover:text-[#16283f] hover:bg-white/45'
            }`}
          >
            <Icon className="w-4 h-4 shrink-0" strokeWidth={1.6} />
            <span className="hidden xs:inline sm:inline">{isAr ? item.labelAr : item.labelEn}</span>
            <span className="sr-only sm:hidden">{isAr ? item.labelAr : item.labelEn}</span>
          </button>
          {idx === 1 && (
            <button type="button" onClick={() => navigate('/search')} aria-label={isAr ? 'بحث' : 'Search'} className="rg-palace-search shrink-0 -mt-7 mx-1 w-16 h-16 rounded-full flex flex-col items-center justify-center gap-0.5 text-white cursor-pointer">
              <Search className="w-6 h-6" strokeWidth={2} />
              <span className="text-[11px] font-extrabold">{isAr ? 'بحث' : 'Search'}</span>
            </button>
          )}
        </React.Fragment>
        );
      })}
    </nav>
  );
}
