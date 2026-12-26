-- LOANIME: members publish directly and may delete their own comments and reviews; admins may delete any.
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

drop policy if exists "Admins delete comments" on public.work_comments;
create policy "Authors or admins delete comments"
on public.work_comments for delete to authenticated
using (
  user_id = auth.uid()
  or exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin'
  )
);

revoke update on public.work_comments from anon, authenticated;
grant select on public.work_comments to anon, authenticated;
grant insert, delete on public.work_comments to authenticated;
grant usage, select on sequence public.work_comments_id_seq to authenticated;



-- The anime.html community form writes to user_reviews (not work_comments).
-- Publish reviews immediately and make administration delete-only.
alter table public.user_reviews
  add column if not exists reviewed_at timestamptz,
  alter column status set default 'visible';

update public.user_reviews
set status = 'visible', updated_at = now()
where status = 'pending';

alter table public.user_reviews enable row level security;

do $block$
declare policy_row record;
begin
  for policy_row in
    select policyname
    from pg_policies
    where schemaname = 'public' and tablename = 'user_reviews'
  loop
    execute format('drop policy if exists %I on public.user_reviews', policy_row.policyname);
  end loop;
end
$block$;

create policy "Public read visible reviews"
on public.user_reviews for select to anon, authenticated
using (
  status = 'visible'
  or user_id = auth.uid()
  or exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin'
  )
);

create policy "Members publish reviews"
on public.user_reviews for insert to authenticated
with check (auth.uid() = user_id and status = 'visible');

drop policy if exists "Admins delete reviews" on public.user_reviews;
create policy "Authors or admins delete reviews"
on public.user_reviews for delete to authenticated
using (
  user_id = auth.uid()
  or exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin'
  )
);

revoke update on public.user_reviews from anon, authenticated;
grant select on public.user_reviews to anon, authenticated;
grant insert, delete on public.user_reviews to authenticated;
grant usage, select on sequence public.user_reviews_id_seq to authenticated;

notify pgrst, 'reload schema';
