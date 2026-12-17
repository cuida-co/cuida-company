# Plano de equiparação: site real × protótipo IDV A+B (meio-termo)

Branch `exp/idv-meio-termo`. Nada vai pra produção sem `vercel --prod`, que só roda com o ok da Mozi.

| # | Frente | O que muda | Onde |
|---|---|---|---|
| 1 | Tokens | raio 20→12, botão (era pílula) →8, traço 2→1, foco 3→2, pesos de título (500) e forte (700), altura do topo 72 | `css/tokens.css` |
| 2 | Camada IDV | tipografia (900→500, escala menor), botões, linhas A (escada), cartões com contorno, rodapé, container de 1200 px, revelação ao rolar | `css/idv.css`, carregado por último em todas as páginas |
| 3 | Topo | símbolo vermelho + assinatura à mão no lugar da palavra "cuida"; no celular só o símbolo | 12 páginas |
| 4 | Home | abertura nova (frase + símbolo, sem a palavra gigante), faixa de palavras com scroll (4 fileiras), como funciona com cenas em loop | `index.html`, `js/reel.js` |
| 5 | Copy | garantia otimista no lugar de "7 dias pra desistir e receber tudo de volta" | home, kit-core, ajeita-meu-insta |
| 6 | Sobre | foto maior sem moldura, "Nebu" em fonte script | `sobre/` |
| 7 | Sistemas | respiro entre texto e print | `plataformas/` |
| 8 | Demais páginas | herdam por tokens + camada IDV: kits, quiz, contato, clientes, edita-core-*, kit-core, ajeita | conferência por screenshot |
| 9 | Verificação | fluxos (abas, quiz, contato, login), overflow, console, mobile | Playwright local |
| 10 | Fora desta rodada | balão 3D da abertura (`coracao-balao.js`, sai da home porque a abertura nova não usa), `alternativo/` e `ds/` (noindex), fonte Virus Script (precisa do arquivo) | |
