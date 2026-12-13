CREATE TABLE users(
  id CHAR(36) PRIMARY KEY,
  username VARCHAR(32) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL
);

CREATE TABLE workspaces(
  id CHAR(36) PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  name VARCHAR(64) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id)
    REFERENCES users(id)
    ON DELETE CASCADE
);

CREATE TABLE sticky_notes(
  id CHAR(36) PRIMARY KEY,
  workspace_id CHAR(36) NOT NULL,
  content TEXT NOT NULL,
  x INT NOT NULL,
  y INT NOT NULL,
  width INT NOT NULL,
  height INT NOT NULL,
  FOREIGN KEY (workspace_id)
    REFERENCES workspaces(id)
    ON DELETE CASCADE
);

CREATE TABLE login_attempts(
    ip_address VARCHAR(45) PRIMARY KEY,
    failed_attempts INT UNSIGNED NOT NULL DEFAULT 0,
    last_attempt_at TIMESTAMP NOT NULL,
    locked_until TIMESTAMP NULL
);
