import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../contexts/LanguageContext';
import { useContent } from '../contexts/ContentContext';
import { getSiteSettings } from '../lib/settings';

export default function Footer() {
  const { language } = useLanguage();
  const { contents, getContent } = useContent();
  const settings = getSiteSettings(contents);
  const footerContent = getContent('footer_content');
  const isAr = language === 'ar';

  const phoneDisplay = settings.phoneNumber || '0510233706';
  const phoneHref = `tel:${String(phoneDisplay).replace(/\s+/g, '')}`;
  const emailDisplay = settings.email || 'glassalriyad.ksa@gmail.com';
  const addressDisplay = settings.address || (isAr ? 'الرياض، المملكة العربية السعودية' : 'Riyadh, Saudi Arabia');

  return (
    <footer id="footer" className="bg-[#1A1D24] text-[#E6DFD2] pt-12 pb-24 relative overflow-hidden border-t border-[#C5A059]/30">
      <div className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[520px] h-[180px] rounded-full bg-[#D4AF37]/8 blur-3xl" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-[#C5A059]/20">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 flex items-center justify-center">
                <svg viewBox="0 0 48 48" className="w-10 h-10" aria-hidden="true">
                  <polygon
                    points="24,3 42,13.5 42,34.5 24,45 6,34.5 6,13.5"
                    fill="rgba(212,175,55,0.08)"
                    stroke="#D4AF37"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                  />
                  <polygon
                    points="24,10 35,16.5 35,31.5 24,38 13,31.5 13,16.5"
                    fill="none"
                    stroke="#E8CF8A"
                    strokeWidth="1.2"
                    opacity="0.7"
                    strokeLinejoin="round"
                  />
                  <path d="M24 10 V38 M13 16.5 L35 31.5 M35 16.5 L13 31.5" stroke="#D4AF37" strokeWidth="1" opacity="0.6" />
                </svg>
              </div>
              <span className="text-xl font-extrabold text-[#E8CF8A]">
                {settings.companyName || (isAr ? 'زجاج الرياض' : 'Riyadh Glass')}
              </span>
            </div>

            {footerContent?.body ? (
              <div
                className="text-sm text-[#D9D2C3]/85 leading-relaxed prose prose-sm prose-invert"
                dangerouslySetInnerHTML={{ __html: footerContent.body }}
              />
            ) : (
              <p className="text-sm text-[#D9D2C3]/80 leading-relaxed">
                {isAr
                  ? 'شركتك الموثوقة لجميع أعمال وتوريدات الزجاج المعماري والسيكوريت في مدينة الرياض. جودة عالمية وتنفيذ احترافي منذ 2009.'
                  : 'Your trusted company for architectural glass works and supplies in Riyadh. Global quality and professional execution since 2009.'}
              </p>
            )}
          </div>

          <div>
            <h3 className="text-xs font-bold tracking-widest uppercase text-[#E8CF8A] mb-4">
              {isAr ? 'خدماتنا' : 'SERVICES'}
            </h3>
            <ul className="space-y-2.5 text-sm text-[#D9D2C3]/80">
              <li><Link className="hover:text-[#E8CF8A] transition-colors" to="/services/واجهات-زجاجية">{isAr ? 'واجهات زجاجية' : 'Glass Facades'}</Link></li>
              <li><Link className="hover:text-[#E8CF8A] transition-colors" to="/services/درابزين-وشورات">{isAr ? 'درابزين وشورات' : 'Railings & Showers'}</Link></li>
              <li><Link className="hover:text-[#E8CF8A] transition-colors" to="/services/زجاج-سيكوريت">{isAr ? 'زجاج سيكوريت' : 'Tempered Glass'}</Link></li>
              <li><Link className="hover:text-[#E8CF8A] transition-colors" to="/services/تصاميم-خاصة">{isAr ? 'تصاميم خاصة' : 'Bespoke Glass Art'}</Link></li>
              <li><Link className="hover:text-[#E8CF8A] transition-colors" to="/services/القواطع-الزجاجية">{isAr ? 'القواطع المكتبية' : 'Office Partitions'}</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold tracking-widest uppercase text-[#E8CF8A] mb-4">
              {isAr ? 'روابط سريعة' : 'COMPANY'}
            </h3>
            <ul className="space-y-2.5 text-sm text-[#D9D2C3]/80">
              <li><Link className="hover:text-[#E8CF8A] transition-colors" to="/about">{isAr ? 'من نحن' : 'About Us'}</Link></li>
              <li><Link className="hover:text-[#E8CF8A] transition-colors" to="/portfolio">{isAr ? 'معرض الأعمال' : 'Portfolio'}</Link></li>
              <li><Link className="hover:text-[#E8CF8A] transition-colors" to="/testimonials">{isAr ? 'آراء العملاء' : 'Testimonials'}</Link></li>
              <li><Link className="hover:text-[#E8CF8A] transition-colors" to="/blog">{isAr ? 'المدونة' : 'Blog'}</Link></li>
              <li><Link className="hover:text-[#E8CF8A] transition-colors" to="/faq">{isAr ? 'الأسئلة الشائعة' : 'FAQ'}</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold tracking-widest uppercase text-[#E8CF8A] mb-4">
              {isAr ? 'تواصل معنا' : 'CONTACT'}
            </h3>
            <ul className="space-y-2.5 text-sm text-[#D9D2C3]/80">
              <li><a className="hover:text-[#E8CF8A] transition-colors tabular-nums" href={phoneHref} dir="ltr">{phoneDisplay}</a></li>
              <li><a className="hover:text-[#E8CF8A] transition-colors" href={`mailto:${emailDisplay}`}>{emailDisplay}</a></li>
              <li><Link className="hover:text-[#E8CF8A] transition-colors" to="/contact">{addressDisplay}</Link></li>
              <li><Link className="hover:text-[#E8CF8A] transition-colors" to="/privacy-policy">{isAr ? 'سياسة الخصوصية' : 'Privacy Policy'}</Link></li>
              <li><Link className="hover:text-[#E8CF8A] transition-colors" to="/terms">{isAr ? 'الشروط والأحكام' : 'Terms & Conditions'}</Link></li>
            </ul>
          </div>
        </div>

        <div className="pt-7 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs sm:text-sm text-[#C7BFAE]/80">
          <span>
            {isAr ? '© 2026 شركة زجاج الرياض. جميع الحقوق محفوظة.' : '© 2026 Riyadh Glass. All rights reserved.'}
          </span>
          <div className="flex flex-wrap items-center gap-5">
            <Link className="hover:text-[#E8CF8A] transition-colors" to="/privacy-policy">{isAr ? 'سياسة الخصوصية' : 'Privacy Policy'}</Link>
            <Link className="hover:text-[#E8CF8A] transition-colors" to="/terms">{isAr ? 'الشروط والأحكام' : 'Terms'}</Link>
            <Link className="hover:text-[#E8CF8A] transition-colors" to="/sitemap">{isAr ? 'خريطة الموقع' : 'Sitemap'}</Link>
            <Link className="text-[#E8CF8A] font-bold hover:text-white transition-colors" to="/dashboard">{isAr ? 'لوحة التحكم' : 'CMS'}</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
