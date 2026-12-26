/* Visionneuse plein écran : photos, vidéos et liens YouTube (clavier et balayage) */
A.voir = function (l, i) {
  const d = document.createElement("dialog"); d.className = "modale visionneuse"; d.setAttribute("aria-label", "Visionneuse"); document.body.appendChild(d);
  const aller = (n) => { i = (n + l.length) % l.length; const m = l[i], u = A.urlSure(m.url), yt = /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|shorts\/|embed\/))([\w-]{11})/.exec(m.url || "");
    d.innerHTML = `<button class="rond x" aria-label="Fermer">${A.icone("x")}</button><div class="scene"><div class="media">${m.type === "PHOTO" ? `<img src="${A.esc(u)}" alt="${A.esc(m.legende || "Photo")}">` : yt ? `<iframe src="https://www.youtube-nocookie.com/embed/${yt[1]}" title="${A.esc(m.legende || "Vidéo")}" allowfullscreen style="width:min(1100px,96vw);aspect-ratio:16/9"></iframe>` : m.type === "LIEN" ? `<a class="btn or" href="${A.esc(u)}" target="_blank" rel="noopener">Ouvrir la vidéo</a>` : `<video src="${A.esc(u)}" controls autoplay playsinline></video>`}</div><div class="pied-v"><button class="rond" data-d="-1" aria-label="Précédent"${l.length < 2 ? " hidden" : ""}>${A.icone("chevron-left")}</button><p>${A.esc(m.legende || "")}${l.length > 1 ? ` (${i + 1} sur ${l.length})` : ""}</p><button class="rond" data-d="1" aria-label="Suivant"${l.length < 2 ? " hidden" : ""}>${A.icone("chevron-right")}</button></div></div>`; A.icones(d); };
  d.onclick = (e) => { const b = e.target.closest("[data-d]"); if (b) aller(i + +b.dataset.d); else if (e.target.closest(".x") || e.target.className === "media") d.close(); };
  d.onkeydown = (e) => { if (e.key === "ArrowRight") aller(i + 1); if (e.key === "ArrowLeft") aller(i - 1); };
  let x0; d.ontouchstart = (e) => { x0 = e.touches[0].clientX; }; d.ontouchend = (e) => { const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 60 && l.length > 1) aller(i - Math.sign(dx)); };
  d.onclose = () => d.remove(); d.showModal(); aller(i);
};
