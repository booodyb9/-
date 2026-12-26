import { createContext, useContext, useEffect, useState, ReactNode, useMemo, useCallback } from 'react';
import { getSupabase, isSupabaseConfigured, whenIdleOrAdmin } from '../lib/supabaseLazy';
import type { User, Session } from '@supabase/supabase-js';

function normalizeEmailInput(raw: string): string {
  // Convert Eastern Arabic digits (٠-٩) to ASCII digits in case user typed with Arabic keyboard
  const ascii = raw.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
  return ascii.trim().toLowerCase();
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  isRecoveryMode: boolean;
  clearRecoveryMode: () => void;
  signInWithEmail: (email: string, password: string) => Promise<{ error: any }>;
  signUpWithEmail: (email: string, password: string) => Promise<{ error: any; needsConfirmation?: boolean }>;
  sendPasswordReset: (email: string) => Promise<{ error: any }>;
  sendEmailOtp: (email: string) => Promise<{ error: any }>;
  verifyEmailCodeOrLink: (email: string, codeOrLink: string) => Promise<{ error: any; recovery?: boolean }>;
  updatePassword: (newPassword: string) => Promise<{ error: any }>;
  refreshAdminStatus: () => Promise<boolean>;
  logout: () => Promise<void>;
  token: string | null;
  isAdmin: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isRecoveryMode, setIsRecoveryMode] = useState(false);

  const verifyAdminRow = useCallback(async (userId: string | undefined): Promise<boolean> => {
    if (!userId || !isSupabaseConfigured) return false;
    try {
      const supabase = await getSupabase();
      const checkPromise = supabase
        .from('admins')
        .select('user_id')
        .eq('user_id', userId)
        .maybeSingle();

      const timeoutPromise = new Promise<{ data: null; error: Error }>((resolve) =>
        window.setTimeout(() => resolve({ data: null, error: new Error('Admin check timeout') }), 6000)
      );

      const { data } = await Promise.race([checkPromise, timeoutPromise]);
      // Admin membership is granted only by an existing row in `admins`
      // (added by the owner in Supabase). Never self-bootstrap: a signed-in
      // user must not be able to insert themselves as admin.
      return Boolean(data);
    } catch (error) {
      console.error('Error checking admin status:', error);
      return false;
    }
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    let mounted = true;
    const safetyTimer = window.setTimeout(() => {
      if (mounted) setLoading(false);
    }, 6500);

    // Check URL hash/search for recovery links
    if (typeof window !== 'undefined') {
      const hash = window.location.hash || '';
      const search = window.location.search || '';
      if (hash.includes('type=recovery') || search.includes('type=recovery')) {
        setIsRecoveryMode(true);
      }
    }

    const initializeAuth = async () => {
      try {
        const supabase = await getSupabase();
        const { data: { session: initialSession } } = await supabase.auth.getSession();
        if (!mounted) return;
        setSession(initialSession);
        setUser(initialSession?.user ?? null);

        if (initialSession?.user) {
          const adminOk = await verifyAdminRow(initialSession.user.id);
          if (mounted) {
            setIsAdmin(adminOk);
            setLoading(false);
          }
        } else {
          setIsAdmin(false);
          setLoading(false);
        }
      } catch {
        if (mounted) setLoading(false);
      }
    };

    let subscription: { unsubscribe: () => void } | null = null;
    const cancelIdleAuth = whenIdleOrAdmin(() => {
      void initializeAuth();
      void getSupabase().then((supabase) => {
        if (!mounted) return;
        // IMPORTANT: Never await supabase.from(...) synchronously inside onAuthStateChange
        // to prevent internal GoTrue auth lock deadlocks. Defer DB checks with setTimeout(..., 0).
        subscription = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!mounted) return;
      if (event === 'PASSWORD_RECOVERY') {
        setIsRecoveryMode(true);
      }
      setSession(nextSession);
      setUser(nextSession?.user ?? null);

      if (nextSession?.user) {
        const uid = nextSession.user.id;
        window.setTimeout(async () => {
          const adminOk = await verifyAdminRow(uid);
          if (mounted) {
            setIsAdmin(adminOk);
            setLoading(false);
          }
        }, 0);
          } else {
            setIsAdmin(false);
            setLoading(false);
          }
        }).data.subscription;
      });
    });

    return () => {
      mounted = false;
      cancelIdleAuth();
      window.clearTimeout(safetyTimer);
      subscription?.unsubscribe();
    };
  }, [verifyAdminRow]);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    try {
      const cleanEmail = normalizeEmailInput(email);
      const supabase = await getSupabase();
      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });
      if (!error && data?.user) {
        setSession(data.session);
        setUser(data.user);
        const adminOk = await verifyAdminRow(data.user.id);
        setIsAdmin(adminOk);
        setLoading(false);
      }
      return { error };
    } catch (error) {
      console.error('Error signing in', error);
      return { error };
    }
  }, [verifyAdminRow]);

  const signUpWithEmail = useCallback(async (email: string, password: string) => {
    try {
      const cleanEmail = normalizeEmailInput(email);
      const redirectTo = typeof window !== 'undefined' ? `${window.location.origin}/dashboard` : undefined;
      const supabase = await getSupabase();
      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: redirectTo ? { emailRedirectTo: redirectTo } : undefined,
      });
      if (!error && data?.session && data?.user) {
        setSession(data.session);
        setUser(data.user);
        const adminOk = await verifyAdminRow(data.user.id);
        setIsAdmin(adminOk);
      }
      return { error, needsConfirmation: Boolean(!error && data?.user && !data?.session) };
    } catch (error) {
      console.error('Error signing up', error);
      return { error };
    }
  }, [verifyAdminRow]);

  const sendPasswordReset = useCallback(async (email: string) => {
    try {
      const cleanEmail = normalizeEmailInput(email);
      const redirectTo = typeof window !== 'undefined' ? `${window.location.origin}/dashboard` : undefined;
      const supabase = await getSupabase();
      const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, redirectTo ? { redirectTo } : undefined);
      return { error };
    } catch (error) {
      return { error };
    }
  }, []);

  const sendEmailOtp = useCallback(async (email: string) => {
    try {
      const cleanEmail = normalizeEmailInput(email);
      const redirectTo = typeof window !== 'undefined' ? `${window.location.origin}/dashboard` : undefined;
      const supabase = await getSupabase();
      const { error } = await supabase.auth.signInWithOtp({
        email: cleanEmail,
        options: {
          shouldCreateUser: false,
          ...(redirectTo ? { emailRedirectTo: redirectTo } : {}),
        },
      });
      return { error };
    } catch (error) {
      return { error };
    }
  }, []);

  const verifyEmailCodeOrLink = useCallback(async (email: string, codeOrLink: string) => {
    try {
      const trimmed = codeOrLink.trim();
      const cleanEmail = normalizeEmailInput(email);

      // Case 1: User pasted a full URL from email (e.g. redirect URL with #access_token=... or ?token_hash=...)
      if (trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.includes('access_token=') || trimmed.includes('token_hash=') || trimmed.includes('token=')) {
        const hashPart = trimmed.includes('#') ? trimmed.split('#')[1] : trimmed;
        const hashParams = new URLSearchParams(hashPart);
        const accessToken = hashParams.get('access_token');
        const refreshToken = hashParams.get('refresh_token');
        const hashType = hashParams.get('type');

        if (accessToken && refreshToken) {
          const supabase = await getSupabase();
          const { data, error } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          });
          if (!error && data?.user) {
            setSession(data.session);
            setUser(data.user);
            const isRec = hashType === 'recovery';
            if (isRec) setIsRecoveryMode(true);
            const adminOk = await verifyAdminRow(data.user.id);
            setIsAdmin(adminOk);
            return { error: null, recovery: isRec };
          }
          return { error };
        }

        try {
          const parsedUrl = new URL(trimmed);
          const tokenHash = parsedUrl.searchParams.get('token_hash') || parsedUrl.searchParams.get('token');
          const linkType = (parsedUrl.searchParams.get('type') || 'email') as 'recovery' | 'email' | 'magiclink' | 'signup';
          if (tokenHash) {
            const supabase = await getSupabase();
            const { data, error } = await supabase.auth.verifyOtp({
              token_hash: tokenHash,
              type: linkType,
            });
            if (!error && data?.user) {
              setSession(data.session);
              setUser(data.user);
              const isRec = linkType === 'recovery';
              if (isRec) setIsRecoveryMode(true);
              const adminOk = await verifyAdminRow(data.user.id);
              setIsAdmin(adminOk);
              return { error: null, recovery: isRec };
            }
            return { error };
          }
        } catch {}
      }

      // Case 2: 6-digit OTP token
      const cleanToken = trimmed.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/\s+/g, '');
      const supabase = await getSupabase();
      let res = await supabase.auth.verifyOtp({
        email: cleanEmail,
        token: cleanToken,
        type: 'email',
      });

      if (res.error) {
        const supabase = await getSupabase();
        const recRes = await supabase.auth.verifyOtp({
          email: cleanEmail,
          token: cleanToken,
          type: 'recovery',
        });
        if (!recRes.error) {
          res = recRes;
          setIsRecoveryMode(true);
        }
      }

      if (!res.error && res.data?.user) {
        setSession(res.data.session);
        setUser(res.data.user);
        const adminOk = await verifyAdminRow(res.data.user.id);
        setIsAdmin(adminOk);
      }

      return { error: res.error };
    } catch (error) {
      return { error };
    }
  }, [verifyAdminRow]);

  const updatePassword = useCallback(async (newPassword: string) => {
    try {
      const supabase = await getSupabase();
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (!error) {
        setIsRecoveryMode(false);
      }
      return { error };
    } catch (error) {
      return { error };
    }
  }, []);

  const refreshAdminStatus = useCallback(async () => {
    if (!user?.id) return false;
    setLoading(true);
    const ok = await verifyAdminRow(user.id);
    setIsAdmin(ok);
    setLoading(false);
    return ok;
  }, [user, verifyAdminRow]);

  const clearRecoveryMode = useCallback(() => {
    setIsRecoveryMode(false);
  }, []);

  const logout = useCallback(async () => {
    try {
      setIsRecoveryMode(false);
      const supabase = await getSupabase();
      await supabase.auth.signOut();
      setSession(null);
      setUser(null);
      setIsAdmin(false);
    } catch (error) {
      console.error('Error signing out', error);
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      session,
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
      token: session?.access_token || null,
      isAdmin,
    }),
    [
      user,
      session,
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
      isAdmin,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
