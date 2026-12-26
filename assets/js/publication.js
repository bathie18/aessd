/* Publication d'une annonce ou d'une offre : compte validé, puis modération par le bureau */
A.publier = async function (coll, apres, valeurs) {
  if (!A.valide()) { const s = A.session(); return A.modale(s ? "Compte en attente" : "Connexion nécessaire", s ? "<p>Votre inscription est en cours de validation. Vous pourrez publier dès qu'un administrateur l'aura acceptée.</p>" : `<p>Pour publier, il faut un compte validé. Les résidents sénégalais de Dijon peuvent aussi s'inscrire. Cela limite les abus et les arnaques.</p><div class="actions"><a class="btn vert" href="connexion.html?retour=${coll === "offres" ? "emplois" : "annonces"}.html">Se connecter</a><a class="btn" href="inscription.html">S'inscrire</a></div>`); }
  const moi = await A.db.moi();
  A.F.editer(coll, { ...valeurs, nom: moi ? moi.prenom : "", telephone: moi ? moi.telephone : "" }, () => { if (!A.peut("moderer")) A.toast("Envoyé. La publication sera visible après validation par le bureau."); apres(); });
};
