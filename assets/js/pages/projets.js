(async function () {
  const z = document.getElementById("liste"), f = document.getElementById("filtres"), O = A.F.O.statut_projet, K = { REALISE: "", EN_COURS: "o", A_VENIR: "g" };
  const l = await A.db.lister("projets"); let v = "";
  const d = () => { f.innerHTML = [["", "Tous"], ...Object.entries(O)].map(([k, t]) => `<button class="puce" data-v="${k}" aria-pressed="${k === v}">${t} (${l.filter((p) => !k || p.statut === k).length})</button>`).join("");
    z.innerHTML = l.filter((p) => !v || p.statut === v).map((p) => `<article class="boite"><p><span class="etq ${K[p.statut]}">${O[p.statut]}</span>${p.exemple ? '<span class="ex">Proposition à valider</span>' : ""}</p><h2 style="font-size:1.45rem">${A.esc(p.titre)}</h2><p><strong>${A.esc(p.resume)}</strong></p><p>${A.esc(p.description)}</p>${p.besoins ? `<p class="meta"><span>${A.icone("hand-helping")}Besoins : ${A.esc(p.besoins)}</span></p>` : ""}<div class="bas"><button class="btn petit" data-demande="CONTACT" data-objet="Projet : ${A.esc(p.titre)}">Participer</button>${p.theme ? `<span class="meta">${A.esc(p.theme)}</span>` : ""}</div></article>`).join("") || A.vide("Aucun projet dans cette catégorie."); A.icones(z); };
  f.onclick = (e) => { const b = e.target.closest("[data-v]"); if (b) { v = b.dataset.v; d(); } }; d();
})();
