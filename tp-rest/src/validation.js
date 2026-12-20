const { HttpError } = require('./erreurs');

const regles = {
  titre: [(v) => typeof v === 'string' && v.trim() !== '', 'titre : chaîne non vide obligatoire'],
  enseignant: [(v) => typeof v === 'string' && v.trim() !== '', 'enseignant : chaîne non vide obligatoire'],
  volumeHoraire: [(v) => Number.isInteger(v) && v > 0, 'volumeHoraire : entier strictement positif'],
  actif: [(v) => typeof v === 'boolean', 'actif : booléen obligatoire'],
};

function exigerObjet(corps) {
  if (!corps || typeof corps !== 'object' || Array.isArray(corps))
    throw new HttpError(400, 'Le corps doit être un objet JSON');
}

// Vérifie une ressource complète (POST, PUT, résultat d'un PATCH)
function valider(corps) {
  exigerObjet(corps);
  const erreurs = Object.entries(regles).filter(([k, [ok]]) => !ok(corps[k])).map(([, [, msg]]) => msg);
  const inconnus = Object.keys(corps).filter((k) => k !== 'id' && !Object.hasOwn(regles, k));
  if (inconnus.length) erreurs.push(`champs inconnus : ${inconnus.join(', ')}`);
  if (erreurs.length) throw new HttpError(400, 'Données invalides', erreurs);
  const { titre, enseignant, volumeHoraire, actif } = corps;
  return { titre, enseignant, volumeHoraire, actif };
}
module.exports = { valider, exigerObjet };
