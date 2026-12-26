import { useEffect, useState } from 'react';
import { Activity, Shield, Users } from 'lucide-react';
import { supabase } from '../../lib/supabase';

export function AdminUsersView() {
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    supabase
      .from('admins')
      .select('user_id,email,created_at')
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (error) console.error(error);
        else setRows(data || []);
        setLoading(false);
      });
  }, []);

  return (
    <div className="bg-white border border-slate-200 shadow-sm rounded-2xl p-6 sm:p-7">
      <h2 className="text-xl font-bold text-[#0F172A] flex gap-2.5 items-center">
        <Users className="w-5 h-5 text-[#0284C7]" />
        المستخدمون الإداريون
      </h2>
      <p className="text-sm text-slate-600 mt-2 mb-5">
        تعرض هذه الصفحة حسابات الإدارة المصرح بها فقط، ولا تكشف auth.users للواجهة.
      </p>
      {loading ? (
        <div className="py-6 text-slate-500 text-sm">جاري التحميل...</div>
      ) : (
        <div className="divide-y divide-slate-100">
          {rows.map((r) => (
            <div key={r.user_id} className="py-3.5 flex justify-between items-center gap-3 text-sm">
              <span className="font-semibold text-[#0F172A]">{r.email || 'بدون بريد'}</span>
              <code className="text-xs text-[#0284C7] cms-tabular" dir="ltr">
                {String(r.user_id).slice(0, 8)}…
              </code>
            </div>
          ))}
          {rows.length === 0 && (
            <div className="text-slate-500 py-8 text-center text-sm">لا توجد بيانات متاحة.</div>
          )}
        </div>
      )}
    </div>
  );
}

export function RolesView() {
  return (
    <div className="bg-white border border-slate-200 shadow-sm rounded-2xl p-6 sm:p-7 space-y-4">
      <h2 className="text-xl font-bold text-[#0F172A] flex gap-2.5 items-center">
        <Shield className="w-5 h-5 text-[#0284C7]" />
        الصلاحيات والأمان
      </h2>
      <p className="text-slate-600 text-sm leading-7">
        النظام الحالي يعتمد صلاحية Admin المسجلة في جدول <code className="text-[#0284C7] font-mono">admins</code>. لم يتم اختراع RBAC وهمي أو منح صلاحيات من الواجهة. يمكن توسيع الأدوار لاحقاً عند إضافة نموذج صلاحيات في قاعدة البيانات.
      </p>
      <div className="bg-sky-50 text-[#0F172A] border border-sky-200 rounded-2xl p-4 text-sm font-medium">
        الحماية الحالية: المستخدم المسجل لا يدخل لوحة الإدارة إلا إذا كان موجوداً في جدول admins.
      </div>
    </div>
  );
}

export function ActivityView() {
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    supabase
      .from('admin_activity')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100)
      .then(({ data, error }) => {
        if (error) console.error(error);
        else setRows(data || []);
        setLoading(false);
      });
  }, []);

  return (
    <div className="bg-white border border-slate-200 shadow-sm rounded-2xl p-6 sm:p-7">
      <h2 className="text-xl font-bold text-[#0F172A] flex gap-2.5 items-center">
        <Activity className="w-5 h-5 text-[#0284C7]" />
        سجل النشاطات
      </h2>
      {loading ? (
        <div className="py-8 text-slate-500 text-sm">جاري التحميل...</div>
      ) : (
        <div className="divide-y divide-slate-100 mt-5">
          {rows.map((r) => (
            <div key={r.id} className="py-3.5">
              <div className="font-semibold text-sm text-[#0F172A]">{r.action}</div>
              <div className="text-xs text-slate-500 mt-1 cms-tabular">
                {r.entity_type || 'system'} · {new Date(r.created_at).toLocaleString('ar-SA')}
              </div>
            </div>
          ))}
          {rows.length === 0 && (
            <div className="py-8 text-slate-500 text-center text-sm">لا توجد نشاطات مسجلة بعد.</div>
          )}
        </div>
      )}
    </div>
  );
}
