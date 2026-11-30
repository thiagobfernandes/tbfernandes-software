import { Injectable } from '@nestjs/common';
import { TransactionalManager } from '../../../../infrastructure/database/transactions';
import { NotFoundError } from '../../../../common/domain';
import {
  CourseRepository,
  type Activity,
  type Playback,
} from '../../domain/course-repository';
import type {
  CatalogItem,
  PersonalContent,
  ContentKind,
  ContentMetadata,
} from '../../domain/course-content';

import { parentKinds, personalMetadata } from '../../domain/course-content';

@Injectable()
export class SqlCourseRepository extends CourseRepository {
  constructor(private readonly db: TransactionalManager) {
    super();
  }

  async importItem(provider: string, item: CatalogItem, order: number) {
    await this.db.manager.query(
      `INSERT INTO learning.course_content AS cur
      (provider,content_key,parent_id,kind,title,sort_order,metadata) VALUES ($1,$2,
      (SELECT id FROM learning.course_content WHERE provider=$1 AND content_key=$3),$4,$5,$6,$7)
      ON CONFLICT(provider,content_key) DO UPDATE SET parent_id=excluded.parent_id,kind=excluded.kind,
      title=excluded.title,sort_order=excluded.sort_order,metadata=excluded.metadata,updated_at=now()
      WHERE (cur.parent_id,cur.kind,cur.title,cur.sort_order,cur.metadata) IS DISTINCT FROM
      (excluded.parent_id,excluded.kind,excluded.title,excluded.sort_order,excluded.metadata)`,
      [
        provider,
        item.key,
        item.parent ?? null,
        item.kind,
        item.title,
        order,
        item.metadata,
      ],
    );
  }
  async logImport(
    owner: string,
    provider: string,
    imported: number,
    failed: number,
  ) {
    await this.db.manager.query(
      'INSERT INTO learning.content_import_job(owner_id,provider,imported,failed) VALUES ($1,$2,$3,$4)',
      [owner, provider, imported, failed],
    );
  }
  async library(owner: string) {
    const items: unknown[] = await this.db.manager.query(
      `SELECT content.id,parent_id AS parent,content_key AS key,kind,title,sort_order AS "order", content.owner_id IS NOT NULL AS personal,
      EXISTS(SELECT 1 FROM learning.archived_course WHERE owner_id=$1 AND course_id=content.id) AS archived,
      (metadata - 'answer' - 'explanation') || jsonb_strip_nulls(jsonb_build_object('material',content.material_id)) AS metadata, coalesce(completed,false) AS completed,
      progress.updated_at AS "lastAccess", coalesce(position,0) AS position
      FROM learning.course_content content LEFT JOIN learning.lesson_progress progress
      ON progress.lesson_id=content.id AND progress.owner_id=$1 LEFT JOIN LATERAL
      (SELECT position FROM learning.video_progress WHERE resource_id=content.id AND owner_id=$1
       ORDER BY updated_at DESC LIMIT 1) video ON true WHERE content.owner_id IS NULL OR content.owner_id=$1 ORDER BY provider,sort_order,content_key`,
      [owner],
    );
    const [stats] = await this.db.manager.query<
      { seconds: number; correct: number; attempts: number }[]
    >(
      `SELECT
      (SELECT coalesce(sum(seconds),0) FROM learning.study_session WHERE owner_id=$1) AS seconds,
      count(*) FILTER(WHERE correct) AS correct, count(*) AS attempts FROM learning.exercise_attempt WHERE owner_id=$1`,
      [owner],
    );
    const reviews: unknown[] = await this.db.manager.query(
      `SELECT review.lesson,review.title FROM (
      SELECT DISTINCT ON (attempt.resource_id) content.parent_id AS lesson,content.title,
        attempt.correct,attempt.created_at FROM learning.exercise_attempt attempt
      JOIN learning.course_content content ON content.id=attempt.resource_id
      WHERE attempt.owner_id=$1 ORDER BY attempt.resource_id,attempt.created_at DESC,attempt.id DESC
      ) review WHERE NOT review.correct ORDER BY review.created_at`,
      [owner],
    );
    return { items, stats, reviews };
  }
  async noteLinks(owner: string, content: string) {
    return this.db.manager.query<{ note: string; page: null }[]>(
      `SELECT n.id AS note,NULL AS page FROM learning.study_material_note l
       JOIN knowledge.note n ON n.id=l.note_id
       JOIN learning.course_content c ON c.id=l.content_id
       WHERE c.id=$1 AND n.owner_id=$2 AND (c.owner_id=$2 OR c.owner_id IS NULL) ORDER BY n.created_at`,
      [content, owner],
    );
  }
  async setNoteLink(
    owner: string,
    content: string,
    note: string,
    link: boolean,
  ) {
    if (!link) {
      await this.db.manager.query(
        `DELETE FROM learning.study_material_note l USING knowledge.note n
        WHERE l.content_id=$1 AND l.note_id=$2 AND n.id=l.note_id AND n.owner_id=$3`,
        [content, note, owner],
      );
      return;
    }
    const rows = await this.db.manager.query<{ note_id: string }[]>(
      `INSERT INTO learning.study_material_note(content_id,note_id)
      SELECT c.id,n.id FROM learning.course_content c JOIN knowledge.note n ON n.id=$2 AND n.owner_id=$3
      WHERE c.id=$1 AND (c.owner_id=$3 OR c.owner_id IS NULL) AND c.kind IN ('course','unit','topic','lesson')
      ON CONFLICT(content_id,note_id) DO UPDATE SET content_id=excluded.content_id RETURNING note_id`,
      [content, note, owner],
    );
    if (!rows.length) throw new NotFoundError('O vínculo', note);
  }
  async saveContent(owner: string, id: string, input: PersonalContent) {
    const metadata = personalMetadata(input);
    const rows = await this.db.manager.query<{ id: string }[]>(
      `INSERT INTO learning.course_content AS cur
       (id,provider,owner_id,content_key,parent_id,kind,title,sort_order,metadata,material_id)
       SELECT $1::uuid,'personal',$2::uuid,$1::uuid::text,$3::uuid,$4,$5,$6,$7,$9
       WHERE (($3 IS NULL AND $4='course') OR EXISTS (
         SELECT 1 FROM learning.course_content WHERE id=$3 AND owner_id=$2 AND kind=$8))
       AND ($9::uuid IS NULL OR EXISTS (SELECT 1 FROM learning.study_material WHERE id=$9 AND owner_id=$2))
       ON CONFLICT(id) DO UPDATE SET title=excluded.title,sort_order=excluded.sort_order,
       metadata=excluded.metadata,material_id=excluded.material_id,updated_at=now()
       WHERE cur.owner_id=$2 AND cur.kind=excluded.kind AND cur.parent_id IS NOT DISTINCT FROM excluded.parent_id
       RETURNING id`,
      [
        id,
        owner,
        input.parent,
        input.kind,
        input.title,
        input.order,
        metadata,
        parentKinds[input.kind] ?? null,
        input.material ?? null,
      ],
    );
    if (!rows.length) throw new NotFoundError('O conteúdo', id);
  }

  async archive(owner: string, id: string, archived: boolean) {
    await this.resource(owner, id, ['course']);
    if (archived) {
      await this.db.manager.query(
        'INSERT INTO learning.archived_course VALUES ($1,$2) ON CONFLICT DO NOTHING',
        [owner, id],
      );
    } else {
      await this.db.manager.query(
        'DELETE FROM learning.archived_course WHERE owner_id=$1 AND course_id=$2',
        [owner, id],
      );
    }
  }
  async resource(owner: string, id: string, kinds: ContentKind[]) {
    const [row] = await this.db.manager.query<{ metadata: ContentMetadata }[]>(
      'SELECT metadata FROM learning.course_content WHERE id=$1 AND kind=ANY($2) AND (owner_id IS NULL OR owner_id=$3)',
      [id, kinds, owner],
    );
    if (!row) throw new NotFoundError('O conteúdo', id);
    return row.metadata;
  }
  async visit(owner: string, lesson: string, activity: Activity) {
    await this.db.manager.query(
      `INSERT INTO learning.study_session AS session (id,owner_id,lesson_id,seconds) VALUES ($1,$2,$3,$4)
      ON CONFLICT(owner_id,id) DO UPDATE SET seconds=greatest(session.seconds,excluded.seconds),updated_at=now()
      WHERE session.lesson_id=excluded.lesson_id`,
      [activity.id, owner, lesson, activity.seconds],
    );
    await this.db.manager.query(
      `INSERT INTO learning.lesson_progress AS progress(owner_id,lesson_id,completed) VALUES($1,$2,$3)
      ON CONFLICT(owner_id,lesson_id) DO UPDATE SET completed=progress.completed OR excluded.completed,updated_at=now()`,
      [owner, lesson, activity.completed],
    );
  }
  async position(owner: string, resource: string, playback: Playback) {
    await this.db.manager.query(
      `INSERT INTO learning.video_progress AS video(owner_id,resource_id,session_id,position,watched,sequence)
      VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT(owner_id,resource_id,session_id) DO UPDATE SET
      position=excluded.position,watched=greatest(video.watched,excluded.watched),sequence=excluded.sequence,updated_at=now()
      WHERE excluded.sequence > video.sequence`,
      [
        owner,
        resource,
        playback.id,
        playback.seconds,
        playback.watched,
        playback.sequence,
      ],
    );
  }
  async attempt(
    owner: string,
    resource: string,
    id: string,
    answer: string,
    correct: boolean,
    seconds: number,
  ) {
    const [saved] = await this.db.manager.query<{ correct: boolean }[]>(
      `INSERT INTO learning.exercise_attempt AS attempt
      (id,owner_id,resource_id,answer,correct,seconds) VALUES($1,$2,$3,$4,$5,$6)
      ON CONFLICT(owner_id,id) DO UPDATE SET id=attempt.id WHERE attempt.resource_id=excluded.resource_id RETURNING correct`,
      [id, owner, resource, answer, correct, seconds],
    );
    if (!saved) throw new NotFoundError('A tentativa', id);
    return saved.correct;
  }
}
