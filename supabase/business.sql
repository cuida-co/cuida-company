-- cuida: Business Manager (gestão interna de projetos, demandas da semana, comercial, cobranças, custos e metas).
-- Rodar DEPOIS de supabase/clientes.sql e supabase/demandas.sql (usa cuida.eh_admin(), cuida.clientes e cuida.demandas).
-- Idempotente: pode rodar de novo sem perder dados nem duplicar políticas.
-- REGRA DE OURO: 100% admin-only. Anon, cliente logado, membro de conta ou usuário do Embalo/Akasa: zero acesso.

-- ============================================================
-- 1. função de carimbo compartilhada
-- ============================================================

create or replace function cuida.carimba_negocio()
returns trigger language plpgsql security invoker set search_path = cuida as $$
begin
  new.atualizado_em := now();
  new.atualizado_por := coalesce(cuida.email_do_login(), 'sistema');
  return new;
end;
$$;

-- ============================================================
-- 2. projetos (carteira ativa, escopo, marco e carga semanal)
-- ============================================================

create table if not exists cuida.projetos (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 120),
  cliente_id uuid references cuida.clientes(id) on delete set null,
  nome text not null check (length(btrim(nome)) between 1 and 160),
  tipo text not null default 'cliente'
    check (tipo in ('cliente', 'produto_proprio', 'consultoria', 'conteudo')),
  status text not null default 'ativo'
    check (status in ('ativo', 'em_espera', 'concluido', 'pausado')),
  fase text not null default 'execucao'
    check (fase in ('descoberta', 'proposta', 'execucao', 'entrega', 'manutencao')),
  escopo_dentro text not null default '',
  escopo_fora text not null default '',
  proximo_marco text,
  prazo date,
  horas_semana numeric(4,1) not null default 0 check (horas_semana >= 0 and horas_semana <= 80),
  valor_contrato numeric(12,2) not null default 0 check (valor_contrato >= 0),
  modelo_cobranca text not null default 'fechado'
    check (modelo_cobranca in ('fechado', 'recorrente', 'sessao', 'produto')),
  vault_pasta text,
  studio_slug text,
  notion_url text check (notion_url is null or notion_url ~ '^https://'),
  notas text not null default '',
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  atualizado_por text
);

create index if not exists projetos_status_idx on cuida.projetos (status, prazo);
create index if not exists projetos_cliente_idx on cuida.projetos (cliente_id);

drop trigger if exists projetos_carimba on cuida.projetos;
create trigger projetos_carimba before insert or update on cuida.projetos
  for each row execute function cuida.carimba_negocio();

-- ============================================================
-- 3. extensão leve em cuida.demandas (foco da semana + peso P/M/G + projeto)
-- ============================================================

alter table cuida.demandas add column if not exists na_semana boolean not null default false;
alter table cuida.demandas add column if not exists peso text not null default 'M';
alter table cuida.demandas add column if not exists projeto_id uuid references cuida.projetos(id) on delete set null;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'demandas_peso_check' and conrelid = 'cuida.demandas'::regclass
  ) then
    alter table cuida.demandas add constraint demandas_peso_check check (peso in ('P', 'M', 'G'));
  end if;
end $$;

create index if not exists demandas_semana_idx on cuida.demandas (na_semana, status);
create index if not exists demandas_projeto_id_idx on cuida.demandas (projeto_id);

-- ============================================================
-- 4. pipeline comercial / propostas / contratos
-- ============================================================

create table if not exists cuida.negocios (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid references cuida.clientes(id) on delete set null,
  nome text not null check (length(btrim(nome)) between 1 and 160),
  contato text,
  embalagem text not null default 'consultoria'
    check (embalagem in ('criando_em_paz', 'consultoria', 'sistema', 'conteudo', 'kits', 'outro')),
  etapa text not null default 'conversa'
    check (etapa in ('conversa', 'diagnostico', 'proposta', 'contrato', 'fechado', 'pausado', 'perdido')),
  valor_setup numeric(12,2) not null default 0 check (valor_setup >= 0),
  valor_mensal numeric(12,2) not null default 0 check (valor_mensal >= 0),
  status_contrato text not null default 'sem_contrato'
    check (status_contrato in ('sem_contrato', 'rascunho', 'enviado', 'assinado')),
  proximo_passo text,
  followup_em date,
  notas text not null default '',
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  atualizado_por text
);

create index if not exists negocios_etapa_idx on cuida.negocios (etapa, followup_em);

drop trigger if exists negocios_carimba on cuida.negocios;
create trigger negocios_carimba before insert or update on cuida.negocios
  for each row execute function cuida.carimba_negocio();

-- ============================================================
-- 5. cobranças / parcelas / boletos / Pix (manual v1, pronto p/ Asaas)
-- ============================================================

create table if not exists cuida.cobrancas (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid references cuida.clientes(id) on delete set null,
  projeto_id uuid references cuida.projetos(id) on delete set null,
  negocio_id uuid references cuida.negocios(id) on delete set null,
  cliente_nome text,
  descricao text not null check (length(btrim(descricao)) between 1 and 200),
  tipo text not null default 'avulso'
    check (tipo in ('setup', 'recorrente', 'avulso', 'kit')),
  forma text not null default 'pix'
    check (forma in ('pix', 'boleto', 'cartao', 'asaas', 'transferencia')),
  valor numeric(12,2) not null check (valor >= 0),
  vencimento date not null,
  pago_em date,
  status text not null default 'a_vencer'
    check (status in ('a_vencer', 'atrasado', 'pago', 'cancelado')),
  externo_id text,
  notas text not null default '',
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  atualizado_por text
);

create index if not exists cobrancas_status_venc_idx on cuida.cobrancas (status, vencimento);
create index if not exists cobrancas_cliente_idx on cuida.cobrancas (cliente_id);

drop trigger if exists cobrancas_carimba on cuida.cobrancas;
create trigger cobrancas_carimba before insert or update on cuida.cobrancas
  for each row execute function cuida.carimba_negocio();

-- ============================================================
-- 6. custos diretos operacionais do negócio
-- ============================================================

create table if not exists cuida.custos_fixos (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (length(btrim(nome)) between 1 and 140),
  categoria text not null default 'ferramentas'
    check (categoria in ('ferramentas', 'ia', 'infra', 'contabilidade', 'imposto', 'equipe', 'outro')),
  valor_mensal numeric(12,2) not null check (valor_mensal >= 0),
  recorrente boolean not null default true,
  mes_ref text check (mes_ref is null or mes_ref ~ '^\d{4}-\d{2}$'),
  ativo boolean not null default true,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  atualizado_por text
);

drop trigger if exists custos_fixos_carimba on cuida.custos_fixos;
create trigger custos_fixos_carimba before insert or update on cuida.custos_fixos
  for each row execute function cuida.carimba_negocio();

-- ============================================================
-- 7. configuração do negócio (teto sustentável + metas + Studio)
-- ============================================================

create table if not exists cuida.config_negocio (
  id text primary key default 'padrao' check (id = 'padrao'),
  teto_horas_semana numeric(4,1) not null default 25 check (teto_horas_semana > 0 and teto_horas_semana <= 80),
  meta_ciclo numeric(12,2) not null default 150000 check (meta_ciclo >= 0),
  meta_sitio numeric(12,2) not null default 70000 check (meta_sitio >= 0),
  pct_sitio numeric(5,2) not null default 15 check (pct_sitio >= 0 and pct_sitio <= 100),
  sitio_acumulado_inicial numeric(12,2) not null default 0 check (sitio_acumulado_inicial >= 0),
  studio_url text not null default '/studio/',
  atualizado_em timestamptz not null default now(),
  atualizado_por text
);

drop trigger if exists config_negocio_carimba on cuida.config_negocio;
create trigger config_negocio_carimba before insert or update on cuida.config_negocio
  for each row execute function cuida.carimba_negocio();

insert into cuida.config_negocio (id) values ('padrao') on conflict (id) do nothing;

-- ============================================================
-- 8. Row Level Security — 100% admin-only em todas as tabelas
-- ============================================================

do $$
declare
  t text;
begin
  foreach t in array array['projetos', 'negocios', 'cobrancas', 'custos_fixos', 'config_negocio'] loop
    execute format('alter table cuida.%I enable row level security', t);
    execute format('revoke all on cuida.%I from anon', t);
    execute format('grant select, insert, update, delete on cuida.%I to authenticated', t);
    execute format('grant all on cuida.%I to service_role', t);

    execute format('drop policy if exists %I on cuida.%I', t || '_admin_ler', t);
    execute format('create policy %I on cuida.%I for select to authenticated using (cuida.eh_admin())', t || '_admin_ler', t);

    execute format('drop policy if exists %I on cuida.%I', t || '_admin_insere', t);
    execute format('create policy %I on cuida.%I for insert to authenticated with check (cuida.eh_admin())', t || '_admin_insere', t);

    execute format('drop policy if exists %I on cuida.%I', t || '_admin_atualiza', t);
    execute format('create policy %I on cuida.%I for update to authenticated using (cuida.eh_admin()) with check (cuida.eh_admin())', t || '_admin_atualiza', t);

    execute format('drop policy if exists %I on cuida.%I', t || '_admin_apaga', t);
    execute format('create policy %I on cuida.%I for delete to authenticated using (cuida.eh_admin())', t || '_admin_apaga', t);
  end loop;
end $$;
