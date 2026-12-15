#!/usr/bin/env node
// cuida: semente de teste da área de clientes com a KIRA (Maria Clara Teles, @kira.registrodemarca).
// Cria a conta, o questionário diagnostico-kira-2026-12 e sobe os arquivos de projetos/kira-registro-de-marca/ como artefatos.
// Sem dependência: só Node 18+ e fetch. Idempotente: rodar de novo atualiza, não duplica.
//
// Dois modos:
//   node tools/semear-kira.mjs --local           gera clientes/semente-local.json (ignorado pelo git e pelo deploy) para o modo local do site
//   node tools/semear-kira.mjs                   semeia o Supabase de verdade
//
// Variáveis de ambiente (nunca em arquivo do repositório):
//   SUPABASE_URL                 https://xxxx.supabase.co
//   SUPABASE_SERVICE_ROLE_KEY    chave SECRETA (service_role). Só no terminal da Mozi, só para esta rodada. Nunca no navegador.
//   KIRA_EMAIL                   e-mail de quem vai entrar na conta da KIRA (obrigatório no modo Supabase; no --local o padrão é kira@local.teste)
//   KIRA_PASTA                   (opcional) pasta dos arquivos; padrão: projetos/kira-registro-de-marca do vault
// Opções: --dry-run (mostra o que faria, não grava nada)

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PASTA = process.env.KIRA_PASTA || path.resolve(RAIZ, "../../../../projetos/kira-registro-de-marca");
const LOCAL = process.argv.includes("--local");
const SECO = process.argv.includes("--dry-run");
const MIME = { md: "text/markdown", html: "text/html", pdf: "application/pdf" };

const CLIENTE = { slug: "kira", nome: "KIRA, registro de marca", contato: "Maria Clara Teles", instagram: "@kira.registrodemarca" };
// KIRA.md fica de fora de propósito: é a nota interna do projeto (tem link do Notion).
const ARQUIVOS = [
  { arquivo: "apresentacao-kira.html", titulo: "Apresentação do diagnóstico", descricao: "Hipóteses, caminho do registro e as perguntas para a reunião. Abre isolada; use tela cheia." },
  { arquivo: "mapa-do-processo.md", titulo: "Mapa do processo de registro", descricao: "Do primeiro contato à renovação, com fonte e data das regras do INPI. Hipóteses marcadas." },
  { arquivo: "oportunidades-automacao-ia.md", titulo: "Oportunidades de automação e IA", descricao: "Lista priorizada, ainda hipótese até a reunião." },
  { arquivo: "brief-da-dash.md", titulo: "Brief da dash", descricao: "O que a dash mostraria, para cruzar com o HTML que você vai mandar." },
  { arquivo: "mensagem-marcar-reuniao.md", titulo: "Mensagem para marcar a reunião", descricao: "Rascunho do convite para a conversa." }
];

function falha(msg) { console.error("Erro: " + msg); process.exit(1); }
const tipoDe = (n) => ({ ".md": "md", ".html": "html", ".pdf": "pdf" })[path.extname(n).toLowerCase()];

// definição do questionário: lê do próprio site (uma fonte só)
function questionario() {
  const w = {};
  new Function("window", fs.readFileSync(path.join(RAIZ, "js/clientes-questionarios.js"), "utf8"))(w);
  const q = w.CUIDA_QUESTIONARIOS?.["diagnostico-kira-2026-12"];
  if (!q) falha("diagnostico-kira-2026-12 não está em js/clientes-questionarios.js");
  return q;
}

function leArquivos() {
  if (!fs.existsSync(PASTA)) falha("pasta não encontrada: " + PASTA + " (use KIRA_PASTA)");
  return ARQUIVOS.map((a) => {
    const p = path.join(PASTA, a.arquivo);
    if (!fs.existsSync(p)) falha("arquivo não encontrado: " + p);
    return { ...a, tipo: tipoDe(a.arquivo), bytes: fs.readFileSync(p) };
  });
}

async function modoLocal() {
  const q = questionario(), arqs = leArquivos();
  const email = (process.env.KIRA_EMAIL || "kira@local.teste").trim().toLowerCase();
  const agora = new Date().toISOString();
  const cid = crypto.randomUUID();
  const out = {
    clientes: [{ id: cid, ...CLIENTE, criado_em: agora }],
    membros: [{ cliente_id: cid, email, criado_em: agora }],
    questionarios: [{ id: crypto.randomUUID(), cliente_id: cid, codigo: q.codigo, titulo: q.titulo, status: "nao_iniciado", criado_em: agora, atualizado_em: agora, enviado_em: null }],
    artefatos: [], arquivos: {}
  };
  for (const a of arqs) {
    const id = crypto.randomUUID();
    out.artefatos.push({ id, cliente_id: cid, titulo: a.titulo, descricao: a.descricao, tipo: a.tipo, caminho: `${cid}/${a.arquivo}`, tamanho: a.bytes.length, criado_em: agora });
    out.arquivos[id] = a.tipo === "pdf" ? { tipo: a.tipo, url: `data:application/pdf;base64,${a.bytes.toString("base64")}` } : { tipo: a.tipo, texto: a.bytes.toString("utf8") };
  }
  const destino = path.join(RAIZ, "clientes/semente-local.json");
  if (SECO) { console.log(`[dry-run] gravaria ${destino}: 1 cliente, 1 questionário, ${arqs.length} artefatos, e-mail ${email}`); return; }
  fs.writeFileSync(destino, JSON.stringify(out));
  console.log(`ok: ${destino}\n  ${arqs.length} artefatos, e-mail do cliente: ${email}\n  Abra /clientes/?local=1, entre como admin local e clique em "Importar semente da KIRA".`);
}

async function modoSupabase() {
  const base = (process.env.SUPABASE_URL || "").replace(/\/+$/, "");
  const chave = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  const email = (process.env.KIRA_EMAIL || "").trim().toLowerCase();
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(base) && !/^http:\/\/localhost:\d+$/.test(base)) falha("defina SUPABASE_URL (https://xxxx.supabase.co)");
  if (!chave) falha("defina SUPABASE_SERVICE_ROLE_KEY no terminal (não escreva em arquivo)");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) falha("defina KIRA_EMAIL com o e-mail de quem entra na conta da KIRA");
  const q = questionario(), arqs = leArquivos();
  if (SECO) { console.log(`[dry-run] ${base}: cliente ${CLIENTE.slug}, membro ${email}, questionário ${q.codigo}, artefatos:\n  - ` + arqs.map((a) => `${a.arquivo} (${a.bytes.length} bytes)`).join("\n  - ")); return; }

  const H = { apikey: chave, Authorization: `Bearer ${chave}`, "Content-Profile": "cuida", "Accept-Profile": "cuida" };
  async function rest(tabela, corpo, conflito) {
    const r = await fetch(`${base}/rest/v1/${tabela}?on_conflict=${conflito}`, {
      method: "POST", headers: { ...H, "Content-Type": "application/json", Prefer: "resolution=merge-duplicates,return=representation" }, body: JSON.stringify(corpo)
    });
    if (!r.ok) falha(`${tabela}: HTTP ${r.status} ${(await r.text()).slice(0, 300)}`);
    return (await r.json())[0];
  }
  const c = await rest("clientes", { ...CLIENTE }, "slug");
  console.log("cliente:", c.id);
  await rest("membros_cliente", { cliente_id: c.id, email }, "cliente_id,email");
  await rest("questionarios", { cliente_id: c.id, codigo: q.codigo, titulo: q.titulo }, "cliente_id,codigo");
  for (const a of arqs) {
    const caminho = `${c.id}/${a.arquivo}`;
    const up = await fetch(`${base}/storage/v1/object/cuida-clientes/${caminho.split("/").map(encodeURIComponent).join("/")}`, {
      method: "POST", headers: { ...H, "Content-Type": MIME[a.tipo], "x-upsert": "true" }, body: a.bytes
    });
    if (!up.ok) falha(`upload ${a.arquivo}: HTTP ${up.status} ${(await up.text()).slice(0, 300)}`);
    await rest("artefatos", { cliente_id: c.id, titulo: a.titulo, descricao: a.descricao, tipo: a.tipo, caminho, tamanho: a.bytes.length }, "caminho");
    console.log("artefato:", a.arquivo);
  }
  console.log(`ok. Conta da KIRA pronta; entra com ${email}.`);
}

(LOCAL ? modoLocal() : modoSupabase()).catch((e) => falha(e.message));
