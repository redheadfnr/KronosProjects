-- Hochgeladene Vorlagen nur für Admin und Editoren
drop policy if exists "vorlagen lesen" on public.templates;
create policy "vorlagen lesen" on public.templates for select to authenticated using (public.my_role() in ('admin','editor'));
