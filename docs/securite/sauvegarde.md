# Sauvegarde quotidienne de la base

La base de production (`vow-mvp`, `hwrcmkvfuytviixqibzo`) est dumpée chaque jour à 03:00 Europe/Paris, compressée, chiffrée avec [age](https://github.com/FiloSottile/age), puis déposée dans le bucket R2 `ringlink-galeries` sous :

```
backups/db/YYYY-MM-DD.sql.gz.age
```

Les objets de plus de 30 jours sous `backups/db/` sont supprimés par le même workflow. Un échec (secret manquant, dump vide, chiffrement, envoi ou purge) fait échouer le job GitHub Actions.

Le workflow n'applique aucune migration et ne déploie pas l'application.

## Secrets GitHub à créer

Noms uniquement. Ne pas coller les valeurs dans le dépôt.

| Secret | Rôle |
| --- | --- |
| `SUPABASE_DB_URL` | URI Postgres de production, rôle capable de `pg_dump` (connexion directe, pas le pooler transactionnel). |
| `R2_ACCESS_KEY_ID` | Clé d'accès R2 autorisée à écrire et lister `backups/db/`. |
| `R2_SECRET_ACCESS_KEY` | Secret de cette clé R2. |
| `R2_ENDPOINT` | Endpoint S3 du compte, par exemple `https://<account>.eu.r2.cloudflarestorage.com`. |
| `BACKUP_AGE_PUBLIC_KEY` | Clé publique age (`age1…`) utilisée pour chiffrer. La clé privée reste hors GitHub. |
| `R2_BUCKET` | Optionnel. Défaut : `ringlink-galeries`. |

Générer la paire age hors ligne :

```bash
age-keygen -o ringlink-backup.agekey
```

Mettre uniquement la ligne `public key: age1…` dans `BACKUP_AGE_PUBLIC_KEY`. Conserver `ringlink-backup.agekey` hors du dépôt et hors GitHub.

`CRON_SECRET` n'est pas un secret de sauvegarde. Il doit être défini sur Vercel pour que les crons applicatifs acceptent les appels.

## Restauration

1. Télécharger l'objet du jour voulu depuis R2 (`backups/db/YYYY-MM-DD.sql.gz.age`).
2. Déchiffrer avec la clé privée age :

```bash
age -d -i ringlink-backup.agekey -o backup.sql.gz YYYY-MM-DD.sql.gz.age
gunzip backup.sql.gz
```

3. Restaurer vers une base **vide** de recette, jamais par-dessus la production sans décision explicite :

```bash
psql "$RESTORE_DB_URL" -v ON_ERROR_STOP=1 -f backup.sql
```

4. Vérifier quelques comptes jetables, puis seulement ensuite envisager une bascule.

Un dump contient les données Auth et Storage metadata. Les fichiers R2 (galeries) ne sont pas dans ce dump : le bucket `ringlink-galeries` doit être sauvegardé à part si une restauration complète des photos est exigée.
