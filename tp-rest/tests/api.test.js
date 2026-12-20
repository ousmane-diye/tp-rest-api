const test = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const createApp = require('../src/app');

const neuf = { titre: 'Architecture Logicielle', enseignant: 'Dr. Somda', volumeHoraire: 24, actif: true };
const patch = (app, ops, id = 1) =>
  request(app).patch(`/api/cours/${id}`).set('Content-Type', 'application/json-patch+json').send(JSON.stringify(ops));

test('POST : 201 + Location', async () => {
  const r = await request(createApp()).post('/api/cours').send(neuf).expect(201);
  assert.strictEqual(r.headers.location, '/api/cours/2');
});
test('GET liste et détail : 200', async () => {
  const app = createApp();
  await request(app).get('/api/cours').expect(200);
  await request(app).get('/api/cours/1').expect(200);
});
test('404 sur ressource inexistante', async () => {
  const r = await request(createApp()).get('/api/cours/99').expect(404);
  assert.strictEqual(r.body.error, 'Cours non trouvé');
  assert.ok(r.body.timestamp);
});
test('400 sur JSON invalide', async () => {
  const r = await request(createApp()).post('/api/cours').set('Content-Type', 'application/json').send('{"titre":').expect(400);
  assert.strictEqual(r.body.error, 'JSON invalide');
});
test('400 si volumeHoraire <= 0', async () => {
  await request(createApp()).post('/api/cours').send({ ...neuf, volumeHoraire: 0 }).expect(400);
});
test('PUT complet : 200, incomplet : 400', async () => {
  const app = createApp();
  await request(app).put('/api/cours/1').send({ id: 1, ...neuf }).expect(200);
  await request(app).put('/api/cours/1').send({ titre: 'x' }).expect(400);
});
test('PATCH modifie seulement les champs visés', async () => {
  const r = await patch(createApp(), [
    { op: 'replace', path: '/volumeHoraire', value: 40 },
    { op: 'replace', path: '/actif', value: false }]).expect(200);
  assert.deepStrictEqual(r.body, { id: 1, titre: 'Services Web', enseignant: 'Dr. Somda', volumeHoraire: 40, actif: false });
});
test('PATCH invalide : 400 et aucune modification', async () => {
  const app = createApp();
  await patch(app, [{ op: 'replace', path: '/titre', value: 'X' }, { op: 'replace', path: '/volumeHoraire', value: -1 }]).expect(400);
  await patch(app, [{ op: 'remove', path: '/titre' }]).expect(400);
  await patch(app, [{ op: 'replace', path: '/id', value: 7 }]).expect(400);
  await patch(app, [{ op: 'test', path: '/titre', value: 'faux' }]).expect(409);
  const r = await request(app).get('/api/cours/1');
  assert.strictEqual(r.body.titre, 'Services Web');
});
test('415 si mauvais Content-Type pour PATCH', async () => {
  await request(createApp()).patch('/api/cours/1').send([]).expect(415);
});
test('pagination et filtre', async () => {
  const app = createApp();
  await request(app).post('/api/cours').send({ ...neuf, actif: false });
  const r = await request(app).get('/api/cours?page=2&limit=1').expect(200);
  assert.strictEqual(r.body[0].id, 2);
  assert.strictEqual(r.headers['x-total-count'], '2');
  const f = await request(app).get('/api/cours?actif=false').expect(200);
  assert.strictEqual(f.body.length, 1);
  await request(app).get('/api/cours?limit=0').expect(400);
});
test('DELETE : 204 puis 404', async () => {
  const app = createApp();
  await request(app).delete('/api/cours/1').expect(204);
  await request(app).delete('/api/cours/1').expect(404);
});

test("406 si le client n'accepte pas le JSON", async () => {
  const r = await request(createApp()).get('/api/cours').set('Accept', 'text/html').expect(406);
  assert.ok(r.body.error);
  await request(createApp()).get('/api/cours').set('Accept', 'application/json').expect(200);
});
test('hypermédia : en-tête Link sur un cours', async () => {
  const r = await request(createApp()).get('/api/cours/1').expect(200);
  assert.match(r.headers.link, /<\/api\/cours\/1>; rel="self"/);
  assert.match(r.headers.link, /<\/api\/cours>; rel="collection"/);
});
test('hypermédia : liens de pagination prev et next', async () => {
  const app = createApp();
  await request(app).post('/api/cours').send(neuf);
  await request(app).post('/api/cours').send(neuf);
  const r = await request(app).get('/api/cours?page=2&limit=1').expect(200);
  assert.match(r.headers.link, /rel="prev"/);
  assert.match(r.headers.link, /rel="next"/);
  assert.match(r.headers.link, /<\/api\/cours\?page=3&limit=1>; rel="last"/);
});
test("l'en-tête X-Powered-By est supprimé", async () => {
  const r = await request(createApp()).get('/api/cours').expect(200);
  assert.strictEqual(r.headers['x-powered-by'], undefined);
});
