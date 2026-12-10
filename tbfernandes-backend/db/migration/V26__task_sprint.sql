CREATE TABLE work.sprint
(
  id         uuid PRIMARY KEY,
  owner_id   uuid         NOT NULL,
  project_id uuid         NOT NULL REFERENCES work.project (id) ON DELETE CASCADE,
  name       varchar(120) NOT NULL,
  goal       varchar(500),
  start_date date         NOT NULL,
  end_date   date         NOT NULL,
  created_at timestamptz  NOT NULL DEFAULT now(),
  updated_at timestamptz  NOT NULL DEFAULT now(),
  version    bigint       NOT NULL DEFAULT 0,
  CHECK (end_date >= start_date)
);
CREATE INDEX sprint_owner_project ON work.sprint (owner_id, project_id, start_date);

ALTER TABLE work.task ADD COLUMN sprint_id uuid REFERENCES work.sprint (id) ON DELETE SET NULL;
CREATE INDEX task_sprint ON work.task (sprint_id);
