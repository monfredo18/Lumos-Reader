import { BookOpen, Moon, Sun } from 'lucide-react';
import { useTheme } from '@/app/ThemeProvider';
import type { ThemeName } from '@/types';

const OPTIONS: { id: ThemeName; label: string; Icon: typeof Sun }[] = [
  { id: 'claro', label: 'Tema claro', Icon: Sun },
  { id: 'escuro', label: 'Tema escuro', Icon: Moon },
  { id: 'kindle', label: 'Tema Kindle', Icon: BookOpen },
];

export function ThemeSwitcher() {
  const { theme, setTheme } = useTheme();
  return (
    <div role="radiogroup" aria-label="Tema" className="inline-flex rounded-xl border border-border bg-surface p-1">
      {OPTIONS.map(({ id, label, Icon }) => (
        <button key={id} role="radio" aria-checked={theme === id} aria-label={label} title={label}
          onClick={() => setTheme(id)}
          className={`flex h-9 w-9 items-center justify-center rounded-lg transition-colors ${
            theme === id ? 'bg-accent-btn text-accent-contrast' : 'text-muted hover:bg-surface-2'}`}>
          <Icon size={18} />
        </button>
      ))}
    </div>
  );
}
