-- cuida: workspace do Embalo (dia a dia do cockpit: Big 3, rotinas, mural, whiteboard...) salvo no servidor.
-- Rodar DEPOIS de supabase/clientes.sql (usa cuida.eh_admin()).
-- Idempotente: pode rodar de novo sem perder dados nem duplicar políticas.
-- REGRA DE OURO: admin-only, e cada admin só enxerga a própria linha.

create table if not exists cuida.workspace (
  owner uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  dados jsonb not null default '{}'::jsonb,
  atualizado_em timestamptz not null default now()
);

alter table cuida.workspace enable row level security;

drop policy if exists workspace_admin_ler on cuida.workspace;
create policy workspace_admin_ler on cuida.workspace
  for select to authenticated using (cuida.eh_admin() and owner = auth.uid());

drop policy if exists workspace_admin_insere on cuida.workspace;
create policy workspace_admin_insere on cuida.workspace
  for insert to authenticated with check (cuida.eh_admin() and owner = auth.uid());

drop policy if exists workspace_admin_atualiza on cuida.workspace;
create policy workspace_admin_atualiza on cuida.workspace
  for update to authenticated
  using (cuida.eh_admin() and owner = auth.uid())
  with check (cuida.eh_admin() and owner = auth.uid());

revoke all on cuida.workspace from anon;
grant select, insert, update on cuida.workspace to authenticated;
grant all on cuida.workspace to service_role;

-- PostgREST recarrega o cache do schema (senão a API responde PGRST205 até o próximo reload)
notify pgrst, 'reload schema';
