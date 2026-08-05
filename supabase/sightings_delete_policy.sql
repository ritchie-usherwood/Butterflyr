-- Lets a user delete their own sightings (needed for the "Delete Sighting"
-- button on the species detail screen).
create policy "Users can delete their own sightings"
on sightings
for delete
to authenticated
using (auth.uid() = user_id);
