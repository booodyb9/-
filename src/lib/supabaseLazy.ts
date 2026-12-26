// Lazy Supabase client loader: keeps @supabase/supabase-js (~215KB) out of
// the initial bundle/modulepreload. Public pages render default/cached
// content first; the SDK loads on idle (or immediately on admin routes /
// explicit auth actions) and CMS content updates when it arrives.
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
  supabaseAnonKey &&
  !supabaseUrl.includes('placeholder.supabase.co')
);

type SupabaseModule = typeof import('./supabase');
let clientPromise: Promise<SupabaseModule['supabase']> | null = null;

export function getSupabase(): Promise<SupabaseModule['supabase']> {
  if (!clientPromise) {
    clientPromise = import('./supabase').then((m) => m.supabase);
  }
  return clientPromise;
}

export function isAdminRoute(): boolean {
  if (typeof window === 'undefined') return false;
  const p = window.location.pathname;
  if (window.location.hash.includes('type=recovery') || window.location.search.includes('type=recovery')) return true;
  return p.startsWith('/dashboard') || p.startsWith('/admin') || p.startsWith('/cms') || p.startsWith('/login');
}

/** Run cb on idle (bounded), or immediately on admin routes. Returns cancel fn. */
export function whenIdleOrAdmin(cb: () => void, timeout = 2500): () => void {
  if (isAdminRoute()) {
    cb();
    return () => {};
  }
  const w = window as Window & {
    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    cancelIdleCallback?: (id: number) => void;
  };
  if (w.requestIdleCallback) {
    const id = w.requestIdleCallback(cb, { timeout });
    return () => w.cancelIdleCallback?.(id);
  }
  const t = window.setTimeout(cb, 1200);
  return () => window.clearTimeout(t);
}
