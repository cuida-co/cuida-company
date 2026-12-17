> 15/12/2026: os itens sobre Implantação (preços, formulário, lista de vaga) não valem mais, a oferta saiu do site.

# Lacunas da fase 1

Marcadores `{{confirmar}}` e `{{link}}` do briefing que ainda estão abertos. **Nenhum aparece na página** (regra da correção de 12/12/2026): ficam só aqui e em comentários do código (`grep -n "{{" index.html js/*.js`).

## Fase 1: decisões da correção de 12/12/2026
- E-mail do rodapé: `oi@cuidacompany.com.br`, provisório da fase 1, destino de todo botão de contato. **Trocar pelo institucional quando existir.**
- CNPJ: fora do site nesta fase (o Moziverso exibe um, mas não usei sem confirmação).
- Órbitas: texto da correção ("a plataforma não interpreta o mapa por ela", teste de 7 dias, até 10 leituras grátis, sem cartão) e botão "vê se é sua cara" para https://orbitas.app.br. **Conflito a decidir:** a página do Moziverso diz "interpretação assistida por modelo, com a astróloga no controle". Qual descrição vale?
- Ether: botão para https://akasa-v1-app.vercel.app/ (o Moziverso aponta para ether-v1.vercel.app). Data do beta mantida em 07/01/2027.
- Kit Core: https://moziverso.com.br/kits/core.

## Links de próximo passo (hoje apontam para o contato do rodapé, `#contato`)
- [ ] **Embalo** — página, lista de espera ou contato próprio.
- [ ] **Edit AI e Editzinho** — página de venda (a página precisa dizer o que cada tier não faz). Sem ela, o botão leva ao e-mail.
- [ ] **Criando em Paz** — página do produto (formato ainda não definido; nada foi prometido).

## Seção nova: setores, Implantação Cuida e aplicação (adendo)
- [ ] **{{confirmar: preços e condições da Implantação Cuida antes de publicar}}** — R$ 1.500 (diagnóstico), R$ 8.500 (implantação), R$ 890/mês (sustentação), faixa até R$ 12.000, 4 semanas, pagamento em duas partes, 30 dias de correção, vaga por vez. Tudo é proposta do adendo, nada aprovado. Está em `js/dados.js`.
- [ ] **{{confirmar: destino do formulário de aplicação}}** — hoje abre o e-mail do visitante para oi@cuidacompany.com.br (`mailto`); decidir se vira planilha ou CRM e quem responde em quanto tempo.
- [ ] **{{confirmar: autorizações de case}}** — nenhum case, número ou nome de cliente foi publicado; só entram com autorização por escrito.
- [x] **LARÔ.IA:** a correção de 12/12/2026 fixou "agentes de IA para escritório de arquitetura, engenharia e interiores"; faixa, cartão de setor e versão alternativa usam essa descrição.
- [ ] **Captura de tela real de cada produto** para os cartões de setor (sem dado de cliente nem de consulente). Sem imagem, o cartão é um bloco de cor.
- [ ] Revisar a frase de fecho "site sozinho, sem sistema, a gente não vende." (veio do adendo; pode virar a nota manuscrita da seção).

## Versão alternativa (/alternativo/)
- [ ] **Qual versão segue?** A enxuta (raiz) ou a de catálogo completo. A alternativa está com `noindex` e sem link a partir da raiz.
- [ ] **{{confirmar: preços e condições antes de publicar}}** também no catálogo (itens 9 a 11) e na pergunta "quanto custa". Mesma fonte: `js/dados.js`.
- [ ] **{{confirmar: status e destino do Criando em Paz}}** — item 8 do catálogo diz só "produto assinado pela Mozi", sem formato nem preço.
- [ ] **{{confirmar: depoimentos autorizados}}** — seção de prova social não existe na página pública.
- [ ] **{{confirmar: parceiros e autorizações}}** — só a Affectio, na LARÔ.IA.
- [ ] **{{confirmar: modelo de parceria antes de publicar}}** — o bloco de indicação não promete comissão nem percentual.
- [ ] **{{confirmar: conteúdos para exibir}}** — até três conteúdos reais do @big.mozi ou do Moziverso (título, data, link). Sem isso a grade não aparece.
- [ ] **{{confirmar: destino da lista de e-mails}}** — hoje abre o e-mail do visitante para oi@cuidacompany.com.br (`mailto`).
- [ ] **{{confirmar: e-mail institucional}}** — o gigante no fim da aplicação usa o provisório oi@cuidacompany.com.br.
- [ ] **{{confirmar: qualquer selo ou conformidade}}** — nenhuma conformidade, certificação ou auditoria é afirmada.
- [ ] **{{confirmar: tela real autorizada de Ether ou Órbitas}}** — hoje o painel é de exemplo, desenhado em código, rotulado como exemplo. Os números do painel de exemplo (12 de 18, 2, 5) são fictícios.
- [ ] **Data de expiração da novidade do Edit AI** (13/01/2027) é sugestão minha; a do Ether (07/01/2027) é a data do briefing.
- [ ] **Bloco preto** (cultura): a identidade da Mozi diz que preto nunca é campo. Manter ou trocar por vermelho.
- [ ] **Texto do menu "implantação" e "como funciona"**: apontam para "como funciona, sete passos" e "plataformas". Confirmar se é isso.
- [ ] Texto de "perguntas frequentes" e do título da seção: o título "perguntas frequentes." é meu, o briefing só dá o rótulo.

## Fonte e símbolo
- [ ] **Neue Haas Grotesk, arquivos web (woff2) licenciados.** Por enquanto a fonte é Helvetica Neue/Helvetica (Mac, iPhone) e Arial (Windows, Android) na frente, com Inter Tight como reserva. Em máquina sem Helvetica a aparência muda um pouco. Você pediu a fonte, mas a pasta do Drive não traz o arquivo, e o brandbook da Mozi marca a licença como "a provar". O site está pronto para receber (README, "Neue Haas Grotesk"); até lá roda em Inter Tight.
- [x] Símbolo: coração com olho oficial da Mozi, extraído do brandbook v3.
- [x] **Biro Script como imagem.** A nota da abertura é um SVG com os contornos das letras (`assets/nota-abertura.svg`, gerado por `tools/build-nota.py`); a fonte não vai no site nem no repositório, porque a licença da ingoFonts não cobre distribuição. A versão "reduced" da fonte só tem A–Z e a–z, então o "ô" e a vírgula foram desenhados por mim no script, no mesmo traço.
- [ ] **Texto da nota: aprovar.** Está usando a sugestão de trabalho do briefing, "passa o mouse, eu tô olhando", que dizia "só usar se aprovada". Para trocar: `python3 tools/build-nota.py Biro_Script_reduced.ttf "novo texto" assets/nota-abertura.svg` e atualizar o `alt` no `index.html`.

## Imagens
- [ ] **Foto de cada faixa** (6), em duotone: Ether, Órbitas (sem dado de consulente nem tela com dado real), LARÔ.IA, Embalo, Edit AI, Kit Core/Criando em Paz. Sem foto, a faixa é um bloco de cor.
- [ ] Foto da abertura — não usei nenhuma; a abertura funciona sem foto.
- [ ] Cores próprias das iniciativas. Seguindo a identidade da Mozi, as faixas só alternam vermelho e branco; se alguma iniciativa tiver cor decidida, entra só na faixa dela.

## Infraestrutura
- [ ] **Domínio da Cuida.** A página está com `noindex` e `og:image` relativo até lá.
- [ ] **Analytics** — nenhum instalado.
- [ ] **Quando redirecionar nebucompany.com.br** — não executado.

## Decisões minhas, para revisar
- Menu da fase 1 só tem iniciativas e contato; método e sobre entram na fase 2.
- "uma iniciativa Cuida" não aparece neste site, conforme a seção 4.6. A mesma seção 4.2 pede assinatura de endosso discreta na LARÔ.IA; entendi que vale para o site dela, não para a faixa aqui.
- CTAs: Ether "Entra"; LARÔ.IA, Órbitas e Embalo "Vê se é sua cara"; Edit AI e Editzinho "Pega o seu"; Kit Core e Criando em Paz "Pega o seu" com o nome do produto visível no botão (dois botões no mesmo painel).
- Rodapé: "Cuida Company · Salvador/BA · desde 2016" (a correção pede "Cuida Company" no texto institucional e a linha trazia só "Cuida").
- Nota manuscrita "passa o mouse, eu tô olhando": só aparece onde há mouse e largura (≥1000px); no celular some, porque o texto fala de mouse. No toque o coração reage ao toque e ao entrar na tela, uma vez.
- Links do rodapé para as iniciativas apontam para as faixas da própria página.
- Linha "Operou como Nebu, hoje assina Cuida. Mesmo CNPJ, mesma casa." no rodapé, como linha de continuidade (forma aprovada na seção 4.4).
- Instagram: links montados a partir dos handles @cuidacompany e @big.mozi; conferir se o @cuidacompany já está ativo na segunda.
- Identidade da Mozi aplicada: preto `#0A0A0A` só em texto e traço (nunca campo), faixas em vermelho e branco, mono em JetBrains Mono. Usei só regras visuais do brandbook; o brandbook é interno ("não publicar") e nada dele foi copiado para o site.
- O brandbook da Mozi pede título em caixa alta; o briefing da Cuida pede caixa baixa. Mantive caixa baixa (o wordmark "mozi" também é minúsculo). Me diga se prefere o contrário.
- Troquei os travessões que eu tinha posto (título da página e texto para leitor de tela), porque a voz da Mozi não usa travessão.

## Área de clientes
- [ ] **Rodar `supabase/clientes.sql` no projeto do Akasa/Ether** (schema `cuida`), expor o schema na API e criar o primeiro admin. URL e chave pública já estão em `js/clientes-config.js`. Passo a passo em `clientes/LEIA-ME.md`.
- [ ] **SMTP e template do e-mail do link** são do projeto inteiro (compartilhado com o Akasa): só acrescentar a linha do código, sem trocar o texto.
- [ ] **E-mail da Maria Clara** (KIRA) para a semente; decidir se `mensagem-marcar-reuniao.md` fica visível para ela.
- [ ] **Redirect URLs** do login (acrescentar às do Akasa): domínio da Cuida (quando existir), `*.vercel.app` do projeto e `localhost:4321`.
- [ ] **Aviso de privacidade** no site (a área de clientes já diz, no questionário, quem vê as respostas).
- [ ] Login por link e Storage reais **ainda não testados**: ver "o que não foi testado" no LEIA-ME.

## Quiz e contato (17/12/2026)

- `/quiz/` (js/quiz-dados.js, js/quiz.js): conteúdo e regras de indicação. Preço e link de compra espelham `kits/index.html`; se mudar lá, mudar no quiz.
- `/contato/` espelha o contato do moziverso: formulário que abre o WhatsApp com a mensagem pronta (sem backend). **Confirmar:** o número (71) 99655-1316 é o público da Mozi no moziverso; a Cuida pode querer outro (`js/contato.js`, `CUIDA_WHATS`). **Confirmar:** o prazo "até um dia útil" foi copiado do moziverso.
- Fora do espelho de propósito: as seções de oferta por projeto, "como funciona" e "o que eu não faço" do contato do moziverso, porque a Cuida ainda não tem esse texto nem faixa de preço publicados.
