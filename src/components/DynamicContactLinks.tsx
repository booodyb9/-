import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useContent } from '../contexts/ContentContext';
import { getSiteSettings, normalizePhoneForHref, normalizeWhatsAppNumber } from '../lib/settings';

export default function DynamicContactLinks() {
  const { contents } = useContent();
  const location = useLocation();
  const settings = getSiteSettings(contents);

  useEffect(() => {
    const phone = normalizePhoneForHref(settings.phoneNumber || '0510233706');
    const whatsapp = normalizeWhatsAppNumber(settings.whatsappNumber || settings.phoneNumber || '966510233706');
    if (!phone && !whatsapp) return;

    let frameId = 0;
    const apply = () => {
      frameId = 0;
      const targetTel = phone ? `tel:${phone}` : '';
      if (targetTel) {
        document.querySelectorAll<HTMLAnchorElement>('a[href^="tel:"]').forEach((link) => {
          if (link.getAttribute('href') !== targetTel) {
            link.setAttribute('href', targetTel);
          }
        });
      }

      if (whatsapp) {
        document.querySelectorAll<HTMLAnchorElement>('a[href*="wa.me/"]').forEach((link) => {
          let nextHref = `https://wa.me/${whatsapp}`;
          try {
            const current = new URL(link.href);
            const text = current.searchParams.get('text');
            current.pathname = `/${whatsapp}`;
            if (text) current.searchParams.set('text', text);
            nextHref = current.toString();
          } catch {}
          if (link.href !== nextHref) {
            link.href = nextHref;
          }
        });
      }
    };

    const scheduleApply = () => {
      if (!frameId) frameId = window.requestAnimationFrame(apply);
    };

    scheduleApply();
    const timer = window.setTimeout(scheduleApply, 900);
    return () => {
      if (frameId) window.cancelAnimationFrame(frameId);
      window.clearTimeout(timer);
    };
  }, [settings.phoneNumber, settings.whatsappNumber, location.pathname]);

  return null;
}
