import { db } from '@/lib/db';
import { supabase } from '@/lib/supabase';
import type { Book, FileType, ReadingState, ReadingStatus } from '@/types';
import { normalizeCover } from './bookMeta';

export interface NewBook {
  title: string; author: string; category: string; fileType: FileType;
  file: File; cover: Blob | null; totalPages: number | null;
}
export interface BookPatch { title?: string; author?: string; category?: string; cover?: Blob | null }
export interface CollectionRow { id: string; user_id: string; name: string; book_ids: string[] }

const blobToDataUrl = (b: Blob) => new Promise<string>((res, rej) => {
  const r = new FileReader(); r.onload = () => res(r.result as string); r.onerror = rej; r.readAsDataURL(b);
});

export const statusFor = (percent: number): ReadingStatus =>
  percent >= 99.5 ? 'concluido' : percent > 0 ? 'lendo' : 'nao_iniciado';

/* ------------------------------- Livros ------------------------------- */

export async function listBooks(): Promise<Book[]> {
  if (supabase) {
    const { data, error } = await supabase.from('books').select('*').order('created_at', { ascending: false });
    if (!error && data) {
      await db.books.bulkPut(data as Book[]); // espelho local para uso offline
      return data as Book[];
    }
    return db.books.toArray();
  }
  return (await db.books.toArray()).sort((a, b) => b.created_at.localeCompare(a.created_at));
}

/** Somente admin. No Supabase, as policies de RLS/Storage barram qualquer outro papel. */
export async function addBook(input: NewBook, userId: string, isAdmin: boolean): Promise<Book> {
  if (!isAdmin) throw new Error('Apenas administradores podem adicionar livros.');
  const id = crypto.randomUUID();
  const cover = input.cover ? await normalizeCover(input.cover) : null;
  let book: Book;
  if (supabase) {
    const path = `${id}.${input.fileType}`;
    const up = await supabase.storage.from('books').upload(path, input.file, { contentType: input.file.type || undefined });
    if (up.error) throw new Error(up.error.message);
    let cover_url: string | null = null;
    if (cover) {
      const cp = `${id}.jpg`;
      const cu = await supabase.storage.from('covers').upload(cp, cover, { contentType: 'image/jpeg' });
      if (!cu.error) cover_url = supabase.storage.from('covers').getPublicUrl(cp).data.publicUrl;
    }
    const { data, error } = await supabase.from('books').insert({
      id, title: input.title, author: input.author, category: input.category || null, cover_url,
      file_url: path, file_type: input.fileType, total_pages: input.totalPages, created_by: userId,
    }).select('*').single();
    if (error) throw new Error(error.message);
    book = data as Book;
  } else {
    book = {
      id, title: input.title, author: input.author, category: input.category || null,
      cover_url: cover ? await blobToDataUrl(cover) : null, file_url: `local:${id}`,
      file_type: input.fileType, total_pages: input.totalPages, created_by: userId, created_at: new Date().toISOString(),
    };
  }
  await db.books.put(book);
  await db.files.put({ id, blob: input.file });
  return book;
}

export async function updateBook(id: string, patch: BookPatch, isAdmin: boolean): Promise<Book> {
  if (!isAdmin) throw new Error('Apenas administradores podem editar livros.');
  const cur = await db.books.get(id);
  if (!cur) throw new Error('Livro não encontrado.');
  const row: Partial<Book> = {};
  if (patch.title !== undefined) row.title = patch.title.trim();
  if (patch.author !== undefined) row.author = patch.author.trim();
  if (patch.category !== undefined) row.category = patch.category.trim() || null;
  if (patch.cover) {
    const cover = await normalizeCover(patch.cover);
    if (supabase) {
      const cp = `${id}.jpg`;
      const r = await supabase.storage.from('covers').upload(cp, cover, { contentType: 'image/jpeg', upsert: true });
      if (r.error) throw new Error(r.error.message);
      row.cover_url = `${supabase.storage.from('covers').getPublicUrl(cp).data.publicUrl}?v=${Date.now()}`;
    } else row.cover_url = await blobToDataUrl(cover);
  }
  if (supabase) {
    const { error } = await supabase.from('books').update(row).eq('id', id);
    if (error) throw new Error(error.message);
  }
  const next = { ...cur, ...row };
  await db.books.put(next);
  return next;
}

export async function deleteBook(id: string, isAdmin: boolean): Promise<void> {
  if (!isAdmin) throw new Error('Apenas administradores podem excluir livros.');
  const cur = await db.books.get(id);
  if (supabase && cur) {
    const { error } = await supabase.from('books').delete().eq('id', id);
    if (error) throw new Error(error.message);
    await supabase.storage.from('books').remove([cur.file_url]);
    await supabase.storage.from('covers').remove([`${id}.jpg`]);
  }
  await db.transaction('rw', [db.books, db.files, db.states, db.highlights, db.collectionBooks], async () => {
    await db.books.delete(id); await db.files.delete(id);
    await db.states.where('book_id').equals(id).delete();
    await db.highlights.where('book_id').equals(id).delete();
    await db.collectionBooks.where('book_id').equals(id).delete();
  });
}

/** Arquivo do livro: usa o cache local (offline) e, se faltar, baixa do Storage. */
export async function getBookFile(book: Book): Promise<Blob> {
  const cached = await db.files.get(book.id);
  if (cached) return cached.blob;
  if (!supabase) throw new Error('Arquivo do livro não encontrado neste dispositivo.');
  const { data, error } = await supabase.storage.from('books').download(book.file_url);
  if (error || !data) throw new Error('Não foi possível baixar o livro. Verifique a conexão.');
  await db.files.put({ id: book.id, blob: data });
  return data;
}

/* ------------------------- Estado de leitura ------------------------- */

export async function listStates(userId: string): Promise<ReadingState[]> {
  if (supabase) {
    const { data } = await supabase.from('reading_state').select('*').eq('user_id', userId);
    if (data) {
      // Marcador local ainda não sincronizado vence (funciona offline).
      const local = await db.states.where('user_id').equals(userId).toArray();
      const merged = (data as ReadingState[]).map((s) => {
        const l = local.find((x) => x.book_id === s.book_id);
        return l && l.last_read_at > s.last_read_at ? l : s;
      });
      await db.states.bulkPut(merged);
      return merged;
    }
  }
  return db.states.where('user_id').equals(userId).toArray();
}

export function emptyState(userId: string, bookId: string): ReadingState {
  return {
    user_id: userId, book_id: bookId, bookmark_position: null, bookmark_label: null,
    progress_percent: 0, is_favorite: false, status: 'nao_iniciado', last_read_at: new Date().toISOString(),
  };
}

let saveChain: Promise<unknown> = Promise.resolve();

/** Grava localmente (sempre) e envia ao Supabase (melhor esforço, para funcionar offline).
 *  As gravações são enfileiradas para que progresso e marcador nunca sobrescrevam um ao outro. */
export function saveState(userId: string, bookId: string, patch: Partial<ReadingState>): Promise<ReadingState> {
  const run = async (): Promise<ReadingState> => {
    const cur = (await db.states.get([userId, bookId])) ?? emptyState(userId, bookId);
    const next: ReadingState = { ...cur, ...patch, user_id: userId, book_id: bookId, last_read_at: new Date().toISOString() };
    next.status = patch.status ?? statusFor(next.progress_percent);
    await db.states.put(next);
    if (supabase) await supabase.from('reading_state').upsert(next, { onConflict: 'user_id,book_id' }).then(() => undefined, () => undefined);
    return next;
  };
  const result = saveChain.then(run, run);
  saveChain = result.catch(() => undefined);
  return result;
}

/* ------------------------------ Coleções ------------------------------ */

export async function listCollections(userId: string): Promise<CollectionRow[]> {
  if (supabase) {
    const { data: cols } = await supabase.from('collections').select('*').eq('user_id', userId);
    if (cols) {
      const ids = cols.map((c) => c.id);
      const { data: links } = ids.length
        ? await supabase.from('collection_books').select('*').in('collection_id', ids)
        : { data: [] as { collection_id: string; book_id: string }[] };
      await db.collections.bulkPut(cols);
      await db.collectionBooks.bulkPut(links ?? []);
      return cols.map((c) => ({ ...c, book_ids: (links ?? []).filter((l) => l.collection_id === c.id).map((l) => l.book_id) }));
    }
  }
  const cols = await db.collections.where('user_id').equals(userId).toArray();
  const links = await db.collectionBooks.toArray();
  return cols.map((c) => ({ ...c, book_ids: links.filter((l) => l.collection_id === c.id).map((l) => l.book_id) }));
}

export async function createCollection(userId: string, name: string): Promise<void> {
  const row = { id: crypto.randomUUID(), user_id: userId, name: name.trim(), created_at: new Date().toISOString() };
  if (supabase) { const { error } = await supabase.from('collections').insert(row); if (error) throw new Error(error.message); }
  await db.collections.put(row);
}
export async function renameCollection(id: string, name: string): Promise<void> {
  if (supabase) { const { error } = await supabase.from('collections').update({ name: name.trim() }).eq('id', id); if (error) throw new Error(error.message); }
  await db.collections.update(id, { name: name.trim() });
}
export async function deleteCollection(id: string): Promise<void> {
  if (supabase) { const { error } = await supabase.from('collections').delete().eq('id', id); if (error) throw new Error(error.message); }
  await db.collections.delete(id);
  await db.collectionBooks.where('collection_id').equals(id).delete();
}
export async function setCollectionBook(collectionId: string, bookId: string, inside: boolean): Promise<void> {
  if (supabase) {
    const q = inside
      ? supabase.from('collection_books').upsert({ collection_id: collectionId, book_id: bookId })
      : supabase.from('collection_books').delete().eq('collection_id', collectionId).eq('book_id', bookId);
    const { error } = await q; if (error) throw new Error(error.message);
  }
  if (inside) await db.collectionBooks.put({ collection_id: collectionId, book_id: bookId });
  else await db.collectionBooks.delete([collectionId, bookId]);
}

/* ------------------------- Tempo de leitura ------------------------- */

const today = () => new Date().toISOString().slice(0, 10);

export async function logReading(userId: string, seconds: number): Promise<void> {
  const key: [string, string] = [userId, today()];
  const cur = await db.log.get(key);
  await db.log.put({ user_id: userId, date: key[1], seconds: (cur?.seconds ?? 0) + seconds });
}

export async function readingSummary(userId: string) {
  const rows = await db.log.where('user_id').equals(userId).toArray();
  const totalSeconds = rows.reduce((s, r) => s + r.seconds, 0);
  const days = new Set(rows.filter((r) => r.seconds > 0).map((r) => r.date));
  let streak = 0;
  const d = new Date();
  if (!days.has(d.toISOString().slice(0, 10))) d.setDate(d.getDate() - 1); // hoje ainda pode não ter leitura
  while (days.has(d.toISOString().slice(0, 10))) { streak++; d.setDate(d.getDate() - 1); }
  return { totalSeconds, todaySeconds: rows.find((r) => r.date === today())?.seconds ?? 0, streak };
}
