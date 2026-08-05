-- Lets a user view sightings logged by anyone they have an accepted
-- friendship with. Additive: does not replace your existing "view own
-- sightings" policy, since Postgres OR's together multiple permissive
-- policies for the same action.
create policy "Friends can view each other's sightings"
on sightings
for select
to authenticated
using (
  exists (
    select 1
    from friendships f
    where f.status = 'accepted'
      and (
        (f.requester_id = auth.uid() and f.addressee_id = sightings.user_id)
        or (f.addressee_id = auth.uid() and f.requester_id = sightings.user_id)
      )
  )
);
