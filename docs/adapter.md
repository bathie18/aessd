# Adapter la plateforme à une autre association

1. **Identité** : `assets/js/config.js` (sigle, nom, ville, centre et emprise de la carte, page Facebook).
2. **Couleurs** : les variables en tête de `assets/css/aessd.css`.
3. **Logo** : `assets/img/logo-aessd-64.png`, `-192.png` et `-512.png`.
4. **Contenus** : les fichiers de `data/`. Remplacez surtout `lieux.json` et, dans `fiches.json`, la préfecture, le Crous et le consulat.
5. **Textes propres à l'AESSD** : titres et introductions des pages `.html`, et la carte du bandeau d'accueil, tracée vers Dijon.
6. Relancez `python3 scripts/apercu_local.py` après toute modification de `data/`.
