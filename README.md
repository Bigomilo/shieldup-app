# Shieldup Contenu

Appli mobile (web app) pour planifier, valider et publier les contenus Shieldup.

- **Aujourd'hui** : ce qu'il y a à poster, ce qui part tout seul, ce qu'il reste à valider.
- **Planning** : média planning de la semaine (reels, TikTok, stories) et vue jour.
- **Sons** : sons tendance de la semaine avec lien direct vers TikTok.
- **Montage** : les vidéos montées, prêtes à publier.

Les reels et stories Instagram validés partent automatiquement à l'heure prévue
(`scripts/publish.mjs`, lancé toutes les 15 minutes par GitHub Actions).
Les TikTok se postent depuis l'appli : la vidéo s'ouvre dans le menu de partage, la légende est copiée.

## Installation sur le téléphone

1. Ouvrir https://bigomilo.github.io/shieldup-app dans Safari.
2. Partager → « Sur l'écran d'accueil ».

## Données

- `data/plan.json` : les publications (statuts : `a_valider`, `programme`, `a_poster`, `publie`, `erreur`, `refuse`).
- `data/sons.json` : les sons de la semaine.
- `media/` : vidéos et images à publier. `thumbs/` : vignettes.

## Secrets GitHub (Settings → Secrets and variables → Actions)

- `IG_USER_ID` : identifiant du compte Instagram professionnel.
- `IG_ACCESS_TOKEN` : clé d'accès longue durée (60 jours). Ne jamais la mettre dans un fichier du dépôt.
