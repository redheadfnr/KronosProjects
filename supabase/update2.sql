create table if not exists public.editor_ids (discord_id text primary key check (discord_id ~ '^[0-9]{15,21}$'));
alter table public.editor_ids enable row level security;
insert into public.editor_ids select discord_id from public.profiles where role = 'editor' and discord_id ~ '^[0-9]{15,21}$' on conflict do nothing;

create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from auth.identities where user_id = auth.uid() and provider = 'discord' and provider_id = '1488091352804888626') $$;
create or replace function public.my_role() returns text language sql stable security definer set search_path = '' as $$
  select case when public.is_admin() then 'admin'
    when exists(select 1 from auth.identities i join public.editor_ids e on e.discord_id = i.provider_id where i.user_id = auth.uid() and i.provider = 'discord') then 'editor'
    else 'user' end $$;

grant select, insert, delete on public.editor_ids to authenticated;
drop policy if exists "admin verwaltet" on public.editor_ids;
create policy "admin verwaltet" on public.editor_ids to authenticated using (public.is_admin()) with check (public.is_admin());

grant update on public.templates to authenticated;
drop policy if exists "vorlagen ändern" on public.templates;
create policy "vorlagen ändern" on public.templates for update to authenticated using (public.my_role() in ('admin','editor')) with check (public.my_role() in ('admin','editor'));
