import { useEffect, useMemo, useState } from 'react';
import { Plus, Edit2, Trash2, Eye, EyeOff, Star, Copy, Upload, X, Sparkles, Loader2, Save, RotateCcw } from 'lucide-react';
import imageCompression from 'browser-image-compression';
import { v4 as uuidv4 } from 'uuid';
import { supabase, saveContent } from '../../lib/supabase';
import { useContent } from '../../contexts/ContentContext';
import { safeParseJson } from '../../lib/safeJson';
import { cmsConfirm, cmsToast } from '../../lib/cmsNotify';
import type { Content, PortfolioProject } from './types';
import GalleryImagesEditor from './GalleryImagesEditor';
import RelationPicker, { RelationOption } from './RelationPicker';
import {
  DEFAULT_SERVICES_CATALOG,
  DEFAULT_PORTFOLIO_CATALOG,
  DEFAULT_BLOG_CATALOG,
  mergePortfolioForCms,
  normalizeGalleryImages,
  normalizeSlug,
  parseStringArray,
} from '../../data/seoCatalog';

type CmsPortfolioProject = PortfolioProject & { _isDefault?: boolean; isDeleted?: boolean };

interface Props {
  contents: Content[];
  fetchContents: () => void | Promise<void>;
  token: string | null;
}

const CATEGORIES = [
  'واجهات هيكلية',
  'واجهات زجاجية',
  'زجاج ذكي',
  'زجاج سيكوريت',
  'أبواب زجاجية',
  'كبائن شاور',
  'مرايا',
  'قواطع مكتبية',
  'درابزين كريستال',
  'سكني',
  'تجاري',
  'أخرى',
];

const emptyProject = (): PortfolioProject => ({
  id: uuidv4(),
  slug: '',
  title: '',
  category: CATEGORIES[0],
  description: '',
  location: '',
  serviceType: '',
  client: '',
  completionDate: '',
  materialsUsed: '',
  coverImage: '',
  imageAlt: '',
  imageTitle: '',
  imageDescription: '',
  galleryImages: [],
  galleryMeta: [],
  relatedServices: [],
  relatedBlogs: [],
  isFeatured: false,
  isHidden: false,
  order: 0,
  seoTitle: '',
  seoDescription: '',
  seoKeywords: '',
  seoCanonical: '',
  seoImage: '',
  seoImageAlt: '',
  focusTopic: '',
  searchIntent: 'commercial',
  summaryForAI: '',
  seoNoIndex: false,
  beforeImage: '',
  afterImage: '',
});

export default function PortfolioManagerV2({ contents, fetchContents, token }: Props) {
  const { updateContent, refreshContent } = useContent();
  const row = contents.find((item) => item.key === 'premium_portfolio_projects');
  const [projects, setProjects] = useState<CmsPortfolioProject[]>([]);
  const [editing, setEditing] = useState<CmsPortfolioProject | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState('');
  const [aiBusy, setAiBusy] = useState('');

  useEffect(() => {
    const raw = safeParseJson<CmsPortfolioProject[]>(row?.body, []);
    const merged = mergePortfolioForCms(Array.isArray(raw) ? raw : []);
    setProjects(merged.sort((a: any, b: any) => (a.order || 0) - (b.order || 0)));
  }, [row?.body]);

  const serviceOptions: RelationOption[] = useMemo(() => {
    const map = new Map<string, RelationOption>();
    DEFAULT_SERVICES_CATALOG.forEach((s) => map.set(s.slug, { value: s.slug, label: s.title, subtitle: s.subtitle }));
    const cmsServices = safeParseJson<any[]>(contents.find((c) => c.key === 'services_items')?.body, []);
    if (Array.isArray(cmsServices)) {
      cmsServices.forEach((s) => {
        if (!s?.title) return;
        const val = s.slug || normalizeSlug(s.title);
        map.set(val, { value: val, label: s.title });
      });
    }
    return Array.from(map.values());
  }, [contents]);

  const blogOptions: RelationOption[] = useMemo(() => {
    const map = new Map<string, RelationOption>();
    DEFAULT_BLOG_CATALOG.forEach((b) => map.set(b.slug, { value: b.slug, label: b.title, subtitle: b.category }));
    const cmsBlogs = safeParseJson<any[]>(contents.find((c) => c.key === 'blog_items')?.body, []);
    if (Array.isArray(cmsBlogs)) {
      cmsBlogs.forEach((b) => {
        if (!b?.title) return;
        const val = b.slug || normalizeSlug(b.title);
        map.set(val, { value: val, label: b.title });
      });
    }
    return Array.from(map.values());
  }, [contents]);

  const slugConflict = useMemo(
    () => (editing ? projects.some((project) => project.id !== editing.id && project.slug === editing.slug) : false),
    [editing, projects]
  );

  const persist = async (next: CmsPortfolioProject[], successMessage?: string) => {
    setSaving(true);
    try {
      const normalized = next.map((project, index) => {
        const { _isDefault, ...clean } = project;
        return { ...clean, order: index };
      });
      const body = JSON.stringify(normalized);
      await saveContent('premium_portfolio_projects', 'Premium Portfolio Projects', 'json', body);
      setProjects(mergePortfolioForCms(normalized).sort((a: any, b: any) => (a.order || 0) - (b.order || 0)));
      updateContent('premium_portfolio_projects', body);
      await Promise.all([fetchContents(), refreshContent()]);
      cmsToast(successMessage || 'تم حفظ المشاريع وتحديث خريطة الموقع التلقائية بنجاح.', 'success');
      return true;
    } catch (error) {
      console.error(error);
      cmsToast('تعذر حفظ المشاريع.', 'error');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const uploadOne = async (file: File) => {
    const compressed = await imageCompression(file, {
      maxSizeMB: 0.75,
      maxWidthOrHeight: 1600,
      fileType: 'image/webp',
      initialQuality: 0.82,
      useWebWorker: false,
    });
    const fileName = `${uuidv4()}.webp`;
    const { error: uploadError } = await supabase.storage
      .from('media')
      .upload(fileName, compressed, { contentType: 'image/webp' });
    if (uploadError) throw uploadError;
    const { data } = supabase.storage.from('media').getPublicUrl(fileName);
    const record = {
      name: file.name.replace(/\.[^.]+$/, '.webp'),
      url: data.publicUrl,
      storage_path: `media/${fileName}`,
      type: 'image',
      size: compressed.size,
    };
    const { error: dbError } = await supabase.from('media').insert(record);
    if (dbError) {
      await supabase.storage.from('media').remove([fileName]);
      throw dbError;
    }
    return data.publicUrl;
  };

  const uploadField = async (files: FileList | null, field: 'coverImage' | 'beforeImage' | 'afterImage' | 'seoImage') => {
    if (!editing || !files?.length) return;
    setUploading(field);
    try {
      const url = await uploadOne(files[0]);
      setEditing({ ...editing, [field]: url });
      cmsToast('تم رفع وضغط الصورة بصيغة WebP بنجاح.', 'success');
    } catch (error) {
      console.error(error);
      cmsToast('فشل رفع الصورة.', 'error');
    } finally {
      setUploading('');
    }
  };

  const runAi = async (task: 'improve' | 'seo') => {
    if (!editing) return;
    setAiBusy(task);
    try {
      const bearer = token || (await supabase.auth.getSession()).data.session?.access_token || '';
      const response = await fetch('/api/ai/admin', {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${bearer}` },
        body: JSON.stringify({ task, title: editing.title, content: editing.description }),
      });

      let data: any = {};
      const textRes = await response.text();
      try {
        data = JSON.parse(textRes);
      } catch {
        // ignore
      }
      if (!response.ok) throw new Error(data.error || 'AI failed');
      if (task === 'seo') {
        const parsed = safeParseJson<any>(data.result, {});
        setEditing({
          ...editing,
          seoTitle: parsed.metaTitle || parsed.title || editing.seoTitle,
          seoDescription: parsed.metaDescription || parsed.description || editing.seoDescription,
          seoKeywords: parsed.keywords || editing.seoKeywords,
        });
        cmsToast('تم إنشاء بيانات SEO للمشروع.', 'success');
      } else {
        setEditing({ ...editing, description: data.result });
        cmsToast('تم تحسين وصف المشروع.', 'success');
      }
    } catch (error) {
      console.error(error);
      cmsToast(error instanceof Error ? error.message : 'تعذر تشغيل AI', 'error');
    } finally {
      setAiBusy('');
    }
  };

  const saveEditing = async () => {
    if (!editing) return;
    const title = editing.title.trim();
    const slug = normalizeSlug(editing.slug || title);
    if (!title || !slug) {
      cmsToast('أدخل عنوان المشروع ورابط Slug صالحاً.', 'error');
      return;
    }
    if (projects.some((project) => project.id !== editing.id && project.slug === slug)) {
      cmsToast('هذا الـ Slug مستخدم في مشروع آخر.', 'error');
      return;
    }
    const metaList = editing.galleryMeta || [];
    const clean: PortfolioProject = {
      ...editing,
      title,
      slug,
      galleryImages: metaList.length > 0 ? metaList.map((m) => m.url) : editing.galleryImages || [],
      galleryMeta: metaList,
    };
    const exists = projects.some((project) => project.id === clean.id);
    const next = exists
      ? projects.map((project) => (project.id === clean.id ? clean : project))
      : [...projects, { ...clean, order: projects.length }];
    if (await persist(next)) setEditing(null);
  };

  const toggle = (project: PortfolioProject, key: 'isHidden' | 'isFeatured') =>
    persist(projects.map((p) => (p.id === project.id ? { ...p, [key]: !p[key] } : p)));

  const duplicate = (project: PortfolioProject) => {
    const copy = {
      ...project,
      id: uuidv4(),
      title: `${project.title} (نسخة)`,
      slug: `${project.slug}-copy-${Date.now().toString().slice(-4)}`,
      order: projects.length,
    };
    persist([...projects, copy]);
  };

  const rawSavedProjects = useMemo(() => {
    const parsed = safeParseJson<CmsPortfolioProject[]>(row?.body, []);
    return Array.isArray(parsed) ? parsed : [];
  }, [row?.body]);

  const remove = async (project: CmsPortfolioProject) => {
    const ok = await cmsConfirm(`هل تريد حذف مشروع "${project.title}" نهائياً من الموقع؟`, {
      confirmText: 'حذف المشروع',
      danger: true,
    });
    if (!ok) return;
    const isDefaultCatalog = DEFAULT_PORTFOLIO_CATALOG.some(
      (d) => d.id === project.id || normalizeSlug(d.slug) === normalizeSlug(project.slug)
    );
    if (isDefaultCatalog) {
      const without = rawSavedProjects.filter(
        (p) => p.id !== project.id && normalizeSlug(p.slug) !== normalizeSlug(project.slug)
      );
      const tombstone: CmsPortfolioProject = {
        ...project,
        isHidden: true,
        isDeleted: true,
      };
      await persist([...without, tombstone], 'تم حذف المشروع وإزالته من الموقع بنجاح.');
    } else {
      const next = projects.filter((p) => p.id !== project.id);
      await persist(next, 'تم حذف المشروع بنجاح.');
    }
  };

  const handleRestoreDefaults = async () => {
    const ok = await cmsConfirm('هل تريد استعادة جميع المشاريع الافتراضية المعروضة وإظهارها مجدداً؟', {
      confirmText: 'استعادة المشاريع',
      danger: false,
    });
    if (!ok) return;
    const customOnly = rawSavedProjects.filter(
      (p) =>
        !p.isDeleted &&
        !DEFAULT_PORTFOLIO_CATALOG.some(
          (d) => d.id === p.id || normalizeSlug(d.slug) === normalizeSlug(p.slug)
        )
    );
    const mergedAll = [...DEFAULT_PORTFOLIO_CATALOG.map((d) => ({ ...d, isHidden: false, isDeleted: false } as CmsPortfolioProject)), ...customOnly];
    await persist(mergedAll, 'تمت استعادة جميع المشاريع الافتراضية وحفظها بنجاح.');
  };

  if (editing) {
    return (
      <div className="bg-white border rounded-2xl p-6 space-y-6" dir="rtl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-extrabold">
              {projects.some((p) => p.id === editing.id) ? 'تعديل المشروع' : 'إضافة مشروع جديد'}
            </h2>
            <p className="text-sm text-gray-500">ارفع الصور (تُضغط تلقائياً WebP)، اربط الخدمات والمقالات، وأكمل SEO.</p>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => setEditing(null)} className="px-4 py-2 border rounded-xl font-bold">
              إلغاء
            </button>
            <button
              type="button"
              disabled={saving || slugConflict}
              onClick={saveEditing}
              className="px-5 py-2 bg-[#0284C7] text-white rounded-xl font-bold flex items-center gap-2 disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {saving ? 'جاري الحفظ...' : 'حفظ المشروع'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Text
            label="العنوان"
            value={editing.title}
            onChange={(v) => setEditing({ ...editing, title: v, slug: editing.slug || normalizeSlug(v) })}
          />
          <div>
            <Text
              label="الرابط المختصر (Slug)"
              value={editing.slug}
              dir="ltr"
              onChange={(v) => setEditing({ ...editing, slug: normalizeSlug(v) })}
            />
            {slugConflict && <p className="text-xs text-red-600 mt-1">Slug مكرر.</p>}
          </div>
          <div>
            <label className="label">التصنيف</label>
            <select
              className="input"
              value={editing.category}
              onChange={(e) => setEditing({ ...editing, category: e.target.value })}
            >
              {CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
          <Text label="نوع الخدمة" value={editing.serviceType} onChange={(v) => setEditing({ ...editing, serviceType: v })} />
          <Text label="الموقع / الحي بالرياض" value={editing.location} onChange={(v) => setEditing({ ...editing, location: v })} />
          <Text label="العميل" value={editing.client} onChange={(v) => setEditing({ ...editing, client: v })} />
          <Text label="تاريخ الانتهاء" value={editing.completionDate} onChange={(v) => setEditing({ ...editing, completionDate: v })} />
          <Text label="المواد المستخدمة" value={editing.materialsUsed} onChange={(v) => setEditing({ ...editing, materialsUsed: v })} />
        </div>

        <div>
          <label className="label">وصف المشروع التفصيلي</label>
          <textarea
            className="input min-h-32"
            value={editing.description}
            onChange={(e) => setEditing({ ...editing, description: e.target.value })}
          />
          <button
            type="button"
            disabled={!!aiBusy}
            onClick={() => runAi('improve')}
            className="mt-2 px-3.5 py-2 border rounded-xl text-sm font-bold flex gap-2 items-center hover:bg-gray-50"
          >
            <Sparkles className="w-4 h-4 text-[#0284C7]" />
            {aiBusy === 'improve' ? <Loader2 className="w-4 h-4 animate-spin" /> : 'تحسين النص بالذكاء الاصطناعي'}
          </button>
        </div>

        {/* Cover & Before/After with Alt/Title/Description */}
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <ImageUpload
              label="صورة الغلاف الرئيسية (WebP)"
              value={editing.coverImage}
              busy={uploading === 'coverImage'}
              onUrlChange={(url) => setEditing({ ...editing, coverImage: url })}
              onFiles={(f) => uploadField(f, 'coverImage')}
              onClear={() => setEditing({ ...editing, coverImage: '' })}
            />
            <ImageUpload
              label="صورة قبل التنفيذ (اختياري)"
              value={editing.beforeImage || ''}
              busy={uploading === 'beforeImage'}
              onUrlChange={(url) => setEditing({ ...editing, beforeImage: url })}
              onFiles={(f) => uploadField(f, 'beforeImage')}
              onClear={() => setEditing({ ...editing, beforeImage: '' })}
            />
            <ImageUpload
              label="صورة بعد التنفيذ (اختياري)"
              value={editing.afterImage || ''}
              busy={uploading === 'afterImage'}
              onUrlChange={(url) => setEditing({ ...editing, afterImage: url })}
              onFiles={(f) => uploadField(f, 'afterImage')}
              onClear={() => setEditing({ ...editing, afterImage: '' })}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 border border-slate-200 p-4 rounded-xl">
            <Text
              label="النص البديل لصورة الغلاف (Alt Text)"
              value={editing.imageAlt || ''}
              onChange={(v) => setEditing({ ...editing, imageAlt: v })}
            />
            <Text
              label="عنوان صورة الغلاف (Image Title)"
              value={editing.imageTitle || ''}
              onChange={(v) => setEditing({ ...editing, imageTitle: v })}
            />
            <div className="md:col-span-2">
              <label className="label">وصف صورة الغلاف لمحركات البحث والذكاء الاصطناعي</label>
              <textarea
                className="input h-20"
                value={editing.imageDescription || ''}
                onChange={(e) => setEditing({ ...editing, imageDescription: e.target.value })}
              />
            </div>
          </div>
        </div>

        {/* Rich Gallery Editor with WebP compression & per-image SEO */}
        <GalleryImagesEditor
          label="معرض صور المشروع (رفع WebP + Alt/Title/Description لكل صورة)"
          items={normalizeGalleryImages(editing.galleryMeta?.length ? editing.galleryMeta : editing.galleryImages, editing.galleryMeta, editing.title)}
          defaultTitlePrefix={editing.title}
          onChange={(nextMeta) =>
            setEditing({
              ...editing,
              galleryMeta: nextMeta,
              galleryImages: nextMeta.map((m) => m.url),
            })
          }
        />

        {/* Internal Linking */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <RelationPicker
            label="ربط المشروع بالخدمات"
            options={serviceOptions}
            selected={parseStringArray(editing.relatedServices)}
            onChange={(next) => setEditing({ ...editing, relatedServices: next })}
          />
          <RelationPicker
            label="ربط المشروع بمقالات ذات صلة"
            options={blogOptions}
            selected={parseStringArray(editing.relatedBlogs)}
            onChange={(next) => setEditing({ ...editing, relatedBlogs: next })}
          />
        </div>

        {/* Full SEO & AI Settings */}
        <div className="border-t pt-5 space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="font-extrabold">إعدادات SEO والظهور في الذكاء الاصطناعي للمشروع</h3>
            <button
              type="button"
              disabled={!!aiBusy}
              onClick={() => runAi('seo')}
              className="px-3.5 py-2 border rounded-xl text-sm font-bold flex gap-2 items-center hover:bg-gray-50"
            >
              <Sparkles className="w-4 h-4 text-[#0284C7]" />
              {aiBusy === 'seo' ? <Loader2 className="w-4 h-4 animate-spin" /> : 'إنشاء SEO بـ AI'}
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Text label="Meta Title (30–60 حرف)" value={editing.seoTitle || ''} onChange={(v) => setEditing({ ...editing, seoTitle: v })} />
            <Text label="Keywords وكلمات البحث" value={editing.seoKeywords || ''} onChange={(v) => setEditing({ ...editing, seoKeywords: v })} />
            <Text label="موضوع البحث (Focus Topic)" value={editing.focusTopic || ''} onChange={(v) => setEditing({ ...editing, focusTopic: v })} />
            <div>
              <label className="label">نية البحث (Search Intent)</label>
              <select
                className="input"
                value={editing.searchIntent || 'commercial'}
                onChange={(e) => setEditing({ ...editing, searchIntent: e.target.value as any })}
              >
                <option value="commercial">مقارنة وبحث تجاري (Commercial)</option>
                <option value="transactional">شرائية / طلب خدمة (Transactional)</option>
                <option value="informational">معرفية / دراسة حالة (Informational)</option>
              </select>
            </div>
            <Text label="Canonical URL (اختياري)" dir="ltr" value={editing.seoCanonical || ''} onChange={(v) => setEditing({ ...editing, seoCanonical: v })} />
            <Text label="وصف صورة المشاركة (OG Image Alt)" value={editing.seoImageAlt || ''} onChange={(v) => setEditing({ ...editing, seoImageAlt: v })} />
            <div className="md:col-span-2">
              <label className="label">Meta Description (120–160 حرف)</label>
              <textarea
                className="input"
                value={editing.seoDescription || ''}
                onChange={(e) => setEditing({ ...editing, seoDescription: e.target.value })}
              />
            </div>
            <div className="md:col-span-2">
              <label className="label">ملخص مباشر لمحركات الذكاء الاصطناعي (AI Summary)</label>
              <textarea
                className="input h-20"
                placeholder="جملة أو جملتان تلخص المشروع والموقع والمواد المستخدمة لتسهيل الاقتباس في ChatGPT و Google AI..."
                value={editing.summaryForAI || ''}
                onChange={(e) => setEditing({ ...editing, summaryForAI: e.target.value })}
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-6 font-bold text-sm">
          <label className="flex gap-2 items-center cursor-pointer">
            <input
              type="checkbox"
              checked={editing.isFeatured}
              onChange={(e) => setEditing({ ...editing, isFeatured: e.target.checked })}
            />
            مشروع مميز (يظهر بالصفحة الرئيسية)
          </label>
          <label className="flex gap-2 items-center cursor-pointer">
            <input
              type="checkbox"
              checked={editing.isHidden}
              onChange={(e) => setEditing({ ...editing, isHidden: e.target.checked })}
            />
            إخفاء مؤقتاً
          </label>
          <label className="flex gap-2 items-center cursor-pointer">
            <input
              type="checkbox"
              checked={!!editing.seoNoIndex}
              onChange={(e) => setEditing({ ...editing, seoNoIndex: e.target.checked })}
            />
            منع الأرشفة (NoIndex)
          </label>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white border rounded-2xl p-6" dir="rtl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-2xl font-extrabold">إدارة معرض الأعمال والمشاريع</h2>
          <p className="text-sm text-gray-500 mt-1">
            تحكم كامل بالمشاريع، معارض الصور WebP، الـ Alt/الوصف، ربط الخدمات، وتحديث خريطة الموقع تلقائياً.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={() => persist(projects, 'تمت مزامنة وحفظ جميع المشاريع بنجاح.')}
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-xl font-bold flex gap-2 items-center text-sm transition-colors disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            حفظ ومزامنة الكل
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleRestoreDefaults}
            className="border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 px-4 py-2.5 rounded-xl font-bold flex gap-2 items-center text-sm transition-colors disabled:opacity-50"
          >
            <RotateCcw className="w-4 h-4" />
            استعادة الافتراضي
          </button>
          <button
            type="button"
            onClick={() => setEditing({ ...emptyProject(), order: projects.length })}
            className="bg-[#0284C7] hover:bg-[#0369A1] text-white px-5 py-2.5 rounded-xl font-bold flex gap-2 items-center w-fit transition-colors"
          >
            <Plus className="w-5 h-5" />
            إضافة مشروع
          </button>
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {projects.map((project) => (
          <div key={project.id} className="border rounded-2xl overflow-hidden bg-white hover:shadow-md transition-shadow">
            <div className="aspect-video bg-gray-100 relative">
              {project.coverImage ? (
                <img src={project.coverImage} alt={project.imageAlt || project.title} className="w-full h-full object-cover" />
              ) : (
                <div className="h-full flex items-center justify-center text-gray-400">بدون صورة</div>
              )}
              {project._isDefault && (
                <span className="absolute top-2 right-2 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50/95 text-amber-800 border border-amber-200 shadow-sm">
                  محتوى فعلي افتراضي
                </span>
              )}
            </div>
            <div className="p-4">
              <div className="flex justify-between gap-3">
                <div>
                  <h3 className="font-bold text-slate-900">{project.title}</h3>
                  <p className="text-xs text-gray-500 mt-1">/{project.slug}</p>
                </div>
                <div className="flex gap-1">
                  {project.isFeatured && <Star className="w-4 h-4 text-amber-500 fill-current" />}
                  {project.isHidden && <EyeOff className="w-4 h-4 text-gray-500" />}
                </div>
              </div>
              <p className="text-sm text-gray-500 mt-2 line-clamp-2">{project.description}</p>
              <div className="flex flex-wrap gap-1.5 mt-3 text-[11px] font-semibold">
                <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                  صور: {(project.galleryMeta?.length || project.galleryImages?.length || 0) + (project.coverImage ? 1 : 0)}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-sky-50 text-sky-800 border border-sky-200">
                  خدمات مربوطة: {parseStringArray(project.relatedServices).length}
                </span>
                {project.imageAlt && (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Alt ✓
                  </span>
                )}
              </div>
              <div className="flex gap-1.5 mt-4 flex-wrap">
                <IconButton
                  title="تعديل"
                  onClick={() =>
                    setEditing({
                      ...project,
                      galleryImages: [...(project.galleryImages || [])],
                      galleryMeta: normalizeGalleryImages(
                        project.galleryMeta?.length ? project.galleryMeta : project.galleryImages,
                        project.galleryMeta,
                        project.title
                      ),
                    })
                  }
                >
                  <Edit2 />
                </IconButton>
                <IconButton title={project.isHidden ? 'إظهار' : 'إخفاء'} onClick={() => toggle(project, 'isHidden')}>
                  {project.isHidden ? <Eye /> : <EyeOff />}
                </IconButton>
                <IconButton title="مميز" onClick={() => toggle(project, 'isFeatured')}>
                  <Star />
                </IconButton>
                <IconButton title="نسخ" onClick={() => duplicate(project)}>
                  <Copy />
                </IconButton>
                <IconButton title="حذف" danger onClick={() => remove(project)}>
                  <Trash2 />
                </IconButton>
              </div>
            </div>
          </div>
        ))}
        {projects.length === 0 && (
          <div className="md:col-span-2 xl:col-span-3 text-center py-12 text-gray-500">
            لا توجد مشاريع مضافة حالياً. اضغط "إضافة مشروع" للبدء.
          </div>
        )}
      </div>
    </div>
  );
}

function Text({
  label,
  value,
  onChange,
  dir,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  dir?: string;
}) {
  return (
    <div>
      <label className="label">{label}</label>
      <input className="input" dir={dir} value={value || ''} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

function ImageUpload({
  label,
  value,
  onUrlChange,
  onFiles,
  onClear,
  busy,
}: {
  label: string;
  value: string;
  onUrlChange: (url: string) => void;
  onFiles: (f: FileList | null) => void;
  onClear: () => void;
  busy: boolean;
}) {
  return (
    <div className="space-y-2">
      <label className="label">{label}</label>
      <input
        type="url"
        placeholder="رابط الصورة أو ارفع من الأسفل"
        dir="ltr"
        className="input text-xs text-left"
        value={value}
        onChange={(e) => onUrlChange(e.target.value)}
      />
      {value ? (
        <div className="relative aspect-video">
          <img src={value} alt={label} className="w-full h-full object-cover rounded-xl border" />
          <button
            type="button"
            onClick={onClear}
            className="absolute top-2 left-2 bg-black/70 text-white rounded-full p-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <label className="aspect-video border-2 border-dashed border-gray-300 rounded-xl flex flex-col items-center justify-center cursor-pointer hover:bg-gray-50">
          <Upload className="w-6 h-6 text-[#0284C7] mb-2" />
          <span className="text-sm font-bold text-gray-600">{busy ? 'جاري الضغط WebP...' : 'رفع وضغط WebP'}</span>
          <input type="file" accept="image/*" className="hidden" onChange={(e) => onFiles(e.target.files)} />
        </label>
      )}
    </div>
  );
}

function IconButton({
  title,
  onClick,
  children,
  danger,
}: {
  title: string;
  onClick: () => void;
  children: any;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className={`p-2 rounded-lg border ${
        danger ? 'text-red-600 hover:bg-red-50 border-red-100' : 'text-gray-600 hover:bg-gray-50 border-gray-200'
      } [&>svg]:w-4 [&>svg]:h-4`}
    >
      {children}
    </button>
  );
}
