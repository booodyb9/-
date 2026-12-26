import React from 'react';
import { useAuth } from '../contexts/AuthContext';

export default function AdminRoute({ children }: { children: React.ReactNode }) {
  const { loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center" dir="rtl">
        <div className="bg-white border border-slate-200 shadow-sm rounded-2xl px-8 py-7 flex flex-col items-center gap-4">
          <div className="w-10 h-10 rounded-full border-2 border-slate-200 border-t-[#0284C7] animate-spin" />
          <span className="text-sm font-semibold text-slate-700">جاري التحقق من صلاحيات لوحة التحكم...</span>
        </div>
      </div>
    );
  }

  // Dashboard.tsx handles both unauthenticated sign-in and non-admin instructions cleanly
  return <>{children}</>;
}
