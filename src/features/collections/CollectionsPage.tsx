import { useState, type FormEvent } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '@/features/auth/AuthProvider';
import { useToast } from '@/components/ui/Toast';
import { BookCover } from '@/features/library/BookCover';
import { useLibrary } from '@/features/library/LibraryProvider';
import * as svc from '@/features/library/libraryService';

export default function CollectionsPage() {
  const { profile } = useAuth();
  const { books, collections, refresh } = useLibrary();
  const { notify } = useToast();
  const [name, setName] = useState('');
  const [open, setOpen] = useState<string | null>(null);

  async function run(fn: () => Promise<void>, ok?: string) {
    try { await fn(); await refresh(); if (ok) notify(ok); }
    catch (e) { notify(e instanceof Error ? e.message : 'Algo deu errado.', 'error'); }
  }
  function create(e: FormEvent) {
    e.preventDefault();
    if (!profile || !name.trim()) return;
    void run(() => svc.createCollection(profile.id, name), 'Coleção criada.').then(() => setName(''));
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <h1 className="font-serif text-2xl font-semibold">Coleções</h1>
      <form onSubmit={create} className="flex gap-2">
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={50} placeholder="Nome da nova coleção"
          aria-label="Nome da nova coleção" className="min-h-[44px] flex-1 rounded-xl border border-border bg-surface px-3" />
        <button className="btn btn-primary" disabled={!name.trim()}><Plus size={18} /> Criar</button>
      </form>

      {collections.length === 0 && <p className="card p-6 text-muted">Você ainda não tem coleções. Crie a primeira acima.</p>}

      <div className="space-y-4">
        {collections.map((c) => {
          const inside = books.filter((b) => c.book_ids.includes(b.id));
          return (
            <section key={c.id} className="card space-y-3 p-4">
              <div className="flex items-center gap-2">
                <h2 className="flex-1 truncate font-semibold">{c.name} <span className="text-sm font-normal text-muted">({inside.length})</span></h2>
                <button className="btn btn-ghost" onClick={() => setOpen(open === c.id ? null : c.id)} aria-expanded={open === c.id}>Organizar</button>
                <button aria-label={`Renomear ${c.name}`} className="btn btn-ghost px-3" onClick={() => {
                  const n = window.prompt('Novo nome da coleção', c.name);
                  if (n && n.trim()) void run(() => svc.renameCollection(c.id, n), 'Coleção renomeada.');
                }}><Pencil size={16} /></button>
                <button aria-label={`Excluir ${c.name}`} className="btn btn-ghost px-3" onClick={() => {
                  if (window.confirm(`Excluir a coleção "${c.name}"? Os livros não serão apagados.`)) void run(() => svc.deleteCollection(c.id), 'Coleção excluída.');
                }}><Trash2 size={16} /></button>
              </div>
              {inside.length > 0 && (
                <div className="grid grid-cols-4 gap-3 sm:grid-cols-6">{inside.map((b) => <BookCover key={b.id} book={b} />)}</div>
              )}
              {open === c.id && (
                <ul className="divide-y divide-border rounded-xl border border-border">
                  {books.length === 0 && <li className="p-3 text-sm text-muted">Não há livros na biblioteca.</li>}
                  {books.map((b) => (
                    <li key={b.id}>
                      <label className="flex min-h-[44px] items-center gap-3 px-3 text-sm">
                        <input type="checkbox" checked={c.book_ids.includes(b.id)}
                          onChange={(e) => void run(() => svc.setCollectionBook(c.id, b.id, e.target.checked))} />
                        <span className="truncate">{b.title}</span>
                      </label>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
