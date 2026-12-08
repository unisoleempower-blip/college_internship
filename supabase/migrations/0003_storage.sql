-- UNISOLE Internship Tracker — Storage Buckets & Policies
-- Migration 0003: Private buckets with 5MB limit and image/PDF mime type enforcement

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  (
    'internship-attachments',
    'internship-attachments',
    false,
    5242880,
    array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
  ),
  (
    'internship-documents',
    'internship-documents',
    false,
    10485760,
    array['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']
  )
on conflict (id) do nothing;

-- Students can upload to their own folder (<user_id>/...)
create policy "attachments_bucket_insert_own"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'internship-attachments'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "attachments_bucket_select_authenticated"
  on storage.objects for select to authenticated
  using (
    bucket_id in ('internship-attachments', 'internship-documents')
    and (
      public.is_admin()
      or (storage.foldername(name))[1] = auth.uid()::text
      or public.current_user_role() in ('mentor', 'coordinator')
    )
  );

create policy "attachments_bucket_delete_own"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'internship-attachments'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
  );

