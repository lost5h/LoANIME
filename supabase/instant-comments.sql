-- LOANIME: publish member comments immediately; admins retain hide/delete controls.
-- Safe to run after the earlier community/comment setup migrations.

alter table public.work_comments
  alter column status set default 'visible';

update public.work_comments
set status = 'visible', updated_at = now()
where status = 'pending';

drop policy if exists "Members submit comments" on public.work_comments;
drop policy if exists "Members publish comments" on public.work_comments;
create policy "Members publish comments"
on public.work_comments for insert to authenticated
with check (auth.uid() = user_id and status = 'visible');

drop policy if exists "Members edit pending comments" on public.work_comments;
drop policy if exists "Members edit own comments" on public.work_comments;

drop policy if exists "Public read approved comments" on public.work_comments;
drop policy if exists "Public read visible comments" on public.work_comments;
create policy "Public read visible comments"
on public.work_comments for select to anon, authenticated
using (
  status = 'visible'
  or user_id = auth.uid()
  or exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin'
  )
);

drop policy if exists "Admins moderate comments" on public.work_comments;
create policy "Admins moderate comments"
on public.work_comments for update to authenticated
using (exists (
  select 1 from public.profiles p
  where p.id = auth.uid() and p.role = 'admin'
))
with check (exists (
  select 1 from public.profiles p
  where p.id = auth.uid() and p.role = 'admin'
));

drop policy if exists "Admins delete comments" on public.work_comments;
create policy "Admins delete comments"
on public.work_comments for delete to authenticated
using (exists (
  select 1 from public.profiles p
  where p.id = auth.uid() and p.role = 'admin'
));

grant select on public.work_comments to anon, authenticated;
grant insert, update, delete on public.work_comments to authenticated;
grant usage, select on sequence public.work_comments_id_seq to authenticated;

notify pgrst, 'reload schema';
