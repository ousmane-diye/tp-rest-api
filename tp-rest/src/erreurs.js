class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

// Format d'erreur standard du TP : { error, timestamp }
function gestionErreurs(err, req, res, next) {
  let status = err.status || 500;
  let message = err.message;
  if (err.type === 'entity.parse.failed') message = 'JSON invalide';
  if (status >= 500) { console.error(err); message = 'Erreur interne du serveur'; }
  const corps = { error: message, timestamp: new Date().toISOString().slice(0, 19) };
  if (err.details) corps.details = err.details;
  res.status(status).json(corps);
}
module.exports = { HttpError, gestionErreurs };
