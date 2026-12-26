-- Public member profiles: expose only saved work IDs and public progress rows.
-- No emails, authentication tokens, or private account fields are exposed.
alter table public.user_library enable row level security;
drop policy if exists "Public can view member libraries" on public.user_library;
create policy "Public can view member libraries"
on public.user_library for select to anon, authenticated
using (status = 'saved');
grant select on public.user_library to anon, authenticated;

alter table public.work_progress enable row level security;
drop policy if exists "Public can view member progress" on public.work_progress;
create policy "Public can view member progress"
on public.work_progress for select to anon, authenticated
using (true);
grant select on public.work_progress to anon, authenticated;

notify pgrst, 'reload schema';
