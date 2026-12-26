-- LOANIME comment and moderation repair.
-- Apply once in Supabase SQL Editor. Comments are append-only records; no one-comment-per-user/work uniqueness.

alter table public.work_comments
  add column if not exists updated_at timestamptz not null default now();

alter table public.work_comments enable row level security;

-- Remove legacy UNIQUE constraints that would prevent a member from posting
-- more than one comment on the same work.
do $$
declare item record;
begin
  for item in
    select conname from pg_constraint
    where conrelid='public.work_comments'::regclass and contype='u'
  loop
    execute format('alter table public.work_comments drop constraint %I', item.conname);
  end loop;
end $$;

-- Remove standalone unique indexes on this table (keep the primary key).
do $$
declare item record;
begin
  for item in
    select indexrelid::regclass as index_name
    from pg_index
    where indrelid='public.work_comments'::regclass
      and indisunique and not indisprimary
      and indexrelid not in (
        select conindid from pg_constraint
        where conrelid='public.work_comments'::regclass
      )
  loop
    execute format('drop index if exists %s', item.index_name);
  end loop;
end $$;

drop policy if exists "Public read approved comments" on public.work_comments;
create policy "Public read approved comments"
on public.work_comments for select to anon, authenticated
using (
  status='visible'
  or user_id=auth.uid()
  or exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin')
);

drop policy if exists "Members submit comments" on public.work_comments;
create policy "Members submit comments"
on public.work_comments for insert to authenticated
with check(auth.uid()=user_id and status='visible');

drop policy if exists "Admins moderate comments" on public.work_comments;
create policy "Admins moderate comments"
on public.work_comments for update to authenticated
using(exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin'))
with check(exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin'));

drop policy if exists "Admins delete published comments" on public.work_comments;
drop policy if exists "Admins delete comments" on public.work_comments;
create policy "Admins delete comments"
on public.work_comments for delete to authenticated
using (
  exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin')
);

grant select on public.work_comments to anon, authenticated;
grant insert, update, delete on public.work_comments to authenticated;
grant usage, select on sequence public.work_comments_id_seq to authenticated;
notify pgrst, 'reload schema';
