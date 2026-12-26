import React, { useState } from 'react';
import { Plus, Upload, Trash2, ChevronUp, ChevronDown, Image as ImageIcon, CheckCircle2, Sparkles } from 'lucide-react';
import { runAdminAi, imageUrlToAiPayload } from '../../lib/aiAdmin';
import imageCompression from 'browser-image-compression';
import { v4 as uuidv4 } from 'uuid';
import { supabase } from '../../lib/supabase';
import { cmsToast } from '../../lib/cmsNotify';
import type { GalleryImageMeta } from './types';

interface GalleryImagesEditorProps {
  label?: string;
  items: GalleryImageMeta[];
  onChange: (next: GalleryImageMeta[]) => void;
  defaultTitlePrefix?: string;
}

export default function GalleryImagesEditor({
  label = 'معرض الصور مع تحسين SEO (Alt / Title / Description)',
  items,
  onChange,
  defaultTitlePrefix = '',
}: GalleryImagesEditorProps) {
  const [urlInput, setUrlInput] = useState('');
  const [uploading, setUploading] = useState(false);
  const [lastSavedRatio, setLastSavedRatio] = useState<string | null>(null);
  const [aiBusyIdx, setAiBusyIdx] = useState<number | null>(null);

  const safeItems = Array.isArray(items) ? items : [];

  const updateItem = (idx: number, patch: Partial<GalleryImageMeta>) => {
    onChange(safeItems.map((item, i) => (i === idx ? { ...item, ...patch } : item)));
  };

  // AI assistant: builds alt/title/description from the image itself,
  // shown in the fields for preview before the owner saves.
  const runAiAlt = async (idx: number) => {
    const img = safeItems[idx];
    if (!img?.url) return;
    setAiBusyIdx(idx);
    try {
      const image = await imageUrlToAiPayload(img.url);
      const alt = await runAdminAi({ task: 'alt', title: defaultTitlePrefix || img.title || '', image });
      updateItem(idx, { alt: alt.trim() || img.alt });
      cmsToast('تم توليد النص البديل بالذكاء الاصطناعي. راجعه ثم احفظ.', 'success');
    } catch (e) {
      cmsToast(e instanceof Error ? e.message : 'تعذر تشغيل مساعد الذكاء.', 'error');
    } finally {
      setAiBusyIdx(null);
    }
  };

  const removeItem = (idx: number) => {
    onChange(safeItems.filter((_, i) => i !== idx));
  };

  const moveItem = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= safeItems.length) return;
    const copy = [...safeItems];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    onChange(copy);
  };

  const addByUrl = () => {
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    const nextIdx = safeItems.length + 1;
    onChange([
      ...safeItems,
      {
        url: trimmed,
        alt: defaultTitlePrefix ? `${defaultTitlePrefix} - صورة ${nextIdx} بالرياض` : '',
        title: defaultTitlePrefix ? `${defaultTitlePrefix} ${nextIdx}` : '',
        description: '',
      },
    ]);
    setUrlInput('');
  };

  const handleUpload = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploading(true);
    try {
      const added: GalleryImageMeta[] = [];
      let totalOrig = 0;
      let totalComp = 0;

      for (const file of Array.from(files) as File[]) {
        totalOrig += file.size;
        const compressed = await imageCompression(file, {
          maxSizeMB: 0.75,
          maxWidthOrHeight: 1600,
          fileType: 'image/webp',
          initialQuality: 0.82,
          useWebWorker: false,
        });
        totalComp += compressed.size;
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
        const num = safeItems.length + added.length + 1;
        added.push({
          url: data.publicUrl,
          alt: defaultTitlePrefix ? `${defaultTitlePrefix} - صورة تنفيذ ${num} بالرياض` : file.name.replace(/\.[^.]+$/, ''),
          title: defaultTitlePrefix ? `${defaultTitlePrefix} ${num}` : file.name.replace(/\.[^.]+$/, ''),
          description: '',
        });
      }

      onChange([...safeItems, ...added]);
      if (totalOrig > 0) {
        const saved = Math.max(0, Math.round((1 - totalComp / totalOrig) * 100));
        setLastSavedRatio(`تم التحويل إلى WebP وضغط ${added.length} صورة (توفير ~${saved}% من الحجم)`);
      }
      cmsToast(`تم رفع وتحسين ${added.length} صورة بصيغة WebP بنجاح.`, 'success');
    } catch (err) {
      console.error('Gallery upload error:', err);
      cmsToast('تعذر رفع الصورة، تأكد من صلاحيات التخزين.', 'error');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-3 rounded-xl border border-amber-200/80 bg-amber-50/35 p-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <label className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
          <ImageIcon className="w-4 h-4 text-amber-700" />
          <span>{label}</span>
          <span className="text-xs font-semibold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full">
            {safeItems.length}
          </span>
        </label>
        <label className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold cursor-pointer transition-colors shrink-0">
          <Upload className="w-3.5 h-3.5" />
          <span>{uploading ? 'جاري الضغط والرفع WebP...' : 'رفع وضغط صور (WebP)'}</span>
          <input
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            disabled={uploading}
            onChange={(e) => {
              handleUpload(e.target.files);
              e.target.value = '';
            }}
          />
        </label>
      </div>

      {lastSavedRatio && (
        <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-lg">
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>{lastSavedRatio}</span>
        </div>
      )}

      <div className="flex gap-2">
        <input
          type="url"
          dir="ltr"
          value={urlInput}
          onChange={(e) => setUrlInput(e.target.value)}
          placeholder="أو الصق رابط صورة https://..."
          className="input flex-1 text-left text-xs bg-white"
        />
        <button
          type="button"
          onClick={addByUrl}
          className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-white border border-gray-300 hover:bg-gray-50 text-slate-800 text-xs font-bold shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          إضافة رابط
        </button>
      </div>

      {safeItems.length === 0 ? (
        <p className="text-xs text-slate-500 py-3 text-center">
          لم تتم إضافة صور للمعرض بعد. ارفع صورك أو الصق روابطها وستظهر تلقائياً في الصفحة وفي خريطة الصور للـ SEO.
        </p>
      ) : (
        <div className="space-y-3">
          {safeItems.map((img, idx) => (
            <div
              key={`${img.url}-${idx}`}
              className="grid grid-cols-1 md:grid-cols-12 gap-3 p-3 rounded-xl bg-white border border-gray-200 items-start"
            >
              <div className="md:col-span-3 space-y-2">
                <div className="aspect-[4/3] rounded-lg overflow-hidden bg-gray-100 border">
                  <img src={img.url} alt={img.alt || 'صورة معرض'} className="w-full h-full object-cover" />
                </div>
                <div className="flex items-center justify-center gap-1">
                  <button
                    type="button"
                    onClick={() => moveItem(idx, -1)}
                    disabled={idx === 0}
                    className="p-1 rounded border border-gray-200 hover:bg-gray-50 disabled:opacity-30"
                    title="تحريك لأعلى"
                  >
                    <ChevronUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveItem(idx, 1)}
                    disabled={idx === safeItems.length - 1}
                    className="p-1 rounded border border-gray-200 hover:bg-gray-50 disabled:opacity-30"
                    title="تحريك لأسفل"
                  >
                    <ChevronDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeItem(idx)}
                    className="p-1 rounded border border-red-100 text-red-600 hover:bg-red-50"
                    title="حذف الصورة"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="md:col-span-9 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">رابط الصورة</label>
                  <input
                    type="url"
                    dir="ltr"
                    value={img.url}
                    onChange={(e) => updateItem(idx, { url: e.target.value })}
                    className="input text-xs text-left py-1.5"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    النص البديل (Alt Text) *
                  </label>
                  <input
                    type="text"
                    value={img.alt || ''}
                    onChange={(e) => updateItem(idx, { alt: e.target.value })}
                    placeholder="وصف دقيق يصف الصورة مع كلمة البحث"
                    className="input text-xs py-1.5"
                  />
                  <button
                    type="button"
                    disabled={aiBusyIdx !== null}
                    onClick={() => runAiAlt(idx)}
                    className="flex items-center gap-1 bg-[#0284C7] hover:bg-[#0369A1] text-white px-3 py-1.5 rounded-lg text-xs font-bold disabled:opacity-50 mt-1"
                  >
                    <Sparkles className="w-3.5 h-3.5" /> {aiBusyIdx === idx ? 'جاري التحليل...' : 'توليد Alt بالذكاء الاصطناعي من الصورة'}
                  </button>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">عنوان الصورة (Title)</label>
                  <input
                    type="text"
                    value={img.title || ''}
                    onChange={(e) => updateItem(idx, { title: e.target.value })}
                    placeholder="عنوان قصير للصورة"
                    className="input text-xs py-1.5"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    وصف الصورة / الشرح (Caption للـ SEO والذكاء الاصطناعي)
                  </label>
                  <input
                    type="text"
                    value={img.description || ''}
                    onChange={(e) => updateItem(idx, { description: e.target.value })}
                    placeholder="اشرح المواد المستخدمة والموقع أو ميزة التنفيذ في الصورة"
                    className="input text-xs py-1.5"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
