CREATE TABLE learning.course_content (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider text NOT NULL,
  content_key text NOT NULL,
  parent_id uuid REFERENCES learning.course_content(id),
  kind text NOT NULL CHECK(kind IN ('course','unit','topic','lesson','article','video','exercise','quiz','external_resource')),
  title text NOT NULL,
  sort_order integer NOT NULL,
  metadata jsonb NOT NULL,
  imported_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(provider, content_key)
);
CREATE INDEX course_children ON learning.course_content(parent_id,sort_order);
CREATE TABLE learning.content_import_job (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), owner_id uuid NOT NULL, provider text NOT NULL,
  imported integer NOT NULL, failed integer NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE learning.lesson_progress (
  owner_id uuid NOT NULL, lesson_id uuid NOT NULL REFERENCES learning.course_content(id),
  completed boolean NOT NULL DEFAULT false, updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(owner_id,lesson_id)
);
CREATE TABLE learning.study_session (
  id uuid NOT NULL, owner_id uuid NOT NULL, lesson_id uuid NOT NULL REFERENCES learning.course_content(id),
  seconds integer NOT NULL CHECK(seconds >= 0), updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(owner_id,id)
);
CREATE TABLE learning.video_progress (
  owner_id uuid NOT NULL, resource_id uuid NOT NULL REFERENCES learning.course_content(id),
  session_id uuid NOT NULL, sequence integer NOT NULL CHECK(sequence >= 0),
  watched integer NOT NULL CHECK(watched >= 0), position integer NOT NULL CHECK(position >= 0),
  updated_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(owner_id,resource_id,session_id)
);
CREATE TABLE learning.exercise_attempt (
  id uuid NOT NULL, owner_id uuid NOT NULL, resource_id uuid NOT NULL REFERENCES learning.course_content(id),
  answer text NOT NULL, correct boolean NOT NULL, seconds integer NOT NULL CHECK(seconds >= 0),
  created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(owner_id,id)
);
