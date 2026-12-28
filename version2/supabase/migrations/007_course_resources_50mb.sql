-- Increase instructor course-resources bucket limit to 200 MB
-- so larger CSV/Excel/notebook datasets (e.g. 90+ MB CSVs) can be attached to lessons.
update storage.buckets
set file_size_limit = 209715200
where id = 'course-resources';
