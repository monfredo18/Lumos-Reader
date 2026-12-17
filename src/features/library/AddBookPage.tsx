import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileUp } from 'lucide-react';
import { useAuth } from '@/features/auth/AuthProvider';
import { useToast } from '@/components/ui/Toast';
import { detectType, MAX_BOOK_BYTES, readBookMeta } from './bookMeta';
import { useLibrary } from './LibraryProvider';
import { addBook } from './libraryService';
import type { FileType } from '@/types';

const field = 'mt-1 min-h-[44px] w-full rounded-xl border border-border bg-surface px-3';

export default function AddBookPage() {
  const { profile, isAdmin } = useAuth();
  const { refresh } = useLibrary();
  const { notify } = useToast();
  const nav = useNavigate();
  const [file, setFile] = useState<File | null>(null);
  const [type, setType] = useState<FileType | null>(null);
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [category, setCategory] = useState('');
  const [cover, setCover] = useState<Blob | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [pages, setPages] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  async function pick(f: File | undefined) {
    if (!f) return;
    const t = detectType(f);
    if (!t) return notify('Envie um arquivo .epub ou .pdf.', 'error');
    if (f.size > MAX_BOOK_BYTES) return notify('O arquivo deve ter no máximo 100 MB.', 'error');
    setBusy(true);
    const meta = await readBookMeta(f, t);
    setFile(f); setType(t); setTitle(meta.title); setAuthor(meta.author); setPages(meta.totalPages);
    setCover(meta.cover); setCoverPreview(meta.cover ? URL.createObjectURL(meta.cover) : null);
    setBusy(false);
  }

  function pickCover(f: File | undefined) {
    if (!f) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(f.type)) return notify('A capa deve ser JPG, PNG ou WebP.', 'error');
    setCover(f); setCoverPreview(URL.createObjectURL(f));
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!file || !type || !profile) return notify('Escolha um arquivo primeiro.', 'error');
    if (!title.trim()) return notify('Informe o título.', 'error');
    setBusy(true);
    try {
      await addBook({ title: title.trim(), author: author.trim(), category: category.trim(), fileType: type, file, cover, totalPages: pages }, profile.id, isAdmin);
      await refresh();
      notify('Livro adicionado à biblioteca.');
      nav('/biblioteca');
    } catch (err) { notify(err instanceof Error ? err.message : 'Erro ao adicionar.', 'error'); }
    finally { setBusy(false); }
  }

  return (
    <form onSubmit={submit} className="mx-auto max-w-2xl space-y-5">
      <h1 className="font-serif text-2xl font-semibold">Adicionar Livro</h1>
      <label className="card flex cursor-pointer flex-col items-center gap-2 border-dashed p-8 text-center">
        <FileUp className="text-accent-text" />
        <span className="font-medium">{file ? file.name : 'Escolher arquivo .epub ou .pdf'}</span>
        <span className="text-xs text-muted">Até 100 MB</span>
        <input type="file" accept=".epub,.pdf,application/epub+zip,application/pdf" className="sr-only"
          onChange={(e) => void pick(e.target.files?.[0])} />
      </label>
      {file && (
        <div className="card grid gap-4 p-6 sm:grid-cols-[8rem_1fr]">
          <div>
            {coverPreview ? <img src={coverPreview} alt="Prévia da capa" className="aspect-[2/3] w-full rounded-lg object-cover" />
              : <div className="flex aspect-[2/3] items-center justify-center rounded-lg bg-accent-soft p-2 text-center text-xs text-muted">Sem capa</div>}
            <label className="mt-2 block text-xs text-accent-text underline">Trocar capa
              <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => pickCover(e.target.files?.[0])} />
            </label>
          </div>
          <div className="space-y-3">
            <label className="block text-sm">Título<input className={field} value={title} onChange={(e) => setTitle(e.target.value)} required /></label>
            <label className="block text-sm">Autor<input className={field} value={author} onChange={(e) => setAuthor(e.target.value)} /></label>
            <label className="block text-sm">Categoria<input className={field} value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Ex.: Ficção" /></label>
          </div>
        </div>
      )}
      <button className="btn btn-primary w-full sm:w-auto" disabled={busy || !file}>{busy ? 'Processando…' : 'Adicionar à biblioteca'}</button>
    </form>
  );
}
