// Auditor Anti-Slop do Cuida Studio (espelho de Mente/Base/Engine/marca/anti-padroes.md)
(function () {
  "use strict";

  const PALAVRAS_WELLNESS = [
    "jornada", "incrível", "transformador", "descubra como", "autocuidado",
    "self-care", "você merece", "feito com amor", "feito com muito amor",
    "arrasta pro lado", "empoderamento", "acolhimento", "gratidão",
    "humanizado", "inovador", "revolucionário", "game-changer",
    "pensar fora da caixa", "a gente cuida de você", "tire um tempo pra você"
  ];

  const JARGOES_CORP = {
    ecossistema: "sistema, mercado, ambiente",
    sinergia: "integração, colaboração",
    disruptivo: "que quebra padrão",
    stakeholders: "envolvidos, partes interessadas",
    mindset: "mentalidade, modo de pensar",
    engajamento: "resultado, alcance, resposta",
    curadoria: "seleção, escolha criteriosa",
    storytelling: "narrativa, história",
    "hands-on": "prático, mão na massa",
    insight: "observação, descoberta",
    "pain point": "dor, problema, fricção",
    pipeline: "fluxo, esteira",
    roadmap: "rota, planejamento",
    "mergulhar fundo": "aprofundar"
  };

  const ABERTURAS = [
    "hoje vamos falar sobre", "neste post você vai", "antes de começar",
    "como você provavelmente sabe", "muitas pessoas perguntam",
    "todo mundo já ouviu falar", "você já parou pra pensar",
    "em um mundo onde", "em um mundo cada vez mais", "vivemos em uma era"
  ];

  const CACOETES = [
    "e isso muda tudo", "cada vez mais", "a grande verdade é",
    "no fim das contas", "ao final do dia", "continue no próximo slide",
    "swipe para ver mais", "espero que tenha gostado", "não esqueça de seguir",
    "se esse conteúdo te ajudou", "a pergunta que fica é", "o guia definitivo"
  ];

  const SEM_FONTE = [
    "estudos mostram", "especialistas dizem", "pesquisas comprovam",
    "a maioria das pessoas", "muitas empresas"
  ];

  const BINARIAS = [
    [/\bn[aã]o\s+[eé]\s+[^.,;]{2,40},\s+[eé]\s+/i, 'Construção binária "não é X, é Y"'],
    [/\bnunca\s+foi\s+sobre\s+[^.,;]{2,40}/i, 'Construção binária "nunca foi sobre X"'],
    [/\bmenos\s+\w+,\s+mais\s+\w+/i, 'Construção binária "menos X, mais Y"']
  ];

  const ANGLICISMO_NUM = /\b(\d+\+\s*anos|\d+x\s+maior|\d+k\s+seguidores|\d+m\s+usu[aá]rios)\b/gi;

  function auditarCopy({ titulo = "", hook = "", legenda = "", palavrasExtras = [] }) {
    const t = String(titulo).trim();
    const h = String(hook).trim();
    const l = String(legenda).trim();
    const full = `${t}\n${h}\n${l}`.toLowerCase();

    const extras = (palavrasExtras || []).map(x => String(x).trim().toLowerCase()).filter(Boolean);
    const achadas = [];
    const sugestoes = [];

    for (const p of [...PALAVRAS_WELLNESS, ...extras]) {
      if (p && full.includes(p) && !achadas.includes(p)) achadas.push(p);
    }
    for (const [j, sub] of Object.entries(JARGOES_CORP)) {
      const rx = new RegExp(`\\b${j.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i");
      if (rx.test(full)) {
        if (!achadas.includes(j)) achadas.push(j);
        sugestoes.push(`"${j}" → ${sub}`);
      }
    }

    const abert = ABERTURAS.filter(a => full.includes(a));
    const cac = CACOETES.filter(c => full.includes(c));
    const bin = BINARIAS.filter(([rx]) => rx.test(full)).map(([, rot]) => rot);
    const sf = SEM_FONTE.filter(d => full.includes(d));
    const ang = full.match(ANGLICISMO_NUM) || [];

    const palavrasTitulo = t ? t.split(/\s+/).filter(Boolean).length : 0;
    const hookChunk = h.toLowerCase().slice(0, 26).trim();
    const repeteHook = hookChunk.length >= 12 && l.toLowerCase().includes(hookChunk);
    const temFechamento = /\?|bio|ouve|ouça|manda|comenta|plataformas|link|epis[oó]dio|salva/i.test(l);

    const checks = [
      {
        id: "vocabulario",
        ok: achadas.length === 0,
        titulo: achadas.length === 0
          ? "Zero vocabulário genérico ou jargão (anti-slop)"
          : `Termos banidos detectados: ${achadas.slice(0, 6).join(", ")}`,
        detalhe: achadas.length === 0
          ? "Passou limpo no anti-padroes.md e nas travas do cliente."
          : (sugestoes.length ? `Trocar: ${sugestoes.slice(0, 3).join(" · ")}` : "Reescreva em linguagem direta, sem tom motivacional/coach.")
      },
      {
        id: "estruturas",
        ok: abert.length + cac.length + bin.length === 0,
        titulo: abert.length + cac.length + bin.length === 0
          ? "Sem estruturas de IA / clichés de abertura"
          : `Padrão de IA detectado: ${[...abert, ...cac, ...bin].slice(0, 3).join(", ")}`,
        detalhe: "Dimensão 2 do anti-padroes.md (binárias, aberturas e cacoetes)."
      },
      {
        id: "repeticao",
        ok: !repeteHook,
        titulo: !repeteHook
          ? "Legenda acrescenta sem repetir o vídeo"
          : "Legenda está repetindo a frase inicial do vídeo",
        detalhe: "Regra editorial: a legenda abre outro ângulo ou pergunta seca."
      },
      {
        id: "capa",
        ok: palavrasTitulo > 0 && palavrasTitulo <= 9,
        titulo: palavrasTitulo === 0
          ? "Título da capa vazio"
          : (palavrasTitulo <= 9 ? `Título da capa enxuto (${palavrasTitulo} palavras)` : `Título longo para capa 9:16 (${palavrasTitulo} palavras)`),
        detalhe: "Ideal até 9 palavras para leitura imediata na grade 3:4 e no 9:16."
      },
      {
        id: "fechamento",
        ok: temFechamento,
        titulo: temFechamento ? "Fechamento com direção ou pergunta clara" : "Sem pergunta ou direção no fechamento da legenda",
        detalhe: "Indicar episódio completo, pergunta direta ou ação concreta."
      }
    ];

    if (sf.length || ang.length) {
      checks.push({
        id: "precisao",
        ok: false,
        titulo: `Precisão editorial: ${[...sf, ...ang].slice(0, 3).join(", ")}`,
        detalhe: "Nomeie fonte/ano em dados e evite anglicismos numéricos (ex.: '10+ anos' → 'mais de 10 anos')."
      });
    }

    const alertas = checks.filter(c => !c.ok).length;
    return {
      ok: alertas === 0,
      alertas,
      palavras_titulo: palavrasTitulo,
      caracteres_legenda: l.length,
      checks,
      jargoes_total: Object.keys(JARGOES_CORP).length
    };
  }

  window.CUIDA_ANTI_SLOP = { auditarCopy };
})();
