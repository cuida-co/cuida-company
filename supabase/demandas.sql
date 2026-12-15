-- cuida: demandas, no schema `cuida` (o banco da Cuida inteira, não só da área de clientes).
-- Rodar DEPOIS de supabase/clientes.sql (usa cuida.eh_admin()). Idempotente: pode rodar de novo.
-- Só admin enxerga e mexe. Cliente logado, membro de conta ou usuário do Akasa: nada. Sem política = sem acesso.

create table if not exists cuida.demandas (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug = lower(slug) and length(slug) between 1 and 160),
  titulo text not null check (length(titulo) between 1 and 300),
  projeto text,                                   -- "KIRA / Maria Clara", "Órbita", "Financeiro"...
  status text not null default 'nova'
    check (status in ('nova', 'em_andamento', 'aguardando_mozi', 'pausada', 'feita', 'backlog')),
  prioridade text not null default 'media' check (prioridade in ('alta', 'media', 'baixa')),
  situacao text,                                  -- a linha de andamento ("Aguardando Mozi (15/12) — pacote pronto...")
  origem text,
  aberto_em date,
  prazo date,
  cliente_id uuid references cuida.clientes(id) on delete set null,   -- quando a demanda é de uma conta da área de clientes
  corpo_md text not null default '',              -- o texto completo da demanda, em markdown
  arquivo text,                                   -- de onde veio no vault (ex.: demandas/tarefas ativas/x.md)
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  atualizado_por text
);

create index if not exists demandas_status_idx on cuida.demandas (status, prioridade);
create index if not exists demandas_projeto_idx on cuida.demandas (projeto);
create index if not exists demandas_cliente_idx on cuida.demandas (cliente_id);

create or replace function cuida.carimba_demanda()
returns trigger language plpgsql security invoker set search_path = cuida as $$
begin
  new.atualizado_em := now();
  new.atualizado_por := coalesce(cuida.email_do_login(), 'sistema');
  return new;
end;
$$;

drop trigger if exists demandas_carimba on cuida.demandas;
create trigger demandas_carimba before insert or update on cuida.demandas
  for each row execute function cuida.carimba_demanda();

alter table cuida.demandas enable row level security;

revoke all on cuida.demandas from anon;
grant select, insert, update, delete on cuida.demandas to authenticated;
grant all on cuida.demandas to service_role;

drop policy if exists demandas_admin_ler on cuida.demandas;
create policy demandas_admin_ler on cuida.demandas for select to authenticated using (cuida.eh_admin());
drop policy if exists demandas_admin_insere on cuida.demandas;
create policy demandas_admin_insere on cuida.demandas for insert to authenticated with check (cuida.eh_admin());
drop policy if exists demandas_admin_atualiza on cuida.demandas;
create policy demandas_admin_atualiza on cuida.demandas for update to authenticated
  using (cuida.eh_admin()) with check (cuida.eh_admin());
drop policy if exists demandas_admin_apaga on cuida.demandas;
create policy demandas_admin_apaga on cuida.demandas for delete to authenticated using (cuida.eh_admin());
