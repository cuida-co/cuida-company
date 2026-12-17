-- cuida: testes das políticas de acesso (RLS) da área de clientes e das demandas internas (admin-only).
-- Roda no SQL Editor do Supabase (tudo dentro de uma transação que termina em ROLLBACK: não deixa dado) ou no
-- Postgres local via supabase/testes/rodar-local.sh. Pode rodar num banco com dados reais: as contagens do admin só olham as linhas de teste. Cada bloco imprime "ok: ..." ou aborta com "FALHA: ...".
-- Regra de ouro: cliente A nunca lê nem escreve nada do cliente B.

begin;

-- ---------- dados de teste (criados como dono, sem passar pela RLS) ----------
insert into cuida.admins (email) values ('admin@teste.dev');
insert into cuida.clientes (id, slug, nome) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'cliente-a', 'Cliente A'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'cliente-b', 'Cliente B');
insert into cuida.membros_cliente (cliente_id, email) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'a@teste.dev'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'b@teste.dev');
insert into cuida.questionarios (id, cliente_id, codigo, titulo) values
  ('a1000000-0000-4000-8000-000000000001', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'diag', 'Diagnóstico A'),
  ('b1000000-0000-4000-8000-000000000001', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'diag', 'Diagnóstico B');
insert into cuida.respostas (questionario_id, campo, valor) values
  ('b1000000-0000-4000-8000-000000000001', 'f1', 'segredo do B');
insert into cuida.apps (id, cliente_id, titulo, tipo, caminho) values
  ('a2000000-0000-4000-8000-000000000001', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'App A', 'html', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/app.html'),
  ('a2000000-0000-4000-8000-000000000002', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Doc interno A', 'md', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/doc.md'),
  ('a2000000-0000-4000-8000-000000000003', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Doc PDF A', 'pdf', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/doc.pdf'),
  ('b2000000-0000-4000-8000-000000000001', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'App B', 'html', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb/app.html'),
  ('b2000000-0000-4000-8000-000000000002', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'Doc interno B', 'md', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb/doc.md');
insert into cuida.sistemas (id, cliente_id, slug, nome, descricao, url, modo_abertura, status, icone, ordem) values
  ('a3000000-0000-4000-8000-000000000001', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'ether', 'Ether', 'Painel de organização diária.', 'https://akasa-v1-app.vercel.app/', 'nova_aba', 'ativo', 'painel', 1),
  ('a3000000-0000-4000-8000-000000000002', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'painel-pausado', 'Agente WhatsApp', 'Atendimento automático.', 'https://exemplo.cuidacompany.com.br/wa', 'nova_aba', 'pausado', 'mensagens', 2),
  ('b3000000-0000-4000-8000-000000000001', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'orbitas', 'Órbitas', 'Leitura de mapa astral.', 'https://orbitas.app.br', 'nova_aba', 'ativo', 'estrela', 1);
insert into cuida.demandas (id, slug, titulo, projeto, corpo_md) values
  ('d0000000-0000-4000-8000-000000000001', 'demanda-interna', 'Demanda interna da Mozi', 'Cuida', 'texto interno');
insert into cuida.projetos (id, slug, cliente_id, nome, horas_semana, valor_contrato) values
  ('e0000000-0000-4000-8000-000000000001', 'proj-teste-a', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Projeto Interno A', 4, 3500);
insert into cuida.negocios (id, cliente_id, nome, etapa, valor_setup) values
  ('e1000000-0000-4000-8000-000000000001', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Proposta Teste A', 'proposta', 5000);
insert into cuida.cobrancas (id, cliente_id, projeto_id, descricao, valor, vencimento, status) values
  ('e2000000-0000-4000-8000-000000000001', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'e0000000-0000-4000-8000-000000000001', 'Parcela teste', 1500, '2026-12-20', 'a_vencer');
insert into cuida.custos_fixos (id, nome, categoria, valor_mensal) values
  ('e3000000-0000-4000-8000-000000000001', 'Ferramenta teste', 'ia', 120);
insert into storage.objects (bucket_id, name, owner) values
  ('cuida-clientes', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/app.html', null),
  ('cuida-clientes', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/doc.md', null),
  ('cuida-clientes', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/doc.pdf', null),
  ('cuida-clientes', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb/app.html', null),
  ('cuida-clientes', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb/doc.md', null);

-- ---------- 1. visitante sem login (anon) ----------
set local role anon;
do $$
begin
  begin perform 1 from cuida.clientes; raise exception 'FALHA: anon leu clientes';
  exception when insufficient_privilege then null; end;
  begin perform 1 from cuida.respostas; raise exception 'FALHA: anon leu respostas';
  exception when insufficient_privilege then null; end;
  begin perform 1 from cuida.apps; raise exception 'FALHA: anon leu apps';
  exception when insufficient_privilege then null; end;
  begin perform 1 from cuida.sistemas; raise exception 'FALHA: anon leu sistemas';
  exception when insufficient_privilege then null; end;
  begin perform 1 from cuida.demandas; raise exception 'FALHA: anon leu demandas';
  exception when insufficient_privilege then null; end;
  begin perform 1 from cuida.projetos; raise exception 'FALHA: anon leu projetos';
  exception when insufficient_privilege then null; end;
  begin perform 1 from cuida.negocios; raise exception 'FALHA: anon leu negocios';
  exception when insufficient_privilege then null; end;
  begin perform 1 from cuida.cobrancas; raise exception 'FALHA: anon leu cobrancas';
  exception when insufficient_privilege then null; end;
  begin perform 1 from cuida.custos_fixos; raise exception 'FALHA: anon leu custos_fixos';
  exception when insufficient_privilege then null; end;
  begin perform 1 from cuida.config_negocio; raise exception 'FALHA: anon leu config_negocio';
  exception when insufficient_privilege then null; end;
  begin perform cuida.eh_admin(); raise exception 'FALHA: anon executou eh_admin';
  exception when insufficient_privilege then null; end;
  raise notice 'ok: anon não lê nada';
end $$;
reset role;

-- ---------- 2. cliente A ----------
-- (as demandas internas ficam fora do alcance de qualquer cliente: bloco 2b logo abaixo)
select set_config('request.jwt.claims', '{"role":"authenticated","email":"a@teste.dev"}', true);
set local role authenticated;
do $$
declare n int;
begin
  select count(*) into n from cuida.clientes;
  if n <> 1 then raise exception 'FALHA: A vê % clientes (esperado 1)', n; end if;
  select count(*) into n from cuida.clientes where slug = 'cliente-b';
  if n <> 0 then raise exception 'FALHA: A vê o cliente B'; end if;
  select count(*) into n from cuida.questionarios where cliente_id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  if n <> 0 then raise exception 'FALHA: A vê questionário do B'; end if;
  select count(*) into n from cuida.respostas;
  if n <> 0 then raise exception 'FALHA: A vê % respostas do B', n; end if;
  select count(*) into n from cuida.apps;
  if n <> 1 then raise exception 'FALHA: A vê % apps (esperado 1: só o html, docs são internos)', n; end if;
  select count(*) into n from cuida.apps where tipo <> 'html';
  if n <> 0 then raise exception 'FALHA: A vê % docs internos', n; end if;
  select count(*) into n from cuida.sistemas;
  if n <> 2 then raise exception 'FALHA: A vê % sistemas (esperado 2)', n; end if;
  select count(*) into n from cuida.sistemas where cliente_id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  if n <> 0 then raise exception 'FALHA: A vê sistema do B'; end if;
  select count(*) into n from cuida.membros_cliente;
  if n <> 1 then raise exception 'FALHA: A vê % membros (esperado 1, ele mesmo)', n; end if;
  select count(*) into n from cuida.admins;
  if n <> 0 then raise exception 'FALHA: A lê a tabela de admins'; end if;
  select count(*) into n from cuida.projetos; if n <> 0 then raise exception 'FALHA: A vê projetos internos'; end if;
  select count(*) into n from cuida.negocios; if n <> 0 then raise exception 'FALHA: A vê negocios internos'; end if;
  select count(*) into n from cuida.cobrancas; if n <> 0 then raise exception 'FALHA: A vê cobrancas internas'; end if;
  select count(*) into n from cuida.custos_fixos; if n <> 0 then raise exception 'FALHA: A vê custos_fixos internos'; end if;
  select count(*) into n from cuida.config_negocio; if n <> 0 then raise exception 'FALHA: A vê config_negocio'; end if;
  select count(*) into n from storage.objects where bucket_id = 'cuida-clientes';
  if n <> 1 then raise exception 'FALHA: A vê % arquivos (esperado 1: só o do app)', n; end if;
  select count(*) into n from storage.objects where name like '%/doc.%';
  if n <> 0 then raise exception 'FALHA: A lê arquivo de doc interno'; end if;
  select count(*) into n from storage.objects where name like 'bbbbbbbb%';
  if n <> 0 then raise exception 'FALHA: A vê arquivo do B'; end if;
  raise notice 'ok: A só enxerga a própria conta (clientes, questionários, respostas, apps, membros, arquivos) e nenhum doc interno';
end $$;

do $$
begin
  begin insert into cuida.respostas (questionario_id, campo, valor) values ('b1000000-0000-4000-8000-000000000001', 'f2', 'invasão');
    raise exception 'FALHA: A escreveu resposta no questionário do B';
  exception when insufficient_privilege then null; end;
  begin insert into cuida.clientes (slug, nome) values ('invasor', 'Invasor'); raise exception 'FALHA: cliente criou cliente';
  exception when insufficient_privilege then null; end;
  begin insert into cuida.membros_cliente (cliente_id, email) values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'intruso@teste.dev'); raise exception 'FALHA: cliente adicionou membro';
  exception when insufficient_privilege then null; end;
  begin insert into cuida.questionarios (cliente_id, codigo, titulo) values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'x', 'x'); raise exception 'FALHA: cliente criou questionário';
  exception when insufficient_privilege then null; end;
  begin insert into cuida.apps (cliente_id, titulo, tipo, caminho) values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'x', 'md', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/x.md'); raise exception 'FALHA: cliente criou app';
  exception when insufficient_privilege then null; end;
  begin insert into cuida.sistemas (cliente_id, slug, nome, url) values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'hack', 'Hack', 'https://exemplo.com'); raise exception 'FALHA: cliente criou sistema';
  exception when insufficient_privilege then null; end;
  update cuida.sistemas set status = 'ativo' where id = 'a3000000-0000-4000-8000-000000000002';
  if found then raise exception 'FALHA: cliente alterou próprio sistema'; end if;
  delete from cuida.sistemas where id = 'a3000000-0000-4000-8000-000000000001';
  if found then raise exception 'FALHA: cliente apagou próprio sistema'; end if;
  begin insert into storage.objects (bucket_id, name) values ('cuida-clientes', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/x.md'); raise exception 'FALHA: cliente subiu arquivo';
  exception when insufficient_privilege then null; end;
  begin update cuida.questionarios set titulo = 'trocado' where id = 'a1000000-0000-4000-8000-000000000001'; raise exception 'FALHA: cliente mudou o título do questionário';
  exception when insufficient_privilege then null; end;
  raise notice 'ok: A não escreve no B nem cria cliente, membro, questionário, app ou arquivo';
end $$;

do $$
declare n int; quem text; st text;
begin
  -- escreve a própria resposta; o gatilho carimba o e-mail e passa o questionário para "em andamento"
  insert into cuida.respostas (questionario_id, campo, valor, atualizado_por) values ('a1000000-0000-4000-8000-000000000001', 'f1', 'minha resposta', 'falso@teste.dev');
  select atualizado_por into quem from cuida.respostas where campo = 'f1';
  if quem <> 'a@teste.dev' then raise exception 'FALHA: atualizado_por foi %, devia ser o e-mail do login', quem; end if;
  select status into st from cuida.questionarios where id = 'a1000000-0000-4000-8000-000000000001';
  if st <> 'em_andamento' then raise exception 'FALHA: status %, esperado em_andamento', st; end if;
  -- edita (upsert)
  insert into cuida.respostas (questionario_id, campo, valor) values ('a1000000-0000-4000-8000-000000000001', 'f1', 'editada')
    on conflict (questionario_id, campo) do update set valor = excluded.valor;
  select count(*) into n from cuida.respostas where valor = 'editada';
  if n <> 1 then raise exception 'FALHA: upsert não gravou'; end if;
  -- atualizar questionário do B não pega nenhuma linha
  update cuida.questionarios set status = 'enviado' where id = 'b1000000-0000-4000-8000-000000000001';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FALHA: A mudou o status do questionário do B'; end if;
  -- envia o próprio; depois disso não escreve mais
  update cuida.questionarios set status = 'enviado' where id = 'a1000000-0000-4000-8000-000000000001';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'FALHA: A não conseguiu enviar o próprio questionário'; end if;
  begin
    update cuida.respostas set valor = 'depois de enviar' where questionario_id = 'a1000000-0000-4000-8000-000000000001' and campo = 'f1';
    get diagnostics n = row_count;
    if n <> 0 then raise exception 'FALHA: A editou resposta de questionário enviado'; end if;
  exception when insufficient_privilege then null; end;
  begin
    insert into cuida.respostas (questionario_id, campo, valor) values ('a1000000-0000-4000-8000-000000000001', 'f9', 'tarde');
    raise exception 'FALHA: A criou resposta em questionário enviado';
  exception when insufficient_privilege then null; end;
  -- reabre e volta a escrever
  update cuida.questionarios set status = 'em_andamento' where id = 'a1000000-0000-4000-8000-000000000001';
  update cuida.respostas set valor = 'de novo' where questionario_id = 'a1000000-0000-4000-8000-000000000001' and campo = 'f1';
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
  select count(*) into n from cuida.clientes; if n <> 0 then raise exception 'FALHA: estranho vê clientes'; end if;
  select count(*) into n from cuida.questionarios; if n <> 0 then raise exception 'FALHA: estranho vê questionários'; end if;
  select count(*) into n from cuida.apps; if n <> 0 then raise exception 'FALHA: estranho vê apps'; end if;
  select count(*) into n from cuida.sistemas; if n <> 0 then raise exception 'FALHA: estranho vê sistemas'; end if;
  select count(*) into n from storage.objects where bucket_id = 'cuida-clientes'; if n <> 0 then raise exception 'FALHA: estranho vê arquivos'; end if;
  select count(*) into n from cuida.demandas; if n <> 0 then raise exception 'FALHA: estranho vê demandas'; end if;
  select count(*) into n from cuida.projetos; if n <> 0 then raise exception 'FALHA: estranho vê projetos'; end if;
  select count(*) into n from cuida.negocios; if n <> 0 then raise exception 'FALHA: estranho vê negocios'; end if;
  select count(*) into n from cuida.cobrancas; if n <> 0 then raise exception 'FALHA: estranho vê cobrancas'; end if;
  select count(*) into n from cuida.custos_fixos; if n <> 0 then raise exception 'FALHA: estranho vê custos_fixos'; end if;
  select count(*) into n from cuida.config_negocio; if n <> 0 then raise exception 'FALHA: estranho vê config_negocio'; end if;
  begin insert into cuida.demandas (slug, titulo) values ('x', 'x'); raise exception 'FALHA: estranho criou demanda';
  exception when insufficient_privilege or check_violation then null; end;
  raise notice 'ok: e-mail logado sem conta não vê nada';
end $$;
reset role;

-- ---------- 4. login sem e-mail no token ----------
select set_config('request.jwt.claims', '{"role":"authenticated"}', true);
set local role authenticated;
do $$
declare n int;
begin
  select count(*) into n from cuida.clientes; if n <> 0 then raise exception 'FALHA: token sem e-mail vê clientes'; end if;
  select count(*) into n from cuida.demandas; if n <> 0 then raise exception 'FALHA: token sem e-mail vê demandas'; end if;
  raise notice 'ok: token sem e-mail não vê nada';
end $$;
reset role;

-- ---------- 5. admin ----------
select set_config('request.jwt.claims', '{"role":"authenticated","email":"Admin@Teste.dev"}', true);   -- maiúscula de propósito
set local role authenticated;
do $$
declare n int;
begin
  select count(*) into n from cuida.clientes where slug in ('cliente-a', 'cliente-b'); if n <> 2 then raise exception 'FALHA: admin vê % clientes de teste (esperado 2)', n; end if;
  select count(*) into n from cuida.apps where cliente_id in ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'); if n <> 5 then raise exception 'FALHA: admin vê % apps (esperado 5, docs inclusos)', n; end if;
  select count(*) into n from cuida.sistemas where cliente_id in ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'); if n <> 3 then raise exception 'FALHA: admin vê % sistemas (esperado 3)', n; end if;
  insert into cuida.sistemas (cliente_id, slug, nome, url, status, icone) values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'teste-adm', 'Sistema Admin', 'https://cuidacompany.com.br/plataformas/', 'em_implantacao', 'agentes');
  update cuida.sistemas set status = 'ativo' where cliente_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' and slug = 'teste-adm';
  get diagnostics n = row_count; if n <> 1 then raise exception 'FALHA: admin não atualizou sistema'; end if;
  begin insert into cuida.sistemas (cliente_id, slug, nome, url) values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'xss', 'XSS', 'javascript:alert(1)'); raise exception 'FALHA: aceitou URL javascript:';
  exception when check_violation then null; end;
  delete from cuida.sistemas where cliente_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' and slug = 'teste-adm';
  get diagnostics n = row_count; if n <> 1 then raise exception 'FALHA: admin não apagou sistema'; end if;
  select count(*) into n from storage.objects where bucket_id = 'cuida-clientes' and (name like 'aaaaaaaa-%' or name like 'bbbbbbbb-%'); if n <> 5 then raise exception 'FALHA: admin vê % arquivos (esperado 5, docs inclusos)', n; end if;
  insert into cuida.clientes (slug, nome) values ('cliente-c', 'Cliente C');
  insert into cuida.membros_cliente (cliente_id, email) select id, 'c@teste.dev' from cuida.clientes where slug = 'cliente-c';
  insert into cuida.respostas (questionario_id, campo, valor) values ('b1000000-0000-4000-8000-000000000001', 'f2', 'preenchido na call');
  -- admin escreve mesmo com questionário enviado
  update cuida.questionarios set status = 'enviado' where id = 'b1000000-0000-4000-8000-000000000001';
  update cuida.respostas set valor = 'ajuste do admin' where questionario_id = 'b1000000-0000-4000-8000-000000000001' and campo = 'f2';
  get diagnostics n = row_count; if n <> 1 then raise exception 'FALHA: admin não editou questionário enviado'; end if;
  insert into storage.objects (bucket_id, name) values ('cuida-clientes', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/novo.html');
  select count(*) into n from cuida.demandas where slug = 'demanda-interna'; if n <> 1 then raise exception 'FALHA: admin não vê a demanda de teste'; end if;
  select count(*) into n from cuida.projetos where slug = 'proj-teste-a'; if n <> 1 then raise exception 'FALHA: admin não vê projeto de teste'; end if;
  select count(*) into n from cuida.negocios where id = 'e1000000-0000-4000-8000-000000000001'; if n <> 1 then raise exception 'FALHA: admin não vê negócio de teste'; end if;
  select count(*) into n from cuida.cobrancas where id = 'e2000000-0000-4000-8000-000000000001'; if n <> 1 then raise exception 'FALHA: admin não vê cobrança de teste'; end if;
  select count(*) into n from cuida.custos_fixos where id = 'e3000000-0000-4000-8000-000000000001'; if n <> 1 then raise exception 'FALHA: admin não vê custo de teste'; end if;
  select count(*) into n from cuida.config_negocio where id = 'padrao'; if n <> 1 then raise exception 'FALHA: admin não vê config_negocio'; end if;
  update cuida.config_negocio set teto_horas_semana = 28 where id = 'padrao';
  get diagnostics n = row_count; if n <> 1 then raise exception 'FALHA: admin não atualizou config_negocio'; end if;
  insert into cuida.demandas (slug, titulo, projeto, status, prioridade) values ('nova-do-admin', 'Criada pelo admin', 'KIRA', 'em_andamento', 'alta');
  update cuida.demandas set status = 'feita' where slug = 'nova-do-admin';
  get diagnostics n = row_count; if n <> 1 then raise exception 'FALHA: admin não atualizou demanda'; end if;
  select count(*) into n from cuida.demandas where slug = 'nova-do-admin' and atualizado_por = 'admin@teste.dev'; if n <> 1 then raise exception 'FALHA: atualizado_por não veio do login'; end if;
  begin insert into cuida.demandas (slug, titulo, status) values ('status-ruim', 'x', 'inventado'); raise exception 'FALHA: aceitou status fora da lista';
  exception when check_violation then null; end;
  delete from cuida.demandas where slug = 'nova-do-admin';
  get diagnostics n = row_count; if n <> 1 then raise exception 'FALHA: admin não apagou demanda'; end if;
  select count(*) into n from cuida.admins where email = 'admin@teste.dev'; if n <> 1 then raise exception 'FALHA: admin não lê a lista de admins'; end if;
  begin insert into cuida.admins (email) values ('outro@teste.dev'); raise exception 'FALHA: admin se promoveu pela API';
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
  select count(*) into n from cuida.clientes; if n <> 1 then raise exception 'FALHA: C vê % clientes', n; end if;
  select count(*) into n from cuida.respostas; if n <> 0 then raise exception 'FALHA: C vê respostas alheias'; end if;
  select count(*) into n from cuida.demandas; if n <> 0 then raise exception 'FALHA: C vê demandas internas'; end if;
  select count(*) into n from cuida.projetos; if n <> 0 then raise exception 'FALHA: C vê projetos internos'; end if;
  select count(*) into n from cuida.negocios; if n <> 0 then raise exception 'FALHA: C vê negocios internos'; end if;
  select count(*) into n from cuida.cobrancas; if n <> 0 then raise exception 'FALHA: C vê cobrancas internas'; end if;
  select count(*) into n from cuida.custos_fixos; if n <> 0 then raise exception 'FALHA: C vê custos_fixos internos'; end if;
  select count(*) into n from cuida.config_negocio; if n <> 0 then raise exception 'FALHA: C vê config_negocio'; end if;
  delete from cuida.demandas; get diagnostics n = row_count; if n <> 0 then raise exception 'FALHA: C apagou demandas'; end if;
  update cuida.demandas set titulo = 'hack'; get diagnostics n = row_count; if n <> 0 then raise exception 'FALHA: C editou demandas'; end if;
  raise notice 'ok: membro adicionado pelo admin vê só a conta dele';
end $$;
reset role;

rollback;
