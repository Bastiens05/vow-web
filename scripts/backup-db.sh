#!/usr/bin/env bash
# Dump Postgres, gzip, encrypt with age, upload to R2, prune backups older than 30 days.
# Fails loudly on any error. Secrets come from the environment; none are stored here.
set -euo pipefail

need() {
  local name="$1"
  if [[ -z "${!name:-}" ]]; then
    echo "Secret manquant : ${name}" >&2
    exit 1
  fi
}

need SUPABASE_DB_URL
need R2_ACCESS_KEY_ID
need R2_SECRET_ACCESS_KEY
need R2_ENDPOINT
need BACKUP_AGE_PUBLIC_KEY

BUCKET="${R2_BUCKET:-ringlink-galeries}"
DAY="$(TZ=Europe/Paris date +%F)"
WORKDIR="$(mktemp -d)"
PLAIN="${WORKDIR}/${DAY}.sql.gz"
CIPHER="${WORKDIR}/${DAY}.sql.gz.age"
OBJECT="backups/db/${DAY}.sql.gz.age"

cleanup() { rm -rf "$WORKDIR"; }
trap cleanup EXIT

echo "Dump ${DAY}…"
pg_dump --no-owner --format=plain "$SUPABASE_DB_URL" | gzip -9 > "$PLAIN"
if [[ ! -s "$PLAIN" ]]; then
  echo "Le dump est vide." >&2
  exit 1
fi

echo "Chiffrement age…"
age -r "$BACKUP_AGE_PUBLIC_KEY" -o "$CIPHER" "$PLAIN"
if [[ ! -s "$CIPHER" ]]; then
  echo "Le fichier chiffré est vide." >&2
  exit 1
fi

export AWS_ACCESS_KEY_ID="$R2_ACCESS_KEY_ID"
export AWS_SECRET_ACCESS_KEY="$R2_SECRET_ACCESS_KEY"
export AWS_DEFAULT_REGION="${R2_REGION:-auto}"

echo "Envoi vers s3://${BUCKET}/${OBJECT}"
aws s3 cp "$CIPHER" "s3://${BUCKET}/${OBJECT}" --endpoint-url "$R2_ENDPOINT"

echo "Rétention 30 jours…"
CUTOFF="$(TZ=Europe/Paris date -d '30 days ago' +%F)"
aws s3api list-objects-v2 --bucket "$BUCKET" --prefix "backups/db/" --endpoint-url "$R2_ENDPOINT" \
  --query 'Contents[].Key' --output text | tr '\t' '\n' | while read -r key; do
  [[ -z "$key" || "$key" == "None" ]] && continue
  base="$(basename "$key")"
  file_day="${base%%.sql.gz.age}"
  if [[ "$file_day" < "$CUTOFF" ]]; then
    echo "Suppression ${key}"
    aws s3 rm "s3://${BUCKET}/${key}" --endpoint-url "$R2_ENDPOINT"
  fi
done

echo "Sauvegarde ${OBJECT} terminée."
