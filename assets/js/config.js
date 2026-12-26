/* Configuration de la plateforme.
 * Pour adapter le site à une autre association : modifiez ce fichier, les couleurs en tête
 * de assets/css/aessd.css, les logos de assets/img et les contenus de data/. Voir docs/adapter.md.
 *
 * API_URL vide   : démonstration. Contenus lus dans data/, actions gardées dans le navigateur.
 * API_URL rempli : comptes réels et données partagées, servis par l'API (voir docker-compose.yml).
 */
window.AESSD_CONFIG = {
  API_URL: "",
  SIGLE: "AESSD",
  NOM: "Association des Étudiants et Stagiaires Sénégalais de Dijon",
  DEPUIS: "2018",
  VILLE: "Dijon",
  CENTRE: [47.3215, 5.0415],
  ZOOM: 13,
  EMPRISE_OSM: [47.27, 4.97, 47.38, 5.13],
  FACEBOOK: "https://www.facebook.com/profile.php?id=100076316022976",
  CONTACT_EMAIL: "",
  GEOCODAGE: "https://data.geopf.fr/geocodage/search"
};
