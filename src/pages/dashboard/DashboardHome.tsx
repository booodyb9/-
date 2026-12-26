import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  Image,
  MessageSquare,
  Target,
  Flame,
  Briefcase,
  LayoutTemplate,
  Settings,
  Search,
  FolderOpen,
  ArrowLeft,
  Check,
  ExternalLink,
  HardDrive,
} from 'lucide-react';
import { supabase, saveContent } from '../../lib/supabase';
import { safeParseJson } from '../../lib/safeJson';
import { cmsToast } from '../../lib/cmsNotify';
import { useContent } from '../../contexts/ContentContext';
import type { Lead } from './types';

interface DashboardHomeProps {
  messages?: any[];
  contents?: any[];
  mediaFiles?: any[];
  onNavigateTab?: (tab: string) => void;
}

type SectionConfig = { id: string; label?: string; isVisible?: boolean };

const DEFAULT_SECTIONS: SectionConfig[] = [
  { id: 'hero', label: 'البانر الرئيسي', isVisible: true },
  { id: 'gallery_slider', label: 'شريط المعرض', isVisible: true },
  { id: 'services', label: 'الخدمات', isVisible: true },
  { id: 'portfolio', label: 'معرض الأعمال', isVisible: true },
  { id: 'features', label: 'المميزات', isVisible: true },
  { id: 'process', label: 'آلية العمل', isVisible: true },
  { id: 'stats', label: 'الإحصائيات', isVisible: true },
  { id: 'partners', label: 'شركاء النجاح', isVisible: true },
  { id: 'testimonials', label: 'آراء العملاء', isVisible: true },
  { id: 'faq', label: 'الأسئلة الشائعة', isVisible: true },
  { id: 'blog', label: 'المدونة', isVisible: true },
  { id: 'calculator', label: 'حاسبة التكلفة', isVisible: true },
  { id: 'contact', label: 'التواصل', isVisible: true },
];

const QUICK_TOGGLES = [
  { id: 'services', label: 'إظهار قسم الخدمات' },
  { id: 'portfolio', label: 'إظهار معرض الأعمال' },
  { id: 'calculator', label: 'إظهار حاسبة التكلفة' },
  { id: 'testimonials', label: 'إظهار آراء العملاء' },
];

export default function DashboardHome({
  messages = [],
  contents = [],
  mediaFiles = [],
  onNavigateTab,
}: DashboardHomeProps) {
  const { refreshContent } = useContent();
  const unreadMessages = (messages || []).filter((m: any) => !m?.is_read && m?.status !== 'archived').length;
  const [leads, setLeads] = useState<Lead[]>([]);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [minScoreFilter, setMinScoreFilter] = useState<number>(0);

  useEffect(() => {
    const load = async () => {
      const { data, error } = await supabase
        .from('leads')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(30);
      if (!error) setLeads((data || []) as Lead[]);
    };
    load();
  }, []);

  const sectionsList = useMemo<SectionConfig[]>(() => {
    const row = (contents || []).find((c: any) => c.key === 'homepage_sections');
    const parsed = safeParseJson<SectionConfig[]>(row?.body, []);
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_SECTIONS;
    const seen = new Set<string>();
    const out: SectionConfig[] = [];
    for (const s of parsed) {
      if (!s || typeof s.id !== 'string') continue;
      const id = s.id === 'gallery' ? 'portfolio' : s.id;
      if (seen.has(id)) continue;
      seen.add(id);
      out.push({ id, label: s.label, isVisible: s.isVisible !== false });
    }
    for (const def of DEFAULT_SECTIONS) {
      if (!seen.has(def.id)) out.push(def);
    }
    return out;
  }, [contents]);

  const isSectionVisible = (id: string) => {
    const found = sectionsList.find((s) => s.id === id);
    return found ? found.isVisible !== false : true;
  };

  const toggleSectionVisibility = async (id: string, label: string) => {
    setTogglingId(id);
    try {
      const next = sectionsList.map((s) =>
        s.id === id ? { ...s, isVisible: s.isVisible === false } : s
      );
      await saveContent('homepage_sections', 'ترتيب الصفحة الرئيسية', 'json', JSON.stringify(next));
      await refreshContent();
      const willShow = next.find((s) => s.id === id)?.isVisible !== false;
      cmsToast(`تم ${willShow ? 'إظهار' : 'إخفاء'} "${label}" على الموقع.`, 'success');
    } catch (err) {
      console.error('Failed to toggle homepage section:', err);
      cmsToast('تعذر حفظ حالة القسم حالياً.', 'error');
    } finally {
      setTogglingId(null);
    }
  };

  const hotCount = leads.filter((l) => l.temperature === 'hot').length;
  const filteredLeads = useMemo(
    () => leads.filter((l) => (Number(l.score) || 0) >= minScoreFilter).slice(0, 6),
    [leads, minScoreFilter]
  );

  // Real data counts for Donut Chart
  const donutSegments = useMemo(() => {
    const contentCount = Math.max(0, (contents || []).length);
    const mediaCount = Math.max(0, (mediaFiles || []).length);
    const leadsCount = Math.max(0, leads.length);
    const msgCount = Math.max(0, (messages || []).length);
    const total = contentCount + mediaCount + leadsCount + msgCount;

    const raw = [
      { key: 'media', label: 'الوسائط', value: mediaCount, color: '#0284C7' },
      { key: 'contents', label: 'المحتوى', value: contentCount, color: '#0F172A' },
      { key: 'leads', label: 'العملاء', value: leadsCount, color: '#6366f1' },
      { key: 'messages', label: 'الرسائل', value: msgCount, color: '#10b981' },
    ];

    const r = 44;
    const circ = 2 * Math.PI * r;
    let offset = 0;

    return {
      total,
      arcs: raw.map((seg) => {
        const fraction = total > 0 ? seg.value / total : 0.25;
        const dash = fraction * circ;
        const currentOffset = offset;
        offset += dash;
        return { ...seg, dash, offset: currentOffset, circ, r };
      }),
    };
  }, [contents, mediaFiles, leads, messages]);

  // Build real 7-day activity spline paths for leads & messages
  const waveChart = useMemo(() => {
    const days = 7;
    const now = new Date();
    const leadBuckets = new Array(days).fill(0);
    const msgBuckets = new Array(days).fill(0);

    const bucketIndex = (dateStr?: string) => {
      if (!dateStr) return -1;
      const d = new Date(dateStr);
      if (Number.isNaN(d.getTime())) return -1;
      const diffDays = Math.floor((now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24));
      if (diffDays < 0 || diffDays >= days) return -1;
      return days - 1 - diffDays;
    };

    leads.forEach((l) => {
      const idx = bucketIndex(l.created_at);
      if (idx >= 0) leadBuckets[idx] += 1;
    });
    (messages || []).forEach((m: any) => {
      const idx = bucketIndex(m?.created_at);
      if (idx >= 0) msgBuckets[idx] += 1;
    });

    const maxVal = Math.max(1, ...leadBuckets, ...msgBuckets);
    const w = 360;
    const h = 112;
    const padX = 8;
    const padY = 14;

    const toPoints = (vals: number[]) =>
      vals.map((v, i) => ({
        x: padX + (i / (days - 1)) * (w - padX * 2),
        y: h - padY - (v / maxVal) * (h - padY * 2),
      }));

    const buildSmoothPath = (pts: { x: number; y: number }[]) => {
      if (pts.length === 0) return '';
      let d = `M ${pts[0].x} ${pts[0].y}`;
      for (let i = 1; i < pts.length; i++) {
        const prev = pts[i - 1];
        const curr = pts[i];
        const cx = (prev.x + curr.x) / 2;
        d += ` C ${cx} ${prev.y}, ${cx} ${curr.y}, ${curr.x} ${curr.y}`;
      }
      return d;
    };

    const leadPts = toPoints(leadBuckets);
    const msgPts = toPoints(msgBuckets);
    const leadLine = buildSmoothPath(leadPts);
    const msgLine = buildSmoothPath(msgPts);
    const leadArea = `${leadLine} L ${w - padX} ${h} L ${padX} ${h} Z`;
    const msgArea = `${msgLine} L ${w - padX} ${h} L ${padX} ${h} Z`;
    const peakLead = leadPts.reduce((a, b) => (b.y < a.y ? b : a), leadPts[0]);

    return {
      w,
      h,
      leadLine,
      msgLine,
      leadArea,
      msgArea,
      peakLead,
      totalLeads7d: leadBuckets.reduce((a, b) => a + b, 0),
      totalMsgs7d: msgBuckets.reduce((a, b) => a + b, 0),
    };
  }, [leads, messages]);

  const kpiCards = [
    { title: 'رسائل جديدة', value: unreadMessages, icon: MessageSquare, tab: 'messages' },
    { title: 'العملاء المحتملون', value: leads.length, icon: Target, tab: 'leads' },
    { title: 'عملاء جاهزون', value: hotCount, icon: Flame, tab: 'leads' },
    { title: 'أقسام المحتوى', value: (contents || []).length, icon: FileText, tab: 'content' },
    { title: 'ملفات الوسائط', value: (mediaFiles || []).length, icon: Image, tab: 'media' },
  ];

  const moduleChecklist = [
    { id: 'services', label: 'الخدمات والأسعار', icon: Briefcase, meta: 'تعديل المحتوى والـ SEO' },
    { id: 'portfolio', label: 'معرض الأعمال والمشاريع', icon: Image, meta: 'إضافة مشاريع وصور' },
    { id: 'media', label: 'مكتبة الصور والملفات', icon: FolderOpen, meta: `${(mediaFiles || []).length} ملف مرفوع` },
    { id: 'settings', label: 'الإعدادات والهوية', icon: Settings, meta: 'الجوال والواتساب والـ SEO' },
  ];

  const visibleCount = QUICK_TOGGLES.filter((t) => isSectionVisible(t.id)).length;

  return (
    <div className="space-y-6" dir="rtl">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight">
            نظرة عامة على نظام المحتوى
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            تحكم فوري في أقسام الموقع، العملاء المحتملين، الوسائط، وإعدادات الظهور من مساحة واحدة.
          </p>
        </div>
        <div className="flex items-center gap-2.5 text-xs text-slate-500 cms-tabular">
          <span>أقسام نشطة: {visibleCount}/{QUICK_TOGGLES.length}</span>
          <span aria-hidden="true">·</span>
          <span>آخر 7 أيام: {waveChart.totalLeads7d} عميل</span>
        </div>
      </div>

      {/* Analytics Card */}
      <section className="bg-white border border-slate-200 shadow-sm rounded-3xl p-5 sm:p-7">
        <div className="grid grid-cols-1 lg:grid-cols-[auto_1fr] gap-6 lg:gap-8 items-center">
          {/* Donut Ring */}
          <div className="flex items-center gap-5 sm:gap-6">
            <div className="relative w-32 h-32 sm:w-36 sm:h-36 shrink-0">
              <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90" aria-label="توزيع بيانات النظام">
                <circle
                  cx="60"
                  cy="60"
                  r="44"
                  fill="none"
                  stroke="#e2e8f0"
                  strokeWidth="12"
                />
                {donutSegments.arcs.map((arc) => (
                  <circle
                    key={arc.key}
                    cx="60"
                    cy="60"
                    r={arc.r}
                    fill="none"
                    stroke={arc.color}
                    strokeWidth="12"
                    strokeLinecap="round"
                    strokeDasharray={`${Math.max(arc.dash - 3, 0)} ${arc.circ}`}
                    strokeDashoffset={-arc.offset}
                    className="transition-all duration-500"
                  />
                ))}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-2xl font-bold text-[#0F172A] cms-tabular">{donutSegments.total}</span>
                <span className="text-[11px] text-slate-500">إجمالي العناصر</span>
              </div>
            </div>

            <div className="space-y-2.5 min-w-0">
              <h3 className="text-sm font-bold text-[#0F172A]">توزيع عناصر الموقع</h3>
              <ul className="space-y-1.5 text-xs text-slate-600 cms-tabular">
                {donutSegments.arcs.map((arc) => (
                  <li key={arc.key} className="flex items-center justify-between gap-5">
                    <span className="flex items-center gap-2 text-slate-600">
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: arc.color }}
                        aria-hidden="true"
                      />
                      {arc.label}
                    </span>
                    <span className="font-bold text-[#0F172A]">{arc.value}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* 7-Day Activity Wave Chart */}
          <div className="space-y-3 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-[#0F172A]">نشاط الرسائل والعملاء (آخر 7 أيام)</span>
              <div className="flex items-center gap-4 text-slate-500 cms-tabular">
                <span>عملاء: {waveChart.totalLeads7d}</span>
                <span aria-hidden="true">·</span>
                <span>رسائل: {waveChart.totalMsgs7d}</span>
              </div>
            </div>

            <div className="w-full rounded-2xl bg-slate-50 border border-slate-200/80 p-3 sm:p-4">
              <svg
                viewBox={`0 0 ${waveChart.w} ${waveChart.h}`}
                className="w-full h-32 sm:h-36 overflow-visible"
                role="img"
                aria-label="منحنى نشاط الرسائل والعملاء خلال آخر 7 أيام"
              >
                <defs>
                  <linearGradient id="cms-wave-sky" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#0284C7" />
                    <stop offset="100%" stopColor="#38bdf8" />
                  </linearGradient>
                  <linearGradient id="cms-wave-fill-sky" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#0284C7" stopOpacity="0.18" />
                    <stop offset="100%" stopColor="#0284C7" stopOpacity="0" />
                  </linearGradient>
                  <linearGradient id="cms-wave-emerald" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#6366f1" />
                    <stop offset="100%" stopColor="#10b981" />
                  </linearGradient>
                </defs>
                {[0.25, 0.5, 0.75].map((ratio) => (
                  <line
                    key={ratio}
                    x1={waveChart.w * ratio}
                    y1={6}
                    x2={waveChart.w * ratio}
                    y2={waveChart.h - 2}
                    stroke="#cbd5e1"
                    strokeDasharray="3 3"
                    strokeWidth="1"
                  />
                ))}
                <path d={waveChart.leadArea} fill="url(#cms-wave-fill-sky)" />
                <path
                  d={waveChart.msgLine}
                  fill="none"
                  stroke="url(#cms-wave-emerald)"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  opacity="0.9"
                />
                <path
                  d={waveChart.leadLine}
                  fill="none"
                  stroke="url(#cms-wave-sky)"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                {waveChart.peakLead && (
                  <circle
                    cx={waveChart.peakLead.x}
                    cy={waveChart.peakLead.y}
                    r="5"
                    fill="#ffffff"
                    stroke="#0284C7"
                    strokeWidth="2.5"
                  />
                )}
              </svg>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigateTab?.('ai_seo')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors shadow-xs"
              >
                <Search className="w-4 h-4" />
                <span>فحص SEO بالذكاء الاصطناعي</span>
              </button>
              <Link
                to="/"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-[#0F172A] text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors"
              >
                <ExternalLink className="w-4 h-4 text-[#0284C7]" />
                <span>معاينة الموقع المباشر</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* MIDDLE 2-COLUMN SPLIT */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* Controls Card */}
        <section className="bg-white border border-slate-200 shadow-sm rounded-3xl p-5 sm:p-6 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-lg font-bold text-[#0F172A]">التحكم السريع في أقسام الموقع</h3>
              <button
                type="button"
                onClick={() => onNavigateTab?.('homepage_builder')}
                className="text-xs font-semibold text-[#0284C7] hover:text-[#0369A1] whitespace-nowrap"
              >
                الترتيب الكامل
              </button>
            </div>

            <div className="space-y-3">
              {QUICK_TOGGLES.map((item) => {
                const active = isSectionVisible(item.id);
                const busy = togglingId === item.id;
                return (
                  <div
                    key={item.id}
                    className="bg-slate-50 border border-slate-200/80 rounded-2xl px-4 py-3 flex items-center justify-between gap-4"
                  >
                    <span className="text-sm font-semibold text-slate-800">{item.label}</span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={active}
                      aria-label={item.label}
                      disabled={busy}
                      onClick={() => toggleSectionVisibility(item.id, item.label)}
                      className={`relative w-12 h-7 rounded-full shrink-0 p-1 cursor-pointer transition-colors disabled:opacity-50 ${
                        active ? 'bg-[#0284C7]' : 'bg-slate-300'
                      }`}
                    >
                      <span
                        className={`block w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                          active ? '-translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-4 space-y-2 border-t border-slate-100">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="cms-lead-threshold" className="font-semibold text-slate-700">
                فلترة أحدث العملاء حسب درجة التفاعل
              </label>
              <span className="font-bold text-[#0284C7] cms-tabular">{minScoreFilter}+ / 100</span>
            </div>
            <input
              id="cms-lead-threshold"
              type="range"
              min={0}
              max={100}
              step={10}
              value={minScoreFilter}
              onChange={(e) => setMinScoreFilter(Number(e.target.value))}
              className="w-full accent-[#0284C7] cursor-pointer"
            />
          </div>
        </section>

        {/* Modules Checklist Card */}
        <section className="bg-white border border-slate-200 shadow-sm rounded-3xl p-5 sm:p-6 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-lg font-bold text-[#0F172A]">أقسام إدارة المحتوى</h3>
              <span className="text-xs text-slate-500 cms-tabular">{(contents || []).length} سجل</span>
            </div>

            <div className="space-y-2.5">
              {moduleChecklist.map((mod) => (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => onNavigateTab?.(mod.id)}
                  className="bg-slate-50 hover:bg-sky-50/70 border border-slate-200/80 hover:border-sky-200 w-full rounded-2xl px-4 py-3 flex items-center justify-between gap-3 text-right group transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-center shrink-0">
                      <mod.icon className="w-4 h-4 text-[#0284C7]" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#0F172A] truncate">{mod.label}</div>
                      <div className="text-xs text-slate-500 truncate">{mod.meta}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 text-[#0284C7]">
                    <Check className="w-4 h-4 hidden sm:block opacity-70" />
                    <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => onNavigateTab?.('homepage_builder')}
              className="py-2.5 px-4 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-[#0F172A] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors"
            >
              <LayoutTemplate className="w-4 h-4 text-[#0284C7] shrink-0" />
              <span className="truncate">بناء الرئيسية</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab?.('backup')}
              className="py-2.5 px-4 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-[#0F172A] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors"
            >
              <HardDrive className="w-4 h-4 text-[#0284C7] shrink-0" />
              <span className="truncate">نسخة احتياطية</span>
            </button>
          </div>
        </section>
      </div>

      {/* KPI SUMMARY STRIP */}
      <section className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-4">
        {kpiCards.map(({ title, value, icon: Icon, tab }) => (
          <button
            key={title}
            type="button"
            onClick={() => onNavigateTab?.(tab)}
            className="bg-white border border-slate-200 hover:border-sky-300 shadow-sm hover:shadow-md rounded-2xl p-4 sm:p-5 text-right flex flex-col gap-3 transition-all"
          >
            <div className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-200/70 flex items-center justify-center text-[#0284C7]">
              <Icon className="w-5 h-5" strokeWidth={1.8} />
            </div>
            <div>
              <div className="text-2xl font-bold text-[#0F172A] cms-tabular">{value}</div>
              <div className="text-xs text-slate-500 mt-0.5">{title}</div>
            </div>
          </button>
        ))}
      </section>

      {/* RECENT LEADS TABLE PANEL */}
      <section className="bg-white border border-slate-200 shadow-sm rounded-3xl p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3 mb-4">
          <h3 className="text-lg font-bold text-[#0F172A]">أحدث العملاء المحتملين</h3>
          <button
            type="button"
            onClick={() => onNavigateTab?.('leads')}
            className="text-xs font-semibold text-[#0284C7] hover:text-[#0369A1]"
          >
            عرض الكل
          </button>
        </div>

        {filteredLeads.length > 0 ? (
          <div className="divide-y divide-slate-100">
            {filteredLeads.map((lead) => (
              <div key={lead.id} className="py-3.5 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[#0F172A] truncate">
                    {lead.name || 'عميل بدون اسم'}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5 truncate">
                    {lead.service || lead.source || 'طلب موقع'}
                  </div>
                </div>
                <div className="text-left shrink-0 cms-tabular">
                  <div className="text-sm font-bold text-[#0284C7]">{lead.score}/100</div>
                  <div className="text-xs text-slate-500">{lead.temperature}</div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-10 text-center text-slate-500 text-sm">
            {leads.length === 0
              ? 'لا توجد طلبات عملاء مسجلة حتى الآن.'
              : `لا يوجد عملاء بدرجة تفاعل ${minScoreFilter} أو أعلى.`}
          </div>
        )}
      </section>
    </div>
  );
}
