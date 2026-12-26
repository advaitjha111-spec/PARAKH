-- Run as migration owner. Use a dedicated runtime login with table grants only.
CREATE SCHEMA IF NOT EXISTS parakh;
CREATE TABLE IF NOT EXISTS parakh.students (
  id uuid PRIMARY KEY, google_sub text NOT NULL UNIQUE,
  display_name text NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS parakh.sessions (
  digest text PRIMARY KEY, student uuid NOT NULL REFERENCES parakh.students ON DELETE CASCADE,
  cache_id uuid NOT NULL UNIQUE, expires timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS session_expiry ON parakh.sessions(expires);
CREATE TABLE IF NOT EXISTS parakh.runs (
  id uuid PRIMARY KEY, student uuid NOT NULL REFERENCES parakh.students ON DELETE CASCADE,
  created bigint NOT NULL, revision text NOT NULL, request text NOT NULL, body jsonb NOT NULL,
  failed boolean NOT NULL, revealed boolean NOT NULL DEFAULT false, UNIQUE(student,request)
);
CREATE INDEX IF NOT EXISTS recent_runs ON parakh.runs(student,revision,created DESC);
CREATE TABLE IF NOT EXISTS parakh.vivas (
  id uuid PRIMARY KEY, run_id uuid NOT NULL REFERENCES parakh.runs ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(), level text NOT NULL, step integer NOT NULL
);
CREATE INDEX IF NOT EXISTS viva_run ON parakh.vivas(run_id,created_at DESC);
