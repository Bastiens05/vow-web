# Charte Ringlink

Slogan : **Du premier devis au dernier slow**.

Les valeurs ci-dessous sont celles de `src/app/globals.css`. Si la charte et le CSS divergent, le CSS a tort : on aligne le fichier, puis on recopie ici.

## Logo

Le signe est le mot RINGLINK avec deux alliances entrelacées (`src/components/brand/logo.tsx` dans l'app, `src/components/ringlink/logo.tsx` sur la landing).

- Anneau gauche : encre `#121417`. Anneau droit : accent `#1F4E79`. Trait 1,35.
- Version claire (défaut) : fond `#F4F5F7`, fichier `public/icon.svg`.
- Version sombre (rare, fond photo ou encart encre) : fond `#121417`, anneau clair `#F4F5F7`, accent inchangé. Fichier `public/icon-ivory.svg`.
- Marge libre : au moins la hauteur du signe, de chaque côté. Pas de fond décoratif, pas d'ombre portée.
- Ne pas recolorer les anneaux, ne pas les séparer, ne pas les mettre en capitales décoratives autres que le wordmark.

## Palette

| Token | Hex | Rôle |
| --- | --- | --- |
| `--vow-bg` | `#F4F5F7` | Fond d'écran |
| `--vow-paper` | `#FFFFFF` | Cartes, champs |
| `--vow-ink` | `#121417` | Texte, bouton principal |
| `--vow-muted` | `#3E4651` | Texte secondaire (graisse 400) |
| `--vow-line` | `rgba(18, 20, 23, 0.10)` | Filet rare |
| `--vow-accent` | `#1F4E79` | Seul accent (anneau, lien marqué) |
| `--vow-accent-soft` | `#E6EEF5` | Fond d'accent très pâle |
| `--vow-ok` | `#1F7A4D` | Succès |
| `--vow-danger` | `#8E2F2A` | Erreur |
| `--vow-danger-bg` | `#F8EBE9` | Fond d'erreur |
| `--vow-mist` | `#EEF0F3` | Surface secondaire |
| `--vow-shadow` | `0 8px 24px rgba(18, 20, 23, 0.06)` | Ombre, ou aucune |

Le texte encre sur le fond et le texte secondaire sur le blanc passent WCAG AA (4,5:1). Le blanc sur l'accent aussi. Pas de thème sombre automatique.

## Typographie

- Texte : Inter, graisse 400, via `next/font` (`--font-inter`).
- Titres : Space Grotesk, graisse 400, via `next/font` (`--font-space`). Capitales espacées seulement pour les petits labels.
- Le wordmark peut rester en 300 s'il est en encre et grand. Jamais de 300 en gris sur blanc.
- Les e-mails utilisent Helvetica / Arial, mêmes couleurs, graisse 400.

## Espacements et rayons

- Unité : `--vow-space` = 8px. Empiler 8, 16, 24, 32.
- Rayon : `--vow-radius` = 12px. Coins légèrement arrondis, pas de pilule.
- Cible tactile : 44px minimum (`min-h-11`).

## Iconographie

Trait 1,5, encre ou accent, pas de remplissage. Composant `LineIcon`.

## Ton

Français, sobre, phrases courtes. Vouvoiement dès qu'on s'adresse à un prestataire. Le couple est « vous » aussi. Pas de point d'exclamation promotionnel. Le slogan ne se décline pas : « Du premier devis au dernier slow ».
