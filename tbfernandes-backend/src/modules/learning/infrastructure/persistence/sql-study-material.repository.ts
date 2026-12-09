import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { TransactionalManager } from '../../../../infrastructure/database/transactions';
import {
  StudyMaterialRepository,
  type Upload,
  type MaterialAsset,
  type MaterialInput,
  type Details,
} from '../../domain/study-material';
function parseTags(tags: string) {
  return [
    ...new Set(
      tags
        .split(',')
        .map((tag) => tag.trim())
        .filter(Boolean),
    ),
  ];
}
@Injectable()
export class SqlStudyMaterialRepository extends StudyMaterialRepository {
  constructor(private db: TransactionalManager) {
    super();
  }
  list(owner: string) {
    return this.db.manager.query<unknown[]>(
      `SELECT id,title,description,kind,discipline,subject,tags,course_id AS course,url,filename,last_page AS "lastPage",
      (SELECT count(*)::int FROM learning.study_material_page WHERE material_id=m.id) AS pages
      FROM learning.study_material m WHERE owner_id=$1 ORDER BY created_at DESC`,
      [owner],
    );
  }
  async find(owner: string, id: string) {
    const [material] = await this.db.manager.query<{ id: string }[]>(
      'SELECT id FROM learning.study_material WHERE owner_id=$1 AND id=$2',
      [owner, id],
    );
    return material;
  }
  async insert(
    owner: string,
    id: string,
    input: MaterialInput,
    file: Upload | undefined,
    pages: MaterialAsset[],
  ) {
    await this.assertCourse(owner, input.course);
    const [material] = await this.db.manager.query<{ id: string }[]>(
      `INSERT INTO learning.study_material
        (owner_id,title,description,kind,discipline,subject,tags,course_id,url,filename,original,id)
        VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) ON CONFLICT(id) DO NOTHING RETURNING id`,
      [
        owner,
        input.title,
        input.description,
        input.kind,
        input.discipline,
        input.subject,
        parseTags(input.tags),
        input.course,
        input.url,
        file?.originalname,
        file?.buffer,
        id,
      ],
    );
    if (!material) return undefined;
    for (const [index, page] of pages.entries())
      await this.db.manager.query(
        'INSERT INTO learning.study_material_page(material_id,page,mime,preview,thumbnail) VALUES($1,$2,$3,$4,$5)',
        [material.id, index + 1, page.mime, page.data, page.thumbnail ?? null],
      );

    return material;
  }
  private async assertCourse(owner: string, course?: string | null) {
    if (!course) return;
    const rows = await this.db.manager.query<{ id: string }[]>(
      "SELECT id FROM learning.course_content WHERE id=$1 AND kind='course' AND (owner_id IS NULL OR owner_id=$2)",
      [course, owner],
    );
    if (!rows.length) throw new BadRequestException('Curso indisponível.');
  }
  async edit(owner: string, id: string, input: Details) {
    await this.assertCourse(owner, input.course);
    const rows = await this.db.manager.query<{ id: string }[]>(
      `WITH saved AS (UPDATE learning.study_material SET title=$3,description=$4,discipline=$5,subject=$6,tags=$7,course_id=$8
      WHERE id=$1 AND owner_id=$2 RETURNING id) SELECT id FROM saved`,
      [
        id,
        owner,
        input.title,
        input.description,
        input.discipline,
        input.subject,
        parseTags(input.tags),
        input.course,
      ],
    );
    if (!rows.length) throw new NotFoundException();
  }
  async remove(owner: string, id: string) {
    const rows = await this.db.manager.query<{ id: string }[]>(
      `WITH removed AS (DELETE FROM learning.study_material WHERE id=$1 AND owner_id=$2 RETURNING id) SELECT id FROM removed`,
      [id, owner],
    );
    if (!rows.length) throw new NotFoundException();
  }
  async links(owner: string, id: string) {
    return this.db.manager.query<unknown[]>(
      `SELECT l.note_id AS note,l.page FROM learning.study_material_note l
      JOIN learning.study_material m ON m.id=l.material_id WHERE m.id=$1 AND m.owner_id=$2 ORDER BY l.page NULLS FIRST`,
      [id, owner],
    );
  }
  async backlinks(owner: string, note: string) {
    const rows = await this.db.manager.query<
      {
        id: string;
        title: string;
        page: number | null;
        context: string | null;
        course: string | null;
      }[]
    >(
      `SELECT m.id,m.title,l.page, NULL::text AS context,NULL::uuid AS course FROM learning.study_material_note l JOIN learning.study_material m ON m.id=l.material_id
      WHERE l.note_id=$1 AND m.owner_id=$2 UNION ALL
      SELECT c.id,c.title,NULL, c.kind, root.id FROM learning.study_material_note l
      JOIN knowledge.note n ON n.id=l.note_id
      JOIN learning.course_content c ON c.id=l.content_id
      LEFT JOIN learning.course_content a ON a.id=c.parent_id
      LEFT JOIN learning.course_content b ON b.id=a.parent_id
      LEFT JOIN learning.course_content d ON d.id=b.parent_id
      JOIN learning.course_content root ON root.id=coalesce(d.id,b.id,a.id,c.id)
      WHERE l.note_id=$1 AND n.owner_id=$2 AND (c.owner_id IS NULL OR c.owner_id=$2)
      ORDER BY title,page NULLS FIRST`,
      [note, owner],
    );
    return rows.map(({ context, course, ...reference }) =>
      context ? { ...reference, context, course } : reference,
    );
  }
  async link(owner: string, id: string, note: string, page: number | null) {
    const rows = await this.db.manager.query<{ id: string }[]>(
      `SELECT m.id FROM learning.study_material m JOIN knowledge.note n ON m.owner_id=n.owner_id
      WHERE m.owner_id=$1 AND m.id=$2 AND n.id=$3 AND ($4::integer IS NULL OR EXISTS(SELECT 1 FROM learning.study_material_page WHERE material_id=m.id AND page=$4))`,
      [owner, id, note, page],
    );
    if (!rows.length)
      throw new NotFoundException('Material, página ou nota indisponível.');
    await this.db.manager.query(
      'INSERT INTO learning.study_material_note(material_id,note_id,page) VALUES($1,$2,$3) ON CONFLICT DO NOTHING',
      [id, note, page],
    );
  }
  async unlink(owner: string, id: string, note: string, page: number | null) {
    await this.db.manager.query(
      `DELETE FROM learning.study_material_note l USING learning.study_material m WHERE m.owner_id=$1 AND m.id=$2 AND l.material_id=m.id AND l.note_id=$3 AND l.page IS NOT DISTINCT FROM $4::int`,
      [owner, id, note, page],
    );
  }
  async progress(owner: string, id: string, page: number) {
    const rows = await this.db.manager.query<{ id: string }[]>(
      `WITH saved AS (UPDATE learning.study_material m SET last_page=$3 WHERE owner_id=$1 AND id=$2 AND EXISTS
      (SELECT 1 FROM learning.study_material_page WHERE material_id=m.id AND page=$3) RETURNING id) SELECT id FROM saved`,
      [owner, id, page],
    );
    if (!rows.length) throw new NotFoundException();
  }
  async asset(owner: string, id: string, page?: number, thumbnail = false) {
    const [row] = await this.db.manager.query<
      { data: Buffer; mime: string; filename?: string }[]
    >(
      page !== undefined
        ? `SELECT ${thumbnail ? 'coalesce(p.thumbnail,p.preview)' : 'p.preview'} AS data,p.mime FROM learning.study_material_page p JOIN learning.study_material m ON m.id=p.material_id WHERE owner_id=$1 AND m.id=$2 AND p.page=$3`
        : "SELECT original AS data,'application/octet-stream' AS mime,filename FROM learning.study_material WHERE owner_id=$1 AND id=$2 AND original IS NOT NULL",
      page !== undefined ? [owner, id, page] : [owner, id],
    );
    if (!row) throw new NotFoundException();
    return row;
  }
}
