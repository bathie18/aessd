/* AESSD - socle commun : profils, session, données, en-tête, pied de page, utilitaires.
 * Deux modes, même interface : démonstration (data/ + navigateur) ou connecté (API). */
(function () {
  const C = window.AESSD_CONFIG, page = document.body.dataset.page;
  const BASE = (C.API_URL || "").replace(/\/$/, ""), connecte = !!BASE;

  // ------------------------------------------------------------ profils (identiques à l'API)
  const PROFILS = {
    MEMBRE: { libelle: "Membre", icone: "user-round", desc: "Annuaire, annonces, offres, inscriptions aux ateliers", droits: [] },
    REDACTEUR: { libelle: "Rédacteur", icone: "pencil", desc: "Publie les projets, l'agenda, les albums et les parcours", droits: ["contenus"] },
    BUREAU: { libelle: "Bureau", icone: "shield-check", desc: "Valide les inscriptions, les changements et les annonces", droits: ["contenus", "moderer", "membres"] },
    ADMIN: { libelle: "Administrateur", icone: "key-round", desc: "Tout, dont les profils et le journal", droits: ["contenus", "moderer", "membres", "admin"] }
  };
  const LS = {
    lire(k, d) { try { const v = localStorage.getItem("aessd_" + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    ecrire(k, v) { try { localStorage.setItem("aessd_" + k, JSON.stringify(v)); } catch (e) { /* stockage indisponible */ } },
    effacer(k) { try { localStorage.removeItem("aessd_" + k); } catch (e) { /* idem */ } }
  };
  const session = () => LS.lire("session", null);
  const peut = (d) => { const s = session(); return !!s && s.statut === "VALIDE" && (PROFILS[s.profil] || { droits: [] }).droits.includes(d); };
  const valide = () => { const s = session(); return !!s && s.statut === "VALIDE"; };

  // ------------------------------------------------------------ utilitaires
  const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const urlSure = (u) => /^(https?:|mailto:|tel:|assets\/|blob:|data:image\/|\/media\/)/i.test(u || "") ? (u.startsWith("/media/") ? BASE + u : u) : "";
  const sansAccent = (t) => String(t ?? "").normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
  const date = (d, o) => d ? new Date(d.length === 10 ? d + "T12:00" : d).toLocaleDateString("fr-FR", o || { day: "numeric", month: "long", year: "numeric" }) : "";
  const heure = (d) => new Date(d).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }).replace(":", " h ");
  const euros = (n) => n == null || n === "" ? "" : Number(n).toLocaleString("fr-FR") + " €";
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
  const icone = (n) => `<i data-i="${n}"></i>`;
  function icones(racine = document) {
    racine.querySelectorAll("i[data-i]").forEach((i) => {
      const t = window.AESSD_ICONES[i.dataset.i]; if (!t) return;
      i.outerHTML = `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${t}</svg>`;
    });
  }
  function toast(msg, erreur) {
    let z = document.getElementById("toasts");
    if (!z) { z = document.createElement("div"); z.id = "toasts"; z.setAttribute("aria-live", "polite"); document.body.appendChild(z); }
    const hote = [...document.querySelectorAll("dialog[open]")].pop() || document.body; hote.appendChild(z); z.replaceChildren();   // visible au-dessus d'une fenêtre ouverte
    const t = document.createElement("div"); t.className = "toast" + (erreur ? " erreur" : ""); t.textContent = msg; z.appendChild(t);
    setTimeout(() => t.remove(), 5500);
  }
  function modale(titre, html, classe = "") {
    const d = document.createElement("dialog"); d.className = "modale " + classe; d.setAttribute("aria-label", titre);
    d.innerHTML = `<div class="modale-entete"><h2>${esc(titre)}</h2><button type="button" class="rond" data-fermer aria-label="Fermer">${icone("x")}</button></div><div class="modale-corps">${html}</div>`;
    document.body.appendChild(d); icones(d);
    d.addEventListener("click", (e) => { if (e.target === d || e.target.closest("[data-fermer]")) d.close(); });
    d.addEventListener("close", () => { const z = document.getElementById("toasts"); if (z) document.body.appendChild(z); d.remove(); });
    d.showModal(); return d;
  }
  function ics({ titre, debut, fin, lieu, description, journee }) {
    const p = (n) => String(n).padStart(2, "0");
    const j = (d) => `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}`, h = (d) => `${j(d)}T${p(d.getHours())}${p(d.getMinutes())}00`;
    const a = new Date(debut), b = fin ? new Date(fin) : new Date(+a + (journee ? 864e5 : 72e5));
    const t = (x) => String(x || "").replace(/([,;\\])/g, "\\$1").replace(/\n/g, "\\n");
    const txt = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//AESSD//Plateforme//FR", "BEGIN:VEVENT", "UID:" + uid() + "@aessd", "DTSTAMP:" + h(new Date()),
      journee ? "DTSTART;VALUE=DATE:" + j(a) : "DTSTART:" + h(a), journee ? "DTEND;VALUE=DATE:" + j(b) : "DTEND:" + h(b), "SUMMARY:" + t(titre), "LOCATION:" + t(lieu), "DESCRIPTION:" + t(description), "END:VEVENT", "END:VCALENDAR"].join("\r\n");
    const l = document.createElement("a"); l.href = URL.createObjectURL(new Blob([txt], { type: "text/calendar" })); l.download = "rendez-vous-aessd.ics"; l.click();
  }
  async function partager(titre, texte) {
    const url = location.href;
    if (navigator.share) { try { await navigator.share({ title: titre, text: texte, url }); } catch (e) { /* annulé */ } }
    else { window.open("https://wa.me/?text=" + encodeURIComponent(`${titre}\n${texte}\n${url}`), "_blank", "noopener"); }
  }
  // image réduite et débarrassée de ses métadonnées (dont la position GPS)
  async function reduire(fichier, max = 1400, q = .8) {
    const img = await createImageBitmap(fichier, { imageOrientation: "from-image" }), k = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); return c.toDataURL("image/jpeg", q);
  }
  async function vignetteVideo(fichier) {
    const v = document.createElement("video"); v.muted = true; v.src = URL.createObjectURL(fichier);
    await new Promise((ok, ko) => { v.onloadeddata = ok; v.onerror = ko; setTimeout(ko, 8000); });
    v.currentTime = Math.min(1, v.duration / 2); await new Promise((ok) => { v.onseeked = ok; setTimeout(ok, 3000); });
    const c = document.createElement("canvas"), k = Math.min(1, 640 / Math.max(v.videoWidth, v.videoHeight)); c.width = v.videoWidth * k; c.height = v.videoHeight * k;
    c.getContext("2d").drawImage(v, 0, 0, c.width, c.height); const u = v.src; v.removeAttribute("src"); v.load(); URL.revokeObjectURL(u); return c.toDataURL("image/jpeg", .75);
  }

  // ------------------------------------------------------------ données
  async function api(chemin, o = {}) {
    const s = session(), h = {};
    if (o.body && !(o.body instanceof FormData)) h["Content-Type"] = "application/json";
    if (s && s.jeton) h.Authorization = "Bearer " + s.jeton;
    let r; try { r = await fetch(BASE + chemin, { ...o, headers: h }); } catch (e) { throw new Error("Le serveur est injoignable. Vérifiez votre connexion et réessayez."); }
    const j = await r.json().catch(() => ({}));
    if (r.status === 401 && s) { LS.effacer("session"); if (!o.method && !chemin.includes("portee")) return api(chemin, o); }   // session expirée : lecture publique
    if (!r.ok) throw new Error(typeof j.detail === "string" ? j.detail : "Certaines informations sont invalides. Vérifiez le formulaire.");
    return j;
  }
  // démonstration : modifications conservées dans IndexedDB (photos et vidéos comprises)
  const memoire = {};
  const idb = (() => {
    let p; const ouvrir = () => p || (p = new Promise((ok, ko) => { const r = indexedDB.open("aessd", 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); }));
    const op = async (mode, f) => { const d = await ouvrir(); return new Promise((ok, ko) => { const q = f(d.transaction("kv", mode).objectStore("kv")); q.onsuccess = () => ok(q.result); q.onerror = () => ko(q.error); }); };
    return { async lire(k) { try { return await op("readonly", (s) => s.get(k)); } catch (e) { return memoire[k]; } },
      async ecrire(k, v) { memoire[k] = v; try { await op("readwrite", (s) => s.put(v, k)); } catch (e) { /* conservé en mémoire */ } } };
  })();
  const vide = () => ({ ajouts: [], maj: {}, suppr: [] });
  const bruts = {};
  // page ouverte d'un double-clic (file://) : les contenus viennent de data/apercu-local.js, généré par scripts/apercu_local.py
  const local = () => bruts._l || (bruts._l = new Promise((ok, ko) => { const e = document.createElement("script"); e.src = "data/apercu-local.js"; e.onload = () => ok(window.AESSD_APERCU); e.onerror = () => ko(new Error("Aperçu local indisponible.")); document.head.appendChild(e); }));
  const brut = (c) => bruts[c] || (bruts[c] = location.protocol === "file:" ? local().then((d) => d[c]) : fetch(`data/${c}.json`).then((r) => { if (!r.ok) throw new Error("Contenu indisponible : " + c); return r.json(); }));
  async function toutDemo(c) {
    const d = (await idb.lire("db_" + c)) || vide();
    return [...d.ajouts, ...structuredClone(await brut(c))].map((o) => ({ ...o, ...(d.maj[o.id] || {}) })).filter((o) => !d.suppr.includes(o.id));
  }
  const file = {}; // les écritures d'une même collection se suivent
  const ecrireDemo = (c, f) => (file[c] = (file[c] || Promise.resolve()).then(async () => { const d = (await idb.lire("db_" + c)) || vide(); f(d); await idb.ecrire("db_" + c, d); }));

  // Ce qu'un membre voit d'un autre membre. Même règle que l'API : position arrondie à environ 300 m.
  function projeter(m) {
    const p = m.partage || {}, a = (x) => Math.round(x / .003) * .003;
    return { id: m.id, prenom: m.prenom, nom: m.nom, statut_membre: m.statut_membre, niveau: m.niveau, formation: m.formation, domaine: m.domaine, etablissement: m.etablissement,
      annee_arrivee: m.annee_arrivee, bio: m.bio, aide: m.aide, parrain: m.parrain, photo: m.photo, exemple: m.exemple, quartier: p.carte ? m.quartier : null,
      lat: p.carte && m.lat ? a(m.lat) : null, lon: p.carte && m.lon ? a(m.lon) : null, boursier: p.bourse ? m.boursier : null,
      ville_senegal: p.senegal ? m.ville_senegal : null, region_senegal: p.senegal ? m.region_senegal : null, email: p.contact ? m.email : null, telephone: p.contact ? m.telephone : null };
  }
  const MODERES = ["annonces", "offres"], PRIVES = ["demandes", "modifications"];
  const droitSur = (c) => ["membres", "modifications"].includes(c) ? "membres" : [...MODERES, "demandes", "fiches"].includes(c) ? "moderer" : c === "journal" ? "admin" : "contenus";
  const journal = (action, objet) => { const s = session(); return ecrireDemo("journal", (d) => { d.ajouts.unshift({ id: uid(), action, objet, auteur: s ? s.nom : "Visiteur", cree_le: new Date().toISOString() }); d.ajouts.length = Math.min(d.ajouts.length, 200); }); };
  const urls = new Map();

  const db = {
    // gestion=true : tout ce que le profil a le droit d'administrer
    async lister(c, { gestion = false, miens = false } = {}) {
      if (connecte) return api(`/api/${c}${gestion ? "?portee=gestion" : miens ? "?portee=miens" : ""}`);
      const s = session(); let l = await toutDemo(c);
      if (c === "medias") l.forEach((m) => { if (m.blob) { if (!urls.has(m.id)) urls.set(m.id, URL.createObjectURL(m.blob)); m.url = urls.get(m.id); } });
      if (miens) return l.filter((o) => s && (c === "membres" ? o.id === s.membre_id : o.auteur === s.id));
      if (gestion) { if (!peut(droitSur(c))) throw new Error("Votre profil ne donne pas accès à cette rubrique."); return l; }
      if (MODERES.includes(c)) return l.filter((o) => o.statut === "PUBLIEE" && (o.exemple || Date.now() - new Date(o.cree_le) < 60 * 864e5)).sort((a, b) => b.cree_le.localeCompare(a.cree_le));
      if (PRIVES.includes(c)) return [];
      if (c === "membres") return valide() ? l.filter((m) => m.statut_compte === "VALIDE" && (m.partage || {}).annuaire).map(projeter) : [];
      if (c === "albums") return l.filter((a) => a.visibilite !== "MEMBRES" || valide());
      if (c === "medias") { const ok = new Set((await db.lister("albums")).map((a) => a.id)); return l.filter((m) => ok.has(m.album_id)); }
      return l;
    },
    async creer(c, o) {
      if (connecte) return api("/api/" + c, { method: "POST", body: JSON.stringify(o) });
      const s = session(), n = { ...o, id: uid(), auteur: s ? s.id : null, cree_le: new Date().toISOString() };
      if (MODERES.includes(c)) { if (!valide()) throw new Error("Connectez-vous avec un compte validé pour publier."); n.statut = peut("moderer") ? "PUBLIEE" : "EN_ATTENTE"; }
      if (c === "demandes") n.statut = "RECUE";
      if (c === "modifications") { n.statut = "EN_ATTENTE"; n.membre_id = s.membre_id; n.nom = s.nom; }
      await ecrireDemo(c, (d) => d.ajouts.unshift(n)); await journal("création", c + " : " + (o.titre || o.nom || o.objet || o.legende || n.id)); return n;
    },
    async maj(c, id, p) {
      if (connecte) return api(`/api/${c}/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify(p) });
      await ecrireDemo(c, (d) => { d.maj[id] = { ...(d.maj[id] || {}), ...p }; });
      if (c === "modifications" && p.statut === "ACCEPTEE") { const m = (await toutDemo(c)).find((x) => x.id === id); await ecrireDemo("membres", (d) => { d.maj[m.membre_id] = { ...(d.maj[m.membre_id] || {}), ...m.champs }; }); }
      const s = session(); if (c === "membres" && s && s.membre_id === id) LS.ecrire("session", { ...s, ...(p.profil ? { profil: p.profil } : {}), ...(p.statut_compte ? { statut: p.statut_compte } : {}) });
      await journal("mise à jour", `${c} : ${id}${p.statut || p.statut_compte ? " → " + (p.statut || p.statut_compte) : ""}`);
    },
    async supprimer(c, id) {
      if (connecte) return api(`/api/${c}/${encodeURIComponent(id)}`, { method: "DELETE" });
      await ecrireDemo(c, (d) => { d.suppr.push(id); d.ajouts = d.ajouts.filter((o) => o.id !== id); });
      if (c === "albums") { const m = (await toutDemo("medias")).filter((x) => x.album_id === id); for (const x of m) await db.supprimer("medias", x.id); }
      await journal("suppression", `${c} : ${id}`);
    },
    async envoyerPhoto(f) {
      if (!f.type.startsWith("image/")) throw new Error("Choisissez une image (JPG, PNG ou WebP).");
      if (connecte) { const fd = new FormData(); fd.append("fichier", f); return (await api("/api/fichiers", { method: "POST", body: fd })).url; }
      return reduire(f);
    },
    async ajouterMedia(album_id, f, legende) {
      const video = f.type.startsWith("video/");
      if (!video && !f.type.startsWith("image/")) throw new Error(`${f.name} : format non pris en charge.`);
      if (f.size > 200e6) throw new Error(`${f.name} dépasse 200 Mo. Publiez-la sur Facebook ou YouTube et ajoutez le lien.`);
      let vignette = null; if (video) { try { vignette = await vignetteVideo(f); } catch (e) { /* sans vignette */ } }
      if (connecte) { const fd = new FormData(); fd.append("fichier", f); const r = await api("/api/fichiers", { method: "POST", body: fd });
        if (vignette) { const v = new FormData(); v.append("fichier", await (await fetch(vignette)).blob(), "vignette.jpg"); vignette = (await api("/api/fichiers", { method: "POST", body: v })).url; }
        return db.creer("medias", { album_id, type: video ? "VIDEO" : "PHOTO", url: r.url, vignette: vignette || r.vignette || null, legende }); }
      return db.creer("medias", video ? { album_id, type: "VIDEO", blob: f, vignette, legende } : { album_id, type: "PHOTO", url: await reduire(f), legende });
    },
    async moi() { const s = session(); return s && s.membre_id ? (await db.lister("membres", { miens: true }))[0] || null : null; }
  };

  // ------------------------------------------------------------ comptes
  const compte = {
    async inscrire(m) {
      if (connecte) return api("/api/auth/inscription", { method: "POST", body: JSON.stringify(m) });
      const { mot_de_passe, ...reste } = m, id = uid();   // démonstration : le mot de passe n'est jamais conservé
      if ((await toutDemo("membres")).some((x) => sansAccent(x.email) === sansAccent(m.email))) throw new Error("Un compte existe déjà avec cette adresse e-mail.");
      await ecrireDemo("membres", (d) => d.ajouts.unshift({ ...reste, id, profil: "MEMBRE", statut_compte: "EN_ATTENTE", cree_le: new Date().toISOString(), local: true }));
      LS.ecrire("session", { id, membre_id: id, nom: `${m.prenom} ${m.nom}`, profil: "MEMBRE", statut: "EN_ATTENTE" });
    },
    async connecter(email, mot_de_passe) {
      const r = await api("/api/auth/connexion", { method: "POST", body: JSON.stringify({ email, mot_de_passe }) }); LS.ecrire("session", r); return r;
    },
    async demo(profil, id) {
      const m = (await toutDemo("membres")).find((x) => x.id === (id || "ex-m-1"));
      LS.ecrire("session", id ? { id, membre_id: id, nom: `${m.prenom} ${m.nom}`, profil: m.profil, statut: m.statut_compte } : { id: "demo-" + profil, membre_id: "ex-m-1", nom: `${m.prenom} ${m.nom}`, profil, statut: "VALIDE" });
    },
    locaux: async () => (await toutDemo("membres")).filter((m) => m.local),
    quitter() { LS.effacer("session"); location.href = "index.html"; }
  };

  // ------------------------------------------------------------ en-tête et pied de page
  const LIENS = [["index", "Accueil"], ["projets", "Projets"], ["agenda", "Agenda"], ["mediatheque", "Médiathèque"], ["annonces", "Annonces"], ["emplois", "Emplois"], ["demarches", "Démarches"], ["carte", "Carte"], ["membres", "Membres"]];
  const s = session(), entete = document.getElementById("entete"), pied = document.getElementById("pied");
  document.body.insertAdjacentHTML("afterbegin", '<a class="evitement" href="#contenu">Aller au contenu</a>');
  if (entete) {
    entete.className = "entete";
    entete.innerHTML = `<div class="large barre"><a class="marque" href="index.html"><img src="assets/img/logo-aessd-192.png" alt="" width="46" height="46"><span>${C.SIGLE}<small>${C.VILLE}</small></span></a>
      <nav id="nav" aria-label="Navigation principale">${LIENS.map(([h, t]) => `<a href="${h}.html"${h === page ? ' aria-current="page"' : ""}>${t}</a>`).join("")}</nav>
      <div class="compte">${s ? `<a class="btn clair" href="espace.html">${icone("circle-user-round")}<span>${esc(s.nom.split(" ")[0])}</span></a>`
        : `<a class="btn clair" href="connexion.html">${icone("log-in")}<span>Se connecter</span></a><a class="btn or inscr" href="inscription.html">S'inscrire</a>`}
      <button class="rond burger" aria-expanded="false" aria-controls="nav" aria-label="Menu">${icone("menu")}</button></div></div>${fil()}`;
    const b = entete.querySelector(".burger"); b.onclick = () => { const o = document.getElementById("nav").classList.toggle("ouvert"); b.setAttribute("aria-expanded", o); };
  }
  function fil() { return `<svg class="fil" viewBox="0 0 1200 14" preserveAspectRatio="none" aria-hidden="true"><path d="M0 4C300 12 600-4 1200 4" stroke="#2FA36B"/><path d="M0 7C300 15 600-1 1200 7" stroke="#FFD93B"/><path d="M0 10C300 18 600 2 1200 10" stroke="#E5484D"/></svg>`; }
  if (pied) {
    pied.className = "pied";
    pied.innerHTML = `${fil()}<div class="large cols"><div class="qui"><img src="assets/img/logo-aessd-192.png" alt="Logo de l'${C.SIGLE}" width="84" height="84"><p><strong>${C.NOM}</strong><br>Depuis ${C.DEPUIS}</p></div>
      <div><h2>S'informer</h2><a href="projets.html">Projets</a><a href="agenda.html">Agenda</a><a href="mediatheque.html">Médiathèque</a><a href="parcours.html">Parcours inspirants</a></div>
      <div><h2>S'entraider</h2><a href="annonces.html">Annonces</a><a href="emplois.html">Emplois et stages</a><a href="demarches.html">Démarches</a><a href="membres.html">Trouver un membre</a></div>
      <div><h2>Rester en lien</h2><a href="${C.FACEBOOK}" target="_blank" rel="noopener">Page Facebook</a>${C.CONTACT_EMAIL ? `<a href="mailto:${C.CONTACT_EMAIL}">${C.CONTACT_EMAIL}</a>` : ""}<a href="demarches.html#soutenir">Devenir partenaire ou donner</a><a href="confidentialite.html">Vos données</a></div></div>
      <p class="large mentions">Fonds de carte et lieux © contributeurs OpenStreetMap. Adresses : Base Adresse Nationale.${connecte ? "" : " Version de démonstration : les membres, annonces et offres marqués « Exemple » sont fictifs."}</p>`;
  }
  window.A = { C, connecte, PROFILS, LS, idb, session, peut, valide, esc, urlSure, sansAccent, date, heure, euros, icone, icones, toast, modale, ics, partager, db, compte, fil, projeter,
    ex: (o) => o.exemple ? '<span class="ex">Exemple</span>' : "",
    vide: (t, action = "") => `<div class="vide"><p>${t}</p>${action}</div>`,
    erreur: (z, e) => { z.innerHTML = `<div class="vide"><p>${esc(e.message)}</p></div>`; } };
  document.addEventListener("DOMContentLoaded", () => icones());
})();
