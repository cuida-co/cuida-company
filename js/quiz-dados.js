// cuida: conteúdo e regras do quiz (/quiz/). Texto, preço e link moram aqui. A lógica fica em js/quiz.js.
// Preço e link de compra espelham kits/index.html. Se mudar lá, mudar aqui.
(function () {
  var D = {};

  // ---------- perguntas ----------
  // valor: o que a regra lê. rotulo: o que a pessoa vê. Ordem = ordem na tela.
  D.perguntas = [
    {
      id: "nivel",
      rotulo: "nível",
      titulo: "Onde você está hoje?",
      ajuda: "Escolhe a frase que mais parece com a sua semana.",
      opcoes: [
        { valor: 1, rotulo: "Ainda não comecei de verdade. Perfil parado, sem rotina e sem saber o que postar." },
        { valor: "projeto", rotulo: "Tenho um projeto na cabeça, mas ainda não saiu do papel." },
        { valor: 2, rotulo: "Posto quando dá. Tem conteúdo, mas sem constância e sem direção." },
        { valor: 3, rotulo: "Tenho marca e rotina, mas tudo depende de mim e o dia não fecha." },
        { valor: 4, rotulo: "Já tenho clientes ou equipe, e planilha com conversa não dão mais conta." }
      ]
    },
    {
      id: "ramo",
      rotulo: "ramo",
      titulo: "O que você faz?",
      ajuda: "Escolhe o que chega mais perto.",
      opcoes: [
        { valor: "criador", rotulo: "Crio conteúdo, design ou vídeo" },
        { valor: "assessoria", rotulo: "Tenho assessoria ou agência" },
        { valor: "liberal", rotulo: "Sou profissional liberal ou tenho escritório pequeno" },
        { valor: "astro", rotulo: "Atendo com astrologia, tarô ou terapia" },
        { valor: "arq", rotulo: "Trabalho com arquitetura, engenharia ou interiores" },
        { valor: "zap", rotulo: "Vendo ou agendo pelo WhatsApp" },
        { valor: "migrando", rotulo: "Trabalho em outra área e quero migrar pro digital" },
        { valor: "novo", rotulo: "Ainda não trabalho com isso: tenho um projeto pra começar" },
        { valor: "outro", rotulo: "Outra coisa" }
      ]
    },
    {
      id: "foco",
      rotulo: "o que você tem em mente",
      titulo: "O que você quer resolver primeiro?",
      ajuda: "Uma só. As outras vêm depois.",
      opcoes: [
        { valor: "perfil", rotulo: "Arrumar o perfil pra ele explicar o que eu vendo", frase: "arrumar o perfil pra ele explicar o que você vende" },
        { valor: "marca", rotulo: "Produzir conteúdo com a minha marca, sem começar do zero toda vez", frase: "produzir conteúdo com a sua marca, sem começar do zero toda vez" },
        { valor: "video", rotulo: "Editar vídeo sem perder dias na linha do tempo", frase: "editar vídeo sem perder dias na linha do tempo" },
        { valor: "gestao", rotulo: "Organizar tarefa, rotina, publi e cobrança num lugar só", frase: "organizar tarefa, rotina, publi e cobrança num lugar só" },
        { valor: "repetido", rotulo: "Passar o trabalho repetido pra um agente ou atendimento automático", frase: "passar o trabalho repetido pra um agente ou atendimento automático" },
        { valor: "migrar", rotulo: "Migrar pro digital e trabalhar remoto", frase: "migrar pro digital e trabalhar remoto" },
        { valor: "naosei", rotulo: "Não sei. Só sei que está pesado.", frase: "descobrir por onde começar, porque está pesado" }
      ]
    },
    {
      id: "tempo",
      rotulo: "tempo",
      titulo: "Quantas horas por semana você consegue dedicar a essa mudança?",
      ajuda: "Pra instalar, aprender e usar o que a gente indicar, sem contar o seu trabalho de hoje. Conta o tempo real, não o que você gostaria de ter.",
      opcoes: [
        { valor: 0, rotulo: "Menos de 1 hora", frase: "menos de 1 hora por semana" },
        { valor: 1, rotulo: "De 1 a 3 horas", frase: "de 1 a 3 horas por semana" },
        { valor: 2, rotulo: "De 3 a 6 horas", frase: "de 3 a 6 horas por semana" },
        { valor: 3, rotulo: "Mais de 6 horas", frase: "mais de 6 horas por semana" }
      ]
    },
    {
      id: "investimento",
      rotulo: "investimento",
      titulo: "Quanto cabe investir agora?",
      ajuda: "Serve só pra indicar o que cabe. Ninguém vai te cobrar por causa disso.",
      opcoes: [
        { valor: "50", rotulo: "Até R$ 50", frase: "até R$ 50", teto: 50 },
        { valor: "500", rotulo: "Até R$ 500", frase: "até R$ 500", teto: 500 },
        { valor: "mais", rotulo: "Mais de R$ 500, se resolver de verdade", frase: "acima de R$ 500", teto: 1e9 },
        { valor: "naosei", rotulo: "Ainda não sei", frase: "ainda em aberto", teto: 500 }
      ]
    },
    {
      id: "claude",
      rotulo: "claude",
      titulo: "Você já usa o Claude ou o Codex?",
      ajuda: "Os kits funcionam dentro dos dois.",
      opcoes: [
        { valor: "pago", rotulo: "Uso um dos dois, com conta paga, no computador", frase: "usa o Claude ou o Codex com conta paga" },
        { valor: "gratis", rotulo: "Uso a versão grátis", frase: "usa a versão grátis do Claude ou do Codex" },
        { valor: "nunca", rotulo: "Nunca usei nenhum dos dois", frase: "nunca usou o Claude nem o Codex" }
      ]
    }
  ];

  // ---------- níveis ----------
  D.niveis = {
    projeto: { n: 1, nome: "Ponto de partida", texto: "Você tem um projeto na cabeça e ainda não deu o primeiro passo. Falta transformar a ideia em marca, oferta e um começo que caiba na sua semana." },
    1: { n: 1, nome: "Ponto de partida", texto: "Falta a base: um perfil que explique o que você faz e um jeito simples de aparecer toda semana." },
    2: { n: 2, nome: "Em movimento", texto: "Você já mostra o trabalho. Falta constância e direção, pra cada post ter uma função." },
    3: { n: 3, nome: "Rodando no braço", texto: "A marca existe e vende, mas tudo passa por você. O que pesa é a operação, não a ideia." },
    4: { n: 4, nome: "Hora de sistema", texto: "Tem cliente, equipe ou volume. Planilha e conversa viraram o gargalo: pede um sistema pro seu jeito de trabalhar." }
  };

  // ---------- caminhos ----------
  // preco: número em reais (0 = sem custo agora). Mostra o texto de precoTxt.
  // kit: precisa de Claude ou Codex com conta paga. minTempo: índice mínimo de tempo (0 a 3) pra o caminho caber na semana.
  // cta: botão principal. Se compra, abre o checkout; se link, abre a página.
  D.caminhos = {
    ajeita: {
      nome: "Ajeita Meu Insta", precoTxt: "R$ 19,90", preco: 19.9, kit: true, minTempo: 0,
      porque: "Mostra onde o perfil perde gente e escreve o que falta: bio, destaques e 30 dias de posts.",
      pede: "Uma tarde pra instalar e aplicar. Depois o calendário guia a semana.",
      cta: { rotulo: "Comprar o Ajeita Meu Insta", href: "https://www.asaas.com/c/7yz0y3ibiqw4uys0", externo: true },
      ver: { rotulo: "Ver o que vem", href: "../ajeita-meu-insta/" }
    },
    core: {
      nome: "Kit Core", precoTxt: "R$ 37,90", preco: 37.9, kit: true, minTempo: 1,
      porque: "Seu Claude passa a escrever, desenhar e planejar com a voz e o gosto da sua marca, do roteiro ao carrossel.",
      pede: "Instala em dez minutos e responde a uma entrevista de 10 a 15 sobre voz, marca e gosto. Depois usa quando precisar.",
      cta: { rotulo: "Comprar o Kit Core", href: "https://www.asaas.com/c/fecavsge96hcbkv4", externo: true },
      ver: { rotulo: "Ver o que vem", href: "../kit-core/" }
    },
    basic: {
      nome: "Edita Core Basic", precoTxt: "R$ 197", preco: 197, kit: true, minTempo: 1,
      porque: "Você grava. O Claude corta pausa e erro, legenda no tempo da fala e enquadra pelo rosto, sempre com prévia.",
      pede: "Instala sem terminal. O tempo que sobra é o de gravar.",
      cta: { rotulo: "Comprar o Edita Core Basic", href: "https://www.asaas.com/c/vtql3l0j5vpkr2nz", externo: true },
      ver: { rotulo: "Ver exemplos", href: "../edita-core-basic/" }
    },
    pro: {
      nome: "Edita Core Pro", precoTxt: "R$ 497", preco: 497, kit: true, minTempo: 2,
      porque: "Edição completa, com motion, 82 efeitos, estúdio no navegador e um perfil guardado pra cada cliente.",
      pede: "Instala sem terminal. Rende mais com vídeo toda semana, seu ou de cliente.",
      cta: { rotulo: "Comprar o Edita Core Pro", href: "https://www.asaas.com/c/ubav4ee6mmtc1zjl", externo: true },
      ver: { rotulo: "Ver exemplos", href: "../edita-core-pro/" }
    },
    ether: {
      nome: "Ether", precoTxt: "grátis no beta, até 07/01/2027", preco: 0, kit: false, minTempo: 1,
      porque: "Tarefa, rotina e metas num lugar só, pra quem cria sem equipe. Dia em branco fica em branco.",
      pede: "Alguns minutos por dia pra capturar e organizar.",
      cta: { rotulo: "Testar o Ether grátis", href: "https://akasa-v1-app.vercel.app/", externo: true },
      ver: { rotulo: "Ver o Ether", href: "../plataformas/#ether" }
    },
    orbitas: {
      nome: "Órbitas", precoTxt: "7 dias grátis, até 10 leituras", preco: 0, kit: false, minTempo: 0,
      porque: "Da gravação da consulta ao PDF com a sua marca, pra astróloga: menos operação, mais astrologia.",
      pede: "Gravar a consulta que você já faz.",
      cta: { rotulo: "Testar o Órbitas", href: "https://orbitas.app.br", externo: true },
      ver: { rotulo: "Ver o Órbitas", href: "../plataformas/#orbitas" }
    },
    laroia: {
      nome: "LARÔ.IA", precoTxt: "diagnóstico gratuito", preco: 0, kit: false, minTempo: 0, grafia: true,
      porque: "Agentes de IA pra escritório de arquitetura, engenharia e interiores.",
      pede: "Contar como o escritório trabalha hoje, no diagnóstico.",
      cta: { rotulo: "Pedir o diagnóstico gratuito", href: "https://laro.ia.br", externo: true },
      ver: { rotulo: "Ver a LARÔ.IA", href: "../plataformas/#laroia" }
    },
    medida: {
      nome: "Sistema sob medida", precoTxt: "orçamento depois da conversa", preco: Infinity, kit: false, minTempo: 1,
      porque: "Um painel e agentes montados pro seu tipo de trabalho, com as ferramentas que você já usa.",
      pede: "Uma conversa pra a gente entender o seu caso e, depois, tempo curto pra aprovar o que for sendo montado.",
      cta: { rotulo: "Conversar sobre o meu caso", href: "../contato/?de=quiz", externo: false },
      ver: { rotulo: "Ver os sistemas", href: "../plataformas/" }
    }
  };

  // ---------- frases do resultado ----------
  // ritmo: o que o tempo por semana permite. depois: próximo passo de cada caminho.
  D.ritmo = {
    0: "Pouco tempo: o caminho tem que ser curto e fazer efeito sem você acompanhar.",
    1: "Dá pra uma coisa de cada vez, sem acumular tarefa.",
    2: "Dá pra instalar e usar toda semana, com folga pra ajustar.",
    3: "Dá pra montar com calma e ir mais fundo."
  };
  D.depois = {
    ajeita: { caminho: "core", frase: "Com o perfil explicando o que você vende, o Kit Core faz o conteúdo sair com a sua voz." },
    core: { caminho: "basic", frase: "Quando o texto estiver rodando, o Edita Core Basic cuida do vídeo." },
    basic: { caminho: "pro", frase: "Se o vídeo virar rotina ou serviço pra cliente, o Edita Core Pro entra com motion e estúdio." },
    pro: { caminho: "medida", frase: "Se o volume pedir, a gente monta um painel sob medida em volta disso." },
    ether: { caminho: "core", frase: "Com a rotina no lugar, o Kit Core ajuda a produzir o que entra nela." },
    medida: { caminho: "core", frase: "Se quiser começar menor enquanto a conversa acontece, o Kit Core custa R$ 37,90." }
  };
  D.aviso = {
    claude: "Este kit funciona no app do Claude ou do Codex, com conta paga. Você respondeu que {claude}. A conta paga é pré-requisito.",
    tempo: "Este caminho rende com mais tempo do que você tem hoje. Dá pra começar no ritmo que couber.",
    preco: "O {ideal} {preco} é o que resolve o que você quer, mas passa do que cabe agora. Começa por aqui."
  };

  window.CUIDA_QUIZ = D;
})();
