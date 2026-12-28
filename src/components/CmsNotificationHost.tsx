import React, { useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import {
  CMS_CONFIRM_EVENT,
  CMS_TOAST_EVENT,
  CmsConfirmEventDetail,
  CmsToastEventDetail,
} from '../lib/cmsNotify';

export default function CmsNotificationHost() {
  const [toasts, setToasts] = useState<CmsToastEventDetail[]>([]);
  const [confirmState, setConfirmState] = useState<CmsConfirmEventDetail | null>(null);

  useEffect(() => {
    const onToast = (event: Event) => {
      const detail = (event as CustomEvent<CmsToastEventDetail>).detail;
      if (!detail) return;
      setToasts((prev) => [...prev, detail]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== detail.id));
      }, 4000);
    };

    const onConfirm = (event: Event) => {
      const detail = (event as CustomEvent<CmsConfirmEventDetail>).detail;
      if (!detail) return;
      setConfirmState(detail);
    };

    window.addEventListener(CMS_TOAST_EVENT, onToast);
    window.addEventListener(CMS_CONFIRM_EVENT, onConfirm);
    return () => {
      window.removeEventListener(CMS_TOAST_EVENT, onToast);
      window.removeEventListener(CMS_CONFIRM_EVENT, onConfirm);
    };
  }, []);

  const handleConfirmChoice = (accepted: boolean) => {
    if (!confirmState) return;
    const resolver = confirmState.resolve;
    setConfirmState(null);
    resolver(accepted);
  };

  return (
    <>
      {toasts.length > 0 && (
        <div
          dir="rtl"
          className="fixed bottom-24 md:bottom-6 left-5 z-[10000] flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2.5rem)] pointer-events-none"
        >
          {toasts.map((toast) => {
            const isSuccess = toast.type === 'success';
            const isError = toast.type === 'error';
            return (
              <div
                key={toast.id}
                className={`pointer-events-auto bg-white shadow-xl border flex items-start gap-3 p-4 rounded-2xl text-sm font-semibold transition-all ${
                  isSuccess
                    ? 'text-emerald-800 border-emerald-200'
                    : isError
                    ? 'text-rose-800 border-rose-200'
                    : 'text-[#16283f] border-[#c39a3b]/40'
                }`}
              >
                {isSuccess ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                ) : isError ? (
                  <AlertCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
                ) : (
                  <Info className="w-5 h-5 text-[#a37e28] shrink-0 mt-0.5" />
                )}
                <div className="flex-1 whitespace-pre-wrap leading-relaxed">{toast.message}</div>
                <button
                  type="button"
                  onClick={() => setToasts((prev) => prev.filter((item) => item.id !== toast.id))}
                  className="text-slate-400 hover:text-slate-700 p-0.5 transition-colors"
                  aria-label="إغلاق التنبيه"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {confirmState && (
        <div
          dir="rtl"
          className="fixed inset-0 z-[10001] bg-[#16283f]/55 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => handleConfirmChoice(false)}
        >
          <div
            className="bg-white border border-[#c39a3b]/25 shadow-2xl rounded-2xl max-w-md w-full p-6 space-y-5 text-[#16283f]"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-bold text-[#16283f]">تأكيد الإجراء</h3>
            <p className="text-slate-600 text-sm whitespace-pre-wrap leading-relaxed">
              {confirmState.message}
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => handleConfirmChoice(false)}
                className="px-4 py-2.5 rounded-xl font-semibold text-sm bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
              >
                {confirmState.cancelText || 'إلغاء'}
              </button>
              <button
                type="button"
                onClick={() => handleConfirmChoice(true)}
                className={`px-5 py-2.5 rounded-xl text-white font-semibold text-sm transition-colors ${
                  confirmState.danger !== false
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : 'bg-[#a37e28] hover:bg-[#6E5422]'
                }`}
              >
                {confirmState.confirmText || 'تأكيد'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
