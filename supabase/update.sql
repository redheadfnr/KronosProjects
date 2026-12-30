alter table public.profiles add column if not exists role text not null default 'user' check (role in ('user','editor'));

-- Admin wird über die echte Discord-Identität geprüft (nicht fälschbar)
create or replace function public.my_role() returns text language sql stable security definer set search_path = '' as $$
  select case
    when exists(select 1 from auth.identities where user_id = auth.uid() and provider = 'discord' and provider_id = '1488091352804888626') then 'admin'
    else coalesce((select role from public.profiles where id = auth.uid()), 'user') end $$;

create or replace function public.list_users() returns table(id uuid, username text, discord_id text, role text)
language sql stable security definer set search_path = '' as $$
  select p.id, p.username, p.discord_id, p.role from public.profiles p where public.my_role() = 'admin' order by p.username $$;

create or replace function public.set_role(target uuid, new_role text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if public.my_role() <> 'admin' then raise exception 'Nur für den Admin'; end if;
  update public.profiles set role = new_role where id = target;
end $$;
revoke execute on function public.list_users(), public.set_role(uuid, text) from public, anon;
grant execute on function public.list_users(), public.set_role(uuid, text), public.my_role() to authenticated;

create table if not exists public.templates (
  id uuid primary key default gen_random_uuid(),
  name text not null, path text not null, fields jsonb not null default '[]',
  created_at timestamptz not null default now()
);
alter table public.templates enable row level security;
grant select on public.templates to anon, authenticated;
grant insert, delete on public.templates to authenticated;
drop policy if exists "vorlagen lesen" on public.templates;
drop policy if exists "vorlagen anlegen" on public.templates;
drop policy if exists "vorlagen löschen" on public.templates;
create policy "vorlagen lesen" on public.templates for select using (true);
create policy "vorlagen anlegen" on public.templates for insert to authenticated with check (public.my_role() in ('admin','editor'));
create policy "vorlagen löschen" on public.templates for delete to authenticated using (public.my_role() in ('admin','editor'));

insert into storage.buckets (id, name, public) values ('clips','clips',true) on conflict (id) do nothing;
drop policy if exists "clips hochladen" on storage.objects;
drop policy if exists "clips sehen" on storage.objects;
drop policy if exists "clips löschen" on storage.objects;
create policy "clips hochladen" on storage.objects for insert to authenticated with check (bucket_id = 'clips' and public.my_role() in ('admin','editor'));
create policy "clips sehen" on storage.objects for select to authenticated using (bucket_id = 'clips' and public.my_role() in ('admin','editor'));
create policy "clips löschen" on storage.objects for delete to authenticated using (bucket_id = 'clips' and public.my_role() in ('admin','editor'));
