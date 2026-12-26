-- LOANIME: immediate public comments. Members publish directly; admins can delete only.
-- This migration replaces every legacy RLS policy on work_comments to avoid
-- conflicting policies left behind by earlier setup scripts.

alter table public.work_comments
  alter column status set default 'visible';

update public.work_comments
set status = 'visible', updated_at = now()
where status = 'pending';

alter table public.work_comments enable row level security;

do $$
declare policy_row record;
begin
  for policy_row in
    select policyname
    from pg_policies
    where schemaname = 'public' and tablename = 'work_comments'
  loop
    execute format('drop policy if exists %I on public.work_comments', policy_row.policyname);
  end loop;
end
$$;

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

create policy "Members publish comments"
on public.work_comments for insert to authenticated
with check (auth.uid() = user_id and status = 'visible');

create policy "Admins delete comments"
on public.work_comments for delete to authenticated
using (
  exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin'
  )
);

revoke update on public.work_comments from anon, authenticated;
grant select on public.work_comments to anon, authenticated;
grant insert, delete on public.work_comments to authenticated;
grant usage, select on sequence public.work_comments_id_seq to authenticated;

notify pgrst, 'reload schema';
