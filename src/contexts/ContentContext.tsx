import { createContext, useContext, useEffect, useState, ReactNode, useMemo, useCallback } from 'react';
import { Content } from '../pages/dashboard/types';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

interface ContentContextType {
  mediaFiles: MediaFile[];
  fetchMedia: () => Promise<void>;
  forceRefresh: () => Promise<void>;
  contents: Content[];
  loading: boolean;
  getContent: (key: string) => Content | undefined;
  refreshContent: () => Promise<void>;
  updateContent: (key: string, body: string) => void;
}

const ContentContext = createContext<ContentContextType | undefined>(undefined);

const CACHE_KEY = 'rg_contents_cache_v3';
const LEGACY_CACHE_KEYS = ['rg_contents_cache'];

export interface MediaFile { id: string; url: string; name: string; created_at: string; storage_path: string; }

export function ContentProvider({ children }: { children: ReactNode }) {
  const [contents, setContents] = useState<Content[]>(() => {
    try {
      LEGACY_CACHE_KEYS.forEach((k) => localStorage.removeItem(k));
      const cached = localStorage.getItem(CACHE_KEY);
      return cached ? JSON.parse(cached) : [];
    } catch {
      return [];
    }
  });
  const [mediaFiles, setMediaFiles] = useState<MediaFile[]>([]);
  const [loading, setLoading] = useState(() => {
    if (!isSupabaseConfigured) return false;
    try {
      return !localStorage.getItem(CACHE_KEY);
    } catch {
      return true;
    }
  });

  const fetchMedia = useCallback(async () => {
    if (!isSupabaseConfigured) return;
    try {
      const { data, error } = await supabase.from('media').select('*').order('created_at', { ascending: false });
      if (!error && data) {
        setMediaFiles(data as MediaFile[]);
      }
    } catch (e) {
      console.error(e);
    }
  }, []);

  const fetchContents = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    try {
      const { data, error } = await supabase.from('contents').select('*');
      if (error) {
        console.error('Error fetching contents from Supabase:', error);
      } else if (data) {
        setContents(data as Content[]);
        try {
          localStorage.setItem(CACHE_KEY, JSON.stringify(data));
        } catch {}
      }
    } catch (err) {
      console.error('Error fetching contents:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const forceRefresh = useCallback(async () => {
    await fetchContents();
    await fetchMedia();
  }, [fetchContents, fetchMedia]);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    fetchContents();

    const isAdminView = window.location.pathname.startsWith('/dashboard') || window.location.pathname.startsWith('/admin');
    if (isAdminView) {
      fetchMedia();
    }

    // Defer WebSocket realtime subscriptions so initial render & LCP are never delayed
    let channel: ReturnType<typeof supabase.channel> | null = null;
    let mediaChannel: ReturnType<typeof supabase.channel> | null = null;

    const timer = window.setTimeout(() => {
      channel = supabase
        .channel('contents_changes_ctx')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'contents' }, () => {
          fetchContents();
        })
        .subscribe();

      if (isAdminView) {
        mediaChannel = supabase
          .channel('media_changes_ctx')
          .on('postgres_changes', { event: '*', schema: 'public', table: 'media' }, () => {
            fetchMedia();
          })
          .subscribe();
      }
    }, 2500);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        fetchContents();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', handleVisibility);
      if (channel) supabase.removeChannel(channel);
      if (mediaChannel) supabase.removeChannel(mediaChannel);
    };
  }, [fetchContents, fetchMedia]);

  const contentMap = useMemo(() => {
    const map = new Map<string, Content>();
    for (const item of contents) {
      map.set(item.key, item);
    }
    return map;
  }, [contents]);

  const getContent = useCallback((key: string) => contentMap.get(key), [contentMap]);

  const updateContent = useCallback((key: string, body: string) => {
    setContents((prev) => prev.map((c) => (c.key === key ? { ...c, body } : c)));
  }, []);

  const value = useMemo(
    () => ({
      contents,
      loading,
      getContent,
      refreshContent: fetchContents,
      updateContent,
      mediaFiles,
      fetchMedia,
      forceRefresh,
    }),
    [contents, loading, getContent, fetchContents, updateContent, mediaFiles, fetchMedia, forceRefresh]
  );

  return <ContentContext.Provider value={value}>{children}</ContentContext.Provider>;
}

export function useContent() {
  const context = useContext(ContentContext);
  if (context === undefined) {
    throw new Error('useContent must be used within a ContentProvider');
  }
  return context;
}
