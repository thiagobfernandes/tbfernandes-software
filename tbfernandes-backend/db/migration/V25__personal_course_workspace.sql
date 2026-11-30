ALTER TABLE learning.course_content ADD COLUMN owner_id uuid;
CREATE INDEX course_owner_parent ON learning.course_content(owner_id,parent_id);
CREATE TABLE learning.archived_course (
  owner_id uuid NOT NULL,
  course_id uuid NOT NULL REFERENCES learning.course_content ON DELETE CASCADE,
  PRIMARY KEY(owner_id,course_id)
);
ALTER TABLE learning.study_material_page ADD COLUMN thumbnail bytea;
ALTER TABLE learning.course_content ADD COLUMN material_id uuid REFERENCES learning.study_material ON DELETE SET NULL;

ALTER TABLE learning.study_material_note
  ALTER COLUMN material_id DROP NOT NULL,
  ADD COLUMN content_id uuid REFERENCES learning.course_content ON DELETE CASCADE,
  ADD CHECK (num_nonnulls(material_id,content_id)=1 AND (page IS NULL OR material_id IS NOT NULL)),
  ADD UNIQUE (content_id,note_id);
INSERT INTO learning.study_material_note(content_id,note_id)
SELECT c.id,n.id FROM learning.course_content c JOIN knowledge.note n
  ON n.tags @> ARRAY['aula-' || replace(c.id::text,'-','')]
WHERE c.kind='lesson' AND c.owner_id IS NULL ON CONFLICT DO NOTHING;
