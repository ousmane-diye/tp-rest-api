// Stockage en mémoire (réinitialisé à chaque démarrage)
module.exports = function creerDepot() {
  const cours = new Map();
  let prochainId = 1;
  const depot = {
    lister: () => [...cours.values()],
    lire: (id) => cours.get(id),
    creer(data) {
      const c = { id: prochainId++, ...data };
      cours.set(c.id, c);
      return c;
    },
    remplacer(id, data) {
      const c = { id, ...data };
      cours.set(id, c);
      return c;
    },
    supprimer: (id) => cours.delete(id),
  };
  depot.creer({ titre: 'Services Web', enseignant: 'Dr. Somda', volumeHoraire: 30, actif: true });
  return depot;
};
