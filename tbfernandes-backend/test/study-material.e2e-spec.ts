import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types';
import { create, startApp } from './support/test-app';

describe('Study material note references', () => {
  let app: INestApplication<App>;
  beforeAll(async () => {
    app = await startApp();
  });
  afterAll(() => app.close());
  it('keeps whole-material and page references independent and preserves the note after unlinking', async () => {
    const http = request(app.getHttpServer());
    const root = '/api/v1/study-materials';
    const note = await create(app, '/api/v1/notes', {
      title: 'Resumo',
      body: 'Conceitos',
    });
    const image = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jrj8AAAAASUVORK5CYII=',
      'base64',
    );
    const upload = () =>
      http
        .post(root)
        .set('X-Client-Id', '019ad321-2345-7234-8321-123456789abc')
        .field('title', 'Figura')
        .field('kind', 'image')
        .attach('file', image, 'slide.png');
    const response = await upload().expect(201);
    expect((await upload().expect(201)).body).toEqual(response.body);
    const id = (response.body as { id: string }).id;
    const resource = root + '/' + id;
    const link = resource + '/links/' + note;
    for (const page of [null, 1, 1])
      await http.put(link).send({ page }).expect(204);
    await http
      .put(resource + '/progress')
      .send({ page: 1 })
      .expect(204);
    await http
      .put(resource + '/progress')
      .send({ page: 2 })
      .expect(404);
    const references = await http.get(root + '/notes/' + note).expect(200);
    expect(references.body).toEqual([
      { id, title: 'Figura', page: null },
      { id, title: 'Figura', page: 1 },
    ]);
    await http.delete(link).send({ page: 1 }).expect(204);
    const remaining = await http.get(resource + '/links').expect(200);
    expect(remaining.body).toEqual([{ note, page: null }]);
    await http.delete(link).send({ page: null }).expect(204);
    await http.get('/api/v1/notes/' + note).expect(200);
    expect((await http.get(resource + '/original').expect(200)).body).toEqual(
      image,
    );
  });
  it('edits details and deletes a material without removing its notes', async () => {
    const http = request(app.getHttpServer());
    const root = '/api/v1/study-materials';
    const note = await create(app, '/api/v1/notes', {
      title: 'Leitura',
      body: 'Texto',
    });
    const created = await http
      .post(root)
      .field('title', 'Rascunho')
      .field('kind', 'note')
      .field('note', note)
      .expect(201);
    const id = (created.body as { id: string }).id;
    const resource = root + '/' + id;
    await http
      .put(resource)
      .send({
        title: 'Resumo final',
        description: 'Revisado',
        discipline: 'Matemática',
        subject: 'Frações',
        tags: 'prova, prova, revisão',
        course: null,
      })
      .expect(204);
    const saved = (
      (await http.get(root).expect(200)).body as { id: string }[]
    ).find((material) => material.id === id);
    expect(saved).toMatchObject({
      title: 'Resumo final',
      description: 'Revisado',
      tags: ['prova', 'revisão'],
    });
    await http.put(resource).send({ title: '' }).expect(400);
    await http.delete(resource).expect(204);
    await http.delete(resource).expect(404);
    await http.get(resource + '/links').expect(200, []);
    await http.get('/api/v1/notes/' + note).expect(200);
  });
});
