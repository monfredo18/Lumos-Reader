import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Search } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';

/** Busca que abre suavemente: o ícone se expande em um campo, com foco automático. Esc ou clique fora fecha. */
export function ExpandingSearch({ onOpenChange }: { onOpenChange?: (open: boolean) => void }) {
  const nav = useNavigate();
  const [params] = useSearchParams();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState(params.get('q') ?? '');
  const wrap = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => { if (open) input.current?.focus(); onOpenChange?.(open); }, [open, onOpenChange]);
  useEffect(() => { setQ(params.get('q') ?? ''); }, [params]);

  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);

  function submit(e: FormEvent) {
    e.preventDefault();
    nav(`/biblioteca${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ''}`);
    input.current?.blur();
  }

  return (
    <div ref={wrap}
      className={`relative h-11 min-w-0 transition-[flex-basis] duration-300 ease-out motion-reduce:transition-none md:w-11 md:shrink-0 md:basis-11 ${
        open ? 'shrink basis-full' : 'shrink-0 basis-11'}`}>
      <form ref={form} role="search" onSubmit={submit}
        onKeyDown={(e) => { if (e.key === 'Escape') { setOpen(false); button.current?.focus(); } }}
        className={`relative z-20 flex h-11 items-center md:absolute md:right-0 md:top-0 overflow-hidden rounded-xl border bg-surface transition-[width,border-color,box-shadow] duration-300 ease-out motion-reduce:transition-none ${
          open ? 'w-full border-border shadow-card md:w-[clamp(11rem,calc(100vw-37rem),24rem)]' : 'w-11 border-transparent'}`}>
        <button ref={button} type="button" onClick={() => { if (!open) setOpen(true); else form.current?.requestSubmit(); }}
          aria-label={open ? 'Buscar' : 'Abrir busca'} aria-expanded={open}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-text hover:bg-surface-2">
          <Search size={20} />
        </button>
        <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por título ou autor"
          aria-label="Buscar livros" tabIndex={open ? 0 : -1} aria-hidden={!open}
          className={`h-full min-w-0 flex-1 bg-transparent pr-3 text-sm outline-none transition-opacity duration-300 motion-reduce:transition-none ${open ? 'opacity-100' : 'opacity-0'}`} />
      </form>
    </div>
  );
}
