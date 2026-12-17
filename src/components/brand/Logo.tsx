interface LogoProps {
  size?: number;
  showName?: boolean;
  className?: string;
}

/** Livro aberto minimalista. Usa a cor de destaque do tema ativo. */
export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true"
      stroke="var(--accent-text)" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round">
      <path d="M32 18c-5-4-12-5-20-4v30c8-1 15 0 20 4 5-4 12-5 20-4V14c-8-1-15 0-20 4z" />
      <path d="M32 18v30" />
    </svg>
  );
}

export function Logo({ size = 28, showName = true, className = '' }: LogoProps) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <LogoMark size={size} />
      {showName && (
        <span className="font-serif text-xl font-semibold tracking-tight text-text">Lumos Reader</span>
      )}
    </span>
  );
}
