# IDV meio-termo (exploração)

Protótipo navegável dos fluxos do site (home, kits, quiz, sistemas, contato, área de clientes) com a identidade sóbria em estudo: meio-termo entre o site no ar e a direção A+B. Página única em `index.html`, sem build.

- **Não é o site.** Não mexe em `css/tokens.css`, nas páginas nem no `sitemap.xml`. `noindex`.
- Saídas pra fora (checkout, plataformas, WhatsApp) viram um aviso. Nada é enviado. A área de clientes é de exemplo, com dados inventados.
- Abertura: título e coração grande no topo. Mais abaixo, a faixa "A Cuida monta" com fileiras de palavras que andam e acendem com o scroll. Ícones e movimento sutis, desligados com `prefers-reduced-motion`.
- Menu: coração + "cuida company" à mão no desktop; só o coração no celular (até 700 px). Teste em aberto: confirmar se o coração sozinho se sustenta.
- Sistemas e Sobre usam as telas e o retrato do site no ar (`../assets/img/`, `../sobre/mozi.webp`), então a pasta precisa estar dentro do repositório do site.
- Fonte da exploração: `produtos/cuida/brand/idv-sobria/` no vault (README com tokens e conflitos com o DNA).
- Pra ver: `python3 -m http.server` nesta pasta e abrir `/idv-meio-termo/`.
