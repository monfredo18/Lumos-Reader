import { Link } from 'react-router-dom';
import { BookCover } from '@/features/library/BookCover';
import { useLibrary } from '@/features/library/LibraryProvider';
import { pct } from '@/features/library/format';

function Stub({ title, text }: { title: string; text: string }) {
  return (
    <section className="mx-auto max-w-2xl">
      <h1 className="font-serif text-2xl font-semibold">{title}</h1>
      <p className="card mt-4 p-6 text-muted">{text}</p>
    </section>
  );
}

export function ReadingNowPage() {
  const { books, states } = useLibrary();
  const reading = books.filter((b) => states.get(b.id)?.status === 'lendo');
  return (
    <section className="mx-auto max-w-4xl space-y-4">
      <h1 className="font-serif text-2xl font-semibold">Lendo Agora</h1>
      {reading.length === 0 && <p className="card p-6 text-muted">Você não está lendo nenhum livro no momento. Abra um livro na biblioteca para começar.</p>}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {reading.map((b) => (
          <Link key={b.id} to={`/livro/${b.id}`} className="space-y-1">
            <BookCover book={b} />
            <p className="truncate text-sm font-medium">{b.title}</p>
            <p className="text-xs text-muted">{pct(states.get(b.id)!.progress_percent)}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}
export const NotesPage = () => <Stub title="Notas e Grifos" text="Seus grifos e notas aparecerão aqui (Etapa 4)." />;
export const ReaderPage = () => <Stub title="Leitor" text="O leitor é construído na Etapa 4." />;
