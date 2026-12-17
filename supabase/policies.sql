-- Lumos Reader: RLS e Storage. Execute depois de schema.sql.

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

alter table public.profiles enable row level security;
alter table public.books enable row level security;
alter table public.reading_state enable row level security;
alter table public.highlights enable row level security;
alter table public.collections enable row level security;
alter table public.collection_books enable row level security;

-- profiles: cada um lê e edita o próprio perfil (o papel é protegido por trigger).
create policy "profiles_select_own" on public.profiles for select using (id = auth.uid());
create policy "profiles_update_own" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());

-- books: qualquer usuário logado lê; SOMENTE admin escreve.
create policy "books_select" on public.books for select to authenticated using (true);
create policy "books_insert_admin" on public.books for insert to authenticated with check (public.is_admin());
create policy "books_update_admin" on public.books for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "books_delete_admin" on public.books for delete to authenticated using (public.is_admin());

-- reading_state, highlights, collections: sempre escopados ao dono.
create policy "reading_state_own" on public.reading_state for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "highlights_own" on public.highlights for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "collections_own" on public.collections for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "collection_books_own" on public.collection_books for all to authenticated
  using (exists (select 1 from public.collections c where c.id = collection_id and c.user_id = auth.uid()))
  with check (exists (select 1 from public.collections c where c.id = collection_id and c.user_id = auth.uid()));

-- Storage
insert into storage.buckets (id, name, public) values
  ('avatars', 'avatars', true),
  ('covers', 'covers', true),
  ('books', 'books', false)
on conflict (id) do nothing;

-- avatars: leitura pública; cada usuário escreve apenas na própria pasta (<uid>/arquivo).
create policy "avatars_read" on storage.objects for select using (bucket_id = 'avatars');
create policy "avatars_write_own" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatars_update_own" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatars_delete_own" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

-- covers: leitura pública; escrita somente admin.
create policy "covers_read" on storage.objects for select using (bucket_id = 'covers');
create policy "covers_write_admin" on storage.objects for insert to authenticated
  with check (bucket_id = 'covers' and public.is_admin());
create policy "covers_update_admin" on storage.objects for update to authenticated
  using (bucket_id = 'covers' and public.is_admin());
create policy "covers_delete_admin" on storage.objects for delete to authenticated
  using (bucket_id = 'covers' and public.is_admin());

-- books (arquivos): leitura para logados; escrita somente admin.
create policy "books_files_read" on storage.objects for select to authenticated using (bucket_id = 'books');
create policy "books_files_write_admin" on storage.objects for insert to authenticated
  with check (bucket_id = 'books' and public.is_admin());
create policy "books_files_update_admin" on storage.objects for update to authenticated
  using (bucket_id = 'books' and public.is_admin());
create policy "books_files_delete_admin" on storage.objects for delete to authenticated
  using (bucket_id = 'books' and public.is_admin());
