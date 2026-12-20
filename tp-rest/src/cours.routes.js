const express = require('express');
const jsonpatch = require('fast-json-patch');
const { HttpError } = require('./erreurs');
const { valider, exigerObjet } = require('./validation');

function entierPositif(valeur, nom, defaut, max = Number.MAX_SAFE_INTEGER) {
  if (valeur === undefined) return defaut;
  const n = Number(valeur);
  if (!Number.isInteger(n) || n < 1 || n > max)
    throw new HttpError(400, `Paramètre ${nom} invalide`);
  return n;
}

module.exports = (depot) => {
  const router = express.Router();

  // Négociation de contenu : seule la représentation JSON existe (sinon 406)
  router.use((req, res, next) => {
    if (!req.accepts('json')) throw new HttpError(406, 'Seul application/json est supporté');
    next();
  });

  // Hypermédia (HATEOAS) via l'en-tête Link (RFC 8288) : le corps JSON reste celui du sujet
  const liensCours = (req, res, id) =>
    res.links({ self: `${req.baseUrl}/${id}`, collection: req.baseUrl });

  const charger = (req) => {
    const c = /^\d+$/.test(req.params.id) && depot.lire(Number(req.params.id));
    if (!c) throw new HttpError(404, 'Cours non trouvé');
    return c;
  };

  const exigerType = (req, ...types) => {
    if (!req.is(types)) throw new HttpError(415, `Content-Type attendu : ${types.join(' ou ')}`);
  };

  // Liste paginée et filtrable
  router.get('/', (req, res) => {
    const page = entierPositif(req.query.page, 'page', 1);
    const limit = entierPositif(req.query.limit, 'limit', 10, 100);
    let liste = depot.lister();
    if (req.query.actif !== undefined) {
      if (!['true', 'false'].includes(req.query.actif)) throw new HttpError(400, 'Paramètre actif invalide');
      liste = liste.filter((c) => String(c.actif) === req.query.actif);
    }
    const pages = Math.max(1, Math.ceil(liste.length / limit));
    const filtre = req.query.actif !== undefined ? `&actif=${req.query.actif}` : '';
    const lien = (n) => `${req.baseUrl}?page=${n}&limit=${limit}${filtre}`;
    const liens = { self: lien(page), first: lien(1), last: lien(pages) };
    if (page > 1) liens.prev = lien(Math.min(page - 1, pages));
    if (page < pages) liens.next = lien(page + 1);
    res.links(liens);
    res.set({
      'X-Total-Count': liste.length,
      'X-Total-Pages': Math.ceil(liste.length / limit),
    });
    res.json(liste.slice((page - 1) * limit, page * limit));
  });

  router.get('/:id', (req, res) => {
    const cours = charger(req);
    liensCours(req, res, cours.id);
    res.json(cours);
  });

  router.post('/', (req, res) => {
    exigerType(req, 'application/json');
    const cree = depot.creer(valider(req.body));
    liensCours(req, res, cree.id);
    res.status(201).location(`/api/cours/${cree.id}`).json(cree);
  });

  router.put('/:id', (req, res) => {
    const { id } = charger(req);
    exigerType(req, 'application/json');
    exigerObjet(req.body);
    if (req.body.id !== undefined && req.body.id !== id)
      throw new HttpError(400, "L'id du corps ne correspond pas à l'URI");
    const maj = depot.remplacer(id, valider(req.body));
    liensCours(req, res, id);
    res.json(maj);
  });

  router.patch('/:id', (req, res) => {
    const actuel = charger(req);
    exigerType(req, 'application/json-patch+json');
    if (!Array.isArray(req.body)) throw new HttpError(400, 'Un JSON Patch est un tableau d\'opérations');
    let resultat;
    try {
      // validation activée, document original non modifié (patch atomique)
      resultat = jsonpatch.applyPatch(structuredClone(actuel), req.body, true, true, true).newDocument;
    } catch (e) {
      const status = e.name === 'TEST_OPERATION_FAILED' ? 409 : 400;
      throw new HttpError(status, status === 409 ? 'Opération test échouée' : 'JSON Patch invalide');
    }
    exigerObjet(resultat);
    if (resultat.id !== actuel.id) throw new HttpError(400, "L'id n'est pas modifiable");
    const maj = depot.remplacer(actuel.id, valider(resultat));
    liensCours(req, res, actuel.id);
    res.json(maj);
  });

  router.delete('/:id', (req, res) => {
    depot.supprimer(charger(req).id);
    res.links({ collection: req.baseUrl });
    res.status(204).end();
  });

  return router;
};
