/* cuida — dados da seção "portfólio por setor + Implantação Cuida".
   Aqui mora o CONTEÚDO que a Mozi troca sem mexer no layout: setores, oferta (preços, prazos, entregáveis) e formulário.
   O desenho está em css/style.css e a montagem em js/implantacao.js.

   {{confirmar: preços e condições da Implantação Cuida antes de publicar}}
   Todos os valores, prazos e condições de "oferta" são PROPOSTA DE TRABALHO, ainda não aprovada para publicação.

   {{confirmar: destino do formulário de aplicação}}  ver "aplicacao.destino" no fim do arquivo.
   {{confirmar: autorizações de case}}  nenhum cliente, logo, depoimento ou número de resultado entra aqui sem autorização registrada.
*/
window.CUIDA_DADOS = {

  /* ---------- setores ----------
     id, rotulo (botão do seletor), iniciativa (nome em display), funcao (uma linha), status (fato, em mono),
     problema, construido, imagem + alt (tela real do produto; vazio = bloco tipográfico com o nome),
     tom: "vermelho" ou "branco" (tom do bloco da iniciativa, definido em css/tokens.css; preto nunca é campo),
     ctasPrincipais: [{ texto, destino, pendente? }]  texto só pode ser "Pega o seu", "Vê se é sua cara" ou "Entra"
     ctaSecundario: { texto, destino }  rola até a aplicação da Implantação Cuida.
     "pendente" marca destino ainda não confirmado: o link cai no e-mail do rodapé (#contato). */
  setores: [
    {
      id: "espiritualidade",
      rotulo: "espiritualidade e cuidado",
      iniciativa: "órbitas",
      funcao: "SaaS de interpretação de mapa astral para astrólogas",
      status: "no ar",
      problema: "Quem atende por sessão gasta boa parte da hora na preparação, montando o mapa, cruzando posições e escrevendo o material, e não na interpretação, que é a parte paga.",
      construido: "Interpretação assistida por modelo, com a astróloga no controle do texto final. O sistema não publica nada sozinho: entrega o material, ela edita e assina.",
      imagem: "", alt: "",   // {{confirmar: tela real do Órbitas}} sem dado de consulente, sem nome de cliente
      tom: "vermelho",
      ctasPrincipais: [{ texto: "Entra", destino: "https://orbitas.app.br" }],
      ctaSecundario: { texto: "Vê se é sua cara", destino: "#aplicacao" }
    },
    {
      id: "criadores",
      rotulo: "criadores sem equipe",
      iniciativa: "edit ai e ether",
      funcao: "edição e constância para quem produz sem equipe",
      status: "Edit AI em lançamento em 14/12/2026. Ether em beta grátis até 07/01/2027.",
      problema: "Gravar é a parte rápida. Editar, legendar, organizar tarefa e lembrar onde parou é o que come a semana.",
      construido: "Edição de vídeo pelo Claude, do corte à legenda, e o Ether, um app pessoal para praticar constância: tarefas, hábitos, metas e ideias num lugar só, sem ranking e sem cobrança por dia em branco.",
      imagem: "", alt: "",   // {{confirmar: tela real do Edit AI e do Ether}}
      tom: "branco",
      ctasPrincipais: [
        { texto: "Pega o seu", nome: "edit ai", destino: "#contato", pendente: "link: página de venda do Edit AI" },
        { texto: "Entra", nome: "ether", destino: "https://akasa-v1-app.vercel.app/" }
      ],
      ctaSecundario: { texto: "Vê se é sua cara", destino: "#aplicacao" }
    },
    {
      id: "prospeccao",
      rotulo: "prospecção e pequenos negócios",
      iniciativa: "LARÔ.IA",
      /* {{confirmar: função da LARÔ.IA}} CONFLITO entre os documentos:
         este adendo diz "agentes de IA para encontrar quem abordar" (prospecção);
         a instrução principal, usada na faixa LARÔ.IA do acordeão, diz "agentes de IA para escritório de arquitetura, engenharia e interiores".
         Aqui segui o adendo. Decidir qual vale e alinhar os dois lugares. */
      funcao: "agentes de IA para encontrar quem abordar",
      status: "no ar, em parceria com a Affectio",
      problema: "Garimpar empresa por empresa, na mão, consome o tempo que devia estar na conversa.",
      construido: "Coleta, organização e priorização de empresas para abordar, com diagnóstico gratuito como porta de entrada.",
      imagem: "", alt: "",   // {{confirmar: tela real da LARÔ.IA}}
      tom: "vermelho",
      ctasPrincipais: [{ texto: "Vê se é sua cara", destino: "https://laro.ia.br/" }],
      ctaSecundario: { texto: "Vê se é sua cara", destino: "#aplicacao" }
    },
    {
      id: "cultura",
      rotulo: "cultura e projetos",
      iniciativa: "embalo",
      funcao: "editais cruzados com o perfil de quem cria",
      status: "em construção, em processo no BNDES Garagem 2026",
      problema: "O edital certo existe, mas encontrar, entender o critério e montar a candidatura na mão derruba quem já está produzindo.",
      construido: "Editais, prêmios e residências cruzados com o perfil do criativo, com trilhas curtas para o que falta.",
      imagem: "", alt: "",   // {{confirmar: tela real do Embalo}}
      tom: "branco",
      // {{link: página, lista de espera ou contato do Embalo}} sem destino confirmado a saída é o e-mail do rodapé. Sem prometer data nem preço.
      ctasPrincipais: [{ texto: "Entra", destino: "#contato", pendente: "link: página, lista de espera ou contato do Embalo" }],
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
    listaDeEspera: "sem vaga no momento? a aplicação entra na lista de espera.",

    /* {{confirmar: destino do formulário de aplicação}}
       Sem destino, o formulário valida tudo mas NÃO envia nada e diz isso na tela (não finge sucesso).
       Para ligar, preencher UM destes:
         { tipo: "mailto", valor: "ENDERECO" }   abre o e-mail do visitante com assunto e corpo preenchidos
         { tipo: "post",   valor: "https://..." } envia as respostas em JSON (POST) para um serviço que vocês escolherem
       O e-mail do rodapé também está em aberto ({{confirmar: e-mail}}); não usei nenhum endereço por conta própria. */
    destino: { tipo: "", valor: "" }
  }
};
