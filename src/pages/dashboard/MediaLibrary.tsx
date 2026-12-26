import React, { useMemo, useState } from 'react';
import { Upload, Trash2, Search, File, Image as ImageIcon, Video, Folder, Link as LinkIcon, CheckCircle2, Edit3, X, Save, RefreshCw } from 'lucide-react';
import imageCompression from 'browser-image-compression';
import { MediaFile } from './types';
import { v4 as uuidv4 } from 'uuid';
import { supabase, saveContent } from '../../lib/supabase';
import { useContent } from '../../contexts/ContentContext';
import { cmsConfirm, cmsToast } from '../../lib/cmsNotify';
import { getMediaMetaMap, MediaMetaEntry } from '../../data/cmsDefaults';

interface Props {
  mediaFiles: MediaFile[];
  fetchMedia: () => void | Promise<void>;
  onSelect?: (url: string) => void;
  isModal?: boolean;
}

type MediaFilter = 'all' | 'image' | 'video' | 'document';

function inferType(file: File) {
  if (file.type.startsWith('image/')) return 'image';
  if (file.type.startsWith('video/')) return 'video';
  return 'document';
}

export default function MediaLibrary({ mediaFiles, fetchMedia, onSelect, isModal }: Props) {
  const { contents, updateContent, refreshContent } = useContent();
  const [uploading, setUploading] = useState(false);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<MediaFilter>('all');
  const [copiedId, setCopiedId] = useState<string | number | null>(null);

  const [editingFile, setEditingFile] = useState<MediaFile | null>(null);
  const [editForm, setEditForm] = useState<MediaMetaEntry>({ displayName: '', alt: '', title: '', description: '' });
  const [replacementFile, setReplacementFile] = useState<File | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);

  const mediaMetaMap = useMemo(() => getMediaMetaMap(contents), [contents]);

  const persistMetaMap = async (nextMap: Record<string, MediaMetaEntry>) => {
    const body = JSON.stringify(nextMap);
    await saveContent('media_meta', 'Media SEO Metadata', 'json', body);
    updateContent('media_meta', body);
    await refreshContent();
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []) as File[];
    if (!files.length) return;
    setUploading(true);
    const failures: string[] = [];
    try {
      for (const file of files) {
        const isImg = file.type.startsWith('image/');
        const processed = isImg
          ? await imageCompression(file, {
              maxSizeMB: 0.85,
              maxWidthOrHeight: 1600,
              fileType: 'image/webp',
              initialQuality: 0.84,
              useWebWorker: false,
            })
          : file;
        const fileExt = isImg ? 'webp' : file.name.split('.').pop()?.toLowerCase() || 'bin';
        const fileName = `${uuidv4()}.${fileExt}`;
        const { error: uploadError } = await supabase.storage
          .from('media')
          .upload(fileName, processed, isImg ? { contentType: 'image/webp' } : undefined);
        if (uploadError) {
          failures.push(`${file.name}: ${uploadError.message}`);
          continue;
        }

        const { data } = supabase.storage.from('media').getPublicUrl(fileName);
        const record = {
          name: isImg ? file.name.replace(/\.[^.]+$/, '.webp') : file.name,
          url: data.publicUrl,
          storage_path: `media/${fileName}`,
          type: inferType(file),
          size: processed.size,
        };
        const { error: insertError } = await supabase.from('media').insert(record);
        if (insertError) {
          await supabase.storage.from('media').remove([fileName]);
          failures.push(`${file.name}: ${insertError.message}`);
        }
      }
      await fetchMedia();
      if (failures.length) cmsToast(`تم رفع بعض الملفات، وفشل ${failures.length} ملف.`, 'error');
      else cmsToast('تم رفع الملفات إلى مكتبة الوسائط بنجاح. يمكنك الضغط على أي ملف لتعديل اسمه ووصفه.', 'success');
    } catch (err) {
      console.error(err);
      cmsToast('فشل رفع الملفات.', 'error');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const openEditModal = (file: MediaFile) => {
    const meta = mediaMetaMap[file.url] || {};
    setEditingFile(file);
    setEditForm({
      displayName: meta.displayName || file.name || '',
      alt: meta.alt || '',
      title: meta.title || '',
      description: meta.description || '',
    });
    setReplacementFile(null);
  };

  const handleSaveEdit = async () => {
    if (!editingFile) return;
    setSavingEdit(true);
    try {
      let finalUrl = editingFile.url;
      let finalStoragePath = editingFile.storage_path || '';
      let finalSize = editingFile.size;
      let finalType = editingFile.type;
      const finalName = (editForm.displayName || editingFile.name || 'file').trim();

      if (replacementFile) {
        const isImg = replacementFile.type.startsWith('image/');
        const processed = isImg
          ? await imageCompression(replacementFile, {
              maxSizeMB: 0.85,
              maxWidthOrHeight: 1600,
              fileType: 'image/webp',
              initialQuality: 0.84,
              useWebWorker: false,
            })
          : replacementFile;
        const ext = isImg ? 'webp' : replacementFile.name.split('.').pop()?.toLowerCase() || 'bin';
        const newFileName = `${uuidv4()}.${ext}`;
        const { error: uploadErr } = await supabase.storage
          .from('media')
          .upload(newFileName, processed, isImg ? { contentType: 'image/webp' } : undefined);
        if (uploadErr) throw uploadErr;

        const { data } = supabase.storage.from('media').getPublicUrl(newFileName);
        finalUrl = data.publicUrl;
        finalStoragePath = `media/${newFileName}`;
        finalSize = processed.size;
        finalType = inferType(replacementFile);

        const oldPath = editingFile.storage_path?.replace(/^media\//, '') || editingFile.url.split('/').pop();
        if (oldPath && oldPath !== newFileName) {
          await supabase.storage.from('media').remove([oldPath]);
        }
      }

      const { error: dbErr } = await supabase
        .from('media')
        .update({
          name: finalName,
          url: finalUrl,
          storage_path: finalStoragePath,
          size: finalSize,
          type: finalType,
        })
        .eq('id', editingFile.id);
      if (dbErr) throw dbErr;

      const nextMeta = { ...mediaMetaMap };
      if (finalUrl !== editingFile.url) {
        delete nextMeta[editingFile.url];
      }
      nextMeta[finalUrl] = {
        displayName: finalName,
        alt: (editForm.alt || '').trim(),
        title: (editForm.title || '').trim(),
        description: (editForm.description || '').trim(),
      };
      await persistMetaMap(nextMeta);
      await fetchMedia();
      setEditingFile(null);
      setReplacementFile(null);
      cmsToast('تم حفظ تعديلات الملف وبيانات الـ SEO بنجاح.', 'success');
    } catch (err) {
      console.error(err);
      cmsToast('تعذر حفظ تعديلات الملف.', 'error');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async (id: string | number) => {
    const ok = await cmsConfirm('هل تريد حذف هذا الملف نهائياً؟', { confirmText: 'حذف الملف', danger: true });
    if (!ok) return;
    const fileToDelete = (mediaFiles || []).find((m) => m.id === id);
    if (!fileToDelete) return;
    try {
      let storagePath = fileToDelete.storage_path?.replace(/^media\//, '');
      if (!storagePath && fileToDelete.url) storagePath = fileToDelete.url.split('/').pop();

      if (storagePath) {
        const { error: storageError } = await supabase.storage.from('media').remove([storagePath]);
        if (storageError) throw storageError;
      }
      const { error: dbError } = await supabase.from('media').delete().eq('id', id);
      if (dbError) throw dbError;

      if (mediaMetaMap[fileToDelete.url]) {
        const nextMeta = { ...mediaMetaMap };
        delete nextMeta[fileToDelete.url];
        await persistMetaMap(nextMeta);
      }
      await fetchMedia();
      cmsToast('تم حذف الملف بنجاح.', 'success');
    } catch (err) {
      console.error(err);
      cmsToast('تعذر حذف الملف بالكامل.', 'error');
    }
  };

  const copyToClipboard = async (url: string, id: string | number) => {
    await navigator.clipboard.writeText(url);
    setCopiedId(id);
    cmsToast('تم نسخ رابط الملف إلى الحافظة.', 'success');
    setTimeout(() => setCopiedId(null), 2000);
  };

  const filteredMedia = (mediaFiles || []).filter((m) => {
    const meta = mediaMetaMap[m.url] || {};
    const q = search.toLowerCase();
    const matchesSearch =
      !q ||
      String(m.name || '').toLowerCase().includes(q) ||
      String(meta.displayName || '').toLowerCase().includes(q) ||
      String(meta.alt || '').toLowerCase().includes(q) ||
      String(meta.title || '').toLowerCase().includes(q) ||
      String(meta.description || '').toLowerCase().includes(q);
    const extImage = /\.(jpeg|jpg|gif|png|webp|svg)(\?|$)/i.test(m.url || '');
    const extVideo = /\.(mp4|webm|ogg)(\?|$)/i.test(m.url || '');
    const isImage = m.type === 'image' || extImage;
    const isVideo = m.type === 'video' || extVideo;
    const isDocument = m.type === 'document' || m.type === 'pdf' || (!isImage && !isVideo);
    const matchesFilter =
      filter === 'all' || (filter === 'image' && isImage) || (filter === 'video' && isVideo) || (filter === 'document' && isDocument);
    return matchesSearch && matchesFilter;
  });

  return (
    <div className={`bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden ${isModal ? 'h-full flex flex-col' : ''}`}>
      <div className="p-6 border-b bg-gray-50/50 flex flex-col md:flex-row md:items-center justify-between gap-4 shrink-0">
        <div>
          <h2 className="text-xl font-bold text-[#0F172A] flex items-center gap-2">
            <Folder className="w-6 h-6 text-[#0284C7]" /> مكتبة الوسائط
          </h2>
          <p className="text-xs text-gray-500 mt-1">
            يمكنك تعديل اسم كل ملف مرفوع، والنص البديل (Alt)، وعنوان ووصف الصورة للـ SEO، أو استبدال الملف مباشرة.
          </p>
        </div>
        <label className="bg-[#0284C7] text-white px-6 py-2 rounded-lg font-bold hover:bg-[#0369A1] cursor-pointer flex items-center gap-2 w-fit">
          <Upload className="w-5 h-5" />
          {uploading ? 'جاري الرفع والضغط...' : 'رفع ملفات'}
          <input type="file" multiple accept="image/*,video/*,application/pdf" className="hidden" onChange={handleUpload} disabled={uploading} />
        </label>
      </div>

      <div className="p-6 border-b flex flex-col md:flex-row gap-4 shrink-0">
        <div className="relative flex-1">
          <input
            placeholder="بحث بالاسم أو Alt أو الوصف..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border rounded-lg"
          />
          <Search className="absolute left-3 top-2.5 w-5 h-5 text-gray-400" />
        </div>
        <div className="flex gap-2 flex-wrap">
          {([['all', 'الكل'], ['image', 'صور'], ['video', 'فيديو'], ['document', 'مستندات']] as const).map(([value, label]) => (
            <button
              key={value}
              onClick={() => setFilter(value)}
              className={`px-4 py-2 rounded-lg font-medium ${filter === value ? 'bg-[#0284C7] text-white' : 'bg-gray-100 hover:bg-gray-200'}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className={`p-6 ${isModal ? 'overflow-y-auto flex-1' : ''}`}>
        {filteredMedia.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <ImageIcon className="w-16 h-16 mx-auto mb-4 opacity-50" />
            <p>لا توجد ملفات مطابقة.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {filteredMedia.map((file) => {
              const meta = mediaMetaMap[file.url] || {};
              const isImage = file.type === 'image' || /\.(jpeg|jpg|gif|png|webp|svg)(\?|$)/i.test(file.url || '');
              const isVideo = file.type === 'video' || /\.(mp4|webm|ogg)(\?|$)/i.test(file.url || '');
              return (
                <div
                  key={file.id}
                  className="group relative border rounded-lg overflow-hidden hover:shadow-md bg-gray-50 cursor-pointer"
                  onClick={() => onSelect?.(file.url)}
                >
                  <div className="aspect-square bg-gray-100 flex items-center justify-center relative">
                    {isImage ? (
                      <img loading="lazy" decoding="async" src={file.url} alt={meta.alt || file.name || 'صورة'} className="w-full h-full object-cover" />
                    ) : isVideo ? (
                      <Video className="w-12 h-12 text-gray-400" />
                    ) : (
                      <File className="w-12 h-12 text-gray-400" />
                    )}
                    {meta.alt && (
                      <span className="absolute top-1.5 right-1.5 text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-600 text-white shadow-sm">
                        Alt ✓
                      </span>
                    )}
                    {!isModal && (
                      <div className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); openEditModal(file); }}
                          className="p-2 bg-white rounded-full text-[#0284C7] hover:bg-sky-50"
                          title="تعديل البيانات واستبدال الملف"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); copyToClipboard(file.url, file.id); }}
                          className="p-2 bg-white rounded-full text-slate-700"
                          title="نسخ الرابط"
                        >
                          {copiedId === file.id ? <CheckCircle2 className="w-4 h-4 text-green-500" /> : <LinkIcon className="w-4 h-4" />}
                        </button>
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); handleDelete(file.id); }}
                          className="p-2 bg-white rounded-full text-red-500"
                          title="حذف"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                  <div className="p-2 text-xs">
                    <p className="truncate font-semibold text-gray-800">{meta.displayName || file.name}</p>
                    <p className="text-gray-500 flex items-center justify-between gap-1 mt-0.5">
                      <span>{file.size ? `${Math.round(file.size / 1024)} KB` : file.type || 'ملف'}</span>
                      {!isModal && (
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); openEditModal(file); }}
                          className="text-[#0284C7] font-bold hover:underline"
                        >
                          تعديل
                        </button>
                      )}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {editingFile && (
        <div
          dir="rtl"
          className="fixed inset-0 z-[10000] bg-slate-900/55 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setEditingFile(null)}
        >
          <div
            className="bg-white border border-gray-200 shadow-2xl rounded-2xl max-w-lg w-full overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b bg-gray-50 flex items-center justify-between">
              <h3 className="font-bold text-gray-900 flex items-center gap-2">
                <Edit3 className="w-5 h-5 text-[#0284C7]" />
                تعديل بيانات الملف والـ SEO
              </h3>
              <button type="button" onClick={() => setEditingFile(null)} className="text-gray-400 hover:text-gray-700 p-1">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              <div className="flex items-center gap-4 bg-gray-50 p-3 rounded-xl border">
                <div className="w-20 h-20 rounded-lg overflow-hidden bg-gray-200 shrink-0 flex items-center justify-center">
                  {editingFile.type === 'image' || /\.(jpeg|jpg|gif|png|webp|svg)(\?|$)/i.test(editingFile.url || '') ? (
                    <img src={editingFile.url} alt={editForm.alt || editingFile.name} className="w-full h-full object-cover" />
                  ) : (
                    <File className="w-8 h-8 text-gray-400" />
                  )}
                </div>
                <div className="min-w-0 flex-1 space-y-2">
                  <p className="text-xs text-gray-500 truncate" dir="ltr">{editingFile.url}</p>
                  <label className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0284C7] hover:bg-sky-50 border border-sky-200 px-3 py-1.5 rounded-lg cursor-pointer">
                    <RefreshCw className="w-3.5 h-3.5" />
                    {replacementFile ? `تم اختيار: ${replacementFile.name}` : 'استبدال الملف / الصورة'}
                    <input
                      type="file"
                      accept="image/*,video/*,application/pdf"
                      className="hidden"
                      onChange={(e) => setReplacementFile(e.target.files?.[0] || null)}
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1">الاسم الظاهر للملف</label>
                <input
                  type="text"
                  value={editForm.displayName || ''}
                  onChange={(e) => setEditForm((p) => ({ ...p, displayName: e.target.value }))}
                  className="w-full px-3.5 py-2 border rounded-lg text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1">النص البديل (Alt Text) لمحركات البحث</label>
                <input
                  type="text"
                  value={editForm.alt || ''}
                  onChange={(e) => setEditForm((p) => ({ ...p, alt: e.target.value }))}
                  placeholder="مثال: تركيب كابينة شاور زجاج سيكوريت بالرياض"
                  className="w-full px-3.5 py-2 border rounded-lg text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1">عنوان الصورة (Title)</label>
                <input
                  type="text"
                  value={editForm.title || ''}
                  onChange={(e) => setEditForm((p) => ({ ...p, title: e.target.value }))}
                  className="w-full px-3.5 py-2 border rounded-lg text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1">وصف الصورة لمحركات البحث والذكاء الاصطناعي</label>
                <textarea
                  rows={3}
                  value={editForm.description || ''}
                  onChange={(e) => setEditForm((p) => ({ ...p, description: e.target.value }))}
                  className="w-full px-3.5 py-2 border rounded-lg text-sm"
                />
              </div>
            </div>
            <div className="px-6 py-4 border-t bg-gray-50 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingFile(null)}
                className="px-4 py-2 rounded-lg border bg-white text-sm font-bold text-gray-700 hover:bg-gray-50"
              >
                إلغاء
              </button>
              <button
                type="button"
                disabled={savingEdit}
                onClick={handleSaveEdit}
                className="px-5 py-2 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white text-sm font-bold flex items-center gap-2 disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                {savingEdit ? 'جاري الحفظ...' : 'حفظ التعديلات'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
