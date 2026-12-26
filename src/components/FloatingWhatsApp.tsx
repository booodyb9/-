import React from 'react';
import { Phone } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { useContent } from '../contexts/ContentContext';
import { useLanguage } from '../contexts/LanguageContext';
import { getSiteSettings, normalizePhoneForHref, normalizeWhatsAppNumber } from '../lib/settings';

export default function FloatingWhatsApp() {
  const location = useLocation();
  const { language } = useLanguage();
  const isAr = language === 'ar';
  const { contents } = useContent();
  const settings = getSiteSettings(contents);
  const phone = normalizePhoneForHref(settings.phoneNumber || '0510233706');
  const whatsapp = normalizeWhatsAppNumber(settings.whatsappNumber || settings.phoneNumber || '966510233706');

  if (location.pathname.startsWith('/dashboard') || location.pathname.startsWith('/admin')) return null;

  const waUrl = `https://wa.me/${whatsapp}?text=${encodeURIComponent(
    isAr ? 'السلام عليكم، أود الاستفسار وطلب عرض سعر من زجاج الرياض.' : 'Hello Riyadh Glass, I would like to request a quote.'
  )}`;

  return (
    <div
      className="fixed bottom-[88px] sm:bottom-24 left-4 sm:left-6 z-[990] flex flex-col items-start gap-3"
      aria-label={isAr ? 'أزرار التواصل السريع' : 'Quick Contact Buttons'}
    >
      {phone && (
        <a
          href={`tel:${phone}`}
          aria-label={isAr ? 'الاتصال الهاتفي بشركة زجاج الرياض' : 'Call Riyadh Glass'}
          title={isAr ? 'اتصال مباشر' : 'Call Now'}
          className="group relative flex items-center gap-2"
        >
          <span className="w-12 h-12 rounded-full rg-gold-btn ring-2 ring-white/80 flex items-center justify-center shadow-[0_10px_24px_-6px_rgba(140,109,46,0.45)] transition-transform duration-200 group-hover:scale-105">
            <Phone className="w-5 h-5 text-[#2B2414]" strokeWidth={2} />
          </span>
          <span className="hidden sm:inline-flex items-center px-3 py-1 rounded-full bg-white/88 backdrop-blur-md border border-[#C5A059]/35 text-xs font-bold text-[#1A1D24] shadow-sm opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all pointer-events-none whitespace-nowrap">
            {isAr ? 'اتصال مباشر' : 'Call Now'}
          </span>
        </a>
      )}

      {whatsapp && (
        <a
          href={waUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={isAr ? 'التواصل عبر واتساب مع زجاج الرياض' : 'Chat on WhatsApp'}
          title={isAr ? 'واتساب' : 'WhatsApp'}
          className="group relative flex items-center gap-2"
        >
          <span className="relative w-12 h-12 rounded-full bg-[#25D366] text-white ring-2 ring-white/85 flex items-center justify-center shadow-[0_10px_24px_-6px_rgba(37,211,102,0.5)] transition-transform duration-200 group-hover:scale-105">
            <svg viewBox="0 0 24 24" className="w-6 h-6 fill-current" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 00-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
            </svg>
          </span>
          <span className="hidden sm:inline-flex items-center px-3 py-1 rounded-full bg-white/88 backdrop-blur-md border border-[#25D366]/35 text-xs font-bold text-[#1A1D24] shadow-sm opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all pointer-events-none whitespace-nowrap">
            {isAr ? 'واتساب سريع' : 'WhatsApp'}
          </span>
        </a>
      )}
    </div>
  );
}
