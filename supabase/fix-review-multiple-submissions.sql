-- LOANIME: allow multiple community reviews for the same work,
-- including multiple reviews submitted by the same member.
-- Existing reviews are preserved.
alter table public.user_reviews
  add column if not exists updated_at timestamptz not null default now();

do $$
declare item record;
begin
  for item in
    select conname
    from pg_constraint
    where conrelid='public.user_reviews'::regclass
      and contype='u'
  loop
    execute format('alter table public.user_reviews drop constraint %I', item.conname);
  end loop;
end $$;

do $$
declare item record;
begin
  for item in
    select indexrelid::regclass as index_name
    from pg_index
    where indrelid='public.user_reviews'::regclass
      and indisunique and not indisprimary
      and indexrelid not in (
        select conindid from pg_constraint
        where conrelid='public.user_reviews'::regclass
      )
  loop
    execute format('drop index if exists %s', item.index_name);
  end loop;
end $$;

create index if not exists user_reviews_work_status_idx
  on public.user_reviews(work_id, status, created_at desc);
create index if not exists user_reviews_user_id_idx
  on public.user_reviews(user_id);

notify pgrst, 'reload schema';
