export type Role = 'admin' | 'leitor';
export type ThemeName = 'claro' | 'escuro' | 'kindle';
export type FileType = 'epub' | 'pdf';
export type ReadingStatus = 'nao_iniciado' | 'lendo' | 'concluido';

export interface Profile {
  id: string;
  display_name: string;
  avatar_url: string | null;
  role: Role;
  theme: ThemeName;
  updated_at: string;
}

export interface Book {
  id: string;
  title: string;
  author: string;
  cover_url: string | null;
  file_url: string;
  file_type: FileType;
  total_pages: number | null;
  category: string | null;
  created_by: string;
  created_at: string;
}

export interface ReadingState {
  user_id: string;
  book_id: string;
  /** Marcador único: CFI (EPUB) ou número da página (PDF). */
  bookmark_position: string | null;
  bookmark_label: string | null;
  progress_percent: number;
  is_favorite: boolean;
  status: ReadingStatus;
  last_read_at: string;
}

export interface Highlight {
  id: string;
  user_id: string;
  book_id: string;
  chapter: string | null;
  cfi_range: string;
  text: string;
  note: string | null;
  color: 1 | 2 | 3 | 4;
  tags: string[];
  created_at: string;
}
