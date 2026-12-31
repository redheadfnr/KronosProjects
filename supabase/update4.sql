-- Nutzersuche für den Admin (Name und Profilbild zur Discord-ID)
create or replace function public.search_users(q text default '', ids text[] default '{}')
returns table(discord_id text, username text, avatar_url text)
language sql stable security definer set search_path = '' as $$
  select p.discord_id, p.username, p.avatar_url from public.profiles p
  where public.is_admin() and p.discord_id is not null and (
    p.discord_id = any(ids)
    or (q <> '' and (starts_with(p.discord_id, q) or strpos(lower(p.username), lower(q)) > 0)))
  order by (p.discord_id = any(ids)) desc, p.username
  limit 100 $$;
revoke execute on function public.search_users(text, text[]) from public, anon;
grant execute on function public.search_users(text, text[]) to authenticated;
