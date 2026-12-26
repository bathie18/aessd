"""Rassemble dans assets/js/icones.js les seules icônes Lucide utilisées par le site.
Usage : python3 scripts/generer_icones.py chemin/vers/lucide-static/icons"""
import pathlib, re, sys, json
src, rac = pathlib.Path(sys.argv[1]), pathlib.Path(__file__).resolve().parent.parent
txt = "".join(p.read_text() for p in [*rac.glob("*.html"), *(rac / "assets/js").rglob("*.js"), *(rac / "data").glob("*.json")] if p.name != "icones.js")
noms = sorted({n for n in re.findall(r"""["'`]([a-z][a-z0-9-]*)["'`]""", txt) if (src / f"{n}.svg").exists()} - {"type", "text", "list", "link-2"} | {"link"})
ico = {n: re.sub(r"\s*\n\s*", "", re.search(r"<svg.*?>(.*)</svg>", (src / f"{n}.svg").read_text(), re.S).group(1)) for n in noms}
(rac / "assets/js/icones.js").write_text("/* Icônes Lucide (licence ISC), générées par scripts/generer_icones.py */\nwindow.AESSD_ICONES = " + json.dumps(ico, ensure_ascii=False) + ";\n")
print(len(ico), "icônes")
