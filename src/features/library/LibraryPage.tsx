import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BookPlus, Flame, Clock } from 'lucide-react';
import { useAuth } from '@/features/auth/AuthProvider';
import { useToast } from '@/components/ui/Toast';
import type { Book } from '@/types';
import { BookCard } from './BookCard';
import { BookCover } from './BookCover';
import { EditBookDialog } from './BookDialog';
import { formatDuration, pct } from './format';
import { useLibrary } from './LibraryProvider';
import { deleteBook, saveState } from './libraryService';

const FILTERS = ['Todos', 'Lendo', 'Não iniciados', 'Concluídos', 'Favoritos'] as const;
type Filter = (typeof FILTERS)[number];

export default function LibraryPage() {
  const { profile, isAdmin } = useAuth();
  const { books, states, collections, summary, loading, refresh } = useLibrary();
  const { notify } = useToast();
  const [params, setParams] = useSearchParams();
  const q = (params.get('q') ?? '').trim().toLowerCase();
  const [filter, setFilter] = useState<Filter>('Todos');
  const [collectionId, setCollectionId] = useState('');
  const [editing, setEditing] = useState<Book | null>(null);

  const current = useMemo(() => {
    const reading = books.filter((b) => states.get(b.id)?.status === 'lendo');
    reading.sort((a, b) => (states.get(b.id)!.last_read_at).localeCompare(states.get(a.id)!.last_read_at));
    return reading[0];
  }, [books, states]);

  const visible = useMemo(() => books.filter((b) => {
    const s = states.get(b.id);
    if (q && !`${b.title} ${b.author}`.toLowerCase().includes(q)) return false;
    if (collectionId && !collections.find((c) => c.id === collectionId)?.book_ids.includes(b.id)) return false;
    switch (filter) {
      case 'Lendo': return s?.status === 'lendo';
      case 'Não iniciados': return !s || s.status === 'nao_iniciado';
      case 'Concluídos': return s?.status === 'concluido';
      case 'Favoritos': return !!s?.is_favorite;
      default: return true;
    }
  }), [books, states, collections, q, filter, collectionId]);

  async function favorite(b: Book) {
    if (!profile) return;
    await saveState(profile.id, b.id, { is_favorite: !states.get(b.id)?.is_favorite });
    await refresh();
  }
  async function remove(b: Book) {
    if (!window.confirm(`Excluir "${b.title}" definitivamente? Esta ação não pode ser desfeita.`)) return;
    try { await deleteBook(b.id, isAdmin); notify('Livro excluído.'); await refresh(); }
    catch (e) { notify(e instanceof Error ? e.message : 'Erro ao excluir.', 'error'); }
  }

  if (loading) return <p className="text-muted" role="status">Carregando biblioteca…</p>;

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div>
        <p className="text-sm text-muted">Olá, {profile?.display_name}</p>
        <h1 className="font-serif text-2xl font-semibold">Minha Biblioteca</h1>
      </div>

      {current && (
        <section aria-label="Continuar lendo" className="card flex gap-4 bg-accent-soft p-4 md:p-6">
          <div className="w-24 shrink-0 md:w-32"><BookCover book={current} /></div>
          <div className="flex min-w-0 flex-1 flex-col justify-center gap-2">
            <p className="text-sm font-medium text-accent-text">Continuar lendo</p>
            <h2 className="truncate font-serif text-xl font-semibold">{current.title}</h2>
            <p className="truncate text-muted">{current.author}</p>
            <div className="h-2 overflow-hidden rounded-full bg-track"><div className="h-full bg-accent-fill" style={{ width: `${states.get(current.id)!.progress_percent}%` }} /></div>
            <p className="text-sm text-muted">{pct(states.get(current.id)!.progress_percent)} concluído</p>
            <Link to={`/livro/${current.id}`} className="btn btn-primary w-full sm:w-fit">Continuar leitura</Link>
          </div>
        </section>
      )}

      <section aria-label="Resumo de leitura" className="grid grid-cols-2 gap-3">
        <div className="card flex items-center gap-3 p-4"><Flame className="text-accent-text" /><div><p className="text-lg font-semibold">{summary.streak}</p><p className="text-xs text-muted">dias seguidos</p></div></div>
        <div className="card flex items-center gap-3 p-4"><Clock className="text-accent-text" /><div><p className="text-lg font-semibold">{formatDuration(summary.totalSeconds)}</p><p className="text-xs text-muted">tempo lido</p></div></div>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          {FILTERS.map((f) => (
            <button key={f} aria-pressed={filter === f} onClick={() => setFilter(f)}
              className={`min-h-[40px] rounded-full border px-4 text-sm ${filter === f ? 'border-accent bg-accent-btn text-accent-contrast' : 'border-border bg-surface'}`}>{f}</button>
          ))}
          {collections.length > 0 && (
            <select aria-label="Filtrar por coleção" value={collectionId} onChange={(e) => setCollectionId(e.target.value)}
              className="min-h-[40px] rounded-full border border-border bg-surface px-3 text-sm">
              <option value="">Todas as coleções</option>
              {collections.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          )}
          {q && <button className="text-sm text-accent-text underline" onClick={() => setParams({})}>Limpar busca “{q}”</button>}
        </div>

        {visible.length > 0 ? (
          <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-5">
            {visible.map((b) => (
              <BookCard key={b.id} book={b} state={states.get(b.id)} isAdmin={isAdmin}
                onFavorite={() => void favorite(b)} onEdit={() => setEditing(b)} onDelete={() => void remove(b)} />
            ))}
          </div>
        ) : (
          <div className="card p-8 text-center">
            <p className="font-medium">{books.length === 0 ? 'Sua biblioteca ainda está vazia.' : 'Nenhum livro encontrado com esses filtros.'}</p>
            {books.length === 0 && (isAdmin ? (
              <Link to="/livros/novo" className="btn btn-primary mt-4"><BookPlus size={18} /> Adicionar Livro</Link>
            ) : (
              <p className="mt-2 text-sm text-muted">Peça a um administrador para adicionar livros.</p>
            ))}
          </div>
        )}
      </section>

      {editing && <EditBookDialog book={editing} onClose={() => setEditing(null)} onSaved={() => void refresh()} />}
    </div>
  );
}
