import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { Book } from '@/types';
import { useToast } from '@/components/ui/Toast';
import { updateBook } from './libraryService';

const field = 'mt-1 min-h-[44px] w-full rounded-xl border border-border bg-surface px-3';

/** Edição de capa, título, autor e categoria. Só é aberto por administradores. */
export function EditBookDialog({ book, onClose, onSaved }: { book: Book; onClose: () => void; onSaved: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const { notify } = useToast();
  const [title, setTitle] = useState(book.title);
  const [author, setAuthor] = useState(book.author);
  const [category, setCategory] = useState(book.category ?? '');
  const [cover, setCover] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { ref.current?.showModal(); }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) return notify('Informe o título.', 'error');
    setBusy(true);
    try {
      await updateBook(book.id, { title, author, category, cover }, true);
      notify('Livro atualizado.'); onSaved(); onClose();
    } catch (err) { notify(err instanceof Error ? err.message : 'Erro ao salvar.', 'error'); }
    finally { setBusy(false); }
  }

  return (
    <dialog ref={ref} onClose={onClose} aria-labelledby="edit-title"
      className="w-[min(92vw,28rem)] rounded-2xl border border-border bg-surface p-0 text-text backdrop:bg-black/40">
      <form onSubmit={submit} className="space-y-3 p-6">
        <h2 id="edit-title" className="font-serif text-xl font-semibold">Editar livro</h2>
        <label className="block text-sm">Título<input className={field} value={title} onChange={(e) => setTitle(e.target.value)} required /></label>
        <label className="block text-sm">Autor<input className={field} value={author} onChange={(e) => setAuthor(e.target.value)} /></label>
        <label className="block text-sm">Categoria<input className={field} value={category} onChange={(e) => setCategory(e.target.value)} /></label>
        <label className="block text-sm">Nova capa (opcional)
          <input type="file" accept="image/jpeg,image/png,image/webp" className="mt-1 block w-full text-sm"
            onChange={(e) => setCover(e.target.files?.[0] ?? null)} />
        </label>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className="btn btn-ghost" onClick={() => ref.current?.close()}>Cancelar</button>
          <button className="btn btn-primary" disabled={busy}>{busy ? 'Salvando…' : 'Salvar'}</button>
        </div>
      </form>
    </dialog>
  );
}
