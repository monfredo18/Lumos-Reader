import { useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Logo } from '@/components/brand/Logo';
import { ThemeSwitcher } from '@/components/ui/ThemeSwitcher';
import { useAuth } from './AuthProvider';

const field = 'mt-1 min-h-[44px] w-full rounded-xl border border-border bg-surface px-3 text-text placeholder:text-muted';

export default function LoginPage() {
  const { profile, mode, signIn, signUp } = useAuth();
  const nav = useNavigate();
  const from = (useLocation().state as { from?: string } | null)?.from ?? '/biblioteca';
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (profile) return <Navigate to={from} replace />;

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (creating) await signUp(email, password, name); else await signIn(email, password);
      nav(from, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível entrar.');
    } finally { setBusy(false); }
  }

  return (
    <main className="mx-auto flex min-h-full max-w-md flex-col justify-center gap-6 p-6">
      <div className="flex items-center justify-between"><Logo /><ThemeSwitcher /></div>
      <form onSubmit={submit} className="card space-y-4 p-6" aria-labelledby="login-title">
        <h1 id="login-title" className="font-serif text-2xl font-semibold">{creating ? 'Criar conta' : 'Entrar'}</h1>
        {creating && (
          <label className="block text-sm">Nome
            <input className={field} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required />
          </label>
        )}
        <label className="block text-sm">E-mail
          <input className={field} type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
        </label>
        <label className="block text-sm">Senha
          <input className={field} type="password" value={password} onChange={(e) => setPassword(e.target.value)}
            autoComplete={creating ? 'new-password' : 'current-password'} minLength={6} required />
        </label>
        {error && <p role="alert" className="text-sm text-accent-text">{error}</p>}
        <button className="btn btn-primary w-full" disabled={busy}>{busy ? 'Aguarde…' : creating ? 'Criar conta' : 'Entrar'}</button>
        <button type="button" className="w-full text-sm text-accent-text underline" onClick={() => { setCreating(!creating); setError(''); }}>
          {creating ? 'Já tenho conta' : 'Criar uma conta de leitor'}
        </button>
      </form>
      {mode === 'demo' && (
        <p className="card p-4 text-sm text-muted">
          <strong className="text-text">Modo demo (sem Supabase).</strong> Admin: <code>admin@lumos.demo</code> / <code>admin123</code>.
          Leitor: <code>leitor@lumos.demo</code> / <code>leitor123</code>.
        </p>
      )}
    </main>
  );
}
