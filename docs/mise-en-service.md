# Mise en service

## 1. Décisions du bureau
- Désigner deux administrateurs au moins et un référent pour les fiches démarches.
- Relire et adopter la page « Vos données », tenir un registre des traitements (obligation RGPD, même pour une petite association).
- Recueillir l'accord écrit des personnes visibles dans les photos et vidéos.
- Valider ou retirer les projets et rendez-vous marqués « Exemple ».

## 2. Serveur
Un petit serveur en Europe suffit (2 Go de mémoire, Docker).

```bash
cp .env.exemple .env        # compléter toutes les valeurs
docker compose up -d
docker compose exec api python initialiser.py     # contenus réels et premier administrateur
```

Placer l'API derrière un serveur HTTPS (Caddy ou Nginx, 210 Mo par envoi au maximum), puis renseigner `API_URL` dans `assets/js/config.js` et l'adresse du site dans `CORS_ORIGINS`.

## 3. Sauvegardes
```bash
docker compose exec -T db pg_dump -U aessd aessd | gzip > aessd-$(date +%F).sql.gz
```
Sauvegarder aussi le volume `media`. Tester une restauration.

## 4. Ce qui n'est pas encore fait
- Mot de passe oublié et confirmation de l'adresse e-mail : il faut un service d'envoi d'e-mails.
- Notifications au bureau lors d'une nouvelle inscription.
- Suppression automatique des comptes inactifs.

## 5. Transfert du dépôt
Sur GitHub : Settings > Transfer ownership, vers le compte de l'association. Réactiver ensuite GitHub Pages et mettre à jour `CORS_ORIGINS`.

## Base et QGIS
Schéma `aessd`, EPSG:4326. Couches utiles : `membres` (données personnelles, bureau seulement), `lieux`, `stats_secteurs` (agrégée, au moins 5 membres par secteur).
