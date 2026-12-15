-- cuida: área de clientes. Rodar INTEIRO no SQL Editor do Supabase (uma vez; pode rodar de novo, é idempotente).
-- Modelo: cada cliente tem uma linha em `clientes`; quem entra é ligado a ela por e-mail em `membros_cliente`.
-- A Mozi (e quem mais ela quiser) é admin por e-mail na tabela `admins`.
-- Tudo tem Row Level Security. Sem política = sem acesso. A chave anon, sozinha, não lê nada.

-- ============================================================
-- 1. tabelas
-- ============================================================

create table if not exists public.admins (
  email text primary key check (email = lower(email)),
  criado_em timestamptz not null default now()
);

create table if not exists public.clientes (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  nome text not null check (length(nome) between 1 and 120),
  contato text check (length(contato) <= 120),       -- nome de quem responde pelo cliente
  instagram text check (length(instagram) <= 60),
  criado_em timestamptz not null default now()
);

-- quem pode entrar na conta do cliente (por e-mail verificado do login)
create table if not exists public.membros_cliente (
  cliente_id uuid not null references public.clientes(id) on delete cascade,
  email text not null check (email = lower(email)),
  criado_em timestamptz not null default now(),
  primary key (cliente_id, email)
);
create index if not exists membros_cliente_email_idx on public.membros_cliente (email);

-- a definição das perguntas mora no site (js/clientes-questionarios.js); aqui fica só o código dela
create table if not exists public.questionarios (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references public.clientes(id) on delete cascade,
  codigo text not null check (codigo ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  titulo text not null check (length(titulo) between 1 and 160),
  status text not null default 'nao_iniciado' check (status in ('nao_iniciado', 'em_andamento', 'enviado')),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  enviado_em timestamptz,
  unique (cliente_id, codigo)
);
create index if not exists questionarios_cliente_idx on public.questionarios (cliente_id);

create table if not exists public.respostas (
  questionario_id uuid not null references public.questionarios(id) on delete cascade,
  campo text not null check (campo ~ '^[A-Za-z0-9_-]{1,40}$'),
  valor text not null default '' check (length(valor) <= 20000),
  atualizado_em timestamptz not null default now(),
  atualizado_por text,                                 -- preenchido por gatilho, com o e-mail do login
  primary key (questionario_id, campo)
);

create table if not exists public.artefatos (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references public.clientes(id) on delete cascade,
  titulo text not null check (length(titulo) between 1 and 160),
  descricao text check (length(descricao) <= 400),
  tipo text not null check (tipo in ('md', 'html', 'pdf')),
  caminho text not null unique,                        -- caminho no bucket: <cliente_id>/<arquivo>
  tamanho bigint check (tamanho >= 0),
  criado_em timestamptz not null default now(),
  check (split_part(caminho, '/', 1) = cliente_id::text)
);
create index if not exists artefatos_cliente_idx on public.artefatos (cliente_id);

-- ============================================================
-- 2. funções de apoio (security definer: leem as tabelas sem passar pela RLS delas)
-- ============================================================

create or replace function public.email_do_login()
returns text language sql stable
as $$ select lower(nullif(auth.jwt() ->> 'email', '')) $$;

create or replace function public.eh_admin()
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.admins a where a.email = public.email_do_login()) $$;

create or replace function public.eh_membro(cliente uuid)
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.membros_cliente m where m.cliente_id = cliente and m.email = public.email_do_login()) $$;

-- clientes que enxergam o questionário / o cliente
create or replace function public.pode_ver_questionario(q uuid)
returns boolean language sql stable security definer set search_path = public
as $$
  select public.eh_admin() or exists (
    select 1 from public.questionarios z
    where z.id = q and public.eh_membro(z.cliente_id))
$$;

-- membro só escreve respostas enquanto o questionário NÃO está enviado; admin sempre
create or replace function public.pode_escrever_resposta(q uuid)
returns boolean language sql stable security definer set search_path = public
as $$
  select public.eh_admin() or exists (
    select 1 from public.questionarios z
    where z.id = q and z.status <> 'enviado' and public.eh_membro(z.cliente_id))
$$;

revoke all on function public.eh_admin(), public.eh_membro(uuid), public.pode_ver_questionario(uuid), public.pode_escrever_resposta(uuid) from public, anon;
grant execute on function public.email_do_login() to authenticated;
grant execute on function public.eh_admin(), public.eh_membro(uuid), public.pode_ver_questionario(uuid), public.pode_escrever_resposta(uuid) to authenticated;

-- ============================================================
-- 3. gatilhos
-- ============================================================

-- quem e quando: o cliente não escolhe, vem do login
create or replace function public.carimba_resposta()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  new.atualizado_em := now();
  new.atualizado_por := public.email_do_login();
  return new;
end $$;

drop trigger if exists respostas_carimba on public.respostas;
create trigger respostas_carimba before insert or update on public.respostas
  for each row execute function public.carimba_resposta();

-- mexer em resposta atualiza o questionário (data e, se estava vazio, passa para em andamento)
create or replace function public.toca_questionario()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  update public.questionarios
     set atualizado_em = now(),
         status = case when status = 'nao_iniciado' and length(btrim(new.valor)) > 0 then 'em_andamento' else status end
   where id = new.questionario_id;
  return new;
end $$;

drop trigger if exists respostas_toca on public.respostas;
create trigger respostas_toca after insert or update on public.respostas
  for each row execute function public.toca_questionario();

-- enviado_em acompanha o status
create or replace function public.carimba_status()
returns trigger language plpgsql
as $$
begin
  if new.status = 'enviado' and old.status is distinct from 'enviado' then new.enviado_em := now(); end if;
  if new.status <> 'enviado' then new.enviado_em := null; end if;
  new.atualizado_em := now();
  return new;
end $$;

drop trigger if exists questionarios_status on public.questionarios;
create trigger questionarios_status before update on public.questionarios
  for each row execute function public.carimba_status();

-- ============================================================
-- 4. Row Level Security
-- ============================================================

alter table public.admins          enable row level security;
alter table public.clientes        enable row level security;
alter table public.membros_cliente enable row level security;
alter table public.questionarios   enable row level security;
alter table public.respostas       enable row level security;
alter table public.artefatos       enable row level security;

-- privilégios de tabela: anon não toca em nada; authenticated só o que as políticas abrem
revoke all on public.admins, public.clientes, public.membros_cliente, public.questionarios, public.respostas, public.artefatos from anon, authenticated;
grant select on public.admins to authenticated;
grant select, insert, update, delete on public.clientes, public.membros_cliente, public.artefatos to authenticated;
grant select, insert, delete on public.questionarios to authenticated;
grant update (status) on public.questionarios to authenticated;     -- cliente só muda o status (enviar/reabrir)
grant select, insert, update on public.respostas to authenticated;

-- admins: só admin lê a lista; ninguém escreve por aqui (inserir pelo SQL Editor)
drop policy if exists admins_ler on public.admins;
create policy admins_ler on public.admins for select to authenticated using (public.eh_admin());

-- clientes: admin tudo; membro só lê a própria conta
drop policy if exists clientes_ler on public.clientes;
create policy clientes_ler on public.clientes for select to authenticated
  using (public.eh_admin() or public.eh_membro(id));
drop policy if exists clientes_admin_escreve on public.clientes;
create policy clientes_admin_escreve on public.clientes for insert to authenticated with check (public.eh_admin());
drop policy if exists clientes_admin_atualiza on public.clientes;
create policy clientes_admin_atualiza on public.clientes for update to authenticated using (public.eh_admin()) with check (public.eh_admin());
drop policy if exists clientes_admin_apaga on public.clientes;
create policy clientes_admin_apaga on public.clientes for delete to authenticated using (public.eh_admin());

-- membros: admin tudo; membro vê só a própria linha
drop policy if exists membros_ler on public.membros_cliente;
create policy membros_ler on public.membros_cliente for select to authenticated
  using (public.eh_admin() or email = public.email_do_login());
drop policy if exists membros_admin_insere on public.membros_cliente;
create policy membros_admin_insere on public.membros_cliente for insert to authenticated with check (public.eh_admin());
drop policy if exists membros_admin_atualiza on public.membros_cliente;
create policy membros_admin_atualiza on public.membros_cliente for update to authenticated using (public.eh_admin()) with check (public.eh_admin());
drop policy if exists membros_admin_apaga on public.membros_cliente;
create policy membros_admin_apaga on public.membros_cliente for delete to authenticated using (public.eh_admin());

-- questionários: admin cria e apaga; membro lê os da própria conta e muda o status (coluna liberada acima)
drop policy if exists questionarios_ler on public.questionarios;
create policy questionarios_ler on public.questionarios for select to authenticated
  using (public.eh_admin() or public.eh_membro(cliente_id));
drop policy if exists questionarios_admin_insere on public.questionarios;
create policy questionarios_admin_insere on public.questionarios for insert to authenticated with check (public.eh_admin());
drop policy if exists questionarios_atualiza on public.questionarios;
create policy questionarios_atualiza on public.questionarios for update to authenticated
  using (public.eh_admin() or public.eh_membro(cliente_id))
  with check (public.eh_admin() or public.eh_membro(cliente_id));
drop policy if exists questionarios_admin_apaga on public.questionarios;
create policy questionarios_admin_apaga on public.questionarios for delete to authenticated using (public.eh_admin());

-- respostas: lê quem vê o questionário; escreve admin sempre e membro enquanto não enviado
drop policy if exists respostas_ler on public.respostas;
create policy respostas_ler on public.respostas for select to authenticated using (public.pode_ver_questionario(questionario_id));
drop policy if exists respostas_insere on public.respostas;
create policy respostas_insere on public.respostas for insert to authenticated with check (public.pode_escrever_resposta(questionario_id));
drop policy if exists respostas_atualiza on public.respostas;
create policy respostas_atualiza on public.respostas for update to authenticated
  using (public.pode_escrever_resposta(questionario_id)) with check (public.pode_escrever_resposta(questionario_id));

-- artefatos: membro lê os da própria conta; só admin escreve
drop policy if exists artefatos_ler on public.artefatos;
create policy artefatos_ler on public.artefatos for select to authenticated using (public.eh_admin() or public.eh_membro(cliente_id));
drop policy if exists artefatos_admin_insere on public.artefatos;
create policy artefatos_admin_insere on public.artefatos for insert to authenticated with check (public.eh_admin());
drop policy if exists artefatos_admin_atualiza on public.artefatos;
create policy artefatos_admin_atualiza on public.artefatos for update to authenticated using (public.eh_admin()) with check (public.eh_admin());
drop policy if exists artefatos_admin_apaga on public.artefatos;
create policy artefatos_admin_apaga on public.artefatos for delete to authenticated using (public.eh_admin());

-- ============================================================
-- 5. arquivos (Storage): bucket PRIVADO, 20 MB por arquivo, só md, html e pdf
-- ============================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('artefatos', 'artefatos', false, 20971520, array['text/markdown', 'text/plain', 'text/html', 'application/pdf'])
on conflict (id) do update
  set public = false, file_size_limit = 20971520,
      allowed_mime_types = array['text/markdown', 'text/plain', 'text/html', 'application/pdf'];

-- a primeira pasta do caminho é o id do cliente; só quem é membro dele (ou admin) lê; só admin escreve
create or replace function public.pode_ler_objeto(nome text)
returns boolean language sql stable security definer set search_path = public
as $$
  select public.eh_admin() or case
    when split_part(nome, '/', 1) ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    then public.eh_membro(split_part(nome, '/', 1)::uuid)
    else false end
$$;
revoke all on function public.pode_ler_objeto(text) from public, anon;
grant execute on function public.pode_ler_objeto(text) to authenticated;

drop policy if exists artefatos_obj_ler on storage.objects;
create policy artefatos_obj_ler on storage.objects for select to authenticated
  using (bucket_id = 'artefatos' and public.pode_ler_objeto(name));
drop policy if exists artefatos_obj_insere on storage.objects;
create policy artefatos_obj_insere on storage.objects for insert to authenticated
  with check (bucket_id = 'artefatos' and public.eh_admin());
drop policy if exists artefatos_obj_atualiza on storage.objects;
create policy artefatos_obj_atualiza on storage.objects for update to authenticated
  using (bucket_id = 'artefatos' and public.eh_admin()) with check (bucket_id = 'artefatos' and public.eh_admin());
drop policy if exists artefatos_obj_apaga on storage.objects;
create policy artefatos_obj_apaga on storage.objects for delete to authenticated
  using (bucket_id = 'artefatos' and public.eh_admin());

-- ============================================================
-- 6. primeiro admin: trocar pelo e-mail da Mozi e rodar SEPARADO (não deixar o e-mail real no repositório)
-- ============================================================
-- insert into public.admins (email) values (lower('COLE-AQUI-O-EMAIL-DA-MOZI')) on conflict do nothing;
