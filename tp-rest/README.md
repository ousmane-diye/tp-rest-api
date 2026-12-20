# API REST de gestion de cours (Express)

Prérequis : Node.js 18 ou plus.

    npm install
    npm start        # http://localhost:8080/api/cours, Swagger sur /api-docs
    npm test         # tests automatisés
    ./demo.sh        # scénario curl (serveur lancé ; Git Bash sous Windows)

`postman_collection.json` : à importer dans Postman, puis « Run collection » sur un serveur fraîchement démarré.
Les données sont en mémoire : elles sont réinitialisées à chaque démarrage.
