import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useTheme } from '@/app/ThemeProvider';
import { authService, type ProfilePatch } from './authService';
import type { Profile } from '@/types';

interface AuthCtx {
  profile: Profile | null;
  loading: boolean;
  isAdmin: boolean;
  mode: 'demo' | 'supabase';
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, name: string) => Promise<void>;
  signOut: () => Promise<void>;
  updateProfile: (patch: ProfilePatch) => Promise<void>;
  uploadAvatar: (file: File) => Promise<void>;
  removeAvatar: () => Promise<void>;
}
const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { theme, setTheme } = useTheme();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    authService.getSession()
      .then((p) => { if (p) { setProfile(p); setTheme(p.theme); } })
      .catch(() => setProfile(null))
      .finally(() => setLoading(false));
  }, [setTheme]);

  // Persiste o tema escolhido na conta (melhor esforço).
  useEffect(() => {
    if (profile && profile.theme !== theme) {
      authService.updateProfile(profile.id, { theme }).then(setProfile).catch(() => undefined);
    }
  }, [theme, profile]);

  const enter = useCallback((p: Profile) => { setProfile(p); setTheme(p.theme); }, [setTheme]);

  const value = useMemo<AuthCtx>(() => ({
    profile, loading, isAdmin: profile?.role === 'admin', mode: authService.mode,
    signIn: async (e, p) => enter(await authService.signIn(e, p)),
    signUp: async (e, p, n) => enter(await authService.signUp(e, p, n)),
    signOut: async () => { await authService.signOut(); setProfile(null); },
    updateProfile: async (patch) => { if (profile) setProfile(await authService.updateProfile(profile.id, patch)); },
    uploadAvatar: async (f) => { if (profile) setProfile(await authService.uploadAvatar(profile.id, f)); },
    removeAvatar: async () => { if (profile) setProfile(await authService.removeAvatar(profile.id)); },
  }), [profile, loading, enter]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useAuth fora do AuthProvider');
  return c;
}
