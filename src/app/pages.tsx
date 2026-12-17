import { useAuth } from '@/features/auth/AuthProvider';

function Stub({ title, text }: { title: string; text: string }) {
  return (
    <section className="mx-auto max-w-2xl">
      <h1 className="font-serif text-2xl font-semibold">{title}</h1>
      <p className="card mt-4 p-6 text-muted">{text}</p>
    </section>
  );
}

export function LibraryPage() {
  const { profile } = useAuth();
  return <Stub title={`Olá, ${profile?.display_name}`} text="Sua biblioteca aparecerá aqui. Esta tela é construída na Etapa 3." />;
}
export const ReadingNowPage = () => <Stub title="Lendo Agora" text="O leitor é construído na Etapa 4." />;
export const NotesPage = () => <Stub title="Notas e Grifos" text="Seus grifos e notas aparecerão aqui (Etapa 4)." />;
export const CollectionsPage = () => <Stub title="Coleções" text="As coleções são construídas na Etapa 3." />;
export const StatsPage = () => <Stub title="Estatísticas" text="As estatísticas são construídas na Etapa 3." />;
export const AddBookPage = () => <Stub title="Adicionar Livro" text="Upload de EPUB e PDF exclusivo para administradores (Etapa 3)." />;
