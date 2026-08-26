CREATE TABLE users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  full_name TEXT,
  headline TEXT,
  phone TEXT,
  location TEXT,
  total_experience_months INTEGER NOT NULL DEFAULT 0,
  links TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(links)),
  preferred_roles TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(preferred_roles)),
  preferred_locations TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(preferred_locations)),
  minimum_salary INTEGER,
  profile_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (profile_status IN ('pending','extracting','structuring','ready','confirmed','failed')),
  profile_confirmed_at TEXT,
  auto_prepare_enabled INTEGER NOT NULL DEFAULT 0 CHECK (auto_prepare_enabled IN (0,1)),
  auto_prepare_threshold INTEGER NOT NULL DEFAULT 75,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX idx_sessions_user ON sessions(user_id);
CREATE INDEX idx_sessions_expires ON sessions(expires_at);

CREATE TABLE resumes (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  r2_key TEXT NOT NULL,
  filename TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  extracted_text TEXT,
  page_cursor INTEGER NOT NULL DEFAULT 0,
  parse_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (parse_status IN ('pending','extracting','extracted','structuring','ready','failed')),
  parse_error TEXT,
  attempts INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0,1)),
  uploaded_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX idx_resumes_user ON resumes(user_id);
CREATE INDEX idx_resumes_status ON resumes(parse_status);

CREATE TABLE skills (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  normalized TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL
);
CREATE INDEX idx_skills_normalized ON skills(normalized);

CREATE TABLE user_skills (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  skill_id TEXT NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
  source TEXT NOT NULL DEFAULT 'parsed' CHECK (source IN ('parsed','user')),
  confidence REAL NOT NULL DEFAULT 1.0,
  years_experience REAL,
  PRIMARY KEY (user_id, skill_id)
);

CREATE TABLE user_experiences (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  organisation TEXT NOT NULL,
  title TEXT NOT NULL,
  location TEXT,
  started_on TEXT,
  ended_on TEXT,
  is_current INTEGER NOT NULL DEFAULT 0 CHECK (is_current IN (0,1)),
  summary TEXT,
  source TEXT NOT NULL DEFAULT 'parsed' CHECK (source IN ('parsed','user')),
  sort_order INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX idx_experiences_user ON user_experiences(user_id);

CREATE TABLE user_educations (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  institution TEXT NOT NULL,
  qualification TEXT,
  field_of_study TEXT,
  started_on TEXT,
  ended_on TEXT,
  source TEXT NOT NULL DEFAULT 'parsed' CHECK (source IN ('parsed','user')),
  sort_order INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX idx_educations_user ON user_educations(user_id);

CREATE TABLE companies (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  normalized_name TEXT NOT NULL UNIQUE,
  website TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX idx_companies_normalized ON companies(normalized_name);

CREATE TABLE job_sources (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('greenhouse','lever')),
  board_token TEXT NOT NULL,
  company_id TEXT REFERENCES companies(id) ON DELETE SET NULL,
  label TEXT NOT NULL,
  is_enabled INTEGER NOT NULL DEFAULT 1 CHECK (is_enabled IN (0,1)),
  interval_minutes INTEGER NOT NULL DEFAULT 360,
  cursor TEXT,
  last_run_at TEXT,
  next_run_at TEXT,
  last_error TEXT,
  consecutive_failures INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  UNIQUE (kind, board_token)
);
CREATE INDEX idx_job_sources_due ON job_sources(is_enabled, next_run_at);

CREATE TABLE jobs (
  id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  normalized_title TEXT NOT NULL,
  location TEXT,
  normalized_location TEXT,
  is_remote INTEGER NOT NULL DEFAULT 0 CHECK (is_remote IN (0,1)),
  employment_type TEXT,
  seniority TEXT,
  min_experience_months INTEGER,
  salary_min INTEGER,
  salary_max INTEGER,
  salary_currency TEXT,
  description TEXT,
  apply_url TEXT NOT NULL,
  dedup_key TEXT NOT NULL,
  embedding TEXT CHECK (embedding IS NULL OR json_valid(embedding)),
  posted_at TEXT,
  first_seen_at TEXT NOT NULL,
  last_seen_at TEXT NOT NULL,
  is_open INTEGER NOT NULL DEFAULT 1 CHECK (is_open IN (0,1))
);
CREATE UNIQUE INDEX idx_jobs_dedup ON jobs(dedup_key);
CREATE INDEX idx_jobs_company ON jobs(company_id);
CREATE INDEX idx_jobs_open ON jobs(is_open, posted_at);

CREATE TABLE job_source_links (
  job_id TEXT NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  source_id TEXT NOT NULL REFERENCES job_sources(id) ON DELETE CASCADE,
  external_id TEXT NOT NULL,
  raw_url TEXT,
  first_seen_at TEXT NOT NULL,
  last_seen_at TEXT NOT NULL,
  PRIMARY KEY (source_id, external_id)
);
CREATE INDEX idx_job_source_links_job ON job_source_links(job_id);

CREATE TABLE job_skills (
  job_id TEXT NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  skill_id TEXT NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
  PRIMARY KEY (job_id, skill_id)
);

CREATE TABLE job_scores (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  job_id TEXT NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  score INTEGER NOT NULL,
  breakdown TEXT NOT NULL CHECK (json_valid(breakdown)),
  reasons TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(reasons)),
  scored_at TEXT NOT NULL,
  PRIMARY KEY (user_id, job_id)
);
CREATE INDEX idx_job_scores_feed ON job_scores(user_id, score DESC);

CREATE TABLE applications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  job_id TEXT NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'preparing'
    CHECK (status IN ('preparing','ready','submitted','failed','skipped')),
  submitter TEXT NOT NULL DEFAULT 'handoff' CHECK (submitter IN ('handoff','api')),
  resume_id TEXT REFERENCES resumes(id) ON DELETE SET NULL,
  answers TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(answers)),
  requirements TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(requirements)),
  ineligible_reason TEXT,
  prepared_at TEXT,
  submitted_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE (user_id, job_id)
);
CREATE INDEX idx_applications_user ON applications(user_id, status);

CREATE TABLE application_events (
  id TEXT PRIMARY KEY,
  application_id TEXT NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  detail TEXT CHECK (detail IS NULL OR json_valid(detail)),
  created_at TEXT NOT NULL
);
CREATE INDEX idx_application_events_app ON application_events(application_id);

CREATE TABLE task_records (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  payload TEXT NOT NULL CHECK (json_valid(payload)),
  status TEXT NOT NULL DEFAULT 'queued'
    CHECK (status IN ('queued','running','done','failed')),
  attempts INTEGER NOT NULL DEFAULT 0,
  last_error TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX idx_task_records_stalled ON task_records(status, updated_at);

CREATE TABLE quota_usage (
  resource TEXT NOT NULL,
  day TEXT NOT NULL,
  used INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (resource, day)
);

CREATE TABLE ai_cache (
  content_hash TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  result TEXT NOT NULL CHECK (json_valid(result)),
  created_at TEXT NOT NULL
);

CREATE TABLE rate_limits (
  bucket TEXT NOT NULL,
  window_start TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (bucket, window_start)
);
