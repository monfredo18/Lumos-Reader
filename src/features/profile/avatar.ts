export const AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const AVATAR_MAX_BYTES = 2 * 1024 * 1024;

/** Retorna uma mensagem de erro em português, ou null se o arquivo é válido. */
export function validateAvatar(file: File): string | null {
  if (!(AVATAR_TYPES as readonly string[]).includes(file.type)) return 'Use uma imagem JPG, PNG ou WebP.';
  if (file.size > AVATAR_MAX_BYTES) return 'A imagem deve ter no máximo 2 MB.';
  return null;
}

export function validateDisplayName(name: string): string | null {
  const n = name.trim();
  if (n.length < 2) return 'O nome precisa ter ao menos 2 caracteres.';
  if (n.length > 60) return 'O nome pode ter no máximo 60 caracteres.';
  return null;
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  const first = parts[0][0];
  const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
  return (first + last).toUpperCase();
}

/** Recorta para quadrado e reduz para 256px (usado no modo demo, onde a foto fica em data URL). */
export async function resizeToDataUrl(file: File, size = 256): Promise<string> {
  const bmp = await createImageBitmap(file);
  const side = Math.min(bmp.width, bmp.height);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Não foi possível processar a imagem.');
  ctx.drawImage(bmp, (bmp.width - side) / 2, (bmp.height - side) / 2, side, side, 0, 0, size, size);
  bmp.close();
  return canvas.toDataURL('image/jpeg', 0.85);
}
