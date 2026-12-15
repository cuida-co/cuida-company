// cuida: definições dos questionários da área de clientes. Um objeto por questionário, indexado pelo código.
// O banco guarda só o código; as perguntas moram aqui (versionadas no repositório). Para criar outro questionário, copiar um bloco.
// Campo: { id, rotulo, dica?, tipo?: "texto" (padrão, várias linhas) | "linha" (uma linha) }. O id é a chave da resposta: não renomear depois de usado.
(function () {
  var Q = {};

  /* Texto das perguntas copiado de projetos/kira-registro-de-marca/apresentacao-kira.html (telas 7 e 8), ids f1 a f11 iguais aos da apresentação. */
  Q["diagnostico-kira-2026-12"] = {
    codigo: "diagnostico-kira-2026-12",
    titulo: "Diagnóstico da KIRA",
    intro: "Dá pra responder aos poucos: o que você escreve salva sozinho. Responde o que souber. O que não souber, deixa em branco e a gente resolve na conversa.",
    secoes: [
      {
        titulo: "O que precisamos saber de você",
        campos: [
          { id: "f1", rotulo: "Como um pedido chega hoje, e por qual canal?", dica: "Escreve aqui" },
          { id: "f2", rotulo: "Onde você controla pedidos e prazos hoje?", dica: "Escreve aqui" },
          { id: "f3", rotulo: "Quantos pedidos ativos hoje, e quantos entram por mês?", dica: "Só o número que você tiver" },
          { id: "f4", rotulo: "Quem trabalha na operação e quem faz cada etapa?", dica: "Escreve aqui" },
          { id: "f5", rotulo: "Quem faz a busca de anterioridade, e como o resultado chega ao cliente?", dica: "Escreve aqui" },
          { id: "f6", rotulo: "Como você acompanha a RPI e o BuscaWeb?", dica: "Escreve aqui" },
          { id: "f7", rotulo: "Como você cobra, e quem paga a taxa oficial?", dica: "Escreve aqui" },
          { id: "f8", rotulo: "Quem vai ver a dash: só você, a equipe ou o cliente?", dica: "Escreve aqui" },
          { id: "f9", rotulo: "O que mais pesa na semana, e o que você nunca quer que a IA responda ao cliente?", dica: "Escreve aqui" },
          { id: "f10", rotulo: "Que ferramentas você já usa (planilha, Notion, cobrança, assinatura, WhatsApp)?", dica: "Escreve aqui" }
        ]
      },
      {
        titulo: "Próximo passo",
        campos: [
          { id: "f11", rotulo: "Reunião e prazo do HTML", dica: "Data, hora e quando o HTML chega" }
        ]
      }
    ]
  };

  window.CUIDA_QUESTIONARIOS = Q;
})();
