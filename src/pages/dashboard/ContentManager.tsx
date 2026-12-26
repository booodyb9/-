import { memo, useState, useCallback, useMemo } from 'react';
import { Edit3, Save, RotateCcw } from 'lucide-react';
import SafeQuill from '../../components/SafeQuill';
import { Content } from './types';
import ArrayEditor, { ArrayFieldSchema } from './ArrayEditor';
import { useContent } from '../../contexts/ContentContext';
import { saveContent } from '../../lib/supabase';
import { cmsConfirm, cmsToast } from '../../lib/cmsNotify';
import { safeParseJson } from '../../lib/safeJson';
import {
  DEFAULT_SERVICES_CATALOG,
  DEFAULT_PORTFOLIO_CATALOG,
  DEFAULT_BLOG_CATALOG,
  normalizeSlug,
} from '../../data/seoCatalog';
import {
  getDefaultSectionBody,
  getMergedSectionBody,
  getSectionStatus,
} from '../../data/cmsDefaults';
import type { RelationOption } from './RelationPicker';

interface ContentManagerProps {
  contents: Content[];
  fetchContents: () => void;
  token: string | null;
  filterKeys?: string[];
}

type SectionType = 'rich_text' | 'array';

interface Section {
  key: string;
  title: string;
  type: SectionType;
  schema?: ArrayFieldSchema[];
}

const SEARCH_INTENT_OPTIONS = [
  { value: 'transactional', label: 'شرائية / طلب خدمة (Transactional)' },
  { value: 'commercial', label: 'مقارنة وبحث تجاري (Commercial)' },
  { value: 'informational', label: 'معرفية / دليل إرشادي (Informational)' },
];

export const SECTIONS: Section[] = [
  {
    key: 'brand_intro',
    title: 'مقدمة العلامة التجارية (Intro)',
    type: 'array',
    schema: [
      { key: 'enabled', label: 'تفعيل المقدمة', type: 'boolean' },
      { key: 'logoUrl', label: 'شعار المقدمة', type: 'image' },
      { key: 'audioUrl', label: 'ملف التعليق الصوتي (URL أو مسار ثابت)', type: 'text' },
      { key: 'title', label: 'عنوان المقدمة', type: 'text' },
      { key: 'duration', label: 'مدة المقدمة بالملي ثانية (مثال: 2500)', type: 'number' },
    ],
  },
  { key: 'hero_content', title: 'الرئيسية (نصوص البانر)', type: 'rich_text' },
  {
    key: 'hero_images',
    title: 'صور الهيرو (مع تحسين Alt & Title)',
    type: 'array',
    schema: [
      { key: 'url', label: 'رابط الصورة', type: 'image' },
      { key: 'alt', label: 'النص البديل للصورة (Alt Text)', type: 'text' },
      { key: 'seoImageTitle', label: 'عنوان الصورة (SEO Image Title)', type: 'text' },
      { key: 'imageDescription', label: 'وصف الصورة لمحركات البحث والذكاء الاصطناعي', type: 'textarea' },
      { key: 'visible', label: 'إظهار الصورة (مرئية للزوار)', type: 'boolean' },
      { key: 'isDefault', label: 'تحديد كصورة رئيسية (Default)', type: 'boolean' },
      { key: 'title', label: 'عنوان الشريحة (اختياري)', type: 'text' },
      { key: 'description', label: 'وصف الشريحة (اختياري)', type: 'textarea' },
      { key: 'ctaText', label: 'نص الزر الأساسي (اختياري)', type: 'text' },
      { key: 'ctaLink', label: 'رابط الزر (اختياري)', type: 'text' },
    ],
  },
  { key: 'services_intro', title: 'مقدمة الخدمات', type: 'rich_text' },
  {
    key: 'services_items',
    title: 'قائمة الخدمات (مع معرض صور + مشاريع + مقالات + روابط داخلية + SEO كامل)',
    type: 'array',
    schema: [
      { key: 'title', label: 'عنوان الخدمة', type: 'text' },
      { key: 'slug', label: 'الرابط المختصر (Slug)', type: 'text', placeholder: 'مثال: واجهات-زجاجية' },
      { key: 'subtitle', label: 'عنوان فرعي بالإنجليزية (اختياري للبطاقة)', type: 'text' },
      { key: 'description', label: 'وصف الخدمة المختصر', type: 'textarea' },
      { key: 'full_description', label: 'محتوى الخدمة التفصيلي (HTML/نص غني للـ SEO)', type: 'rich_text' },
      { key: 'image', label: 'الصورة الرئيسية للخدمة (تُضغط WebP)', type: 'image' },
      { key: 'imageAlt', label: 'النص البديل للصورة الرئيسية (Alt Text)', type: 'text' },
      { key: 'imageTitle', label: 'عنوان الصورة الرئيسية (Image Title)', type: 'text' },
      { key: 'imageDescription', label: 'وصف الصورة الرئيسية لمحركات البحث', type: 'textarea' },
      { key: 'bgImage', label: 'صورة الخلفية (اختياري)', type: 'image' },
      { key: 'galleryImages', label: 'معرض صور الخدمة (رفع WebP + Alt/Title/Description لكل صورة)', type: 'gallery' },
      { key: 'relatedProjects', label: 'ربط مشاريع داخل هذه الخدمة', type: 'relation', relationGroup: 'projects' },
      { key: 'relatedBlogs', label: 'ربط مقالات داخل هذه الخدمة', type: 'relation', relationGroup: 'blogs' },
      { key: 'relatedServices', label: 'ربط خدمات ذات صلة ببعضها (روابط داخلية)', type: 'relation', relationGroup: 'services' },
      { key: 'faqs', label: 'الأسئلة الشائعة الخاصة بالخدمة (FAQ Schema)', type: 'faqs' },
      { key: 'focusTopic', label: 'موضوع البحث المستهدف (Focus Topic)', type: 'text' },
      { key: 'searchIntent', label: 'نية البحث (Search Intent)', type: 'select', options: SEARCH_INTENT_OPTIONS },
      { key: 'summaryForAI', label: 'ملخص مباشر لبرامج الذكاء الاصطناعي (AI Answer Summary)', type: 'textarea' },
      { key: 'seoTitle', label: 'Meta Title (30–60 حرف)', type: 'text' },
      { key: 'seoDescription', label: 'Meta Description (120–160 حرف)', type: 'textarea' },
      { key: 'seoKeywords', label: 'SEO كلمات مفتاحية ومواضيع بحث', type: 'text' },
      { key: 'seoCanonical', label: 'SEO Canonical URL (اختياري)', type: 'text' },
      { key: 'seoImage', label: 'SEO OG Image', type: 'image' },
      { key: 'seoImageAlt', label: 'وصف صورة المشاركة (OG Image Alt)', type: 'text' },
      { key: 'icon', label: 'اسم الأيقونة (اختياري)', type: 'text' },
      { key: 'isHidden', label: 'إخفاء الخدمة مؤقتاً', type: 'boolean' },
      { key: 'seoNoIndex', label: 'منع الأرشفة (NoIndex)', type: 'boolean' },
    ],
  },
  { key: 'features_intro', title: 'مقدمة المميزات (لماذا تختارنا)', type: 'rich_text' },
  {
    key: 'features_items',
    title: 'قائمة المميزات',
    type: 'array',
    schema: [
      { key: 'title', label: 'العنوان', type: 'text' },
      { key: 'description', label: 'الوصف', type: 'textarea' },
      { key: 'icon', label: 'اسم الأيقونة (مثال: Shield)', type: 'text' },
    ],
  },
  {
    key: 'features_image',
    title: 'صورة لماذا تختارنا',
    type: 'array',
    schema: [
      { key: 'image', label: 'رابط الصورة', type: 'image' },
      { key: 'imageAlt', label: 'النص البديل (Alt Text)', type: 'text' },
      { key: 'seoTitle', label: 'SEO عنوان', type: 'text' },
      { key: 'seoDescription', label: 'SEO وصف', type: 'textarea' },
      { key: 'seoKeywords', label: 'SEO كلمات مفتاحية', type: 'text' },
      { key: 'seoCanonical', label: 'SEO Canonical URL', type: 'text' },
      { key: 'seoImage', label: 'SEO OG Image', type: 'image' },
      { key: 'seoNoIndex', label: 'منع الأرشفة (NoIndex)', type: 'boolean' },
    ],
  },
  {
    key: 'process_items',
    title: 'خطوات العمل',
    type: 'array',
    schema: [
      { key: 'title', label: 'عنوان الخطوة', type: 'text' },
      { key: 'description', label: 'وصف الخطوة', type: 'textarea' },
    ],
  },
  {
    key: 'trusted_partners',
    title: 'شركاء النجاح',
    type: 'array',
    schema: [
      { key: 'name', label: 'اسم الشريك', type: 'text' },
      { key: 'logo', label: 'شعار الشريك (رابط الصورة)', type: 'image' },
    ],
  },
  {
    key: 'gallery_items',
    title: 'معرض الأعمال (الصور)',
    type: 'array',
    schema: [
      { key: 'title', label: 'عنوان المشروع', type: 'text' },
      { key: 'category', label: 'القسم (مثل: واجهات, قواطع)', type: 'text' },
      { key: 'description', label: 'وصف المشروع', type: 'textarea' },
      { key: 'image', label: 'رابط الصورة', type: 'image' },
      { key: 'imageAlt', label: 'النص البديل للصورة (Alt Text)', type: 'text' },
      { key: 'imageTitle', label: 'عنوان الصورة (Image Title)', type: 'text' },
      { key: 'imageDescription', label: 'وصف الصورة لمحركات البحث', type: 'textarea' },
      { key: 'seoTitle', label: 'SEO عنوان', type: 'text' },
      { key: 'seoDescription', label: 'SEO وصف', type: 'textarea' },
      { key: 'seoKeywords', label: 'SEO كلمات مفتاحية', type: 'text' },
      { key: 'seoCanonical', label: 'SEO Canonical URL', type: 'text' },
      { key: 'seoImage', label: 'SEO OG Image', type: 'image' },
      { key: 'seoNoIndex', label: 'منع الأرشفة (NoIndex)', type: 'boolean' },
      { key: 'className', label: 'كلاس CSS (اختياري - للتحكم بالحجم)', type: 'text' },
    ],
  },
  {
    key: 'testimonials_items',
    title: 'آراء العملاء',
    type: 'array',
    schema: [
      { key: 'name', label: 'اسم العميل', type: 'text' },
      { key: 'role', label: 'المنصب/الشركة', type: 'text' },
      { key: 'content', label: 'نص الرأي', type: 'textarea' },
      { key: 'rating', label: 'التقييم (1-5)', type: 'number' },
      { key: 'image', label: 'رابط صورة العميل', type: 'image' },
    ],
  },
  {
    key: 'faq_items',
    title: 'الأسئلة الشائعة',
    type: 'array',
    schema: [
      { key: 'question', label: 'السؤال', type: 'text' },
      { key: 'answer', label: 'الإجابة', type: 'textarea' },
    ],
  },
  {
    key: 'price_guide',
    title: 'جدول الأسعار التقريبية (يظهر في صفحة الخدمات وكل خدمة)',
    type: 'array',
    schema: [
      { key: 'service', label: 'الخدمة', type: 'text' },
      { key: 'slug', label: 'رابط الخدمة المرتبطة (Slug)', type: 'text' },
      { key: 'spec', label: 'المواصفة', type: 'text' },
      { key: 'estimatedPrice', label: 'السعر التقريبي', type: 'text' },
      { key: 'includes', label: 'يشمل', type: 'textarea' },
    ],
  },
  {
    key: 'thickness_guide',
    title: 'جدول سماكات الزجاج (يظهر في صفحة الخدمات والمقالات)',
    type: 'array',
    schema: [
      { key: 'thickness', label: 'السماكة', type: 'text' },
      { key: 'type', label: 'النوع', type: 'text' },
      { key: 'bestUses', label: 'أفضل الاستخدامات', type: 'textarea' },
      { key: 'strengthLevel', label: 'مستوى القوة', type: 'text' },
      { key: 'notes', label: 'ملاحظات', type: 'textarea' },
    ],
  },
  { key: 'blog_intro', title: 'مقدمة المدونة', type: 'rich_text' },
  {
    key: 'blog_items',
    title: 'مقالات المدونة (مع ربط بالخدمات والمشاريع + SEO و AI كامل)',
    type: 'array',
    schema: [
      { key: 'title', label: 'عنوان المقال', type: 'text' },
      { key: 'slug', label: 'الرابط المختصر (Slug)', type: 'text', placeholder: 'مثال: shower-cabin-glass-guide' },
      { key: 'category', label: 'القسم', type: 'text' },
      { key: 'excerpt', label: 'مقتطف (وصف قصير للموضوع)', type: 'textarea' },
      { key: 'content', label: 'محتوى المقال الكامل', type: 'rich_text' },
      { key: 'date', label: 'تاريخ النشر (YYYY-MM-DD)', type: 'text' },
      { key: 'lastModified', label: 'تاريخ آخر تحديث', type: 'text' },
      { key: 'image', label: 'صورة المقال الرئيسية (تُضغط WebP)', type: 'image' },
      { key: 'imageAlt', label: 'النص البديل للصورة (Alt Text)', type: 'text' },
      { key: 'imageTitle', label: 'عنوان الصورة (Image Title)', type: 'text' },
      { key: 'imageDescription', label: 'وصف الصورة للـ SEO', type: 'textarea' },
      { key: 'relatedServices', label: 'ربط المقال بالخدمات لتقويتها (روابط داخلية)', type: 'relation', relationGroup: 'services' },
      { key: 'relatedProjects', label: 'ربط المقال بمشاريع ذات صلة', type: 'relation', relationGroup: 'projects' },
      { key: 'faqs', label: 'أسئلة شائعة داخل المقال (FAQ Schema)', type: 'faqs' },
      { key: 'focusTopic', label: 'موضوع البحث المستهدف (Focus Topic)', type: 'text' },
      { key: 'searchIntent', label: 'نية البحث (Search Intent)', type: 'select', options: SEARCH_INTENT_OPTIONS },
      { key: 'summaryForAI', label: 'ملخص إجابة مباشرة لمحركات الذكاء الاصطناعي (AI Summary)', type: 'textarea' },
      { key: 'seoTitle', label: 'Meta Title (30–60 حرف)', type: 'text' },
      { key: 'seoDescription', label: 'Meta Description (120–160 حرف)', type: 'textarea' },
      { key: 'seoKeywords', label: 'SEO كلمات مفتاحية', type: 'text' },
      { key: 'seoCanonical', label: 'SEO Canonical URL', type: 'text' },
      { key: 'seoImage', label: 'SEO OG Image', type: 'image' },
      { key: 'seoImageAlt', label: 'وصف صورة المشاركة (OG Image Alt)', type: 'text' },
      { key: 'isHidden', label: 'إخفاء المقال مؤقتاً', type: 'boolean' },
      { key: 'seoNoIndex', label: 'منع الأرشفة (NoIndex)', type: 'boolean' },
    ],
  },
  {
    key: 'project_stats',
    title: 'إحصائيات المشاريع (الأرقام)',
    type: 'array',
    schema: [
      { key: 'value', label: 'الرقم (مثال: +150)', type: 'text' },
      { key: 'label', label: 'الوصف (مثال: مشروع منجز)', type: 'text' },
      { key: 'icon', label: 'اسم الأيقونة', type: 'text' },
    ],
  },
  { key: 'visualizer_content', title: 'محتوى متخيل الزجاج', type: 'rich_text' },
  { key: 'maintenance_content', title: 'نصائح الصيانة والعناية', type: 'rich_text' },
  { key: 'contact_content', title: 'تواصل معنا', type: 'rich_text' },
  { key: 'about_content', title: 'من نحن (About)', type: 'rich_text' },
  {
    key: 'navigation_links',
    title: 'الروابط العلوية (Navigation)',
    type: 'array',
    schema: [
      { key: 'label', label: 'الاسم (مثل: الرئيسية)', type: 'text' },
      { key: 'href', label: 'الرابط (مثل: /)', type: 'text' },
    ],
  },
  {
    key: 'seo_settings',
    title: 'إعدادات SEO العامة',
    type: 'array',
    schema: [
      { key: 'title', label: 'عنوان الموقع', type: 'text' },
      { key: 'description', label: 'وصف الموقع', type: 'textarea' },
      { key: 'keywords', label: 'الكلمات المفتاحية', type: 'text' },
      { key: 'ogImage', label: 'صورة المشاركة (OG Image)', type: 'image' },
    ],
  },
  {
    key: 'social_links',
    title: 'روابط التواصل الاجتماعي',
    type: 'array',
    schema: [
      { key: 'platform', label: 'المنصة (مثل: facebook, twitter, instagram, linkedin)', type: 'text' },
      { key: 'url', label: 'الرابط', type: 'text' },
      { key: 'icon', label: 'اسم الأيقونة', type: 'text' },
    ],
  },
  {
    key: 'company_info',
    title: 'معلومات الشركة',
    type: 'array',
    schema: [
      { key: 'key', label: 'المفتاح (مثل: phone, email, address, working_hours)', type: 'text' },
      { key: 'value', label: 'القيمة', type: 'text' },
      { key: 'label', label: 'الوصف (للعرض)', type: 'text' },
      { key: 'icon', label: 'أيقونة', type: 'text' },
    ],
  },
  { key: 'footer_content', title: 'نص التذييل (Footer)', type: 'rich_text' },
];

const modules = {
  toolbar: [
    [{ header: [1, 2, 3, false] }],
    ['bold', 'italic', 'underline', 'strike'],
    [{ list: 'ordered' }, { list: 'bullet' }],
    ['link', 'clean'],
  ],
};

// seo_settings / social_links are edited as one-row / platform rows in the
// array editor, but stored as plain objects — the shape src/lib/settings.ts
// reads (defaultMetaTitle/defaultMetaDescription/defaultKeywords/ogImage and
// {platform: url}). settings.ts also accepts the legacy array shape, and
// objectToEditorBody below converts stored objects back to rows so the
// editor reopens with the saved values instead of the defaults.
function editorBodyToStoredBody(key: string, cleaned: any[]): string {
  if (key === 'seo_settings') {
    const row = cleaned.find((item) => item && typeof item === 'object') || {};
    return JSON.stringify({
      ...(row.id ? { id: row.id } : {}),
      defaultMetaTitle: row.title ?? row.defaultMetaTitle ?? '',
      defaultMetaDescription: row.description ?? row.defaultMetaDescription ?? '',
      defaultKeywords: row.keywords ?? row.defaultKeywords ?? '',
      ogImage: row.ogImage ?? '',
    });
  }
  if (key === 'social_links') {
    const links: Record<string, unknown> = {};
    for (const item of cleaned) {
      if (!item || typeof item !== 'object') continue;
      const platform = String(item.platform || '').trim().toLowerCase();
      const url = String(item.url || '').trim();
      if (!platform || !url) continue;
      links[platform] = item.icon ? { url, icon: item.icon } : url;
    }
    return JSON.stringify(links);
  }
  return JSON.stringify(cleaned);
}

function objectToEditorBody(key: string, body: string): string {
  if (key !== 'seo_settings' && key !== 'social_links') return body;
  const parsed = safeParseJson<unknown>(body, null);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return body;
  const obj = parsed as Record<string, any>;
  if (key === 'seo_settings') {
    return JSON.stringify([
      {
        ...(obj.id ? { id: obj.id } : {}),
        title: obj.defaultMetaTitle ?? obj.title ?? '',
        description: obj.defaultMetaDescription ?? obj.description ?? '',
        keywords: obj.defaultKeywords ?? obj.keywords ?? '',
        ogImage: obj.ogImage ?? '',
      },
    ]);
  }
  return JSON.stringify(
    Object.entries(obj).map(([platform, entry]) =>
      entry && typeof entry === 'object'
        ? { platform, url: entry.url ?? '', icon: entry.icon ?? '' }
        : { platform, url: entry ?? '', icon: '' }
    )
  );
}

export default function ContentManager({ contents, fetchContents, token, filterKeys }: ContentManagerProps) {
  const { updateContent } = useContent();

  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [editingContent, setEditingContent] = useState<Content | null>(null);
  const [savingContent, setSavingContent] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Build live internal linking options merging CMS items with default SEO catalog
  const relationOptions: Record<string, RelationOption[]> = useMemo(() => {
    const servicesMap = new Map<string, RelationOption>();
    const projectsMap = new Map<string, RelationOption>();
    const blogsMap = new Map<string, RelationOption>();

    DEFAULT_SERVICES_CATALOG.forEach((s) =>
      servicesMap.set(s.slug, { value: s.slug, label: s.title, subtitle: s.subtitle })
    );
    const cmsServices = safeParseJson<any[]>(contents.find((c) => c.key === 'services_items')?.body, []);
    if (Array.isArray(cmsServices)) {
      cmsServices.forEach((s) => {
        if (!s?.title) return;
        const val = s.slug || normalizeSlug(s.title);
        servicesMap.set(val, { value: val, label: s.title });
      });
    }

    DEFAULT_PORTFOLIO_CATALOG.forEach((p) =>
      projectsMap.set(p.slug, { value: p.slug, label: p.title, subtitle: p.category })
    );
    const cmsProjects = safeParseJson<any[]>(contents.find((c) => c.key === 'premium_portfolio_projects')?.body, []);
    if (Array.isArray(cmsProjects)) {
      cmsProjects.forEach((p) => {
        if (!p?.title) return;
        const val = p.slug || p.id || normalizeSlug(p.title);
        projectsMap.set(val, { value: val, label: p.title, subtitle: p.category });
      });
    }

    DEFAULT_BLOG_CATALOG.forEach((b) =>
      blogsMap.set(b.slug, { value: b.slug, label: b.title, subtitle: b.category })
    );
    const cmsBlogs = safeParseJson<any[]>(contents.find((c) => c.key === 'blog_items')?.body, []);
    if (Array.isArray(cmsBlogs)) {
      cmsBlogs.forEach((b) => {
        if (!b?.title) return;
        const val = b.slug || normalizeSlug(b.title);
        blogsMap.set(val, { value: val, label: b.title, subtitle: b.category });
      });
    }

    return {
      services: Array.from(servicesMap.values()),
      projects: Array.from(projectsMap.values()),
      blogs: Array.from(blogsMap.values()),
    };
  }, [contents]);

  const handleSaveContent = useCallback(async () => {
    if (!editingContent) return;
    setSavingContent(true);
    try {
      let bodyToSave = editingContent.body || '';
      if (editingContent.type === 'array') {
        const parsed = safeParseJson<any[]>(bodyToSave, []);
        if (Array.isArray(parsed)) {
          const cleaned = parsed.map((item) => {
            if (!item || typeof item !== 'object') return item;
            const { _isDefault, ...rest } = item;
            return rest;
          });
          bodyToSave = editorBodyToStoredBody(editingContent.key, cleaned);
        }
      }
      await saveContent(editingContent.key, editingContent.title, editingContent.type, bodyToSave);
      updateContent(editingContent.key, bodyToSave);
      fetchContents();
      setEditingKey(null);
      setEditingContent(null);
      setSuccessMessage('تم الحفظ بنجاح وتحديث خريطة الموقع التلقائية!');
      cmsToast('تم حفظ التعديلات وتحديث الروابط وخريطة الموقع تلقائياً.', 'success');
      setTimeout(() => setSuccessMessage(null), 3500);
    } catch (error) {
      console.error('Failed to save content', error);
      cmsToast('حدث خطأ أثناء الحفظ. تحقق من الصلاحيات أو الاتصال.', 'error');
    } finally {
      setSavingContent(false);
    }
  }, [editingContent, fetchContents, updateContent]);

  const handleRestoreDefaults = useCallback(
    async (section: Section) => {
      const def = getDefaultSectionBody(section.key);
      if (!def) {
        cmsToast('لا يوجد محتوى افتراضي مسجل لهذا القسم.', 'info');
        return;
      }
      const ok = await cmsConfirm(
        `هل تريد استعادة المحتوى الفعلي الافتراضي لقسم "${section.title}" داخل المحرر؟ يمكنك مراجعته ثم الضغط على حفظ التغييرات.`,
        { confirmText: 'استعادة الافتراضي', danger: false }
      );
      if (!ok) return;
      setEditingContent((prev) => (prev ? { ...prev, body: def } : prev));
      cmsToast('تمت استعادة المحتوى الافتراضي داخل المحرر. اضغط "حفظ التغييرات" لتثبيته.', 'info');
    },
    []
  );

  const handleEdit = useCallback(
    (key: string, title: string, type: SectionType) => {
      const existing = contents.find((c) => c.key === key);
      // Stored seo_settings/social_links objects must reopen as editor rows;
      // getMergedSectionBody only understands arrays and would otherwise
      // fall back to the defaults, hiding the saved values.
      const storedObjectBody =
        existing?.body && (key === 'seo_settings' || key === 'social_links')
          ? objectToEditorBody(key, existing.body)
          : null;
      const mergedBody =
        storedObjectBody && storedObjectBody !== existing?.body
          ? storedObjectBody
          : getMergedSectionBody(key, type, existing?.body);
      setEditingKey(key);
      setEditingContent(
        existing
          ? { ...existing, body: mergedBody }
          : {
              id: Date.now().toString(),
              key,
              title,
              body: mergedBody,
              type,
            }
      );
    },
    [contents]
  );

  const EditorComponent = memo(({ section }: { section: Section }) => {
    if (editingKey !== section.key || !editingContent) return null;
    const hasDefault = Boolean(getDefaultSectionBody(section.key));

    return (
      <div className="mt-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
        <div className="font-bold text-gray-800 mb-4 flex flex-wrap justify-between items-center gap-2">
          <span>تحرير: {section.title}</span>
          <div className="flex items-center gap-2">
            {hasDefault && (
              <button
                type="button"
                onClick={() => handleRestoreDefaults(section)}
                className="text-amber-700 hover:bg-amber-50 border border-amber-200 px-3 py-1 rounded-md text-xs font-bold flex items-center gap-1.5 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                استعادة المحتوى الافتراضي
              </button>
            )}
            <button onClick={() => setEditingKey(null)} className="text-gray-500 hover:text-gray-700 text-sm px-2 py-1">
              إلغاء
            </button>
          </div>
        </div>

        {section.type === 'rich_text' ? (
          <div className="bg-white" dir="ltr">
            <SafeQuill
              theme="snow"
              value={editingContent.body || ''}
              onChange={(val) => setEditingContent({ ...editingContent, body: val })}
              modules={modules}
              className="h-64 mb-12"
            />
          </div>
        ) : section.type === 'array' && section.schema ? (
          <ArrayEditor
            value={editingContent.body || ''}
            onChange={(val) => setEditingContent({ ...editingContent, body: val })}
            schema={section.schema}
            token={token}
            relationOptions={relationOptions}
          />
        ) : null}

        <div className="mt-4 flex justify-end">
          <button
            onClick={handleSaveContent}
            disabled={savingContent}
            className="bg-[#0284C7] text-white px-6 py-2 rounded-md hover:bg-[#0369A1] transition-colors flex items-center gap-2 font-bold"
          >
            <Save className="w-4 h-4" />
            {savingContent ? 'جاري الحفظ...' : 'حفظ التغييرات'}
          </button>
        </div>
      </div>
    );
  });

  const sectionsToRender = filterKeys ? SECTIONS.filter((s) => filterKeys.includes(s.key)) : SECTIONS;

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      <div className="mb-6">
        <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
          <Edit3 className="w-5 h-5 text-[#0284C7]" />
          إدارة محتوى الموقع والـ SEO والربط الداخلي
        </h2>
        <p className="text-xs text-gray-500 mt-1">
          يتم تحميل جميع النصوص والقوائم المعروضة فعلياً في الموقع تلقائياً داخل المحرر لتتمكن من تعديلها أو إخفائها أو استبدالها مباشرة.
        </p>
      </div>
      {successMessage && (
        <div className="bg-green-50 text-green-700 p-4 rounded-md mb-6 font-bold border border-green-200">
          {successMessage}
        </div>
      )}

      <div className="space-y-4">
        {sectionsToRender.map((section) => {
          const status = getSectionStatus(section.key, section.type, contents);
          return (
            <div
              key={section.key}
              className="border border-gray-100 rounded-lg p-4 hover:border-[#0284C7]/30 transition-colors"
            >
              <div className="flex justify-between items-center gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-bold text-gray-800">{section.title}</h3>
                    {status.source === 'db' && (
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                        محفوظ {section.type === 'array' ? `(${status.count})` : ''}
                      </span>
                    )}
                    {status.source === 'merged' && (
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200">
                        مدمج ({status.count})
                      </span>
                    )}
                    {status.source === 'default' && (
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                        محتوى فعلي افتراضي {section.type === 'array' ? `(${status.count})` : ''}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-gray-500 mt-1">
                    المعرف: <code className="bg-gray-100 px-1 rounded text-[#0284C7]">{section.key}</code>
                  </p>
                </div>

                {editingKey !== section.key && (
                  <button
                    onClick={() => handleEdit(section.key, section.title, section.type)}
                    className="text-[#0284C7] hover:bg-[#0284C7]/10 px-3 py-1.5 rounded-md transition-colors flex items-center gap-2 text-sm font-bold shrink-0"
                  >
                    <Edit3 className="w-4 h-4" />
                    تحرير
                  </button>
                )}
              </div>

              <EditorComponent section={section} />
            </div>
          );
        })}
      </div>
    </div>
  );
}
