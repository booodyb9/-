import React, { Suspense } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';

import AdminRoute from './AdminRoute';
const Dashboard = React.lazy(() => import('../pages/Dashboard'));
import Home from '../pages/public/Home';
const About = React.lazy(() => import('../pages/public/About'));
const ServicesPage = React.lazy(() => import('../pages/public/ServicesPage'));
const ServiceDetails = React.lazy(() => import('../pages/public/ServiceDetails'));
const Portfolio = React.lazy(() => import('../pages/public/Portfolio'));
const VisibleProjectRoute = React.lazy(() => import('../pages/public/VisibleProjectRoute'));
const BlogPage = React.lazy(() => import('../pages/public/BlogPage'));
const BlogDetails = React.lazy(() => import('../pages/public/BlogDetails'));
const FAQPage = React.lazy(() => import('../pages/public/FAQPage'));
const TestimonialsPage = React.lazy(() => import('../pages/public/TestimonialsPage'));
const ContactPage = React.lazy(() => import('../pages/public/ContactPage'));
const RequestQuote = React.lazy(() => import('../pages/public/RequestQuote'));
const SearchPage = React.lazy(() => import('../pages/public/SearchPage'));
const PrivacyPolicy = React.lazy(() => import('../pages/public/PrivacyPolicy'));
const Terms = React.lazy(() => import('../pages/public/Terms'));
const NotFound = React.lazy(() => import('../pages/public/NotFound'));
const SitemapPage = React.lazy(() => import('../pages/public/SitemapPage'));
const DynamicPage = React.lazy(() => import('../pages/public/DynamicPage'));

const PageWrapper = ({ children }: { children: React.ReactNode }) => (
  <div data-route-wrapper="true">
    {children}
  </div>
);

export default function AnimatedRoutes() {
  const location = useLocation();
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <div className="w-12 h-12 border-4 border-[#c39a3b] border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <React.Fragment key={location.pathname}>
        <Routes location={location}>
          <Route path="/" element={<PageWrapper><Home /></PageWrapper>} />
          <Route path="/about" element={<PageWrapper><About /></PageWrapper>} />
          <Route path="/services" element={<PageWrapper><ServicesPage /></PageWrapper>} />
          <Route path="/services/:slug" element={<PageWrapper><ServiceDetails /></PageWrapper>} />
          <Route path="/portfolio" element={<PageWrapper><Portfolio /></PageWrapper>} />
          <Route path="/portfolio/:slug" element={<PageWrapper><VisibleProjectRoute /></PageWrapper>} />
          <Route path="/blog" element={<PageWrapper><BlogPage /></PageWrapper>} />
          <Route path="/blog/:slug" element={<PageWrapper><BlogDetails /></PageWrapper>} />
          <Route path="/faq" element={<PageWrapper><FAQPage /></PageWrapper>} />
          <Route path="/testimonials" element={<PageWrapper><TestimonialsPage /></PageWrapper>} />
          <Route path="/contact" element={<PageWrapper><ContactPage /></PageWrapper>} />
          <Route path="/request-quote" element={<PageWrapper><RequestQuote /></PageWrapper>} />
          <Route path="/search" element={<PageWrapper><SearchPage /></PageWrapper>} />
          <Route path="/sitemap" element={<PageWrapper><SitemapPage /></PageWrapper>} />
          <Route path="/privacy-policy" element={<PageWrapper><PrivacyPolicy /></PageWrapper>} />
          <Route path="/terms" element={<PageWrapper><Terms /></PageWrapper>} />
          <Route path="/dashboard/*" element={<AdminRoute><Dashboard /></AdminRoute>} />
          <Route path="/admin/*" element={<AdminRoute><Dashboard /></AdminRoute>} />
          <Route path="/cms/*" element={<AdminRoute><Dashboard /></AdminRoute>} />
          <Route path="/:slug" element={<PageWrapper><DynamicPage /></PageWrapper>} />
          <Route path="*" element={<PageWrapper><NotFound /></PageWrapper>} />
        </Routes>
      </React.Fragment>
    </Suspense>
  );
}
