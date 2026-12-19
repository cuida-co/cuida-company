# Área de clientes (`/clientes/`)

Cada cliente tem uma conta. O que a Cuida faz com ele (questionários de diagnóstico e apps: apresentações, mapas, briefs) fica salvo **dentro da conta**. Login por link no e-mail (sem senha), banco e arquivos privados no Supabase. O site continua estático (HTML, CSS e JS puros) e `noindex`.

Este arquivo e `supabase/` não vão para o ar (`.vercelignore`).

## Projeto compartilhado com o Akasa/Embalo

A área de clientes usa o **mesmo projeto Supabase do Akasa/Embalo** (a URL e a chave pública já estão em `js/clientes-config.js`, copiadas do `.env.local` do app do Akasa; é a mesma chave que o app dele já entrega no navegador). Para não misturar nada:

- **Tabelas e funções da Cuida moram no schema `cuida`.** O `public` (profiles, projetos, items, diagnostico, etc., do Akasa) não é tocado. Testei o `supabase/clientes.sql` no mesmo banco depois dos `schema.sql` e `schema-eu.sql` do Akasa: roda sem conflito e reaplica sem erro.
- **Bucket próprio:** `cuida-clientes` (privado). As políticas em `storage.objects` têm nome próprio e só valem para esse bucket.
- **Auth é um só.** Quem entra na área de clientes vira usuário do mesmo Auth do Akasa. Consequências que você precisa saber:
  1. O gatilho `on_auth_user_created` do Akasa cria uma linha em `public.profiles` para cada usuário novo, inclusive cliente da Cuida. É inofensivo (linha vazia).
  2. Quem tem conta no Akasa e entra em `/clientes/` não vê nada: a conta de cliente só vem de `cuida.membros_cliente`. O contrário também vale: cliente da Cuida consegue entrar no app do Akasa se o Akasa estiver aberto a qualquer login. Se isso não puder, o controle é do lado do Akasa.
  3. Template de e-mail, SMTP, limites de e-mail, tamanho e validade do código, lista de Redirect URLs e Site URL são **do projeto inteiro**. Não trocar o que já está funcionando para o Akasa (veja o passo 4).
  4. Não desligar "Allow new users to sign up": o Akasa precisa.
- **Admin é outra lista:** `cuida.admins`. Estar em `cuida.admins` não dá poder nenhum no Akasa, e ser dono do Akasa não dá poder aqui.

## O que a Mozi faz, em ordem

1. **Rodar o SQL.** No projeto do Akasa: SQL Editor → New query → colar `supabase/clientes.sql` inteiro → Run; depois, em outra query, `supabase/demandas.sql` inteiro → Run; depois `supabase/perfil.sql` inteiro → Run (perfil de quem entra e cliente encerrado só lê; rodar de novo sempre que rodar o `clientes.sql`); por fim, `supabase/business.sql` inteiro → Run (tabelas 100% admin-only do **Cuida Business Manager**: `projetos`, `negocios`, `cobrancas`, `custos_fixos`, `config_negocio` + colunas leves `na_semana`, `peso`, `projeto_id` em `cuida.demandas`). Tudo idempotente.
2. **Expor o schema.** Project Settings → API → *Exposed schemas* (ou Data API Settings): adicionar `cuida` ao lado de `public` → Save. Sem isso o site recebe erro de schema. Se o painel pedir, conferir que `authenticated` e `service_role` têm uso no schema (o SQL já concede).
3. **Criar o primeiro admin.** Em outra query, com o e-mail da Mozi (o mesmo com que ela entra, por link ou por Google):
   ```sql
   insert into cuida.admins (email) values (lower('EMAIL-DA-MOZI')) on conflict do nothing;
   ```
4. **Código no e-mail do link (só acrescentar).** Authentication → Email Templates → *Magic Link*. **Não substituir** o template: ele também é o do Akasa. Acrescentar uma linha com o código, mantendo o `{{ .ConfirmationURL }}` e o texto que já existe, e sem citar nome de produto:
   ```html
   <p>Se o link não abrir (celular, outro navegador), use este código na tela de entrada: <strong>{{ .Token }}</strong></p>
   ```
   Sem essa linha o login por link continua funcionando; só some a alternativa do código.
5. **Redirect URLs (acrescentar, sem apagar as do Akasa).** Authentication → URL Configuration → Redirect URLs: `https://DOMINIO-DA-CUIDA/clientes/`, `https://cuidacompany.vercel.app/clientes/`, `http://localhost:4321/clientes/` (e, para preview, `https://*-SEU-TIME.vercel.app/clientes/`). **Site URL fica como está** (é do Akasa). O site da Cuida volta sempre para `/clientes/` do endereço em que a pessoa estava.
6. **SMTP.** Se o Akasa já tem SMTP próprio, vale para os dois. Se não tem, ver antes do primeiro cliente real (o e-mail padrão do Supabase é só para teste, com limite baixo; conferir a documentação do dia). Remetente do e-mail é do projeto, não da Cuida: pesar isso se o nome do remetente importar para o cliente.
7. **Chaves:** já estão no `js/clientes-config.js` (URL e chave pública). **Nunca** colar a `service_role` ali.
8. **Rodar a semente da KIRA** (só depois dos passos 1 a 3). No terminal, na raiz do site; a chave secreta é digitada na hora, sem aparecer na tela nem ir para o histórico, e some ao final (Project Settings → API → `service_role`):
   ```bash
   export SUPABASE_URL="https://hefmrbfnkaeivltcujqc.supabase.co"
   read -rs SUPABASE_SERVICE_ROLE_KEY && export SUPABASE_SERVICE_ROLE_KEY
   export KIRA_EMAIL="email-da-maria-clara@exemplo.com"
   node tools/semear-kira.mjs --dry-run
   node tools/semear-kira.mjs
   unset SUPABASE_SERVICE_ROLE_KEY
   ```
   Cria a conta da KIRA (Maria Clara Teles, @kira.registrodemarca), o questionário `diagnostico-kira-2026-12` e sobe a apresentação mais os quatro `.md` de `projetos/kira-registro-de-marca/`. Roda de novo sem duplicar. **Antes de rodar com o e-mail real**, decida se `mensagem-marcar-reuniao.md` (rascunho da Mozi) deve ficar visível para a cliente; se não, tire da lista `ARQUIVOS` no topo do script. `KIRA.md` (nota interna com link do Notion) está fora de propósito.
9. **Conferir a RLS** (roteiro abaixo) e só então avisar a cliente.
10. **Publicar.** Rodar os passos 1 a 3 **antes** do deploy: com as chaves no código e o schema ainda inexistente, quem entrar em `/clientes/` veria erro. Antes de qualquer `vercel deploy`, conferir a lista de arquivos (o `.vercelignore` já exclui `supabase/`, este arquivo e a semente local). `vercel.json` manda `noindex`, `no-store` e `no-referrer` para `/clientes/*`.

## Entrada única do Embalo (`/embalo/`)

- `/embalo/` é a landing e o login (Google ou código por e-mail). Cartões "Uso pessoal" e "Sou cliente da Cuida" (rótulos e tooltips em `js/embalo-entrada.js`, constante `PERFIS`). O cartão só orienta o aviso; quem decide o destino é o perfil do banco, `cuida.meu_perfil()` (`supabase/perfil.sql`, rodar depois do `clientes.sql`).
- Destino: admin em `/clientes/#/bm/inicio`; empresa cliente em `/clientes/` (portal, nunca o BM); pessoa em `/embalo/app/` (o Embalo Pro). Quem marca "cliente" mas não está em `membros_cliente` entra como pessoa, com aviso.
- Cliente com `status = 'ativo'` tem acesso total. Com `status = 'encerrado'` e `encerrado_em` preenchido, o portal vira só leitura (faixa "Contrato encerrado em...") e o banco barra a escrita. Para encerrar: `update cuida.clientes set status = 'encerrado', encerrado_em = '2026-12-31' where slug = '...';`
- O Embalo Pro roda em `/embalo/app/` por rewrite do `vercel.json` para `https://ether-origem.vercel.app` (provisório: criar esse alias no projeto Vercel do Embalo Pro, ou trocar o destino). Sessão compartilhada: mesma chave `sb-<ref>-auth-token`, PKCE nos dois. Redirect URLs do Supabase: acrescentar `https://DOMINIO/embalo/` e `https://DOMINIO/embalo/app/`. O login com Google precisa estar ligado em Authentication → Providers.
- Sair (no portal, no BM ou no Embalo Pro) volta para `/embalo/`.

## Banco da Cuida inteira: demandas

O schema `cuida` é o banco da Cuida, não só da área de clientes. Primeira peça além dos clientes: **`cuida.demandas`** (`supabase/demandas.sql`), com as demandas hoje espalhadas em `demandas/tarefas ativas/` do vault.

- **Só admin.** Cliente, membro de conta e usuário do Akasa não enxergam nem escrevem nada (testado: anon, cliente A, e-mail sem conta, token sem e-mail e membro novo, todos com zero linhas e sem poder editar).
- **Campos:** `slug` (nome do arquivo), `titulo`, `projeto`, `status` (`nova`, `em_andamento`, `aguardando_mozi`, `pausada`, `feita`, `backlog`), `prioridade`, `situacao` (a linha de andamento do Índice), `origem`, `aberto_em`, `prazo`, `cliente_id` (opcional, liga a uma conta da área de clientes), `corpo_md` (o texto inteiro) e `arquivo` (de onde veio). `atualizado_em` e `atualizado_por` são carimbados pelo banco.
- **Ordem:** `supabase/clientes.sql` primeiro (a RLS usa `cuida.eh_admin()`), depois `supabase/demandas.sql`. Ambos idempotentes.
- **Importar do vault** (depois do SQL, e depois de `cuida.admins` ter o e-mail da Mozi). A chave secreta é digitada na hora e some ao final:
  ```bash
  export SUPABASE_URL="https://hefmrbfnkaeivltcujqc.supabase.co"
  read -rs SUPABASE_SERVICE_ROLE_KEY && export SUPABASE_SERVICE_ROLE_KEY
  node tools/importar-demandas.mjs --dry-run
  node tools/importar-demandas.mjs
  unset SUPABASE_SERVICE_ROLE_KEY
  ```
  Lê `demandas/tarefas ativas/*.md` e o `demandas/Índice.md` (projeto, prioridade e andamento vêm do Índice; o frontmatter é o plano B; as seções "Em pausa" e "Concluídas" mandam no status). Hoje: 49 demandas (a cópia "versao do worktree" fica de fora). Roda de novo sem duplicar, **mas sobrescreve** título, texto, status e andamento com o que está no vault.
- **Enquanto não houver tela:** o vault continua sendo onde se escreve, e o banco é o espelho consultável. Quando a Mozi quiser mexer pelo banco (tela de demandas no `/clientes/` para admin, ou o Embalo Pro lendo `cuida.demandas`), o sentido da importação precisa ser invertido ou desligado, senão a reimportação desfaz edição feita lá.
- **Não duplicar o Embalo Pro.** O Embalo Pro já guarda tarefas em `public.items` (296, conferidas em 14/12). `cuida.demandas` é outra coisa: demandas da Cuida com texto completo, vindas do vault. Decidir se uma das duas vira a fonte única antes de a Mozi passar a editar nas duas.
- **Dados pessoais.** As demandas incluem assuntos financeiros e de casa (`pagar-luz-area-casa`, `financeiro-metas-alocacao-entrada-sitio`, `cnae-cnpj-nebu-bloqueio-editais`). Ficam num projeto que já guarda dados pessoais do Akasa, só legíveis por admin. Se algo não deve sair do vault, tire do `tarefas ativas/` ou aceite pular: o script importa tudo que está lá.

## Como usar no dia a dia

- **Entrar como Mozi:** `/clientes/` → e-mail da Mozi → link (ou código) no e-mail. A tela inicial lista todos os clientes.
- **Novo cliente:** botão *Novo cliente*. O e-mail informado é a chave da conta: quem entra com ele vê aquela conta e só ela. Mais gente na mesma conta: seção *só a Cuida vê esta parte* → *Adicionar e-mail à conta*.
- **Questionário na call:** abrir a conta → *Adicionar questionário* → abrir e preencher. Fica gravado com o e-mail da Mozi como autor. *Marcar como enviado* trava a edição para o cliente (a Mozi continua editando); o cliente pode reabrir.
- **Apps (sistemas, tabela `cuida.sistemas`):** ficam no topo da conta em grade de cards, com ícone, status (`ativo`, `em_implantacao`, `manutencao`, `pausado`), descrição e endereço (`https://...` ou `/rota`). Padrão abre em nova aba; sistemas próprios também podem abrir embutidos em `#/s/<id>`. Status fora de `ativo` (incluindo `pausado`) aparecem bloqueados para o cliente; o admin continua vendo preview, edição inline e exclusão. Para cadastrar rápido: *Vincular app (sistema)* no bloco *só a Cuida vê esta parte* (com presets de Embalo Pro, Órbitas e LARÔ.IA) ou no campo `sistemas` do manifesto `clientes/<slug>.json` via `tools/semear-cliente.mjs`.
- **Docs e docs internos** (a rota `#/a/` e a tabela `cuida.apps` seguem com o nome antigo no banco; o tipo vem da extensão): na conta, *Subir doc* (md, html ou pdf, até 20 MB). `.html` vira **doc** e coexiste com os questionários na visão do cliente. `.md` e `.pdf` viram **doc interno**: só o admin vê na tela e no banco (`apps_ler` + `pode_ler_objeto`). **Quem já tem o `clientes.sql` rodado precisa rodá-lo de novo** (é idempotente) pra criar `cuida.sistemas` e aplicar as políticas. Quem abre vê o arquivo por link assinado de 60 segundos; o HTML roda em `iframe sandbox="allow-scripts"` **sem** `allow-same-origin`.
- **Novo questionário (tipo):** copiar um bloco de `js/clientes-questionarios.js` com outro `codigo` e deploy. O banco guarda só o código; as perguntas moram no site. Não renomear o `id` de um campo já usado.
- **Apagar um cliente (LGPD):** SQL Editor: `delete from cuida.clientes where slug = 'kira';` (leva junto membros, questionários, respostas e linhas de app). Depois, Storage → bucket `cuida-clientes` → apagar a pasta com o id do cliente (as linhas somem, os arquivos precisam ser apagados à mão). A pedido do cliente, ver ou corrigir respostas: o admin vê tudo pelo painel.
- **Tirar alguém da conta:** painel da conta → *Remover*.

## Modo local (sem Supabase)

Com as chaves preenchidas, o site fala com o Supabase de verdade, inclusive em localhost. Para testar sem tocar no projeto, abra `/clientes/?local=1` (em qualquer endereço); sem chaves, o localhost cai no modo local sozinho. Aviso fixo na tela: *dados só neste navegador*. Entrar: escolher a conta de teste (admin local: `mozi@local.teste`, definido em `ADMINS_LOCAIS`). Para ter a KIRA de teste com os arquivos reais:

```bash
node tools/semear-kira.mjs --local
```

Gera `clientes/semente-local.json` (ignorado pelo git e pelo deploy; contém os documentos da KIRA). Em `/clientes/?local=1`, entrar como admin → *Importar semente da KIRA*. O modo local imita as regras, mas **não é segurança**: é só o navegador.

## Roteiro de conferência de acesso (RLS)

Regra: o cliente A nunca lê nem escreve nada do cliente B.

**Automático.** `supabase/testes/rls.sql` roda no SQL Editor (tudo termina em `rollback`, não deixa dado): cada bloco imprime `ok:` ou aborta com `FALHA:`. Cobre anon, cliente A, e-mail sem conta, token sem e-mail, admin e cliente criado pelo admin, em tabelas e em `storage.objects`. Sem Supabase, em Postgres descartável (precisa de Docker): `bash supabase/testes/rodar-local.sh`.

**Manual, com o projeto real** (10 minutos, antes de avisar a cliente):

1. Criar um cliente de teste "Teste B" com um e-mail seu (que não seja o da Mozi) e subir qualquer `.md` nele.
2. Janela anônima: entrar com o e-mail da KIRA. Deve ver só a KIRA. Colar na barra `#/c/ID-DO-TESTE-B` (pegar o id na URL do painel do admin): deve dizer "não abriu". Repetir com `#/a/ID-DE-UM-APP-DO-B`.
3. Ainda como KIRA, no console: `await fetch(SUPABASE_URL + "/rest/v1/clientes", { headers: { apikey: SUPABASE_ANON_KEY } })` deve dar erro de permissão (sem login, anon não lê). Com o token da KIRA, `select` em `clientes` deve devolver 1 linha.
4. Storage: pedir link assinado de um arquivo do B com a sessão da KIRA deve falhar (`createSignedUrl` devolve erro).
5. Enviar o questionário como KIRA, tentar editar: o campo fica travado; reabrir libera.
6. Apagar o cliente de teste (SQL acima) e a pasta dele no Storage.

## O que foi testado e o que não foi

Testado (15/12/2026; as demandas também: RLS admin-only com mutação, importador contra PostgREST real, duas rodadas sem duplicar, 49 linhas): modo local de ponta a ponta no navegador embutido (criar cliente, questionário com autosave e recarregar, enviar e reabrir, `.md` e `.html` sandboxed, isolamento entre contas, 1280 px e 375 px, sem erro no console); `rls.sql` contra Postgres 16 real (e a mesma suíte falha quando uma política é quebrada de propósito); o adaptador Supabase (`js/clientes-api.js`) contra PostgREST real com o schema do `clientes.sql` e JWTs de teste (clientes, questionários, respostas, status, membros, apps, negações de RLS); a semente contra o mesmo PostgREST, duas vezes (idempotente).

**Não testado, só com o Supabase real:** envio do e-mail e login por link/código (GoTrue), troca do `?code=` por sessão (PKCE) e abrir o link em outro navegador, o Storage de verdade (upload, política em `storage.objects` no ambiente do Supabase, link assinado, limite de 20 MB, tipos permitidos), o SMTP, e o comportamento da Vercel com os cabeçalhos novos. O roteiro manual acima cobre isso.

## Decisões e riscos

- **Login:** `signInWithOtp` com `shouldCreateUser: true` e o mesmo texto para qualquer e-mail (a tela não revela quem é cliente). Consequência: qualquer e-mail pode pedir link e ganha um usuário de Auth vazio, que não enxerga nada (a conta vem de `membros_cliente`). O risco é gasto de cota de e-mail. Se virar problema: CAPTCHA, ou desligar *Allow new users to sign up* e convidar cada cliente pelo painel do Supabase.
- **Admin por e-mail verificado:** `eh_admin()` compara o e-mail do token com a tabela `admins`. A segurança do admin é a da caixa de e-mail da Mozi: ativar 2FA nela.
- **Chaves:** só a chave pública vai ao navegador. A `service_role` só existe no terminal da Mozi durante a semente. Se vazar, rotacionar em Project Settings → API.
- **Sem analytics** na área de clientes (o script de métricas da Vercel não está nessa página) e nenhuma resposta vai para o console.
- **Dois editores no mesmo campo** (Mozi e cliente): vale a última gravação, por campo.
- **Dado pessoal:** o questionário diz na tela quem vê as respostas (o cliente e a Cuida) e para que servem. O Supabase é operador dos dados; escolher a região (São Paulo) e registrar isso no aviso de privacidade do site quando ele existir.

## Arquivos

```
clientes/index.html                  página (noindex, mesmo cabeçalho e rodapé do site)
css/clientes.css                     estilos (só tokens)
js/clientes-config.js                URL e chave pública do projeto, schema e bucket, modo local, admins locais
js/clientes-api.js                   interface única + adaptadores Supabase e localStorage
js/clientes-questionarios.js         perguntas de cada questionário (dados)
js/clientes-md.js                    leitor de markdown seguro (DOM, sem innerHTML)
js/clientes-icones.js                ícones SVG inline 2px para cards de apps (DOM, sem innerHTML)
js/clientes-app.js                   telas: login, clientes, painel (apps, questionários, docs), questionário, app embutido, doc
js/vendor/supabase.js                supabase-js 2.120.1 (UMD, MIT), sem CDN
supabase/clientes.sql                schema cuida: tabelas (incluindo cuida.sistemas), RLS, gatilhos, bucket cuida-clientes
supabase/demandas.sql                cuida.demandas (admin-only), roda depois do clientes.sql
supabase/perfil.sql                  status do cliente, cuida.meu_perfil(), regra de cliente encerrado só lê (depois do clientes.sql)
embalo/index.html, css/embalo-entrada.css, js/embalo-entrada.js   entrada única do Embalo (landing + login)
tools/importar-demandas.mjs          vault (demandas/) para cuida.demandas
supabase/testes/                     rls.sql, perfil-teste.sql, stub-supabase.sql, rodar-local.sh
tools/semear-cliente.mjs             semente genérica por manifesto JSON (clientes/<slug>.json, com sistemas)
tools/semear-kira.mjs                semente da KIRA (Supabase ou --local)
```
