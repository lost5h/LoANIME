-- LOANIME: persist review moderation completion so processed reviews
-- do not return to the admin queue after reopening it.
alter table public.user_reviews
  add column if not exists reviewed_at timestamptz;

-- Treat already published/hidden reviews as previously processed.
update public.user_reviews
set reviewed_at = coalesce(updated_at, created_at, now())
where reviewed_at is null
  and status in ('visible', 'hidden');

create index if not exists user_reviews_review_queue_idx
  on public.user_reviews(reviewed_at, created_at desc);

notify pgrst, 'reload schema';
