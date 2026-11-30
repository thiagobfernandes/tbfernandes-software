import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types';
import { randomUUID } from 'node:crypto';
import { OwnerContext } from '../src/common/application';
import { create, startApp } from './support/test-app';

describe('Course library', () => {
  let app: INestApplication<App>;
  beforeAll(async () => {
    app = await startApp();
  });
  afterAll(() => app.close());
  it('keeps IDs, positions and completed lessons across imports and retries', async () => {
    const http = request(app.getHttpServer());
    const base = '/api/v1/course-library';
    await http.post(base + '/imports').expect(201);
    const first = await http.get(base).expect(200);
    const byKey = (key: string) =>
      (first.body.items as { key: string; id: string }[]).find(
        (item) => item.key === key,
      )!.id;
    const activity = {
      id: '12345678-1234-4234-9234-123456789012',
      seconds: 42,
      completed: true,
    };
    for (let retry = 0; retry < 2; retry++) {
      await http
        .put(base + '/lessons/' + byKey('addition'))
        .send(activity)
        .expect(204);
      await http
        .post(base + '/exercises/' + byKey('addition-practice') + '/attempts')
        .send({ id: activity.id, seconds: 3, answer: '13' })
        .expect(201);
    }
    await http
      .put(base + '/videos/' + byKey('addition-video'))
      .send({ seconds: 12, id: activity.id, sequence: 1, watched: 5 })
      .expect(204);
    await http.post(base + '/imports').expect(201);
    const again = await http.get(base).expect(200);
    expect(again.body.items).toHaveLength(first.body.items.length);
    expect(again.body.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: byKey('addition'), completed: true }),
        expect.objectContaining({ id: byKey('addition-video'), position: 12 }),
      ]),
    );
    expect(again.body.stats).toMatchObject({
      seconds: 42,
      correct: 1,
      attempts: 1,
    });
  });
});

describe('personal course workspace', () => {
  let app: INestApplication<App>;
  let owner: string;
  const firstOwner = randomUUID();
  const root = '/api/v1/course-library';
  beforeAll(async () => {
    owner = firstOwner;
    app = await startApp({}, (builder) =>
      builder
        .overrideProvider(OwnerContext)
        .useValue({ currentOwnerId: () => owner }),
    );
  });
  afterAll(() => app.close());
  it('keeps personal trees private, preserves progress on edits and archives per owner', async () => {
    const http = request(app.getHttpServer());
    const ids = Array.from({ length: 5 }, () => randomUUID());
    const kinds = ['course', 'unit', 'topic', 'lesson', 'article'];
    for (const [index, kind] of kinds.entries()) {
      await http
        .put(root + '/content/' + ids[index])
        .send({
          kind,
          parent: ids[index - 1] ?? null,
          title: kind,
          order: index,
        })
        .expect(204);
    }
    const course = ids[0],
      lesson = ids[3];
    await http
      .put(root + '/lessons/' + lesson)
      .send({ id: randomUUID(), seconds: 12, completed: true })
      .expect(204);
    await http
      .put(root + '/content/' + course)
      .send({ kind: 'course', title: 'Novo título', parent: null, order: 1 })
      .expect(204);
    await http
      .put(root + '/courses/' + course + '/archive')
      .send({ archived: true })
      .expect(204);
    const note = await create(app, '/api/v1/notes', {
      title: 'Nota pessoal',
      body: 'Texto',
    });
    const link = root + '/content/' + lesson + '/links/' + note;
    await http.put(link).expect(204);
    await http.put(link).expect(204);
    expect(
      (await http.get(root + '/content/' + lesson + '/links')).body,
    ).toEqual([{ note, page: null }]);
    const library = await http.get(root).expect(200);
    expect(library.body.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: course,
          personal: true,
          archived: true,
          title: 'Novo título',
        }),
        expect.objectContaining({ id: lesson, completed: true }),
      ]),
    );
    owner = randomUUID();
    expect((await http.get(root)).body.items).not.toEqual(
      expect.arrayContaining([expect.objectContaining({ id: course })]),
    );
    await http
      .put(root + '/content/' + course)
      .send({ kind: 'course', parent: null, title: 'Inválido', order: 0 })
      .expect(404);
    await http
      .put(root + '/lessons/' + lesson)
      .send({ id: randomUUID(), seconds: 0, completed: true })
      .expect(404);
    await http.put(link).expect(404);
  });
});
