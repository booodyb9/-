import React, { useMemo, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import { Search, FileText, Compass, Sparkles, RefreshCw, ExternalLink, CheckCircle2, Globe } from 'lucide-react';
import { safeParseJson } from '../../lib/safeJson';
import { cmsToast } from '../../lib/cmsNotify';
import { mergeServicesList, mergePortfolioList, mergeBlogList, parseStringArray } from '../../data/seoCatalog';

interface AI_SEO_DashboardProps {
  contents: any[];
}

export default function AI_SEO_Dashboard({ contents }: AI_SEO_DashboardProps) {
  const { token } = useAuth();
  const [loadingTask, setLoadingTask] = useState<string | null>(null);

  const [seoAudit, setSeoAudit] = useState<any[] | null>(null);
  const [seoIntelligence, setSeoIntelligence] = useState<any[] | null>(null);
  const [contentGaps, setContentGaps] = useState<any[] | null>(null);

  const liveStats = useMemo(() => {
    const services = mergeServicesList(safeParseJson<any[]>(contents.find((c) => c.key === 'services_items')?.body, []));
    const projects = mergePortfolioList(
      safeParseJson<any[]>(contents.find((c) => c.key === 'premium_portfolio_projects')?.body, [])
    );
    const blogs = mergeBlogList(safeParseJson<any[]>(contents.find((c) => c.key === 'blog_items')?.body, []));

    const servicesWithSeo = services.filter((s) => s.seoTitle && s.seoDescription).length;
    const servicesWithAlt = services.filter((s) => s.imageAlt || s.altText).length;
    const servicesLinked = services.filter(
      (s) => parseStringArray(s.relatedProjects).length > 0 || parseStringArray(s.relatedBlogs).length > 0
    ).length;
    const blogsLinked = blogs.filter((b) => parseStringArray(b.relatedServices).length > 0).length;
    const projectsWithAlt = projects.filter((p) => p.imageAlt || p.altText).length;
    const aiSummaries =
      services.filter((s) => s.summaryForAI).length +
      projects.filter((p) => p.summaryForAI).length +
      blogs.filter((b) => b.summaryForAI).length;

    return {
      servicesTotal: services.length,
      servicesWithSeo,
      servicesWithAlt,
      servicesLinked,
      projectsTotal: projects.length,
      projectsWithAlt,
      blogsTotal: blogs.length,
      blogsLinked,
      aiSummaries,
      totalEntities: services.length + projects.length + blogs.length,
    };
  }, [contents]);

  const callAiAdmin = async (task: string, title: string, contentData: string) => {
    const bearer = token || (await supabase.auth.getSession()).data.session?.access_token || '';
    if (!bearer) throw new Error('يرجى تسجيل الدخول مجدداً لتنشيط الجلسة.');

    const response = await fetch('/api/ai/admin', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${bearer}` },
      body: JSON.stringify({ task, title, extraData: contentData }),
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.error || 'فشل طلب الذكاء الاصطناعي');
    }

    const textRes = await response.text();
    let data: any = {};
    try {
      data = JSON.parse(textRes);
    } catch {
      // ignore
    }

    return safeParseJson<any>(data.result, {});
  };

  const getSiteContext = () => {
    const simplified = contents.map((c) => {
      const parsedArray = c.type === 'array' || c.type === 'json' ? safeParseJson<any[]>(c.body, []) : null;
      return {
        key: c.key,
        title: c.title,
        type: c.type,
        itemsLength: Array.isArray(parsedArray) ? parsedArray.length : undefined,
      };
    });
    return JSON.stringify(simplified);
  };

  const runSeoAudit = async () => {
    setLoadingTask('seo_audit');
    try {
      const auditData = contents
        .filter((c) => c.type === 'array' || c.key === 'premium_portfolio_projects')
        .map((c) => {
          const items = Array.isArray(c.body) ? c.body : safeParseJson<any[]>(c.body, []);
          return {
            section: c.key,
            items: (Array.isArray(items) ? items : []).map((item: any, idx: number) => ({
              id: idx,
              title: item.title || item.name || item.question || '',
              hasSeoTitle: !!item.seoTitle,
              hasSeoDescription: !!item.seoDescription,
              hasImage: !!(item.image || item.url || item.img || item.coverImage),
              hasAlt: !!(item.imageAlt || item.altText || item.alt),
              hasAiSummary: !!item.summaryForAI,
              hasInternalLinks:
                parseStringArray(item.relatedServices).length > 0 ||
                parseStringArray(item.relatedProjects).length > 0 ||
                parseStringArray(item.relatedBlogs).length > 0,
            })),
          };
        });

      const result = await callAiAdmin('seo_audit', 'مراجعة SEO للموقع بالكامل', JSON.stringify(auditData));
      setSeoAudit(Array.isArray(result?.issues) ? result.issues : Array.isArray(result) ? result : []);
      cmsToast('تم إكمال فحص SEO بنجاح.', 'success');
    } catch (e: any) {
      cmsToast(e?.message || 'حدث خطأ أثناء الفحص.', 'error');
    } finally {
      setLoadingTask(null);
    }
  };

  const runSeoIntelligence = async () => {
    setLoadingTask('seo_intelligence');
    try {
      const result = await callAiAdmin('seo_intelligence', 'اكتشاف الموضوعات وكلمات البحث', getSiteContext());
      const list = result?.Topics || result?.topics || (Array.isArray(result) ? result : []);
      setSeoIntelligence(Array.isArray(list) ? list : []);
      cmsToast('تم استخراج الكلمات المفتاحية والموضوعات.', 'success');
    } catch (e: any) {
      cmsToast(e?.message || 'حدث خطأ أثناء التحليل.', 'error');
    } finally {
      setLoadingTask(null);
    }
  };

  const runContentGaps = async () => {
    setLoadingTask('content_gaps');
    try {
      const result = await callAiAdmin('content_gaps', 'اكتشاف الفرص الناقصة', getSiteContext());
      const list = result?.opportunities || (Array.isArray(result) ? result : []);
      setContentGaps(Array.isArray(list) ? list : []);
      cmsToast('تم تحليل فرص المحتوى بنجاح.', 'success');
    } catch (e: any) {
      cmsToast(e?.message || 'حدث خطأ أثناء التحليل.', 'error');
    } finally {
      setLoadingTask(null);
    }
  };

  const PriorityBadge = ({ priority }: { priority: string }) => {
    const colors: Record<string, string> = {
      High: 'bg-red-100 text-red-800',
      Medium: 'bg-yellow-100 text-yellow-800',
      Low: 'bg-green-100 text-green-800',
    };
    const mapped = colors[priority] || colors.Low;
    return <span className={`px-2 py-1 text-xs font-bold rounded-full ${mapped}`}>{priority || 'Low'}</span>;
  };

  const discoveryLinks = [
    { label: 'sitemap.xml (ديناميكي + صور)', href: '/sitemap.xml' },
    { label: 'sitemap-images.xml (خريطة الصور)', href: '/sitemap-images.xml' },
    { label: 'sitemap.json (للأدوات)', href: '/sitemap.json' },
    { label: 'robots.txt (الروبوتات والـ AI)', href: '/robots.txt' },
    { label: 'llms.txt (ملخص AI)', href: '/llms.txt' },
    { label: 'llms-full.txt (مرجع AI كامل)', href: '/llms-full.txt' },
  ];

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-3">
        <Sparkles className="w-7 h-7 text-[#0284C7]" />
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900">ذكاء تحسين محركات البحث والظهور في AI</h1>
          <p className="text-sm text-gray-500 mt-1">
            مؤشرات فورية للروابط الداخلية، أوصاف الصور، خرائط الموقع الديناميكية، وجاهزية الأرشفة لبرامج الذكاء الاصطناعي.
          </p>
        </div>
      </div>

      {/* Live SEO & AI Readiness Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="p-4 rounded-2xl bg-sky-50 border border-sky-200/80">
          <div className="text-xs font-bold text-sky-800">الخدمات بميتا SEO</div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
            {liveStats.servicesWithSeo}/{liveStats.servicesTotal}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200/80">
          <div className="text-xs font-bold text-emerald-800">الخدمات المربوطة داخلياً</div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
            {liveStats.servicesLinked}/{liveStats.servicesTotal}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200/80">
          <div className="text-xs font-bold text-amber-800">الصور بنص Alt</div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
            {liveStats.servicesWithAlt + liveStats.projectsWithAlt}/{liveStats.servicesTotal + liveStats.projectsTotal}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-indigo-50 border border-indigo-200/80">
          <div className="text-xs font-bold text-indigo-800">مقالات مربوطة بخدمات</div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
            {liveStats.blogsLinked}/{liveStats.blogsTotal}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-purple-50 border border-purple-200/80 col-span-2 lg:col-span-1">
          <div className="text-xs font-bold text-purple-800">ملخصات AI جاهزة</div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
            {liveStats.aiSummaries}/{liveStats.totalEntities}
          </div>
        </div>
      </div>

      {/* Live Crawler & AI Discovery Endpoints */}
      <div className="rounded-2xl border border-gray-200 bg-slate-50/80 p-5">
        <div className="flex items-center gap-2 mb-3">
          <Globe className="w-5 h-5 text-[#0284C7]" />
          <h2 className="font-extrabold text-slate-900 text-base">ملفات الزحف والفهرسة التلقائية (تُحدّث تلقائياً مع كل حفظ)</h2>
        </div>
        <div className="flex flex-wrap gap-2">
          {discoveryLinks.map((item) => (
            <a
              key={item.href}
              href={item.href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-gray-200 hover:border-[#0284C7] text-xs font-bold text-slate-800 hover:text-[#0284C7] transition-colors"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>{item.label}</span>
              <ExternalLink className="w-3 h-3 text-slate-400" />
            </a>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl shadow-xs border border-gray-200/80 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
              <Search className="w-5 h-5 text-[#0284C7]" />
              فحص SEO الشامل
            </h2>
            <button
              type="button"
              onClick={runSeoAudit}
              disabled={!!loadingTask}
              className="p-2 bg-sky-50 text-[#0284C7] rounded-lg hover:bg-sky-100 transition disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${loadingTask === 'seo_audit' ? 'animate-spin' : ''}`} />
            </button>
          </div>
          <p className="text-sm text-gray-600 mb-4">
            فحص شامل لاكتشاف نواقص Meta Descriptions والنصوص البديلة والروابط الداخلية وملخصات AI.
          </p>

          {seoAudit ? (
            <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
              {seoAudit.length === 0 ? (
                <p className="text-emerald-600 font-bold text-sm">ممتاز! لم يتم العثور على مشاكل حرجة.</p>
              ) : (
                seoAudit.map((issue, idx) => (
                  <div key={idx} className="p-3 bg-gray-50 border rounded-xl text-sm">
                    <div className="flex justify-between items-start mb-2 gap-2">
                      <span className="font-bold text-gray-800">{issue.type}</span>
                      <PriorityBadge priority={issue.priority} />
                    </div>
                    <p className="text-gray-600 text-xs mb-1">{issue.message}</p>
                    <p className="text-gray-500 text-xs font-mono">{issue.element}</p>
                  </div>
                ))
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={runSeoAudit}
              disabled={!!loadingTask}
              className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-xl transition text-sm disabled:opacity-50"
            >
              {loadingTask === 'seo_audit' ? 'جاري الفحص...' : 'بدء فحص SEO للموقع'}
            </button>
          )}
        </div>

        <div className="bg-white rounded-2xl shadow-xs border border-gray-200/80 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
              <Compass className="w-5 h-5 text-[#0284C7]" />
              الكلمات المفتاحية الذكية
            </h2>
            <button
              type="button"
              onClick={runSeoIntelligence}
              disabled={!!loadingTask}
              className="p-2 bg-sky-50 text-[#0284C7] rounded-lg hover:bg-sky-100 transition disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${loadingTask === 'seo_intelligence' ? 'animate-spin' : ''}`} />
            </button>
          </div>
          <p className="text-sm text-gray-600 mb-4">
            تحليل المحتوى لاقتراح عبارات البحث الأعلى طلباً في قطاع الزجاج المعماري بالرياض.
          </p>

          {seoIntelligence ? (
            <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
              {seoIntelligence.map((topic, idx) => (
                <div key={idx} className="p-3 bg-gray-50 border rounded-xl text-sm">
                  <div className="flex justify-between items-start mb-2 gap-2">
                    <span className="font-bold text-gray-800">{topic.keyword}</span>
                    <span className="px-2 py-1 bg-sky-100 text-sky-800 text-[10px] font-bold rounded-full">
                      {topic.intent}
                    </span>
                  </div>
                  <p className="text-gray-500 text-xs mt-1">
                    الصفحة المقترحة: <span className="font-semibold">{topic.suggestedPage}</span>
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <button
              type="button"
              onClick={runSeoIntelligence}
              disabled={!!loadingTask}
              className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-xl transition text-sm disabled:opacity-50"
            >
              {loadingTask === 'seo_intelligence' ? 'جاري التحليل...' : 'بدء تحليل الكلمات المفتاحية'}
            </button>
          )}
        </div>

        <div className="bg-white rounded-2xl shadow-xs border border-gray-200/80 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
              <FileText className="w-5 h-5 text-[#0284C7]" />
              فرص المحتوى الجديدة
            </h2>
            <button
              type="button"
              onClick={runContentGaps}
              disabled={!!loadingTask}
              className="p-2 bg-sky-50 text-[#0284C7] rounded-lg hover:bg-sky-100 transition disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${loadingTask === 'content_gaps' ? 'animate-spin' : ''}`} />
            </button>
          </div>
          <p className="text-sm text-gray-600 mb-4">
            اكتشاف صفحات الخدمات أو المقالات التي يبحث عنها العملاء لتعزيز تصدرك في نتائج البحث.
          </p>

          {contentGaps ? (
            <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
              {contentGaps.map((gap, idx) => (
                <div key={idx} className="p-3 bg-gray-50 border rounded-xl text-sm">
                  <div className="flex justify-between items-start mb-2 gap-2">
                    <span className="font-bold text-gray-800">{gap.topic}</span>
                    <PriorityBadge priority={gap.expectedImpact || 'Medium'} />
                  </div>
                  <p className="text-gray-600 text-xs mb-1">{gap.missingContent}</p>
                  <p className="text-[#0284C7] text-[11px] font-bold">التوصية: {gap.recommendation}</p>
                </div>
              ))}
            </div>
          ) : (
            <button
              type="button"
              onClick={runContentGaps}
              disabled={!!loadingTask}
              className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-xl transition text-sm disabled:opacity-50"
            >
              {loadingTask === 'content_gaps' ? 'جاري الاكتشاف...' : 'اكتشاف فرص المحتوى'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
