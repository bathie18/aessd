# AESSD : la plateforme des étudiants et stagiaires sénégalais de Dijon

Site d'information, d'entraide et de gestion des membres. Site statique (HTML, CSS, JavaScript sans dépendance de construction), API FastAPI et base PostgreSQL/PostGIS.

## Les pages

| Page | Contenu |
|---|---|
| Accueil | Événement en vedette, entrées par situation, dernières actualités |
| Projets, Agenda | Réalisé, en cours, en préparation ; rendez-vous, ajout à l'agenda, inscriptions |
| Médiathèque, Parcours | Albums photo et vidéo, portraits |
| Annonces, Emplois | Publication par un compte validé, puis modération. Retrait automatique après 60 jours |
| Démarches | Fiches avec pièces à cocher, calcul de la période de renouvellement du titre de séjour, ateliers, partenariats et dons |
| Carte | Campus, services, patrimoine, hôtels, restaurants, commerces, sport, membres. Compléments en direct depuis OpenStreetMap |
| Membres | Recherche multicritère à droite de la carte |
| Mon espace | Fiche personnelle et administration selon le profil |

## Profils

| Profil | Droits |
|---|---|
| Membre | Annuaire, publications, demandes, sa fiche |
| Rédacteur | + projets, agenda, médiathèque, parcours |
| Bureau | + inscriptions, changements de situation, annonces, offres, demandes, fiches |
| Administrateur | + profils, suppression de fiches, journal |

## Confidentialité

- Rien n'est public : l'annuaire demande un compte validé.
- Chaque membre choisit ce qu'il partage. Par défaut, rien.
- L'adresse exacte n'est visible que du bureau. Sur la carte, la position est arrondie à environ 300 m, par la base elle-même (vue `aessd.annuaire`).
- Les photos envoyées au serveur sont ré-encodées, ce qui retire leurs métadonnées et leur position GPS. Les vidéos ne le sont pas.
- Un fichier de la médiathèque reste accessible à qui possède son adresse exacte, même dans un album réservé aux membres.

## Deux modes

1. **Démonstration** (`API_URL` vide dans `assets/js/config.js`) : contenus de `data/`, actions gardées dans le navigateur du visiteur. **Aucune vraie inscription ne doit être collectée dans ce mode.**
2. **Connecté** : `API_URL` pointe vers l'API. Voir [docs/mise-en-service.md](docs/mise-en-service.md).

## Voir le site

- En ligne : Settings > Pages > Deploy from a branch > `main`, dossier `/ (root)`.
- En local : `python3 -m http.server 8080`, puis http://localhost:8080. Un double-clic sur `index.html` fonctionne aussi ; le fond de carte peut alors manquer.

## Réutiliser pour une autre association

Voir [docs/adapter.md](docs/adapter.md).

Lieux et adresses : Base Adresse Nationale, IGN, OpenStreetMap (ODbL). Icônes Lucide (ISC). Carte Leaflet (BSD-2). Polices Noto (OFL).
