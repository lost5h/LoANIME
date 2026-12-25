-- LOANIME: repair administrator moderation permissions for work comments.
alter table public.work_comments enable row level security;
drop policy if exists "Admins moderate comments" on public.work_comments;
create policy "Admins moderate comments"
on public.work_comments
for update
to authenticated
using (
  exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin'
  )
)
with check (
  exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin'
  )
);
grant select, insert, update on public.work_comments to authenticated;
grant usage, select on sequence public.work_comments_id_seq to authenticated;
notify pgrst, 'reload schema';

-- Allow administrators to permanently delete approved/published comments only.
drop policy if exists "Admins delete published comments" on public.work_comments;
create policy "Admins delete published comments"
on public.work_comments
for delete
to authenticated
using (
  status = 'visible'
  and exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin'
  )
);
grant delete on public.work_comments to authenticated;
notify pgrst, 'reload schema';
