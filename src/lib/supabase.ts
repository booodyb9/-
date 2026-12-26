import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
  supabaseAnonKey &&
  !supabaseUrl.includes('placeholder.supabase.co')
);

// Resilient storage adapter safe for cross-origin preview iframes and strict browser privacy modes
const memoryStore = new Map<string, string>();

const safeAuthStorage = {
  getItem(key: string): string | null {
    if (typeof window !== 'undefined') {
      try {
        const val = window.localStorage.getItem(key);
        if (val !== null) return val;
      } catch {}
      try {
        const val = window.sessionStorage.getItem(key);
        if (val !== null) return val;
      } catch {}
    }
    return memoryStore.get(key) ?? null;
  },
  setItem(key: string, value: string): void {
    memoryStore.set(key, value);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(key, value);
        return;
      } catch {}
      try {
        window.sessionStorage.setItem(key, value);
      } catch {}
    }
  },
  removeItem(key: string): void {
    memoryStore.delete(key);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(key);
      } catch {}
      try {
        window.sessionStorage.removeItem(key);
      } catch {}
    }
  },
};

export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder-key',
  {
    auth: {
      storage: safeAuthStorage,
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      // Avoid browser navigator.locks deadlocks inside cross-origin preview iframes
      lock: async <R>(_name: string, _acquireTimeout: number, fn: () => Promise<R>): Promise<R> => {
        return await fn();
      },
    },
  }
);

export const saveContent = async (key: string, title: string, type: string, body: string) => {
  const { error } = await supabase.from('contents').upsert(
    {
      key,
      title,
      type,
      body,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'key' }
  );
  if (error) throw error;
};
