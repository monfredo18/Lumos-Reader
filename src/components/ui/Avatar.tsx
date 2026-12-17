import { initials } from '@/features/profile/avatar';

interface AvatarProps { name: string; src: string | null; size?: number }

/** Foto circular (object-cover) ou iniciais do nome quando não há foto. */
export function Avatar({ name, src, size = 36 }: AvatarProps) {
  const style = { width: size, height: size, fontSize: size * 0.38 };
  return src ? (
    <img src={src} alt="" style={style} className="shrink-0 rounded-full object-cover" />
  ) : (
    <span aria-hidden="true" style={style}
      className="inline-flex shrink-0 items-center justify-center rounded-full bg-accent-soft font-semibold text-accent-text">
      {initials(name)}
    </span>
  );
}
