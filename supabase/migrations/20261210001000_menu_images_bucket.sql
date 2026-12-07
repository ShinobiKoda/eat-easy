-- Public menu dish images bucket: public CDN read, admins only insert/update/delete.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('menu-images', 'menu-images', true, 3 * 1024 * 1024, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "Admins upload menu images"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'menu-images' and public.is_admin());

create policy "Admins update menu images"
  on storage.objects for update to authenticated
  using (bucket_id = 'menu-images' and public.is_admin());

create policy "Admins delete menu images"
  on storage.objects for delete to authenticated
  using (bucket_id = 'menu-images' and public.is_admin());

