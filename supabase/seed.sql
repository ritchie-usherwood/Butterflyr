insert into species (common_name, scientific_name, family, image_url) values
  ('Big 1', null, 'Big', null),
  ('Big 2', null, 'Big', null),
  ('Small 1', null, 'Small', null),
  ('Small 2', null, 'Small', null);

-- Required: without a SELECT policy, RLS silently hides all rows from the app
-- (anon/authenticated roles), even though this insert succeeds via the SQL Editor.
create policy "Species are viewable by everyone"
on species
for select
to authenticated, anon
using (true);
