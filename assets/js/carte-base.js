/* Carte commune aux pages Carte et Membres */
(function () {
  const A = window.A, { esc, icone } = A;
  const CAT = { MEMBRE: ["Membres de l'AESSD", "user-round", "#0A2F24"], CAMPUS: ["Campus et Crous", "graduation-cap", "#15784F"], SERVICES: ["Services et transports", "landmark", "#2F5D9B"], TOURISME: ["Patrimoine et sorties", "camera", "#8A4FA3"], HOTEL: ["Hôtels", "bed-double", "#A65A12"], RESTAURANT: ["Restaurants", "utensils", "#C2272D"], COMMERCE: ["Centres commerciaux et marchés", "shopping-bag", "#B0357A"], SPORT: ["Équipements sportifs", "dumbbell", "#0E7F8C"] };
  // compléments chargés en direct depuis OpenStreetMap, à la demande du visiteur
  const OSM = { HOTEL: 'nwr["tourism"~"^(hotel|hostel)$"]["name"]', RESTAURANT: 'nwr["amenity"="restaurant"]["name"]', COMMERCE: 'nwr["shop"~"^(mall|supermarket)$"]["name"]', SPORT: 'nwr["leisure"~"^(sports_centre|stadium|swimming_pool|fitness_centre)$"]["name"]', TOURISME: 'nwr["tourism"~"^(museum|attraction)$"]["name"]' };
  const SERVEURS = ["https://overpass-api.de/api/interpreter"];
  async function osm(cat) {
    const cle = "osm_" + cat, c = await A.idb.lire(cle);
    if (c && Date.now() - c.t < 7 * 864e5) return c.l;
    const q = `[out:json][timeout:25];${OSM[cat]}(${A.C.EMPRISE_OSM.join(",")});out center tags 600;`;
    const ab = new AbortController(), m = setTimeout(() => ab.abort(), 28000);
    try {
      const r = await fetch(SERVEURS[0], { method: "POST", body: "data=" + encodeURIComponent(q), headers: { "Content-Type": "application/x-www-form-urlencoded" }, signal: ab.signal });
      if (!r.ok) throw new Error("osm");
      const l = (await r.json()).elements.map((e) => { const t = e.tags || {}, p = e.center || e; return { id: "o" + e.type[0] + e.id, categorie: cat, nom: t.name, lat: p.lat, lon: p.lon, adresse: [[t["addr:housenumber"], t["addr:street"]].filter(Boolean).join(" "), t["addr:city"]].filter(Boolean).join(", "), horaires: t.opening_hours, telephone: t.phone || t["contact:phone"], site: t.website || t["contact:website"], cuisine: t.cuisine, etoiles: t.stars }; }).filter((x) => x.lat);
      await A.idb.ecrire(cle, { t: Date.now(), l }); return l;
    } finally { clearTimeout(m); }
  }
  const pin = (cat, t) => L.divIcon({ className: "", html: cat === "MEMBRE" ? `<div class="pin m">${esc(t)}</div>` : `<div class="pin" style="background:${CAT[cat][2]}">${svg(CAT[cat][1])}</div>`, iconSize: [30, 30], iconAnchor: cat === "MEMBRE" ? [15, 15] : [15, 34], popupAnchor: [0, cat === "MEMBRE" ? -14 : -32] });
  const svg = (n) => `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${window.AESSD_ICONES[n]}</svg>`;
  function creer(id) {
    const m = L.map(id, { center: A.C.CENTRE, zoom: A.C.ZOOM, zoomControl: false }); L.control.zoom({ position: "topright", zoomInTitle: "Zoomer", zoomOutTitle: "Dézoomer" }).addTo(m); L.control.scale({ imperial: false }).addTo(m);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">contributeurs OpenStreetMap</a>' }).addTo(m);
    const g = L.Control.extend({ options: { position: "topright" }, onAdd() { const d = L.DomUtil.create("div", "leaflet-bar"); d.innerHTML = `<a href="#" role="button" title="Me localiser" aria-label="Me localiser" style="display:grid;place-items:center">${svg("locate-fixed")}</a>`; L.DomEvent.on(d, "click", (e) => { L.DomEvent.stop(e); m.locate({ setView: true, maxZoom: 16 }); }); return d; } });
    m.addControl(new g()); let moi;
    m.on("locationfound", (e) => { if (moi) moi.remove(); moi = L.circleMarker(e.latlng, { radius: 8, color: "#fff", weight: 3, fillColor: "#2F5D9B", fillOpacity: 1 }).addTo(m).bindPopup("Vous êtes ici"); });
    m.on("locationerror", () => A.toast("Position indisponible. Autorisez la localisation dans votre navigateur.", true));
    return m;
  }
  const grappe = () => L.markerClusterGroup({ showCoverageOnHover: false, maxClusterRadius: 42, iconCreateFunction: (c) => L.divIcon({ className: "", html: `<div class="grappe">${c.getChildCount()}</div>`, iconSize: [40, 40] }) });
  const bulleLieu = (l) => `<span class="etq">${CAT[l.categorie][0]}</span><h3>${esc(l.nom)}</h3>${l.adresse ? `<p>${esc(l.adresse)}</p>` : ""}${l.cuisine ? `<p>Cuisine : ${esc(l.cuisine.replace(/[;_]/g, " "))}</p>` : ""}${l.etoiles ? `<p>${esc(l.etoiles)} étoile(s)</p>` : ""}${l.horaires ? `<p>Horaires : ${esc(l.horaires)}</p>` : ""}${l.telephone ? `<p>Tél. ${esc(l.telephone)}</p>` : ""}<p style="margin-top:.5rem"><a href="https://www.openstreetmap.org/directions?to=${l.lat}%2C${l.lon}" target="_blank" rel="noopener">Itinéraire</a>${/^https?:/.test(l.site || "") ? ` · <a href="${esc(l.site)}" target="_blank" rel="noopener">Site web</a>` : ""}</p>`;
  const initiales = (m) => (m.prenom[0] || "") + (m.nom[0] || "");
  const bulleMembre = (m) => `<span class="etq o">${A.F.O.statut_membre[m.statut_membre] || "Membre"}</span><h3>${esc(m.prenom)} ${esc(m.nom)}</h3><p>${esc([m.niveau, m.formation].filter(Boolean).join(", "))}</p>${m.quartier ? `<p>Secteur : ${esc(m.quartier)}</p>` : ""}${m.parrain ? "<p>Prêt·e à parrainer un nouveau</p>" : ""}<p style="margin-top:.5rem"><button class="lien" data-membre="${esc(m.id)}">Voir la fiche</button></p>`;
  function ficheMembre(m) {
    const l = (t, v) => v ? `<div><dt>${t}</dt><dd>${v}</dd></div>` : "";
    A.modale(`${m.prenom} ${m.nom}`, `<div class="fiche" style="border:0"><p style="display:flex;gap:.6rem;flex-wrap:wrap;margin-bottom:1rem"><span class="etq o">${A.F.O.statut_membre[m.statut_membre] || "Membre"}</span>${m.parrain ? `<span class="etq">${icone("handshake")}Parrain ou marraine volontaire</span>` : ""}${m.boursier ? '<span class="etq g">Boursier·ère</span>' : ""}${A.ex(m)}</p>${m.bio ? `<p style="margin-bottom:1rem">${esc(m.bio)}</p>` : ""}<dl>${l("Études ou métier", esc([m.niveau, m.formation].filter(Boolean).join(", ")))}${l("Établissement", esc(m.etablissement))}${l("À Dijon depuis", esc(m.annee_arrivee))}${l("Secteur", esc(m.quartier))}${l("Adresse (visible du bureau seulement)", esc(m.adresse))}${l("Origine au Sénégal", esc([m.ville_senegal, m.region_senegal !== m.ville_senegal && m.region_senegal].filter(Boolean).join(", ")))}${l("Peut aider sur", esc((m.aide || []).join(", ")))}${l("Contact", [m.email && `<a href="mailto:${esc(m.email)}">${esc(m.email)}</a>`, esc(m.telephone)].filter(Boolean).join("<br>"))}</dl></div>${m.email ? "" : `<div class="actions"><button class="btn vert" id="relayer">${icone("send")}Écrire par l'intermédiaire du bureau</button></div>`}`)
      .querySelector("#relayer")?.addEventListener("click", (e) => { e.target.closest("dialog").close(); A.demande("CONTACT", `Message pour ${m.prenom} ${m.nom}`); });
  }
  document.addEventListener("click", async (e) => { const b = e.target.closest("[data-membre]"); if (!b) return; const s = await membres(); const m = s.find((x) => x.id === b.dataset.membre); if (m) ficheMembre(m); });
  // le bureau voit les fiches complètes, les membres la version partagée
  const membres = async () => A.peut("membres") ? (await A.db.lister("membres", { gestion: true })).filter((m) => m.statut_compte === "VALIDE") : A.db.lister("membres");
  window.K = { CAT, OSM, osm, pin, creer, grappe, bulleLieu, bulleMembre, ficheMembre, membres, initiales };
})();
