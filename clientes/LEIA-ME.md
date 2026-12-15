# Área de clientes (`/clientes/`)

Cada cliente tem uma conta. O que a Cuida faz com ele (questionários de diagnóstico e artefatos: apresentações, mapas, briefs) fica salvo **dentro da conta**. Login por link no e-mail (sem senha), banco e arquivos privados no Supabase. O site continua estático (HTML, CSS e JS puros) e `noindex`.

Este arquivo e `supabase/` não vão para o ar (`.vercelignore`).

## O que a Mozi faz, em ordem

1. **Criar o projeto no Supabase.** supabase.com → New project. Região `South America (São Paulo)`. Guardar a senha do banco no gerenciador de senhas. Nada disso entra no repositório.
2. **Rodar o SQL.** SQL Editor → New query → colar `supabase/clientes.sql` inteiro → Run. Pode rodar de novo sem quebrar. Cria as tabelas, a RLS, os gatilhos e o bucket privado `artefatos` (20 MB, só md, html, pdf).
3. **Criar o primeiro admin.** Em outra query, com o e-mail da Mozi (o mesmo que ela vai usar para entrar):
   ```sql
   insert into public.admins (email) values (lower('EMAIL-DA-MOZI')) on conflict do nothing;
   ```
   Admin é só quem está nessa tabela. Não existe admin criado pelo site.
4. **Ligar o login por link.** Authentication → Providers → Email: ligado. Authentication → Email Templates → *Magic Link*: usar o texto abaixo (o `{{ .Token }}` é o código para quem não consegue abrir o link no mesmo navegador). Em Providers → Email, deixar *Email OTP Length* em 6 e baixar *Email OTP Expiration* para 900 (15 min).
   ```html
   <p>Aqui está o seu acesso à área de clientes da Cuida.</p>
   <p><a href="{{ .ConfirmationURL }}">Entrar</a></p>
   <p>Se o link não abrir (celular, outro navegador), digite este código na tela de entrada: <strong>{{ .Token }}</strong></p>
   <p>O link e o código valem por pouco tempo e servem uma vez. Se você não pediu, ignore este e-mail.</p>
   ```
5. **Cadastrar os endereços de retorno.** Authentication → URL Configuration:
   - *Site URL*: `https://DOMINIO-DA-CUIDA` (quando o domínio existir; até lá o `*.vercel.app` do projeto `cuidacompany`).
   - *Redirect URLs* (uma por linha): `https://DOMINIO-DA-CUIDA/clientes/`, `https://cuidacompany.vercel.app/clientes/`, `http://localhost:4321/clientes/`. Para testar preview da Vercel: `https://*-SEU-TIME.vercel.app/clientes/`.
   - O código usa `location.origin + location.pathname`, então o link volta sempre para `/clientes/` do endereço em que a pessoa estava.
6. **SMTP próprio (recomendado antes do primeiro cliente real).** Authentication → SMTP Settings. O e-mail padrão do Supabase é só para teste (limite baixo, e pode entregar apenas a membros da equipe do projeto: conferir na documentação do dia). Qualquer provedor SMTP serve; o remetente deve ser da Cuida. Se aparecer abuso de pedidos de link, ligar CAPTCHA em Authentication → Attack Protection.
7. **Colar as chaves públicas.** Project Settings → API. Em `js/clientes-config.js` trocar os dois `COLE-AQUI`:
   - `SUPABASE_URL`: *Project URL*.
   - `SUPABASE_ANON_KEY`: a chave **anon / publishable**. É pública por desenho: sem login ela não lê nada, porque a RLS bloqueia.
   - **Nunca** colar a `service_role` (secret) ali nem em qualquer arquivo do repositório. Ela ignora a RLS.
8. **Rodar a semente da KIRA** (só depois dos passos 1 a 3). No terminal, na raiz do site. A chave secreta é digitada na hora, sem aparecer na tela e sem ir para o histórico, e some ao final:
   ```bash
   export SUPABASE_URL="https://xxxx.supabase.co"
   read -rs SUPABASE_SERVICE_ROLE_KEY && export SUPABASE_SERVICE_ROLE_KEY
   export KIRA_EMAIL="email-da-maria-clara@exemplo.com"
   node tools/semear-kira.mjs --dry-run
   node tools/semear-kira.mjs
   unset SUPABASE_SERVICE_ROLE_KEY
   ```
   Cria a conta da KIRA (Maria Clara Teles, @kira.registrodemarca), o questionário `diagnostico-kira-2026-12` e sobe a apresentação mais os quatro `.md` de `projetos/kira-registro-de-marca/` como artefatos. Roda de novo sem duplicar. **Antes de rodar com o e-mail real**, decida se `mensagem-marcar-reuniao.md` (rascunho da Mozi) deve ficar visível para a cliente; se não, tire da lista `ARQUIVOS` no topo do script ou exclua depois pelo painel. `KIRA.md` (nota interna, com link do Notion) está fora de propósito.
9. **Conferir a RLS** (roteiro abaixo) e só então avisar a cliente.
10. **Publicar.** Esta branch é `area-de-clientes`; nada foi feito merge nem deploy. Depois do merge a Vercel publica sozinha. `vercel.json` já manda `noindex`, `no-store` e `no-referrer` para tudo em `/clientes/`.

## Como usar no dia a dia

- **Entrar como Mozi:** `/clientes/` → e-mail da Mozi → link (ou código) no e-mail. A tela inicial lista todos os clientes.
- **Novo cliente:** botão *Novo cliente*. O e-mail informado é a chave da conta: quem entra com ele vê aquela conta e só ela. Mais gente na mesma conta: seção *só a Cuida vê esta parte* → *Adicionar e-mail à conta*.
- **Questionário na call:** abrir a conta → *Adicionar questionário* → abrir e preencher. Fica gravado com o e-mail da Mozi como autor. *Marcar como enviado* trava a edição para o cliente (a Mozi continua editando); o cliente pode reabrir.
- **Artefato:** na conta, *Subir para a conta* (md, html ou pdf, até 20 MB). Quem abre vê o arquivo por link assinado de 60 segundos; o HTML roda em `iframe sandbox="allow-scripts"` **sem** `allow-same-origin` (ele não enxerga a conta, o `localStorage` nem a sessão). As telas de campos editáveis dentro de uma apresentação HTML **não gravam** na conta (o iframe não tem armazenamento): a fonte das respostas é o questionário da conta.
- **Novo questionário (tipo):** copiar um bloco de `js/clientes-questionarios.js` com outro `codigo` e deploy. O banco guarda só o código; as perguntas moram no site. Não renomear o `id` de um campo já usado.
- **Apagar um cliente (LGPD):** SQL Editor: `delete from public.clientes where slug = 'kira';` (leva junto membros, questionários, respostas e linhas de artefato). Depois, Storage → bucket `artefatos` → apagar a pasta com o id do cliente (as linhas somem, os arquivos precisam ser apagados à mão). A pedido do cliente, ver ou corrigir respostas: o admin vê tudo pelo painel.
- **Tirar alguém da conta:** painel da conta → *Remover*.

## Modo local (sem Supabase)

`http://localhost:4321/clientes/` liga o modo local sozinho enquanto as chaves forem `COLE-AQUI`; em qualquer endereço, `?local=1` força. Aviso fixo na tela: *dados só neste navegador*. Entrar: escolher a conta de teste (admin local: `mozi@local.teste`, definido em `ADMINS_LOCAIS`). Para ter a KIRA de teste com os arquivos reais:

```bash
node tools/semear-kira.mjs --local
```

Gera `clientes/semente-local.json` (ignorado pelo git e pelo deploy; contém os documentos da KIRA). Em `/clientes/?local=1`, entrar como admin → *Importar semente da KIRA*. O modo local imita as regras, mas **não é segurança**: é só o navegador.

## Roteiro de conferência de acesso (RLS)

Regra: o cliente A nunca lê nem escreve nada do cliente B.

**Automático.** `supabase/testes/rls.sql` roda no SQL Editor (tudo termina em `rollback`, não deixa dado): cada bloco imprime `ok:` ou aborta com `FALHA:`. Cobre anon, cliente A, e-mail sem conta, token sem e-mail, admin e cliente criado pelo admin, em tabelas e em `storage.objects`. Sem Supabase, em Postgres descartável (precisa de Docker): `bash supabase/testes/rodar-local.sh`.

**Manual, com o projeto real** (10 minutos, antes de avisar a cliente):

1. Criar um cliente de teste "Teste B" com um e-mail seu (que não seja o da Mozi) e subir qualquer `.md` nele.
2. Janela anônima: entrar com o e-mail da KIRA. Deve ver só a KIRA. Colar na barra `#/c/ID-DO-TESTE-B` (pegar o id na URL do painel do admin): deve dizer "não abriu". Repetir com `#/a/ID-DE-UM-ARTEFATO-DO-B`.
3. Ainda como KIRA, no console: `await fetch(SUPABASE_URL + "/rest/v1/clientes", { headers: { apikey: SUPABASE_ANON_KEY } })` deve dar erro de permissão (sem login, anon não lê). Com o token da KIRA, `select` em `clientes` deve devolver 1 linha.
4. Storage: pedir link assinado de um arquivo do B com a sessão da KIRA deve falhar (`createSignedUrl` devolve erro).
5. Enviar o questionário como KIRA, tentar editar: o campo fica travado; reabrir libera.
6. Apagar o cliente de teste (SQL acima) e a pasta dele no Storage.

## O que foi testado e o que não foi

Testado (15/12/2026): modo local de ponta a ponta no navegador embutido (criar cliente, questionário com autosave e recarregar, enviar e reabrir, `.md` e `.html` sandboxed, isolamento entre contas, 1280 px e 375 px, sem erro no console); `rls.sql` contra Postgres 16 real (e a mesma suíte falha quando uma política é quebrada de propósito); o adaptador Supabase (`js/clientes-api.js`) contra PostgREST real com o schema do `clientes.sql` e JWTs de teste (clientes, questionários, respostas, status, membros, artefatos, negações de RLS); a semente contra o mesmo PostgREST, duas vezes (idempotente).

**Não testado, só com o Supabase real:** envio do e-mail e login por link/código (GoTrue), troca do `?code=` por sessão (PKCE) e abrir o link em outro navegador, o Storage de verdade (upload, política em `storage.objects` no ambiente do Supabase, link assinado, limite de 20 MB, tipos permitidos), o SMTP, e o comportamento da Vercel com os cabeçalhos novos. O roteiro manual acima cobre isso.

## Decisões e riscos

- **Login:** `signInWithOtp` com `shouldCreateUser: true` e o mesmo texto para qualquer e-mail (a tela não revela quem é cliente). Consequência: qualquer e-mail pode pedir link e ganha um usuário de Auth vazio, que não enxerga nada (a conta vem de `membros_cliente`). O risco é gasto de cota de e-mail. Se virar problema: CAPTCHA, ou desligar *Allow new users to sign up* e convidar cada cliente pelo painel do Supabase.
- **Admin por e-mail verificado:** `eh_admin()` compara o e-mail do token com a tabela `admins`. A segurança do admin é a da caixa de e-mail da Mozi: ativar 2FA nela.
- **Chaves:** só a `anon` vai ao navegador. A `service_role` só existe no terminal da Mozi durante a semente. Se vazar, rotacionar em Project Settings → API.
- **Sem analytics** na área de clientes (o script de métricas da Vercel não está nessa página) e nenhuma resposta vai para o console.
- **Dois editores no mesmo campo** (Mozi e cliente): vale a última gravação, por campo.
- **Dado pessoal:** o questionário diz na tela quem vê as respostas (o cliente e a Cuida) e para que servem. O Supabase é operador dos dados; escolher a região (São Paulo) e registrar isso no aviso de privacidade do site quando ele existir.

## Arquivos

```
clientes/index.html                  página (noindex, mesmo cabeçalho e rodapé do site)
css/clientes.css                     estilos (só tokens)
js/clientes-config.js                SUPABASE_URL e SUPABASE_ANON_KEY (públicas), modo local, admins locais
js/clientes-api.js                   interface única + adaptadores Supabase e localStorage
js/clientes-questionarios.js         perguntas de cada questionário (dados)
js/clientes-md.js                    leitor de markdown seguro (DOM, sem innerHTML)
js/clientes-app.js                   telas: login, clientes, painel, questionário, artefato
js/vendor/supabase.js                supabase-js 2.120.1 (UMD, MIT), sem CDN
supabase/clientes.sql                tabelas, RLS, gatilhos, bucket
supabase/testes/                     rls.sql, stub-supabase.sql, rodar-local.sh
tools/semear-kira.mjs                semente da KIRA (Supabase ou --local)
```
