#!/usr/bin/env bash
# Atualiza o repositório de apresentação: gera os prints, atualiza o README, faz commit e push.
#
# Chamado automaticamente pelo hook de commit do site (.githooks/ no repositório aztennis.com.br),
# ou à mão:  bash scripts/atualizar.sh ../aztennis.com.br
set -euo pipefail

# O hook roda dentro do git do site; estas variáveis apontariam para o repositório errado
unset GIT_DIR GIT_WORK_TREE GIT_INDEX_FILE GIT_PREFIX GIT_OBJECT_DIRECTORY GIT_ALTERNATE_OBJECT_DIRECTORIES || true

APRES="$(cd "$(dirname "$0")/.." && pwd)"
SITE="$(cd "${1:-$APRES/../aztennis.com.br}" && pwd)"
cd "$APRES"

# Evita duas execuções ao mesmo tempo (commits seguidos)
if ! mkdir .lock 2>/dev/null; then
    echo "Já existe uma atualização em andamento (.lock). Saindo."
    exit 0
fi
trap 'rmdir "$APRES/.lock" 2>/dev/null || true' EXIT

echo "== Site: $SITE"
HASH="$(git -C "$SITE" rev-parse HEAD)"
DATA="$(git -C "$SITE" log -1 --format=%cI)"
MSG="$(git -C "$SITE" log -1 --format=%s)"
echo "== Commit do site: ${HASH:0:7} $MSG"

# Dependências (só instala na primeira vez ou quando o package.json mudar)
if [ ! -d node_modules/playwright ] || [ package.json -nt node_modules/.instalado ]; then
    npm install --no-fund --no-audit
    npx playwright install chromium
    touch node_modules/.instalado
fi

git pull --rebase --quiet origin main 2>/dev/null || true

node scripts/capturar.mjs --site "$SITE"
node scripts/atualizar-readme.mjs "$HASH" "$DATA" "$MSG"

git add -A prints README.md
if git diff --cached --quiet; then
    echo "== Nada mudou nos prints. Fim."
    exit 0
fi

git commit --quiet -m "Atualiza prints: ${HASH:0:7} $MSG"
git push --quiet origin main
echo "== Apresentação atualizada e enviada ($(git rev-parse --short HEAD))."
