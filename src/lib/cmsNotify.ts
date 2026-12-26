export type CmsToastType = 'success' | 'error' | 'info';

export interface CmsToastEventDetail {
  id: string;
  message: string;
  type: CmsToastType;
}

export interface CmsConfirmEventDetail {
  message: string;
  confirmText?: string;
  cancelText?: string;
  danger?: boolean;
  resolve: (confirmed: boolean) => void;
}

export const CMS_TOAST_EVENT = 'riyadh-glass:cms-toast';
export const CMS_CONFIRM_EVENT = 'riyadh-glass:cms-confirm';

export function cmsToast(message: string, type: CmsToastType = 'info') {
  if (typeof window === 'undefined') return;
  const detail: CmsToastEventDetail = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    message,
    type,
  };
  window.dispatchEvent(new CustomEvent<CmsToastEventDetail>(CMS_TOAST_EVENT, { detail }));
}

export function cmsConfirm(
  message: string,
  options?: { confirmText?: string; cancelText?: string; danger?: boolean }
): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  return new Promise<boolean>((resolve) => {
    const detail: CmsConfirmEventDetail = {
      message,
      confirmText: options?.confirmText,
      cancelText: options?.cancelText,
      danger: options?.danger,
      resolve,
    };
    window.dispatchEvent(new CustomEvent<CmsConfirmEventDetail>(CMS_CONFIRM_EVENT, { detail }));
  });
}
