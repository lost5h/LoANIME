-- Public member profile visibility. Only explicitly selected public columns are exposed by the client.
alter table public.profiles enable row level security;
drop policy if exists "Public can view member profile" on public.profiles;
create policy "Public can view member profile"
on public.profiles for select to anon, authenticated
using (true);
revoke select on public.profiles from anon, authenticated;
grant select (id, display_name, bio, avatar_url, created_at) on public.profiles to anon;
grant select (id, display_name, bio, avatar_url, created_at, role) on public.profiles to authenticated;

-- Public member profiles: expose member library entries and public progress rows.
-- No emails, authentication tokens, or private account fields are exposed.
alter table public.user_library enable row level security;
drop policy if exists "Public can view member libraries" on public.user_library;
create policy "Public can view member libraries"
on public.user_library for select to anon, authenticated
using (true);
grant select on public.user_library to anon, authenticated;

alter table public.work_progress enable row level security;
drop policy if exists "Public can view member progress" on public.work_progress;
create policy "Public can view member progress"
on public.work_progress for select to anon, authenticated
using (true);
grant select on public.work_progress to anon, authenticated;

notify pgrst, 'reload schema';
