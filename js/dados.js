/* cuida — dados da seção "portfólio por setor + Implantação Cuida".
   Aqui mora o CONTEÚDO que a Mozi troca sem mexer no layout: setores, oferta (preços, prazos, entregáveis) e formulário.
   O desenho está em css/style.css e a montagem em js/implantacao.js.

   {{confirmar: preços e condições da Implantação Cuida antes de publicar}}
   Todos os valores, prazos e condições de "oferta" são PROPOSTA DE TRABALHO, ainda não aprovada para publicação.

   Destino do formulário de aplicação: e-mail provisório da fase 1 (ver "contato" e "aplicacao.destino").
   {{confirmar: autorizações de case}}  nenhum cliente, logo, depoimento ou número de resultado entra aqui sem autorização registrada.
*/
window.CUIDA_DADOS = {

  /* ---------- contato (fase 1) ----------
     E-mail provisório da fase 1: destino de todo botão de contato e dos formulários. Aparece igual no rodapé do HTML.
     Quando houver e-mail institucional definitivo, trocar aqui e no rodapé (index.html e alternativo/index.html). */
  contato: { email: "cuidacompany@gmail.com" },

  /* ---------- setores ----------
     id, rotulo (botão do seletor), iniciativa (nome em display), funcao (uma linha), status (fato, em mono),
     problema, construido, imagem + alt (tela real do produto; vazio = bloco tipográfico com o nome),
     grafia: "fixa" (opcional) mantém a caixa do nome de exibição, que o CSS poria em minúsculas: "LARÔ.IA", "Edit AI".
     tom: "vermelho" ou "branco" (tom do bloco da iniciativa, definido em css/tokens.css; preto nunca é campo),
     ctasPrincipais: [{ texto, destino, pendente? }]  texto só pode ser "Pega o seu", "Vê se é sua cara" ou "Entra"
     ctaSecundario: { texto, destino }  rola até a aplicação da Implantação Cuida.
     "pendente" marca destino ainda não confirmado: o link cai no e-mail do rodapé (#contato). */
  setores: [
    {
      id: "espiritualidade",
      rotulo: "espiritualidade e cuidado",
      iniciativa: "Órbitas",
      funcao: "Sistema para astrólogas",
      status: "teste de 7 dias, até 10 leituras grátis, sem cartão",
      problema: "Depois de cada consulta, organizar o que foi dito e montar o material para entregar toma um tempo que não é de atendimento.",
      construido: "A astróloga sobe a gravação da consulta e recebe a própria interpretação organizada em cards editáveis, para revisar e entregar em PDF com a marca dela. A plataforma não interpreta o mapa por ela.",
      imagem: "", alt: "",   // {{confirmar: tela real do Órbitas}} sem dado de consulente, sem nome de cliente
      tom: "vermelho",
      ctasPrincipais: [{ texto: "Vê se é sua cara", nome: "Órbitas", destino: "https://orbitas.app.br" }],
      ctaSecundario: { texto: "Vê se é sua cara", destino: "#aplicacao" }
    },
    {
      id: "criadores",
      rotulo: "criadores sem equipe",
      iniciativa: "Edit AI e Ether",
      grafia: "fixa",   // mantém a caixa do nome ("Edit AI"); sem isso o título vai para minúsculas
      funcao: "edição e constância para quem produz sem equipe",
      status: "Edit AI e Editzinho: lançamento em 14/12/2026. Ether: beta grátis até 07/01/2027.",
      problema: "Gravar é a parte rápida. Editar, legendar, organizar tarefa e lembrar onde parou é o que come a semana.",
      construido: "Edit AI e Editzinho: edição de vídeo pelo Claude, completa ou básica, sem motion sob medida. Ether: app de tarefa, rotina e metas num só lugar, constância sem sermão.",
      imagem: "", alt: "",   // {{confirmar: tela real do Edit AI e do Ether}}
      tom: "branco",
      ctasPrincipais: [
        { texto: "Pega o seu", nome: "Edit AI e Editzinho", destino: "#contato" },
        { texto: "Entra", nome: "Ether", destino: "https://akasa-v1-app.vercel.app/" }
      ],
      ctaSecundario: { texto: "Vê se é sua cara", destino: "#aplicacao" }
    },
    {
      id: "projetos",
      rotulo: "arquitetura, engenharia e interiores",
      iniciativa: "LARÔ.IA",
      grafia: "fixa",
      funcao: "Agentes de IA para escritório de arquitetura, engenharia e interiores",
      status: "no ar, em parceria com a Affectio",
      problema: "Escritório de projeto também vive de tarefa repetida, e cada hora nela é uma hora fora do projeto.",
      construido: "Agentes de IA para a rotina de escritório de arquitetura, engenharia e interiores, com diagnóstico gratuito como porta de entrada.",
      imagem: "", alt: "",   // {{confirmar: tela real da LARÔ.IA}}
      tom: "vermelho",
      ctasPrincipais: [{ texto: "Vê se é sua cara", nome: "LARÔ.IA", destino: "https://laro.ia.br" }],
      ctaSecundario: { texto: "Vê se é sua cara", destino: "#aplicacao" }
    },
    {
      id: "cultura",
      rotulo: "cultura e projetos",
      iniciativa: "Embalo",
      funcao: "Editais, prêmios e residências cruzados com o perfil do criativo",
      status: "em processo no BNDES Garagem 2026",
      problema: "O edital certo existe, mas encontrar, entender o critério e montar a candidatura na mão derruba quem já está produzindo.",
      construido: "Editais, prêmios e residências cruzados com o perfil do criativo, com trilhas curtas para o que falta.",
      imagem: "", alt: "",   // {{confirmar: tela real do Embalo}}
      tom: "branco",
      // sem página própria do Embalo: a saída é o e-mail do rodapé. Sem prometer data nem preço.
      ctasPrincipais: [{ texto: "Vê se é sua cara", nome: "Embalo", destino: "#contato" }],
      ctaSecundario: { texto: "Vê se é sua cara", destino: "#aplicacao" }
    }
  ],

  /* ---------- oferta: Implantação Cuida ---------- */
  oferta: {
    // valores em reais. {{confirmar: preços e condições da Implantação Cuida antes de publicar}}
    diagnostico: { valor: 1500, nota: "abatido da implantação se fechar em até 30 dias" },
    implantacao: { valor: 8500, nota: "nos primeiros casos, uma vaga por vez" },
    sustentacao: { valor: 890, sufixo: "/mês", nota: "opcional. uma melhoria por mês e suporte assíncrono em horário comercial" },
    faixaAlta: 12000,   // só para as opções do formulário: "R$ 8.500 a R$ 12.000" e "acima de R$ 12.000"
    condicoes: "pagamento da implantação em duas partes: metade para reservar a vaga, metade na entrega",
    avisoBotao: "entrada por aplicação. sem WhatsApp aberto, sem reunião de descoberta de graça.",
    compromisso: "você entra com uma sessão por semana e respostas em até dois dias úteis. sem isso, o prazo anda junto.",
    entregaveis: [
      "Mapa da operação: onde o trabalho trava e qual fluxo entra primeiro",
      "Página de oferta de até cinco seções, que explica, prova e capta",
      "Um fluxo ponta a ponta funcionando: captação, qualificação, agendamento ou entrega e follow-up",
      "Painel de acompanhamento com pedidos, tarefas e números que importam",
      "Base da IA com a sua voz e os seus limites, aprovação humana nos pontos sensíveis",
      "Treinamento gravado e manual curto de operação",
      "30 dias de correção de bugs depois da entrega"
    ],
    exclusoes: [
      "identidade visual completa", "gestão de redes sociais", "tráfego pago", "produção contínua de conteúdo",
      "e-commerce complexo", "aplicativo mobile", "integração com ERP", "atendimento no WhatsApp do cliente"
    ],
    exclusoesFecho: "Funcionalidade fora do fluxo combinado entra como nova implantação, não como ajuste.",
    linhaDoTempo: [
      { rotulo: "semana 1", texto: "mapa da operação e escolha do fluxo" },
      { rotulo: "semana 2", texto: "página de oferta no ar" },
      { rotulo: "semana 3", texto: "fluxo, painel e base da IA" },
      { rotulo: "semana 4", texto: "teste com caso real, treinamento e entrega" }
    ]
  },

  /* ---------- aplicação ----------
     tipo: text | email | textarea | select | radio. Em "faixa", {implantacao} e {faixaAlta} viram valores da oferta acima.
     "abaixoDaFaixa": índice da opção que mostra a indicação dos kits e produtos (sem bloquear o envio). */
  aplicacao: {
    campos: [
      { id: "nome", rotulo: "Nome", tipo: "text", obrigatorio: true, autocomplete: "name" },
      { id: "email", rotulo: "E-mail", tipo: "email", obrigatorio: true, autocomplete: "email" },
      { id: "setor", rotulo: "Setor", tipo: "select", obrigatorio: true,
        opcoes: ["espiritualidade e cuidado", "criadores e comunicação", "cultura e projetos", "pequeno negócio", "outro"] },
      { id: "manual", rotulo: "O que hoje é manual e te consome?", tipo: "textarea", obrigatorio: true,
        ajuda: "conta a cena: o que você faz na mão, quantas vezes por semana" },
      { id: "tamanho", rotulo: "Tamanho da operação", tipo: "radio", obrigatorio: true,
        opcoes: ["só eu", "2 a 5 pessoas", "mais de 5"] },
      { id: "prazo", rotulo: "Prazo", tipo: "radio", obrigatorio: true,
        opcoes: ["este mês", "próximo mês", "sem pressa"] },
      { id: "faixa", rotulo: "Faixa de investimento", tipo: "radio", obrigatorio: true,
        opcoes: ["abaixo de {implantacao}", "{implantacao} a {faixaAlta}", "acima de {faixaAlta}"], abaixoDaFaixa: 0 }
    ],
    avisoAbaixoDaFaixa: "abaixo da faixa da implantação, os kits e produtos costumam ser o melhor caminho. você pode enviar a aplicação mesmo assim.",
    privacidade: "seus dados servem só para avaliar a aplicação. sem spam, sem lista vendida.",
    textoSucesso: "recebido. a gente lê com calma e responde por e-mail. se não houver vaga agora, sua aplicação entra na lista de espera.",
    textoMailto: "abrimos o seu e-mail com a aplicação pronta, endereçada a cuidacompany@gmail.com. falta só enviar por lá. se nada abriu, escreva para esse endereço.",
    textoSemDestino: "não deu para abrir o envio por aqui. escreva para cuidacompany@gmail.com.",
    listaDeEspera: "sem vaga no momento? a aplicação entra na lista de espera.",

    /* Destino da fase 1: o e-mail provisório da casa. "mailto" abre o e-mail do visitante com assunto e corpo preenchidos,
       então o envio só acontece quando ele aperta enviar lá (por isso a mensagem de "textoMailto" não diz "recebido").
       Para trocar por um serviço, usar { tipo: "post", valor: "https://..." } (envia as respostas em JSON). */
    destino: { tipo: "mailto", valor: "cuidacompany@gmail.com" }
  }
};
