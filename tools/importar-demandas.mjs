#!/usr/bin/env node
// cuida: importa as demandas do vault (demandas/tarefas ativas/*.md + demandas/Índice.md) para cuida.demandas no Supabase.
// Sem dependência: Node 18+ e fetch. Idempotente: rodar de novo atualiza pelo slug (nome do arquivo), não duplica.
// Atenção: reimportar SOBRESCREVE título, texto, status e situação com o que está no vault. Enquanto o vault for a fonte, é isso que se quer.
//
//   node tools/importar-demandas.mjs --dry-run     mostra o que faria (e a contagem por status), não grava
//   node tools/importar-demandas.mjs               grava no Supabase
//
// Variáveis de ambiente (nunca em arquivo do repositório):
//   SUPABASE_URL                 https://xxxx.supabase.co
//   SUPABASE_SERVICE_ROLE_KEY    chave SECRETA (service_role). Só no terminal da Mozi, só para esta rodada.
//   DEMANDAS_PASTA               (opcional) pasta demandas/ do vault; padrão: a do vault desta máquina

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PASTA = process.env.DEMANDAS_PASTA || path.resolve(RAIZ, "../../../../demandas");
const SECO = process.argv.includes("--dry-run");

const falha = (m) => { console.error("Erro: " + m); process.exit(1); };
const semAcento = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

// ---------- leitura dos arquivos ----------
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

const STATUS = (bruto) => {
  const s = semAcento(bruto || "");
  if (/^(feito|conclu)/.test(s)) return "feita";
  if (/^(pausad|suspens)/.test(s)) return "pausada";
  if (/^no backlog/.test(s)) return "backlog";
  if (/^aguardando/.test(s)) return "aguardando_mozi";
  if (/^em andamento/.test(s)) return "em_andamento";
  if (/^nova/.test(s)) return "nova";
  return null;   // texto livre que não começa por um status conhecido
};
const PRIORIDADE = (b) => ({ alta: "alta", media: "media", baixa: "baixa" })[semAcento(b || "").trim()] || null;
const DATA = (b) => (/^\d{4}-\d{2}-\d{2}$/.test(b || "") ? b : null);

// ---------- Índice: projeto, prioridade, situação e seção de cada demanda ----------
function lerIndice(txt) {
  const por = {};
  let secao = "ativas";
  for (const linha of txt.split(/\r?\n/)) {
    if (/^##\s+Em pausa/i.test(linha)) secao = "pausa";
    else if (/^##\s+Conclu/i.test(linha)) secao = "concluidas";
    else if (/^##\s+Ativas/i.test(linha)) secao = "ativas";
    const alvo = linha.match(/\[\[demandas\/tarefas ativas\/([^\]|]+)\]\]/);
    if (!alvo) continue;
    const slug = alvo[1].trim();
    if (secao === "concluidas") { por[slug] = { secao }; continue; }
    const col = linha.split("|").map((c) => c.trim()).filter((c, i, a) => !(i === 0 && c === "") && !(i === a.length - 1 && c === ""));
    if (col.length < 4) continue;
    if (secao === "pausa") por[slug] = { secao, projeto: col[1], situacao: `${col[2]} — retomar quando: ${col[3]}` };
    else por[slug] = { secao, projeto: col[1], prioridade: col[2], situacao: col[3] };
  }
  return por;
}

// ---------- montagem ----------
if (!fs.existsSync(path.join(PASTA, "tarefas ativas"))) falha(`pasta não encontrada: ${PASTA}/tarefas ativas (use DEMANDAS_PASTA)`);
const indice = fs.existsSync(path.join(PASTA, "Índice.md")) ? lerIndice(fs.readFileSync(path.join(PASTA, "Índice.md"), "utf8")) : {};

const linhas = [];
const pulados = [];
for (const nome of fs.readdirSync(path.join(PASTA, "tarefas ativas")).sort()) {
  if (!nome.endsWith(".md")) continue;
  if (/\(versao do worktree/i.test(nome)) { pulados.push(`${nome} (cópia de worktree)`); continue; }
  const slug = nome.replace(/\.md$/, "").toLowerCase();
  const txt = fs.readFileSync(path.join(PASTA, "tarefas ativas", nome), "utf8");
  const { meta, corpo } = lerFrontmatter(txt);
  const ix = indice[slug] || {};
  const h1 = (corpo.match(/^#\s+(.+)$/m) || [])[1];
  const titulo = (meta.titulo || (h1 || slug).replace(/^[^\p{L}\p{N}]+/u, "")).slice(0, 300);
  // a linha do Índice é a mais atual; o frontmatter é o plano B
  let status = STATUS(ix.situacao) || STATUS(meta.status) || "nova";
  if (ix.secao === "pausa") status = "pausada";
  if (ix.secao === "concluidas") status = "feita";
  linhas.push({
    slug,
    titulo,
    projeto: ix.projeto || null,
    status,
    prioridade: PRIORIDADE(ix.prioridade) || PRIORIDADE(meta.prioridade) || "media",
    situacao: ix.situacao || meta.status || null,
    origem: meta.origem || null,
    aberto_em: DATA(meta.aberto_em),
    corpo_md: corpo.trim(),
    arquivo: `demandas/tarefas ativas/${nome}`
  });
}
const orfas = Object.keys(indice).filter((s) => !linhas.some((l) => l.slug === s));

const conta = {};
for (const l of linhas) conta[l.status] = (conta[l.status] || 0) + 1;
console.log(`${linhas.length} demandas lidas. Por status:`, conta);
if (pulados.length) console.log("Puladas:", pulados.join("; "));
if (orfas.length) console.log("No Índice sem arquivo (não importadas):", orfas.join(", "));
if (SECO) { console.log("--dry-run: nada foi gravado."); process.exit(0); }

// ---------- gravação ----------
const url = (process.env.SUPABASE_URL || "").replace(/\/+$/, "");
const chave = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
if (!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url) && !/^http:\/\/localhost:\d+$/.test(url)) falha("SUPABASE_URL precisa ser https://xxxx.supabase.co (ou http://localhost:PORTA).");
if (!chave) falha("falta SUPABASE_SERVICE_ROLE_KEY (digite na hora, não salve em arquivo).");

const r = await fetch(`${url}/rest/v1/demandas?on_conflict=slug`, {
  method: "POST",
  headers: {
    apikey: chave, Authorization: `Bearer ${chave}`, "Content-Type": "application/json",
    "Content-Profile": "cuida", Prefer: "resolution=merge-duplicates,return=minimal"
  },
  body: JSON.stringify(linhas)
});
if (!r.ok) falha(`o Supabase recusou (${r.status}): ${(await r.text()).slice(0, 300)}`);
console.log(`ok. ${linhas.length} demandas em cuida.demandas.`);
