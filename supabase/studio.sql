-- cuida: módulo Cuida Studio (fábrica de conteúdo + portal unificado da cliente)
-- Schema `cuida` (mesmo projeto do Akasa/Embalo e da Área de Clientes — nada em public).
-- Pré-requisito: já ter rodado `supabase/clientes.sql`. Idempotente: pode rodar de novo.

create table if not exists cuida.studio_brand_kits (
  cliente_id uuid primary key references cuida.clientes(id) on delete cascade,
  estilo_padrao text not null default 'mozi',
  formato_padrao text not null default '9:16',
  cor_acento text not null default '#B52B27',
  fonte text not null default 'Neue Haas Grotesk',
  duracao_alvo integer not null default 60,
  efeitos_preferidos text[] not null default array['titulo'],
  palavras_banidas text[] not null default '{}',
  regras text[] not null default '{}',
  atualizado_em timestamptz not null default now()
);

create table if not exists cuida.studio_projetos (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references cuida.clientes(id) on delete cascade,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  modo text not null default 'podcast_episode' check (modo in ('podcast_episode', 'video_avulso')),
  titulo text not null check (length(btrim(titulo)) between 1 and 180),
  source_video text,
  source_audio text,
  source_meta text,
  transcricao jsonb not null default '[]'::jsonb,
  status text not null default 'em_producao' check (status in ('em_producao', 'em_aprovacao', 'aprovado', 'publicado')),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index if not exists studio_projetos_cliente_idx on cuida.studio_projetos (cliente_id, atualizado_em desc);

create table if not exists cuida.studio_pecas (
  id uuid primary key default gen_random_uuid(),
  projeto_id uuid not null references cuida.studio_projetos(id) on delete cascade,
  tipo text not null default 'reel' check (tipo in ('reel', 'carousel', 'meme')),
  versao integer not null default 1,
  selecionado boolean not null default true,
  ordem integer not null default 0,
  score integer not null default 90,
  inicio text default '00:00',
  fim text default '00:50',
  duracao text default '00:50',
  titulo text not null check (length(btrim(titulo)) between 1 and 180),
  hook text default '',
  legenda text default '',
  frames jsonb not null default '[]'::jsonb,
  slides jsonb not null default '[]'::jsonb,
  angulos jsonb not null default '[]'::jsonb,
  estilo_id text not null default 'mozi',
  enquadramento text not null default '1-rosto',
  trilha text not null default 'sem',
  copy_ok boolean not null default false,
  render_ok boolean not null default false,
  video_url text,
  capa_url text,
  aprovacao text not null default 'pendente' check (aprovacao in ('pendente', 'aprovado', 'ajuste')),
  nota_cliente text default '',
  historico jsonb not null default '[]'::jsonb,
  dia_agenda text default '',
  postado boolean not null default false,
  atualizado_em timestamptz not null default now()
);
create index if not exists studio_pecas_projeto_idx on cuida.studio_pecas (projeto_id, ordem);

-- RLS
alter table cuida.studio_brand_kits enable row level security;
alter table cuida.studio_projetos enable row level security;
alter table cuida.studio_pecas enable row level security;

create or replace function cuida.pode_ver_projeto_studio(p uuid)
returns boolean language sql stable security definer set search_path = cuida
as $$
  select cuida.eh_admin() or exists (
    select 1 from cuida.studio_projetos sp
    where sp.id = p and cuida.eh_membro(sp.cliente_id)
  )
$$;

-- Brand kits: admin escreve; membro lê o próprio
drop policy if exists sbk_sel on cuida.studio_brand_kits;
create policy sbk_sel on cuida.studio_brand_kits for select
  using (cuida.eh_admin() or cuida.eh_membro(cliente_id));

drop policy if exists sbk_admin on cuida.studio_brand_kits;
create policy sbk_admin on cuida.studio_brand_kits for all
  using (cuida.eh_admin()) with check (cuida.eh_admin());

-- Projetos: admin escreve; membro lê os do próprio cliente
drop policy if exists sproj_sel on cuida.studio_projetos;
create policy sproj_sel on cuida.studio_projetos for select
  using (cuida.eh_admin() or cuida.eh_membro(cliente_id));

drop policy if exists sproj_admin on cuida.studio_projetos;
create policy sproj_admin on cuida.studio_projetos for all
  using (cuida.eh_admin()) with check (cuida.eh_admin());

-- Peças: admin faz tudo; membro lê as próprias e pode aprovar / pedir ajuste
drop policy if exists spec_sel on cuida.studio_pecas;
create policy spec_sel on cuida.studio_pecas for select
  using (cuida.pode_ver_projeto_studio(projeto_id));

drop policy if exists spec_admin on cuida.studio_pecas;
create policy spec_admin on cuida.studio_pecas for all
  using (cuida.eh_admin()) with check (cuida.eh_admin());

drop policy if exists spec_cliente_upd on cuida.studio_pecas;
create policy spec_cliente_upd on cuida.studio_pecas for update
  using (cuida.pode_ver_projeto_studio(projeto_id))
  with check (cuida.pode_ver_projeto_studio(projeto_id));
