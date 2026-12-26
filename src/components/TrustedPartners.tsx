import { useMemo } from 'react';
import { useContent } from '../contexts/ContentContext';
import { useLanguage } from '../contexts/LanguageContext';

const defaultPartners = [
  { name: 'NEOM', logo: 'https://upload.wikimedia.org/wikipedia/commons/4/41/Neom_logo.svg' },
  { name: 'Al Othaim', logo: 'https://upload.wikimedia.org/wikipedia/commons/0/0d/Al_Othaim_Markets_Logo.svg' },
  { name: 'Qiddiya', logo: 'https://upload.wikimedia.org/wikipedia/ar/5/5a/Qiddiya_Logo.png' },
  { name: 'Sabic', logo: 'https://upload.wikimedia.org/wikipedia/commons/d/df/SABIC_logo.svg' },
];

export default function TrustedPartners() {
  const { language } = useLanguage();
  const isAr = language === 'ar';
  const { getContent } = useContent();
  const partnersContent = getContent('trusted_partners');

  const partners = useMemo(() => {
    if (partnersContent?.body) {
      try {
        const parsed = JSON.parse(partnersContent.body);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.filter((p: any) => p.logo && typeof p.logo === 'string' && p.logo.trim() !== '');
        }
      } catch (e) {
        console.error('Failed to parse trusted partners', e);
      }
    }
    return defaultPartners;
  }, [partnersContent]);

  return (
    <section id="partners" className="py-10 sm:py-12 border-y border-[#C5A059]/20 overflow-hidden relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-7 text-center relative z-10">
        <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/60 border border-[#C5A059]/40 text-[#8C6D2E] text-xs font-bold tracking-widest uppercase mb-4">
          <span className="w-1.5 h-1.5 rounded-full bg-[#C5A059]" />
          {isAr ? 'شركاء النجاح' : 'Trusted Partners'}
        </span>
        <h3 className="text-3xl md:text-4xl font-extrabold text-[#1A1D24] tracking-tight">
          {isAr ? 'نفتخر بالتعاون مع كبرى الشركات' : 'Proud to Partner With Leading Companies'}
        </h3>
      </div>

      <div
        className="relative flex overflow-x-hidden"
        style={{
          maskImage: 'linear-gradient(to right, transparent 0%, black 10%, black 90%, transparent 100%)',
          WebkitMaskImage: 'linear-gradient(to right, transparent 0%, black 10%, black 90%, transparent 100%)',
        }}
      >
        <div className="animate-marquee whitespace-nowrap flex items-center gap-6 py-4">
          {[...partners, ...partners, ...partners].map((partner, index) => (
            <div
              key={index}
              className="rg-glass-card w-44 h-22 rounded-2xl flex items-center justify-center p-5 grayscale opacity-80 hover:grayscale-0 hover:opacity-100 transition-all duration-300"
            >
              <img width={160} height={64} loading="lazy" decoding="async" src={partner.logo} alt={partner.name || 'شريك'} className="max-w-full max-h-full object-contain" />
            </div>
          ))}
        </div>
        <div className="absolute top-0 animate-marquee2 whitespace-nowrap flex items-center gap-6 py-4">
          {[...partners, ...partners, ...partners].map((partner, index) => (
            <div
              key={index}
              className="rg-glass-card w-44 h-22 rounded-2xl flex items-center justify-center p-5 grayscale opacity-80 hover:grayscale-0 hover:opacity-100 transition-all duration-300"
            >
              <img width={160} height={64} loading="lazy" decoding="async" src={partner.logo} alt={partner.name || 'شريك'} className="max-w-full max-h-full object-contain" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
