-- LOANIME hotfix: restore review insert/update API privileges.
-- Safe to run in Supabase SQL Editor. RLS policies remain enabled and enforce ownership.
grant select on public.user_reviews to anon, authenticated;
grant insert, update on public.user_reviews to authenticated;
grant usage, select on sequence public.user_reviews_id_seq to authenticated;
notify pgrst, 'reload schema';
