/* cuida: dados da VERSÃO ALTERNATIVA do site (alternativo/index.html), caminho de catálogo completo.
   Aqui mora o conteúdo que a Mozi troca sem mexer no layout: novidades (com data de expiração), perfis, iniciativas,
   plataformas, catálogo de soluções com status, calculadora, passos, contadores, diferenciais e perguntas frequentes.
   Preços, prazos e condições vêm de js/dados.js (oferta). Aqui só aparecem como {diagnostico}, {implantacao}, {sustentacao}, {faixaAlta}.
   O desenho está em css/catalogo.css e a montagem em js/catalogo.js.

   Marcadores {{confirmar: ...}} e {{link: ...}} são lacunas reais: ficam visíveis aqui, no código, e na lista de entrega (LACUNAS.md).
   Nenhum depoimento, logo, avaliação ou número de resultado existe nesta versão: só com fonte e autorização registradas.
   Texto de botão só pode ser "Pega o seu", "Vê se é sua cara" ou "Entra". */

window.CUIDA_V2 = {

  /* ---------- grafia ----------
     Nomes de exibição que mantêm a caixa como estão aqui (o CSS põe títulos em minúsculas; estes ficam de fora via data-grafia="fixa").
     Regra da casa: "Edit AI" e "Editzinho" exatamente assim, "LARÔ.IA" em maiúsculas com acento. */
  grafiaFixa: ["LARÔ.IA", "Edit AI", "Editzinho", "Edit AI e Editzinho", "Edit AI, Editzinho e Ether"],

  /* ---------- 3. novidades ----------
     "expira" (AAAA-MM-DD): depois desse dia a novidade sai da faixa sozinha. Se todas vencerem, a faixa some.
     Ether: 07/01/2027 é a data do briefing (fim do beta grátis). Edit AI: a data de expiração é SUGESTÃO minha, a Mozi decide.
     Para ver como fica em outra data: acrescentar ?hoje=2027-01-10 ao endereço da página. */
  novidades: [
    {
      id: "editai", titulo: "Edit AI e Editzinho chegam em 14/12/2026",
      texto: "Edição de vídeo pelo Claude: Edit AI completo, R$ 497; Editzinho básico, sem motion sob medida, R$ 197.",
      cta: { texto: "Pega o seu", destino: "#contato", nome: "Edit AI e Editzinho" },
      expira: "2027-01-13"
    },
    {
      id: "ether", titulo: "Ether em beta grátis até 07/01/2027",
      texto: "App de tarefa, rotina e metas num só lugar. Constância sem sermão. Dia em branco fica em branco, e voltar custa uma linha.",
      cta: { texto: "Entra", destino: "https://akasa-v1-app.vercel.app/", nome: "Ether" },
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
      ctas: [{ texto: "Vê se é sua cara", destino: "https://orbitas.app.br", nome: "Órbitas" }]
    },
    {
      id: "criadores", rotulo: "crio conteúdo sem equipe",
      dor: "Gravar é rápido. Editar, legendar e lembrar onde parou é o que come a semana.",
      iniciativa: "Edit AI, Editzinho e Ether",
      solucao: "Edição de vídeo pelo Claude, completa (Edit AI) ou básica (Editzinho), e o Ether, um app de tarefa, rotina e metas num só lugar.",
      status: "Edit AI e Editzinho: lançamento em 14/12/2026. Ether: beta grátis até 07/01/2027.",
      ctas: [
        { texto: "Pega o seu", destino: "#contato", nome: "Edit AI e Editzinho" },
        { texto: "Entra", destino: "https://akasa-v1-app.vercel.app/", nome: "Ether" }
      ]
    },
    {
      id: "projetos", rotulo: "tenho escritório de arquitetura, engenharia ou interiores",
      dor: "Escritório de projeto também vive de tarefa repetida, e cada hora nela é uma hora fora do projeto.",
      iniciativa: "LARÔ.IA",
      solucao: "A LARÔ.IA são agentes de IA para escritório de arquitetura, engenharia e interiores, com diagnóstico gratuito como porta de entrada.",
      status: "no ar, em parceria com a Affectio",
      ctas: [{ texto: "Vê se é sua cara", destino: "https://laro.ia.br", nome: "LARÔ.IA" }]
    },
    {
      id: "cultura", rotulo: "trabalho com cultura e editais",
      dor: "Edital certo existe. Encontrar e montar a candidatura na mão é que derruba.",
      iniciativa: "Embalo",
      solucao: "Editais, prêmios e residências cruzados com o seu perfil, com trilhas curtas para o que falta.",
      status: "em processo no BNDES Garagem 2026",
      ctas: [{ texto: "Vê se é sua cara", destino: "#contato", nome: "Embalo" }]
    },
    {
      id: "operacao", rotulo: "quero um sistema para a minha operação",
      dor: "Você já vende e perdeu o controle do processo manual.",
      iniciativa: "Implantação Cuida",
      solucao: "A gente implanta um fluxo por vez, com você operando no fim.",
      status: "uma vaga por vez, por aplicação",
      ctas: [{ texto: "Vê se é sua cara", destino: "#aplicacao", nome: "implantação cuida" }]
    }
  ],

  /* ---------- 5. iniciativas ----------
     tom: "vermelho" ou "branco" (definido em css/tokens.css). ctas[0] é o link do bloco inteiro. */
  iniciativas: [
    { id: "ether", num: "01", nome: "ether", tom: "vermelho", funcao: "App de tarefa, rotina e metas num só lugar. Constância sem sermão.",
      status: "beta grátis até 07/01/2027", ctas: [{ texto: "Entra", destino: "https://akasa-v1-app.vercel.app/", nome: "Ether" }] },
    { id: "orbitas", num: "02", nome: "órbitas", tom: "branco", funcao: "Sistema para astrólogas. A plataforma não interpreta o mapa por ela.",
      status: "teste de 7 dias, até 10 leituras grátis, sem cartão", ctas: [{ texto: "Vê se é sua cara", destino: "https://orbitas.app.br", nome: "Órbitas" }] },
    { id: "laroia", num: "03", nome: "LARÔ.IA", tom: "vermelho", funcao: "Agentes de IA para escritório de arquitetura, engenharia e interiores, em parceria com a Affectio.",
      status: "diagnóstico gratuito como porta de entrada", ctas: [{ texto: "Vê se é sua cara", destino: "https://laro.ia.br", nome: "LARÔ.IA" }] },
    { id: "embalo", num: "04", nome: "embalo", tom: "branco", funcao: "Editais, prêmios e residências cruzados com o perfil do criativo.",
      status: "em processo no BNDES Garagem 2026",
      ctas: [{ texto: "Vê se é sua cara", destino: "#contato", nome: "Embalo" }] },
    { id: "editai", num: "05", nome: "Edit AI e Editzinho", tom: "vermelho", funcao: "Edição de vídeo pelo Claude, completa ou básica.",
      status: "lançamento em 14/12/2026, R$ 497 e R$ 197",
      ctas: [{ texto: "Pega o seu", destino: "#contato", nome: "Edit AI e Editzinho" }] },
    { id: "kitcore", num: "06", nome: "kit core e criando em paz", tom: "branco", funcao: "Produtos da Mozi. O Kit Core traz os sistemas que a casa usa no dia a dia, em comandos que rodam dentro do Claude Code.",
      status: "Kit Core, R$ 37,90",
      ctas: [
        { texto: "Pega o seu", destino: "https://moziverso.com.br/kits/core", nome: "Kit Core", nomeVisivel: true },
        { texto: "Pega o seu", destino: "#contato", nome: "Criando em Paz", nomeVisivel: true }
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

  /* ---------- 7. catálogo: onze soluções, cada uma com o seu status ----------
     selo = fato sobre o estado. Preços de produto só onde já confirmado no briefing. Itens 9 a 11 usam os preços da oferta
     (js/dados.js): {{confirmar: preços e condições antes de publicar}}. */
  catalogo: [
    { nome: "Ether", funcao: "App de tarefa, rotina e metas num só lugar.", selo: "beta até 07/01/2027",
      marcadores: ["constância sem sermão", "dia em branco fica em branco", "voltar custa uma linha"],
      cta: { texto: "Entra", destino: "https://akasa-v1-app.vercel.app/", nome: "Ether" } },
    { nome: "Órbitas", funcao: "Sistema para astrólogas.", selo: "teste de 7 dias",
      marcadores: ["você sobe a gravação da consulta", "interpretação em cards editáveis, em PDF com a sua marca", "a plataforma não interpreta o mapa por você"],
      cta: { texto: "Vê se é sua cara", destino: "https://orbitas.app.br", nome: "Órbitas" } },
    { nome: "LARÔ.IA", funcao: "Agentes de IA para escritório de arquitetura, engenharia e interiores.", selo: "no ar",
      marcadores: ["arquitetura, engenharia e interiores", "diagnóstico gratuito como porta de entrada", "em parceria com a Affectio"],
      cta: { texto: "Vê se é sua cara", destino: "https://laro.ia.br", nome: "LARÔ.IA" } },
    { nome: "Embalo", funcao: "Editais cruzados com o seu perfil.", selo: "BNDES Garagem 2026",
      marcadores: ["editais, prêmios e residências", "cruzados com o perfil de quem cria", "trilhas curtas para o que falta"],
      cta: { texto: "Vê se é sua cara", destino: "#contato", nome: "Embalo" } },
    { nome: "Edit AI", funcao: "Edição completa de vídeo pelo Claude, R$ 497.", selo: "lançamento 14/12/2026",
      marcadores: ["edição completa", "feita pelo Claude", "R$ 497"],
      cta: { texto: "Pega o seu", destino: "#contato", nome: "Edit AI" } },
    { nome: "Editzinho", funcao: "Edição básica, sem motion sob medida, R$ 197.", selo: "lançamento 14/12/2026",
      marcadores: ["edição básica", "sem motion sob medida", "R$ 197"],
      cta: { texto: "Pega o seu", destino: "#contato", nome: "Editzinho" } },
    { nome: "Kit Core", funcao: "Os sistemas da casa em comandos que rodam dentro do Claude Code, R$ 37,90.", selo: "no ar",
      marcadores: ["comandos para imagem, campanha, marca e redes sociais", "pagamento único, garantia de 7 dias", "roda no computador, com conta paga do Claude"],
      cta: { texto: "Pega o seu", destino: "https://moziverso.com.br/kits/core", nome: "Kit Core" } },
    { nome: "Criando em Paz", funcao: "Produto assinado pela Mozi.", selo: "produto da Mozi",
      marcadores: ["produto da Mozi", "assinado pela Mozi"],
      cta: { texto: "Pega o seu", destino: "#contato", nome: "Criando em Paz" } },
    { nome: "diagnóstico cuida", funcao: "Mapa da operação e escolha do fluxo, {diagnostico} abatível.", selo: "por aplicação",
      marcadores: ["mapa da operação", "escolha de um fluxo principal", "abatido da implantação se fechar em até 30 dias"],
      cta: { texto: "Vê se é sua cara", destino: "#aplicacao", nome: "diagnóstico" } },
    { nome: "implantação cuida", funcao: "Página, fluxo, painel e treinamento em quatro semanas, {implantacao} nos primeiros casos.", selo: "uma vaga por vez",
      marcadores: ["página de oferta, fluxo e painel", "treinamento gravado e manual curto", "30 dias de correção depois da entrega"],
      cta: { texto: "Vê se é sua cara", destino: "#aplicacao", nome: "implantação" } },
    { nome: "sustentação cuida", funcao: "Uma melhoria por mês e suporte assíncrono, {sustentacao}/mês.", selo: "para quem já implantou",
      marcadores: ["uma melhoria por mês", "suporte assíncrono em horário comercial", "opcional"],
      cta: { texto: "Vê se é sua cara", destino: "#aplicacao", nome: "sustentação" } }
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
    honestidade: "Estimativa com os números que você colocou. Nem tudo automatiza, e o que automatiza continua pedindo aprovação humana. O diagnóstico diz o que, no seu caso, sai da mão de verdade."
  },

  /* ---------- 9. como funciona ---------- */
  passos: [
    { titulo: "Você conta onde trava", texto: "aplicação curta, sem compromisso e sem WhatsApp aberto." },
    { titulo: "A Cuida lê e responde", texto: "se não couber, a gente diz e indica kit ou produto." },
    { titulo: "Diagnóstico", texto: "mapa da operação e escolha de um fluxo principal." },
    { titulo: "Página no ar", texto: "oferta explicada e captação funcionando." },
    { titulo: "Fluxo e painel", texto: "automação com aprovação humana e acompanhamento simples." },
    { titulo: "Treinamento", texto: "você aprende a operar, com manual curto e gravação." },
    { titulo: "Autonomia e sustentação", texto: "o sistema fica com você. Sustentação opcional, uma melhoria por mês." }
  ],

  /* ---------- 11. dados e limites ---------- */
  limites: [
    { titulo: "Aprovação humana", texto: "ponto sensível não sai sem uma pessoa olhar." },
    { titulo: "Seus dados, suas contas", texto: "sistema montado nas suas contas e ferramentas sempre que possível, sem refém de plataforma." },
    { titulo: "Status real", texto: "no ar, beta, lançamento ou por aplicação, dito na página." },
    { titulo: "Sem promessa milagrosa", texto: "automação devolve tempo de tarefa repetida. Não vende por você sozinha." }
  ],
  // {{confirmar: qualquer selo ou conformidade antes de publicar}}: nenhuma conformidade, certificação ou auditoria é afirmada nesta versão.

  /* ---------- 12. por que a Cuida ---------- */
  contadores: [
    { valor: "2016", rotulo: "ano de fundação, em Salvador/BA" },
    { valor: "6", rotulo: "iniciativas na casa" },
    { valor: "4", rotulo: "setores atendidos pelo portfólio" },
    { valor: "1", rotulo: "implantação por vez, para caber na vida de quem entrega e de quem recebe" }
  ],
  diferenciais: [
    { titulo: "Sistema próprio", texto: "Ether, Órbitas e LARÔ.IA nasceram de problema real da casa, não de revenda." },
    { titulo: "IA sem enfeite", texto: "entra onde tira trabalho manual, sai de onde a decisão é humana." },
    { titulo: "Sob medida com limite", texto: "um fluxo por vez, escopo fechado, exclusão dita antes." },
    { titulo: "Página que capta", texto: "site como parte do sistema, nunca site sozinho." },
    { titulo: "Integração com o que já existe", texto: "suas contas, suas ferramentas, seus dados." },
    { titulo: "Treinamento de verdade", texto: "você opera sozinha no fim, com manual e gravação." },
    { titulo: "Suporte assíncrono", texto: "horário comercial, sem plantão e sem WhatsApp aberto." },
    { titulo: "Espiritualidade no desenho", texto: "sistema que respeita o ritmo e o norte de quem usa." }
  ],

  /* ---------- 13. prova social ----------
     {{confirmar: depoimentos autorizados}}: nenhum depoimento, estrela, nota ou frase de cliente é publicado.
     A seção não existe na página pública. Quando houver depoimento real, nomeado e autorizado, ele entra aqui. */
  depoimentos: [],

  /* ---------- 14. parceiros: só parceria confirmada ----------
     {{confirmar: parceiros e autorizações}}: novo parceiro entra com nome, papel e autorização registrados. */
  parceiros: [
    { nome: "Affectio", papel: "parceria na LARÔ.IA, agentes de IA para escritórios de arquitetura, engenharia e interiores." }
  ],

  /* ---------- 17. perguntas frequentes ---------- */
  faq: [
    { p: "O que a Cuida faz?", r: "Cria sistemas, produtos e plataformas para criativos sem equipe: página, fluxo, painel e automação com aprovação humana, além das iniciativas próprias Ether, Órbitas, LARÔ.IA, Embalo e Edit AI." },
    { p: "Vocês fazem só o site?", r: "Não. Site entra como parte do sistema. Site sozinho, sem fluxo e sem captação organizada, a gente não vende." },
    { p: "Quanto custa implantar um sistema?", r: "Diagnóstico de {diagnostico}, abatido da implantação. Implantação a partir de {implantacao} nos primeiros casos, uma vaga por vez. Sustentação opcional de {sustentacao}/mês.",
      pendente: "confirmar: preços antes de publicar" },
    { p: "Quanto tempo leva?", r: "Quatro semanas para um fluxo principal, com uma sessão por semana e respostas em até dois dias úteis. Sem isso, o prazo anda junto." },
    { p: "Preciso saber tecnologia?", r: "Não. O treinamento e o manual fazem parte da entrega, e a decisão continua sua nos pontos sensíveis." },
    { p: "A IA atende e vende sozinha?", r: "Não prometemos isso. A IA organiza, qualifica e prepara. Aprovação humana fica onde a conversa importa." },
    { p: "Meus dados ficam onde?", r: "Nas suas contas e ferramentas sempre que possível. O desenho de cada implantação diz onde cada dado mora antes de construir." },
    { p: "E se eu ainda não vendo?", r: "A implantação é para operação que já vende. Para começar, os kits e produtos da Mozi são o caminho." },
    { p: "Vocês atendem qual setor?", r: "Espiritualidade e cuidado, criadores e comunicação, cultura e projetos e pequenos negócios com processo manual repetido." },
    { p: "Como começo?", r: "Pela aplicação nesta página. A gente lê, responde por e-mail e, se couber, agenda o diagnóstico." }
  ],

  /* ---------- 18. conteúdos e lista ----------
     {{confirmar: conteúdos para exibir}}: até três conteúdos reais e recentes do @big.mozi ou do Moziverso, { titulo, data, link }.
     Vazio = a grade não vai ao ar (nenhum card inventado). */
  conteudos: [],
  lista: {
    privacidade: "um e-mail quando abrir vaga ou lançar produto. sem spam.",
    /* Destino da fase 1: e-mail provisório da casa. "mailto" abre o e-mail do visitante com o endereço dele no corpo; o envio só acontece quando ele aperta enviar lá.
       Alternativa: { tipo: "post", valor: "https://..." } (JSON: { email }). */
    destino: { tipo: "mailto", valor: "cuidacompany@gmail.com" },
    textoMailto: "abrimos o seu e-mail com o pedido pronto, endereçado a cuidacompany@gmail.com. falta só enviar por lá. se nada abriu, escreva para esse endereço.",
    textoSemDestino: "não deu para abrir o envio por aqui. escreva para cuidacompany@gmail.com."
  }
};

/* ---------- 19. aplicação desta versão ----------
   Mesma oferta, mesmo destino e mesmas mensagens de js/dados.js. Muda só a lista de campos: o setor ganha "instituição"
   e entra o campo opcional "quem indicou". */
(function () {
  var D = window.CUIDA_DADOS;
  if (!D) return;
  var campos = D.aplicacao.campos.map(function (c) { return c; });
  campos.forEach(function (c, i) {
    if (c.id === "setor") {
      campos[i] = Object.assign({}, c, { opcoes: ["espiritualidade e cuidado", "criadores e comunicação", "cultura e projetos", "pequeno negócio", "instituição", "outro"] });
    }
  });
  campos.push({ id: "indicacao", rotulo: "Quem indicou", tipo: "text", obrigatorio: false, ajuda: "opcional" });
  window.CUIDA_APLICACAO_ATIVA = Object.assign({}, D.aplicacao, { campos: campos });
})();
