-- LOANIME: repair permissions for collection items
-- Run in Supabase SQL Editor as project owner.
-- Keeps row-level security enabled and limits writes to each collection owner.
grant usage on schema public to anon, authenticated;
grant select on public.user_collections to anon, authenticated;
grant insert, update, delete on public.user_collections to authenticated;
grant select on public.user_collection_items to anon, authenticated;
grant insert, update, delete on public.user_collection_items to authenticated;
grant usage, select on sequence public.user_collection_items_id_seq to authenticated;

alter table public.user_collections enable row level security;
alter table public.user_collection_items enable row level security;

drop policy if exists "Owners update items in collections" on public.user_collection_items;
create policy "Owners update items in collections" on public.user_collection_items
for update to authenticated
using (exists (select 1 from public.user_collections c where c.id = collection_id and c.user_id = auth.uid()))
with check (exists (select 1 from public.user_collections c where c.id = collection_id and c.user_id = auth.uid()));

notify pgrst, 'reload schema';
