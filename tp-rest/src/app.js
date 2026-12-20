const express = require('express');
const swaggerUi = require('swagger-ui-express');
const openapi = require('./openapi.json');
const { HttpError, gestionErreurs } = require('./erreurs');
const coursRouter = require('./cours.routes');

// Interface Swagger personnalisée
openapi.info.description = 'TP Services Web : M1 Informatique (SIR), UJKZ.';
openapi.tags = [{ name: 'Cours', description: 'Gestion des cours universitaires' }];
for (const chemin of Object.values(openapi.paths))
  for (const verbe of ['get', 'post', 'put', 'patch', 'delete'])
    if (chemin[verbe]) chemin[verbe].tags = ['Cours'];

const optionsSwagger = {
  customSiteTitle: 'API Cours - UJKZ',
  customCss: `
    .swagger-ui .topbar { display: none }
    .swagger-ui .information-container { background: linear-gradient(135deg, #0f766e, #1e3a8a); padding: 0 20px; border-radius: 0 0 16px 16px }
    .swagger-ui .information-container .title, .swagger-ui .information-container p { color: #fff }
    .swagger-ui .information-container .info { margin: 0; padding: 28px 0 }
    .swagger-ui .opblock { border-radius: 10px }
    .swagger-ui .wrapper { max-width: 900px }
  `,
  swaggerOptions: { tryItOutEnabled: true, displayRequestDuration: true, defaultModelsExpandDepth: -1 },
};

function createApp() {
  const app = express();
  app.disable('x-powered-by'); // ne pas révéler la technologie utilisée
  app.use(express.json({ type: ['application/json', 'application/json-patch+json'] }));
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openapi, optionsSwagger));
  app.use('/api/cours', coursRouter(require('./depot')()));
  app.use((req, res, next) => next(new HttpError(404, 'Route non trouvée')));
  app.use(gestionErreurs);
  return app;
}
module.exports = createApp;
