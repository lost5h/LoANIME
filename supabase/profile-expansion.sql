-- LOANIME profile expansion: cover image, favorites and public visibility controls.
alter table public.profiles
  add column if not exists cover_url text not null default '',
  add column if not exists favorite_work_ids text[] not null default '{}',
  add column if not exists library_public boolean not null default true,
  add column if not exists progress_public boolean not null default true;

-- Public profile fields only; never expose email or authentication metadata.
revoke select on public.profiles from anon, authenticated;
grant select (id, display_name, bio, avatar_url, cover_url, favorite_work_ids, library_public, progress_public, created_at) on public.profiles to anon;
grant select (id, display_name, bio, avatar_url, cover_url, favorite_work_ids, library_public, progress_public, role, created_at) on public.profiles to authenticated;
grant update (display_name, bio, avatar_url, cover_url, favorite_work_ids, library_public, progress_public, updated_at) on public.profiles to authenticated;

notify pgrst, 'reload schema';
