import { memo } from 'react';
import { Cloud } from 'lucide-react';

interface DriveBackupProps {
  isBackingUp: boolean;
  accessToken: string | null;
  backupToDrive: () => void;
}

const DriveBackup = memo(({ isBackingUp, backupToDrive }: DriveBackupProps) => {
  return (
    <div className="bg-white border border-slate-200 shadow-sm rounded-2xl p-8 sm:p-10 text-center">
      <div className="w-16 h-16 rounded-2xl bg-sky-50 border border-sky-200 mx-auto mb-5 flex items-center justify-center">
        <Cloud className="w-8 h-8 text-[#0284C7]" />
      </div>
      <h2 className="text-2xl font-bold text-[#0F172A] mb-3">نسخة احتياطية للبيانات</h2>
      <p className="text-slate-600 text-sm mb-8 max-w-lg mx-auto leading-relaxed">
        يمكنك تنزيل نسخة احتياطية محلية (JSON) تضم جميع الرسائل ومحتوى الموقع وملفات الوسائط وحفظها مباشرة على جهازك.
      </p>

      <button
        type="button"
        onClick={backupToDrive}
        disabled={isBackingUp}
        className="inline-flex items-center gap-2.5 px-8 py-3.5 rounded-full bg-[#0284C7] hover:bg-[#0369A1] text-white font-bold text-sm shadow-sm transition-colors disabled:opacity-50"
      >
        <Cloud className="w-5 h-5" />
        {isBackingUp ? 'جاري إنشاء النسخة...' : 'إنشاء نسخة احتياطية الآن'}
      </button>
    </div>
  );
});

DriveBackup.displayName = 'DriveBackup';
export default DriveBackup;
