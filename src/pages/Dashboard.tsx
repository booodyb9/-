import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Copy, Check, ArrowRight, Eye, EyeOff, Mail, KeyRound, RefreshCw } from 'lucide-react';
import ErrorBoundary from '../components/ErrorBoundary';
import CmsNotificationHost from '../components/CmsNotificationHost';
import DashboardLayout from './dashboard/DashboardLayout';
import { useAuth } from '../contexts/AuthContext';
import { useContent } from '../contexts/ContentContext';
import Messages from './dashboard/Messages';
import MediaLibrary from './dashboard/MediaLibrary';
import DriveBackup from './dashboard/DriveBackup';
import PerformanceTool from './dashboard/PerformanceTool';
import ContentManager from './dashboard/ContentManager';
import PagesManager from './dashboard/PagesManager';
import DashboardHome from './dashboard/DashboardHome';
import FormBuilder from './dashboard/FormBuilder';
import HomepageBuilder from './dashboard/HomepageBuilder';
import BulkGalleryUpload from './dashboard/BulkGalleryUpload';
import PortfolioManagerV2 from './dashboard/PortfolioManagerV2';
import SiteSettings from './dashboard/SiteSettings';
import LeadsManager from './dashboard/LeadsManager';
import ConversionAnalytics from './dashboard/ConversionAnalytics';
import AI_SEO_Dashboard from './dashboard/AI_SEO_Dashboard';
import { AdminUsersView, RolesView, ActivityView } from './dashboard/SystemAdmin';
import { Message } from './dashboard/types';
import { supabase } from '../lib/supabase';
import { cmsToast } from '../lib/cmsNotify';

function translateAuthError(rawMessage?: string): string {
  const msg = String(rawMessage || '');
  if (/invalid login credentials/i.test(msg)) {
    return 'البريد الإلكتروني أو كلمة المرور غير صحيحة. تأكد من البريد المسجل سابقاً في الإدارة، أو اضغط على (نسيت كلمة المرور / دخول عبر البريد).';
  }
  if (/email not confirmed/i.test(msg)) {
    return 'هذا البريد غير مؤكد بعد. افتح رسالة التفعيل في بريدك الإلكتروني أولاً ثم أعد تسجيل الدخول.';
  }
  if (/user already registered/i.test(msg)) {
    return 'هذا البريد مسجل بالفعل. انتقل إلى تبويب (تسجيل الدخول) أو استعد كلمة المرور.';
  }
  if (/signups not allowed|user not found/i.test(msg)) {
    return 'هذا البريد غير مسجل مسبقاً. تأكد من كتابة بريد الإدارة الصحيح أو أنشئ حساب مدير جديد.';
  }
  if (/rate limit|for security purposes/i.test(msg)) {
    return 'تم إرسال طلب تحقق مؤخراً. يرجى الانتظار 60 ثانية قبل المحاولة مرة أخرى.';
  }
  if (/token has expired|otp_expired|invalid/i.test(msg)) {
    return 'انتهت صلاحية الرمز أو الرابط أو أنه غير صحيح. اطلب رمزاً جديداً وحاول مرة أخرى.';
  }
  if (/password should be at least/i.test(msg)) {
    return 'يجب ألا تقل كلمة المرور عن 6 أحرف.';
  }
  return msg || 'تعذر إتمام عملية المصادقة، يرجى المحاولة مرة أخرى.';
}

type DashboardTab =
  | 'ai_seo'
  | 'home'
  | 'hero'
  | 'messages'
  | 'leads'
  | 'conversion_analytics'
  | 'content'
  | 'pages'
  | 'drive'
  | 'media'
  | 'bulk_upload'
  | 'forms'
  | 'settings'
  | 'services'
  | 'portfolio'
  | 'blog'
  | 'testimonials'
  | 'faq'
  | 'partners'
  | 'homepage_builder'
  | 'navigation'
  | 'seo'
  | 'social'
  | 'users'
  | 'roles'
  | 'activity'
  | 'backup'
  | 'performance';

export default function Dashboard() {
  const {
    user,
    loading,
    isRecoveryMode,
    clearRecoveryMode,
    signInWithEmail,
    signUpWithEmail,
    sendPasswordReset,
    sendEmailOtp,
    verifyEmailCodeOrLink,
    updatePassword,
    refreshAdminStatus,
    logout,
    token,
    isAdmin,
  } = useAuth();

  const [authMode, setAuthMode] = useState<'signin' | 'magic' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [otpOrLink, setOtpOrLink] = useState('');
  const [emailSentStep, setEmailSentStep] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authInfo, setAuthInfo] = useState('');
  const [copiedSql, setCopiedSql] = useState(false);

  const { contents, loading: contentsLoading, refreshContent: fetchContents, mediaFiles, fetchMedia } = useContent();
  const [messages, setMessages] = useState<Message[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [activeTab, setActiveTab] = useState<DashboardTab>('home');
  const [isBackingUp, setIsBackingUp] = useState(false);

  const resetFeedback = () => {
    setAuthError('');
    setAuthInfo('');
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    resetFeedback();
    setAuthBusy(true);
    try {
      if (authMode === 'signin') {
        const result = await signInWithEmail(email, password);
        if (result.error) {
          setAuthError(translateAuthError(result.error.message));
        }
      } else if (authMode === 'signup') {
        const result = await signUpWithEmail(email, password);
        if (result.error) {
          setAuthError(translateAuthError(result.error.message));
        } else if (result.needsConfirmation) {
          setAuthInfo('تم إنشاء الحساب بنجاح! افتح بريدك الإلكتروني واضغط على رابط التفعيل، ثم عد لتسجيل الدخول.');
          setAuthMode('signin');
        } else {
          setAuthInfo('تم إنشاء الحساب وتسجيل الدخول بنجاح.');
        }
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSendOtpEmail = async () => {
    if (!email.trim()) {
      setAuthError('يرجى إدخال البريد الإلكتروني أولاً.');
      return;
    }
    resetFeedback();
    setAuthBusy(true);
    try {
      const result = await sendEmailOtp(email);
      if (result.error) {
        setAuthError(translateAuthError(result.error.message));
      } else {
        setEmailSentStep(true);
        setAuthInfo('تم إرسال رسالة الدخول إلى بريدك الإلكتروني! افتح البريد واضغط على الرابط، أو الصق الرمز / الرابط في الخانة بالأسفل للدخول فوراً.');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSendPasswordReset = async () => {
    if (!email.trim()) {
      setAuthError('يرجى إدخال البريد الإلكتروني أولاً.');
      return;
    }
    resetFeedback();
    setAuthBusy(true);
    try {
      const result = await sendPasswordReset(email);
      if (result.error) {
        setAuthError(translateAuthError(result.error.message));
      } else {
        setEmailSentStep(true);
        setAuthInfo('تم إرسال رابط استعادة كلمة المرور إلى بريدك الإلكتروني! افتح الرابط من البريد أو الصقه بالأسفل لتعيين كلمة مرور جديدة.');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleVerifyCodeOrLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpOrLink.trim()) {
      setAuthError('يرجى إدخال الرمز أو لصق رابط التفعيل المرسل إلى بريدك.');
      return;
    }
    resetFeedback();
    setAuthBusy(true);
    try {
      const result = await verifyEmailCodeOrLink(email, otpOrLink);
      if (result.error) {
        setAuthError(translateAuthError(result.error.message));
      } else {
        setOtpOrLink('');
        cmsToast('تم التحقق وتسجيل الدخول بنجاح.', 'success');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSaveNewPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    resetFeedback();
    if (newPassword.length < 6) {
      setAuthError('يجب ألا تقل كلمة المرور الجديدة عن 6 أحرف.');
      return;
    }
    setAuthBusy(true);
    try {
      const result = await updatePassword(newPassword);
      if (result.error) {
        setAuthError(translateAuthError(result.error.message));
      } else {
        setNewPassword('');
        cmsToast('تم حفظ كلمة المرور الجديدة بنجاح!', 'success');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const fetchMessages = useCallback(async () => {
    setLoadingMessages(true);
    try {
      const { data, error } = await supabase.from('messages').select('*').order('created_at', { ascending: false });
      if (error) throw error;
      setMessages((data || []) as Message[]);
    } catch (error) {
      console.error('Failed to fetch messages:', error);
    } finally {
      setLoadingMessages(false);
    }
  }, []);

  useEffect(() => {
    if (!user || !isAdmin) return;
    fetchMessages();
    const channel = supabase
      .channel('messages_changes_admin')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, fetchMessages)
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, isAdmin, fetchMessages]);

  const backupToDrive = useCallback(async () => {
    setIsBackingUp(true);
    try {
      const backupData = { timestamp: new Date().toISOString(), messages, contents, mediaFiles };
      const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `riyadh-glass-local-backup-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      cmsToast('تم تنزيل النسخة الاحتياطية المحلية بنجاح.', 'success');
    } catch (error) {
      console.error('Error backing up:', error);
      cmsToast('حدث خطأ أثناء إنشاء النسخة الاحتياطية.', 'error');
    } finally {
      setIsBackingUp(false);
    }
  }, [messages, contents, mediaFiles]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4" dir="rtl">
        <div className="bg-white border border-slate-200 shadow-sm rounded-3xl px-8 py-7 flex flex-col items-center gap-4">
          <div className="w-11 h-11 rounded-full border-2 border-slate-200 border-t-[#0284C7] animate-spin" />
          <span className="text-sm font-semibold text-slate-700">جاري تحميل لوحة التحكم...</span>
        </div>
      </div>
    );
  }

  if (user && isRecoveryMode) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4 py-12" dir="rtl">
        <CmsNotificationHost />
        <div className="bg-white border border-slate-200 shadow-xl p-8 rounded-3xl max-w-md w-full space-y-5">
          <div className="w-12 h-12 rounded-2xl bg-sky-50 border border-sky-200 flex items-center justify-center">
            <KeyRound className="w-6 h-6 text-[#0284C7]" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-[#0F172A]">تعيين كلمة مرور جديدة</h2>
            <p className="text-sm text-slate-600 mt-1">
              الحساب الحالي: <span className="font-semibold text-[#0284C7]" dir="ltr">{user.email}</span>
            </p>
          </div>
          {authError && (
            <div className="bg-rose-50 text-rose-700 border border-rose-200 p-3.5 rounded-xl text-xs font-semibold leading-relaxed">
              {authError}
            </div>
          )}
          <form onSubmit={handleSaveNewPassword} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">كلمة المرور الجديدة</label>
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="أدخل كلمة مرور لا تقل عن 6 أحرف"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0284C7] focus:bg-white focus:ring-2 focus:ring-[#0284C7]/20 text-left text-sm transition-all"
                dir="ltr"
                minLength={6}
                required
              />
            </div>
            <button
              type="submit"
              disabled={authBusy}
              className="w-full py-3.5 px-4 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white font-bold text-sm transition-colors disabled:opacity-60"
            >
              {authBusy ? 'جاري الحفظ...' : 'حفظ كلمة المرور والدخول'}
            </button>
            <button
              type="button"
              onClick={clearRecoveryMode}
              className="w-full py-2.5 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors"
            >
              تخطي والمتابعة إلى لوحة التحكم
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (!user || !isAdmin) {
    const safeSqlEmail = (user?.email || '').replace(/'/g, "''");
    const adminSql = user
      ? `insert into public.admins (user_id, email) values ('${user.id}', '${safeSqlEmail}') on conflict (user_id) do nothing;`
      : '';

    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4 py-10" dir="rtl">
        <CmsNotificationHost />
        <div className="w-full max-w-md bg-white border border-slate-200 shadow-xl p-7 sm:p-9 rounded-3xl flex flex-col justify-center">
          <div className="flex items-center justify-between mb-7">
            <div className="w-12 h-12 rounded-2xl bg-sky-50 border border-sky-200 flex items-center justify-center">
              <ShieldCheck className="w-6 h-6 text-[#0284C7]" />
            </div>
            <Link
              to="/"
              className="px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <ArrowRight className="w-4 h-4" />
              العودة للموقع
            </Link>
          </div>

          <h2 className="text-2xl sm:text-3xl font-bold text-[#0F172A] mb-2">نظام إدارة المحتوى (CMS)</h2>
          <p className="text-sm text-slate-600 mb-6 leading-relaxed">
            بوابة الإدارة الخاصة بموقع شركة زجاج الرياض للتحكم الكامل بالمحتوى والمشاريع وإعدادات الظهور.
          </p>

          {!user ? (
            <>
              <div className="grid grid-cols-3 gap-1.5 p-1.5 bg-slate-100 border border-slate-200 rounded-2xl mb-6">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('signin');
                    setEmailSentStep(false);
                    resetFeedback();
                  }}
                  className={`py-2.5 text-xs sm:text-sm font-semibold rounded-xl transition-all whitespace-nowrap ${
                    authMode === 'signin'
                      ? 'bg-[#0284C7] text-white shadow-sm'
                      : 'text-slate-600 hover:text-[#0F172A]'
                  }`}
                >
                  تسجيل الدخول
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('magic');
                    resetFeedback();
                  }}
                  className={`py-2.5 text-xs sm:text-sm font-semibold rounded-xl transition-all whitespace-nowrap ${
                    authMode === 'magic'
                      ? 'bg-[#0284C7] text-white shadow-sm'
                      : 'text-slate-600 hover:text-[#0F172A]'
                  }`}
                >
                  استعادة / بريد
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('signup');
                    setEmailSentStep(false);
                    resetFeedback();
                  }}
                  className={`py-2.5 text-xs sm:text-sm font-semibold rounded-xl transition-all whitespace-nowrap ${
                    authMode === 'signup'
                      ? 'bg-[#0284C7] text-white shadow-sm'
                      : 'text-slate-600 hover:text-[#0F172A]'
                  }`}
                >
                  حساب جديد
                </button>
              </div>

              {authError && (
                <div className="bg-rose-50 text-rose-700 border border-rose-200 p-3.5 rounded-xl text-xs font-semibold leading-relaxed mb-4">
                  {authError}
                </div>
              )}
              {authInfo && (
                <div className="bg-emerald-50 text-emerald-700 border border-emerald-200 p-3.5 rounded-xl text-xs font-semibold leading-relaxed mb-4">
                  {authInfo}
                </div>
              )}

              {authMode === 'magic' ? (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      البريد الإلكتروني المسجل في الإدارة
                    </label>
                    <input
                      type="email"
                      placeholder="riyadhglass2@gmail.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0284C7] focus:bg-white focus:ring-2 focus:ring-[#0284C7]/20 text-left text-sm transition-all"
                      dir="ltr"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      disabled={authBusy}
                      onClick={handleSendOtpEmail}
                      className="inline-flex items-center justify-center gap-2 py-3 px-3 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold transition-colors disabled:opacity-60"
                    >
                      <Mail className="w-4 h-4 shrink-0" />
                      <span>إرسال رابط / رمز دخول</span>
                    </button>
                    <button
                      type="button"
                      disabled={authBusy}
                      onClick={handleSendPasswordReset}
                      className="inline-flex items-center justify-center gap-2 py-3 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition-colors disabled:opacity-60"
                    >
                      <KeyRound className="w-4 h-4 shrink-0 text-[#0284C7]" />
                      <span>استعادة كلمة المرور</span>
                    </button>
                  </div>

                  <form onSubmit={handleVerifyCodeOrLink} className="pt-4 border-t border-slate-200 space-y-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        {emailSentStep
                          ? 'أدخل الرمز المرسل أو الصق رابط التفعيل من البريد للدخول المباشر:'
                          : 'لديك رمز تحقق أو رابط تفعيل من البريد؟ الصقه هنا:'}
                      </label>
                      <input
                        type="text"
                        placeholder="رمز من 6 أرقام أو رابط التفعيل الكامل"
                        value={otpOrLink}
                        onChange={(e) => setOtpOrLink(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0284C7] focus:bg-white focus:ring-2 focus:ring-[#0284C7]/20 text-left text-xs transition-all"
                        dir="ltr"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={authBusy || !otpOrLink.trim()}
                      className="w-full py-3 px-4 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-bold transition-colors disabled:opacity-50"
                    >
                      {authBusy ? 'جاري التحقق...' : 'تحقق ودخول فوري للوحة التحكم'}
                    </button>
                  </form>
                </div>
              ) : (
                <form onSubmit={handleAuth} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">البريد الإلكتروني</label>
                    <input
                      type="email"
                      placeholder="riyadhglass2@gmail.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0284C7] focus:bg-white focus:ring-2 focus:ring-[#0284C7]/20 text-left text-sm transition-all"
                      dir="ltr"
                      autoComplete="email"
                      required
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-semibold text-slate-700">كلمة المرور</label>
                      {authMode === 'signin' && (
                        <button
                          type="button"
                          onClick={() => {
                            setAuthMode('magic');
                            resetFeedback();
                          }}
                          className="text-xs font-semibold text-[#0284C7] hover:text-[#0369A1]"
                        >
                          نسيت كلمة المرور؟
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        placeholder="••••••••"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full px-4 py-3 pr-11 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0284C7] focus:bg-white focus:ring-2 focus:ring-[#0284C7]/20 text-left text-sm transition-all"
                        dir="ltr"
                        autoComplete={authMode === 'signin' ? 'current-password' : 'new-password'}
                        minLength={6}
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 transition-colors"
                        aria-label="إظهار أو إخفاء كلمة المرور"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={authBusy}
                    className="w-full py-3.5 px-4 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-sm font-bold shadow-sm transition-colors disabled:opacity-60"
                  >
                    {authBusy
                      ? 'جاري التنفيذ...'
                      : authMode === 'signin'
                      ? 'دخول لوحة التحكم'
                      : 'إنشاء حساب المدير'}
                  </button>
                </form>
              )}
            </>
          ) : (
            <div className="space-y-4">
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-amber-900 text-xs leading-relaxed space-y-2">
                <p className="font-bold text-sm">تم تسجيل الدخول بحساب ({user.email})</p>
                <p className="text-amber-800">
                  هذا البريد مسجل، لكنه غير مضاف بعد في جدول مديري النظام <code className="font-mono">public.admins</code> في Supabase.
                </p>
                <p className="text-amber-800">
                  لتفعيل هذا الحساب كمدير فوراً، انسخ السطر التالي وشغّله مرة واحدة في Supabase SQL Editor ثم اضغط «تحقق الآن»:
                </p>
              </div>

              <div className="bg-[#0F172A] border border-slate-800 text-sky-200 p-3.5 rounded-xl text-xs font-mono overflow-x-auto" dir="ltr">
                {adminSql}
              </div>

              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(adminSql);
                  setCopiedSql(true);
                  cmsToast('تم نسخ كود التفعيل بنجاح.', 'success');
                  window.setTimeout(() => setCopiedSql(false), 2500);
                }}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 text-sm font-bold transition-colors"
              >
                {copiedSql ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                <span>{copiedSql ? 'تم النسخ!' : 'نسخ أمر تفعيل حساب المدير (SQL)'}</span>
              </button>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={async () => {
                    setAuthBusy(true);
                    const ok = await refreshAdminStatus();
                    setAuthBusy(false);
                    if (!ok) {
                      cmsToast('لم يتم العثور على الحساب في جدول admins بعد.', 'info');
                    }
                  }}
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-sm font-bold transition-colors disabled:opacity-60"
                >
                  <RefreshCw className={`w-4 h-4 ${authBusy ? 'animate-spin' : ''}`} />
                  <span>تحقق الآن</span>
                </button>
                <button
                  type="button"
                  onClick={logout}
                  className="py-2.5 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-bold transition-colors"
                >
                  تبديل البريد
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (contentsLoading) {
    return (
      <DashboardLayout activeTab={activeTab} setActiveTab={setActiveTab as any}>
        <CmsNotificationHost />
        <div className="flex items-center justify-center min-h-[50vh]">
          <div className="w-11 h-11 rounded-full border-2 border-slate-200 border-t-[#0284C7] animate-spin" />
        </div>
      </DashboardLayout>
    );
  }

  const wrapEditor = (node: React.ReactNode) => (
    <div className="bg-white border border-slate-200 shadow-sm rounded-2xl p-4 sm:p-6 overflow-hidden">
      {node}
    </div>
  );

  return (
    <DashboardLayout activeTab={activeTab} setActiveTab={setActiveTab as any}>
      <CmsNotificationHost />
      {activeTab === 'ai_seo' && <ErrorBoundary>{wrapEditor(<AI_SEO_Dashboard contents={contents} />)}</ErrorBoundary>}
      {activeTab === 'home' && (
        <ErrorBoundary>
          <DashboardHome
            messages={messages}
            contents={contents}
            mediaFiles={mediaFiles}
            onNavigateTab={(tab) => setActiveTab(tab as DashboardTab)}
          />
        </ErrorBoundary>
      )}
      {activeTab === 'hero' && (
        <ErrorBoundary>
          {wrapEditor(
            <ContentManager
              contents={contents}
              fetchContents={fetchContents}
              token={token}
              filterKeys={[
                'hero_images',
                'hero_content',
                'project_stats',
                'features_intro',
                'features_items',
                'features_image',
                'process_items',
              ]}
            />
          )}
        </ErrorBoundary>
      )}
      {activeTab === 'messages' && (
        <ErrorBoundary>
          <Messages messages={messages} loading={loadingMessages} onRefresh={fetchMessages} />
        </ErrorBoundary>
      )}
      {activeTab === 'leads' && <ErrorBoundary>{wrapEditor(<LeadsManager />)}</ErrorBoundary>}
      {activeTab === 'conversion_analytics' && (
        <ErrorBoundary>{wrapEditor(<ConversionAnalytics />)}</ErrorBoundary>
      )}
      {activeTab === 'media' && (
        <ErrorBoundary>{wrapEditor(<MediaLibrary mediaFiles={mediaFiles} fetchMedia={fetchMedia} />)}</ErrorBoundary>
      )}
      {activeTab === 'bulk_upload' && (
        <ErrorBoundary>
          {wrapEditor(
            <BulkGalleryUpload
              token={token}
              contents={contents}
              fetchContents={fetchContents}
              fetchMedia={fetchMedia as any}
            />
          )}
        </ErrorBoundary>
      )}
      {activeTab === 'backup' && (
        <ErrorBoundary>
          <DriveBackup isBackingUp={isBackingUp} accessToken={token} backupToDrive={backupToDrive} />
        </ErrorBoundary>
      )}
      {activeTab === 'pages' && (
        <ErrorBoundary>
          {wrapEditor(<PagesManager pages={contents.filter((c) => c.type === 'page')} fetchContents={fetchContents} />)}
        </ErrorBoundary>
      )}
      {activeTab === 'services' && (
        <ErrorBoundary>
          {wrapEditor(
            <ContentManager
              contents={contents}
              fetchContents={fetchContents}
              token={token}
              filterKeys={['services_intro', 'services_items']}
            />
          )}
        </ErrorBoundary>
      )}
      {activeTab === 'portfolio' && (
        <ErrorBoundary>
          {wrapEditor(<PortfolioManagerV2 contents={contents} fetchContents={fetchContents} token={token} />)}
        </ErrorBoundary>
      )}
      {activeTab === 'blog' && (
        <ErrorBoundary>
          {wrapEditor(
            <ContentManager
              contents={contents}
              fetchContents={fetchContents}
              token={token}
              filterKeys={['blog_intro', 'blog_items']}
            />
          )}
        </ErrorBoundary>
      )}
      {activeTab === 'testimonials' && (
        <ErrorBoundary>
          {wrapEditor(
            <ContentManager
              contents={contents}
              fetchContents={fetchContents}
              token={token}
              filterKeys={['testimonials_items']}
            />
          )}
        </ErrorBoundary>
      )}
      {activeTab === 'faq' && (
        <ErrorBoundary>
          {wrapEditor(
            <ContentManager
              contents={contents}
              fetchContents={fetchContents}
              token={token}
              filterKeys={['faq_items']}
            />
          )}
        </ErrorBoundary>
      )}
      {activeTab === 'partners' && (
        <ErrorBoundary>
          {wrapEditor(
            <ContentManager
              contents={contents}
              fetchContents={fetchContents}
              token={token}
              filterKeys={['trusted_partners']}
            />
          )}
        </ErrorBoundary>
      )}
      {activeTab === 'homepage_builder' && <ErrorBoundary>{wrapEditor(<HomepageBuilder />)}</ErrorBoundary>}
      {activeTab === 'navigation' && (
        <ErrorBoundary>
          {wrapEditor(
            <ContentManager
              contents={contents}
              fetchContents={fetchContents}
              token={token}
              filterKeys={['navigation_links']}
            />
          )}
        </ErrorBoundary>
      )}
      {activeTab === 'forms' && <ErrorBoundary>{wrapEditor(<FormBuilder />)}</ErrorBoundary>}
      {activeTab === 'seo' && (
        <ErrorBoundary>
          {wrapEditor(
            <ContentManager
              contents={contents}
              fetchContents={fetchContents}
              token={token}
              filterKeys={['seo_settings']}
            />
          )}
        </ErrorBoundary>
      )}
      {activeTab === 'social' && (
        <ErrorBoundary>
          {wrapEditor(
            <ContentManager
              contents={contents}
              fetchContents={fetchContents}
              token={token}
              filterKeys={['social_links']}
            />
          )}
        </ErrorBoundary>
      )}
      {activeTab === 'settings' && (
        <ErrorBoundary>{wrapEditor(<SiteSettings contents={contents} fetchContents={fetchContents} />)}</ErrorBoundary>
      )}
      {activeTab === 'performance' && <ErrorBoundary>{wrapEditor(<PerformanceTool />)}</ErrorBoundary>}
      {activeTab === 'users' && (
        <ErrorBoundary>
          <AdminUsersView />
        </ErrorBoundary>
      )}
      {activeTab === 'roles' && (
        <ErrorBoundary>
          <RolesView />
        </ErrorBoundary>
      )}
      {activeTab === 'activity' && (
        <ErrorBoundary>
          <ActivityView />
        </ErrorBoundary>
      )}
      {activeTab === 'content' && (
        <ErrorBoundary>
          {wrapEditor(<ContentManager contents={contents} fetchContents={fetchContents} token={token} />)}
        </ErrorBoundary>
      )}
    </DashboardLayout>
  );
}
