#!/usr/bin/env node
// cuida: gera a semente do Cuida Business Manager a partir dos dados reais do Obsidian Vault
// (demandas/Índice.md + demandas/tarefas ativas/*.md + clientes/*.json + projetos ativos).
// Sem dependências externas (Node 18+). Idempotente.
//
// Uso:
//   node tools/semear-business.mjs --local      gera clientes/semente-business.json (ignorado por git e vercel)
//   node tools/semear-business.mjs --dry-run    mostra contagens sem gravar
//   node tools/semear-business.mjs              semeia projetos/negocios/cobrancas/config no Supabase (usa SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY)

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const VAULT = process.env.VAULT_RAIZ || path.resolve(RAIZ, "../../../..");
const ARGS = process.argv.slice(2);
const LOCAL = ARGS.includes("--local");
const SECO = ARGS.includes("--dry-run");

const semAcento = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const slug = (s) => semAcento(s).replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 100);

function uuidDeterministico(chave) {
  const h = crypto.createHash("sha256").update("cuida-bm:" + chave).digest("hex");
  return [h.slice(0, 8), h.slice(8, 12), "4" + h.slice(13, 16), "8" + h.slice(17, 20), h.slice(20, 32)].join("-");
}

function lerFrontmatter(txt) {
  const m = txt.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!m) return { meta: {}, corpo: txt };
  const meta = {};
  for (const l of m[1].split(/\r?\n/)) {
    const k = l.match(/^([a-z_]+):\s*(.*)$/);
    if (k) meta[k[1]] = k[2].trim().replace(/^["']|["']$/g, "");
  }
  return { meta, corpo: txt.slice(m[0].length) };
}

function mapStatusDemanda(bruto) {
  const s = semAcento(bruto || "");
  if (/^(feito|conclu)/.test(s)) return "feita";
  if (/^(pausad|suspens)/.test(s)) return "pausada";
  if (/^no backlog/.test(s)) return "backlog";
  if (/^aguardando/.test(s)) return "aguardando_mozi";
  if (/^em andamento/.test(s)) return "em_andamento";
  if (/^nova/.test(s)) return "nova";
  return null;
}

function mapPrioridade(b) {
  const s = semAcento(b || "").trim();
  if (s === "alta" || s === "media" || s === "baixa") return s;
  return null;
}

function lerIndiceDemandas(txt) {
  const por = {};
  let secao = "ativas";
  for (const linha of txt.split(/\r?\n/)) {
    if (/^##\s+Em pausa/i.test(linha)) secao = "pausa";
    else if (/^##\s+Conclu/i.test(linha)) secao = "concluidas";
    else if (/^##\s+Ativas/i.test(linha)) secao = "ativas";
    const alvo = linha.match(/\[\[demandas\/tarefas ativas\/([^\]|]+)\]\]/);
    if (!alvo) continue;
    const sl = alvo[1].trim();
    const cols = linha.split("|").map((c) => c.trim());
    if (secao === "ativas" && cols.length >= 5) {
      por[sl] = { secao, projeto: cols[2] || null, prioridade: mapPrioridade(cols[3]), situacao: cols[4] || null, status: mapStatusDemanda(cols[4]) };
    } else if (secao === "pausa" && cols.length >= 4) {
      por[sl] = { secao, projeto: cols[2] || null, prioridade: "media", situacao: cols[3] || null, status: "pausada" };
    } else if (secao === "concluidas") {
      const dep = linha.split("—")[1];
      por[sl] = { secao, projeto: null, prioridade: "baixa", situacao: dep ? dep.trim() : null, status: "feita" };
    }
  }
  return por;
}

function carregarDemandasDoVault() {
  const pasta = path.join(VAULT, "demandas");
  const indicePath = path.join(pasta, "Índice.md");
  const ativasDir = path.join(pasta, "tarefas ativas");
  if (!fs.existsSync(ativasDir)) return [];

  const indice = fs.existsSync(indicePath) ? lerIndiceDemandas(fs.readFileSync(indicePath, "utf8")) : {};
  const arquivos = fs.readdirSync(ativasDir).filter((n) => n.endsWith(".md") && !/worktree/i.test(n)).sort();
  const hoje = new Date().toISOString().slice(0, 10);

  const lista = [];
  for (const arq of arquivos) {
    const sl = arq.replace(/\.md$/i, "").toLowerCase();
    const bruto = fs.readFileSync(path.join(ativasDir, arq), "utf8");
    const { meta, corpo } = lerFrontmatter(bruto);
    const ind = indice[sl] || {};
    const h1 = corpo.match(/^#\s+(.+)$/m);
    const titulo = (meta.titulo || (h1 ? h1[1].replace(/^[^\p{L}\p{N}]+/u, "").trim() : sl)).slice(0, 300);
    const status = ind.status || mapStatusDemanda(meta.status) || "nova";
    const prioridade = ind.prioridade || mapPrioridade(meta.prioridade) || "media";
    const projeto = ind.projeto || meta.projeto || null;

    // Marca inicialmente 2 demandas de alta prioridade para o foco da semana (~24h/25h com os projetos ativos)
    const focoInicial = [
      "cuida-area-clientes",
      "dossie-de-ori-cortes"
    ].includes(sl);

    const peso = sl === "cuida-area-clientes" ? "M" : sl === "dossie-de-ori-cortes" ? "P" : prioridade === "alta" ? "M" : "P";

    lista.push({
      id: uuidDeterministico("demanda:" + sl),
      slug: sl,
      titulo,
      projeto,
      status,
      prioridade,
      situacao: ind.situacao || null,
      origem: meta.origem || null,
      aberto_em: /^\d{4}-\d{2}-\d{2}$/.test(meta.aberto_em || "") ? meta.aberto_em : null,
      prazo: /^\d{4}-\d{2}-\d{2}$/.test(meta.prazo || "") ? meta.prazo : null,
      na_semana: focoInicial,
      peso,
      corpo_md: corpo.trim(),
      arquivo: "demandas/tarefas ativas/" + arq,
      atualizado_em: hoje + "T10:00:00.000Z"
    });
  }
  return lista;
}

// Projetos reais já registrados no Vault (clientes/*.json + demandas/Índice.md + Radar.md)
function montarProjetosReais() {
  const agora = new Date().toISOString();
  return [
    {
      slug: "dossie-de-ori",
      cliente_slug: "dossie-de-ori",
      nome: "Dossiê de Orí · Podcast & Cortes",
      tipo: "conteudo",
      status: "ativo",
      fase: "execucao",
      escopo_dentro: "Piloto de cortes do podcast, alfabeto visual e portal unificado de aprovação no Cuida Studio.",
      escopo_fora: "Gestão diária de redes fora dos cortes combinados.",
      proximo_marco: "Fechar 5 cortes do episódio piloto com Luciellen",
      prazo: "2026-12-22",
      horas_semana: 4,
      valor_contrato: 0,
      modelo_cobranca: "recorrente",
      vault_pasta: "projetos/dossie-de-ori",
      studio_slug: "dossie-de-ori",
      atualizado_em: agora
    },
    {
      slug: "kira-registro-de-marca",
      cliente_slug: "kira",
      nome: "KIRA · Diagnóstico & Dash Automação IA",
      tipo: "cliente",
      status: "ativo",
      fase: "descoberta",
      escopo_dentro: "Diagnóstico de automação e IA, área de clientes e revisão da dash com Maria Clara Teles.",
      escopo_fora: "Desenvolvimento de módulos fora da proposta aprovada.",
      proximo_marco: "Enviar mensagem de agendamento e receber HTML da dash",
      prazo: "2026-12-20",
      horas_semana: 3,
      valor_contrato: 0,
      modelo_cobranca: "fechado",
      vault_pasta: "projetos/kira-registro-de-marca",
      atualizado_em: agora
    },
    {
      slug: "andare-painel-ambar",
      cliente_slug: "andare",
      nome: "Andare · Painel Âmbar",
      tipo: "cliente",
      status: "ativo",
      fase: "entrega",
      escopo_dentro: "APIs e Painel Âmbar configurados na área do cliente.",
      escopo_fora: "Novas integrações além das APIs já entregues.",
      proximo_marco: "Colocar chave e rodar abertura total do painel",
      prazo: "2026-12-20",
      horas_semana: 2,
      valor_contrato: 0,
      modelo_cobranca: "fechado",
      vault_pasta: "projetos/andare",
      atualizado_em: agora
    },
    {
      slug: "sete-fios",
      cliente_slug: "sete-fios",
      nome: "Sete Fios · Pacote Cuida",
      tipo: "cliente",
      status: "ativo",
      fase: "entrega",
      escopo_dentro: "Pacote de cliente na área /clientes/ e organização de entregas.",
      escopo_fora: "Escopo fora do pacote inicial.",
      proximo_marco: "Liberar acesso no portal após setup do Supabase",
      horas_semana: 2,
      valor_contrato: 0,
      modelo_cobranca: "fechado",
      vault_pasta: "projetos/sete-fios",
      studio_slug: "sete-fios",
      atualizado_em: agora
    },
    {
      slug: "gabs-notion-calendar",
      cliente_slug: "gabs",
      nome: "Gabs (ex-Brechó da Gabx) · Base Notion + Agenda",
      tipo: "cliente",
      status: "em_espera",
      fase: "execucao",
      escopo_dentro: "Estrutura no Notion como base e Google Calendar como consulta.",
      escopo_fora: "Operação diária do calendário pela Cuida.",
      proximo_marco: "Conferir retomada após call de 25/11",
      horas_semana: 1,
      valor_contrato: 0,
      modelo_cobranca: "fechado",
      vault_pasta: "projetos/BRECHO DA GABX",
      atualizado_em: agora
    },
    {
      slug: "docezero",
      cliente_slug: "docezero",
      nome: "DOCEZERO · Primeiro Festival",
      tipo: "cliente",
      status: "ativo",
      fase: "entrega",
      escopo_dentro: "Pacote de diagnóstico e entregas no portal da cliente.",
      escopo_fora: "Produção presencial do evento.",
      proximo_marco: "Enviar acesso ao portal /clientes/",
      horas_semana: 1,
      valor_contrato: 0,
      modelo_cobranca: "fechado",
      vault_pasta: "projetos/docezero-primeiro-festival",
      atualizado_em: agora
    },
    {
      slug: "imobiliario-quantico",
      nome: "Imobiliário Quântico · Sistema de Conteúdo",
      tipo: "consultoria",
      status: "ativo",
      fase: "manutencao",
      escopo_dentro: "Identidade, site, gestão de conteúdo e treino da solução no Claude.",
      escopo_fora: "Gestão de tráfego pago fora da proposta base.",
      proximo_marco: "Treinar solução de conteúdo no Claude e reconciliar pagamento",
      horas_semana: 2,
      valor_contrato: 1800,
      modelo_cobranca: "recorrente",
      vault_pasta: "projetos/imobilliaria",
      atualizado_em: agora
    },
    {
      slug: "etico-digital",
      nome: "Etico Digital · 2ª Landing Page & QA",
      tipo: "cliente",
      status: "ativo",
      fase: "entrega",
      escopo_dentro: "Entrega da 2ª LP + QA do site /landing/marketing-legal/.",
      escopo_fora: "Modulação HTML sob responsabilidade do desenvolvedor deles.",
      proximo_marco: "Conferir modulação do dev e recebimento do saldo de R$ 1.000",
      horas_semana: 1,
      valor_contrato: 1000,
      modelo_cobranca: "fechado",
      vault_pasta: "projetos/ETICO DIGITAL",
      atualizado_em: agora
    },
    {
      slug: "orbitas-saas",
      nome: "Órbitas · SaaS Astrologia",
      tipo: "produto_proprio",
      status: "ativo",
      fase: "entrega",
      escopo_dentro: "Ciclo completo real com Analu, validação mapa natal e painel admin.",
      escopo_fora: "Check-in (fora do MVP) e equipe no Studio.",
      proximo_marco: "Rodar cadastro real em produção e validar com Analu",
      horas_semana: 3,
      valor_contrato: 0,
      modelo_cobranca: "produto",
      vault_pasta: "produtos/orbita",
      atualizado_em: agora
    },
    {
      slug: "cuida-academy-kits",
      nome: "Cuida Academy · Kits (Edita Core + Ajeita Meu Insta)",
      tipo: "produto_proprio",
      status: "ativo",
      fase: "execucao",
      escopo_dentro: "Kits digitais com entrega automática via Asaas + vídeo demo.",
      escopo_fora: "Suporte 1:1 ilimitado nos kits de entrada.",
      proximo_marco: "Republicar API de entrega, desativar link teste R$ 5 no Asaas",
      horas_semana: 2,
      valor_contrato: 0,
      modelo_cobranca: "produto",
      vault_pasta: "produtos/academy",
      atualizado_em: agora
    }
  ].map((p) => Object.assign({ id: uuidDeterministico("projeto:" + p.slug) }, p));
}

function montarNegociosReais() {
  const agora = new Date().toISOString();
  return [
    {
      id: uuidDeterministico("negocio:opera-quatro"),
      nome: "Opera Quatro · Larô.IA OS",
      contato: "Opera Quatro",
      embalagem: "sistema",
      etapa: "proposta",
      valor_setup: 0,
      valor_mensal: 0,
      status_contrato: "sem_contrato",
      proximo_passo: "Aguardar retorno sobre opção de escopo após envio do protótipo",
      followup_em: "2026-12-19",
      notas: "Reunião feita em 16/12; protótipo Opera Quatro OS enviado.",
      atualizado_em: agora
    },
    {
      id: uuidDeterministico("negocio:manu-edita-core"),
      nome: "Manu (@manuellapaulas) · Edita Core + Case",
      contato: "@manuellapaulas",
      embalagem: "kits",
      etapa: "contrato",
      valor_setup: 0,
      valor_mensal: 0,
      status_contrato: "rascunho",
      proximo_passo: "Confirmar compra do Edita Core e abrir parceria depois como case",
      followup_em: "2026-12-18",
      notas: "Manu topou o Edita Core; parceria.md fica para depois da compra.",
      atualizado_em: agora
    },
    {
      id: uuidDeterministico("negocio:criando-em-paz-proximo"),
      nome: "Próximo cliente · Criando em Paz / Consultoria Mkt",
      contato: "Prospecção ativa (3-5 leads)",
      embalagem: "criando_em_paz",
      etapa: "conversa",
      valor_setup: 147,
      valor_mensal: 0,
      status_contrato: "sem_contrato",
      proximo_passo: "Definir 3-5 leads no perfil Imobiliário Quântico e abordar",
      followup_em: "2026-12-20",
      notas: "Ticket validado de R$ 147/sessão ou embalagem de consultoria de marketing.",
      atualizado_em: agora
    },
    {
      id: uuidDeterministico("negocio:impulse"),
      nome: "Impulse · Consultoria",
      contato: "Gustavo",
      embalagem: "consultoria",
      etapa: "pausado",
      valor_setup: 0,
      valor_mensal: 0,
      status_contrato: "sem_contrato",
      proximo_passo: "Retomar quando sair a 2ª reunião com o Gustavo",
      notas: "Cliente quer arrumar a marca antes de contratar.",
      atualizado_em: agora
    }
  ];
}

function montarCobrancasReais() {
  return [
    {
      id: uuidDeterministico("cobranca:etico-saldo-lp2"),
      projeto_slug: "etico-digital",
      cliente_nome: "Etico Digital",
      descricao: "Saldo 2ª Landing Page (conferir recebimento)",
      tipo: "setup",
      forma: "pix",
      valor: 1000,
      vencimento: "2026-12-15",
      status: "a_vencer",
      notas: "Registrado no Radar em 02/12: conferir se já foi cobrado ou recebido."
    },
    {
      id: uuidDeterministico("cobranca:imobiliario-mensal-dez"),
      projeto_slug: "imobiliario-quantico",
      cliente_nome: "Imobiliário Quântico",
      descricao: "Mensalidade Dezembro (reconciliar valor da proposta)",
      tipo: "recorrente",
      forma: "pix",
      valor: 1800,
      vencimento: "2026-12-20",
      status: "a_vencer",
      notas: "Proposta base: R$ 6k setup + R$ 1,8k/mês. Conferir valor exato."
    }
  ];
}

function montarConfigPadrao() {
  return {
    id: "padrao",
    teto_horas_semana: 25,
    meta_ciclo: 150000,
    meta_sitio: 70000,
    pct_sitio: 15,
    sitio_acumulado_inicial: 0,
    studio_url: "/studio/"
  };
}

const semente = {
  gerado_em: new Date().toISOString(),
  projetos: montarProjetosReais(),
  demandas: carregarDemandasDoVault(),
  negocios: montarNegociosReais(),
  cobrancas: montarCobrancasReais(),
  custos: [],
  config: montarConfigPadrao()
};

if (SECO) {
  console.log("Dry-run — Cuida Business Manager:");
  console.log("  projetos :", semente.projetos.length);
  console.log("  demandas :", semente.demandas.length);
  console.log("  negocios :", semente.negocios.length);
  console.log("  cobrancas:", semente.cobrancas.length);
  process.exit(0);
}

if (LOCAL) {
  const idxSaida = ARGS.indexOf("--saida");
  const destino = idxSaida >= 0 && ARGS[idxSaida + 1] ? path.resolve(ARGS[idxSaida + 1]) : path.join(RAIZ, "clientes", "semente-business.json");
  fs.writeFileSync(destino, JSON.stringify(semente, null, 2) + "\n", "utf8");
  console.log("Gravado:", destino);
  console.log(`  ${semente.projetos.length} projetos · ${semente.demandas.length} demandas · ${semente.negocios.length} negócios · ${semente.cobrancas.length} cobranças`);
  process.exit(0);
}

// Modo Supabase (service_role somente via ambiente)
const URL = (process.env.SUPABASE_URL || "").replace(/\/$/, "");
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
if (!URL || !KEY) {
  console.error("Uso: node tools/semear-business.mjs --local | --dry-run | (com SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY)");
  process.exit(1);
}

// PostgREST exige as mesmas chaves em todas as linhas de um lote: agrupa por conjunto de chaves.
async function post(tabela, rows, onConflict) {
  const grupos = {};
  for (const r of rows) (grupos[Object.keys(r).sort().join(",")] ||= []).push(r);
  const out = [];
  for (const g of Object.values(grupos)) out.push(...(await postLote(tabela, g, onConflict)));
  return out;
}

async function postLote(tabela, rows, onConflict) {
  const qs = onConflict ? `?on_conflict=${encodeURIComponent(onConflict)}` : "";
  const r = await fetch(`${URL}/rest/v1/${tabela}${qs}`, {
    method: "POST",
    headers: {
      apikey: KEY,
      Authorization: `Bearer ${KEY}`,
      "Content-Type": "application/json",
      "Content-Profile": "cuida",
      "Accept-Profile": "cuida",
      Prefer: "resolution=merge-duplicates,return=representation"
    },
    body: JSON.stringify(rows)
  });
  if (!r.ok) {
    console.error(`Erro em ${tabela}: ${r.status} ${await r.text()}`);
    process.exit(1);
  }
  return r.json();
}

async function getClientes() {
  const r = await fetch(`${URL}/rest/v1/clientes?select=id,slug`, {
    headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, "Accept-Profile": "cuida" }
  });
  return r.ok ? r.json() : [];
}

const clis = await getClientes();
const cliPorSlug = Object.fromEntries(clis.map((c) => [c.slug, c.id]));

const projsPayload = semente.projetos.map(({ cliente_slug, atualizado_em, ...p }) => ({
  ...p,
  cliente_id: cliente_slug && cliPorSlug[cliente_slug] ? cliPorSlug[cliente_slug] : null
}));
const projsRes = await post("projetos", projsPayload, "slug");
const projPorSlug = Object.fromEntries(projsRes.map((p) => [p.slug, p.id]));

await post("config_negocio", [semente.config], "id");
await post("negocios", semente.negocios.map(({ atualizado_em, ...n }) => n), "id");
await post("cobrancas", semente.cobrancas.map(({ projeto_slug, ...c }) => ({
  ...c,
  projeto_id: projeto_slug && projPorSlug[projeto_slug] ? projPorSlug[projeto_slug] : null
})), "id");

console.log("Semente gravada no Supabase (schema cuida). Para importar as demandas do Vault, rode: node tools/importar-demandas.mjs");
