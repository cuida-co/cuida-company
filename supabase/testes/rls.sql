-- cuida: testes das políticas de acesso (RLS) da área de clientes.
-- Roda no SQL Editor do Supabase (tudo dentro de uma transação que termina em ROLLBACK: não deixa dado) ou no
-- Postgres local via supabase/testes/rodar-local.sh. Cada bloco imprime "ok: ..." ou aborta com "FALHA: ...".
-- Regra de ouro: cliente A nunca lê nem escreve nada do cliente B.

begin;

-- ---------- dados de teste (criados como dono, sem passar pela RLS) ----------
insert into public.admins (email) values ('admin@teste.dev');
insert into public.clientes (id, slug, nome) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'cliente-a', 'Cliente A'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'cliente-b', 'Cliente B');
insert into public.membros_cliente (cliente_id, email) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'a@teste.dev'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'b@teste.dev');
insert into public.questionarios (id, cliente_id, codigo, titulo) values
  ('a1000000-0000-4000-8000-000000000001', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'diag', 'Diagnóstico A'),
  ('b1000000-0000-4000-8000-000000000001', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'diag', 'Diagnóstico B');
insert into public.respostas (questionario_id, campo, valor) values
  ('b1000000-0000-4000-8000-000000000001', 'f1', 'segredo do B');
insert into public.artefatos (id, cliente_id, titulo, tipo, caminho) values
  ('a2000000-0000-4000-8000-000000000001', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Mapa A', 'md', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/mapa.md'),
  ('b2000000-0000-4000-8000-000000000001', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'Mapa B', 'md', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb/mapa.md');
insert into storage.objects (bucket_id, name, owner) values
  ('artefatos', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/mapa.md', null),
  ('artefatos', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb/mapa.md', null);

-- ---------- 1. visitante sem login (anon) ----------
set local role anon;
do $$
begin
  begin perform 1 from public.clientes; raise exception 'FALHA: anon leu clientes';
  exception when insufficient_privilege then null; end;
  begin perform 1 from public.respostas; raise exception 'FALHA: anon leu respostas';
  exception when insufficient_privilege then null; end;
  begin perform 1 from public.artefatos; raise exception 'FALHA: anon leu artefatos';
  exception when insufficient_privilege then null; end;
  begin perform public.eh_admin(); raise exception 'FALHA: anon executou eh_admin';
  exception when insufficient_privilege then null; end;
  raise notice 'ok: anon não lê nada';
end $$;
reset role;

-- ---------- 2. cliente A ----------
select set_config('request.jwt.claims', '{"role":"authenticated","email":"a@teste.dev"}', true);
set local role authenticated;
do $$
declare n int;
begin
  select count(*) into n from public.clientes;
  if n <> 1 then raise exception 'FALHA: A vê % clientes (esperado 1)', n; end if;
  select count(*) into n from public.clientes where slug = 'cliente-b';
  if n <> 0 then raise exception 'FALHA: A vê o cliente B'; end if;
  select count(*) into n from public.questionarios where cliente_id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  if n <> 0 then raise exception 'FALHA: A vê questionário do B'; end if;
  select count(*) into n from public.respostas;
  if n <> 0 then raise exception 'FALHA: A vê % respostas do B', n; end if;
  select count(*) into n from public.artefatos;
  if n <> 1 then raise exception 'FALHA: A vê % artefatos (esperado 1)', n; end if;
  select count(*) into n from public.membros_cliente;
  if n <> 1 then raise exception 'FALHA: A vê % membros (esperado 1, ele mesmo)', n; end if;
  select count(*) into n from public.admins;
  if n <> 0 then raise exception 'FALHA: A lê a tabela de admins'; end if;
  select count(*) into n from storage.objects where bucket_id = 'artefatos';
  if n <> 1 then raise exception 'FALHA: A vê % arquivos (esperado 1)', n; end if;
  select count(*) into n from storage.objects where name like 'bbbbbbbb%';
  if n <> 0 then raise exception 'FALHA: A vê arquivo do B'; end if;
  raise notice 'ok: A só enxerga a própria conta (clientes, questionários, respostas, artefatos, membros, arquivos)';
end $$;

do $$
begin
  begin insert into public.respostas (questionario_id, campo, valor) values ('b1000000-0000-4000-8000-000000000001', 'f2', 'invasão');
    raise exception 'FALHA: A escreveu resposta no questionário do B';
  exception when insufficient_privilege then null; end;
  begin insert into public.clientes (slug, nome) values ('invasor', 'Invasor'); raise exception 'FALHA: cliente criou cliente';
  exception when insufficient_privilege then null; end;
  begin insert into public.membros_cliente (cliente_id, email) values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'intruso@teste.dev'); raise exception 'FALHA: cliente adicionou membro';
  exception when insufficient_privilege then null; end;
  begin insert into public.questionarios (cliente_id, codigo, titulo) values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'x', 'x'); raise exception 'FALHA: cliente criou questionário';
  exception when insufficient_privilege then null; end;
  begin insert into public.artefatos (cliente_id, titulo, tipo, caminho) values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'x', 'md', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/x.md'); raise exception 'FALHA: cliente criou artefato';
  exception when insufficient_privilege then null; end;
  begin insert into storage.objects (bucket_id, name) values ('artefatos', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/x.md'); raise exception 'FALHA: cliente subiu arquivo';
  exception when insufficient_privilege then null; end;
  begin update public.questionarios set titulo = 'trocado' where id = 'a1000000-0000-4000-8000-000000000001'; raise exception 'FALHA: cliente mudou o título do questionário';
  exception when insufficient_privilege then null; end;
  raise notice 'ok: A não escreve no B nem cria cliente, membro, questionário, artefato ou arquivo';
end $$;

do $$
declare n int; quem text; st text;
begin
  -- escreve a própria resposta; o gatilho carimba o e-mail e passa o questionário para "em andamento"
  insert into public.respostas (questionario_id, campo, valor, atualizado_por) values ('a1000000-0000-4000-8000-000000000001', 'f1', 'minha resposta', 'falso@teste.dev');
  select atualizado_por into quem from public.respostas where campo = 'f1';
  if quem <> 'a@teste.dev' then raise exception 'FALHA: atualizado_por foi %, devia ser o e-mail do login', quem; end if;
  select status into st from public.questionarios where id = 'a1000000-0000-4000-8000-000000000001';
  if st <> 'em_andamento' then raise exception 'FALHA: status %, esperado em_andamento', st; end if;
  -- edita (upsert)
  insert into public.respostas (questionario_id, campo, valor) values ('a1000000-0000-4000-8000-000000000001', 'f1', 'editada')
    on conflict (questionario_id, campo) do update set valor = excluded.valor;
  select count(*) into n from public.respostas where valor = 'editada';
  if n <> 1 then raise exception 'FALHA: upsert não gravou'; end if;
  -- atualizar questionário do B não pega nenhuma linha
  update public.questionarios set status = 'enviado' where id = 'b1000000-0000-4000-8000-000000000001';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FALHA: A mudou o status do questionário do B'; end if;
  -- envia o próprio; depois disso não escreve mais
  update public.questionarios set status = 'enviado' where id = 'a1000000-0000-4000-8000-000000000001';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'FALHA: A não conseguiu enviar o próprio questionário'; end if;
  begin
    update public.respostas set valor = 'depois de enviar' where questionario_id = 'a1000000-0000-4000-8000-000000000001' and campo = 'f1';
    get diagnostics n = row_count;
    if n <> 0 then raise exception 'FALHA: A editou resposta de questionário enviado'; end if;
  exception when insufficient_privilege then null; end;
  begin
    insert into public.respostas (questionario_id, campo, valor) values ('a1000000-0000-4000-8000-000000000001', 'f9', 'tarde');
    raise exception 'FALHA: A criou resposta em questionário enviado';
  exception when insufficient_privilege then null; end;
  -- reabre e volta a escrever
  update public.questionarios set status = 'em_andamento' where id = 'a1000000-0000-4000-8000-000000000001';
  update public.respostas set valor = 'de novo' where questionario_id = 'a1000000-0000-4000-8000-000000000001' and campo = 'f1';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'FALHA: A não editou depois de reabrir'; end if;
  raise notice 'ok: A grava e edita as próprias respostas, o e-mail vem do login, enviado trava e reabrir libera';
end $$;
reset role;

-- ---------- 3. e-mail logado sem conta ----------
select set_config('request.jwt.claims', '{"role":"authenticated","email":"estranho@teste.dev"}', true);
set local role authenticated;
do $$
declare n int;
begin
  select count(*) into n from public.clientes; if n <> 0 then raise exception 'FALHA: estranho vê clientes'; end if;
  select count(*) into n from public.questionarios; if n <> 0 then raise exception 'FALHA: estranho vê questionários'; end if;
  select count(*) into n from public.artefatos; if n <> 0 then raise exception 'FALHA: estranho vê artefatos'; end if;
  select count(*) into n from storage.objects where bucket_id = 'artefatos'; if n <> 0 then raise exception 'FALHA: estranho vê arquivos'; end if;
  raise notice 'ok: e-mail logado sem conta não vê nada';
end $$;
reset role;

-- ---------- 4. login sem e-mail no token ----------
select set_config('request.jwt.claims', '{"role":"authenticated"}', true);
set local role authenticated;
do $$
declare n int;
begin
  select count(*) into n from public.clientes; if n <> 0 then raise exception 'FALHA: token sem e-mail vê clientes'; end if;
  raise notice 'ok: token sem e-mail não vê nada';
end $$;
reset role;

-- ---------- 5. admin ----------
select set_config('request.jwt.claims', '{"role":"authenticated","email":"Admin@Teste.dev"}', true);   -- maiúscula de propósito
set local role authenticated;
do $$
declare n int;
begin
  select count(*) into n from public.clientes; if n <> 2 then raise exception 'FALHA: admin vê % clientes (esperado 2)', n; end if;
  select count(*) into n from public.artefatos; if n <> 2 then raise exception 'FALHA: admin vê % artefatos', n; end if;
  select count(*) into n from storage.objects where bucket_id = 'artefatos'; if n <> 2 then raise exception 'FALHA: admin vê % arquivos', n; end if;
  insert into public.clientes (slug, nome) values ('cliente-c', 'Cliente C');
  insert into public.membros_cliente (cliente_id, email) select id, 'c@teste.dev' from public.clientes where slug = 'cliente-c';
  insert into public.respostas (questionario_id, campo, valor) values ('b1000000-0000-4000-8000-000000000001', 'f2', 'preenchido na call');
  -- admin escreve mesmo com questionário enviado
  update public.questionarios set status = 'enviado' where id = 'b1000000-0000-4000-8000-000000000001';
  update public.respostas set valor = 'ajuste do admin' where questionario_id = 'b1000000-0000-4000-8000-000000000001' and campo = 'f2';
  get diagnostics n = row_count; if n <> 1 then raise exception 'FALHA: admin não editou questionário enviado'; end if;
  insert into storage.objects (bucket_id, name) values ('artefatos', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/novo.html');
  select count(*) into n from public.admins; if n <> 1 then raise exception 'FALHA: admin não lê a lista de admins'; end if;
  begin insert into public.admins (email) values ('outro@teste.dev'); raise exception 'FALHA: admin se promoveu pela API';
  exception when insufficient_privilege then null; end;
  raise notice 'ok: admin (e-mail case-insensitive) lê tudo, cria cliente e membro, preenche pelo cliente, sobe arquivo; não cria admin pela API';
end $$;
reset role;

-- ---------- 6. cliente C (criado pelo admin) só vê a própria conta nova ----------
select set_config('request.jwt.claims', '{"role":"authenticated","email":"c@teste.dev"}', true);
set local role authenticated;
do $$
declare n int;
begin
  select count(*) into n from public.clientes; if n <> 1 then raise exception 'FALHA: C vê % clientes', n; end if;
  select count(*) into n from public.respostas; if n <> 0 then raise exception 'FALHA: C vê respostas alheias'; end if;
  raise notice 'ok: membro adicionado pelo admin vê só a conta dele';
end $$;
reset role;

rollback;
