CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT users_email_lowercase CHECK (email = LOWER(email))
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email_lower ON users (LOWER(email));

CREATE TABLE IF NOT EXISTS sessions (
  sid VARCHAR NOT NULL PRIMARY KEY,
  sess JSON NOT NULL,
  expire TIMESTAMP(6) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_sessions_expire ON sessions (expire);
CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions (((sess->>'userId')::INTEGER));

CREATE TABLE IF NOT EXISTS password_reset_codes (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  code CHAR(6) NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ DEFAULT NULL,
  invalidated_at TIMESTAMPTZ DEFAULT NULL,
  failed_attempts INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT reset_code_six_digits CHECK (code ~ '^[0-9]{6}$')
);

CREATE INDEX IF NOT EXISTS idx_reset_codes_user_id ON password_reset_codes (user_id);

INSERT INTO users (first_name, last_name, email, password_hash, created_at)
VALUES
  (
    'Paul',
    'Martin',
    'paul.martin@exemple.fr',
    '$2b$12$JQ8p4OxEC62Nb3cve/iCj.b9LzXVL1c.Sks2fHt.Ye06xXqIcZL2.',
    NOW() - INTERVAL '45 days'
  ),
  (
    'Claire',
    'Dupont',
    'claire.dupont@exemple.fr',
    '$2b$12$5DDEByXvzYMXaFf1LrNheOCIKcK7kMRT3n7.x2k/4zKtyTOfXaZLK',
    NOW() - INTERVAL '12 days'
  )
ON CONFLICT (email) DO NOTHING;
