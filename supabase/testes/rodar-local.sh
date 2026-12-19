#!/usr/bin/env bash
# Roda clientes.sql, demandas.sql, business.sql, perfil.sql, testes/rls.sql e testes/perfil-teste.sql num Postgres descartável (Docker). Não toca em nenhum Supabase.
# Uso, na raiz do site: bash supabase/testes/rodar-local.sh
set -euo pipefail
cd "$(dirname "$0")/../.."
NOME=cuida-rls-teste
docker rm -f "$NOME" >/dev/null 2>&1 || true
docker run -d --name "$NOME" -e POSTGRES_PASSWORD=teste -e POSTGRES_DB=teste postgres:16-alpine >/dev/null
trap 'docker rm -f "$NOME" >/dev/null 2>&1 || true' EXIT
for i in $(seq 1 40); do docker exec "$NOME" pg_isready -U postgres -d teste >/dev/null 2>&1 && break; sleep 1; done
sleep 2
P="docker exec -i $NOME psql -U postgres -d teste -v ON_ERROR_STOP=1 -q"
$P < supabase/testes/stub-supabase.sql
$P < supabase/clientes.sql
$P < supabase/clientes.sql   # idempotente: rodar duas vezes não pode dar erro
$P < supabase/demandas.sql
$P < supabase/demandas.sql
$P < supabase/business.sql
$P < supabase/business.sql
$P < supabase/perfil.sql
$P < supabase/perfil.sql
$P < supabase/testes/rls.sql
$P < supabase/testes/perfil-teste.sql
echo "RLS: todos os testes passaram."
