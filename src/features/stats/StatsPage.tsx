import { BookCheck, Clock, Flame, Percent } from 'lucide-react';
import { formatDuration } from '@/features/library/format';
import { useLibrary } from '@/features/library/LibraryProvider';

export default function StatsPage() {
  const { books, states, summary } = useLibrary();
  const done = books.filter((b) => states.get(b.id)?.status === 'concluido').length;
  const overall = books.length ? books.reduce((s, b) => s + (states.get(b.id)?.progress_percent ?? 0), 0) / books.length : 0;
  const items = [
    { Icon: Clock, label: 'Tempo total lido', value: formatDuration(summary.totalSeconds) },
    { Icon: Clock, label: 'Lido hoje', value: formatDuration(summary.todaySeconds) },
    { Icon: Flame, label: 'Dias seguidos', value: String(summary.streak) },
    { Icon: BookCheck, label: 'Livros concluídos', value: `${done} de ${books.length}` },
    { Icon: Percent, label: 'Progresso geral', value: `${Math.round(overall)}%` },
  ];
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="font-serif text-2xl font-semibold">Estatísticas</h1>
      <div className="grid gap-3 sm:grid-cols-2">
        {items.map(({ Icon, label, value }) => (
          <div key={label} className="card flex items-center gap-4 p-5">
            <Icon className="text-accent-text" />
            <div><p className="text-xl font-semibold">{value}</p><p className="text-sm text-muted">{label}</p></div>
          </div>
        ))}
      </div>
      <div className="card p-5">
        <p className="mb-2 text-sm font-medium">Progresso geral</p>
        <div className="h-3 overflow-hidden rounded-full bg-track" role="progressbar" aria-valuenow={Math.round(overall)} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full bg-accent-fill" style={{ width: `${overall}%` }} />
        </div>
      </div>
    </div>
  );
}
