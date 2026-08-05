-- Returns just the number of accepted friendships a user has, without
-- exposing the underlying rows (friendships RLS only lets a caller see
-- friendships they're a party to, so this is needed to show another
-- user's friend count without leaking who their other friends are).
create or replace function public.friend_count(target_id uuid)
returns bigint
language sql
security definer
set search_path = public
as $$
  select count(*)
  from friendships
  where status = 'accepted'
    and (requester_id = target_id or addressee_id = target_id);
$$;

grant execute on function public.friend_count(uuid) to authenticated;
