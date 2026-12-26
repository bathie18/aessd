-- Plateforme AESSD : schéma PostgreSQL / PostGIS (WGS 84, EPSG:4326)
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE SCHEMA IF NOT EXISTS aessd;
SET search_path = aessd, public;

CREATE TABLE membres (
  id            text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  prenom        text NOT NULL CHECK (length(prenom) BETWEEN 1 AND 80),
  nom           text NOT NULL CHECK (length(nom) BETWEEN 1 AND 80),
  email         text NOT NULL,
  mdp_hash      text,
  echecs        int NOT NULL DEFAULT 0,
  bloque_jusqu  timestamptz,
  telephone     text,
  statut_membre text NOT NULL CHECK (statut_membre IN ('ETUDIANT','STAGIAIRE','ANCIEN','RESIDENT')),
  etablissement text, niveau text, formation text, domaine text, annee_arrivee int CHECK (annee_arrivee BETWEEN 1950 AND 2100),
  boursier      boolean,
  adresse       text, quartier text,                       -- adresse : visible du bureau seulement
  lat double precision CHECK (lat BETWEEN -90 AND 90), lon double precision CHECK (lon BETWEEN -180 AND 180),
  geom          geometry(Point,4326) GENERATED ALWAYS AS (CASE WHEN lat IS NOT NULL AND lon IS NOT NULL THEN ST_SetSRID(ST_MakePoint(lon, lat), 4326) END) STORED,
  ville_senegal text, region_senegal text, bio text CHECK (length(bio) <= 400),
  parrain       boolean NOT NULL DEFAULT false,
  aide          jsonb NOT NULL DEFAULT '[]',
  partage       jsonb NOT NULL DEFAULT '{}',               -- ce que le membre accepte de montrer : rien par défaut
  profil        text NOT NULL DEFAULT 'MEMBRE' CHECK (profil IN ('MEMBRE','REDACTEUR','BUREAU','ADMIN')),
  statut_compte text NOT NULL DEFAULT 'EN_ATTENTE' CHECK (statut_compte IN ('EN_ATTENTE','VALIDE','REFUSE','SUSPENDU')),
  accord_le     timestamptz, exemple boolean NOT NULL DEFAULT false, cree_le timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX membres_email ON membres (lower(email));
CREATE INDEX membres_geom ON membres USING gist (geom);

CREATE TABLE modifications (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text, membre_id text NOT NULL REFERENCES membres ON DELETE CASCADE, nom text,
  champs jsonb NOT NULL, statut text NOT NULL DEFAULT 'EN_ATTENTE' CHECK (statut IN ('EN_ATTENTE','ACCEPTEE','REFUSEE')),
  exemple boolean NOT NULL DEFAULT false, cree_le timestamptz NOT NULL DEFAULT now());

CREATE TABLE projets (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text, titre text NOT NULL, statut text NOT NULL CHECK (statut IN ('REALISE','EN_COURS','A_VENIR')),
  theme text, icone text, date_debut date, resume text, description text, besoins text, exemple boolean NOT NULL DEFAULT false, cree_le timestamptz NOT NULL DEFAULT now());
CREATE TABLE albums (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text, titre text NOT NULL, date date NOT NULL, description text,
  visibilite text NOT NULL DEFAULT 'PUBLIC' CHECK (visibilite IN ('PUBLIC','MEMBRES')), cree_le timestamptz NOT NULL DEFAULT now());
CREATE TABLE medias (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text, album_id text NOT NULL REFERENCES albums ON DELETE CASCADE, type text NOT NULL CHECK (type IN ('PHOTO','VIDEO','LIEN')),
  url text NOT NULL, vignette text, legende text, cree_le timestamptz NOT NULL DEFAULT now());
CREATE TABLE evenements (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text, titre text NOT NULL, type text, debut timestamp NOT NULL, fin timestamp, date_seule boolean, date_libelle text,
  lieu text, lat double precision, lon double precision, description text, affiche text, inscription boolean NOT NULL DEFAULT false,
  album_id text REFERENCES albums ON DELETE SET NULL, exemple boolean NOT NULL DEFAULT false, cree_le timestamptz NOT NULL DEFAULT now());
CREATE TABLE portraits (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text, nom text NOT NULL, role text, domaine text, accroche text, texte text, photo text, affiche text, video text, cree_le timestamptz NOT NULL DEFAULT now());
CREATE TABLE fiches (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text, titre text NOT NULL, situation text NOT NULL, icone text, ordre int, resume text, ou text, quand text, cout text,
  pieces jsonb NOT NULL DEFAULT '[]', conseils text, lien text, lien_libelle text, source text, verifie_le date, cree_le timestamptz NOT NULL DEFAULT now());
CREATE TABLE annonces (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text, auteur text REFERENCES membres ON DELETE CASCADE, type text NOT NULL CHECK (type IN ('VENTE','DON','SERVICE','RECHERCHE')),
  rubrique text NOT NULL, titre text NOT NULL CHECK (length(titre) <= 90), description text NOT NULL CHECK (length(description) <= 1500), prix numeric CHECK (prix >= 0), etat text, quartier text,
  nom text, telephone text, whatsapp boolean, photos jsonb NOT NULL DEFAULT '[]' CHECK (jsonb_array_length(photos) <= 4),
  statut text NOT NULL DEFAULT 'EN_ATTENTE' CHECK (statut IN ('EN_ATTENTE','PUBLIEE','REFUSEE','RETIREE')), motif text, exemple boolean NOT NULL DEFAULT false, cree_le timestamptz NOT NULL DEFAULT now());
CREATE TABLE offres (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text, auteur text REFERENCES membres ON DELETE CASCADE, type text NOT NULL CHECK (type IN ('JOB','STAGE','ALTERNANCE','EMPLOI','BENEVOLAT')),
  titre text NOT NULL, employeur text, lieu text, rythme text, remuneration text, description text, date_limite date, contact text, lien text CHECK (lien IS NULL OR lien = '' OR lien ~* '^https?://'),
  statut text NOT NULL DEFAULT 'EN_ATTENTE' CHECK (statut IN ('EN_ATTENTE','PUBLIEE','REFUSEE','RETIREE')), motif text, exemple boolean NOT NULL DEFAULT false, cree_le timestamptz NOT NULL DEFAULT now());
CREATE TABLE demandes (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text, auteur text REFERENCES membres ON DELETE CASCADE, type text NOT NULL CHECK (type IN ('PROGRAMME','PARTENARIAT','DON','CONTACT','PORTRAIT')),
  objet text NOT NULL, nom text NOT NULL, email text NOT NULL, telephone text, message text CHECK (length(message) <= 2000),
  statut text NOT NULL DEFAULT 'RECUE' CHECK (statut IN ('RECUE','TRAITEE')), reponse text, exemple boolean NOT NULL DEFAULT false, cree_le timestamptz NOT NULL DEFAULT now());
CREATE TABLE lieux (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text, categorie text NOT NULL, nom text NOT NULL, adresse text, lat double precision NOT NULL, lon double precision NOT NULL,
  geom geometry(Point,4326) GENERATED ALWAYS AS (ST_SetSRID(ST_MakePoint(lon, lat), 4326)) STORED);
CREATE INDEX lieux_geom ON lieux USING gist (geom);
CREATE TABLE journal (id bigserial PRIMARY KEY, auteur text, action text NOT NULL, objet text, cree_le timestamptz NOT NULL DEFAULT now());

-- Annuaire : ce qu'un membre voit des autres. Position arrondie sur une grille de 0,003° (environ 300 m).
CREATE VIEW annuaire AS
SELECT id, prenom, nom, statut_membre, niveau, formation, domaine, etablissement, annee_arrivee, bio, aide, parrain, exemple,
  CASE WHEN (partage->>'carte')::boolean THEN quartier END AS quartier,
  CASE WHEN (partage->>'carte')::boolean THEN round(lat / 0.003) * 0.003 END AS lat,
  CASE WHEN (partage->>'carte')::boolean THEN round(lon / 0.003) * 0.003 END AS lon,
  CASE WHEN (partage->>'bourse')::boolean THEN boursier END AS boursier,
  CASE WHEN (partage->>'senegal')::boolean THEN ville_senegal END AS ville_senegal,
  CASE WHEN (partage->>'senegal')::boolean THEN region_senegal END AS region_senegal,
  CASE WHEN (partage->>'contact')::boolean THEN email END AS email,
  CASE WHEN (partage->>'contact')::boolean THEN telephone END AS telephone
FROM membres WHERE statut_compte = 'VALIDE' AND (partage->>'annuaire')::boolean;

-- Statistiques par secteur, au moins 5 membres : exploitables dans QGIS sans donnée personnelle
CREATE VIEW stats_secteurs AS
SELECT quartier, count(*) AS nb_membres, ST_Centroid(ST_Collect(ST_SnapToGrid(geom, 0.003))) AS geom
FROM membres WHERE statut_compte = 'VALIDE' AND quartier IS NOT NULL AND geom IS NOT NULL GROUP BY quartier HAVING count(*) >= 5;
