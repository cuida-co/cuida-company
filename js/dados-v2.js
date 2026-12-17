/* cuida: dados da VERSÃO ALTERNATIVA do site (alternativo/index.html), caminho de catálogo completo.
   Aqui mora o conteúdo que a Mozi troca sem mexer no layout: novidades (com data de expiração), perfis, iniciativas,
   plataformas, catálogo de soluções com status, calculadora, passos, contadores, diferenciais e perguntas frequentes.
   O desenho está em css/catalogo.css e a montagem em js/catalogo.js.

   Marcadores {{confirmar: ...}} e {{link: ...}} são lacunas reais: ficam visíveis aqui, no código, e na lista de entrega (LACUNAS.md).
   Nenhum depoimento, logo, avaliação ou número de resultado existe nesta versão: só com fonte e autorização registradas.
   Texto de botão diz o que acontece ao clicar ("Conhecer o Órbitas", "Testar o Ether grátis"). Sem gíria. */

window.CUIDA_V2 = {

  /* ---------- grafia ----------
     Nomes de exibição que mantêm a caixa como estão aqui (o CSS põe títulos em minúsculas; estes ficam de fora via data-grafia="fixa").
     Regra da casa: "Edita Core Basic" e "Edita Core Pro" exatamente assim, "LARÔ.IA" em maiúsculas com acento. */
  grafiaFixa: ["LARÔ.IA", "Edita Core", "Edita Core Basic", "Edita Core Pro", "Edita Core e Ether"],

  /* ---------- 3. novidades ----------
     "expira" (AAAA-MM-DD): depois desse dia a novidade sai da faixa sozinha. Se todas vencerem, a faixa some.
     Ether: 07/01/2027 é a data do briefing (fim do beta grátis). Edita Core: a data de expiração é sugestão, a Mozi decide.
     Para ver como fica em outra data: acrescentar ?hoje=2027-01-10 ao endereço da página. */
  novidades: [
    {
      id: "editacore", titulo: "Edita Core à venda",
      texto: "Edição de vídeo pelo Claude ou pelo Codex. Edita Core Basic, corte e legenda, R$ 197. Edita Core Pro, com motion e efeitos, R$ 497.",
      cta: { texto: "Ver o Edita Core", destino: "../edita-core-basic/", nome: "Edita Core" },
      expira: "2027-01-13"
    },
    {
      id: "ether", titulo: "Ether em beta grátis até 07/01/2027",
      texto: "App de tarefa, rotina e metas num só lugar. Constância sem sermão. Dia em branco fica em branco, e voltar custa uma linha.",
      cta: { texto: "Testar o Ether grátis", destino: "https://akasa-v1-app.vercel.app/", nome: "Ether" },
      expira: "2027-01-07"
    }
  ],

  /* ---------- 4. comece por aqui ---------- */
  perfis: [
    {
      id: "espiritualidade", rotulo: "sou astróloga ou trabalho com espiritualidade",
      dor: "Depois de cada consulta, organizar o que foi dito e montar o material para entregar toma um tempo que não é de atendimento.",
      iniciativa: "Órbitas",
      solucao: "A Órbitas é um sistema para astrólogas. Você sobe a gravação da consulta e recebe a sua interpretação organizada em cards editáveis, para revisar e entregar em PDF com a sua marca. A plataforma não interpreta o mapa por você.",
      status: "teste de 7 dias, até 10 leituras grátis, sem cartão",
      ctas: [{ texto: "Conhecer o Órbitas", destino: "https://orbitas.app.br", nome: "Órbitas" }]
    },
    {
      id: "criadores", rotulo: "crio conteúdo sem equipe",
      dor: "Gravar é rápido. Editar, legendar e lembrar onde parou é o que come a semana.",
      iniciativa: "Edita Core e Ether",
      solucao: "Edição de vídeo pelo Claude ou pelo Codex, no Edita Core Basic (corte e legenda) ou no Edita Core Pro (com motion e efeitos), e o Ether, um app de tarefa, rotina e metas num só lugar.",
      status: "Edita Core à venda. Ether em beta grátis até 07/01/2027.",
      ctas: [
        { texto: "Ver o Edita Core", destino: "../edita-core-basic/", nome: "Edita Core" },
        { texto: "Testar o Ether grátis", destino: "https://akasa-v1-app.vercel.app/", nome: "Ether" }
      ]
    },
    {
      id: "projetos", rotulo: "tenho escritório de arquitetura, engenharia ou interiores",
      dor: "Escritório de projeto também vive de tarefa repetida, e cada hora nela é uma hora fora do projeto.",
      iniciativa: "LARÔ.IA",
      solucao: "A LARÔ.IA são agentes de IA para escritório de arquitetura, engenharia e interiores, com diagnóstico gratuito como porta de entrada.",
      status: "no ar, com diagnóstico gratuito",
      ctas: [{ texto: "Conhecer a LARÔ.IA", destino: "https://laro.ia.br", nome: "LARÔ.IA" }]
    },
    {
      id: "operacao", rotulo: "quero um sistema para a minha operação",
      dor: "Você já vende e perdeu o controle do processo manual.",
      iniciativa: "Sistema sob medida",
      solucao: "Conta o que você faz e onde trava. A gente conversa e vê se faz sentido montar um sistema.",
      status: "sob conversa",
      ctas: [{ texto: "Conversar sobre o meu caso", destino: "#sob-medida", nome: "sistema sob medida" }]
    }
  ],

  /* ---------- 5. iniciativas ----------
     tom: "vermelho" ou "branco" (definido em css/tokens.css). ctas[0] é o link do bloco inteiro. */
  iniciativas: [
    { id: "ether", num: "01", nome: "ether", tom: "vermelho", funcao: "App de tarefa, rotina e metas num só lugar. Constância sem sermão.",
      status: "beta grátis até 07/01/2027", ctas: [{ texto: "Testar o Ether grátis", destino: "https://akasa-v1-app.vercel.app/", nome: "Ether" }] },
    { id: "orbitas", num: "02", nome: "órbitas", tom: "branco", funcao: "Sistema para astrólogas. Organiza a interpretação dela em cards editáveis, sem interpretar o mapa por ela.",
      status: "teste de 7 dias, até 10 leituras grátis, sem cartão", ctas: [{ texto: "Conhecer o Órbitas", destino: "https://orbitas.app.br", nome: "Órbitas" }] },
    { id: "laroia", num: "03", nome: "LARÔ.IA", tom: "vermelho", funcao: "Agentes de IA para escritório de arquitetura, engenharia e interiores.",
      status: "diagnóstico gratuito como porta de entrada", ctas: [{ texto: "Conhecer a LARÔ.IA", destino: "https://laro.ia.br", nome: "LARÔ.IA" }] },
    { id: "editacore", num: "04", nome: "Edita Core", tom: "branco", funcao: "Edição de vídeo pelo Claude ou pelo Codex. Basic para corte e legenda, Pro com motion e efeitos.",
      status: "Basic R$ 197 · Pro R$ 497",
      ctas: [
        { texto: "Ver o Basic", destino: "../edita-core-basic/", nome: "Edita Core Basic" },
        { texto: "Ver o Pro", destino: "../edita-core-pro/", nome: "Edita Core Pro" }
      ] },
    { id: "kitcore", num: "05", nome: "kits e criando em paz", tom: "vermelho", funcao: "Produtos da Mozi. O Ajeita Meu Insta arruma o seu perfil. O Kit Core traz os sistemas que a casa usa no dia a dia, em comandos que rodam dentro do Claude Code ou do Codex.",
      status: "Ajeita Meu Insta R$ 19,90 · Kit Core R$ 37,90",
      ctas: [
        { texto: "Ver o kit", destino: "../ajeita-meu-insta/", nome: "Ajeita Meu Insta", nomeVisivel: true },
        { texto: "Comprar o Kit Core", destino: "https://www.asaas.com/c/fecavsge96hcbkv4", nome: "Kit Core", nomeVisivel: true },
        { texto: "Perguntar sobre o Criando em Paz", destino: "mailto:oi@cuidacompany.com.br?subject=Criando%20em%20Paz", nome: "Criando em Paz", nomeVisivel: true }
      ] }
  ],
  /* Produto pausado ou esgotado não aparece em nenhum lugar do site. */

  /* ---------- 6. plataformas: painel e conversa de EXEMPLO ----------
     Tudo aqui é desenhado em código, com dados fictícios e rotulado como exemplo. Nenhum dado real de cliente, nenhum número é resultado.
     {{confirmar: tela real autorizada de Ether ou Órbitas}}: se vier, ela substitui o painel. */
  plataformas: {
    painel: {
      rotulo: "painel de exemplo",
      aviso: "dados de exemplo, não são resultados",
      blocos: [
        { titulo: "tarefas de hoje", itens: ["responder as dúvidas do lançamento", "revisar os cards da consulta", "aprovar as legendas da semana"] },
        { titulo: "pedidos aguardando aprovação", itens: ["pedido de exemplo A", "pedido de exemplo B"] },
        { titulo: "comentários com palavra-chave na fila", itens: ["palavra-chave: quero", "palavra-chave: preço"] }
      ],
      numeros: [
        { rotulo: "tarefas feitas", valor: "12 de 18" },
        { rotulo: "aprovações pendentes", valor: "2" },
        { rotulo: "respostas na fila", valor: "5" }
      ]
    },
    conversaRotulo: "conversa de exemplo",
    conversa: [
      { de: "pessoa", texto: "Vocês têm sistema para astróloga?" },
      { de: "cuida", texto: "Temos. A Órbitas organiza a sua interpretação em cards editáveis a partir da gravação da consulta, para você revisar e entregar em PDF com a sua marca." },
      { de: "pessoa", texto: "E ela publica sozinha?" },
      { de: "cuida", texto: "Não. Nada sai sem você, e a plataforma não interpreta o mapa por você." },
      { de: "pessoa", texto: "Quero testar." },
      { de: "cuida", texto: "Posso te mandar o caminho do teste. Prefere começar hoje ou amanhã?" }
    ],
    fichas: ["aprovação humana nos pontos sensíveis", "dados da sua operação, não da plataforma", "status real em cada solução"]
  },

  /* ---------- 7. catálogo: as soluções, cada uma com o seu status ----------
     selo = fato sobre o estado. */
  catalogo: [
    { nome: "Ether", funcao: "App de tarefa, rotina e metas num só lugar.", selo: "beta até 07/01/2027",
      marcadores: ["constância sem sermão", "dia em branco fica em branco", "voltar custa uma linha"],
      cta: { texto: "Testar o Ether grátis", destino: "https://akasa-v1-app.vercel.app/", nome: "Ether" } },
    { nome: "Órbitas", funcao: "Sistema para astrólogas.", selo: "teste de 7 dias",
      marcadores: ["você sobe a gravação da consulta", "interpretação em cards editáveis, em PDF com a sua marca", "a plataforma não interpreta o mapa por você"],
      cta: { texto: "Conhecer o Órbitas", destino: "https://orbitas.app.br", nome: "Órbitas" } },
    { nome: "LARÔ.IA", funcao: "Agentes de IA para escritório de arquitetura, engenharia e interiores.", selo: "no ar",
      marcadores: ["arquitetura, engenharia e interiores", "diagnóstico gratuito como porta de entrada", "no ar"],
      cta: { texto: "Conhecer a LARÔ.IA", destino: "https://laro.ia.br", nome: "LARÔ.IA" } },
    { nome: "Edita Core Basic", funcao: "Corte, legenda e enquadramento pelo Claude ou pelo Codex, R$ 197.", selo: "à venda",
      marcadores: ["corta pausa, respiro e erro", "legenda palavra por palavra", "R$ 197"],
      cta: { texto: "Ver o Basic", destino: "../edita-core-basic/", nome: "Edita Core Basic" } },
    { nome: "Edita Core Pro", funcao: "Edição completa com motion e efeitos pelo Claude ou pelo Codex, R$ 497.", selo: "à venda",
      marcadores: ["tudo do Basic", "motion, efeitos e trilha", "R$ 497"],
      cta: { texto: "Ver o Pro", destino: "../edita-core-pro/", nome: "Edita Core Pro" } },
    { nome: "Ajeita Meu Insta", funcao: "Diagnóstico, posicionamento e 30 dias de posts para o seu perfil, R$ 19,90.", selo: "à venda",
      marcadores: ["diagnóstico, bio e calendário", "o Claude aplica no celular com a sua aprovação", "R$ 19,90"],
      cta: { texto: "Ver o kit", destino: "../ajeita-meu-insta/", nome: "Ajeita Meu Insta" } },
    { nome: "Kit Core", funcao: "Os sistemas da casa em comandos que rodam dentro do Claude Code ou do Codex, R$ 37,90.", selo: "no ar",
      marcadores: ["comandos para imagem, campanha, marca e redes sociais", "pagamento único, garantia de 7 dias", "roda no computador, com conta paga do Claude ou do Codex"],
      cta: { texto: "Comprar", destino: "https://www.asaas.com/c/fecavsge96hcbkv4", nome: "Kit Core" } },
    { nome: "Criando em Paz", funcao: "Produto assinado pela Mozi.", selo: "produto da Mozi",
      marcadores: ["produto da Mozi", "assinado pela Mozi"],
      cta: { texto: "Perguntar sobre o Criando em Paz", destino: "mailto:oi@cuidacompany.com.br?subject=Criando%20em%20Paz", nome: "Criando em Paz" } }
  ],

  /* ---------- 8. calculadora de horas devolvidas ----------
     horasDevolvidasPorMes = horas por semana × parte automatizável × 4,33.  valorMes = horas × valor da hora.  valorAno = valorMes × 12. */
  calculadora: {
    semanasPorMes: 4.33,
    campos: [
      { id: "horas", rotulo: "Horas por semana em tarefa manual repetida", unidade: "h", min: 1, max: 40, padrao: 10, passo: 1 },
      { id: "valor", rotulo: "Valor da sua hora, em reais", unidade: "R$", min: 20, max: 500, padrao: 100, passo: 5 },
      { id: "parte", rotulo: "Parte que dá para automatizar, em porcentagem", unidade: "%", min: 10, max: 90, padrao: 60, passo: 5 }
    ],
    honestidade: "Estimativa com os números que você colocou. Nem tudo automatiza, e o que automatiza continua pedindo aprovação humana."
  },

  /* ---------- 11. dados e limites ---------- */
  limites: [
    { titulo: "Aprovação humana", texto: "ponto sensível não sai sem uma pessoa olhar." },
    { titulo: "Seus dados, suas contas", texto: "sistema montado nas suas contas e ferramentas sempre que possível, sem refém de plataforma." },
    { titulo: "Status real", texto: "no ar, beta ou lançamento, dito na página." },
    { titulo: "Sem promessa milagrosa", texto: "automação devolve tempo de tarefa repetida. Não vende por você sozinha." }
  ],
  // {{confirmar: qualquer selo ou conformidade antes de publicar}}: nenhuma conformidade, certificação ou auditoria é afirmada nesta versão.

  /* ---------- 12. por que a Cuida ---------- */
  contadores: [
    { valor: "2016", rotulo: "ano de fundação, em Salvador/BA" },
    { valor: "5", rotulo: "iniciativas na casa" },
    { valor: "3", rotulo: "setores com iniciativa própria" }
  ],
  diferenciais: [
    { titulo: "Sistema próprio", texto: "Ether, Órbitas e LARÔ.IA nasceram de problema real da casa, não de revenda." },
    { titulo: "IA sem enfeite", texto: "entra onde tira trabalho manual, sai de onde a decisão é humana." },
    { titulo: "Página que capta", texto: "site como parte do sistema, nunca site sozinho." },
    { titulo: "Integração com o que já existe", texto: "suas contas, suas ferramentas, seus dados." },
    { titulo: "Espiritualidade no desenho", texto: "sistema que respeita o ritmo e o norte de quem usa." }
  ],

  /* ---------- 13. prova social ----------
     {{confirmar: depoimentos autorizados}}: nenhum depoimento, estrela, nota ou frase de cliente é publicado.
     A seção não existe na página pública. Quando houver depoimento real, nomeado e autorizado, ele entra aqui. */
  depoimentos: [],

  /* ---------- 14. parceiros: só parceria confirmada ----------
     {{confirmar: parceiros e autorizações}}: novo parceiro entra com nome, papel e autorização registrados. */
  parceiros: [],

  /* ---------- 17. perguntas frequentes ---------- */
  faq: [
    { p: "O que a Cuida faz?", r: "Cria sistemas, produtos e plataformas para criativos sem equipe: página, fluxo, painel e automação com aprovação humana, além das iniciativas próprias Ether, Órbitas, LARÔ.IA, Edita Core e Kit Core." },
    { p: "Vocês fazem só o site?", r: "Não. Site entra como parte do sistema. Site sozinho, sem fluxo e sem captação organizada, a gente não vende." },
    { p: "Vocês montam sistema sob medida?", r: "Depende do caso. Conta o que você faz e onde trava, e a gente responde se faz sentido." },
    { p: "Preciso saber tecnologia?", r: "Não. Os kits vêm com passo a passo, e a decisão continua sua nos pontos sensíveis." },
    { p: "A IA atende e vende sozinha?", r: "Não prometemos isso. A IA organiza, qualifica e prepara. Aprovação humana fica onde a conversa importa." },
    { p: "Meus dados ficam onde?", r: "Nas suas contas e ferramentas sempre que possível." },
    { p: "E se eu ainda não vendo?", r: "Comece pelos kits: o Ajeita Meu Insta custa R$ 19,90 e o Kit Core, R$ 37,90." },
    { p: "Vocês atendem qual setor?", r: "Espiritualidade e cuidado, criadores e comunicação, arquitetura e projetos e pequenos negócios com processo manual repetido." },
    { p: "Como começo?", r: "Escolhe um kit, testa uma plataforma ou escreve pra gente pelo e-mail do rodapé." }
  ],

  /* ---------- 18. conteúdos e lista ----------
     {{confirmar: conteúdos para exibir}}: até três conteúdos reais e recentes do @big.mozi ou do Moziverso, { titulo, data, link }.
     Vazio = a grade não vai ao ar (nenhum card inventado). */
  conteudos: []
};
