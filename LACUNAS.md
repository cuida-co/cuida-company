# Lacunas da fase 1

Marcadores `{{confirmar}}` e `{{link}}` do briefing que ainda estão abertos. Todos estão visíveis no `index.html` (`grep -n "{{" index.html`).

## Aparecem na página (precisam sair antes de divulgar)
- [ ] **E-mail institucional** — rodapé mostra `{{confirmar: e-mail}}`. Sem ele não há conversão.
- [ ] **CNPJ** — rodapé mostra `{{CNPJ}}`.

## Links de próximo passo (hoje apontam para o contato do rodapé, `#contato`)
- [x] **Órbitas** — confirmado: https://orbitas.app.br
- [ ] **Embalo** — {{link: página, lista de espera ou contato do Embalo}}
- [ ] **Edit AI e Editzinho** — {{link: página de venda do Edit AI}} (e {{confirmar: destino provisório do Edit AI}} se a página não existir no dia 14/12). A página de venda precisa dizer o que cada tier não faz.
- [ ] **Criando em Paz** — {{link: página do Criando em Paz}} (o Kit Core já aponta para moziverso.com.br/kits/core)

## Seção nova: setores, Implantação Cuida e aplicação (adendo)
- [ ] **{{confirmar: preços e condições da Implantação Cuida antes de publicar}}** — R$ 1.500 (diagnóstico), R$ 8.500 (implantação), R$ 890/mês (sustentação), faixa até R$ 12.000, 4 semanas, pagamento em duas partes, 30 dias de correção, vaga por vez. Tudo é proposta do adendo, nada aprovado. Está em `js/dados.js`.
- [ ] **{{confirmar: destino do formulário de aplicação}}** — e-mail, planilha ou CRM, e quem responde e em quanto tempo. Sem destino o formulário não envia nada e diz isso na tela.
- [ ] **{{confirmar: autorizações de case}}** — nenhum case, número ou nome de cliente foi publicado; só entram com autorização por escrito.
- [ ] **LARÔ.IA, descrição em conflito.** O adendo descreve como prospecção ("agentes de IA para encontrar quem abordar"); a faixa de iniciativas segue o briefing original ("agentes de IA para escritório de arquitetura, engenharia e interiores"). Usei o adendo no cartão de setor e deixei a faixa como estava. Qual vale?
- [ ] **Captura de tela real de cada produto** para os cartões de setor (sem dado de cliente nem de consulente). Sem imagem, o cartão é um bloco de cor.
- [ ] **Links:** "Pega o seu" do Edit AI (página de venda) e "Entra" do Embalo ainda apontam para `#contato`.
- [ ] Revisar a frase de fecho "site sozinho, sem sistema, a gente não vende." (veio do adendo; pode virar a nota manuscrita da seção).

## Fonte e símbolo
- [ ] **Neue Haas Grotesk, arquivos web (woff2) licenciados.** Você pediu a fonte, mas a pasta do Drive não traz o arquivo, e o brandbook da Mozi marca a licença como "a provar". O site está pronto para receber (README, "Neue Haas Grotesk"); até lá roda em Inter Tight.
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
- CTAs: Ether "Entra"; LARÔ.IA, Órbitas e Embalo "Vê se é sua cara"; Edit AI e Kit Core/Criando em Paz "Pega o seu". O briefing só fixou os de Ether, LARÔ.IA, Edit AI e Kit Core; os de Órbitas e Embalo escolhi dentro da lista aprovada.
- Links do rodapé para as iniciativas apontam para as faixas da própria página.
- Linha "Operou como Nebu, hoje assina Cuida. Mesmo CNPJ, mesma casa." no rodapé, como linha de continuidade (forma aprovada na seção 4.4).
- Instagram: links montados a partir dos handles @cuidacompany e @big.mozi; conferir se o @cuidacompany já está ativo na segunda.
- Identidade da Mozi aplicada: preto `#0A0A0A` só em texto e traço (nunca campo), faixas em vermelho e branco, mono em JetBrains Mono. Usei só regras visuais do brandbook; o brandbook é interno ("não publicar") e nada dele foi copiado para o site.
- O brandbook da Mozi pede título em caixa alta; o briefing da Cuida pede caixa baixa. Mantive caixa baixa (o wordmark "mozi" também é minúsculo). Me diga se prefere o contrário.
- Troquei os travessões que eu tinha posto (título da página e texto para leitor de tela), porque a voz da Mozi não usa travessão.
