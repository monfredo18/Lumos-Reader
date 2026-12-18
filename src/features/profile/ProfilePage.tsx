import { useRef, useState, type FormEvent } from 'react';
import { Camera, LogOut, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Avatar } from '@/components/ui/Avatar';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/features/auth/AuthProvider';
import { AVATAR_TYPES, validateAvatar, validateDisplayName } from './avatar';

export default function ProfilePage() {
  const { profile, isAdmin, updateProfile, uploadAvatar, removeAvatar, signOut } = useAuth();
  const { notify } = useToast();
  const nav = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(profile?.display_name ?? '');
  const [busy, setBusy] = useState(false);
  if (!profile) return null;

  async function run(fn: () => Promise<void>, ok: string) {
    setBusy(true);
    try { await fn(); notify(ok); } catch (e) { notify(e instanceof Error ? e.message : 'Algo deu errado.', 'error'); }
    finally { setBusy(false); }
  }

  function saveName(e: FormEvent) {
    e.preventDefault();
    const err = validateDisplayName(name);
    if (err) return notify(err, 'error');
    void run(() => updateProfile({ display_name: name }), 'Nome atualizado.');
  }

  function pick(file: File | undefined) {
    if (fileRef.current) fileRef.current.value = '';
    if (!file) return;
    const err = validateAvatar(file);
    if (err) return notify(err, 'error');
    void run(() => uploadAvatar(file), 'Foto atualizada.');
  }

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <h1 className="font-serif text-2xl font-semibold">Perfil</h1>
      <section className="card flex flex-col items-center gap-4 p-6 sm:flex-row">
        <Avatar name={profile.display_name} src={profile.avatar_url} size={96} />
        <div className="flex flex-wrap justify-center gap-2">
          <input ref={fileRef} type="file" hidden accept={AVATAR_TYPES.join(',')} onChange={(e) => pick(e.target.files?.[0])} />
          <button className="btn btn-primary" disabled={busy} onClick={() => fileRef.current?.click()}>
            <Camera size={18} /> {profile.avatar_url ? 'Trocar foto' : 'Enviar foto'}
          </button>
          {profile.avatar_url && (
            <button className="btn btn-ghost" disabled={busy} onClick={() => void run(removeAvatar, 'Foto removida.')}>
              <Trash2 size={18} /> Remover
            </button>
          )}
          <p className="w-full text-center text-xs text-muted sm:text-left">JPG, PNG ou WebP, até 2 MB.</p>
        </div>
      </section>
      <form onSubmit={saveName} className="card space-y-3 p-6">
        <label className="block text-sm font-medium">Nome de exibição
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60}
            className="mt-1 min-h-[44px] w-full rounded-xl border border-border bg-surface px-3 font-normal" />
        </label>
        <div className="flex items-center justify-between gap-3">
          <span className="rounded-full bg-accent-soft px-3 py-1 text-xs font-medium text-accent-text">
            {isAdmin ? 'Administrador' : 'Leitor'}
          </span>
          <button className="btn btn-primary" disabled={busy || name.trim() === profile.display_name}>Salvar nome</button>
        </div>
      </form>
      <button className="btn btn-ghost w-full" onClick={() => void signOut().then(() => nav('/login'))}>
        <LogOut size={18} /> Sair
      </button>
      <p className="text-center text-xs text-muted">Versão do app: build de {new Date(__BUILD_TIME__).toLocaleString('pt-BR')}</p>
    </div>
  );
}
