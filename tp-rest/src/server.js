const createApp = require('./app');
const port = process.env.PORT || 8080;
createApp().listen(port, () => {
  console.log(`API : http://localhost:${port}/api/cours`);
  console.log(`Swagger : http://localhost:${port}/api-docs`);
});
