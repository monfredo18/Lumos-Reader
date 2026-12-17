export type FontFamily = 'serif' | 'sans' | 'dyslexic';
export type Align = 'left' | 'justify';
export type Margin = 'compact' | 'normal' | 'wide';
export type SpreadMode = 'auto' | 'single' | 'double';

export interface ReaderSettings {
  family: FontFamily; size: number; align: Align; lineHeight: number; margin: Margin; spread: SpreadMode;
}
export const DEFAULTS: ReaderSettings = { family: 'serif', size: 110, align: 'justify', lineHeight: 1.6, margin: 'normal', spread: 'auto' };
export const SIZE_MIN = 80;
export const SIZE_MAX = 200;
const KEY = 'lumos.reader';

export const FONT_STACK: Record<FontFamily, string> = {
  serif: "'Literata Variable', Literata, Georgia, serif",
  sans: "'Inter Variable', Inter, system-ui, sans-serif",
  dyslexic: "'OpenDyslexic', 'Comic Sans MS', sans-serif",
};
export const MARGIN_PX: Record<Margin, number> = { compact: 12, normal: 32, wide: 72 };

export function loadSettings(): ReaderSettings {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; } catch { return DEFAULTS; }
}
export function saveSettings(s: ReaderSettings) { localStorage.setItem(KEY, JSON.stringify(s)); }

/** Cor do tema ativo (variável CSS) lida em tempo de execução, para usar dentro do iframe do EPUB. */
export const cssVar = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim();
