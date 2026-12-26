import { memo, useMemo, useState } from 'react';
import { Mail, Search, Archive, Trash2, CheckCircle2, Circle } from 'lucide-react';
import { Message } from './types';
import { supabase } from '../../lib/supabase';
import { cmsConfirm, cmsToast } from '../../lib/cmsNotify';

interface MessagesProps {
  messages: Message[];
  loading: boolean;
  onRefresh?: () => void | Promise<void>;
}

const Messages = memo(({ messages, loading, onRefresh }: MessagesProps) => {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'unread' | 'archived'>('all');
  const [busyId, setBusyId] = useState<number | null>(null);

  const filtered = useMemo(
    () =>
      (messages || []).filter((msg) => {
        const haystack = `${msg.name || ''} ${msg.email || ''} ${msg.phone || ''} ${msg.service || ''} ${msg.message || ''}`.toLowerCase();
        const matchesSearch = haystack.includes(search.toLowerCase());
        const isArchived = msg.status === 'archived' || !!msg.archived_at;
        const matchesFilter =
          filter === 'all' ||
          (filter === 'unread' && !msg.is_read && !isArchived) ||
          (filter === 'archived' && isArchived);
        return matchesSearch && matchesFilter;
      }),
    [messages, search, filter]
  );

  const updateMessage = async (id: number, patch: Partial<Message>) => {
    setBusyId(id);
    try {
      const { error } = await supabase.from('messages').update(patch).eq('id', id);
      if (error) throw error;
      await onRefresh?.();
    } catch (error) {
      console.error('Message update failed:', error);
      cmsToast('تعذر تحديث الرسالة.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const deleteMessage = async (id: number) => {
    const ok = await cmsConfirm('هل تريد حذف هذه الرسالة نهائياً؟', {
      confirmText: 'حذف الرسالة',
      danger: true,
    });
    if (!ok) return;
    setBusyId(id);
    try {
      const { error } = await supabase.from('messages').delete().eq('id', id);
      if (error) throw error;
      await onRefresh?.();
      cmsToast('تم حذف الرسالة بنجاح.', 'success');
    } catch (error) {
      console.error('Message delete failed:', error);
      cmsToast('تعذر حذف الرسالة.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  if (loading) {
    return (
      <div className="bg-white border border-slate-200 shadow-sm rounded-2xl p-10 text-center text-slate-500">
        جاري تحميل الرسائل...
      </div>
    );
  }

  return (
    <div className="bg-white border border-slate-200 shadow-sm rounded-2xl overflow-hidden">
      <div className="p-5 sm:p-6 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <h2 className="text-xl font-bold text-[#0F172A] flex items-center gap-2.5">
          <Mail className="w-5 h-5 text-[#0284C7]" />
          <span>الرسائل الواردة</span>
        </h2>
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative">
            <Search className="absolute right-3 top-2.5 w-4 h-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="بحث في الرسائل..."
              className="border border-slate-200 bg-slate-50 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0284C7] focus:bg-white focus:ring-2 focus:ring-[#0284C7]/20 rounded-xl pr-9 pl-3 py-2 text-sm w-full transition-all"
            />
          </div>
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value as any)}
            className="border border-slate-200 bg-slate-50 text-slate-900 focus:outline-none focus:border-[#0284C7] focus:bg-white focus:ring-2 focus:ring-[#0284C7]/20 rounded-xl px-3 py-2 text-sm transition-all"
          >
            <option value="all">الكل</option>
            <option value="unread">غير مقروءة</option>
            <option value="archived">مؤرشفة</option>
          </select>
        </div>
      </div>

      <div className="divide-y divide-slate-100">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-slate-500">لا توجد رسائل مطابقة.</div>
        ) : (
          filtered.map((msg) => {
            const archived = msg.status === 'archived' || !!msg.archived_at;
            return (
              <div
                key={msg.id}
                className={`p-5 sm:p-6 transition-colors ${
                  !msg.is_read && !archived ? 'bg-sky-50/50' : 'bg-white'
                }`}
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <h3 className="font-bold text-[#0F172A]">{msg.name}</h3>
                      {!msg.is_read && !archived && (
                        <>
                          <span aria-hidden="true" className="text-slate-300">·</span>
                          <span className="text-xs font-semibold text-[#0284C7]">رسالة جديدة</span>
                        </>
                      )}
                      {archived && (
                        <>
                          <span aria-hidden="true" className="text-slate-300">·</span>
                          <span className="text-xs text-slate-400">مؤرشفة</span>
                        </>
                      )}
                    </div>
                    <div className="text-xs text-slate-500 mt-1.5 flex flex-wrap gap-x-3 gap-y-1 cms-tabular" dir="auto">
                      {msg.phone && (
                        <a href={`tel:${msg.phone}`} className="hover:text-[#0284C7] transition-colors">
                          {msg.phone}
                        </a>
                      )}
                      {msg.email && (
                        <a href={`mailto:${msg.email}`} className="hover:text-[#0284C7] transition-colors">
                          {msg.email}
                        </a>
                      )}
                      {msg.service && <span>الخدمة: {msg.service}</span>}
                    </div>
                    <p className="text-slate-700 text-sm mt-3 whitespace-pre-wrap leading-relaxed">
                      {msg.message}
                    </p>
                    <span className="text-xs text-slate-400 mt-3 block cms-tabular">
                      {new Date(msg.created_at).toLocaleString('ar-SA')}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={busyId === msg.id}
                      onClick={() =>
                        updateMessage(msg.id, {
                          is_read: !msg.is_read,
                          status: !msg.is_read ? 'read' : 'new',
                        })
                      }
                      className="p-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 transition-colors disabled:opacity-50"
                      title={msg.is_read ? 'تحديد كغير مقروءة' : 'تحديد كمقروءة'}
                    >
                      {msg.is_read ? (
                        <Circle className="w-4 h-4 text-slate-400" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4 text-[#0284C7]" />
                      )}
                    </button>
                    <button
                      type="button"
                      disabled={busyId === msg.id}
                      onClick={() =>
                        updateMessage(
                          msg.id,
                          archived
                            ? { status: 'read', archived_at: null }
                            : { status: 'archived', archived_at: new Date().toISOString(), is_read: true }
                        )
                      }
                      className="p-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 transition-colors disabled:opacity-50"
                      title={archived ? 'إلغاء الأرشفة' : 'أرشفة'}
                    >
                      <Archive className="w-4 h-4 text-slate-600" />
                    </button>
                    <button
                      type="button"
                      disabled={busyId === msg.id}
                      onClick={() => deleteMessage(msg.id)}
                      className="p-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-600 transition-colors disabled:opacity-50"
                      title="حذف"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
});

Messages.displayName = 'Messages';
export default Messages;
