import React, { useEffect } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { LanguageProvider } from './contexts/LanguageContext';
import { AuthProvider } from './contexts/AuthContext';
import { ContentProvider } from './contexts/ContentContext';
import AmbientBackground from './components/AmbientBackground';
import AnimatedRoutes from './components/AnimatedRoutes';
import ScrollToTop from './components/ScrollToTop';
import FloatingWhatsApp from './components/FloatingWhatsApp';
import FloatingBottomNav from './components/FloatingBottomNav';
import DynamicContactLinks from './components/DynamicContactLinks';
import HomepageSectionController from './components/HomepageSectionController';
import DeferredPublicEnhancements from './components/DeferredPublicEnhancements';
import PageProgressBar from './components/PageProgressBar';
import ErrorBoundary from './components/ErrorBoundary';

export default function App() {
  useEffect(() => {
    const loader = document.getElementById('initial-loader');
    if (loader) {
      requestAnimationFrame(() => {
        loader.style.opacity = '0';
        window.setTimeout(() => loader.remove(), 200);
      });
    }
  }, []);

  return (
    <ErrorBoundary>
      <LanguageProvider>
        <AuthProvider>
          <ContentProvider>
            <div className="min-h-screen text-[#1A1D24] font-sans text-right ltr:text-left relative z-0">
              <AmbientBackground />
              <BrowserRouter>
                <PageProgressBar />
                <ScrollToTop />
                <DynamicContactLinks />
                <HomepageSectionController />
                <AnimatedRoutes />
                <FloatingBottomNav />
                <FloatingWhatsApp />
                <DeferredPublicEnhancements />
              </BrowserRouter>
            </div>
          </ContentProvider>
        </AuthProvider>
      </LanguageProvider>
    </ErrorBoundary>
  );
}
