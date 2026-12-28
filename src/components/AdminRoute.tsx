import React from 'react';
import { useAuth } from '../contexts/AuthContext';

export default function AdminRoute({ children }: { children: React.ReactNode }) {
  const { loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#faf5ec] flex items-center justify-center" dir="rtl">
        <div className="bg-white border border-[#c39a3b]/30 shadow-sm rounded-2xl px-8 py-7 flex flex-col items-center gap-4">
          <div className="w-10 h-10 rounded-full border-2 border-[#f3e7cd] border-t-[#c39a3b] animate-spin" />
          <span className="text-sm font-semibold text-[#16283f]">جاري التحقق من صلاحيات لوحة التحكم...</span>
        </div>
      </div>
    );
  }

  // Dashboard.tsx handles both unauthenticated sign-in and non-admin instructions cleanly
  return <>{children}</>;
}
