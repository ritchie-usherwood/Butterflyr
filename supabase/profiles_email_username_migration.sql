-- The "username" column currently holds email addresses. Rename it to
-- "email" (keeps its existing data/constraints/index), then add a fresh
-- "username" column for actual usernames to be filled in later.
alter table profiles rename column username to email;
alter table profiles add column username text;
