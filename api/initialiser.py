"""Charge les contenus de data/ et crée le premier administrateur.
  python initialiser.py            contenus réels seulement (recommandé)
  python initialiser.py --exemples ajoute les membres, annonces et offres fictifs
Variables : DATABASE_URL, ADMIN_EMAIL, ADMIN_PASSWORD, DATA_DIR. Peut être relancé sans créer de doublon."""
import json, os, sys
from pathlib import Path
import bcrypt, psycopg
from psycopg import sql
from psycopg.types.json import Jsonb

data, ex = Path(os.environ.get("DATA_DIR", "../data")), "--exemples" in sys.argv
with psycopg.connect(os.environ["DATABASE_URL"], options="-c search_path=aessd,public") as cn:
    for t in ["albums", "medias", "projets", "evenements", "portraits", "fiches", "lieux", "membres", "modifications", "annonces", "offres", "demandes"]:
        col = {r[0] for r in cn.execute("SELECT column_name FROM information_schema.columns WHERE table_schema='aessd' AND table_name=%s AND is_generated='NEVER'", (t,))}
        n = 0
        for o in json.loads((data / f"{t}.json").read_text()):
            if o.get("exemple") and not ex: continue
            d = {k: Jsonb(v) if isinstance(v, (dict, list)) else (v if v != "" else None) for k, v in o.items() if k in col}
            n += cn.execute(sql.SQL("INSERT INTO {} ({}) VALUES ({}) ON CONFLICT DO NOTHING").format(sql.Identifier(t), sql.SQL(",").join(map(sql.Identifier, d)), sql.SQL(",").join(sql.Placeholder() * len(d))), list(d.values())).rowcount
        print(f"{t} : {n} ajouté(s)")
    if not cn.execute("SELECT 1 FROM membres WHERE profil='ADMIN'").fetchone():
        mdp = os.environ["ADMIN_PASSWORD"]
        if len(mdp) < 12: sys.exit("ADMIN_PASSWORD : 12 caractères au minimum.")
        cn.execute("INSERT INTO membres (prenom,nom,email,mdp_hash,statut_membre,profil,statut_compte) VALUES ('Administrateur','AESSD',%s,%s,'RESIDENT','ADMIN','VALIDE')", (os.environ["ADMIN_EMAIL"], bcrypt.hashpw(mdp.encode()[:72], bcrypt.gensalt()).decode()))
        print("Administrateur créé.")
