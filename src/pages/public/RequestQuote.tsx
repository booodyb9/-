import React, { useState } from 'react';
import { supabase } from '../../lib/supabase';
import SEO from '../../components/SEO';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';

export default function RequestQuote() {
  return (
    <>
      <SEO title="طلب عرض سعر | شركة زجاج الرياض" description="اطلب تسعيرة لخدمات تركيب الزجاج" />
      <Navbar />
      <main className="min-h-screen pt-32 pb-20 bg-[#faf5ec]">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white border border-[#c39a3b]/25 shadow-xl rounded-3xl overflow-hidden p-8 md:p-12">
            <div className="text-center mb-10">
              <h1 className="text-3xl md:text-4xl font-extrabold text-[#16283f] mb-4">طلب عرض سعر</h1>
              <p className="text-[#6d7686] text-lg">نحن هنا لخدمتك. يرجى تعبئة النموذج أدناه وسنقوم بالتواصل معك في أقرب وقت لتقديم التسعيرة المناسبة.</p>
            </div>

            <form className="space-y-6" onSubmit={(e) => e.preventDefault()}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-bold text-[#16283f] mb-2">الاسم الكريم</label>
                  <input type="text" className="w-full px-4 py-3 rounded-xl bg-[#faf5ec] border border-[#c39a3b]/25 text-[#16283f] focus:outline-none focus:ring-2 focus:ring-[#c39a3b]/25 focus:border-[#c39a3b]" placeholder="الاسم" />
                </div>
                <div>
                  <label className="block text-sm font-bold text-[#16283f] mb-2">رقم الجوال</label>
                  <input type="tel" className="w-full px-4 py-3 rounded-xl bg-[#faf5ec] border border-[#c39a3b]/25 text-[#16283f] text-right focus:outline-none focus:ring-2 focus:ring-[#c39a3b]/25 focus:border-[#c39a3b]" placeholder="05XXXXXXXX" dir="ltr" />
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-[#16283f] mb-2">الخدمة المطلوبة</label>
                <select className="w-full px-4 py-3 rounded-xl bg-[#faf5ec] border border-[#c39a3b]/25 text-[#16283f] focus:outline-none focus:ring-2 focus:ring-[#c39a3b]/25 focus:border-[#c39a3b]">
                  <option value="">اختر الخدمة...</option>
                  <option value="facades">واجهات زجاجية واستركشر</option>
                  <option value="partitions">قواطع زجاجية مكتبية</option>
                  <option value="stairs">درابزين زجاجي</option>
                  <option value="shower">كبائن شاور</option>
                  <option value="mirrors">مرايا ديكورية</option>
                  <option value="other">خدمة أخرى</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-bold text-[#16283f] mb-2">تفاصيل إضافية عن المشروع</label>
                <textarea rows={4} className="w-full px-4 py-3 rounded-xl bg-[#faf5ec] border border-[#c39a3b]/25 text-[#16283f] resize-none focus:outline-none focus:ring-2 focus:ring-[#c39a3b]/25 focus:border-[#c39a3b]" placeholder="اكتب تفاصيل المساحة والنوع المطلوب..."></textarea>
              </div>

              <button type="submit" className="w-full rg-gold-btn font-bold text-lg py-4 rounded-xl transition-all">
                إرسال الطلب
              </button>
            </form>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}