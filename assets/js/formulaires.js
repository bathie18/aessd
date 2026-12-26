/* AESSD - description des contenus (un seul endroit pour les formulaires publics et l'administration) */
(function () {
  const A = window.A, { esc, icone } = A;
  const O = {
    statut_membre: { ETUDIANT: "Étudiant·e", STAGIAIRE: "Stagiaire", ANCIEN: "Ancien·ne", RESIDENT: "Résident·e à Dijon" },
    niveau: ["Licence 1", "Licence 2", "Licence 3", "BUT 1", "BUT 2", "BUT 3", "BTS 1", "BTS 2", "Master 1", "Master 2", "Ingénieur 1", "Ingénieur 2", "Ingénieur 3", "Doctorat", "Bac + 3", "Bac + 5", "Autre"],
    domaine: ["Agronomie et environnement", "Arts et culture", "Communication", "Droit", "Économie et gestion", "Informatique et numérique", "Ingénierie", "Langues", "Santé", "Sciences", "Sciences humaines", "Sport", "Tourisme et hôtellerie", "Autre"],
    region: ["Dakar", "Diourbel", "Fatick", "Kaffrine", "Kaolack", "Kédougou", "Kolda", "Louga", "Matam", "Saint-Louis", "Sédhiou", "Tambacounda", "Thiès", "Ziguinchor"],
    aide: ["Accueil à l'arrivée", "Logement", "Démarches administratives", "Cours et révisions", "Relecture de CV", "Recherche d'emploi", "Numérique"],
    type_annonce: { VENTE: "À vendre", DON: "À donner", SERVICE: "Service", RECHERCHE: "Recherche" },
    rubrique: { MEUBLES: "Meubles", ELECTROMENAGER: "Électroménager", VETEMENTS: "Vêtements", CHAUSSURES: "Chaussures", LIVRES: "Livres et cours", NUMERIQUE: "Téléphone et informatique", VELO: "Vélo et transport", LOGEMENT: "Logement et colocation", SERVICES: "Services", AUTRE: "Autre" },
    etat: { NEUF: "Neuf", TRES_BON: "Très bon état", BON: "Bon état", USAGE: "Usagé" },
    type_offre: { JOB: "Job étudiant", STAGE: "Stage", ALTERNANCE: "Alternance", EMPLOI: "Emploi", BENEVOLAT: "Bénévolat" },
    statut_projet: { REALISE: "Réalisé", EN_COURS: "En cours", A_VENIR: "En préparation" },
    situation: { ARRIVEE: "J'arrive à Dijon", SEJOUR: "Mon séjour", LOGEMENT: "Logement et aides", APRES: "Après mes études", SENEGAL: "Démarches sénégalaises" }
  };
  const S = {
    projets: { nom: "projet", champs: [["titre", "Titre", "text", { req: 1, plein: 1 }], ["statut", "Statut", "select", { opts: O.statut_projet, req: 1 }], ["theme", "Thème", "text", { aide: "Culture, Entraide, Formation, Emploi…" }], ["date_debut", "Date", "date"], ["resume", "Résumé", "textarea", { req: 1, plein: 1, max: 220 }], ["description", "Description", "textarea", { plein: 1 }], ["besoins", "Ce dont le projet a besoin", "text", { plein: 1 }]] },
    evenements: { nom: "rendez-vous", champs: [["titre", "Titre", "text", { req: 1, plein: 1 }], ["type", "Type", "select", { opts: ["Culture", "Atelier", "Conférence", "Sport", "Réunion", "Solidarité"], req: 1 }], ["lieu", "Lieu", "text", { req: 1 }], ["debut", "Début", "datetime-local", { req: 1 }], ["fin", "Fin", "datetime-local"], ["description", "Description", "textarea", { plein: 1 }], ["inscription", "Ouvrir les inscriptions", "checkbox"], ["album_id", "Album photo lié", "select", { opts: {}, source: "albums" }]] },
    albums: { nom: "album", champs: [["titre", "Titre", "text", { req: 1, plein: 1 }], ["date", "Date", "date", { req: 1 }], ["visibilite", "Visible par", "select", { opts: { PUBLIC: "Tout le monde", MEMBRES: "Les membres connectés" }, req: 1 }], ["description", "Description", "textarea", { plein: 1 }]] },
    portraits: { nom: "parcours", champs: [["nom", "Nom", "text", { req: 1 }], ["role", "Rôle ou poste", "text", { req: 1 }], ["domaine", "Domaine", "text"], ["accroche", "Accroche", "text"], ["texte", "Parcours", "textarea", { req: 1, plein: 1 }], ["photo", "Photo", "photo"]] },
    annonces: { nom: "annonce", champs: [["type", "Type d'annonce", "puces", { opts: O.type_annonce, req: 1, plein: 1 }], ["titre", "Titre", "text", { req: 1, plein: 1, max: 90 }], ["rubrique", "Rubrique", "select", { opts: O.rubrique, req: 1 }], ["prix", "Prix en euros", "number", { si: ["VENTE", "SERVICE", "RECHERCHE"], aide: "Laissez vide si le prix est à discuter." }], ["etat", "État", "select", { opts: O.etat, si: ["VENTE", "DON"] }], ["description", "Description", "textarea", { req: 1, plein: 1, max: 1500 }], ["photos", "Photos (4 au maximum)", "photos", { plein: 1 }], ["quartier", "Quartier", "text", { aide: "Le quartier suffit, n'indiquez pas votre adresse." }], ["nom", "Prénom affiché", "text", { req: 1 }], ["telephone", "Téléphone", "tel", { req: 1 }], ["whatsapp", "Joignable sur WhatsApp", "checkbox"]] },
    offres: { nom: "offre", champs: [["type", "Type d'offre", "puces", { opts: O.type_offre, req: 1, plein: 1 }], ["titre", "Intitulé", "text", { req: 1, plein: 1 }], ["employeur", "Employeur", "text", { req: 1 }], ["lieu", "Lieu", "text", { req: 1 }], ["rythme", "Rythme ou durée", "text"], ["remuneration", "Rémunération", "text", { req: 1 }], ["description", "Description", "textarea", { req: 1, plein: 1 }], ["date_limite", "Date limite", "date"], ["contact", "E-mail ou téléphone de contact", "text"], ["lien", "Lien vers l'offre", "url", { plein: 1 }]] },
    fiches: { nom: "fiche", champs: [["titre", "Titre", "text", { req: 1, plein: 1 }], ["situation", "Situation", "select", { opts: O.situation, req: 1 }], ["verifie_le", "Vérifiée le", "date"], ["resume", "Résumé", "textarea", { req: 1, plein: 1 }], ["ou", "Où s'adresser", "textarea", { req: 1, plein: 1 }], ["quand", "Quand", "text", { plein: 1 }], ["cout", "Coût", "text", { plein: 1 }], ["pieces", "Pièces à fournir (une par ligne)", "lignes", { plein: 1 }], ["conseils", "À savoir", "textarea", { plein: 1 }], ["lien", "Lien officiel", "url"], ["lien_libelle", "Texte du lien", "text"], ["source", "Source", "url", { plein: 1 }]] },
    identite: { champs: [["prenom", "Prénom", "text", { req: 1, auto: "given-name" }], ["nom", "Nom", "text", { req: 1, auto: "family-name" }], ["email", "E-mail", "email", { req: 1, auto: "email" }], ["telephone", "Téléphone", "tel", { auto: "tel" }], ["statut_membre", "Vous êtes", "puces", { opts: O.statut_membre, req: 1, plein: 1 }]] },
    etudes: { champs: [["etablissement", "Établissement ou organisme", "text"], ["niveau", "Niveau d'études", "select", { opts: O.niveau }], ["formation", "Formation suivie ou métier", "text"], ["domaine", "Domaine", "select", { opts: O.domaine }], ["annee_arrivee", "Année d'arrivée à Dijon", "number"], ["boursier", "Je suis boursier ou boursière", "checkbox"], ["adresse", "Adresse à Dijon ou alentours", "adresse", { plein: 1 }], ["ville_senegal", "Ville ou adresse au Sénégal", "text"], ["region_senegal", "Région au Sénégal", "select", { opts: O.region }]] },
    entraide: { champs: [["parrain", "Je suis prêt·e à parrainer un nouvel arrivant", "checkbox", { plein: 1 }], ["aide", "Je peux aider sur", "multi", { opts: O.aide, plein: 1 }], ["bio", "Quelques mots sur vous", "textarea", { plein: 1, max: 400 }]] }
  };
  const PARTAGE = [["annuaire", "Apparaître dans l'annuaire des membres", "Prénom, nom, formation. Visible par les membres validés uniquement."], ["carte", "Apparaître sur la carte", "Position arrondie à environ 300 m, jamais l'adresse exacte."], ["contact", "Montrer mon e-mail et mon téléphone", "Sinon, les membres passent par le bureau pour vous joindre."], ["bourse", "Indiquer si je suis boursier·ère", "Utile pour échanger sur les bourses."], ["senegal", "Montrer ma ville d'origine au Sénégal", "Ville et région."]];

  const entrees = (o) => Array.isArray(o) ? o.map((x) => [x, x]) : Object.entries(o || {});
  function champ([n, l, t, o = {}], v) {
    const id = "f-" + n, req = o.req ? " required" : "", lab = `${l}${o.req ? "" : ' <em>facultatif</em>'}`, si = o.si ? ` data-si="${o.si.join(" ")}"` : "", cl = `champ${o.plein ? " plein" : ""}`, aide = o.aide ? `<small>${o.aide}</small>` : "";
    if (t === "checkbox") return `<label class="case ${o.plein ? "plein" : ""}"${si}><input type="checkbox" name="${n}"${v ? " checked" : ""}><span>${l}</span></label>`;
    if (t === "puces") return `<fieldset class="${cl}"${si}><legend>${l}</legend><div class="puces">${entrees(o.opts).map(([k, x]) => `<label class="puce"><input type="radio" name="${n}" value="${k}"${v === k ? " checked" : ""}${req}><span>${x}</span></label>`).join("")}</div></fieldset>`;
    if (t === "multi") return `<fieldset class="${cl}"${si}><legend>${l}</legend><div class="puces">${entrees(o.opts).map(([k, x]) => `<label class="puce"><input type="checkbox" name="${n}" value="${esc(k)}"${(v || []).includes(k) ? " checked" : ""}><span>${x}</span></label>`).join("")}</div></fieldset>`;
    if (t === "photos" || t === "photo") return `<div class="${cl}"${si}><span>${l}</span><div class="photos" data-photos="${n}" data-max="${t === "photo" ? 1 : 4}"></div></div>`;
    if (t === "select") return `<label class="${cl}"${si}><span>${lab}</span><select name="${n}"${req}><option value="">Choisir</option>${entrees(o.opts).map(([k, x]) => `<option value="${esc(k)}"${v === k ? " selected" : ""}>${esc(x)}</option>`).join("")}</select>${aide}</label>`;
    if (t === "textarea" || t === "lignes") return `<label class="${cl}"${si}><span>${lab}</span><textarea name="${n}" rows="${t === "lignes" ? 6 : 3}"${o.max ? ` maxlength="${o.max}"` : ""}${req}>${esc(Array.isArray(v) ? v.join("\n") : v)}</textarea>${aide}</label>`;
    if (t === "adresse") return `<div class="${cl} auto"><label for="${id}"><span>${lab}</span></label><input id="${id}" name="${n}" value="${esc(v)}" autocomplete="off" placeholder="Commencez à taper, puis choisissez dans la liste"><ul class="propositions" hidden></ul><small>Sert à vous situer sur la carte. Elle reste privée : seul le bureau la voit.</small></div>`;
    return `<label class="${cl}"${si}><span>${lab}</span><input type="${t}" name="${n}" value="${esc(v)}"${o.max ? ` maxlength="${o.max}"` : ""}${o.auto ? ` autocomplete="${o.auto}"` : ""}${t === "number" ? ' min="0" inputmode="numeric"' : ""}${req}>${aide}</label>`;
  }
  const rendre = (champs, v = {}) => `<div class="grille-f">${champs.map((c) => champ(c, v[c[0]])).join("")}</div>`;
  const partage = (v = {}) => `<div class="reglages">${PARTAGE.map(([k, l, d]) => `<label class="case"><input type="checkbox" name="partage_${k}"${v[k] ? " checked" : ""}><span>${l}<small>${d}</small></span></label>`).join("")}</div>`;
  const lirePartage = (f) => Object.fromEntries(PARTAGE.map(([k]) => [k, f.elements["partage_" + k].checked]));

  function activer(f, v = {}) {
    // champs conditionnels
    const maj = () => { const t = (f.querySelector('[name="type"]:checked') || {}).value; f.querySelectorAll("[data-si]").forEach((e) => { e.hidden = !!t && !e.dataset.si.split(" ").includes(t); }); };
    f.addEventListener("change", maj); maj();
    // photos
    f.querySelectorAll("[data-photos]").forEach((z) => {
      const max = +z.dataset.max, ini = v[z.dataset.photos]; z.valeurs = max === 1 ? (ini ? [ini] : []) : [...(ini || [])];
      const dessiner = () => { z.innerHTML = z.valeurs.map((u, i) => `<span class="mini"><img src="${esc(A.urlSure(u))}" alt=""><button type="button" class="rond" data-x="${i}" aria-label="Retirer la photo">${icone("x")}</button></span>`).join("") + (z.valeurs.length < max ? `<label class="ajout">${icone("image-plus")}<span>Ajouter</span><input type="file" accept="image/*"${max > 1 ? " multiple" : ""}></label>` : ""); A.icones(z); };
      z.addEventListener("click", (e) => { const b = e.target.closest("[data-x]"); if (b) { z.valeurs.splice(+b.dataset.x, 1); dessiner(); } });
      z.addEventListener("change", async (e) => { e.stopPropagation(); for (const x of [...e.target.files].slice(0, max - z.valeurs.length)) { try { z.valeurs.push(await A.db.envoyerPhoto(x)); } catch (er) { A.toast(er.message, true); } } dessiner(); });
      dessiner();
    });
    // adresse : Base Adresse Nationale
    f.querySelectorAll(".auto").forEach((z) => {
      const i = z.querySelector("input"), ul = z.querySelector("ul"); let t, dern = 0;
      f.position = v.lat ? { lat: v.lat, lon: v.lon, quartier: v.quartier } : null;
      i.addEventListener("input", () => { clearTimeout(t); f.position = null; if (i.value.trim().length < 5) { ul.hidden = true; return; }
        t = setTimeout(async () => { const n = ++dern; try {
          const r = await (await fetch(`${A.C.GEOCODAGE}?limit=5&autocomplete=1&lat=${A.C.CENTRE[0]}&lon=${A.C.CENTRE[1]}&q=${encodeURIComponent(i.value)}`)).json(); if (n !== dern) return;
          ul.innerHTML = r.features.map((x, k) => `<li><button type="button" data-k="${k}">${esc(x.properties.label)}</button></li>`).join(""); ul.hidden = !r.features.length;
          ul.onclick = (e) => { const b = e.target.closest("button"); if (!b) return; const x = r.features[+b.dataset.k]; i.value = x.properties.label; f.position = { lon: x.geometry.coordinates[0], lat: x.geometry.coordinates[1], quartier: x.properties.district || x.properties.city }; ul.hidden = true; };
        } catch (e) { ul.hidden = true; } }, 350); });
    });
    A.icones(f);
  }
  function lire(f, champs) {
    const r = {};
    for (const [n, l, t, o = {}] of champs) {
      const cache = o.si && f.querySelector(`[data-si] [name="${n}"]`)?.closest("[data-si]").hidden;
      if (t === "photos" || t === "photo") { const z = f.querySelector(`[data-photos="${n}"]`); r[n] = t === "photo" ? z.valeurs[0] || null : z.valeurs; continue; }
      if (t === "checkbox") { r[n] = f.elements[n].checked; continue; }
      if (t === "multi") { r[n] = [...f.querySelectorAll(`[name="${n}"]:checked`)].map((x) => x.value); continue; }
      const e = t === "puces" ? f.querySelector(`[name="${n}"]:checked`) : f.elements[n]; let x = e ? e.value.trim() : "";
      if (cache) x = "";
      if (o.req && !x) { const cible = e || f.querySelector(`[name="${n}"]`); cible && cible.focus(); throw new Error(`Renseignez le champ « ${l} ».`); }
      if (t === "email" && x && !/^\S+@\S+\.\S+$/.test(x)) { e.focus(); throw new Error("L'adresse e-mail est incomplète."); }
      if (t === "url" && x && !/^https?:\/\//i.test(x)) { e.focus(); throw new Error("Le lien doit commencer par https://"); }
      r[n] = t === "lignes" ? x.split("\n").map((y) => y.trim()).filter(Boolean) : t === "number" ? (x === "" ? null : +x) : x || null;
      if (t === "adresse") Object.assign(r, f.position ? f.position : {});
    }
    return r;
  }
  // fenêtre d'édition générique
  async function editer(coll, valeurs, apres) {
    const s = S[coll], champs = structuredClone(s.champs);
    for (const c of champs) if (c[3] && c[3].source) c[3].opts = Object.fromEntries((await A.db.lister(c[3].source)).map((x) => [x.id, x.titre]));
    const d = A.modale(valeurs && valeurs.id ? "Modifier" : `Ajouter : ${s.nom}`, `<form novalidate>${rendre(champs, valeurs || {})}<p class="err" role="alert"></p><div class="actions"><button class="btn vert">${icone("save")}Enregistrer</button><button type="button" class="btn" data-fermer>Annuler</button></div></form>`, "grande");
    const f = d.querySelector("form"); activer(f, valeurs || {});
    f.onsubmit = async (e) => { e.preventDefault(); const err = f.querySelector(".err"), b = f.querySelector("button.vert"); err.textContent = ""; b.disabled = true;
      try { const v = lire(f, champs); if (valeurs && valeurs.id) await A.db.maj(coll, valeurs.id, v); else await A.db.creer(coll, v); d.close(); A.toast("Enregistré."); apres && apres(); } catch (x) { err.textContent = x.message; } finally { b.disabled = false; } };
  }
  // demandes adressées au bureau : inscription à un programme, partenariat, don, message
  const TITRES = { PROGRAMME: "S'inscrire", PARTENARIAT: "Proposer un partenariat", DON: "Proposer un don", CONTACT: "Écrire au bureau", PORTRAIT: "Proposer un portrait" };
  const AMORCES = { PARTENARIAT: "Présentez votre structure et ce que vous proposez.", DON: "Don financier ou matériel : précisez ce que vous envisagez.", PORTRAIT: "Qui ? Quel parcours ? Pourquoi inspire-t-il ?", PROGRAMME: "Une attente ou une question particulière ?", CONTACT: "Votre message" };
  A.demande = async (type, objet) => {
    const moi = await A.db.moi().catch(() => null), champs = [["nom", type === "PARTENARIAT" ? "Nom et structure" : "Prénom et nom", "text", { req: 1, plein: 1 }], ["email", "E-mail", "email", { req: 1 }], ["telephone", "Téléphone", "tel"], ["message", AMORCES[type], "textarea", { plein: 1, req: type !== "PROGRAMME", max: 2000 }]];
    const d = A.modale(objet && type === "PROGRAMME" ? objet : TITRES[type], `<form novalidate>${rendre(champs, moi ? { nom: `${moi.prenom} ${moi.nom}`, email: moi.exemple ? "" : moi.email, telephone: moi.telephone } : {})}<p class="err" role="alert"></p><div class="actions"><button class="btn vert">${icone("send")}Envoyer</button></div><p style="margin-top:.9rem;font-size:.9rem">Ces informations servent uniquement à vous répondre. <a href="confidentialite.html">Vos données</a></p></form>`);
    const f = d.querySelector("form"); activer(f);
    f.onsubmit = async (e) => { e.preventDefault(); const err = f.querySelector(".err"); err.textContent = ""; try { await A.db.creer("demandes", { ...lire(f, champs), type, objet: objet || TITRES[type] }); d.close(); A.toast(A.connecte ? "Demande envoyée au bureau." : "Demande enregistrée (démonstration) : elle apparaît dans l'espace du bureau."); } catch (x) { err.textContent = x.message; } };
  };
  document.addEventListener("click", (e) => { const b = e.target.closest("[data-demande]"); if (b) A.demande(b.dataset.demande, b.dataset.objet); });
  A.F = { O, S, PARTAGE, rendre, partage, lirePartage, activer, lire, editer, champ };
})();
