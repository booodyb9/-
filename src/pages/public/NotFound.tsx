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
      <main className="min-h-screen pt-32 pb-16 px-4 flex flex-col items-center justify-center text-center bg-[#faf5ec]">
        <div className="bg-white border border-[#c39a3b]/25 shadow-xl rounded-3xl px-8 py-12 sm:px-14 sm:py-16 max-w-lg w-full">
          <div className="text-8xl sm:text-9xl font-extrabold rg-gold-text mb-4">404</div>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#16283f] mb-4">عذراً، الصفحة غير موجودة</h2>
          <p className="text-[#6d7686] mb-8 leading-relaxed">يبدو أن الصفحة التي تبحث عنها قد تم نقلها أو حذفها، أو أن الرابط غير صحيح.</p>
          <Link to="/" className="rg-gold-btn inline-flex items-center justify-center px-8 py-3.5 rounded-full font-bold transition-all">العودة للرئيسية</Link>
        </div>
      </main>
      <Footer />
    </>
  );
}
