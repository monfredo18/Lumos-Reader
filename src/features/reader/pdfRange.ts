/** Intervalo de grifo em PDF: "pdf:<página>" ou "pdf:<página>:x,y,w,h;x,y,w,h" (retângulos de 0 a 1 da página). */
export interface PdfRect { x: number; y: number; w: number; h: number }

export const isPdfRange = (r: string) => r.startsWith('pdf:');

export function parsePdfRange(r: string): { page: number; rects: PdfRect[] } {
  const [, page, rects] = r.split(':');
  return {
    page: parseInt(page, 10) || 1,
    rects: (rects ?? '').split(';').filter(Boolean).map((s) => {
      const [x, y, w, h] = s.split(',').map(Number);
      return { x, y, w, h };
    }),
  };
}

export const buildPdfRange = (page: number, rects: PdfRect[]) =>
  `pdf:${page}:${rects.map((r) => [r.x, r.y, r.w, r.h].map((n) => n.toFixed(4)).join(',')).join(';')}`;

/** Alvo de navegação ("Ir ao trecho"): número da página no PDF, ou o próprio CFI no EPUB. */
export const jumpTarget = (r: string) => (isPdfRange(r) ? String(parsePdfRange(r).page) : r);
