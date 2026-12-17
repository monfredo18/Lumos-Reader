import { db } from '@/lib/db';
import { supabase } from '@/lib/supabase';
import type { Highlight } from '@/types';

export async function listHighlights(userId: string, bookId?: string): Promise<Highlight[]> {
  if (supabase) {
    let q = supabase.from('highlights').select('*').eq('user_id', userId);
    if (bookId) q = q.eq('book_id', bookId);
    const { data } = await q;
    if (data) { await db.highlights.bulkPut(data as Highlight[]); }
  }
  const rows = bookId
    ? await db.highlights.where('[user_id+book_id]').equals([userId, bookId]).toArray()
    : await db.highlights.where('user_id').equals(userId).toArray();
  return rows.sort((a, b) => a.created_at.localeCompare(b.created_at));
}

export async function createHighlight(h: Omit<Highlight, 'id' | 'created_at'>): Promise<Highlight> {
  const row: Highlight = { ...h, id: crypto.randomUUID(), created_at: new Date().toISOString() };
  await db.highlights.put(row);
  if (supabase) await supabase.from('highlights').insert(row).then(() => undefined, () => undefined);
  return row;
}

export async function updateHighlight(id: string, patch: Partial<Pick<Highlight, 'note' | 'color' | 'tags'>>): Promise<void> {
  await db.highlights.update(id, patch);
  if (supabase) await supabase.from('highlights').update(patch).eq('id', id).then(() => undefined, () => undefined);
}

export async function deleteHighlight(id: string): Promise<void> {
  await db.highlights.delete(id);
  if (supabase) await supabase.from('highlights').delete().eq('id', id).then(() => undefined, () => undefined);
}

/** Copia o texto para a área de transferência (único "compartilhamento" permitido; sem exportar arquivos). */
export async function copyText(text: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(text); return true; } catch { return false; }
}
