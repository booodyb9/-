import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { useAuth } from '../../contexts/AuthContext';
import { LogOut, Menu, X, ExternalLink } from 'lucide-react';
import { dashboardMenu } from './config';

interface DashboardLayoutProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  children: React.ReactNode;
}

export default function DashboardLayout({ activeTab, setActiveTab, children }: DashboardLayoutProps) {
  const { user, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [mobileMenuOpen]);

  const activeItemLabel =
    dashboardMenu.flatMap((g) => g.items).find((i) => i.id === activeTab)?.label || 'لوحة التحكم';

  return (
    <>
      <Helmet>
        <title>لوحة التحكم (CMS) | زجاج الرياض</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      <div
        className="min-h-screen bg-slate-50 text-slate-900 flex flex-col md:flex-row font-sans overflow-x-hidden"
        dir="rtl"
      >
        {/* Mobile Header */}
        <div className="md:hidden bg-white border-b border-slate-200 px-4 py-2.5 flex justify-between items-center sticky top-0 z-40 h-16 shadow-xs">
          <div className="min-w-0 pl-2">
            <h1 className="text-base font-bold text-[#0F172A] truncate">لوحة تحكم زجاج الرياض</h1>
            <Link
              to="/"
              className="text-xs font-medium text-[#0284C7] inline-flex items-center gap-1 hover:text-[#0369A1] transition-colors"
            >
              معاينة الموقع
              <ExternalLink className="w-3 h-3" />
            </Link>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="shrink-0 w-10 h-10 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 flex items-center justify-center text-[#0F172A] transition-colors"
            aria-label="فتح قائمة لوحة التحكم"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <button
            type="button"
            aria-label="إغلاق القائمة"
            onClick={() => setMobileMenuOpen(false)}
            className="md:hidden fixed inset-0 top-16 bg-slate-900/40 backdrop-blur-xs z-30"
          />
        )}

        {/* Sidebar */}
        <aside
          className={`${
            mobileMenuOpen ? 'translate-x-0' : 'translate-x-full md:translate-x-0'
          } bg-white border-l border-slate-200 w-[min(86vw,19rem)] md:w-[272px] shrink-0 flex flex-col h-[calc(100dvh-4rem)] md:h-screen fixed md:sticky top-16 md:top-0 right-0 z-40 transition-transform duration-300 overflow-y-auto overscroll-contain`}
        >
          <div className="p-5 border-b border-slate-100 hidden md:block space-y-3.5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#0F172A] flex items-center justify-center shrink-0 shadow-sm">
                <svg viewBox="0 0 120 120" className="w-6 h-6" aria-hidden="true">
                  <path
                    d="M25 35 L75 35 L40 85 L95 85"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="15"
                    strokeLinejoin="miter"
                  />
                  <path
                    d="M50 25 L85 25 C100 25 105 35 105 45 C105 55 95 62 85 62 L50 62 Z M50 25 L50 95 M75 62 L100 95"
                    fill="none"
                    stroke="#38BDF8"
                    strokeWidth="13"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <div className="min-w-0">
                <h1 className="text-base font-bold text-[#0F172A] truncate">زجاج الرياض CMS</h1>
                <p className="text-xs text-slate-500 truncate max-w-[11rem]" dir="ltr">
                  {user?.email || 'Riyadh Glass'}
                </p>
              </div>
            </div>
            <Link
              to="/"
              className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-semibold whitespace-nowrap transition-colors shadow-xs"
            >
              <span>عرض الموقع المباشر</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="flex-1 py-4">
            {dashboardMenu.map((group, idx) => (
              <div key={idx} className="mb-5 px-3">
                <h2 className="text-[11px] font-bold text-slate-400 mb-2 px-2.5">
                  {group.group}
                </h2>
                <div className="space-y-1">
                  {group.items.map((item) => {
                    const isActive = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setActiveTab(item.id);
                          setMobileMenuOpen(false);
                        }}
                        className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-[13px] font-semibold transition-all text-right border ${
                          isActive
                            ? 'bg-sky-50 text-[#0284C7] border-sky-200'
                            : 'text-slate-600 border-transparent hover:bg-slate-50 hover:text-[#0F172A]'
                        }`}
                      >
                        <item.icon
                          className={`w-4 h-4 shrink-0 ${
                            isActive ? 'text-[#0284C7]' : 'text-slate-400'
                          }`}
                        />
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <div className="p-4 border-t border-slate-100 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <button
              type="button"
              onClick={logout}
              className="w-full flex items-center justify-center gap-2.5 px-4 py-2.5 text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl text-sm font-semibold transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span>تسجيل الخروج</span>
            </button>
          </div>
        </aside>

        {/* Main Workspace */}
        <main className="flex-1 w-full md:min-w-0 p-4 sm:p-6 lg:p-8 overflow-x-hidden overflow-y-auto">
          <div className="max-w-7xl mx-auto min-w-0 [&_table]:min-w-[680px] [&_.overflow-x-auto]:max-w-full [&_input]:max-w-full [&_textarea]:max-w-full [&_select]:max-w-full space-y-6">
            {/* Contextual top bar */}
            <div className="hidden md:flex items-center justify-between gap-6 pb-4 border-b border-slate-200">
              <div className="flex items-center gap-2 text-sm text-slate-500 min-w-0">
                <span className="whitespace-nowrap shrink-0">لوحة التحكم</span>
                <span aria-hidden="true" className="text-slate-300">/</span>
                <span className="font-bold text-[#0F172A] truncate">{activeItemLabel}</span>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveTab('ai_seo')}
                  className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-[#0F172A] text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
                >
                  تحليل SEO
                </button>
                <Link
                  to="/"
                  className="px-4 py-2 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors shadow-xs"
                >
                  <span>الموقع المباشر</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            {children}
          </div>
        </main>
      </div>
    </>
  );
}
