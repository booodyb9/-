import { useState } from 'react';
import { motion } from 'motion/react';
import { MapPin, Phone, Mail, Clock, Send } from 'lucide-react';
import { useContent } from '../contexts/ContentContext';
import { useLanguage } from '../contexts/LanguageContext';
import { supabase } from '../lib/supabase';
import { getSiteSettings, normalizeWhatsAppNumber } from '../lib/settings';

export default function Contact() {
  const { language } = useLanguage();
  const isAr = language === 'ar';
  const [formData, setFormData] = useState({ name: '', phone: '', email: '', service: '', message: '' });
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const { getContent, contents } = useContent();
  const contactContent = getContent('contact_content');
  const settings = getSiteSettings(contents);
  const phoneDisplay = settings.phoneNumber || '0510233706';
  const phoneHref = `tel:${phoneDisplay.replace(/\s+/g, '')}`;
  const emailDisplay = settings.email || 'glassalriyad.ksa@gmail.com';
  const waHref = `https://wa.me/${normalizeWhatsAppNumber(settings.whatsappNumber || phoneDisplay)}`;

  const handleSubmit = async (e: import('react').FormEvent) => {
    e.preventDefault();
    setStatus('submitting');
    try {
      const payload = {
        name: formData.name.trim(),
        phone: formData.phone.trim(),
        email: formData.email.trim() || null,
        service: formData.service || null,
        message: formData.message.trim(),
        is_read: false,
        status: 'new',
      };
      let { error } = await supabase.from('messages').insert(payload);
      if (error && /phone|service|status/i.test(error.message || '')) {
        const legacy = await supabase.from('messages').insert({
          name: payload.name,
          email: payload.email || payload.phone,
          message: `[الهاتف: ${payload.phone}]${payload.service ? ` [الخدمة: ${payload.service}]` : ''} - ${payload.message}`,
          is_read: false,
        });
        error = legacy.error;
      }
      if (error) throw error;
      setStatus('success');
      setFormData({ name: '', phone: '', email: '', service: '', message: '' });
      setTimeout(() => setStatus('idle'), 4000);
    } catch (err) {
      console.error('Contact submit failed:', err);
      setStatus('error');
    }
  };

  return (
    <section id="contact" className="py-11 sm:py-14 relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.55 }}
            className="lg:col-span-5"
          >
            <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/60 border border-[#c39a3b]/40 text-[#a37e28] text-xs font-bold tracking-widest uppercase mb-4">
              {isAr ? 'تواصل معنا' : 'CONTACT US'}
            </span>
            {contactContent?.body ? (
              <div className="prose prose-sm text-[#6d7686] mb-6" dangerouslySetInnerHTML={{ __html: contactContent.body }} />
            ) : (
              <>
                <h2 className="text-3xl sm:text-4xl font-extrabold text-[#16283f] leading-tight mb-3">
                  {isAr ? 'مستعدون لتنفيذ مشروعك القادم' : 'Ready to Execute Your Next Project'}
                </h2>
                <p className="text-[#6d7686] text-sm sm:text-base leading-relaxed mb-6">
                  {isAr
                    ? 'للحصول على تقدير سعر سريع: أرسل اسم الحي في الرياض، نوع الخدمة، صورة للمكان، والمقاسات التقريبية عبر الواتساب أو النموذج التالي.'
                    : 'For a fast estimate: send your Riyadh district, service type, a photo of the space, and approximate dimensions via WhatsApp or the form.'}
                </p>
              </>
            )}

            <div className="space-y-3.5">
              <a href={phoneHref} className="rg-glass-card rounded-2xl p-4 flex items-center gap-4 group">
                <div className="w-11 h-11 rounded-xl bg-[#f3e7cd] border border-[#c39a3b]/40 text-[#a37e28] flex items-center justify-center shrink-0">
                  <Phone className="w-5 h-5" strokeWidth={1.6} />
                </div>
                <div>
                  <div className="text-xs font-semibold text-[#a37e28]">{isAr ? 'اتصل بنا مباشرة' : 'Call Us'}</div>
                  <div className="text-sm sm:text-base font-bold text-[#16283f] tabular-nums" dir="ltr">
                    {phoneDisplay}
                  </div>
                </div>
              </a>

              <a href={`mailto:${emailDisplay}`} className="rg-glass-card rounded-2xl p-4 flex items-center gap-4 group">
                <div className="w-11 h-11 rounded-xl bg-[#f3e7cd] border border-[#c39a3b]/40 text-[#a37e28] flex items-center justify-center shrink-0">
                  <Mail className="w-5 h-5" strokeWidth={1.6} />
                </div>
                <div>
                  <div className="text-xs font-semibold text-[#a37e28]">{isAr ? 'البريد الإلكتروني' : 'Email'}</div>
                  <div className="text-sm sm:text-base font-bold text-[#16283f]">{emailDisplay}</div>
                </div>
              </a>

              <a href={waHref} target="_blank" rel="noopener noreferrer" className="rg-glass-card rounded-2xl p-4 flex items-center gap-4 group">
                <div className="w-11 h-11 rounded-xl bg-[#f3e7cd] border border-[#c39a3b]/40 text-[#a37e28] flex items-center justify-center shrink-0">
                  <MapPin className="w-5 h-5" strokeWidth={1.6} />
                </div>
                <div>
                  <div className="text-xs font-semibold text-[#a37e28]">{isAr ? 'الموقع' : 'Location'}</div>
                  <div className="text-sm font-bold text-[#16283f]">
                    {settings.address || 'الرياض، المملكة العربية السعودية'}
                    {settings.addressDetails ? ` — ${settings.addressDetails}` : ''}
                  </div>
                </div>
              </a>

              <div className="rg-glass-card rounded-2xl p-4 flex items-center gap-4">
                <div className="w-11 h-11 rounded-xl bg-[#f3e7cd] border border-[#c39a3b]/40 text-[#a37e28] flex items-center justify-center shrink-0">
                  <Clock className="w-5 h-5" strokeWidth={1.6} />
                </div>
                <div>
                  <div className="text-xs font-semibold text-[#a37e28]">{isAr ? 'ساعات العمل' : 'Working Hours'}</div>
                  <div className="text-sm font-bold text-[#16283f]">
                    {settings.workingHours || 'الأحد - الخميس: 8 صباحاً - 6 مساءً'}
                    {settings.workingHoursFriday ? ` | ${settings.workingHoursFriday}` : ''}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-7 rg-glass-panel rounded-3xl p-7 sm:p-9"
          >
            <h3 className="text-xl sm:text-2xl font-extrabold text-[#16283f] mb-6">
              {isAr ? 'اطلب استشارة أو عرض سعر' : 'Request a Free Quote'}
            </h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              {status === 'success' && (
                <div className="bg-emerald-50/90 text-emerald-800 border border-emerald-200 rounded-xl px-4 py-3 text-sm font-semibold">
                  {isAr ? 'تم إرسال طلبك بنجاح! سنتواصل معك قريباً.' : 'Your request has been sent successfully!'}
                </div>
              )}
              {status === 'error' && (
                <div className="bg-rose-50/90 text-rose-800 border border-rose-200 rounded-xl px-4 py-3 text-sm font-semibold">
                  {isAr ? 'حدث خطأ أثناء الإرسال. الرجاء المحاولة مرة أخرى.' : 'Something went wrong. Please try again.'}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#16283f] mb-1.5">
                    {isAr ? 'الاسم الكريم' : 'Full Name'}
                  </label>
                  <input
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="input bg-white/75 border-[#c39a3b]/35 focus:border-[#c39a3b]"
                    placeholder={isAr ? 'أحمد محمد' : 'Your name'}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#16283f] mb-1.5">
                    {isAr ? 'رقم الجوال' : 'Phone Number'}
                  </label>
                  <input
                    type="tel"
                    required
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    dir="ltr"
                    className="input bg-white/75 border-[#c39a3b]/35 focus:border-[#c39a3b] tabular-nums"
                    style={{ textAlign: isAr ? 'right' : 'left' }}
                    placeholder="+966 5X XXX XXXX"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#16283f] mb-1.5">
                    {isAr ? 'البريد الإلكتروني (اختياري)' : 'Email (Optional)'}
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="input bg-white/75 border-[#c39a3b]/35 focus:border-[#c39a3b]"
                    placeholder="name@example.com"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#16283f] mb-1.5">
                    {isAr ? 'نوع الخدمة المطلوبة' : 'Service Type'}
                  </label>
                  <select
                    value={formData.service}
                    onChange={(e) => setFormData({ ...formData, service: e.target.value })}
                    className="input bg-white/75 border-[#c39a3b]/35 focus:border-[#c39a3b]"
                  >
                    <option value="">{isAr ? 'اختر الخدمة...' : 'Select service...'}</option>
                    <option value="واجهات زجاجية">{isAr ? 'واجهات زجاجية' : 'Glass Facades'}</option>
                    <option value="درابزين وشورات">{isAr ? 'درابزين وشورات' : 'Railings & Showers'}</option>
                    <option value="زجاج سيكوريت">{isAr ? 'زجاج سيكوريت' : 'Tempered Glass'}</option>
                    <option value="تصاميم خاصة">{isAr ? 'تصاميم خاصة' : 'Bespoke Glass Art'}</option>
                    <option value="قواطع مكتبية">{isAr ? 'قواطع مكتبية' : 'Office Partitions'}</option>
                    <option value="مرايا">{isAr ? 'مرايا' : 'Mirrors'}</option>
                    <option value="أخرى">{isAr ? 'أخرى' : 'Other'}</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#16283f] mb-1.5">
                  {isAr ? 'تفاصيل الطلب' : 'Project Details'}
                </label>
                <textarea
                  required
                  rows={4}
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  className="input bg-white/75 border-[#c39a3b]/35 focus:border-[#c39a3b] resize-y"
                  placeholder={isAr ? 'اكتب تفاصيل مشروعك أو استفسارك هنا...' : 'Write your project details or inquiry here...'}
                />
              </div>

              <button
                type="submit"
                disabled={status === 'submitting'}
                className="rg-gold-btn w-full flex items-center justify-center gap-2 py-3.5 px-6 rounded-full font-bold text-sm sm:text-base disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <Send className="w-4 h-4" />
                <span>
                  {status === 'submitting' ? (isAr ? 'جاري الإرسال...' : 'Sending...') : isAr ? 'إرسال الطلب' : 'Submit Request'}
                </span>
              </button>
            </form>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
