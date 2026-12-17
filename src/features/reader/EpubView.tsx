import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import ePub, { EpubCFI, type Book, type NavItem, type Rendition } from 'epubjs';
import literataCss from '@fontsource-variable/literata/index.css?url';
import interCss from '@fontsource-variable/inter/index.css?url';
import dyslexicCss from '@fontsource/opendyslexic/400.css?url';
import { BookmarkDot } from './BookmarkDot';
import { cssVar, FONT_STACK } from './settings';
import type { TocItem, ViewHandle, ViewProps } from './types';

interface Loc { start: { cfi: string; href: string; percentage: number }; end: { cfi: string } }

function flatten(items: NavItem[], level = 0): TocItem[] {
  return items.flatMap((i) => [{ label: i.label.trim(), target: i.href, level }, ...flatten(i.subitems ?? [], level + 1)]);
}

export const EpubView = forwardRef<ViewHandle, ViewProps>(function EpubView(props, ref) {
  const host = useRef<HTMLDivElement>(null);
  const bookRef = useRef<Book | null>(null);
  const rendRef = useRef<Rendition | null>(null);
  const tocRef = useRef<TocItem[]>([]);
  const locRef = useRef<Loc | null>(null);
  const propsRef = useRef(props);
  propsRef.current = props;
  const [marked, setMarked] = useState(false);
  const [tick, setTick] = useState(0); // força reavaliar o marcador/rótulo

  useImperativeHandle(ref, () => ({
    next: () => void rendRef.current?.next(),
    prev: () => void rendRef.current?.prev(),
    goTo: (t) => void rendRef.current?.display(t),
  }), []);

  const chapterOf = (href: string) => {
    const base = href.split('#')[0];
    return tocRef.current.find((t) => t.target.split('#')[0] === base)?.label ?? '';
  };

  function emit() {
    const loc = locRef.current, book = bookRef.current;
    if (!loc || !book) return;
    const ready = book.locations.length() > 0;
    const percent = ready ? (book.locations.percentageFromCfi(loc.start.cfi) ?? 0) * 100 : loc.start.percentage * 100;
    const page = ready ? (book.locations.locationFromCfi(loc.start.cfi) as unknown as number) + 1 : 0;
    const total = ready ? book.locations.length() : 0;
    const cfi = new EpubCFI();
    const bm = propsRef.current.bookmark;
    setMarked(!!bm && cfi.compare(bm, loc.start.cfi) >= 0 && cfi.compare(bm, loc.end.cfi) <= 0);
    const pageLabel = page ? `Pág. ${page}` : `${Math.round(percent)}%`;
    propsRef.current.onLocation({
      position: loc.start.cfi, percent, chapter: chapterOf(loc.start.href), pageLabel,
      progressLabel: page ? `Página ${page} de ${total} · ${Math.round(percent)}%` : `${Math.round(percent)}% lido`,
    });
  }

  // Abre o livro uma única vez.
  useEffect(() => {
    let dead = false;
    (async () => {
      try {
        const book = ePub(await props.blob.arrayBuffer());
        if (dead) return;
        bookRef.current = book;
        const rendition = book.renderTo(host.current!, {
          width: '100%', height: '100%', flow: 'paginated', spread: props.twoPages ? 'always' : 'none', minSpreadWidth: 0,
        });
        rendRef.current = rendition;
        rendition.hooks.content.register((c: { addStylesheet: (u: string) => void }) => {
          [literataCss, interCss, dyslexicCss].forEach((u) => c.addStylesheet(u));
        });

        rendition.on('relocated', (l: Loc) => { locRef.current = l; emit(); });
        rendition.on('keyup', (e: KeyboardEvent) => {
          if (e.key === 'ArrowRight') void rendition.next();
          if (e.key === 'ArrowLeft') void rendition.prev();
        });
        // Clique nas laterais para virar a página; swipe no toque.
        let tx = 0;
        rendition.on('click', (e: MouseEvent) => {
          const view = (e.view ?? window) as Window;
          if (view.getSelection()?.toString()) return;
          const x = e.clientX % view.innerWidth;
          if (x < view.innerWidth * 0.2) void rendition.prev();
          else if (x > view.innerWidth * 0.8) void rendition.next();
        });
        rendition.on('touchstart', (e: TouchEvent) => { tx = e.changedTouches[0].screenX; });
        rendition.on('touchend', (e: TouchEvent) => {
          const dx = e.changedTouches[0].screenX - tx;
          if (Math.abs(dx) > 50) void (dx < 0 ? rendition.next() : rendition.prev());
        });
        rendition.on('selected', (cfiRange: string, contents: { window: Window; document: Document }) => {
          const range = rendition.getRange(cfiRange);
          const text = range?.toString().trim();
          if (!range || !text) return;
          const frame = contents.window.frameElement?.getBoundingClientRect();
          const r = range.getBoundingClientRect();
          propsRef.current.onSelect({
            text, range: cfiRange, chapter: chapterOf(locRef.current?.start.href ?? ''),
            x: (frame?.left ?? 0) + (r.left % (frame?.width ?? 1e9)) + r.width / 2, y: (frame?.top ?? 0) + r.top,
            clear: () => contents.window.getSelection()?.removeAllRanges(),
          });
        });

        await book.ready;
        const nav = await book.loaded.navigation;
        tocRef.current = flatten(nav.toc);
        props.onToc(tocRef.current);
        await rendition.display(props.startPosition ?? undefined);
        applyStyle();
        void book.locations.generate(1200).then(() => { if (!dead) emit(); });
      } catch {
        if (!dead) props.onError('Não foi possível abrir este EPUB.');
      }
    })();
    return () => { dead = true; rendRef.current?.destroy(); bookRef.current?.destroy(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function applyStyle() {
    const r = rendRef.current;
    if (!r) return;
    const s = propsRef.current.settings;
    r.themes.default({
      body: { background: `${cssVar('reader-bg')} !important`, color: `${cssVar('text')} !important` },
      'p, li, div, span': { color: 'inherit !important' },
      a: { color: `${cssVar('accent')} !important` },
    });
    r.themes.override('font-family', `${FONT_STACK[s.family]}`);
    r.themes.override('line-height', String(s.lineHeight));
    r.themes.override('text-align', s.align === 'justify' ? 'justify' : 'left');
    r.themes.fontSize(`${s.size}%`);
  }

  useEffect(() => { applyStyle(); }, [props.settings, props.themeKey]);
  useEffect(() => { rendRef.current?.spread(props.twoPages ? 'always' : 'none'); }, [props.twoPages]);
  useEffect(() => { emit(); }, [props.bookmark]);

  // Acompanha o tamanho do contêiner.
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      try { if (el.clientWidth > 0) rendRef.current?.resize(el.clientWidth, el.clientHeight); } catch { /* ainda inicializando */ }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Grifos salvos (re-aplicados ao mudar a lista ou o tema).
  useEffect(() => {
    const r = rendRef.current;
    if (!r) return;
    const applied = props.highlights.map((h) => h.cfi_range);
    props.highlights.forEach((h) => {
      try {
        r.annotations.remove(h.cfi_range, 'highlight');
        r.annotations.highlight(h.cfi_range, { id: h.id }, () => propsRef.current.onHighlightClick(h.id), 'lumos-hl',
          { fill: cssVar(`hl-${h.color}`), 'fill-opacity': '0.7', 'mix-blend-mode': 'multiply' });
      } catch { /* trecho fora da seção carregada */ }
    });
    return () => applied.forEach((c) => { try { r.annotations.remove(c, 'highlight'); } catch { /* ok */ } });
  }, [props.highlights, props.themeKey, tick]);
  useEffect(() => { const t = setTimeout(() => setTick((n) => n + 1), 600); return () => clearTimeout(t); }, [props.startPosition]);

  return (
    <div className="relative h-full w-full">
      <div ref={host} className="h-full w-full" />
      <BookmarkDot marked={marked} className="absolute right-0 top-0 z-10"
        onClick={() => {
          const loc = locRef.current;
          if (!loc) return;
          const page = bookRef.current && bookRef.current.locations.length() > 0
            ? `Pág. ${(bookRef.current.locations.locationFromCfi(loc.start.cfi) as unknown as number) + 1}` : `${Math.round(loc.start.percentage * 100)}%`;
          const ch = chapterOf(loc.start.href);
          props.onToggleBookmark(loc.start.cfi, ch ? `${page} · ${ch}` : page, marked);
        }} />
    </div>
  );
});
