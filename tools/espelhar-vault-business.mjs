#!/usr/bin/env node
// cuida: espelha o snapshot do Cuida Business Manager para o Vault (Áreas/Financeiro/visao-geral.md).
// Aceita um arquivo JSON exportado pela aba Caixa & Metas ou lê diretamente do Supabase (service_role).
//
// Uso:
//   node tools/espelhar-vault-business.mjs caminho/para/cuida-business-snapshot.json [--dry-run]
//   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node tools/espelhar-vault-business.mjs [--dry-run]

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const VAULT = process.env.VAULT_RAIZ || path.resolve(RAIZ, "../../../..");
const ARGS = process.argv.slice(2);
const SECO = ARGS.includes("--dry-run");
const ARQ = ARGS.find((a) => !a.startsWith("--"));

const hojeIso = () => new Date().toISOString().slice(0, 10);
const brl = (v) => "R$ " + (Number(v) || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

async function carregarDoSupabase() {
  const URL = (process.env.SUPABASE_URL || "").replace(/\/$/, "");
  const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  if (!URL || !KEY) {
    console.error("Passe o caminho de um snapshot JSON ou defina SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY.");
    process.exit(1);
  }
  const get = async (tabela) => {
    const r = await fetch(`${URL}/rest/v1/${tabela}?select=*`, {
      headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, "Accept-Profile": "cuida" }
    });
    if (!r.ok) throw new Error(`${tabela}: ${r.status}`);
    return r.json();
  };
  const [projetos, demandas, cobrancas, custos, cfgs] = await Promise.all([
    get("projetos"), get("demandas"), get("cobrancas"), get("custos_fixos"), get("config_negocio")
  ]);
  return { projetos, demandas, cobrancas, custos, config: cfgs[0] || {} };
}

const estado = ARQ ? JSON.parse(fs.readFileSync(ARQ, "utf8")) : await carregarDoSupabase();
const mes = hojeIso().slice(0, 7);
const cfg = Object.assign({ teto_horas_semana: 25, meta_ciclo: 150000, meta_sitio: 70000, pct_sitio: 15, sitio_acumulado_inicial: 0 }, estado.config || {});

let recebidoMes = 0, aReceberMes = 0, atrasadoTotal = 0, recebidoTotal = 0;
for (const cb of estado.cobrancas || []) {
  if (cb.status === "cancelado") continue;
  const val = Number(cb.valor) || 0;
  const st = cb.status === "pago" ? "pago" : (cb.vencimento && cb.vencimento < hojeIso() ? "atrasado" : cb.status);
  if (st === "pago") {
    recebidoTotal += val;
    if (String(cb.pago_em || cb.vencimento || "").slice(0, 7) === mes) recebidoMes += val;
  } else {
    if (st === "atrasado") atrasadoTotal += val;
    if (String(cb.vencimento || "").slice(0, 7) === mes) aReceberMes += val;
  }
}

let custosMes = 0;
for (const c of estado.custos || []) {
  if (c.ativo !== false && (c.recorrente || c.mes_ref === mes)) custosMes += Number(c.valor_mensal) || 0;
}

const pctSitio = Number(cfg.pct_sitio) || 15;
const reservaMes = Math.round(recebidoMes * (pctSitio / 100) * 100) / 100;
const reservaTotal = Math.round(((Number(cfg.sitio_acumulado_inicial) || 0) + recebidoTotal * (pctSitio / 100)) * 100) / 100;
const projetosAtivos = (estado.projetos || []).filter((p) => p.status === "ativo" && Number(p.valor_contrato) > 0);
const custosAtivos = (estado.custos || []).filter((c) => c.ativo !== false);

const md = [
  "---",
  "area: Financeiro",
  "tipo: visao-geral",
  `atualizado_em: ${hojeIso()}`,
  "origem: Cuida Business Manager",
  "---",
  "",
  "# Financeiro — Visão Geral",
  "",
  "> Saúde financeira, metas, receitas e despesas da Cuida Company. Atualizado via `tools/espelhar-vault-business.mjs`.",
  "",
  "---",
  "",
  `## Estado atual (${mes})`,
  "",
  `- **Recebido no mês:** ${brl(recebidoMes)}`,
  `- **A receber no mês:** ${brl(aReceberMes)}`,
  `- **Em atraso (total):** ${brl(atrasadoTotal)}`,
  `- **Custos operacionais do mês:** ${brl(custosMes)}`,
  `- **Saldo operacional do mês:** ${brl(recebidoMes - custosMes)}`,
  "",
  "## Metas financeiras & Regra de alocação",
  "",
  `- **Meta do ciclo:** ${brl(recebidoTotal)} / ${brl(cfg.meta_ciclo)} (${cfg.meta_ciclo ? Math.round((recebidoTotal / cfg.meta_ciclo) * 100) : 0}%)`,
  `- **Reserva Entrada do Sítio:** ${brl(reservaTotal)} / ${brl(cfg.meta_sitio)} (${cfg.meta_sitio ? Math.round((reservaTotal / cfg.meta_sitio) * 100) : 0}%)`,
  `- **Regra de alocação ativa:** ${pctSitio}% de cada recebimento vai para a reserva do Sítio (neste mês: ${brl(reservaMes)}).`,
  "",
  "## Receitas ativas",
  "",
  "| Fonte | Tipo | Modelo | Valor |",
  "|---|---|---|---|",
  ...(projetosAtivos.length
    ? projetosAtivos.map((p) => `| ${p.nome} | ${p.tipo} | ${p.modelo_cobranca} | ${brl(p.valor_contrato)} |`)
    : ["| — | — | — | — |"]),
  "",
  "## Despesas fixas / operacionais",
  "",
  ...(custosAtivos.length
    ? custosAtivos.map((c) => `- **${c.nome}** (${c.categoria}): ${brl(c.valor_mensal)}${c.recorrente ? "/mês" : ""}`)
    : ["- Nenhum custo operacional cadastrado."]),
  "",
  "## Referências",
  "",
  "- Cuida Business Manager (`/clientes/#/bm/caixa`)",
  "- Planilha pessoal diária: LIBERDADE 3.0",
  ""
].join("\n");

const destino = path.join(VAULT, "Áreas", "Financeiro", "visao-geral.md");
if (SECO) {
  console.log("--- DRY RUN (" + destino + ") ---\n" + md);
} else {
  fs.mkdirSync(path.dirname(destino), { recursive: true });
  fs.writeFileSync(destino, md, "utf8");
  console.log("Atualizado:", destino);
}
