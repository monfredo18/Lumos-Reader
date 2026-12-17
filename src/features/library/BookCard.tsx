import { Heart, Pencil, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Book, ReadingState } from '@/types';
import { BookCover } from './BookCover';
import { pct } from './format';

interface Props {
  book: Book; state?: ReadingState; isAdmin: boolean;
  onFavorite: () => void; onEdit: () => void; onDelete: () => void;
}

export function BookCard({ book, state, isAdmin, onFavorite, onEdit, onDelete }: Props) {
  const progress = state?.progress_percent ?? 0;
  return (
    <article className="group relative flex flex-col gap-2">
      <Link to={`/livro/${book.id}`} aria-label={`Abrir ${book.title}`}><BookCover book={book} /></Link>
      <div className="min-w-0">
        <h3 className="truncate text-sm font-semibold" title={book.title}>{book.title}</h3>
        <p className="truncate text-xs text-muted">{book.author || 'Autor desconhecido'}</p>
        <div className="mt-1 flex items-center gap-2" aria-label={`Progresso ${pct(progress)}`}>
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-track">
            <div className="h-full bg-progress" style={{ width: `${progress}%` }} />
          </div>
          <span className="text-xs text-muted">{pct(progress)}</span>
        </div>
      </div>
      <div className="absolute right-1 top-1 flex flex-col gap-1">
        <button onClick={onFavorite} aria-pressed={state?.is_favorite ?? false}
          aria-label={state?.is_favorite ? 'Remover dos favoritos' : 'Favoritar'}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-surface/90 shadow-card" style={{ color: state?.is_favorite ? 'var(--progress)' : 'var(--accent-text)' }}>
          <Heart size={16} fill={state?.is_favorite ? 'currentColor' : 'none'} />
        </button>
        {isAdmin && (
          <>
            <button onClick={onEdit} aria-label={`Editar ${book.title}`}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-surface/90 text-text shadow-card"><Pencil size={16} /></button>
            <button onClick={onDelete} aria-label={`Excluir ${book.title}`}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-surface/90 text-text shadow-card"><Trash2 size={16} /></button>
          </>
        )}
      </div>
    </article>
  );
}
