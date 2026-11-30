CREATE TABLE learning.study_material (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL,
  title varchar(200) NOT NULL,
  description text NOT NULL DEFAULT '',
  kind text NOT NULL CHECK (kind IN ('pdf','slides','pptx','image','link','note')),
  discipline text NOT NULL DEFAULT '',
  subject text NOT NULL DEFAULT '',
  tags text[] NOT NULL DEFAULT '{}',
  course_id uuid REFERENCES learning.course_content ON DELETE SET NULL,
  url text,
  filename text,
  original bytea,
  last_page integer NOT NULL DEFAULT 1 CHECK (last_page > 0),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX study_material_owner ON learning.study_material(owner_id, created_at DESC);
CREATE TABLE learning.study_material_page (
  material_id uuid REFERENCES learning.study_material ON DELETE CASCADE,
  page integer CHECK (page > 0),
  mime text NOT NULL,
  preview bytea NOT NULL,
  PRIMARY KEY(material_id,page)
);
CREATE TABLE learning.study_material_note (
  material_id uuid NOT NULL REFERENCES learning.study_material ON DELETE CASCADE,
  page integer,
  note_id uuid NOT NULL REFERENCES knowledge.note ON DELETE CASCADE,
  FOREIGN KEY(material_id,page) REFERENCES learning.study_material_page ON DELETE CASCADE,
  UNIQUE(material_id,page,note_id)
);
CREATE UNIQUE INDEX study_material_general_note ON learning.study_material_note(material_id,note_id) WHERE page IS NULL;
CREATE INDEX study_note_backlinks ON learning.study_material_note(note_id);
