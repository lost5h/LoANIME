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

 
-- Public collection-cover bucket. Each signed-in user can upload only into
-- their own first-level folder (auth.uid()); public reads are allowed for display.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('collection-covers','collection-covers',true,4194304,
  array['image/jpeg','image/png','image/webp','image/gif','image/avif'])
on conflict (id) do update set public=true,file_size_limit=4194304,
  allowed_mime_types=array['image/jpeg','image/png','image/webp','image/gif','image/avif'];

drop policy if exists "Public can view collection covers" on storage.objects;
create policy "Public can view collection covers" on storage.objects
for select to public using (bucket_id='collection-covers');

drop policy if exists "Users upload own collection covers" on storage.objects;
create policy "Users upload own collection covers" on storage.objects
for insert to authenticated with check (
 bucket_id='collection-covers' and (storage.foldername(name))[1]=auth.uid()::text
);

drop policy if exists "Users update own collection covers" on storage.objects;
create policy "Users update own collection covers" on storage.objects
for update to authenticated using (
 bucket_id='collection-covers' and (storage.foldername(name))[1]=auth.uid()::text
) with check (
 bucket_id='collection-covers' and (storage.foldername(name))[1]=auth.uid()::text
);

drop policy if exists "Users delete own collection covers" on storage.objects;
create policy "Users delete own collection covers" on storage.objects
for delete to authenticated using (
 bucket_id='collection-covers' and (storage.foldername(name))[1]=auth.uid()::text
);
