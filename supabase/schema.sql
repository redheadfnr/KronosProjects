create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  discord_id text unique,
  username text not null,
  avatar_url text,
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy "eigenes lesen" on public.profiles for select to authenticated using (auth.uid() = id);
create policy "eigenes ändern" on public.profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (username, avatar_url) on public.profiles to authenticated;

create function public.handle_new_user() returns trigger language plpgsql security definer set search_path = '' as $$
declare m jsonb := new.raw_user_meta_data;
begin
  insert into public.profiles (id, discord_id, username, avatar_url)
  values (new.id, m->>'provider_id',
    coalesce(m->'custom_claims'->>'global_name', m->>'full_name', m->>'name', 'Spieler'),
    m->>'avatar_url');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();
