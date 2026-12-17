import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useAuth } from '@/features/auth/AuthProvider';
import type { Book, ReadingState } from '@/types';
import * as svc from './libraryService';

interface Summary { totalSeconds: number; todaySeconds: number; streak: number }
interface LibCtx {
  books: Book[];
  states: Map<string, ReadingState>;
  collections: svc.CollectionRow[];
  summary: Summary;
  loading: boolean;
  refresh: () => Promise<void>;
}
const Ctx = createContext<LibCtx | null>(null);

export function LibraryProvider({ children }: { children: ReactNode }) {
  const { profile } = useAuth();
  const uid = profile?.id;
  const [books, setBooks] = useState<Book[]>([]);
  const [states, setStates] = useState<Map<string, ReadingState>>(new Map());
  const [collections, setCollections] = useState<svc.CollectionRow[]>([]);
  const [summary, setSummary] = useState<Summary>({ totalSeconds: 0, todaySeconds: 0, streak: 0 });
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!uid) return;
    const [b, s, c, sum] = await Promise.all([
      svc.listBooks(), svc.listStates(uid), svc.listCollections(uid), svc.readingSummary(uid),
    ]);
    setBooks(b); setStates(new Map(s.map((x) => [x.book_id, x]))); setCollections(c); setSummary(sum);
  }, [uid]);

  useEffect(() => {
    setLoading(true);
    refresh().catch(() => undefined).finally(() => setLoading(false));
  }, [refresh]);

  const value = useMemo(() => ({ books, states, collections, summary, loading, refresh }), [books, states, collections, summary, loading, refresh]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useLibrary() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useLibrary fora do LibraryProvider');
  return c;
}
