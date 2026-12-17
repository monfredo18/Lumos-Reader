import Dexie, { type Table } from 'dexie';
import type { Book, Highlight, ReadingState } from '@/types';

export interface LocalCollection { id: string; user_id: string; name: string; created_at: string }
export interface LocalCollectionBook { collection_id: string; book_id: string }
export interface ReadingLogEntry { user_id: string; date: string; seconds: number }
export interface BookFile { id: string; blob: Blob }

/** Banco local (IndexedDB). Modo demo: guarda tudo. Modo Supabase: cache offline e espelho do marcador. */
class LumosDB extends Dexie {
  books!: Table<Book, string>;
  files!: Table<BookFile, string>;
  states!: Table<ReadingState, [string, string]>;
  highlights!: Table<Highlight, string>;
  collections!: Table<LocalCollection, string>;
  collectionBooks!: Table<LocalCollectionBook, [string, string]>;
  log!: Table<ReadingLogEntry, [string, string]>;

  constructor() {
    super('lumos-reader');
    this.version(1).stores({
      books: 'id, title, author',
      files: 'id',
      states: '[user_id+book_id], user_id, book_id',
      highlights: 'id, [user_id+book_id], user_id, book_id',
      collections: 'id, user_id',
      collectionBooks: '[collection_id+book_id], collection_id, book_id',
      log: '[user_id+date], user_id',
    });
  }
}

export const db = new LumosDB();
