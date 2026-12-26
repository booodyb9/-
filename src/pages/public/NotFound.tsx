import React from 'react';
import { Link } from 'react-router-dom';
import SEO from '../../components/SEO';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';

export default function NotFound() {
  return (
    <>
      <SEO title="الصفحة غير موجودة | 404" noindex={true} />
      <Navbar />
      <main className="min-h-screen pt-32 pb-16 px-4 flex flex-col items-center justify-center text-center bg-gray-50">
        <div className="bg-white border border-gray-100 shadow-xl rounded-3xl px-8 py-12 sm:px-14 sm:py-16 max-w-lg w-full">
          <div className="text-8xl sm:text-9xl font-extrabold text-[#0284C7] mb-4">404</div>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#0F172A] mb-4">عذراً، الصفحة غير موجودة</h2>
          <p className="text-gray-600 mb-8 leading-relaxed">يبدو أن الصفحة التي تبحث عنها قد تم نقلها أو حذفها، أو أن الرابط غير صحيح.</p>
          <Link to="/" className="bg-[#0284C7] hover:bg-[#0369A1] text-white inline-flex items-center justify-center px-8 py-3.5 rounded-full font-bold shadow-lg shadow-sky-600/20 transition-all">العودة للرئيسية</Link>
        </div>
      </main>
      <Footer />
    </>
  );
}
