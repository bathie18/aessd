"""AESSD - API de la plateforme (FastAPI + PostGIS)

Compte    POST /api/auth/inscription, /api/auth/connexion
Contenus  GET/POST /api/{collection}, PATCH/DELETE /api/{collection}/{id}
          ?portee=gestion : tout ce que le profil administre ; ?portee=miens : ses propres éléments
Fichiers  POST /api/fichiers (images ré-encodées, donc sans position GPS ; vidéos MP4, MOV ou WebM)

Tous les droits sont vérifiés ici. Le profil et le statut sont relus en base à chaque requête :
une suspension prend effet immédiatement.
"""
import io, os, secrets, time, uuid
from collections import defaultdict, deque
from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone
from pathlib import Path

import bcrypt, jwt
from fastapi import Body, Depends, FastAPI, File, HTTPException, Request, UploadFile
from fastapi.concurrency import run_in_threadpool
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from fastapi.staticfiles import StaticFiles
from PIL import Image, ImageOps
from psycopg import errors, sql
from psycopg.rows import dict_row
from psycopg.types.json import Jsonb
from psycopg_pool import AsyncConnectionPool

DSN = os.environ.get("DATABASE_URL", "postgresql://aessd:aessd@localhost:5432/aessd")
SECRET = os.environ.get("JWT_SECRET") or secrets.token_hex(32)
MEDIA = Path(os.environ.get("MEDIA_DIR", "./media")); MEDIA.mkdir(parents=True, exist_ok=True)
VIDEO_MAX, IMAGE_MAX = 200 * 2**20, 15 * 2**20
Image.MAX_IMAGE_PIXELS = 60_000_000

DROITS = {"MEMBRE": set(), "REDACTEUR": {"contenus"}, "BUREAU": {"contenus", "moderer", "membres"}, "ADMIN": {"contenus", "moderer", "membres", "admin"}}
IDENTITE = ["prenom", "nom", "email", "telephone", "statut_membre", "etablissement", "niveau", "formation", "domaine", "annee_arrivee", "boursier", "adresse", "quartier", "lat", "lon", "ville_senegal", "region_senegal"]
LIBRES = ["partage", "parrain", "aide", "bio"]          # modifiables par le membre sans validation
MEMBRE = ["id", *IDENTITE, *LIBRES, "profil", "statut_compte", "exemple", "cree_le"]
# collection : (droit d'administration, champs modifiables)
COLL = {
    "projets": ("contenus", ["titre", "statut", "theme", "icone", "date_debut", "resume", "description", "besoins"]),
    "evenements": ("contenus", ["titre", "type", "debut", "fin", "date_seule", "date_libelle", "lieu", "lat", "lon", "description", "affiche", "inscription", "album_id"]),
    "albums": ("contenus", ["titre", "date", "description", "visibilite"]),
    "medias": ("contenus", ["album_id", "type", "url", "vignette", "legende"]),
    "portraits": ("contenus", ["nom", "role", "domaine", "accroche", "texte", "photo", "affiche", "video"]),
    "fiches": ("moderer", ["titre", "situation", "icone", "ordre", "resume", "ou", "quand", "cout", "pieces", "conseils", "lien", "lien_libelle", "source", "verifie_le"]),
    "lieux": ("contenus", ["categorie", "nom", "adresse", "lat", "lon"]),
    "annonces": ("moderer", ["type", "rubrique", "titre", "description", "prix", "etat", "quartier", "nom", "telephone", "whatsapp", "photos"]),
    "offres": ("moderer", ["type", "titre", "employeur", "lieu", "rythme", "remuneration", "description", "date_limite", "contact", "lien"]),
    "demandes": ("moderer", ["type", "objet", "nom", "email", "telephone", "message"]),
    "modifications": ("membres", ["champs"]), "membres": ("membres", IDENTITE + LIBRES), "journal": ("admin", []),
}
MODERES = ("annonces", "offres")

pool = AsyncConnectionPool(DSN, open=False, kwargs={"row_factory": dict_row, "options": "-c search_path=aessd,public"})


@asynccontextmanager
async def lifespan(_):
    await pool.open()
    yield
    await pool.close()


app = FastAPI(title="API AESSD", version="1.0", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=[o.strip() for o in os.environ.get("CORS_ORIGINS", "http://localhost:8080").split(",")], allow_methods=["GET", "POST", "PATCH", "DELETE"], allow_headers=["Authorization", "Content-Type"])
app.mount("/media", StaticFiles(directory=MEDIA), name="media")


async def q(requete, params=()):
    try:
        async with pool.connection() as cn:
            cur = await cn.execute(requete, params)
            return await cur.fetchall() if cur.description else []
    except errors.UniqueViolation:
        raise HTTPException(409, "Un compte existe déjà avec cette adresse e-mail.")
    except (errors.IntegrityError, errors.DataError) as e:
        champ = e.diag.column_name or e.diag.constraint_name or ""
        raise HTTPException(422, f"Valeur non autorisée {'(' + champ + ') ' if champ else ''}: vérifiez le formulaire.")


async def une(requete, params=()):
    r = await q(requete, params)
    return r[0] if r else None


def preparer(donnees, champs):
    d = {k: v for k, v in donnees.items() if k in champs}
    for k, v in d.items():
        if isinstance(v, (dict, list)): d[k] = Jsonb(v)
        elif isinstance(v, str):
            if len(v) > 5000: raise HTTPException(422, "Un texte est trop long.")
            d[k] = v.strip() or None
    return d


async def inserer(table, d):
    return await une(sql.SQL("INSERT INTO {} ({}) VALUES ({}) RETURNING id").format(sql.Identifier(table), sql.SQL(",").join(map(sql.Identifier, d)), sql.SQL(",").join(sql.Placeholder() * len(d))), list(d.values()))


async def modifier(table, id_, d):
    if not d: raise HTTPException(422, "Aucune modification.")
    r = await une(sql.SQL("UPDATE {} SET {} WHERE id = %s RETURNING id").format(sql.Identifier(table), sql.SQL(",").join(sql.SQL("{} = %s").format(sql.Identifier(k)) for k in d)), [*d.values(), id_])
    if not r: raise HTTPException(404, "Élément introuvable.")


async def noter(u, action, objet):
    await q("INSERT INTO journal (auteur, action, objet) VALUES (%s,%s,%s)", (f"{u['prenom']} {u['nom']}" if u else "Visiteur", action, objet))


# ------------------------------------------------------------ limites de fréquence (par adresse IP)
passages = defaultdict(deque)


def limiter(req: Request, cle, nb, secondes):
    f, t = passages[(cle, req.client.host if req.client else "")], time.monotonic()
    while f and t - f[0] > secondes: f.popleft()
    if len(f) >= nb: raise HTTPException(429, "Trop d'envois. Réessayez dans quelques minutes.")
    f.append(t)


# ------------------------------------------------------------ comptes
bearer = HTTPBearer(auto_error=False)


async def visiteur(c: HTTPAuthorizationCredentials | None = Depends(bearer)):
    if not c: return None
    try: j = jwt.decode(c.credentials, SECRET, algorithms=["HS256"])
    except jwt.PyJWTError: raise HTTPException(401, "Session expirée. Reconnectez-vous.")
    u = await une("SELECT id, prenom, nom, profil, statut_compte FROM membres WHERE id = %s", (j["sub"],))
    if not u or u["statut_compte"] in ("SUSPENDU", "REFUSE"): raise HTTPException(401, "Ce compte n'est plus actif.")
    return u


async def connecte(u=Depends(visiteur)):
    if not u: raise HTTPException(401, "Connexion requise.")
    return u


valide = lambda u: bool(u) and u["statut_compte"] == "VALIDE"
peut = lambda u, d: valide(u) and d in DROITS[u["profil"]]


def exiger(u, d):
    if not peut(u, d): raise HTTPException(403, "Votre profil ne permet pas cette action.")


def hacher(m): return bcrypt.hashpw(m.encode()[:72], bcrypt.gensalt()).decode()
FAUX = hacher(secrets.token_hex(8))


@app.post("/api/auth/inscription", status_code=201)
async def inscription(req: Request, m: dict = Body(...)):
    limiter(req, "inscription", 5, 3600)
    mdp, email = str(m.get("mot_de_passe") or ""), str(m.get("email") or "").strip()
    if len(mdp) < 10: raise HTTPException(422, "Le mot de passe doit compter au moins 10 caractères.")
    if "@" not in email or "." not in email.split("@")[-1]: raise HTTPException(422, "L'adresse e-mail est incomplète.")
    d = preparer(m, IDENTITE + LIBRES)
    if isinstance(m.get("partage"), dict): d["partage"] = Jsonb({k: m["partage"].get(k) is True for k in ("annuaire", "carte", "contact", "bourse", "senegal")})
    d |= {"mdp_hash": await run_in_threadpool(hacher, mdp), "accord_le": datetime.now(timezone.utc)}
    for k in ("prenom", "nom", "statut_membre"):
        if not d.get(k): raise HTTPException(422, "Renseignez votre prénom, votre nom et votre statut.")
    await inserer("membres", d); await noter(None, "inscription", f"{m['prenom']} {m['nom']}")
    return {"statut": "EN_ATTENTE"}


@app.post("/api/auth/connexion")
async def connexion(req: Request, m: dict = Body(...)):
    limiter(req, "connexion", 20, 600)
    u = await une("SELECT * FROM membres WHERE lower(email) = lower(%s)", (str(m.get("email") or "").strip(),))
    ok = await run_in_threadpool(bcrypt.checkpw, str(m.get("mot_de_passe") or "").encode()[:72], ((u and u["mdp_hash"]) or FAUX).encode())
    if u and u["bloque_jusqu"] and u["bloque_jusqu"] > datetime.now(timezone.utc): raise HTTPException(429, "Compte bloqué 15 minutes après plusieurs échecs.")
    if not u or not ok:
        if u: await q("UPDATE membres SET echecs = CASE WHEN echecs >= 4 THEN 0 ELSE echecs + 1 END, bloque_jusqu = CASE WHEN echecs >= 4 THEN now() + interval '15 minutes' END WHERE id = %s", (u["id"],))
        raise HTTPException(401, "E-mail ou mot de passe incorrect.")
    if u["statut_compte"] in ("SUSPENDU", "REFUSE"): raise HTTPException(403, "Ce compte n'est pas actif. Contactez le bureau.")
    await q("UPDATE membres SET echecs = 0, bloque_jusqu = NULL WHERE id = %s", (u["id"],))
    jeton = jwt.encode({"sub": u["id"], "exp": datetime.now(timezone.utc) + timedelta(hours=12)}, SECRET, algorithm="HS256")
    return {"id": u["id"], "membre_id": u["id"], "nom": f"{u['prenom']} {u['nom']}", "profil": u["profil"], "statut": u["statut_compte"], "jeton": jeton}


# ------------------------------------------------------------ fichiers
@app.post("/api/fichiers", status_code=201)
async def fichier(req: Request, fichier: UploadFile = File(...), u=Depends(connecte)):
    if not valide(u): raise HTTPException(403, "Votre compte doit être validé.")
    limiter(req, "fichiers", 300, 3600)
    tete, nom = await fichier.read(16), uuid.uuid4().hex; await fichier.seek(0)
    ext = "mp4" if tete[4:8] == b"ftyp" and tete[8:12] not in (b"heic", b"avif", b"mif1") else "webm" if tete[:4] == b"\x1aE\xdf\xa3" else None
    if ext:
        exiger(u, "contenus"); n = 0; cible = MEDIA / f"{nom}.{ext}"
        with cible.open("wb") as f:
            while b := await fichier.read(2**20):
                n += len(b)
                if n > VIDEO_MAX: f.close(); cible.unlink(); raise HTTPException(413, "Vidéo trop lourde (200 Mo au maximum).")
                await run_in_threadpool(f.write, b)
        return {"url": f"/media/{cible.name}", "vignette": None}
    b = await fichier.read(IMAGE_MAX + 1)
    if len(b) > IMAGE_MAX: raise HTTPException(413, "Image trop lourde (15 Mo au maximum).")
    def traiter():
        i = ImageOps.exif_transpose(Image.open(io.BytesIO(b))).convert("RGB")   # ré-encodage : métadonnées supprimées
        i.thumbnail((1800, 1800)); i.save(MEDIA / f"{nom}.jpg", quality=84); i.thumbnail((480, 480)); i.save(MEDIA / f"v-{nom}.jpg", quality=78)
    try: await run_in_threadpool(traiter)
    except Exception: raise HTTPException(422, "Image illisible. Utilisez un fichier JPG, PNG ou WebP.")
    return {"url": f"/media/{nom}.jpg", "vignette": f"/media/v-{nom}.jpg"}


# ------------------------------------------------------------ collections
def coll(c):
    if c not in COLL: raise HTTPException(404, "Rubrique inconnue.")
    return COLL[c]


@app.get("/api/sante")
async def sante(): return {"ok": bool(await une("SELECT 1 AS un"))}


@app.get("/api/{c}")
async def lister(c: str, portee: str = "", u=Depends(visiteur)):
    droit, champs = coll(c)
    col = sql.SQL(",").join(map(sql.Identifier, MEMBRE)) if c == "membres" else sql.SQL("*") if c != "lieux" else sql.SQL("id,categorie,nom,adresse,lat,lon")
    t = sql.Identifier(c); base = sql.SQL("SELECT {} FROM {} ").format(col, t); ordre = sql.SQL("") if c == "lieux" else sql.SQL(" ORDER BY cree_le DESC")
    if portee == "gestion":
        exiger(u, droit); return await q(base + ordre + sql.SQL(" LIMIT 200" if c == "journal" else ""))
    if portee == "miens":
        if not u: raise HTTPException(401, "Connexion requise.")
        cle = {"membres": "id", "modifications": "membre_id", "annonces": "auteur", "offres": "auteur", "demandes": "auteur"}.get(c)
        return await q(base + sql.SQL("WHERE {} = %s").format(sql.Identifier(cle)) + ordre, (u["id"],)) if cle else []
    if c == "membres": return await q("SELECT * FROM annuaire ORDER BY nom") if valide(u) else []
    if c in ("demandes", "modifications", "journal"): raise HTTPException(403, "Accès réservé au bureau.")
    if c in MODERES:
        return await q(sql.SQL("SELECT id, exemple, cree_le, {} FROM {} WHERE statut = 'PUBLIEE' AND (exemple OR cree_le > now() - interval '60 days') ORDER BY cree_le DESC").format(sql.SQL(",").join(map(sql.Identifier, champs)), t))
    if c == "albums" and not valide(u): return await q("SELECT * FROM albums WHERE visibilite = 'PUBLIC' ORDER BY date DESC")
    if c == "medias" and not valide(u): return await q("SELECT m.* FROM medias m JOIN albums a ON a.id = m.album_id WHERE a.visibilite = 'PUBLIC' ORDER BY m.cree_le DESC")
    return await q(base + ordre)


@app.post("/api/{c}", status_code=201)
async def creer(c: str, req: Request, o: dict = Body(...), u=Depends(visiteur)):
    droit, champs = coll(c); d = preparer(o, champs)
    if c == "demandes": limiter(req, c, 8, 3600); d["auteur"] = u["id"] if u else None
    elif c == "modifications":
        if not u: raise HTTPException(401, "Connexion requise.")
        ch = {k: v for k, v in (o.get("champs") or {}).items() if k in IDENTITE}
        if not ch: raise HTTPException(422, "Aucun changement à envoyer.")
        d = {"champs": Jsonb(ch), "membre_id": u["id"], "nom": f"{u['prenom']} {u['nom']}"}
    elif c in MODERES:
        if not valide(u): raise HTTPException(403, "Connectez-vous avec un compte validé pour publier.")
        limiter(req, c, 20, 3600); d |= {"auteur": u["id"], "statut": "PUBLIEE" if peut(u, droit) else "EN_ATTENTE"}
    elif c in ("membres", "journal"): raise HTTPException(405, "Action impossible.")
    else: exiger(u, droit)
    for k in ("inscription",):
        if k in d and d[k] is None: d[k] = False
    r = await inserer(c, d); await noter(u, "création", f"{c} : {o.get('titre') or o.get('nom') or o.get('objet') or r['id']}"); return r


@app.patch("/api/{c}/{id_}")
async def mettre_a_jour(c: str, id_: str, o: dict = Body(...), u=Depends(connecte)):
    droit, champs = coll(c)
    if c == "journal": raise HTTPException(405, "Action impossible.")
    if c == "membres":
        if peut(u, "membres"):
            m = await une("SELECT profil FROM membres WHERE id = %s", (id_,))
            if not m: raise HTTPException(404, "Membre introuvable.")
            if (m["profil"] != "MEMBRE" and id_ != u["id"]) or "profil" in o: exiger(u, "admin")   # seul un administrateur touche aux accès de l'équipe
            if id_ == u["id"] and ({"profil", "statut_compte"} & set(o)): raise HTTPException(422, "Vous ne pouvez pas modifier vos propres accès. Demandez à un autre administrateur.")
            d = preparer(o, champs + ["profil", "statut_compte"])
        elif id_ == u["id"]: d = preparer(o, LIBRES)
        else: raise HTTPException(403, "Votre profil ne permet pas cette action.")
        for k in ("parrain",):
            if k in d and d[k] is None: d[k] = False
    elif c == "modifications":
        exiger(u, droit); st = o.get("statut")
        if st not in ("ACCEPTEE", "REFUSEE"): raise HTTPException(422, "Décision inconnue.")
        r = await une("UPDATE modifications SET statut = %s WHERE id = %s AND statut = 'EN_ATTENTE' RETURNING membre_id, champs", (st, id_))
        if not r: raise HTTPException(409, "Cette demande est déjà traitée.")
        if st == "ACCEPTEE":
            try: await modifier("membres", r["membre_id"], preparer(r["champs"], IDENTITE))
            except HTTPException: await q("UPDATE modifications SET statut = 'EN_ATTENTE' WHERE id = %s", (id_,)); raise
        await noter(u, "mise à jour", f"{c} : {id_} → {st}"); return {"ok": True}
    elif peut(u, droit): d = preparer(o, champs + (["statut", "motif"] if c in MODERES else ["statut", "reponse"] if c == "demandes" else []))
    elif c in MODERES and o.get("statut") == "RETIREE" and await une(sql.SQL("SELECT 1 FROM {} WHERE id = %s AND auteur = %s").format(sql.Identifier(c)), (id_, u["id"])): d = {"statut": "RETIREE"}
    else: raise HTTPException(403, "Votre profil ne permet pas cette action.")
    await modifier(c, id_, d)
    await noter(u, "mise à jour", f"{c} : {id_}" + (f" → {o.get('statut') or o.get('statut_compte')}" if o.get("statut") or o.get("statut_compte") else "")); return {"ok": True}


@app.delete("/api/{c}/{id_}")
async def supprimer(c: str, id_: str, u=Depends(connecte)):
    droit, _ = coll(c); exiger(u, "admin" if c == "membres" else droit)
    if c == "journal" or (c == "membres" and id_ == u["id"]): raise HTTPException(405, "Action impossible.")
    f = []
    if c == "medias": f = await q("SELECT url, vignette FROM medias WHERE id = %s", (id_,))
    if c == "albums": f = await q("SELECT url, vignette FROM medias WHERE album_id = %s", (id_,))
    if not await une(sql.SQL("DELETE FROM {} WHERE id = %s RETURNING id").format(sql.Identifier(c)), (id_,)): raise HTTPException(404, "Élément introuvable.")
    for x in f:
        for v in (x["url"], x["vignette"]):
            if v and v.startswith("/media/"): (MEDIA / Path(v).name).unlink(missing_ok=True)
    await noter(u, "suppression", f"{c} : {id_}"); return {"ok": True}
