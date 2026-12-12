# cuida — site da casa

Fase 1: uma página com abertura, iniciativas (acordeão de faixas) e rodapé-conversão.
HTML, CSS e JS puros, sem build, sem dependência, sem rastreador. Abre direto em qualquer hospedagem estática.

```
index.html        conteúdo (texto, links, cores de faixa) e SEO/Open Graph
css/style.css     apresentação
js/main.js        coração com olho, acordeão, entrada de seção, cabeçalho
assets/           nota-abertura.svg, simbolo.svg, favicon, og.png, apple-touch-icon, fontes (OFL, auto-hospedadas)
tools/            scripts que geram og.png, apple-touch-icon e a nota manuscrita
LACUNAS.md        o que ainda falta confirmar
```

Para ver local: `python3 -m http.server` na pasta e abrir http://localhost:8000.

## Como editar

**Texto.** Está no `index.html`, dentro de cada `<article class="band">`. Uma faixa tem: nome (`band__name`), função em uma linha (`band__fn`), detalhe (`band__more`), ficha em mono (`band__meta`) e link (`cta`).

**Link.** Troque o `href` do `<a class="cta">`. Links ainda não confirmados têm `data-pendente="..."` e apontam para `#contato`; ao trocar o `href`, apague o atributo `data-pendente` e o comentário `{{link: ...}}` acima dele.
Para achar tudo que falta: `grep -n "{{\|data-pendente" index.html`.

**Cor de faixa.** No `style` do `<article>`: `--c` fundo, `--fg` texto, `--line` contorno. A identidade segue a da Mozi: só branco, vermelho `#C91C1C` e preto `#0A0A0A`, e **preto nunca é campo**, então as faixas alternam vermelho e branco (com contorno preto). `--duo` e `--duo-c` definem o duotone da foto: `multiply` (preto → vermelho) em faixa vermelha, `screen` (vermelho → branco) em faixa branca.

**Foto da faixa.** Salve em `assets/img/` (JPG ou WebP, já comprimida, uns 800×1000, abaixo de 150 KB) e descomente o `<figure class="band__photo">` da faixa, preenchendo o `alt`. O duotone é aplicado por CSS; não precisa tratar a imagem. Fica tudo em `loading="lazy"`.

**E-mail.** No rodapé, troque o `<span class="foot__mail is-pendente">` pelo link `<a class="foot__mail" href="mailto:EMAIL">EMAIL</a>` (modelo no comentário do HTML).

**CNPJ.** Troque `{{CNPJ}}` no rodapé.

**Menu.** Hoje: iniciativas · contato. Método e sobre entram na fase 2; o comentário no `<header>` traz as duas linhas para acrescentar.

**Coração com olho.** É o símbolo oficial da Mozi (coração em traço à mão com olho), extraído do brandbook v3 e limpo para ficar leve: `assets/simbolo.svg` (também é o favicon) e inline no `index.html` (`<svg id="heart">`). A pupila é o grupo `#iris` (o JS a move) e `#blinker` (pisca). As cores vêm das variáveis `--sym-red` e `--sym-black`, com fallback para `#C91C1C` e `#0A0A0A`. Para regerar `og.png` e `apple-touch-icon.png`: `node tools/build-images.js`.

## Neue Haas Grotesk

O site já está preparado para ela, mas **os arquivos web ainda não estão no projeto** (não vieram na pasta do Drive; o brandbook da Mozi marca a licença como "a provar"). Enquanto isso, a reserva é Inter Tight.
Para ativar: salvar os `woff2` licenciados em `assets/fonts/neue-haas/` com estes nomes, `NeueHaasGrotesk-Display-Bold.woff2` (títulos, peso 600 a 900) e `NeueHaasGrotesk-Text-Regular.woff2` (texto, peso 400), e descomentar o bloco "NEUE HAAS GROTESK" no topo do `css/style.css`. Depois ajuste a largura do "cuida" se preciso: o divisor em `.hero__name` (hoje 2.47) é a razão largura/altura da palavra na fonte de reserva, e a Neue Haas tem outras proporções, então a palavra pode não fechar exatamente a largura até recalibrar.
**Biro Script (nota à mão).** Só como imagem, nunca como fonte web (ver `LACUNAS.md`). A nota da abertura só aparece com mouse e tela de pelo menos 1400 px, porque o texto fala de mouse e precisa de espaço ao lado do coração.

Rótulos e dados usam JetBrains Mono (SIL OFL), como no brandbook.

## Antes de publicar no domínio final

1. Remover `<meta name="robots" content="noindex, nofollow">` do `index.html`.
2. Trocar `assets/og.png` pela URL absoluta (`https://DOMINIO/assets/og.png`) em `og:image` e acrescentar `og:url` e `<link rel="canonical">`.
3. Preencher e-mail, CNPJ e os links pendentes (ver `LACUNAS.md`).
4. Redirecionamento do domínio antigo da Nebu: não está feito. Quando o domínio da Cuida existir, configurar no DNS/hospedagem um 301 de `nebucompany.com.br/*` para `https://DOMINIO/` (preservando caminho quando houver página equivalente), para não quebrar link antigo de edital e proposta. Data: ver `LACUNAS.md`.

## Decisões técnicas

- **Fonte.** Ver "Neue Haas Grotesk" acima. Reserva: Inter Tight e JetBrains Mono, ambas SIL OFL, em `assets/fonts` com a licença ao lado.
- **Acordeão.** Só vira acordeão com JS, largura ≥ 900px, dispositivo com hover e sem `prefers-reduced-motion`. Em qualquer outro caso (celular, tablet no toque, movimento reduzido, sem JS) as faixas ficam empilhadas, com nome, função e link sempre visíveis.
- **Teclado.** No acordeão, cada título vira um `<button>` com `aria-expanded`; foco ou hover abre a faixa, Tab entra no link dela.
- **Sem rastreador, sem formulário, sem cookie.**
