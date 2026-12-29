PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS accounts (
 id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE COLLATE NOCASE, password_hash TEXT NOT NULL,
 recovery_email TEXT NOT NULL COLLATE NOCASE, recovery_verified_at TEXT,
 status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','suspended','closed')),
 created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS pending_signups (
 id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE COLLATE NOCASE, password_hash TEXT NOT NULL,
 recovery_email TEXT NOT NULL COLLATE NOCASE, verify_hash TEXT NOT NULL UNIQUE, expires_at TEXT NOT NULL, created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
 id TEXT PRIMARY KEY, account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
 token_hash TEXT NOT NULL UNIQUE, expires_at TEXT NOT NULL, created_at TEXT NOT NULL, last_seen_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_account_idx ON sessions(account_id);
CREATE TABLE IF NOT EXISTS email_tokens (
 id TEXT PRIMARY KEY, account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
 token_hash TEXT NOT NULL UNIQUE, purpose TEXT NOT NULL CHECK(purpose IN ('verify_recovery','password_reset')), target_email TEXT,
 expires_at TEXT NOT NULL, consumed_at TEXT, created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS mail_messages (
 id TEXT PRIMARY KEY, account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
 direction TEXT NOT NULL CHECK(direction IN ('inbound','outbound')), folder TEXT NOT NULL DEFAULT 'inbox',
 sender TEXT NOT NULL, recipients_json TEXT NOT NULL, subject TEXT NOT NULL DEFAULT '',
 text_body TEXT NOT NULL DEFAULT '', html_body TEXT NOT NULL DEFAULT '', message_id TEXT, in_reply_to TEXT,
 references_json TEXT NOT NULL DEFAULT '[]', has_attachments INTEGER NOT NULL DEFAULT 0,
 attachment_count INTEGER NOT NULL DEFAULT 0, received_at TEXT NOT NULL, read_at TEXT, starred_at TEXT, deleted_at TEXT
);
CREATE INDEX IF NOT EXISTS mail_messages_account_folder_date ON mail_messages(account_id,folder,received_at DESC);
CREATE TABLE IF NOT EXISTS auth_rate_limits (
 bucket TEXT PRIMARY KEY, hits INTEGER NOT NULL, window_started_at INTEGER NOT NULL
);
