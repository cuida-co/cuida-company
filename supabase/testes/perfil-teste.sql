-- cuida: testes de cuida.meu_perfil() e da regra "cliente encerrado só lê" (supabase/perfil.sql).
-- Termina em ROLLBACK: não deixa dado. Roda depois de clientes.sql e perfil.sql (ver rodar-local.sh).
begin;

insert into cuida.admins (email) values ('admin-p@teste.dev');
insert into cuida.clientes (id, slug, nome, status, encerrado_em) values
  ('aaaaaaaa-0000-4aaa-8aaa-aaaaaaaaaaaa', 'perfil-ativo', 'Empresa Ativa', 'ativo', null),
  ('bbbbbbbb-0000-4bbb-8bbb-bbbbbbbbbbbb', 'perfil-enc-1', 'Empresa Encerrada Um', 'encerrado', '2026-06-30'),
  ('cccccccc-0000-4ccc-8ccc-cccccccccccc', 'perfil-enc-2', 'Empresa Encerrada Dois', 'encerrado', '2026-11-15');
insert into cuida.membros_cliente (cliente_id, email) values
  ('aaaaaaaa-0000-4aaa-8aaa-aaaaaaaaaaaa', 'ativa@teste.dev'),
  ('bbbbbbbb-0000-4bbb-8bbb-bbbbbbbbbbbb', 'encerrada@teste.dev'),
  ('cccccccc-0000-4ccc-8ccc-cccccccccccc', 'encerrada@teste.dev'),
  ('aaaaaaaa-0000-4aaa-8aaa-aaaaaaaaaaaa', 'mista@teste.dev'),
  ('bbbbbbbb-0000-4bbb-8bbb-bbbbbbbbbbbb', 'mista@teste.dev'),
  ('aaaaaaaa-0000-4aaa-8aaa-aaaaaaaaaaaa', 'admin-p@teste.dev');
insert into cuida.questionarios (id, cliente_id, codigo, titulo) values
  ('a1000000-0000-4000-8000-0000000000a1', 'aaaaaaaa-0000-4aaa-8aaa-aaaaaaaaaaaa', 'diag', 'Diag ativa'),
  ('b1000000-0000-4000-8000-0000000000b1', 'bbbbbbbb-0000-4bbb-8bbb-bbbbbbbbbbbb', 'diag', 'Diag encerrada');

-- admin (também aparece como membro: admin ganha)
select set_config('request.jwt.claims', '{"role":"authenticated","email":"Admin-P@teste.dev"}', true);
set local role authenticated;
do $$
declare p jsonb;
begin
  p := cuida.meu_perfil();
  if p->>'tipo' <> 'admin' or p->>'acesso' <> 'total' or p->'encerrado_em' <> 'null'::jsonb or jsonb_array_length(p->'clientes') <> 0 then
    raise exception 'FALHA: perfil do admin: %', p;
  end if;
  raise notice 'ok: meu_perfil admin';
end $$;
reset role;

-- empresa ativa
select set_config('request.jwt.claims', '{"role":"authenticated","email":"ativa@teste.dev"}', true);
set local role authenticated;
do $$
declare p jsonb; n int;
begin
  p := cuida.meu_perfil();
  if p->>'tipo' <> 'empresa' or p->>'acesso' <> 'total' or p->'encerrado_em' <> 'null'::jsonb then raise exception 'FALHA: perfil da empresa ativa: %', p; end if;
  if jsonb_array_length(p->'clientes') <> 1 or p->'clientes'->0->>'status' <> 'ativo' or p->'clientes'->0->>'slug' <> 'perfil-ativo' then raise exception 'FALHA: clientes da empresa ativa: %', p; end if;
  insert into cuida.respostas (questionario_id, campo, valor) values ('a1000000-0000-4000-8000-0000000000a1', 'f1', 'ok');
  update cuida.questionarios set status = 'em_andamento' where id = 'a1000000-0000-4000-8000-0000000000a1';
  get diagnostics n = row_count; if n <> 1 then raise exception 'FALHA: empresa ativa não mudou status'; end if;
  raise notice 'ok: meu_perfil empresa ativa; escreve resposta e muda status';
end $$;
reset role;

-- empresa encerrada (dois contratos encerrados: vale o distrato mais recente)
select set_config('request.jwt.claims', '{"role":"authenticated","email":"encerrada@teste.dev"}', true);
set local role authenticated;
do $$
declare p jsonb; n int;
begin
  p := cuida.meu_perfil();
  if p->>'tipo' <> 'empresa' or p->>'acesso' <> 'leitura' or p->>'encerrado_em' <> '2026-11-15' then raise exception 'FALHA: perfil da empresa encerrada: %', p; end if;
  if jsonb_array_length(p->'clientes') <> 2 then raise exception 'FALHA: clientes da encerrada: %', p; end if;
  select count(*) into n from cuida.questionarios; if n <> 1 then raise exception 'FALHA: encerrada deveria seguir lendo (viu %)', n; end if;
  begin
    insert into cuida.respostas (questionario_id, campo, valor) values ('b1000000-0000-4000-8000-0000000000b1', 'f1', 'nao pode');
    raise exception 'FALHA: encerrada escreveu resposta';
  exception when insufficient_privilege then null; when others then if sqlerrm like 'FALHA%' then raise; end if; end;
  update cuida.questionarios set status = 'enviado' where id = 'b1000000-0000-4000-8000-0000000000b1';
  get diagnostics n = row_count; if n <> 0 then raise exception 'FALHA: encerrada mudou status'; end if;
  raise notice 'ok: meu_perfil empresa encerrada (leitura, distrato mais recente); lê, não escreve';
end $$;
reset role;

-- empresa com um contrato ativo e um encerrado continua com acesso total
select set_config('request.jwt.claims', '{"role":"authenticated","email":"mista@teste.dev"}', true);
set local role authenticated;
do $$
declare p jsonb;
begin
  p := cuida.meu_perfil();
  if p->>'tipo' <> 'empresa' or p->>'acesso' <> 'total' or p->'encerrado_em' <> 'null'::jsonb or jsonb_array_length(p->'clientes') <> 2 then raise exception 'FALHA: perfil da empresa mista: %', p; end if;
  raise notice 'ok: meu_perfil empresa com um contrato ativo segue total';
end $$;
reset role;

-- pessoa (logada, sem conta) e token sem e-mail
select set_config('request.jwt.claims', '{"role":"authenticated","email":"qualquer@teste.dev"}', true);
set local role authenticated;
do $$
declare p jsonb;
begin
  p := cuida.meu_perfil();
  if p->>'tipo' <> 'pessoa' or p->>'acesso' <> 'total' or jsonb_array_length(p->'clientes') <> 0 then raise exception 'FALHA: perfil da pessoa: %', p; end if;
  raise notice 'ok: meu_perfil pessoa';
end $$;
reset role;

select set_config('request.jwt.claims', '{"role":"authenticated","sub":"11111111-1111-4111-8111-111111111111"}', true);
set local role authenticated;
do $$
declare p jsonb;
begin
  p := cuida.meu_perfil();
  if p->>'tipo' <> 'pessoa' then raise exception 'FALHA: token sem e-mail virou %', p; end if;
  raise notice 'ok: token sem e-mail é pessoa';
end $$;
reset role;

-- anon não executa
set local role anon;
do $$
begin
  begin perform cuida.meu_perfil(); raise exception 'FALHA: anon executou meu_perfil';
  exception when insufficient_privilege then null; end;
  raise notice 'ok: anon não executa meu_perfil';
end $$;
reset role;

rollback;
