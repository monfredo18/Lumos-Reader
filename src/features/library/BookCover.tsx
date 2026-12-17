import type { Book } from '@/types';

/** Capa do livro; sem imagem, mostra uma capa tipográfica com o título. */
export function BookCover({ book, className = '' }: { book: Pick<Book, 'title' | 'author' | 'cover_url'>; className?: string }) {
  return book.cover_url ? (
    <img src={book.cover_url} alt={`Capa de ${book.title}`} loading="lazy"
      className={`book-cover aspect-[2/3] w-full rounded-lg object-cover shadow-card ${className}`} />
  ) : (
    <div role="img" aria-label={`Capa de ${book.title}`}
      className={`flex aspect-[2/3] w-full flex-col justify-between rounded-lg border border-border bg-accent-soft p-3 shadow-card ${className}`}>
      <span className="line-clamp-4 font-serif text-sm font-semibold text-accent-text">{book.title}</span>
      <span className="line-clamp-2 text-xs text-muted">{book.author}</span>
    </div>
  );
}
