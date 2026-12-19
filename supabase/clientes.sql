-- cuida: área de clientes (e base do banco da Cuida: demandas ficam em supabase/demandas.sql, depois deste), no schema `cuida` do projeto compartilhado com o Akasa/Embalo (nada em public, nada do Akasa é tocado).
-- Rodar INTEIRO no SQL Editor do Supabase (uma vez; pode rodar de novo, é idempotente).
-- Modelo: cada cliente tem uma linha em `clientes`; quem entra é ligado a ela por e-mail em `membros_cliente`.
-- A Mozi (e quem mais ela quiser) é admin por e-mail na tabela `admins`.
-- Tudo tem Row Level Security. Sem política = sem acesso. A chave anon, sozinha, não lê nada.

-- ============================================================
-- 0. schema próprio (depois de rodar: Settings → API → Exposed schemas → adicionar `cuida` → Save)
-- ============================================================

create schema if not exists cuida;
grant usage on schema cuida to authenticated, service_role;
revoke all on schema cuida from anon;

-- ============================================================
-- 1. tabelas
-- ============================================================

create table if not exists cuida.admins (
  email text primary key check (email = lower(email)),
  criado_em timestamptz not null default now()
);

create table if not exists cuida.clientes (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  nome text not null check (length(nome) between 1 and 120),
  contato text check (length(contato) <= 120),       -- nome de quem responde pelo cliente
  instagram text check (length(instagram) <= 60),
  criado_em timestamptz not null default now()
);

-- quem pode entrar na conta do cliente (por e-mail verificado do login)
create table if not exists cuida.membros_cliente (
  cliente_id uuid not null references cuida.clientes(id) on delete cascade,
  email text not null check (email = lower(email)),
  criado_em timestamptz not null default now(),
  primary key (cliente_id, email)
);
create index if not exists membros_cliente_email_idx on cuida.membros_cliente (email);

-- a definição das perguntas mora no site (js/clientes-questionarios.js); aqui fica só o código dela
create table if not exists cuida.questionarios (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references cuida.clientes(id) on delete cascade,
  codigo text not null check (codigo ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  titulo text not null check (length(titulo) between 1 and 160),
  status text not null default 'nao_iniciado' check (status in ('nao_iniciado', 'em_andamento', 'enviado')),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  enviado_em timestamptz,
  unique (cliente_id, codigo)
);
create index if not exists questionarios_cliente_idx on cuida.questionarios (cliente_id);

create table if not exists cuida.respostas (
  questionario_id uuid not null references cuida.questionarios(id) on delete cascade,
  campo text not null check (campo ~ '^[A-Za-z0-9_-]{1,40}$'),
  valor text not null default '' check (length(valor) <= 20000),
  atualizado_em timestamptz not null default now(),
  atualizado_por text,                                 -- preenchido por gatilho, com o e-mail do login
  primary key (questionario_id, campo)
);

create table if not exists cuida.apps (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references cuida.clientes(id) on delete cascade,
  titulo text not null check (length(titulo) between 1 and 160),
  descricao text check (length(descricao) <= 400),
  tipo text not null check (tipo in ('md', 'html', 'pdf')),
  caminho text not null unique,                        -- caminho no bucket: <cliente_id>/<arquivo>
  tamanho bigint check (tamanho >= 0),
  criado_em timestamptz not null default now(),
  check (split_part(caminho, '/', 1) = cliente_id::text)
);
create index if not exists apps_cliente_idx on cuida.apps (cliente_id);

-- sistemas contratados/disponíveis para o cliente (exibidos na tela como "apps")
create table if not exists cuida.sistemas (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references cuida.clientes(id) on delete cascade,
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  nome text not null check (length(btrim(nome)) between 1 and 120),
  descricao text check (length(descricao) <= 280),
  url text not null check (url ~ '^(https://|/[^/])' and length(url) <= 500),
  modo_abertura text not null default 'nova_aba'
    check (modo_abertura in ('nova_aba', 'mesma_aba', 'embutido')),
  status text not null default 'ativo'
    check (status in ('ativo', 'em_implantacao', 'manutencao', 'pausado')),
  icone text not null default 'painel'
    check (icone in ('painel', 'calendario', 'mensagens', 'agentes', 'planilha', 'estrela', 'pasta', 'link')),
  ordem integer not null default 0,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (cliente_id, slug)
);
create index if not exists sistemas_cliente_ordem_idx on cuida.sistemas (cliente_id, ordem, nome);

-- ============================================================
-- 2. funções de apoio (security definer: leem as tabelas sem passar pela RLS delas)
-- ============================================================

create or replace function cuida.email_do_login()
returns text language sql stable
as $$ select lower(nullif(auth.jwt() ->> 'email', '')) $$;

create or replace function cuida.eh_admin()
returns boolean language sql stable security definer set search_path = cuida
as $$ select exists (select 1 from cuida.admins a where a.email = cuida.email_do_login()) $$;

create or replace function cuida.eh_membro(cliente uuid)
returns boolean language sql stable security definer set search_path = cuida
as $$ select exists (select 1 from cuida.membros_cliente m where m.cliente_id = cliente and m.email = cuida.email_do_login()) $$;

-- clientes que enxergam o questionário / o cliente
create or replace function cuida.pode_ver_questionario(q uuid)
returns boolean language sql stable security definer set search_path = cuida
as $$
  select cuida.eh_admin() or exists (
    select 1 from cuida.questionarios z
    where z.id = q and cuida.eh_membro(z.cliente_id))
$$;

-- membro só escreve respostas enquanto o questionário NÃO está enviado; admin sempre
create or replace function cuida.pode_escrever_resposta(q uuid)
returns boolean language sql stable security definer set search_path = cuida
as $$
  select cuida.eh_admin() or exists (
    select 1 from cuida.questionarios z
    where z.id = q and z.status <> 'enviado' and cuida.eh_membro(z.cliente_id))
$$;

-- app (html) é o que o cliente vê; doc (md, pdf) é interno e só o admin lê
create or replace function cuida.pode_ver_app(cliente uuid, tipo_do_arquivo text)
returns boolean language sql stable security definer set search_path = cuida
as $$ select cuida.eh_admin() or (tipo_do_arquivo = 'html' and cuida.eh_membro(cliente)) $$;

revoke all on function cuida.eh_admin(), cuida.eh_membro(uuid), cuida.pode_ver_questionario(uuid), cuida.pode_escrever_resposta(uuid), cuida.pode_ver_app(uuid, text) from public, anon;
grant execute on function cuida.email_do_login() to authenticated;
grant execute on function cuida.eh_admin(), cuida.eh_membro(uuid), cuida.pode_ver_questionario(uuid), cuida.pode_escrever_resposta(uuid), cuida.pode_ver_app(uuid, text) to authenticated;

-- ============================================================
-- 3. gatilhos
-- ============================================================

-- quem e quando: o cliente não escolhe, vem do login
create or replace function cuida.carimba_resposta()
returns trigger language plpgsql security definer set search_path = cuida
as $$
begin
  new.atualizado_em := now();
  new.atualizado_por := cuida.email_do_login();
  return new;
end $$;

drop trigger if exists respostas_carimba on cuida.respostas;
create trigger respostas_carimba before insert or update on cuida.respostas
  for each row execute function cuida.carimba_resposta();

-- mexer em resposta atualiza o questionário (data e, se estava vazio, passa para em andamento)
create or replace function cuida.toca_questionario()
returns trigger language plpgsql security definer set search_path = cuida
as $$
begin
  update cuida.questionarios
     set atualizado_em = now(),
         status = case when status = 'nao_iniciado' and length(btrim(new.valor)) > 0 then 'em_andamento' else status end
   where id = new.questionario_id;
  return new;
end $$;

drop trigger if exists respostas_toca on cuida.respostas;
create trigger respostas_toca after insert or update on cuida.respostas
  for each row execute function cuida.toca_questionario();

-- enviado_em acompanha o status
create or replace function cuida.carimba_status()
returns trigger language plpgsql
as $$
begin
  if new.status = 'enviado' and old.status is distinct from 'enviado' then new.enviado_em := now(); end if;
  if new.status <> 'enviado' then new.enviado_em := null; end if;
  new.atualizado_em := now();
  return new;
end $$;

drop trigger if exists questionarios_status on cuida.questionarios;
create trigger questionarios_status before update on cuida.questionarios
  for each row execute function cuida.carimba_status();

create or replace function cuida.carimba_sistema()
returns trigger language plpgsql
as $$
begin
  new.atualizado_em := now();
  return new;
end $$;

drop trigger if exists sistemas_atualizado on cuida.sistemas;
create trigger sistemas_atualizado before update on cuida.sistemas
  for each row execute function cuida.carimba_sistema();

-- ============================================================
-- 4. Row Level Security
-- ============================================================

alter table cuida.admins          enable row level security;
alter table cuida.clientes        enable row level security;
alter table cuida.membros_cliente enable row level security;
alter table cuida.questionarios   enable row level security;
alter table cuida.respostas       enable row level security;
alter table cuida.apps       enable row level security;
alter table cuida.sistemas   enable row level security;

-- privilégios de tabela: anon não toca em nada; authenticated só o que as políticas abrem
revoke all on cuida.admins, cuida.clientes, cuida.membros_cliente, cuida.questionarios, cuida.respostas, cuida.apps, cuida.sistemas from anon, authenticated;
grant select on cuida.admins to authenticated;
grant select, insert, update, delete on cuida.clientes, cuida.membros_cliente, cuida.apps, cuida.sistemas to authenticated;
grant select, insert, delete on cuida.questionarios to authenticated;
grant update (status) on cuida.questionarios to authenticated;     -- cliente só muda o status (enviar/reabrir)
grant select, insert, update on cuida.respostas to authenticated;

-- service_role (a chave secreta, só no terminal da Mozi: semente e importador). Ignora a RLS, mas precisa de privilégio de tabela:
-- schema novo não herda os privilégios padrão do public, então sem isto a semente leva "permission denied".
grant all on all tables in schema cuida to service_role;
grant all on all sequences in schema cuida to service_role;
grant execute on all functions in schema cuida to service_role;
alter default privileges in schema cuida grant all on tables to service_role;
alter default privileges in schema cuida grant all on sequences to service_role;

-- admins: só admin lê a lista; ninguém escreve por aqui (inserir pelo SQL Editor)
drop policy if exists admins_ler on cuida.admins;
create policy admins_ler on cuida.admins for select to authenticated using (cuida.eh_admin());

-- clientes: admin tudo; membro só lê a própria conta
drop policy if exists clientes_ler on cuida.clientes;
create policy clientes_ler on cuida.clientes for select to authenticated
  using (cuida.eh_admin() or cuida.eh_membro(id));
drop policy if exists clientes_admin_escreve on cuida.clientes;
create policy clientes_admin_escreve on cuida.clientes for insert to authenticated with check (cuida.eh_admin());
drop policy if exists clientes_admin_atualiza on cuida.clientes;
create policy clientes_admin_atualiza on cuida.clientes for update to authenticated using (cuida.eh_admin()) with check (cuida.eh_admin());
drop policy if exists clientes_admin_apaga on cuida.clientes;
create policy clientes_admin_apaga on cuida.clientes for delete to authenticated using (cuida.eh_admin());

-- membros: admin tudo; membro vê só a própria linha
drop policy if exists membros_ler on cuida.membros_cliente;
create policy membros_ler on cuida.membros_cliente for select to authenticated
  using (cuida.eh_admin() or email = cuida.email_do_login());
drop policy if exists membros_admin_insere on cuida.membros_cliente;
create policy membros_admin_insere on cuida.membros_cliente for insert to authenticated with check (cuida.eh_admin());
drop policy if exists membros_admin_atualiza on cuida.membros_cliente;
create policy membros_admin_atualiza on cuida.membros_cliente for update to authenticated using (cuida.eh_admin()) with check (cuida.eh_admin());
drop policy if exists membros_admin_apaga on cuida.membros_cliente;
create policy membros_admin_apaga on cuida.membros_cliente for delete to authenticated using (cuida.eh_admin());

-- questionários: admin cria e apaga; membro lê os da própria conta e muda o status (coluna liberada acima)
drop policy if exists questionarios_ler on cuida.questionarios;
create policy questionarios_ler on cuida.questionarios for select to authenticated
  using (cuida.eh_admin() or cuida.eh_membro(cliente_id));
drop policy if exists questionarios_admin_insere on cuida.questionarios;
create policy questionarios_admin_insere on cuida.questionarios for insert to authenticated with check (cuida.eh_admin());
drop policy if exists questionarios_atualiza on cuida.questionarios;
create policy questionarios_atualiza on cuida.questionarios for update to authenticated
  using (cuida.eh_admin() or cuida.eh_membro(cliente_id))
  with check (cuida.eh_admin() or cuida.eh_membro(cliente_id));
drop policy if exists questionarios_admin_apaga on cuida.questionarios;
create policy questionarios_admin_apaga on cuida.questionarios for delete to authenticated using (cuida.eh_admin());

-- respostas: lê quem vê o questionário; escreve admin sempre e membro enquanto não enviado
drop policy if exists respostas_ler on cuida.respostas;
create policy respostas_ler on cuida.respostas for select to authenticated using (cuida.pode_ver_questionario(questionario_id));
drop policy if exists respostas_insere on cuida.respostas;
create policy respostas_insere on cuida.respostas for insert to authenticated with check (cuida.pode_escrever_resposta(questionario_id));
drop policy if exists respostas_atualiza on cuida.respostas;
create policy respostas_atualiza on cuida.respostas for update to authenticated
  using (cuida.pode_escrever_resposta(questionario_id)) with check (cuida.pode_escrever_resposta(questionario_id));

-- apps: membro lê só os apps (html) da própria conta; docs (md, pdf) são internos, só o admin lê; só admin escreve
drop policy if exists apps_ler on cuida.apps;
create policy apps_ler on cuida.apps for select to authenticated using (cuida.pode_ver_app(cliente_id, tipo));
drop policy if exists apps_admin_insere on cuida.apps;
create policy apps_admin_insere on cuida.apps for insert to authenticated with check (cuida.eh_admin());
drop policy if exists apps_admin_atualiza on cuida.apps;
create policy apps_admin_atualiza on cuida.apps for update to authenticated using (cuida.eh_admin()) with check (cuida.eh_admin());
drop policy if exists apps_admin_apaga on cuida.apps;
create policy apps_admin_apaga on cuida.apps for delete to authenticated using (cuida.eh_admin());

-- sistemas (exibidos como "apps" na tela): membro lê os da própria conta; só admin escreve
drop policy if exists sistemas_ler on cuida.sistemas;
create policy sistemas_ler on cuida.sistemas for select to authenticated
  using (cuida.eh_admin() or cuida.eh_membro(cliente_id));
drop policy if exists sistemas_admin_insere on cuida.sistemas;
create policy sistemas_admin_insere on cuida.sistemas for insert to authenticated with check (cuida.eh_admin());
drop policy if exists sistemas_admin_atualiza on cuida.sistemas;
create policy sistemas_admin_atualiza on cuida.sistemas for update to authenticated
  using (cuida.eh_admin()) with check (cuida.eh_admin());
drop policy if exists sistemas_admin_apaga on cuida.sistemas;
create policy sistemas_admin_apaga on cuida.sistemas for delete to authenticated using (cuida.eh_admin());

-- ============================================================
-- 5. arquivos (Storage): bucket PRIVADO, 20 MB por arquivo, só md, html e pdf
-- ============================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('cuida-clientes', 'cuida-clientes', false, 20971520, array['text/markdown', 'text/plain', 'text/html', 'application/pdf'])
on conflict (id) do update
  set public = false, file_size_limit = 20971520,
      allowed_mime_types = array['text/markdown', 'text/plain', 'text/html', 'application/pdf'];

-- a primeira pasta do caminho é o id do cliente; admin lê tudo; membro lê só o arquivo de um app (html) da própria conta,
-- nunca o de um doc (md, pdf). Só admin escreve.
create or replace function cuida.pode_ler_objeto(nome text)
returns boolean language sql stable security definer set search_path = cuida
as $$
  select cuida.eh_admin() or case
    when split_part(nome, '/', 1) ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    then cuida.eh_membro(split_part(nome, '/', 1)::uuid)
         and exists (select 1 from cuida.apps a where a.caminho = nome and a.tipo = 'html')
    else false end
$$;
revoke all on function cuida.pode_ler_objeto(text) from public, anon;
grant execute on function cuida.pode_ler_objeto(text) to authenticated;

drop policy if exists cuida_clientes_obj_ler on storage.objects;
create policy cuida_clientes_obj_ler on storage.objects for select to authenticated
  using (bucket_id = 'cuida-clientes' and cuida.pode_ler_objeto(name));
drop policy if exists cuida_clientes_obj_insere on storage.objects;
create policy cuida_clientes_obj_insere on storage.objects for insert to authenticated
  with check (bucket_id = 'cuida-clientes' and cuida.eh_admin());
drop policy if exists cuida_clientes_obj_atualiza on storage.objects;
create policy cuida_clientes_obj_atualiza on storage.objects for update to authenticated
  using (bucket_id = 'cuida-clientes' and cuida.eh_admin()) with check (bucket_id = 'cuida-clientes' and cuida.eh_admin());
drop policy if exists cuida_clientes_obj_apaga on storage.objects;
create policy cuida_clientes_obj_apaga on storage.objects for delete to authenticated
  using (bucket_id = 'cuida-clientes' and cuida.eh_admin());

-- ============================================================
-- 6. primeiro admin: trocar pelo e-mail da Mozi e rodar SEPARADO (não deixar o e-mail real no repositório)
-- ============================================================
-- insert into cuida.admins (email) values (lower('COLE-AQUI-O-EMAIL-DA-MOZI')) on conflict do nothing;
