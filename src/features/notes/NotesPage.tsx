import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Copy, Trash2 } from 'lucide-react';
import { useAuth } from '@/features/auth/AuthProvider';
import { useToast } from '@/components/ui/Toast';
import { useLibrary } from '@/features/library/LibraryProvider';
import { copyText, deleteHighlight, listHighlights, updateHighlight } from '@/features/reader/highlightsService';
import { jumpTarget } from '@/features/reader/pdfRange';
import type { Highlight } from '@/types';

/** Lista, pesquisa e filtra grifos/notas. Só permite copiar o texto: não há exportação de arquivos. */
export default function NotesPage() {
  const { profile } = useAuth();
  const { books } = useLibrary();
  const { notify } = useToast();
  const [items, setItems] = useState<Highlight[]>([]);
  const [bookId, setBookId] = useState('');
  const [tag, setTag] = useState('');
  const [q, setQ] = useState('');

  useEffect(() => { if (profile) void listHighlights(profile.id).then(setItems); }, [profile]);

  const tags = useMemo(() => [...new Set(items.flatMap((h) => h.tags))].sort(), [items]);
  const filtered = items.filter((h) =>
    (!bookId || h.book_id === bookId) && (!tag || h.tags.includes(tag)) &&
    (!q || `${h.text} ${h.note ?? ''}`.toLowerCase().includes(q.toLowerCase())));

  const groups = useMemo(() => {
    const m = new Map<string, Map<string, Highlight[]>>();
    filtered.forEach((h) => {
      const ch = h.chapter || 'Sem capítulo';
      if (!m.has(h.book_id)) m.set(h.book_id, new Map());
      const c = m.get(h.book_id)!;
      c.set(ch, [...(c.get(ch) ?? []), h]);
    });
    return [...m.entries()];
  }, [filtered]);

  const patch = (h: Highlight, p: Partial<Highlight>) => {
    void updateHighlight(h.id, p);
    setItems((l) => l.map((x) => (x.id === h.id ? { ...x, ...p } : x)));
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="font-serif text-2xl font-semibold">Notas e Grifos</h1>
      <div className="flex flex-wrap gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar nos grifos e notas" aria-label="Buscar nos grifos e notas"
          className="min-h-[44px] min-w-[12rem] flex-1 rounded-xl border border-border bg-surface px-3" />
        <select value={bookId} onChange={(e) => setBookId(e.target.value)} aria-label="Filtrar por livro" className="min-h-[44px] rounded-xl border border-border bg-surface px-3">
          <option value="">Todos os livros</option>
          {books.map((b) => <option key={b.id} value={b.id}>{b.title}</option>)}
        </select>
        <select value={tag} onChange={(e) => setTag(e.target.value)} aria-label="Filtrar por tag" className="min-h-[44px] rounded-xl border border-border bg-surface px-3">
          <option value="">Todas as tags</option>
          {tags.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>

      {groups.length === 0 && (
        <p className="card p-6 text-muted">{items.length === 0 ? 'Você ainda não tem grifos ou notas. Selecione um trecho no leitor para começar.' : 'Nada encontrado com esses filtros.'}</p>
      )}

      {groups.map(([bid, chapters]) => {
        const book = books.find((b) => b.id === bid);
        return (
          <section key={bid} className="space-y-3">
            <h2 className="font-serif text-xl font-semibold">{book?.title ?? 'Livro removido'}</h2>
            {[...chapters.entries()].map(([chapter, list]) => (
              <div key={chapter} className="space-y-2">
                <h3 className="text-sm font-medium text-muted">{chapter}</h3>
                {list.map((h) => (
                  <article key={h.id} className="card space-y-2 p-4 text-sm">
                    <p className="rounded px-1" style={{ background: `var(--hl-${h.color})` }}>{h.text}</p>
                    <textarea defaultValue={h.note ?? ''} rows={2} placeholder="Adicionar nota" aria-label="Nota"
                      onBlur={(e) => { if (e.target.value !== (h.note ?? '')) patch(h, { note: e.target.value || null }); }}
                      className="w-full rounded-lg border border-border bg-bg p-2" />
                    <input defaultValue={h.tags.join(', ')} placeholder="Tags separadas por vírgula" aria-label="Tags"
                      onBlur={(e) => patch(h, { tags: e.target.value.split(',').map((t) => t.trim()).filter(Boolean) })}
                      className="min-h-[40px] w-full rounded-lg border border-border bg-bg px-2" />
                    <div className="flex flex-wrap gap-2">
                      {book && <Link className="btn btn-primary min-h-[40px]" to={`/livro/${h.book_id}?pos=${encodeURIComponent(jumpTarget(h.cfi_range))}`}>Ir ao trecho</Link>}
                      <button className="btn btn-ghost min-h-[40px]" onClick={() => void copyText(h.text).then((ok) => notify(ok ? 'Texto copiado.' : 'Não foi possível copiar.', ok ? 'info' : 'error'))}><Copy size={16} /> Copiar</button>
                      <button className="btn btn-ghost min-h-[40px]" onClick={() => { void deleteHighlight(h.id); setItems((l) => l.filter((x) => x.id !== h.id)); }}><Trash2 size={16} /> Excluir</button>
                    </div>
                  </article>
                ))}
              </div>
            ))}
          </section>
        );
      })}
    </div>
  );
}
