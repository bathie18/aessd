(async function () {
  const z = document.getElementById("zone"), r = new URLSearchParams(location.search).get("retour") || "", retour = /^[a-z]+\.html$/.test(r) ? r : "espace.html";
  if (A.connecte) {
    z.innerHTML = `<form novalidate><div class="grille-f"><label class="champ plein"><span>E-mail</span><input type="email" name="email" autocomplete="username" required></label><label class="champ plein"><span>Mot de passe</span><input type="password" name="mdp" autocomplete="current-password" required></label></div><p class="err" role="alert"></p><div class="actions"><button class="btn vert">Se connecter</button><a href="inscription.html">Créer un compte</a></div></form>`;
    const f = z.querySelector("form"); f.onsubmit = async (e) => { e.preventDefault(); const er = f.querySelector(".err"); er.textContent = ""; try { await A.compte.connecter(f.email.value.trim(), f.mdp.value); location.href = retour; } catch (x) { er.textContent = x.message; } };
  } else {
    const loc = await A.compte.locaux();
    z.innerHTML = `<p class="note">${A.icone("info")}<span>Version de démonstration : choisissez un profil pour tester la plateforme. Avec le serveur, cette page demande l'e-mail et le mot de passe.</span></p><div class="choix-demo">${Object.entries(A.PROFILS).map(([k, p]) => `<button data-p="${k}">${A.icone(p.icone)}<span><strong>${p.libelle}</strong><small>${p.desc}</small></span></button>`).join("")}${loc.map((m) => `<button data-id="${A.esc(m.id)}">${A.icone("user-round")}<span><strong>${A.esc(m.prenom)} ${A.esc(m.nom)}</strong><small>Compte créé dans ce navigateur (${{ EN_ATTENTE: "en attente de validation", VALIDE: "validé", REFUSE: "refusé", SUSPENDU: "suspendu" }[m.statut_compte]})</small></span></button>`).join("")}</div><p style="margin-top:1.2rem">Pas encore membre ? <a href="inscription.html">S'inscrire</a></p>`;
    z.onclick = async (e) => { const b = e.target.closest("[data-p],[data-id]"); if (b) { await A.compte.demo(b.dataset.p, b.dataset.id); location.href = retour; } };
  }
  A.icones();
})();
