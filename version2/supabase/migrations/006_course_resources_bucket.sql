-- Public storage bucket for instructor-uploaded class files & resources (10 MB limit).
-- All uploads go through the custom-auth Edge Function (admin-only).
insert into storage.buckets (id, name, public, file_size_limit)
values ('course-resources', 'course-resources', true, 10485760)
on conflict (id) do update
set public = true,
    file_size_limit = 10485760;
