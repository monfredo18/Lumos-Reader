import { supabase } from '@/lib/supabase';
import { resizeToDataUrl, validateAvatar, validateDisplayName } from '@/features/profile/avatar';
import type { Profile, ThemeName } from '@/types';

export interface ProfilePatch { display_name?: string; theme?: ThemeName }

export interface AuthService {
  mode: 'demo' | 'supabase';
  getSession(): Promise<Profile | null>;
  signIn(email: string, password: string): Promise<Profile>;
  signUp(email: string, password: string, displayName: string): Promise<Profile>;
  signOut(): Promise<void>;
  /** Nunca aceita `role`: o papel só muda no banco (SQL Editor / service role). */
  updateProfile(id: string, patch: ProfilePatch): Promise<Profile>;
  uploadAvatar(id: string, file: File): Promise<Profile>;
  removeAvatar(id: string): Promise<Profile>;
}

/* ------------------------------ Modo demo (local) ------------------------------ */
// Apenas para testar sem backend. Senhas em texto puro no localStorage: NÃO usar em produção.

interface DemoUser { id: string; email: string; password: string; profile: Profile }
const USERS_KEY = 'lumos.demo.users';
const SESSION_KEY = 'lumos.demo.session';

function seedUsers(): DemoUser[] {
  const now = new Date().toISOString();
  const mk = (id: string, email: string, password: string, display_name: string, role: Profile['role']): DemoUser => ({
    id, email, password, profile: { id, display_name, avatar_url: null, role, theme: 'claro', updated_at: now },
  });
  return [
    mk('demo-admin', 'admin@lumos.demo', 'admin123', 'Administrador', 'admin'),
    mk('demo-leitor', 'leitor@lumos.demo', 'leitor123', 'Leitor', 'leitor'),
  ];
}

function loadUsers(): DemoUser[] {
  const raw = localStorage.getItem(USERS_KEY);
  if (raw) {
    try { return JSON.parse(raw) as DemoUser[]; } catch { /* recria abaixo */ }
  }
  const seeded = seedUsers();
  localStorage.setItem(USERS_KEY, JSON.stringify(seeded));
  return seeded;
}
const saveUsers = (u: DemoUser[]) => localStorage.setItem(USERS_KEY, JSON.stringify(u));

function patchDemo(id: string, fn: (p: Profile) => Profile): Profile {
  const users = loadUsers();
  const u = users.find((x) => x.id === id);
  if (!u) throw new Error('Usuário não encontrado.');
  u.profile = { ...fn(u.profile), role: u.profile.role, updated_at: new Date().toISOString() };
  saveUsers(users);
  return u.profile;
}

export const demoAuth: AuthService = {
  mode: 'demo',
  async getSession() {
    const id = localStorage.getItem(SESSION_KEY);
    return loadUsers().find((u) => u.id === id)?.profile ?? null;
  },
  async signIn(email, password) {
    const u = loadUsers().find((x) => x.email === email.trim().toLowerCase());
    if (!u || u.password !== password) throw new Error('E-mail ou senha incorretos.');
    localStorage.setItem(SESSION_KEY, u.id);
    return u.profile;
  },
  async signUp(email, password, displayName) {
    const nameErr = validateDisplayName(displayName);
    if (nameErr) throw new Error(nameErr);
    if (password.length < 6) throw new Error('A senha precisa ter ao menos 6 caracteres.');
    const users = loadUsers();
    const e = email.trim().toLowerCase();
    if (users.some((u) => u.email === e)) throw new Error('Este e-mail já está cadastrado.');
    const id = crypto.randomUUID();
    const profile: Profile = {
      id, display_name: displayName.trim(), avatar_url: null, role: 'leitor', theme: 'claro',
      updated_at: new Date().toISOString(),
    };
    users.push({ id, email: e, password, profile });
    saveUsers(users);
    localStorage.setItem(SESSION_KEY, id);
    return profile;
  },
  async signOut() { localStorage.removeItem(SESSION_KEY); },
  async updateProfile(id, patch) {
    if (patch.display_name !== undefined) {
      const err = validateDisplayName(patch.display_name);
      if (err) throw new Error(err);
    }
    return patchDemo(id, (p) => ({
      ...p,
      display_name: patch.display_name !== undefined ? patch.display_name.trim() : p.display_name,
      theme: patch.theme ?? p.theme,
    }));
  },
  async uploadAvatar(id, file) {
    const err = validateAvatar(file);
    if (err) throw new Error(err);
    const url = await resizeToDataUrl(file);
    return patchDemo(id, (p) => ({ ...p, avatar_url: url }));
  },
  async removeAvatar(id) { return patchDemo(id, (p) => ({ ...p, avatar_url: null })); },
};

/* ------------------------------ Modo Supabase ------------------------------ */

async function fetchProfile(id: string): Promise<Profile> {
  if (!supabase) throw new Error('Supabase não configurado.');
  // O perfil é criado por trigger; tenta algumas vezes logo após o cadastro.
  for (let i = 0; i < 5; i++) {
    const { data, error } = await supabase.from('profiles').select('*').eq('id', id).maybeSingle();
    if (error) throw new Error(error.message);
    if (data) return data as Profile;
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error('Perfil não encontrado.');
}

async function updateRow(id: string, patch: Record<string, unknown>): Promise<Profile> {
  if (!supabase) throw new Error('Supabase não configurado.');
  // `role` nunca é enviado; além disso o trigger do banco bloqueia mudanças de papel.
  const { data, error } = await supabase.from('profiles').update(patch).eq('id', id).select('*').single();
  if (error) throw new Error(error.message);
  return data as Profile;
}

async function clearAvatarFiles(id: string) {
  if (!supabase) return;
  const { data } = await supabase.storage.from('avatars').list(id);
  if (data?.length) await supabase.storage.from('avatars').remove(data.map((f) => `${id}/${f.name}`));
}

const sbAuth: AuthService = {
  mode: 'supabase',
  async getSession() {
    if (!supabase) return null;
    const { data } = await supabase.auth.getSession();
    return data.session ? fetchProfile(data.session.user.id) : null;
  },
  async signIn(email, password) {
    if (!supabase) throw new Error('Supabase não configurado.');
    const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) throw new Error('E-mail ou senha incorretos.');
    return fetchProfile(data.user.id);
  },
  async signUp(email, password, displayName) {
    if (!supabase) throw new Error('Supabase não configurado.');
    const nameErr = validateDisplayName(displayName);
    if (nameErr) throw new Error(nameErr);
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(), password, options: { data: { display_name: displayName.trim() } },
    });
    if (error) throw new Error(error.message);
    if (!data.session || !data.user) throw new Error('Cadastro criado. Confirme seu e-mail e faça login.');
    return fetchProfile(data.user.id);
  },
  async signOut() { await supabase?.auth.signOut(); },
  updateProfile(id, patch) {
    if (patch.display_name !== undefined) {
      const err = validateDisplayName(patch.display_name);
      if (err) return Promise.reject(new Error(err));
    }
    const row: Record<string, unknown> = {};
    if (patch.display_name !== undefined) row.display_name = patch.display_name.trim();
    if (patch.theme) row.theme = patch.theme;
    return updateRow(id, row);
  },
  async uploadAvatar(id, file) {
    if (!supabase) throw new Error('Supabase não configurado.');
    const err = validateAvatar(file);
    if (err) throw new Error(err);
    const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
    const path = `${id}/avatar-${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from('avatars').upload(path, file, { contentType: file.type });
    if (error) throw new Error(error.message);
    const { data } = supabase.storage.from('avatars').getPublicUrl(path);
    const profile = await updateRow(id, { avatar_url: data.publicUrl });
    // Remove fotos antigas, mantendo só a nova.
    const { data: files } = await supabase.storage.from('avatars').list(id);
    const old = (files ?? []).filter((f) => `${id}/${f.name}` !== path).map((f) => `${id}/${f.name}`);
    if (old.length) await supabase.storage.from('avatars').remove(old);
    return profile;
  },
  async removeAvatar(id) {
    await clearAvatarFiles(id);
    return updateRow(id, { avatar_url: null });
  },
};

export const authService: AuthService = supabase ? sbAuth : demoAuth;
