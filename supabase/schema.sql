-- Lumos Reader: esquema do banco (Supabase / PostgreSQL).
-- Execute este arquivo e depois policies.sql no SQL Editor do Supabase.

create extension if not exists "pgcrypto";

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Leitor',
  avatar_url text,
  role text not null default 'leitor' check (role in ('admin', 'leitor')),
  theme text not null default 'claro' check (theme in ('claro', 'escuro', 'kindle')),
  updated_at timestamptz not null default now()
);

create table if not exists public.books (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  author text not null default '',
  cover_url text,
  file_url text not null,
  file_type text not null check (file_type in ('epub', 'pdf')),
  total_pages int,
  category text,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);

-- Marcador único: uma linha por (usuário, livro) e UMA única posição marcada.
create table if not exists public.reading_state (
  user_id uuid not null references public.profiles(id) on delete cascade,
  book_id uuid not null references public.books(id) on delete cascade,
  bookmark_position text,            -- CFI (EPUB) ou número da página (PDF)
  bookmark_label text,
  progress_percent numeric(5,2) not null default 0 check (progress_percent between 0 and 100),
  is_favorite boolean not null default false,
  status text not null default 'nao_iniciado' check (status in ('nao_iniciado', 'lendo', 'concluido')),
  last_read_at timestamptz not null default now(),
  primary key (user_id, book_id)
);

create table if not exists public.highlights (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  book_id uuid not null references public.books(id) on delete cascade,
  chapter text,
  cfi_range text not null,
  text text not null,
  note text,
  color smallint not null default 1 check (color between 1 and 4),
  tags text[] not null default '{}',
  created_at timestamptz not null default now()
);
create index if not exists highlights_user_book_idx on public.highlights (user_id, book_id);

create table if not exists public.collections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.collection_books (
  collection_id uuid not null references public.collections(id) on delete cascade,
  book_id uuid not null references public.books(id) on delete cascade,
  primary key (collection_id, book_id)
);

-- Cria o perfil automaticamente (sempre como 'leitor') quando um usuário se cadastra.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(nullif(new.raw_user_meta_data->>'display_name', ''), split_part(new.email, '@', 1)));
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Impede que o próprio usuário altere o papel (promover a si mesmo a admin).
-- Mudanças de papel só valem via SQL Editor / service role (auth.uid() nulo).
create or replace function public.protect_profile_role() returns trigger
language plpgsql as $$
begin
  if new.role is distinct from old.role and auth.uid() is not null then
    raise exception 'Alterar o papel do usuário não é permitido.';
  end if;
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists protect_role on public.profiles;
create trigger protect_role before update on public.profiles
  for each row execute function public.protect_profile_role();
