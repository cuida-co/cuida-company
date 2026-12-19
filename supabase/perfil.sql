-- cuida: perfil de quem entra (login único do Embalo). Rodar INTEIRO no SQL Editor DEPOIS de supabase/clientes.sql
-- (idempotente: pode rodar de novo). Se rodar o clientes.sql outra vez, rode este em seguida: ele reaplica a regra de cliente ativo.
--
-- O que cada bloco faz:
--   1. clientes ganha `status` ('ativo' | 'encerrado') e `encerrado_em` (data do distrato). Quem já existe fica 'ativo'.
--   2. cuida.cliente_ativo(uuid): diz se o contrato daquela conta está ativo.
--   3. cuida.meu_perfil(): devolve o perfil de quem está logado, calculado SÓ pelo e-mail verificado do token
--      (nunca por campo que o usuário possa editar):
--        {"tipo":"admin"|"empresa"|"pessoa", "acesso":"total"|"leitura", "encerrado_em":null|"AAAA-MM-DD",
--         "clientes":[{"id","slug","nome","status"}]}
--      admin   = e-mail em cuida.admins (acesso total; a lista de clientes vem vazia, o admin já lê todos pela RLS).
--      empresa = e-mail em cuida.membros_cliente. Acesso "total" se ao menos um cliente ligado está 'ativo'; senão "leitura"
--                e `encerrado_em` = distrato mais recente (dados travados nessa data).
--      pessoa  = nenhum dos dois: acesso "total" (as regras de assinatura do Embalo valem lá), clientes [].
--   4. Escrita de cliente encerrado fica bloqueada no banco: resposta de questionário e mudança de status do questionário
--      exigem cliente ativo para membro. Admin continua podendo tudo.

-- ============================================================
-- 1. colunas em cuida.clientes
-- ============================================================
alter table cuida.clientes add column if not exists status text not null default 'ativo';
alter table cuida.clientes add column if not exists encerrado_em date;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'clientes_status_check' and conrelid = 'cuida.clientes'::regclass) then
    alter table cuida.clientes add constraint clientes_status_check check (status in ('ativo', 'encerrado'));
  end if;
end $$;

-- ============================================================
-- 2. cliente ativo?
-- ============================================================
create or replace function cuida.cliente_ativo(cliente uuid)
returns boolean language sql stable security definer set search_path = cuida
as $$ select exists (select 1 from cuida.clientes c
                    where c.id = cliente and c.status = 'ativo'
                      and (cuida.eh_admin() or cuida.eh_membro(cliente))) $$;  -- só responde para quem é admin ou membro daquela conta

revoke all on function cuida.cliente_ativo(uuid) from public, anon;
grant execute on function cuida.cliente_ativo(uuid) to authenticated, service_role;

-- ============================================================
-- 3. perfil de quem está logado
-- ============================================================
create or replace function cuida.meu_perfil()
returns jsonb language plpgsql stable security definer set search_path = cuida
as $$
declare
  em text := cuida.email_do_login();
  lista jsonb;
  qtd int;
  ativos int;
  fim date;
begin
  if em is null then
    return jsonb_build_object('tipo', 'pessoa', 'acesso', 'total', 'encerrado_em', null, 'clientes', '[]'::jsonb);
  end if;

  if exists (select 1 from cuida.admins a where a.email = em) then
    return jsonb_build_object('tipo', 'admin', 'acesso', 'total', 'encerrado_em', null, 'clientes', '[]'::jsonb);
  end if;

  select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'slug', c.slug, 'nome', c.nome, 'status', c.status) order by c.nome), '[]'::jsonb),
         count(*), count(*) filter (where c.status = 'ativo'), max(c.encerrado_em) filter (where c.status = 'encerrado')
    into lista, qtd, ativos, fim
    from cuida.membros_cliente m
    join cuida.clientes c on c.id = m.cliente_id
   where m.email = em;

  if qtd = 0 then
    return jsonb_build_object('tipo', 'pessoa', 'acesso', 'total', 'encerrado_em', null, 'clientes', '[]'::jsonb);
  end if;

  if ativos > 0 then
    return jsonb_build_object('tipo', 'empresa', 'acesso', 'total', 'encerrado_em', null, 'clientes', lista);
  end if;

  return jsonb_build_object('tipo', 'empresa', 'acesso', 'leitura', 'encerrado_em', fim, 'clientes', lista);
end $$;

revoke all on function cuida.meu_perfil() from public, anon;
grant execute on function cuida.meu_perfil() to authenticated, service_role;

-- ============================================================
-- 4. cliente encerrado só lê
-- ============================================================
-- membro só escreve resposta enquanto o questionário NÃO está enviado E o cliente está ativo; admin sempre
create or replace function cuida.pode_escrever_resposta(q uuid)
returns boolean language sql stable security definer set search_path = cuida
as $$
  select cuida.eh_admin() or exists (
    select 1 from cuida.questionarios z
    where z.id = q and z.status <> 'enviado' and cuida.eh_membro(z.cliente_id) and cuida.cliente_ativo(z.cliente_id))
$$;

-- membro só muda o status (enviar/reabrir) com o cliente ativo; admin sempre
drop policy if exists questionarios_atualiza on cuida.questionarios;
create policy questionarios_atualiza on cuida.questionarios for update to authenticated
  using (cuida.eh_admin() or (cuida.eh_membro(cliente_id) and cuida.cliente_ativo(cliente_id)))
  with check (cuida.eh_admin() or (cuida.eh_membro(cliente_id) and cuida.cliente_ativo(cliente_id)));
