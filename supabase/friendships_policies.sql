alter table friendships enable row level security;

create policy "Users can view their own friendships"
on friendships
for select
to authenticated
using (auth.uid() = requester_id or auth.uid() = addressee_id);

create policy "Users can send friend requests"
on friendships
for insert
to authenticated
with check (auth.uid() = requester_id);

create policy "Addressee can respond to a friend request"
on friendships
for update
to authenticated
using (auth.uid() = addressee_id)
with check (auth.uid() = addressee_id);

create policy "Users can remove their own friendships"
on friendships
for delete
to authenticated
using (auth.uid() = requester_id or auth.uid() = addressee_id);
