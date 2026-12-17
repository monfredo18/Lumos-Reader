import { Logo } from '@/components/brand/Logo';
import { ThemeSwitcher } from '@/components/ui/ThemeSwitcher';

/** Placeholder da Etapa 1: mostra o design system. As telas reais entram nas próximas etapas. */
export default function App() {
  return (
    <main className="mx-auto max-w-3xl p-6">
      <header className="flex items-center justify-between">
        <Logo />
        <ThemeSwitcher />
      </header>
      <section className="card mt-8 p-6">
        <h1 className="font-serif text-2xl font-semibold">Design system</h1>
        <p className="mt-2 text-muted">Alterne entre os temas Claro, Escuro e Kindle no seletor acima.</p>
        <div className="mt-4 flex gap-3">
          <button className="btn btn-primary">Continuar leitura</button>
          <button className="btn btn-ghost">Secundário</button>
        </div>
      </section>
    </main>
  );
}
