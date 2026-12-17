import ePub from 'epubjs';
import * as pdfjs from 'pdfjs-dist';
import workerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type { FileType } from '@/types';

pdfjs.GlobalWorkerOptions.workerSrc = workerSrc;

export const MAX_BOOK_BYTES = 100 * 1024 * 1024;

export interface BookMeta { title: string; author: string; totalPages: number | null; cover: Blob | null }

export function detectType(file: File): FileType | null {
  const n = file.name.toLowerCase();
  if (n.endsWith('.epub')) return 'epub';
  if (n.endsWith('.pdf')) return 'pdf';
  return null;
}

const stripExt = (n: string) => n.replace(/\.(epub|pdf)$/i, '').replace(/[_-]+/g, ' ').trim();

async function canvasToBlob(c: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((r) => c.toBlob(r, 'image/jpeg', 0.85));
}

/** Lê título, autor, nº de páginas (PDF) e capa do arquivo. Falhas viram valores vazios. */
export async function readBookMeta(file: File, type: FileType): Promise<BookMeta> {
  const fallback: BookMeta = { title: stripExt(file.name), author: '', totalPages: null, cover: null };
  try {
    const buf = await file.arrayBuffer();
    if (type === 'epub') {
      const book = ePub(buf);
      const md = await book.loaded.metadata;
      let cover: Blob | null = null;
      try {
        const url = await book.coverUrl();
        if (url) cover = await (await fetch(url)).blob();
      } catch { /* sem capa */ }
      return { title: md.title?.trim() || fallback.title, author: md.creator?.trim() || '', totalPages: null, cover };
    }
    const pdf = await pdfjs.getDocument({ data: buf }).promise;
    const info = (await pdf.getMetadata().catch(() => null))?.info as { Title?: string; Author?: string } | undefined;
    const page = await pdf.getPage(1);
    const vp = page.getViewport({ scale: 400 / page.getViewport({ scale: 1 }).width });
    const canvas = document.createElement('canvas');
    canvas.width = vp.width; canvas.height = vp.height;
    await page.render({ canvasContext: canvas.getContext('2d')!, viewport: vp }).promise;
    const meta = { title: info?.Title?.trim() || fallback.title, author: info?.Author?.trim() || '', totalPages: pdf.numPages, cover: await canvasToBlob(canvas) };
    await pdf.destroy();
    return meta;
  } catch {
    return fallback;
  }
}

/** Reduz uma imagem de capa para no máx. 400px de largura (JPEG). */
export async function normalizeCover(blob: Blob): Promise<Blob> {
  const bmp = await createImageBitmap(blob);
  const scale = Math.min(1, 400 / bmp.width);
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  return (await canvasToBlob(c)) ?? blob;
}
