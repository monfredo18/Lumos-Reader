import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import * as pdfjs from 'pdfjs-dist';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import 'pdfjs-dist/web/pdf_viewer.css';
import '@/features/library/bookMeta'; // configura o worker do pdf.js
import { BookmarkDot } from './BookmarkDot';
import { buildPdfRange, isPdfRange, parsePdfRange, type PdfRect } from './pdfRange';
import type { Highlight } from '@/types';
import type { TocItem, ViewHandle, ViewProps } from './types';

type OutlineNode = { title: string; dest: string | unknown[] | null; items?: OutlineNode[] };

async function buildToc(pdf: PDFDocumentProxy): Promise<TocItem[]> {
  const outline = (await pdf.getOutline()) as OutlineNode[] | null;
  if (!outline) return [];
  const out: TocItem[] = [];
  const walk = async (nodes: OutlineNode[], level: number) => {
    for (const n of nodes) {
      try {
        const dest = typeof n.dest === 'string' ? await pdf.getDestination(n.dest) : n.dest;
        if (dest) out.push({ label: n.title, target: String((await pdf.getPageIndex(dest[0] as never)) + 1), level });
      } catch { /* destino inválido */ }
      if (n.items?.length) await walk(n.items, level + 1);
    }
  };
  await walk(outline, 0);
  return out;
}

function PageCanvas({ pdf, num, width, height, zoom, dark, marked, onToggle, onReady, highlights }: {
  pdf: PDFDocumentProxy; num: number; width: number; height: number; zoom: number; dark: boolean;
  marked: boolean; onToggle: () => void; onReady: () => void; highlights: Highlight[];
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const text = useRef<HTMLDivElement>(null);
  const wrap = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    let task: { cancel: () => void; promise: Promise<unknown> } | null = null;
    (async () => {
      const page = await pdf.getPage(num);
      const base = page.getViewport({ scale: 1 });
      const scale = Math.min(width / base.width, height / base.height) * zoom;
      const vp = page.getViewport({ scale });
      const dpr = window.devicePixelRatio || 1;
      const c = canvas.current!;
      c.width = Math.floor(vp.width * dpr); c.height = Math.floor(vp.height * dpr);
      c.style.width = `${vp.width}px`; c.style.height = `${vp.height}px`;
      wrap.current!.style.width = `${vp.width}px`; wrap.current!.style.height = `${vp.height}px`;
      wrap.current!.style.setProperty('--scale-factor', String(vp.scale));
      task = page.render({ canvasContext: c.getContext('2d')!, viewport: vp, transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : undefined });
      await task.promise;
      if (cancelled) return;
      text.current!.replaceChildren();
      await new pdfjs.TextLayer({ textContentSource: page.streamTextContent(), container: text.current!, viewport: vp }).render();
      if (!cancelled) onReady();
    })().catch(() => undefined);
    return () => { cancelled = true; task?.cancel(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pdf, num, width, height, zoom]);

  return (
    <div ref={wrap} data-page={num} className="relative shrink-0 shadow-card">
      <canvas ref={canvas} aria-label={`Página ${num}`}
        style={{ filter: dark ? 'invert(0.88) grayscale(1)' : undefined, mixBlendMode: dark ? undefined : 'multiply' }} />
      {/* Grifos pintados sobre a página (retângulos normalizados 0 a 1) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        {highlights.flatMap((h) => parsePdfRange(h.cfi_range).rects.map((r, i) => (
          <span key={`${h.id}-${i}`} className="absolute rounded-sm"
            style={{ left: `${r.x * 100}%`, top: `${r.y * 100}%`, width: `${r.w * 100}%`, height: `${r.h * 100}%`,
              background: `var(--hl-${h.color})`, mixBlendMode: 'multiply', opacity: 0.8 }} />
        )))}
      </div>
      <div ref={text} className="textLayer" />
      <BookmarkDot marked={marked} onClick={onToggle} className="absolute right-0 top-0 z-10" />
    </div>
  );
}

export const PdfView = forwardRef<ViewHandle, ViewProps>(function PdfView(props, ref) {
  const box = useRef<HTMLDivElement>(null);
  const tocRef = useRef<TocItem[]>([]);
  const propsRef = useRef(props);
  propsRef.current = props;
  const [pdf, setPdf] = useState<PDFDocumentProxy | null>(null);
  const [page, setPage] = useState(() => Math.max(1, parseInt(props.startPosition ?? '1', 10) || 1));
  const [size, setSize] = useState({ w: 0, h: 0 });
  const n = props.twoPages ? 2 : 1;
  const total = pdf?.numPages ?? 0;
  const left = props.twoPages && page % 2 === 0 ? page - 1 : page; // em 2 páginas, começa sempre em página ímpar
  const visible = Array.from({ length: n }, (_, i) => left + i).filter((p) => p <= total);

  const go = useCallback((p: number) => setPage(Math.min(Math.max(1, p), Math.max(1, total))), [total]);
  useImperativeHandle(ref, () => ({
    next: () => go(left + n), prev: () => go(left - n), goTo: (t) => go(parseInt(t, 10) || 1),
  }), [go, left, n]);

  useEffect(() => {
    let dead = false;
    (async () => {
      try {
        const doc = await pdfjs.getDocument({ data: await props.blob.arrayBuffer() }).promise;
        if (dead) return;
        setPdf(doc);
        tocRef.current = await buildToc(doc);
        props.onToc(tocRef.current);
      } catch { if (!dead) props.onError('Não foi possível abrir este PDF.'); }
    })();
    return () => { dead = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const chapterFor = (p: number) => [...tocRef.current].reverse().find((t) => parseInt(t.target, 10) <= p)?.label ?? '';

  useEffect(() => {
    if (!total) return;
    const last = visible[visible.length - 1];
    const percent = (last / total) * 100;
    props.onLocation({
      position: String(left), percent, chapter: chapterFor(left), pageLabel: `Pág. ${left}`,
      progressLabel: `Página ${left}${last !== left ? `–${last}` : ''} de ${total} · ${Math.round(percent)}%`,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left, n, total]);

  // Seleção de texto (camada de texto do PDF).
  function handleSelect() {
    const sel = window.getSelection();
    const text = sel?.toString().trim();
    if (!sel || !text || sel.rangeCount === 0 || !box.current?.contains(sel.anchorNode)) return;
    const node = sel.anchorNode instanceof Element ? sel.anchorNode : sel.anchorNode?.parentElement;
    const pg = node?.closest('[data-page]')?.getAttribute('data-page');
    const r = sel.getRangeAt(0).getBoundingClientRect();
    const pageEl = node?.closest('[data-page]') as HTMLElement | null;
    const pbox = pageEl?.getBoundingClientRect();
    const rects: PdfRect[] = pbox ? Array.from(sel.getRangeAt(0).getClientRects())
      .filter((c) => c.width > 1 && c.height > 1 && c.left >= pbox.left - 1 && c.right <= pbox.right + 1 && c.top >= pbox.top - 1 && c.bottom <= pbox.bottom + 1)
      .map((c) => ({ x: (c.left - pbox.left) / pbox.width, y: (c.top - pbox.top) / pbox.height, w: c.width / pbox.width, h: c.height / pbox.height })) : [];
    props.onSelect({ text, range: buildPdfRange(Number(pg ?? left), rects), chapter: chapterFor(Number(pg ?? left)), x: r.left + r.width / 2, y: r.top, clear: () => sel.removeAllRanges() });
  }

  const touchX = useRef(0);
  const dark = document.documentElement.getAttribute('data-theme') === 'escuro';
  const bm = props.bookmark;

  return (
    <div ref={box} className="flex h-full w-full items-center justify-center gap-3 overflow-hidden"
      onMouseUp={handleSelect}
      onTouchStart={(e) => { touchX.current = e.changedTouches[0].screenX; }}
      onTouchEnd={(e) => {
        const dx = e.changedTouches[0].screenX - touchX.current;
        if (Math.abs(dx) > 50) go(dx < 0 ? left + n : left - n); else handleSelect();
      }}
      onClick={(e) => {
        if (window.getSelection()?.toString() || (e.target as HTMLElement).closest('button')) return;
        const r = e.currentTarget.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width;
        if (x < 0.15) go(left - n); else if (x > 0.85) go(left + n);
      }}>
      {pdf && size.w > 0 && visible.map((p) => (
        <PageCanvas key={p} pdf={pdf} num={p} width={size.w / n - 16} height={size.h - 8} zoom={props.settings.size / 110} dark={dark}
          marked={bm === String(p)}
          onToggle={() => props.onToggleBookmark(String(p), `Pág. ${p}${chapterFor(p) ? ` · ${chapterFor(p)}` : ''}`, bm === String(p))}
          highlights={props.highlights.filter((h) => isPdfRange(h.cfi_range) && parsePdfRange(h.cfi_range).page === p)}
          onReady={() => undefined} />
      ))}
    </div>
  );
});
