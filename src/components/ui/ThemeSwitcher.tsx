import { BookOpen, Moon, Sun } from 'lucide-react';
import { useTheme } from '@/app/ThemeProvider';
import type { ThemeName } from '@/types';
import { Indicator, useSlidingIndicator } from './SlidingIndicator';

const OPTIONS: { id: ThemeName; label: string; Icon: typeof Sun }[] = [
  { id: 'claro', label: 'Tema claro', Icon: Sun },
  { id: 'escuro', label: 'Tema escuro', Icon: Moon },
  { id: 'kindle', label: 'Tema Kindle', Icon: BookOpen },
];

export function ThemeSwitcher() {
  const { theme, setTheme } = useTheme();
  const { ref, box, animate } = useSlidingIndicator<HTMLDivElement>([theme]);
  return (
    <div ref={ref} role="radiogroup" aria-label="Tema" className="relative inline-flex rounded-xl border border-border bg-surface p-1">
      <Indicator box={box} animate={animate} className="rounded-lg bg-accent-btn" />
      {OPTIONS.map(({ id, label, Icon }) => (
        <button key={id} role="radio" aria-checked={theme === id} aria-label={label} title={label}
          onClick={() => setTheme(id)}
          className={`relative z-10 flex h-9 w-9 items-center justify-center rounded-lg transition-colors duration-300 ${
            theme === id ? 'text-accent-contrast' : 'text-muted hover:text-text'}`}>
          <Icon size={18} />
        </button>
      ))}
    </div>
  );
}
