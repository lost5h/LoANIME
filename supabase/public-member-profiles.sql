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

-- Ensure signed-in members can manage their own library rows.
drop policy if exists "Users can add to their own library" on public.user_library;
create policy "Users can add to their own library"
on public.user_library for insert to authenticated
with check (auth.uid() = user_id);

drop policy if exists "Users can update their own library" on public.user_library;
create policy "Users can update their own library"
on public.user_library for update to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "Users can delete from their own library" on public.user_library;
create policy "Users can delete from their own library"
on public.user_library for delete to authenticated
using (auth.uid() = user_id);

grant select, insert, update, delete on public.user_library to authenticated;
grant select on public.user_library to anon;



alter table public.work_progress enable row level security;
drop policy if exists "Public can view member progress" on public.work_progress;
create policy "Public can view member progress"
on public.work_progress for select to anon, authenticated
using (true);
grant select on public.work_progress to anon, authenticated;

notify pgrst, 'reload schema';
