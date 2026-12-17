#!/usr/bin/env node
// cuida: semente genérica da área de clientes. Um manifesto JSON por cliente em clientes/<slug>.json
// (mesmo padrão de tools/semear-kira.mjs). Sem dependência: Node 18+ e fetch. Idempotente.
//
// Uso:
//   node tools/semear-cliente.mjs <slug> --local            junta o cliente em clientes/semente-local.json (modo local do site)
//   node tools/semear-cliente.mjs --todos --local           todos os clientes/*.json de uma vez
//   node tools/semear-cliente.mjs <slug> --dry-run          mostra o que faria
//   node tools/semear-cliente.mjs <slug>                    semeia o Supabase de verdade
//   node tools/semear-cliente.mjs <slug> --questionarios    imprime o bloco do questionário para colar em js/clientes-questionarios.js
//
// Variáveis (Supabase; nunca em arquivo do repositório):
//   SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY   a chave secreta só no terminal da Mozi, só para esta rodada
//   CLIENTE_EMAIL                             e-mail de quem entra na conta (obrigatório fora do --local; no --local o padrão é <slug>@local.teste)
//   VAULT_RAIZ                                (opcional) raiz do vault; padrão: ../../../../ a partir do site
//
// Manifesto (clientes/<slug>.json):
//   { slug, nome, contato|null, instagram|null, pasta?: "projetos/<pasta>",
//     sistemas?: [{ slug?, nome, descricao?, url, modo_abertura?, status?, icone?, ordem? }],
//     questionario?: { codigo, titulo, intro, secoes:[{titulo, campos:[{id, rotulo, dica?, tipo?}]}] },
//     arquivos?: [{ arquivo, titulo, descricao }] }
// Só entra na conta o que está em "sistemas", "questionario" e "arquivos". Nota do projeto, estado atual e tudo que começa com "interno-" ficam de fora de propósito.
// clientes/*.json é ignorado pelo git e pelo deploy (.gitignore e .vercelignore).

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const VAULT = process.env.VAULT_RAIZ || path.resolve(RAIZ, "../../../..");
const ARGS = process.argv.slice(2);
const LOCAL = ARGS.includes("--local");
const SECO = ARGS.includes("--dry-run");
const TODOS = ARGS.includes("--todos");
const IMPRIME_Q = ARGS.includes("--questionarios");
const SLUGS = ARGS.filter((a) => !a.startsWith("--"));
const MIME = { md: "text/markdown", html: "text/html", pdf: "application/pdf" };
const MAX_BYTES = 20 * 1024 * 1024;
const STATUS_OK = new Set(["ativo", "em_implantacao", "manutencao", "pausado"]);
const MODOS_OK = new Set(["nova_aba", "mesma_aba", "embutido"]);
const ICONES_OK = new Set(["painel", "calendario", "mensagens", "agentes", "planilha", "estrela", "pasta", "link"]);

function falha(msg) { console.error("Erro: " + msg); process.exit(1); }
const tipoDe = (n) => ({ ".md": "md", ".html": "html", ".pdf": "pdf" })[path.extname(n).toLowerCase()];
const paraSlug = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);

function carrega(slug) {
  const p = path.join(RAIZ, "clientes", slug + ".json");
  if (!fs.existsSync(p)) falha("manifesto não encontrado: " + p);
  let m;
  try { m = JSON.parse(fs.readFileSync(p, "utf8")); } catch (e) { falha(p + ": JSON inválido (" + e.message + ")"); }
  if (m.slug !== slug) falha(`${p}: "slug" (${m.slug}) diferente do nome do arquivo`);
  if (!m.nome) falha(p + ": falta nome");

  const listaArq = Array.isArray(m.arquivos) ? m.arquivos : [];
  const listaSist = Array.isArray(m.sistemas) ? m.sistemas : [];
  if (!listaArq.length && !listaSist.length && !m.questionario) falha(p + ": informe ao menos sistemas, questionario ou arquivos");

  if (m.questionario) {
    if (!m.questionario.codigo || !Array.isArray(m.questionario.secoes)) falha(p + ": questionario incompleto");
    const ids = new Set();
    for (const s of m.questionario.secoes) for (const c of s.campos || []) {
      if (!c.id || !c.rotulo) falha(`${p}: campo sem id ou rótulo`);
      if (ids.has(c.id)) falha(`${p}: id de campo repetido: ${c.id}`);
      ids.add(c.id);
    }
  }

  const slugsSist = new Set();
  const sistemas = listaSist.map((s, idx) => {
    if (!s.nome || !s.url) falha(`${slug}: sistema #${idx + 1} sem nome ou url`);
    if (!/^(https:\/\/[^\s]+|\/[^/\s][^\s]*)$/.test(s.url)) falha(`${slug}: url inválida em "${s.nome}": ${s.url}`);
    const sSlug = paraSlug(s.slug || s.nome);
    if (!sSlug) falha(`${slug}: não consegui gerar slug para sistema "${s.nome}"`);
    if (slugsSist.has(sSlug)) falha(`${slug}: slug de sistema repetido: ${sSlug}`);
    slugsSist.add(sSlug);
    const status = s.status || "ativo";
    if (!STATUS_OK.has(status)) falha(`${slug}: status inválido em "${s.nome}": ${status}`);
    const modo_abertura = s.modo_abertura || "nova_aba";
    if (!MODOS_OK.has(modo_abertura)) falha(`${slug}: modo_abertura inválido em "${s.nome}": ${modo_abertura}`);
    const icone = s.icone || "painel";
    if (!ICONES_OK.has(icone)) falha(`${slug}: icone inválido em "${s.nome}": ${icone}`);
    return {
      slug: sSlug,
      nome: s.nome.trim(),
      descricao: (s.descricao || "").trim() || null,
      url: s.url.trim(),
      modo_abertura,
      status,
      icone,
      ordem: Number.isFinite(Number(s.ordem)) ? Math.trunc(Number(s.ordem)) : idx
    };
  });

  let arquivos = [];
  if (listaArq.length) {
    if (!m.pasta) falha(p + ": arquivos informados sem campo pasta");
    const pasta = path.resolve(VAULT, m.pasta);
    arquivos = listaArq.map((a) => {
      if (/^interno-/i.test(path.basename(a.arquivo))) falha(`${slug}: "${a.arquivo}" é interno e não pode subir`);
      if (!tipoDe(a.arquivo)) falha(`${slug}: tipo não aceito (md, html, pdf): ${a.arquivo}`);
      if (!a.titulo) falha(`${slug}: ${a.arquivo} sem título`);
      const f = path.join(pasta, a.arquivo);
      if (!f.startsWith(pasta + path.sep)) falha(`${slug}: caminho fora da pasta: ${a.arquivo}`);
      if (!fs.existsSync(f)) falha(`${slug}: arquivo não encontrado: ${f}`);
      const bytes = fs.readFileSync(f);
      if (bytes.length > MAX_BYTES) falha(`${slug}: ${a.arquivo} passa de 20 MB`);
      // conferência de vazamento: o que o cliente vê não pode carregar marcas de nota interna
      if (a.arquivo.toLowerCase().endsWith(".md") || a.arquivo.toLowerCase().endsWith(".html")) {
        const txt = bytes.toString("utf8");
        const ruim = /app\.notion\.com|notion\.so\/|SUPABASE_SERVICE|service_role|margem|rascunho de mensagem/i.exec(txt);
        if (ruim) console.warn(`aviso: ${slug}/${a.arquivo} contém "${ruim[0]}". Confira se pode ir para a conta do cliente.`);
      }
      return { ...a, tipo: tipoDe(a.arquivo), bytes };
    });
  }
  return { m, sistemas, arquivos };
}

function questionarioNoSite(codigo) {
  const w = {};
  try { new Function("window", fs.readFileSync(path.join(RAIZ, "js/clientes-questionarios.js"), "utf8"))(w); } catch { return false; }
  return !!w.CUIDA_QUESTIONARIOS?.[codigo];
}

function blocoJs(q) {
  return `  Q[${JSON.stringify(q.codigo)}] = ${JSON.stringify(q, null, 2).replace(/\n/g, "\n  ")};\n`;
}

function avisaQuestionario(m) {
  if (m.questionario && !questionarioNoSite(m.questionario.codigo))
    console.warn(`aviso: o questionário "${m.questionario.codigo}" ainda não está em js/clientes-questionarios.js. Sem ele a conta mostra o item, mas ele não abre. Gere o bloco com: node tools/semear-cliente.mjs ${m.slug} --questionarios`);
}

function modoLocal(lista) {
  const destino = path.join(RAIZ, "clientes/semente-local.json");
  let out = { clientes: [], membros: [], questionarios: [], apps: [], sistemas: [], arquivos: {} };
  if (fs.existsSync(destino)) {
    try {
      const prev = JSON.parse(fs.readFileSync(destino, "utf8"));
      out = { ...out, ...prev, sistemas: Array.isArray(prev.sistemas) ? prev.sistemas : [] };
    } catch { falha("semente-local.json existente está corrompido; apague e rode de novo"); }
  }
  const agora = new Date().toISOString();
  for (const { m, sistemas, arquivos } of lista) {
    avisaQuestionario(m);
    const email = (process.env.CLIENTE_EMAIL || `${m.slug}@local.teste`).trim().toLowerCase();
    // remove uma semente anterior do mesmo slug (idempotente)
    const antigo = out.clientes.find((c) => c.slug === m.slug);
    if (antigo) {
      const appsAntigos = out.apps.filter((a) => a.cliente_id === antigo.id).map((a) => a.id);
      appsAntigos.forEach((id) => delete out.arquivos[id]);
      out.apps = out.apps.filter((a) => a.cliente_id !== antigo.id);
      out.sistemas = out.sistemas.filter((s) => s.cliente_id !== antigo.id);
      out.membros = out.membros.filter((x) => x.cliente_id !== antigo.id);
      out.questionarios = out.questionarios.filter((x) => x.cliente_id !== antigo.id);
      out.clientes = out.clientes.filter((c) => c.id !== antigo.id);
    }
    const cid = crypto.randomUUID();
    out.clientes.push({ id: cid, slug: m.slug, nome: m.nome, contato: m.contato || null, instagram: m.instagram || null, criado_em: agora });
    out.membros.push({ cliente_id: cid, email, criado_em: agora });
    if (m.questionario) {
      out.questionarios.push({ id: crypto.randomUUID(), cliente_id: cid, codigo: m.questionario.codigo, titulo: m.questionario.titulo, status: "nao_iniciado", criado_em: agora, atualizado_em: agora, enviado_em: null });
    }
    for (const s of sistemas) {
      out.sistemas.push({ id: crypto.randomUUID(), cliente_id: cid, ...s, criado_em: agora, atualizado_em: agora });
    }
    for (const a of arquivos) {
      const id = crypto.randomUUID();
      out.apps.push({ id, cliente_id: cid, titulo: a.titulo, descricao: a.descricao || "", tipo: a.tipo, caminho: `${cid}/${a.arquivo}`, tamanho: a.bytes.length, criado_em: agora });
      out.arquivos[id] = a.tipo === "pdf" ? { tipo: a.tipo, url: `data:application/pdf;base64,${a.bytes.toString("base64")}` } : { tipo: a.tipo, texto: a.bytes.toString("utf8") };
    }
    console.log(`  ${m.slug}: ${sistemas.length} apps, ${arquivos.length} docs, e-mail ${email}`);
  }
  if (SECO) { console.log(`[dry-run] gravaria ${destino}`); return; }
  fs.writeFileSync(destino, JSON.stringify(out));
  console.log(`ok: ${destino}\n  Abra /clientes/?local=1, entre como admin local e clique em "Importar semente".`);
}

async function modoSupabase({ m, sistemas, arquivos }) {
  const base = (process.env.SUPABASE_URL || "").replace(/\/+$/, "");
  const chave = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  const email = (process.env.CLIENTE_EMAIL || "").trim().toLowerCase();
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(base) && !/^http:\/\/localhost:\d+$/.test(base)) falha("defina SUPABASE_URL (https://xxxx.supabase.co)");
  if (!chave && !SECO) falha("defina SUPABASE_SERVICE_ROLE_KEY no terminal (não escreva em arquivo)");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) falha("defina CLIENTE_EMAIL com o e-mail de quem entra na conta (não sei qual é: pergunte à pessoa)");
  avisaQuestionario(m);
  if (SECO) {
    console.log(`[dry-run] ${base}: cliente ${m.slug}, membro ${email}, apps (${sistemas.length}), questionário ${m.questionario ? m.questionario.codigo : "nenhum"}, docs (${arquivos.length})`);
    for (const s of sistemas) console.log(`  - app: ${s.nome} [${s.status}] -> ${s.url}`);
    for (const a of arquivos) console.log(`  - doc: ${a.arquivo} (${a.bytes.length} bytes)`);
    return;
  }
  const H = { apikey: chave, Authorization: `Bearer ${chave}`, "Content-Profile": "cuida", "Accept-Profile": "cuida" };
  async function rest(tabela, corpo, conflito) {
    const r = await fetch(`${base}/rest/v1/${tabela}?on_conflict=${conflito}`, { method: "POST", headers: { ...H, "Content-Type": "application/json", Prefer: "resolution=merge-duplicates,return=representation" }, body: JSON.stringify(corpo) });
    if (!r.ok) falha(`${tabela}: HTTP ${r.status} ${(await r.text()).slice(0, 300)}`);
    return (await r.json())[0];
  }
  const c = await rest("clientes", { slug: m.slug, nome: m.nome, contato: m.contato || null, instagram: m.instagram || null }, "slug");
  console.log("cliente:", m.slug, c.id);
  await rest("membros_cliente", { cliente_id: c.id, email }, "cliente_id,email");
  if (m.questionario) {
    await rest("questionarios", { cliente_id: c.id, codigo: m.questionario.codigo, titulo: m.questionario.titulo }, "cliente_id,codigo");
  }
  for (const s of sistemas) {
    await rest("sistemas", { cliente_id: c.id, ...s }, "cliente_id,slug");
    console.log("  app:", s.slug, s.status);
  }
  for (const a of arquivos) {
    const caminho = `${c.id}/${a.arquivo}`;
    const up = await fetch(`${base}/storage/v1/object/cuida-clientes/${caminho.split("/").map(encodeURIComponent).join("/")}`, { method: "POST", headers: { ...H, "Content-Type": MIME[a.tipo], "x-upsert": "true" }, body: a.bytes });
    if (!up.ok) falha(`upload ${a.arquivo}: HTTP ${up.status} ${(await up.text()).slice(0, 300)}`);
    await rest("apps", { cliente_id: c.id, titulo: a.titulo, descricao: a.descricao || "", tipo: a.tipo, caminho, tamanho: a.bytes.length }, "caminho");
    console.log("  doc:", a.arquivo);
  }
  console.log(`ok. Conta de ${m.nome} pronta; entra com ${email}.`);
}

async function main() {
  let slugs = SLUGS;
  if (TODOS) slugs = fs.readdirSync(path.join(RAIZ, "clientes")).filter((f) => f.endsWith(".json") && f !== "semente-local.json").map((f) => f.replace(/\.json$/, ""));
  if (!slugs.length) falha("informe o slug (clientes/<slug>.json) ou --todos");
  const lista = slugs.map(carrega);
  if (IMPRIME_Q) { for (const { m } of lista) if (m.questionario) console.log(`/* ${m.slug} */\n` + blocoJs(m.questionario)); return; }
  if (LOCAL) return modoLocal(lista);
  for (const item of lista) await modoSupabase(item);
}
main().catch((e) => falha(e.message));
