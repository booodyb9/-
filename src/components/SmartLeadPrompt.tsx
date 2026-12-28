import { useEffect, useMemo, useState } from 'react';
import { MessageCircle, X } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { computeLeadScore } from '../lib/leads';
import { useContent } from '../contexts/ContentContext';
import { getSiteSettings, normalizeWhatsAppNumber } from '../lib/settings';

function contextForPath(path: string) {
  if (path.startsWith('/services/')) return { text: 'هل تريد عرض سعر أو مساعدة بخصوص هذه الخدمة؟', source: 'service_page', service: decodeURIComponent(path.split('/').pop() || '') };
  if (path.startsWith('/portfolio/')) return { text: 'أعجبك هذا المشروع؟ يمكننا التواصل معك لتنفيذ حل مشابه.', source: 'project_page', service: 'مشروع مشابه' };
  if (path === '/request-quote') return { text: 'هل تريد أن يتواصل معك الفريق لإكمال عرض السعر؟', source: 'quote_form', service: 'طلب عرض سعر' };
  return { text: 'تحتاج مساعدة في اختيار الحل الزجاجي المناسب؟', source: 'other', service: '' };
}

export default function SmartLeadPrompt() {
  const location = useLocation();
  const { contents } = useContent();
  const settings = getSiteSettings(contents);
  const [visible, setVisible] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const ctx = useMemo(() => contextForPath(location.pathname), [location.pathname]);

  useEffect(() => {
    setVisible(false); setExpanded(false); setDone(false); setError('');
    if (location.pathname.startsWith('/dashboard') || location.pathname.startsWith('/admin')) return;
    const key = `lead_prompt_seen:${location.pathname}`;
    if (sessionStorage.getItem(key)) return;

    let triggered = false;
    const show = () => {
      if (triggered) return;
      triggered = true;
      sessionStorage.setItem(key, '1');
      setVisible(true);
    };
    const timer = window.setTimeout(show, location.pathname === '/' ? 45000 : 30000);
    const onScroll = () => {
      const doc = document.documentElement;
      const max = Math.max(1, doc.scrollHeight - window.innerHeight);
      if (window.scrollY / max > 0.55) show();
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { window.clearTimeout(timer); window.removeEventListener('scroll', onScroll); };
  }, [location.pathname]);

  if (!visible) return null;

  const submit = async (openWhatsApp = false) => {
    if (!phone.trim()) { setError('أدخل رقم الجوال أولاً.'); return; }
    setBusy(true); setError('');
    const { score, temperature } = computeLeadScore({ hasContactDetails: true, requestedQuote: location.pathname === '/request-quote', openedWhatsApp: openWhatsApp, revisitedHighIntentPage: false });
    try {
      const source = openWhatsApp ? 'whatsapp_handoff' : ctx.source;
      const { error: insertError } = await supabase.from('leads').insert({
        name: name.trim() || 'عميل من الموقع',
        phone: phone.trim(),
        service: ctx.service || null,
        source,
        source_context: { path: location.pathname, prompt: ctx.text },
        status: 'new', score, temperature,
        message: `طلب تواصل من الصفحة: ${location.pathname}`
      });
      if (insertError) throw insertError;
      setDone(true);
      if (openWhatsApp) {
        const wa = normalizeWhatsAppNumber(settings.whatsappNumber || settings.phoneNumber || '966510233706');
        if (wa) {
          const anchor = document.createElement('a');
          anchor.href = `https://wa.me/${wa}?text=${encodeURIComponent(`مرحباً، أريد الاستفسار عن ${ctx.service || 'خدمات الزجاج'}. اسمي ${name || 'عميل من الموقع'}.`)}`;
          anchor.target = '_blank';
          anchor.rel = 'noopener noreferrer';
          anchor.click();
        }
      }
    } catch (e) {
      console.error('Lead prompt submit failed:', e);
      setError('تعذر تسجيل الطلب حالياً. يمكنك استخدام زر واتساب المباشر.');
    } finally { setBusy(false); }
  };

  return <div className="fixed bottom-24 left-4 sm:left-20 z-[87] max-w-[calc(100vw-2rem)]" dir="rtl">
    <div className="w-[330px] max-w-full bg-[#faf5ec] border border-[#c39a3b]/35 shadow-2xl rounded-2xl overflow-hidden text-[#16283f]">
      <div className="p-4 flex gap-3 items-start">
        <div className="w-10 h-10 rounded-full bg-[#f3e7cd] border border-[#c39a3b]/40 text-[#a37e28] flex items-center justify-center shrink-0"><MessageCircle className="w-5 h-5" /></div>
        <div className="flex-1 min-w-0">
          <div className="font-bold text-[#16283f] text-sm leading-snug">{ctx.text}</div>
          {!expanded && !done && <button onClick={() => setExpanded(true)} className="text-[#a37e28] hover:text-[#6E5422] font-bold text-sm mt-2 transition-colors">نعم، تواصلوا معي</button>}
        </div>
        <button onClick={() => setVisible(false)} aria-label="إغلاق" className="text-[#6d7686]/70 hover:text-[#16283f] transition-colors"><X className="w-4 h-4" /></button>
      </div>
      {expanded && !done && <div className="border-t border-[#c39a3b]/20 p-4 space-y-2.5 bg-[#F6F2EA]">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="الاسم (اختياري)" className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-white border border-[#c39a3b]/30 text-[#16283f] focus:outline-none focus:ring-2 focus:ring-[#c39a3b]/25 focus:border-[#c39a3b]" />
        <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="رقم الجوال" dir="ltr" className="w-full rounded-xl px-3.5 py-2.5 text-sm text-right bg-white border border-[#c39a3b]/30 text-[#16283f] focus:outline-none focus:ring-2 focus:ring-[#c39a3b]/25 focus:border-[#c39a3b]" />
        {error && <div className="text-xs text-rose-600">{error}</div>}
        <div className="grid grid-cols-2 gap-2">
          <button disabled={busy} onClick={() => submit(false)} className="rg-gold-btn rounded-xl py-2.5 text-sm font-bold disabled:opacity-50 transition-colors">طلب تواصل</button>
          <button disabled={busy} onClick={() => submit(true)} className="bg-[#25D366] hover:bg-[#1fb85a] text-white rounded-xl py-2.5 text-sm font-bold disabled:opacity-50 transition-colors">واتساب</button>
        </div>
        <p className="text-[10px] text-[#6d7686]">بالإرسال أنت تطلب من فريق الشركة التواصل معك بخصوص استفسارك.</p>
      </div>}
      {done && <div className="border-t border-emerald-200 p-4 bg-emerald-50 text-emerald-700 text-sm font-bold">تم تسجيل طلبك بنجاح.</div>}
    </div>
  </div>;
}
