import React, { useEffect, useState } from 'react';
import {
  Plus,
  Trash2,
  ChevronUp,
  ChevronDown,
  Upload,
  Sparkles,
  Loader2,
  Wand2,
  Image as ImageIcon,
  HelpCircle,
} from 'lucide-react';
import imageCompression from 'browser-image-compression';
import { supabase } from '../../lib/supabase';
import { v4 as uuidv4 } from 'uuid';
import { safeParseJson } from '../../lib/safeJson';
import SafeQuill from '../../components/SafeQuill';
import { cmsConfirm, cmsToast } from '../../lib/cmsNotify';
import GalleryImagesEditor from './GalleryImagesEditor';
import RelationPicker, { RelationOption } from './RelationPicker';
import { normalizeGalleryImages, parseStringArray } from '../../data/seoCatalog';

export interface ArrayFieldSchema {
  key: string;
  label: string;
  type:
    | 'text'
    | 'textarea'
    | 'image'
    | 'number'
    | 'boolean'
    | 'rich_text'
    | 'gallery'
    | 'relation'
    | 'select'
    | 'faqs';
  relationGroup?: string;
  options?: { value: string; label: string }[];
  placeholder?: string;
}

interface ArrayEditorProps {
  value: string;
  onChange: (val: string) => void;
  schema: ArrayFieldSchema[];
  token?: string | null;
  relationOptions?: Record<string, RelationOption[]>;
}

async function getBearerToken(fallback?: string | null) {
  if (fallback) return fallback;
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token || '';
}

async function imageUrlToPayload(url: string) {
  const response = await fetch(url);
  if (!response.ok) throw new Error('تعذر قراءة الصورة');
  const blob = await response.blob();
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(blob.type)) {
    throw new Error('صيغة الصورة غير مدعومة للتحليل');
  }
  const data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || '').split(',')[1] || '');
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
  return { mimeType: blob.type, data };
}

export default function ArrayEditor({ value, onChange, schema, token, relationOptions }: ArrayEditorProps) {
  const [items, setItems] = useState<any[]>([]);
  const [uploadingIndex, setUploadingIndex] = useState<{ index: number; key: string } | null>(null);
  const [aiBusy, setAiBusy] = useState<{ index: number; task: string } | null>(null);

  useEffect(() => {
    const parsed = safeParseJson<any[]>(value, []);
    setItems(Array.isArray(parsed) ? parsed : []);
  }, [value]);

  const notifyChange = (newItems: any[]) => {
    setItems(newItems);
    onChange(JSON.stringify(newItems));
  };

  const updateItem = (index: number, key: string, val: any) => {
    const next = items.map((item, i) => (i === index ? { ...item, [key]: val } : item));
    notifyChange(next);
  };

  const addItem = () => {
    const newItem: any = { id: uuidv4() };
    schema.forEach((field) => {
      if (field.type === 'number') newItem[field.key] = 0;
      else if (field.type === 'boolean') newItem[field.key] = false;
      else if (field.type === 'gallery' || field.type === 'relation' || field.type === 'faqs') {
        newItem[field.key] = [];
      } else newItem[field.key] = '';
    });
    notifyChange([...items, newItem]);
  };

  const removeItem = async (index: number) => {
    const ok = await cmsConfirm('هل أنت متأكد من حذف هذا العنصر؟', { confirmText: 'نعم، احذف', danger: true });
    if (!ok) return;
    notifyChange(items.filter((_, i) => i !== index));
  };

  const moveItem = (index: number, direction: 1 | -1) => {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    [next[index], next[target]] = [next[target], next[index]];
    notifyChange(next);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>, index: number, key: string) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingIndex({ index, key });
    try {
      const origSize = file.size;
      const compressedFile = await imageCompression(file, {
        maxSizeMB: 0.75,
        maxWidthOrHeight: 1600,
        fileType: 'image/webp',
        initialQuality: 0.82,
        useWebWorker: false,
      });
      const fileName = `${uuidv4()}.webp`;
      const { error: uploadError } = await supabase.storage
        .from('media')
        .upload(fileName, compressedFile, { contentType: 'image/webp' });
      if (uploadError) throw uploadError;
      const { data } = supabase.storage.from('media').getPublicUrl(fileName);
      const newImage = {
        name: file.name.replace(/\.[^.]+$/, '.webp'),
        url: data.publicUrl,
        storage_path: `media/${fileName}`,
        type: 'image',
        size: compressedFile.size,
      };
      const { error: insertError } = await supabase.from('media').insert(newImage);
      if (insertError) {
        await supabase.storage.from('media').remove([fileName]);
        throw insertError;
      }
      updateItem(index, key, newImage.url);
      const saved = origSize > 0 ? Math.max(0, Math.round((1 - compressedFile.size / origSize) * 100)) : 0;
      cmsToast(`تم رفع الصورة وتحويلها إلى WebP (توفير ~${saved}%). لا تنس الضغط على حفظ التغييرات.`, 'success');
    } catch (error) {
      console.error('Upload error:', error);
      cmsToast('فشل رفع الصورة. تأكد من صلاحيات التخزين.', 'error');
    } finally {
      setUploadingIndex(null);
      e.target.value = '';
    }
  };

  const runAi = async (
    index: number,
    task:
      | 'generate'
      | 'improve'
      | 'seo'
      | 'alt'
      | 'analyze_image'
      | 'generate_service'
      | 'generate_article'
      | 'hero_optimize'
  ) => {
    const item = items[index];
    setAiBusy({ index, task });
    try {
      const bearer = await getBearerToken(token);
      const title = item.title || item.name || item.question || '';
      const content = item.description || item.content || item.answer || item.details || item.body || title;
      const body: any = { task, title, content };
      if (['alt', 'analyze_image', 'generate_service', 'generate_article', 'hero_optimize'].includes(task)) {
        const imageUrl = item.image || item.url || item.img || item.coverImage || item.imageUrl;
        if (!imageUrl) throw new Error('لا توجد صورة لهذا العنصر لتحليلها.');
        body.image = await imageUrlToPayload(imageUrl);
      }
      const response = await fetch('/api/ai/admin', {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${bearer}` },
        body: JSON.stringify(body),
      });

      let data: any = {};
      const textRes = await response.text();
      try {
        data = JSON.parse(textRes);
      } catch {
        // ignore
      }

      if (!response.ok) throw new Error(data.error || 'فشل طلب الذكاء الاصطناعي');
      const next = [...items];
      const updated = { ...next[index] };
      if (task === 'seo') {
        const parsed = safeParseJson<any>(data.result, {});
        updated.seoTitle = parsed.metaTitle || parsed.title || updated.seoTitle || '';
        updated.seoDescription = parsed.metaDescription || parsed.description || updated.seoDescription || '';
        updated.seoKeywords = parsed.keywords || updated.seoKeywords || '';
        cmsToast('تم توليد بيانات SEO بنجاح.', 'success');
      } else if (task === 'alt') {
        updated.altText = data.result;
        if ('alt' in updated) updated.alt = data.result;
        if ('imageAlt' in updated) updated.imageAlt = data.result;
        cmsToast('تم توليد النص البديل للصورة.', 'success');
      } else if (task === 'analyze_image') {
        const parsed = safeParseJson<any>(data.result, {});
        cmsToast(
          `الأقسام المقترحة: ${(parsed.categories || []).join('، ')}\nالعناوين: ${(parsed.suggestions || []).join(' | ')}`,
          'info'
        );
      } else if (task === 'generate_article') {
        const parsed = safeParseJson<any>(data.result, {});
        if (parsed.title) updated.title = parsed.title;
        if (parsed.content) updated.content = parsed.content;
        if (parsed.seoTitle) updated.seoTitle = parsed.seoTitle;
        if (parsed.metaDescription) updated.seoDescription = parsed.metaDescription;
        if (parsed.slug) updated.slug = parsed.slug;
        if (parsed.keywords) updated.seoKeywords = parsed.keywords;
        if (parsed.altText) {
          updated.altText = parsed.altText;
          updated.imageAlt = parsed.altText;
        }
        cmsToast('تم توليد مسودة المقال بنجاح.', 'success');
      } else if (task === 'hero_optimize') {
        const parsed = safeParseJson<any>(data.result, {});
        const msg = `توصيات الذكاء الاصطناعي للبانر (Hero):\n\nالعنوان: ${parsed.title || ''}\nالوصف: ${parsed.description || ''}\nنص الزر: ${parsed.ctaText || ''}\n\nهل تريد تطبيق هذه التغييرات؟`;
        const applyOk = await cmsConfirm(msg, { confirmText: 'تطبيق التوصيات', danger: false });
        if (applyOk) {
          if (parsed.title) updated.title = parsed.title;
          if (parsed.description) updated.description = parsed.description;
          if (parsed.ctaText) updated.ctaText = parsed.ctaText;
          if (parsed.ctaLink && schema.some((f) => f.key === 'ctaLink')) updated.ctaLink = parsed.ctaLink;
          if (parsed.altText) updated.alt = parsed.altText;
        }
      } else if (task === 'generate_service') {
        const parsed = safeParseJson<any>(data.result, {});
        if (parsed.title) updated.title = parsed.title;
        if (parsed.shortDescription) updated.description = parsed.shortDescription;
        if (parsed.content) updated.full_description = parsed.content;
        if (parsed.seoTitle) updated.seoTitle = parsed.seoTitle;
        if (parsed.metaDescription) updated.seoDescription = parsed.metaDescription;
        if (parsed.slug) updated.slug = parsed.slug;
        if (parsed.keywords) updated.seoKeywords = parsed.keywords;
        if (parsed.altText) {
          updated.altText = parsed.altText;
          updated.imageAlt = parsed.altText;
        }
        if (parsed.imageTitle) {
          updated.seoImageTitle = parsed.imageTitle;
          updated.imageTitle = parsed.imageTitle;
        }
        cmsToast('تم توليد محتوى الخدمة بنجاح.', 'success');
      } else if (task === 'improve' || task === 'generate') {
        if ('description' in updated) updated.description = data.result;
        else if ('content' in updated) updated.content = data.result;
        else if ('answer' in updated) updated.answer = data.result;
        else updated.description = data.result;
        cmsToast('تم تحديث النص بنجاح.', 'success');
      }
      next[index] = updated;
      notifyChange(next);
    } catch (error) {
      console.error(error);
      cmsToast(error instanceof Error ? error.message : 'تعذر تشغيل أداة الذكاء الاصطناعي.', 'error');
    } finally {
      setAiBusy(null);
    }
  };

  return (
    <div className="space-y-4">
      {items.map((item, index) => (
        <div key={item.id || index} className="border border-gray-200 p-4 rounded-xl bg-white relative shadow-2xs">
          <div className="absolute top-4 left-4 flex gap-1.5">
            <button
              type="button"
              onClick={() => moveItem(index, -1)}
              disabled={index === 0}
              className="p-1.5 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-30"
              aria-label="لأعلى"
            >
              <ChevronUp className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => moveItem(index, 1)}
              disabled={index === items.length - 1}
              className="p-1.5 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-30"
              aria-label="لأسفل"
            >
              <ChevronDown className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => removeItem(index)}
              className="p-1.5 rounded-lg border border-red-100 text-red-500 hover:bg-red-50"
              aria-label="حذف"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>

          <h4 className="font-extrabold text-gray-800 mb-4 pl-28 truncate">
            عنصر #{index + 1} {item.title || item.name ? `— ${item.title || item.name}` : ''}
          </h4>

          <div className="mb-4 flex flex-wrap gap-2 bg-sky-50/70 p-3 rounded-xl border border-sky-100 items-center">
            {schema.some((f) => f.type === 'image') && (
              <button
                type="button"
                disabled={!!aiBusy}
                onClick={() => runAi(index, 'analyze_image')}
                className="flex items-center gap-1 bg-[#0284C7] hover:bg-[#0369A1] text-white px-3 py-1.5 rounded-lg text-xs font-bold shadow-2xs"
              >
                <Sparkles className="w-3.5 h-3.5" /> تحليل الصورة (AI)
              </button>
            )}
            {schema.some((f) => f.key === 'full_description') && (
              <button
                type="button"
                disabled={!!aiBusy}
                onClick={() => runAi(index, 'generate_service')}
                className="flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 rounded-lg text-xs font-bold shadow-2xs"
              >
                <Sparkles className="w-3.5 h-3.5" /> توليد الخدمة بـ AI
              </button>
            )}
            {schema.some((f) => f.key === 'ctaText') && !schema.some((f) => f.key === 'full_description') && (
              <button
                type="button"
                disabled={!!aiBusy}
                onClick={() => runAi(index, 'hero_optimize')}
                className="flex items-center gap-1 bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1.5 rounded-lg text-xs font-bold shadow-2xs"
              >
                <Sparkles className="w-3.5 h-3.5" /> تحسين البانر (Hero)
              </button>
            )}
            {schema.some((f) => f.key === 'content' && f.type === 'rich_text') && (
              <button
                type="button"
                disabled={!!aiBusy}
                onClick={() => runAi(index, 'generate_article')}
                className="flex items-center gap-1 bg-purple-600 hover:bg-purple-700 text-white px-3 py-1.5 rounded-lg text-xs font-bold shadow-2xs"
              >
                <Sparkles className="w-3.5 h-3.5" /> توليد مسودة مقال
              </button>
            )}
            <button
              type="button"
              disabled={!!aiBusy}
              onClick={() => runAi(index, 'generate')}
              className="flex items-center gap-1 bg-white border border-gray-200 px-3 py-1.5 rounded-lg text-xs font-bold"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#0284C7]" /> توليد نص
            </button>
            <button
              type="button"
              disabled={!!aiBusy}
              onClick={() => runAi(index, 'improve')}
              className="flex items-center gap-1 bg-white border border-gray-200 px-3 py-1.5 rounded-lg text-xs font-bold"
            >
              <Wand2 className="w-3.5 h-3.5 text-[#0284C7]" /> تحسين النص
            </button>
            {schema.some((f) => f.key === 'seoTitle' || f.key === 'seoDescription') && (
              <button
                type="button"
                disabled={!!aiBusy}
                onClick={() => runAi(index, 'seo')}
                className="flex items-center gap-1 bg-white border border-gray-200 px-3 py-1.5 rounded-lg text-xs font-bold"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#0284C7]" /> إنشاء SEO
              </button>
            )}
            {schema.some((f) => f.type === 'image') && (
              <button
                type="button"
                disabled={!!aiBusy}
                onClick={() => runAi(index, 'alt')}
                className="flex items-center gap-1 bg-white border border-gray-200 px-3 py-1.5 rounded-lg text-xs font-bold"
              >
                <ImageIcon className="w-3.5 h-3.5 text-[#0284C7]" /> Alt Text
              </button>
            )}
            {aiBusy?.index === index && (
              <span className="flex items-center gap-1 text-xs font-bold text-[#0284C7]">
                <Loader2 className="w-4 h-4 animate-spin" /> جاري التنفيذ...
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4">
            {schema.map((field) => (
              <div key={field.key}>
                {field.type !== 'gallery' && field.type !== 'relation' && field.type !== 'faqs' && field.type !== 'boolean' && (
                  <label className="label">{field.label}</label>
                )}

                {field.type === 'textarea' ? (
                  <textarea
                    value={item[field.key] || ''}
                    placeholder={field.placeholder}
                    onChange={(e) => updateItem(index, field.key, e.target.value)}
                    className="input h-24"
                  />
                ) : field.type === 'rich_text' ? (
                  <div className="bg-white" dir="ltr">
                    <SafeQuill value={item[field.key] || ''} onChange={(val) => updateItem(index, field.key, val)} />
                  </div>
                ) : field.type === 'select' ? (
                  <select
                    value={item[field.key] || ''}
                    onChange={(e) => updateItem(index, field.key, e.target.value)}
                    className="input"
                  >
                    <option value="">— اختر —</option>
                    {(field.options || []).map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                ) : field.type === 'gallery' ? (
                  <GalleryImagesEditor
                    label={field.label}
                    items={normalizeGalleryImages(item[field.key], undefined, item.title || item.name)}
                    defaultTitlePrefix={item.title || item.name || ''}
                    onChange={(nextGallery) => updateItem(index, field.key, nextGallery)}
                  />
                ) : field.type === 'relation' ? (
                  <RelationPicker
                    label={field.label}
                    options={
                      (field.relationGroup && relationOptions?.[field.relationGroup]) || []
                    }
                    selected={parseStringArray(item[field.key])}
                    onChange={(nextRel) => updateItem(index, field.key, nextRel)}
                  />
                ) : field.type === 'faqs' ? (
                  <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/30 p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs sm:text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                        <HelpCircle className="w-4 h-4 text-emerald-700" />
                        <span>{field.label}</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          const cur = Array.isArray(item[field.key]) ? item[field.key] : [];
                          updateItem(index, field.key, [...cur, { question: '', answer: '' }]);
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700"
                      >
                        <Plus className="w-3.5 h-3.5" /> إضافة سؤال
                      </button>
                    </div>
                    {(Array.isArray(item[field.key]) ? item[field.key] : []).map((faq: any, fIdx: number) => (
                      <div key={fIdx} className="bg-white border border-gray-200 rounded-xl p-3 space-y-2 relative">
                        <button
                          type="button"
                          onClick={() => {
                            const cur = Array.isArray(item[field.key]) ? item[field.key] : [];
                            updateItem(index, field.key, cur.filter((_: any, i: number) => i !== fIdx));
                          }}
                          className="absolute top-2.5 left-2.5 text-red-500 hover:bg-red-50 p-1 rounded"
                          title="حذف السؤال"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                        <input
                          type="text"
                          placeholder="السؤال (مثال: كم سعر متر...؟)"
                          value={faq.question || ''}
                          onChange={(e) => {
                            const cur = [...(item[field.key] || [])];
                            cur[fIdx] = { ...cur[fIdx], question: e.target.value };
                            updateItem(index, field.key, cur);
                          }}
                          className="input text-xs py-1.5 pl-8"
                        />
                        <textarea
                          placeholder="الإجابة الدقيقة والمباشرة (ممتازة لظهور AI و Google FAQ)"
                          value={faq.answer || ''}
                          onChange={(e) => {
                            const cur = [...(item[field.key] || [])];
                            cur[fIdx] = { ...cur[fIdx], answer: e.target.value };
                            updateItem(index, field.key, cur);
                          }}
                          className="input text-xs h-16"
                        />
                      </div>
                    ))}
                  </div>
                ) : field.type === 'image' ? (
                  <div className="space-y-2.5">
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="url"
                        placeholder="https://... أو ارفع صورة من جهازك (تُضغط تلقائياً WebP)"
                        value={item[field.key] || ''}
                        onChange={(e) => updateItem(index, field.key, e.target.value)}
                        className="input flex-1 text-left"
                        dir="ltr"
                      />
                      <label className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-sky-50 border border-sky-200 text-[#0284C7] font-bold text-sm cursor-pointer hover:bg-sky-100 shrink-0">
                        <Upload className="w-4 h-4" />
                        <span>
                          {uploadingIndex?.index === index && uploadingIndex?.key === field.key
                            ? 'جاري الضغط WebP...'
                            : 'رفع وضغط WebP'}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleImageUpload(e, index, field.key)}
                          disabled={!!uploadingIndex}
                        />
                      </label>
                    </div>
                    {item[field.key] && (
                      <div className="w-full h-40 rounded-xl border border-gray-200 overflow-hidden bg-gray-50">
                        <img
                          loading="lazy"
                          decoding="async"
                          src={item[field.key]}
                          alt={item.imageAlt || item.altText || item.alt || 'معاينة'}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                  </div>
                ) : field.type === 'boolean' ? (
                  <label className="flex items-center gap-2 text-sm font-semibold text-gray-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={!!item[field.key]}
                      onChange={(e) => updateItem(index, field.key, e.target.checked)}
                    />
                    {field.label}
                  </label>
                ) : (
                  <input
                    type={field.type === 'number' ? 'number' : 'text'}
                    placeholder={field.placeholder}
                    value={item[field.key] ?? ''}
                    onChange={(e) =>
                      updateItem(index, field.key, field.type === 'number' ? Number(e.target.value) : e.target.value)
                    }
                    className="input"
                    dir="auto"
                  />
                )}
              </div>
            ))}
          </div>
        </div>
      ))}

      <button
        type="button"
        onClick={addItem}
        className="flex items-center gap-2 bg-slate-100 text-slate-800 px-4 py-3 rounded-xl hover:bg-slate-200 font-bold w-full justify-center transition-colors"
      >
        <Plus className="w-4 h-4" /> إضافة عنصر جديد
      </button>
    </div>
  );
}
