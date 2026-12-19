-- Admins need SELECT on storage.objects for the product-images bucket:
-- uploads with upsert (overwrite if it exists) check for an existing file first,
-- and the Storage API reads back the row it wrote. Without this policy those
-- uploads fail with "new row violates row-level security policy".
-- Visitors still see images through the bucket's public URLs, which don't need this.

drop policy if exists "admins read product images" on storage.objects;
create policy "admins read product images" on storage.objects
  for select to authenticated using (bucket_id = 'product-images' and public.is_admin());
