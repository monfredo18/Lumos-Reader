interface Props { marked: boolean; onClick: () => void; className?: string }

/** Bolinha marcadora: vazia = página não marcada; preenchida (cor de destaque) = marcador único do livro. */
export function BookmarkDot({ marked, onClick, className = '' }: Props) {
  return (
    <button type="button" onClick={onClick} aria-pressed={marked}
      aria-label={marked ? 'Desmarcar esta página' : 'Marcar esta página'}
      title={marked ? 'Página marcada (toque para desmarcar)' : 'Marcar esta página'}
      className={`group flex h-11 w-11 items-center justify-center ${className}`}>
      <span className="block h-5 w-5 rounded-full border-2 transition-colors"
        style={{
          borderColor: marked ? 'var(--accent-edge)' : 'var(--text-muted)',
          background: marked ? 'var(--accent-fill)' : 'transparent',
          boxShadow: marked ? '0 0 0 3px var(--accent-soft)' : undefined,
        }} />
    </button>
  );
}
