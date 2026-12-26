import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';

export default function PageProgressBar() {
  const [scrollProgress, setScrollProgress] = useState(0);
  const location = useLocation();
  const [isNavigating, setIsNavigating] = useState(false);

  useEffect(() => {
    let rafId = 0;
    const updateProgress = () => {
      rafId = 0;
      const totalHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
      const next = totalHeight > 0 ? Math.min(1, Math.max(0, window.scrollY / totalHeight)) : 0;
      setScrollProgress(next);
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateProgress);
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  useEffect(() => {
    setIsNavigating(true);
    const timeout = window.setTimeout(() => {
      setIsNavigating(false);
    }, 450);
    return () => window.clearTimeout(timeout);
  }, [location.pathname]);

  return (
    <div className="fixed top-0 left-0 right-0 z-[99999] pointer-events-none" dir="ltr">
      <div
        className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#8C6D2E] via-[#D4AF37] to-[#C5A059] origin-left will-change-transform"
        style={{ transform: `scaleX(${scrollProgress})` }}
      />
      <div
        className={`absolute top-0 left-0 right-0 h-1.5 bg-[#D4AF37] origin-left shadow-[0_0_15px_rgba(212,175,55,0.65)] transition-all duration-500 ease-out ${
          isNavigating ? 'opacity-100 scale-x-100' : 'opacity-0 scale-x-0 duration-200'
        }`}
      />
    </div>
  );
}
