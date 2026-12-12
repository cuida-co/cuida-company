# cuida — site da casa

Fase 1: uma página com abertura, iniciativas (acordeão de faixas) e rodapé-conversão.
HTML, CSS e JS puros, sem build, sem dependência, sem rastreador. Abre direto em qualquer hospedagem estática.

```
index.html        conteúdo (texto, links, cores de faixa) e SEO/Open Graph
css/style.css     apresentação
js/main.js        coração com olho, acordeão, entrada de seção, cabeçalho
assets/           favicon, og.png, apple-touch-icon, fontes (OFL, auto-hospedadas)
tools/            fonte e script que geram og.png e apple-touch-icon
LACUNAS.md        o que ainda falta confirmar
```

Para ver local: `python3 -m http.server` na pasta e abrir http://localhost:8000.

## Como editar

**Texto.** Está no `index.html`, dentro de cada `<article class="band">`. Uma faixa tem: nome (`band__name`), função em uma linha (`band__fn`), detalhe (`band__more`), ficha em mono (`band__meta`) e link (`cta`).

**Link.** Troque o `href` do `<a class="cta">`. Links ainda não confirmados têm `data-pendente="..."` e apontam para `#contato`; ao trocar o `href`, apague o atributo `data-pendente` e o comentário `{{link: ...}}` acima dele.
Para achar tudo que falta: `grep -n "{{\|data-pendente" index.html`.

**Cor de faixa.** No `style` do `<article>`: `--c` é o fundo, `--fg` é o texto, `--duo` é o duotone da foto (`multiply` = preto → cor da faixa; `screen` = cor da faixa → branco). Mantenha contraste de pelo menos 4.5:1 entre `--c` e `--fg`.

**Foto da faixa.** Salve em `assets/img/` (JPG ou WebP, já comprimida, uns 800×1000, abaixo de 150 KB) e descomente o `<figure class="band__photo">` da faixa, preenchendo o `alt`. O duotone é aplicado por CSS; não precisa tratar a imagem. Fica tudo em `loading="lazy"`.

**E-mail.** No rodapé, troque o `<span class="foot__mail is-pendente">` pelo link `<a class="foot__mail" href="mailto:EMAIL">EMAIL</a>` (modelo no comentário do HTML).

**CNPJ.** Troque `{{CNPJ}}` no rodapé.

**Menu.** Hoje: iniciativas · contato. Método e sobre entram na fase 2; o comentário no `<header>` traz as duas linhas para acrescentar.

**Coração com olho.** Está inline no `index.html` (`<svg id="heart">`) e em `assets/favicon.svg`. É um desenho provisório. Para trocar pelo oficial, mantenha o grupo `#eye` e `#iris` (é o que o JS move) e regere as imagens com `node tools/build-images.js`.

## Antes de publicar no domínio final

1. Remover `<meta name="robots" content="noindex, nofollow">` do `index.html`.
2. Trocar `assets/og.png` pela URL absoluta (`https://DOMINIO/assets/og.png`) em `og:image` e acrescentar `og:url` e `<link rel="canonical">`.
3. Preencher e-mail, CNPJ e os links pendentes (ver `LACUNAS.md`).
4. Redirecionamento do domínio antigo da Nebu: não está feito. Quando o domínio da Cuida existir, configurar no DNS/hospedagem um 301 de `nebucompany.com.br/*` para `https://DOMINIO/` (preservando caminho quando houver página equivalente), para não quebrar link antigo de edital e proposta. Data: ver `LACUNAS.md`.

## Decisões técnicas

- **Fonte.** Neue Haas Grotesk não está licenciada para web, então usamos Inter Tight (display e texto) e IBM Plex Mono (rótulos), ambas SIL OFL, arquivos em `assets/fonts` com a licença ao lado. Para trocar: ajuste os `@font-face` e as variáveis `--sans` e `--mono` no topo do CSS e recalibre o divisor em `.hero__name` (a palavra "cuida" mede ~2.5em).
- **Acordeão.** Só vira acordeão com JS, largura ≥ 900px, dispositivo com hover e sem `prefers-reduced-motion`. Em qualquer outro caso (celular, tablet no toque, movimento reduzido, sem JS) as faixas ficam empilhadas, com nome, função e link sempre visíveis.
- **Teclado.** No acordeão, cada título vira um `<button>` com `aria-expanded`; foco ou hover abre a faixa, Tab entra no link dela.
- **Sem rastreador, sem formulário, sem cookie.**
