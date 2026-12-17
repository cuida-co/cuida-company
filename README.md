> **Atualização de 15/12/2026.** A Implantação Cuida (preços, prazo e formulário) saiu do site; `/implantacao/` redireciona para o convite em `/plataformas/`. `js/dados.js` e `js/implantacao.js` foram apagados. Onde este README falar deles, vale esta nota.
>
> - **E-mail:** trocar só em `js/contato.js` e rodar `python3 tools/monta.py`. O próximo é `oi@cuidacompany.com.br`, quando a caixa receber um e-mail de teste.
> - **Blocos compartilhados:** vitrine, convite e rodapé moram em `tools/*.html`. Editar lá e rodar `python3 tools/monta.py`.
> - **Ajeita Meu Insta:** link no Asaas `https://www.asaas.com/c/7yz0y3ibiqw4uys0`, R$ 19,90 à vista (`kits/index.html`).

# cuida — site da casa

Fase 1: uma página com abertura, iniciativas (acordeão de faixas) e rodapé-conversão.
HTML, CSS e JS puros, sem build, sem dependência, sem rastreador. Abre direto em qualquer hospedagem estática.

```
index.html        ESTRUTURA e texto das faixas (HTML semântico, sem estilo inline), SEO/Open Graph
css/tokens.css    TOKENS: todas as cores, medidas e tipografia (primitivos → semânticos → tons)
css/style.css     COMPONENTES: layout e aparência, usando só tokens semânticos
css/idv.css       CAMADA IDV meio-termo (A+B): título 500, filete de 1px, botão com raio 8, topo com símbolo, abertura, faixa de palavras, passos com cena. Carregada por último em todas as páginas.
js/idv.js         movimento da camada IDV (revelação ao rolar, filete do rótulo, faixa de palavras com scroll). Sem movimento ou com "reduzir movimento", nada anima.
css/fontes.css    @font-face (só carrega arquivos de fonte)
ds/               página do design system, em /ds/ (noindex, fora do sitemap e dos menus); moldura em css/ds.css, referência escrita em produtos/cuida/DS.md no vault
js/dados.js       CONTEÚDO EDITÁVEL da seção de setores, Implantação e aplicação (textos, preços, status, links, destino do formulário)
js/implantacao.js monta essa seção a partir de dados.js (não editar para mudar texto)
js/util.js        utilidades das duas versões (montar elementos, formatar reais, preencher valores da oferta)
js/dados-v2.js    CONTEÚDO EDITÁVEL da versão alternativa (novidades com expiração, perfis, iniciativas, catálogo, calculadora, passos, perguntas)
js/catalogo.js    monta a versão alternativa a partir de dados-v2.js
css/catalogo.css  COMPONENTES da versão alternativa (só tokens)
alternativo/      versão alternativa do site (catálogo completo), em /alternativo/
js/main.js        coração com olho, acordeão, entrada de seção, cabeçalho
assets/           nota-abertura.svg, simbolo.svg, favicon, og.png, apple-touch-icon, fontes (OFL, auto-hospedadas)
tools/            scripts que geram og.png, apple-touch-icon e a nota manuscrita
LACUNAS.md        o que ainda falta confirmar
```

## Camadas (regra do projeto: HTML, CSS e tokens separados)

1. **HTML** só diz o que é cada coisa (classes de componente, `data-tom`). Nenhum `style=""`, nenhuma cor ou tamanho solto.
2. **CSS** (`style.css`) desenha os componentes e só consome tokens semânticos (`var(--cor-destaque)`, `var(--raio)`...). Não há `#hex` nele.
3. **Tokens** (`tokens.css`) são o único lugar onde cor e medida existem. Para mudar o vermelho do site inteiro: `--paleta-vermelho`. Para mudar o que é "destaque": `--cor-destaque`.
4. **Variação** de um bloco (vermelho ou branco) é `data-tom="vermelho"` ou `data-tom="branco"`, definido em `tokens.css`. O JS só liga e desliga classes e atributos; o único valor de estilo escrito por JS é o deslocamento da pupila do olho, que é calculado em tempo real.
5. **Conteúdo** que muda com frequência (preço, status, link, texto de cartão) fica em `js/dados.js`, fora do HTML e do CSS.

Exceção consciente: os `.svg` em `assets/` são imagens independentes e não enxergam os tokens da página; o símbolo inline no `index.html` usa `--sym-red` e `--sym-black`, que vêm dos tokens.

Para ver local: `python3 -m http.server` na pasta e abrir http://localhost:8000.

## Como editar

**Texto.** Está no `index.html`, dentro de cada `<article class="band">`. Uma faixa tem: nome (`band__name`), função em uma linha (`band__fn`), detalhe (`band__more`), ficha em mono (`band__meta`) e link (`cta`).

**Link.** Troque o `href` do `<a class="cta">`. Botões sem página própria (Embalo, Edit AI e Editzinho, Criando em Paz) apontam para `#contato`, onde está o e-mail do rodapé.
**Regra: nenhum marcador `{{...}}` aparece na página.** Eles ficam só em comentários do código e em `LACUNAS.md`. Para achar o que falta: `grep -n "{{" index.html js/*.js`.

**Cor de faixa.** No `data-tom` do `<article>` (`vermelho` ou `branco`; o pacote de cores de cada tom está em `css/tokens.css`). A identidade segue a da Mozi: só branco, vermelho `#A81616` e preto `#0A0A0A`, e **preto nunca é campo**, então as faixas alternam vermelho e branco (com contorno preto). `--duo` e `--duo-c` definem o duotone da foto: `multiply` (preto → vermelho) em faixa vermelha, `screen` (vermelho → branco) em faixa branca.

**Foto da faixa.** Salve em `assets/img/` (JPG ou WebP, já comprimida, uns 800×1000, abaixo de 150 KB) e descomente o `<figure class="band__photo">` da faixa, preenchendo o `alt`. O duotone é aplicado por CSS; não precisa tratar a imagem. Fica tudo em `loading="lazy"`.

**E-mail.** `oi@cuidacompany.com.br` é o e-mail provisório da fase 1 e destino de todo botão de contato. Para trocar: o `href` e o texto do `<a class="foot__mail">` no rodapé (`index.html` e `alternativo/index.html`) e `contato.email` e `aplicacao.destino` em `js/dados.js`, `lista.destino` em `js/dados-v2.js`.

**CNPJ.** Não aparece no site nesta fase. A linha "Operou como Nebu, hoje assina Cuida. Mesmo CNPJ, mesma casa." continua no rodapé.

**Grafia.** Títulos de exibição vão em minúsculas por CSS. Nomes cuja caixa é parte do nome ("LARÔ.IA", "Edit AI", "Editzinho") levam `data-grafia="fixa"` no HTML (faixas), `grafia: "fixa"` em `js/dados.js` (setores) ou entram em `grafiaFixa` de `js/dados-v2.js` (versão alternativa).

**Faixa aberta (desktop).** A composição tipográfica (`.band__arte`: numeral em contorno e o coração do tom) ocupa a metade de cima; quando a faixa ganhar `<figure class="band__photo">`, a foto entra e a composição sai sozinha.

**Menu.** Hoje: iniciativas · implantação · contato. Método e sobre entram na fase 2; o comentário no `<header>` traz as duas linhas para acrescentar.

**Coração com olho.** É o símbolo oficial da Mozi (coração em traço à mão com olho), extraído do brandbook v3 e limpo para ficar leve: `assets/simbolo.svg` (também é o favicon) e inline no `index.html` (`<svg id="heart">`). A pupila é o grupo `#iris` (o JS a move) e `#blinker` (pisca). As cores vêm das variáveis `--sym-red` e `--sym-black`, com fallback para `#A81616` e `#0A0A0A`. Para regerar `og.png` e `apple-touch-icon.png`: `node tools/build-images.js`.

## Neue Haas Grotesk

O site já está preparado para ela, mas **os arquivos web ainda não estão no projeto** (não vieram na pasta do Drive; o brandbook da Mozi marca a licença como "a provar"). Enquanto isso, a fonte é Helvetica Neue, Helvetica ou Arial (conforme o aparelho), com Inter Tight como última reserva.
Para ativar: salvar os `woff2` licenciados em `assets/fonts/neue-haas/` com estes nomes, `NeueHaasGrotesk-Display-Bold.woff2` (títulos, peso 600 a 900) e `NeueHaasGrotesk-Text-Regular.woff2` (texto, peso 400), e descomentar o bloco "NEUE HAAS GROTESK" no topo do `css/style.css`. Depois ajuste a largura do "cuida" se preciso: o divisor em `.hero__name` (hoje 2.47) é a razão largura/altura da palavra na fonte de reserva, e a Neue Haas tem outras proporções, então a palavra pode não fechar exatamente a largura até recalibrar.
**Biro Script (nota à mão).** Só como imagem, nunca como fonte web (ver `LACUNAS.md`). A nota da abertura só aparece com mouse e tela de pelo menos 1400 px, porque o texto fala de mouse e precisa de espaço ao lado do coração.

Rótulos e dados usam JetBrains Mono (SIL OFL), como no brandbook.

## Antes de publicar no domínio final

1. Remover `<meta name="robots" content="noindex, nofollow">` do `index.html`.
2. Trocar `assets/og.png` pela URL absoluta (`https://DOMINIO/assets/og.png`) em `og:image` e acrescentar `og:url` e `<link rel="canonical">`.
3. Trocar o e-mail provisório pelo institucional e preencher os links pendentes (ver `LACUNAS.md`).
4. Redirecionamento do domínio antigo da Nebu: não está feito. Quando o domínio da Cuida existir, configurar no DNS/hospedagem um 301 de `nebucompany.com.br/*` para `https://DOMINIO/` (preservando caminho quando houver página equivalente), para não quebrar link antigo de edital e proposta. Data: ver `LACUNAS.md`.

## Decisões técnicas

- **Fonte.** Ver "Neue Haas Grotesk" acima. Reserva: Inter Tight e JetBrains Mono, ambas SIL OFL, em `assets/fonts` com a licença ao lado.
- **Acordeão.** Só vira acordeão com JS, largura ≥ 900px, dispositivo com hover e sem `prefers-reduced-motion`. Em qualquer outro caso (celular, tablet no toque, movimento reduzido, sem JS) as faixas ficam empilhadas, com nome, função e link sempre visíveis.
- **Teclado.** No acordeão, cada título vira um `<button>` com `aria-expanded`; foco ou hover abre a faixa, Tab entra no link dela.
- **Sem rastreador, sem formulário, sem cookie.**

## Seção "pra quem a gente constrói", Implantação Cuida e aplicação

Fica entre as iniciativas e o rodapé (`#setores`, `#implantacao`, `#aplicacao`). Tudo que é conteúdo está em **`js/dados.js`**:

- `setores[]`: um por setor. Troque `status`, `problema`, `construido`, `ctasPrincipais[]` (texto e `destino`; links ainda não confirmados têm `pendente`), `imagem` e `alt` (captura de tela real do produto, sem dado de cliente), `tom`.
- `oferta`: preços (`diagnostico`, `implantacao`, `sustentacao`, `faixaAlta`), `condicoes`, `entregaveis`, `exclusoes`, `linhaDoTempo`, `compromisso`, `avisoBotao`. **Os valores são proposta, ainda sem aprovação** (`{{confirmar: preços e condições da Implantação Cuida antes de publicar}}`). Mudou o número aqui, mudou em todo o site, inclusive nas faixas do formulário.
- `aplicacao`: campos do formulário, mensagens e **`destino`**. Hoje é `{ tipo: "mailto", valor: "oi@cuidacompany.com.br" }`: abre o e-mail do visitante já preenchido, e a tela diz que falta enviar por lá (não finge "recebido"). Sem destino, o formulário valida mas **não envia nada** e avisa isso na tela. Alternativa: `{ tipo: "post", valor: "URL" }` (envia JSON por POST). Defina antes o que acontece com os dados (LGPD: o texto de privacidade do formulário já diz que são usados só para avaliar a aplicação).

Texto do HTML dessa seção (títulos, "o que a Cuida constrói") está no `index.html`; a montagem dos cartões, da oferta e do formulário está em `js/implantacao.js`. Sem JS, a seção avisa e manda para o contato do rodapé.

## Versão alternativa (catálogo completo): /alternativo/

Segunda versão do site, seguindo a ordem de seções do briefing "layout alternativo": cabeçalho com menu e botão, hero, novidades (com expiração), comece por aqui por perfil, seis iniciativas (bloco inteiro clicável), plataformas com painel e conversa de exemplo, catálogo de onze soluções com status, calculadora de horas devolvidas, como funciona em sete passos, cultura e instituições (bloco preto), dados e limites, por que a Cuida com contadores reais, parceiros, indicação, presença, perguntas frequentes, conteúdos e lista, aplicação com chamada final e rodapé.

Reaproveita as mesmas camadas da versão enxuta (`tokens.css`, `style.css`, `main.js`, `util.js`, `dados.js`, `implantacao.js` para o formulário). Preços e condições continuam em `js/dados.js`; o resto do conteúdo está em `js/dados-v2.js`.

- **Novidade.** Cada uma tem `expira` (AAAA-MM-DD). Passou a data, sai da faixa; se todas saírem, a faixa some. Para conferir: abrir `/alternativo/?hoje=2027-01-10`.
- **Status, preço, texto de solução.** `catalogo[]` e `iniciativas[]` em `js/dados-v2.js`. Preços da oferta aparecem como `{diagnostico}`, `{implantacao}`, `{sustentacao}`, `{faixaAlta}` e vêm de `js/dados.js`.
- **Destino do formulário.** `aplicacao.destino` em `js/dados.js` (vale para as duas versões). **Destino da lista de e-mails:** `lista.destino` em `js/dados-v2.js`. Hoje os dois usam `mailto` para o e-mail provisório; sem destino, nenhum envia ou coleta nada e a tela diz isso, sem marcador técnico.
- **Seções que ainda não vão ao ar.** Prova social (sem depoimento autorizado) fica só como comentário no HTML; a grade de conteúdos some enquanto `conteudos` estiver vazio.
- **Tom preto.** O bloco de cultura usa `data-tom="preto"` (em `tokens.css`), como o briefing alternativo pede. A identidade da Mozi diz que preto nunca é campo; é decisão da Mozi manter ou trocar por `vermelho`.
- A página está com `noindex` e não é linkada pela versão enxuta.

## Área de clientes (`/clientes/`)

Conta por cliente, com questionários e apps salvos dentro dela. Supabase, no mesmo projeto do Akasa/Ether mas em schema próprio `cuida` (login por link, banco com RLS, Storage privado). Site continua estático e `noindex`; fora do `sitemap.xml` e do `llms.txt`. Passo a passo, testes e decisões em `clientes/LEIA-ME.md`; SQL em `supabase/clientes.sql`. O mesmo schema `cuida` é o banco da Cuida inteira: `supabase/demandas.sql` + `tools/importar-demandas.mjs` trazem as demandas do vault (só admin). Sem as chaves no `js/clientes-config.js`, funciona em modo local (`/clientes/?local=1`), só neste navegador.
