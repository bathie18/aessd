"""Génère data/apercu-local.js, utilisé quand le site est ouvert d'un double-clic, sans serveur.
À relancer après une modification de data/ : python3 scripts/apercu_local.py"""
import json, pathlib
d = pathlib.Path(__file__).resolve().parent.parent / "data"
(d / "apercu-local.js").write_text("window.AESSD_APERCU = " + json.dumps({p.stem: json.loads(p.read_text()) for p in sorted(d.glob("*.json"))}, ensure_ascii=False) + ";\n")
