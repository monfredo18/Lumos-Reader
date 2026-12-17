import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from './AuthProvider';

export function RequireAuth() {
  const { profile, loading } = useAuth();
  const loc = useLocation();
  if (loading) return <p className="p-8 text-muted" role="status">Carregando…</p>;
  if (!profile) return <Navigate to="/login" replace state={{ from: loc.pathname }} />;
  return <Outlet />;
}

/** Rotas exclusivas de admin. Leitores são redirecionados para a biblioteca. */
export function RequireAdmin() {
  const { isAdmin } = useAuth();
  return isAdmin ? <Outlet /> : <Navigate to="/biblioteca" replace />;
}
