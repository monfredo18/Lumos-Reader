import { useState } from 'react';
import { Copy, Highlighter, StickyNote, X } from 'lucide-react';
import type { SelectionInfo } from './types';

interface Props {
  sel: SelectionInfo;
  onHighlight: (color: 1 | 2 | 3 | 4, note?: string) => void;
  onCopy: () => void;
  onClose: () => void;
}

/** Menu flutuante ao selecionar texto: grifar (4 cores do tema), anotar e copiar. */
export function SelectionMenu({ sel, onHighlight, onCopy, onClose }: Props) {
  const [noting, setNoting] = useState(false);
  const [note, setNote] = useState('');
  const left = Math.min(Math.max(sel.x, 160), window.innerWidth - 160);
  const top = sel.y > 120 ? sel.y - 8 : sel.y + 48;
  return (
    <div role="dialog" aria-label="Ações para o texto selecionado" className="card fixed z-50 w-[19rem] -translate-x-1/2 -translate-y-full p-2"
      style={{ left, top }}>
      {noting ? (
        <div className="space-y-2 p-1">
          <textarea autoFocus value={note} onChange={(e) => setNote(e.target.value)} rows={3} placeholder="Escreva sua nota"
            aria-label="Nota" className="w-full rounded-lg border border-border bg-bg p-2 text-sm" />
          <div className="flex justify-end gap-2">
            <button className="btn btn-ghost min-h-[40px]" onClick={() => setNoting(false)}>Voltar</button>
            <button className="btn btn-primary min-h-[40px]" onClick={() => onHighlight(1, note.trim())}>Salvar nota</button>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-1">
          {([1, 2, 3, 4] as const).map((c) => (
            <button key={c} aria-label={`Grifar com a cor ${c}`} onClick={() => onHighlight(c)}
              className="flex h-11 w-11 items-center justify-center rounded-lg hover:bg-surface-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full border border-border" style={{ background: `var(--hl-${c})` }}>
                <Highlighter size={12} />
              </span>
            </button>
          ))}
          <button aria-label="Adicionar nota" onClick={() => setNoting(true)} className="flex h-11 w-11 items-center justify-center rounded-lg hover:bg-surface-2"><StickyNote size={18} /></button>
          <button aria-label="Copiar trecho" onClick={onCopy} className="flex h-11 w-11 items-center justify-center rounded-lg hover:bg-surface-2"><Copy size={18} /></button>
          <button aria-label="Fechar" onClick={onClose} className="flex h-11 w-11 items-center justify-center rounded-lg text-muted hover:bg-surface-2"><X size={18} /></button>
        </div>
      )}
    </div>
  );
}
