import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ChevronLeft, ChevronRight, Columns2, List, PenLine, Settings2, X } from 'lucide-react';
import { useAuth } from '@/features/auth/AuthProvider';
import { useTheme } from '@/app/ThemeProvider';
import { useToast } from '@/components/ui/Toast';
import { useLibrary } from '@/features/library/LibraryProvider';
import { getBookFile, logReading, saveState } from '@/features/library/libraryService';
import type { Highlight, ReadingState } from '@/types';
import { EpubView } from './EpubView';
import { PdfView } from './PdfView';
import { SelectionMenu } from './SelectionMenu';
import { copyText, createHighlight, deleteHighlight, listHighlights, updateHighlight } from './highlightsService';
import { loadSettings, MARGIN_PX, saveSettings, SIZE_MAX, SIZE_MIN, type ReaderSettings } from './settings';
import type { LocationInfo, SelectionInfo, TocItem, ViewHandle } from './types';

type Panel = 'toc' | 'notes' | 'settings' | null;

export default function ReaderPage() {
  const { id = '' } = useParams();
  const [params] = useSearchParams();
  const { profile } = useAuth();
  const { theme } = useTheme();
  const { books, states, loading, refresh } = useLibrary();
  const { notify } = useToast();
  const book = books.find((b) => b.id === id);
  const uid = profile?.id ?? '';

  const view = useRef<ViewHandle>(null);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [error, setError] = useState('');
  const [rs, setRs] = useState<ReadingState | null>(null);
  const [ready, setReady] = useState(false);
  const startPos = useRef<string | null>(null);
  const [loc, setLoc] = useState<LocationInfo | null>(null);
  const [toc, setToc] = useState<TocItem[]>([]);
  const [sel, setSel] = useState<SelectionInfo | null>(null);
  const [panel, setPanel] = useState<Panel>(null);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [highlights, setHighlights] = useState<Highlight[]>([]);
  const [settings, setSettings] = useState<ReaderSettings>(loadSettings);
  const [width, setWidth] = useState(window.innerWidth);

  useEffect(() => { saveSettings(settings); }, [settings]);
  useEffect(() => {
    const on = () => setWidth(window.innerWidth);
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);

  // Carrega arquivo, estado salvo (marcador) e grifos. Abre exatamente na página marcada.
  useEffect(() => {
    if (loading || !book || !uid || ready) return;
    const state = states.get(book.id) ?? null;
    startPos.current = params.get('pos') ?? state?.bookmark_position ?? null;
    setRs(state);
    Promise.all([getBookFile(book), listHighlights(uid, book.id)])
      .then(([b, h]) => { setBlob(b); setHighlights(h); setReady(true); })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'Não foi possível abrir o livro.'));
  }, [loading, book, uid, states, ready]);

  // Progresso (com atraso) e tempo de leitura.
  const saveTimer = useRef<ReturnType<typeof setTimeout>>();
  const onLocation = useCallback((l: LocationInfo) => {
    setLoc(l);
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => { void saveState(uid, id, { progress_percent: Math.min(100, l.percent) }); }, 900);
  }, [uid, id]);
  useEffect(() => {
    const t = setInterval(() => { if (!document.hidden) void logReading(uid, 15); }, 15000);
    return () => { clearInterval(t); void refresh(); };
  }, [uid, refresh]);

  // Teclas de seta (fora de campos de texto).
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest('input,textarea,select')) return;
      if (e.key === 'ArrowRight') view.current?.next();
      if (e.key === 'ArrowLeft') view.current?.prev();
      if (e.key === 'Escape') { setPanel(null); setSel(null); }
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, []);

  async function toggleBookmark(position: string, label: string, marked: boolean) {
    const had = !!rs?.bookmark_position;
    const next = marked
      ? await saveState(uid, id, { bookmark_position: null, bookmark_label: null })
      : await saveState(uid, id, { bookmark_position: position, bookmark_label: label });
    setRs(next);
    notify(marked ? 'Marcador removido. Sem marcador, o livro abrirá no início.'
      : had ? 'Página marcada! Você voltará aqui ao reabrir o livro. Marcador anterior removido.'
        : 'Página marcada! Você voltará aqui ao reabrir o livro.');
  }

  async function addHighlight(color: 1 | 2 | 3 | 4, note?: string) {
    if (!sel) return;
    const h = await createHighlight({ user_id: uid, book_id: id, chapter: sel.chapter || null, cfi_range: sel.range, text: sel.text, note: note || null, color, tags: [] });
    setHighlights((l) => [...l, h]);
    sel.clear(); setSel(null);
    notify(note ? 'Nota salva.' : 'Trecho grifado.');
  }

  const twoPages = settings.spread === 'double' || (settings.spread === 'auto' && width >= 900);
  const set = (p: Partial<ReaderSettings>) => setSettings((s) => ({ ...s, ...p }));
  const themeKey = useMemo(() => `${theme}-${settings.family}`, [theme, settings.family]);

  if (!loading && !book) return <div className="fixed inset-0 z-50 bg-bg p-8"><p>Livro não encontrado.</p><Link className="text-accent-text underline" to="/biblioteca">Voltar para a biblioteca</Link></div>;

  const btn = 'flex h-11 w-11 items-center justify-center rounded-xl text-text hover:bg-surface-2';
  const chip = (on: boolean) => `min-h-[40px] flex-1 rounded-lg border px-3 text-sm ${on ? 'border-accent bg-accent-btn text-accent-contrast' : 'border-border bg-surface'}`;

  return (
    <div className="fixed inset-0 z-50 flex flex-col" style={{ background: 'var(--reader-bg)' }}>
      <header className="flex items-center gap-1 border-b border-border bg-surface px-2">
        <Link to="/biblioteca" className="flex min-h-[44px] items-center gap-1 rounded-xl px-2 text-sm text-muted hover:bg-surface-2" aria-label="Voltar para Biblioteca">
          <ArrowLeft size={18} /><span className="hidden sm:inline">Voltar para Biblioteca</span>
        </Link>
        <div className="min-w-0 flex-1 px-2 text-center">
          <p className="truncate text-sm font-semibold">{book?.title}{book?.author ? ` — ${book.author}` : ''}</p>
          {loc?.chapter && <p className="truncate text-xs text-muted">{loc.chapter}</p>}
        </div>
        <button className={btn} aria-label="Índice de capítulos" onClick={() => setPanel(panel === 'toc' ? null : 'toc')}><List size={20} /></button>
        <button className={btn} aria-label="Notas e grifos deste livro" onClick={() => setPanel(panel === 'notes' ? null : 'notes')}><PenLine size={20} /></button>
        <button className={`${btn} hidden md:flex`} aria-pressed={twoPages} aria-label={twoPages ? 'Mostrar 1 página' : 'Mostrar 2 páginas'}
          onClick={() => set({ spread: twoPages ? 'single' : 'double' })}><Columns2 size={20} /></button>
        <button className={btn} aria-label="Ajustes de leitura" onClick={() => setPanel(panel === 'settings' ? null : 'settings')}><Settings2 size={20} /></button>
      </header>

      <div className="relative flex min-h-0 flex-1">
        <button className="hidden w-12 shrink-0 items-center justify-center text-muted hover:text-text md:flex" aria-label="Página anterior" onClick={() => view.current?.prev()}><ChevronLeft /></button>
        <div className="relative min-w-0 flex-1" style={{ padding: `8px ${MARGIN_PX[settings.margin] / (twoPages ? 2 : 1)}px` }}>
          {error && <p role="alert" className="card m-8 p-6">{error}</p>}
          {!error && !blob && <p className="p-8 text-muted" role="status">Abrindo livro…</p>}
          {blob && book && (
            book.file_type === 'epub' ? (
              <EpubView key={book.id} ref={view} blob={blob} startPosition={startPos.current} bookmark={rs?.bookmark_position ?? null}
                twoPages={twoPages} highlights={highlights} themeKey={themeKey} settings={settings}
                onLocation={onLocation} onToc={setToc} onSelect={setSel} onError={setError}
                onHighlightClick={(hid) => { setFocusId(hid); setPanel('notes'); }} onToggleBookmark={(p, l, m) => void toggleBookmark(p, l, m)} />
            ) : (
              <PdfView key={book.id} ref={view} blob={blob} startPosition={startPos.current} bookmark={rs?.bookmark_position ?? null}
                twoPages={twoPages} highlights={highlights} themeKey={themeKey} settings={settings}
                onLocation={onLocation} onToc={setToc} onSelect={setSel} onError={setError}
                onHighlightClick={() => undefined} onToggleBookmark={(p, l, m) => void toggleBookmark(p, l, m)} />
            )
          )}
        </div>
        <button className="hidden w-12 shrink-0 items-center justify-center text-muted hover:text-text md:flex" aria-label="Próxima página" onClick={() => view.current?.next()}><ChevronRight /></button>

        {panel && (
          <aside aria-label="Painel" className="absolute inset-y-0 right-0 z-20 flex w-full max-w-sm flex-col border-l border-border bg-surface shadow-card">
            <div className="flex items-center justify-between border-b border-border p-3">
              <h2 className="font-semibold">{panel === 'toc' ? 'Capítulos' : panel === 'notes' ? 'Notas e grifos' : 'Ajustes de leitura'}</h2>
              <button className={btn} aria-label="Fechar painel" onClick={() => setPanel(null)}><X size={18} /></button>
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto p-3">
              {panel === 'toc' && (toc.length === 0 ? <p className="text-sm text-muted">Este livro não tem índice de capítulos.</p> : (
                <ul>{toc.map((t, i) => (
                  <li key={i}><button className="min-h-[44px] w-full rounded-lg px-2 text-left text-sm hover:bg-surface-2" style={{ paddingLeft: 8 + t.level * 16 }}
                    onClick={() => { view.current?.goTo(t.target); setPanel(null); }}>{t.label}</button></li>
                ))}</ul>
              ))}
              {panel === 'notes' && (highlights.length === 0 ? <p className="text-sm text-muted">Selecione um trecho do texto para grifar ou anotar.</p> : highlights.map((h) => (
                <article key={h.id} className="rounded-xl border border-border p-3 text-sm" style={focusId === h.id ? { borderColor: 'var(--accent-edge)' } : undefined}>
                  <p className="rounded px-1" style={{ background: `var(--hl-${h.color})` }}>{h.text}</p>
                  <textarea defaultValue={h.note ?? ''} rows={2} placeholder="Adicionar nota" aria-label="Nota do grifo"
                    onBlur={(e) => { if (e.target.value !== (h.note ?? '')) { void updateHighlight(h.id, { note: e.target.value || null }); setHighlights((l) => l.map((x) => x.id === h.id ? { ...x, note: e.target.value || null } : x)); } }}
                    className="mt-2 w-full rounded-lg border border-border bg-bg p-2" />
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button className="btn btn-ghost min-h-[40px]" onClick={() => { view.current?.goTo(h.cfi_range.startsWith('pdf:') ? h.cfi_range.slice(4) : h.cfi_range); setPanel(null); }}>Ir ao trecho</button>
                    <button className="btn btn-ghost min-h-[40px]" onClick={() => void copyText(h.text).then((ok) => notify(ok ? 'Texto copiado.' : 'Não foi possível copiar.', ok ? 'info' : 'error'))}>Copiar</button>
                    <button className="btn btn-ghost min-h-[40px]" onClick={() => { void deleteHighlight(h.id); setHighlights((l) => l.filter((x) => x.id !== h.id)); }}>Excluir</button>
                  </div>
                </article>
              )))}
              {panel === 'settings' && (
                <>
                  <fieldset><legend className="mb-1 text-sm font-medium">Fonte</legend>
                    <div className="flex gap-2">
                      {([['serif', 'Serif'], ['sans', 'Sans'], ['dyslexic', 'Dislexia']] as const).map(([k, l]) => (
                        <button key={k} aria-pressed={settings.family === k} className={chip(settings.family === k)} onClick={() => set({ family: k })}>{l}</button>
                      ))}
                    </div></fieldset>
                  <fieldset><legend className="mb-1 text-sm font-medium">Tamanho ({settings.size}%)</legend>
                    <div className="flex gap-2">
                      <button className={chip(false)} aria-label="Diminuir fonte" onClick={() => set({ size: Math.max(SIZE_MIN, settings.size - 10) })}>A-</button>
                      <button className={chip(false)} aria-label="Aumentar fonte" onClick={() => set({ size: Math.min(SIZE_MAX, settings.size + 10) })}>A+</button>
                    </div></fieldset>
                  <fieldset><legend className="mb-1 text-sm font-medium">Alinhamento</legend>
                    <div className="flex gap-2">
                      <button aria-pressed={settings.align === 'left'} className={chip(settings.align === 'left')} onClick={() => set({ align: 'left' })}>Esquerda</button>
                      <button aria-pressed={settings.align === 'justify'} className={chip(settings.align === 'justify')} onClick={() => set({ align: 'justify' })}>Justificado</button>
                    </div></fieldset>
                  <fieldset><legend className="mb-1 text-sm font-medium">Espaçamento entre linhas</legend>
                    <div className="flex gap-2">
                      {[1.4, 1.6, 1.9].map((v) => <button key={v} aria-pressed={settings.lineHeight === v} className={chip(settings.lineHeight === v)} onClick={() => set({ lineHeight: v })}>{v}</button>)}
                    </div></fieldset>
                  <fieldset><legend className="mb-1 text-sm font-medium">Margens</legend>
                    <div className="flex gap-2">
                      {([['compact', 'Estreitas'], ['normal', 'Normais'], ['wide', 'Largas']] as const).map(([k, l]) => (
                        <button key={k} aria-pressed={settings.margin === k} className={chip(settings.margin === k)} onClick={() => set({ margin: k })}>{l}</button>
                      ))}
                    </div></fieldset>
                  <fieldset className="hidden md:block"><legend className="mb-1 text-sm font-medium">Páginas</legend>
                    <div className="flex gap-2">
                      {([['auto', 'Automático'], ['single', '1 página'], ['double', '2 páginas']] as const).map(([k, l]) => (
                        <button key={k} aria-pressed={settings.spread === k} className={chip(settings.spread === k)} onClick={() => set({ spread: k })}>{l}</button>
                      ))}
                    </div></fieldset>
                </>
              )}
            </div>
          </aside>
        )}
      </div>

      <footer className="flex flex-wrap items-center justify-center gap-x-3 border-t border-border bg-surface px-3 py-2 text-xs text-muted" aria-live="polite">
        <span>{loc?.progressLabel ?? '…'}</span>
        <span aria-hidden="true">•</span>
        <span>{rs?.bookmark_position ? `Marcador: ${rs.bookmark_label ?? 'página marcada'}` : 'Nenhuma página marcada: o livro abrirá no início'}</span>
      </footer>

      {sel && <SelectionMenu sel={sel} onClose={() => { sel.clear(); setSel(null); }}
        onHighlight={(c, n) => void addHighlight(c, n)}
        onCopy={() => void copyText(sel.text).then((ok) => { notify(ok ? 'Texto copiado.' : 'Não foi possível copiar.', ok ? 'info' : 'error'); sel.clear(); setSel(null); })} />}
    </div>
  );
}
