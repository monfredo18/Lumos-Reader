import { useState, type FormEvent } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BarChart3, BookOpen, BookPlus, ChevronsLeft, ChevronsRight, Library, Layers, PenLine, Search, User,
} from 'lucide-react';
import { Logo, LogoMark } from '@/components/brand/Logo';
import { Avatar } from '@/components/ui/Avatar';
import { ThemeSwitcher } from '@/components/ui/ThemeSwitcher';
import { useAuth } from '@/features/auth/AuthProvider';

const NAV = [
  { to: '/biblioteca', label: 'Minha Biblioteca', Icon: Library },
  { to: '/lendo', label: 'Lendo Agora', Icon: BookOpen },
  { to: '/notas', label: 'Notas e Grifos', Icon: PenLine },
  { to: '/colecoes', label: 'Coleções', Icon: Layers },
  { to: '/estatisticas', label: 'Estatísticas', Icon: BarChart3 },
];
const MOBILE_NAV = [
  { to: '/biblioteca', label: 'Biblioteca', Icon: Library },
  { to: '/lendo', label: 'Leitor', Icon: BookOpen },
  { to: '/notas', label: 'Anotações', Icon: PenLine },
  { to: '/perfil', label: 'Perfil', Icon: User },
];

const linkCls = ({ isActive }: { isActive: boolean }) =>
  `flex min-h-[44px] items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors ${
    isActive ? 'bg-accent-soft text-accent-text' : 'text-text hover:bg-surface-2'}`;

export default function AppShell() {
  const { profile, isAdmin } = useAuth();
  const nav = useNavigate();
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('lumos.sidebar') === '1');
  const [q, setQ] = useState('');

  function toggle() {
    setCollapsed((c) => { localStorage.setItem('lumos.sidebar', c ? '0' : '1'); return !c; });
  }
  function search(e: FormEvent) {
    e.preventDefault();
    nav(`/biblioteca${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ''}`);
  }
  if (!profile) return null;

  return (
    <div className="flex h-full">
      {/* Sidebar (tablet/desktop) */}
      <aside aria-label="Menu principal"
        className={`hidden shrink-0 flex-col gap-1 border-r border-border bg-surface p-3 md:flex ${collapsed ? 'w-[72px]' : 'w-64'}`}>
        <div className="mb-3 flex h-12 items-center px-2">{collapsed ? <LogoMark /> : <Logo />}</div>
        <nav className="flex flex-col gap-1">
          {NAV.map(({ to, label, Icon }) => (
            <NavLink key={to} to={to} className={linkCls} title={label}>
              <Icon size={20} className="shrink-0" />{!collapsed && label}
            </NavLink>
          ))}
          {isAdmin && (
            <NavLink to="/livros/novo" className={linkCls} title="Adicionar Livro">
              <BookPlus size={20} className="shrink-0" />{!collapsed && 'Adicionar Livro'}
            </NavLink>
          )}
        </nav>
        <button onClick={toggle} className="mt-auto flex min-h-[44px] items-center gap-3 rounded-xl px-3 text-sm text-muted hover:bg-surface-2"
          aria-label={collapsed ? 'Expandir menu' : 'Recolher menu'}>
          {collapsed ? <ChevronsRight size={20} /> : <><ChevronsLeft size={20} />Recolher</>}
        </button>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-3 border-b border-border bg-surface px-4 py-2">
          <span className="md:hidden"><Logo size={24} /></span>
          <form onSubmit={search} role="search" className="relative ml-auto hidden max-w-md flex-1 sm:block md:ml-0">
            <Search size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por título ou autor"
              aria-label="Buscar livros" className="min-h-[44px] w-full rounded-xl border border-border bg-bg pl-10 pr-3 text-sm" />
          </form>
          <div className="ml-auto flex items-center gap-3">
            <ThemeSwitcher />
            <NavLink to="/perfil" className="hidden items-center gap-2 rounded-xl p-1 pr-3 hover:bg-surface-2 md:flex" aria-label="Meu perfil">
              <Avatar name={profile.display_name} src={profile.avatar_url} />
              <span className="max-w-[140px] truncate text-sm font-medium">{profile.display_name}</span>
            </NavLink>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto p-4 pb-24 md:p-8 md:pb-8"><Outlet /></main>
      </div>

      {/* Navegação inferior (celular) */}
      <nav aria-label="Navegação" className="fixed inset-x-0 bottom-0 z-40 flex border-t border-border bg-surface md:hidden">
        {MOBILE_NAV.map(({ to, label, Icon }) => (
          <NavLink key={to} to={to}
            className={({ isActive }) => `flex min-h-[56px] flex-1 flex-col items-center justify-center gap-1 text-xs ${isActive ? 'text-accent-text' : 'text-muted'}`}>
            <Icon size={22} />{label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
