import type { Highlight } from '@/types';

export interface TocItem { label: string; target: string; level: number }
export interface LocationInfo {
  /** Posição que será salva como marcador (CFI no EPUB, número da página no PDF). */
  position: string;
  percent: number;
  chapter: string;
  pageLabel: string;
  /** Texto do indicador do rodapé, ex.: "Página 85 de 312". */
  progressLabel: string;
}
export interface SelectionInfo { text: string; range: string; chapter: string; x: number; y: number; clear: () => void }

export interface ViewHandle { next(): void; prev(): void; goTo(target: string): void }

export interface ViewProps {
  blob: Blob;
  startPosition: string | null;
  bookmark: string | null;
  twoPages: boolean;
  highlights: Highlight[];
  themeKey: string;
  settings: import('./settings').ReaderSettings;
  onLocation: (l: LocationInfo) => void;
  onToc: (items: TocItem[]) => void;
  onSelect: (s: SelectionInfo | null) => void;
  onHighlightClick: (id: string) => void;
  onToggleBookmark: (position: string, label: string, marked: boolean) => void;
  onError: (msg: string) => void;
}
