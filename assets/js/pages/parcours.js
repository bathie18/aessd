(async function () {
  const l = await A.db.lister("portraits"), z = document.getElementById("liste");
  z.innerHTML = l.map((p) => `<article class="boite portrait"><${p.video ? `button data-v="${A.esc(p.video)}" data-t="${A.esc(p.nom)}" aria-label="Voir la vidéo de ${A.esc(p.nom)}"` : "div"} class="film">${p.photo ? `<img src="${A.esc(A.urlSure(p.photo))}" alt="${A.esc(p.nom)}">` : ""}${p.video ? `<span class="lect">${A.icone("play")}</span>` : ""}</${p.video ? "button" : "div"}><div><h2 style="font-size:1.6rem">${A.esc(p.nom)}</h2><p class="meta">${A.esc([p.role, p.domaine].filter(Boolean).join(", "))}</p>${p.accroche ? `<blockquote>${A.esc(p.accroche)}</blockquote>` : ""}<p>${A.esc(p.texte)}</p></div></article>`).join("") || A.vide("Les premiers portraits arrivent bientôt.");
  z.onclick = (e) => { const b = e.target.closest("[data-v]"); if (b) A.voir([{ type: "VIDEO", url: b.dataset.v, legende: b.dataset.t }], 0); }; A.icones();
})();
