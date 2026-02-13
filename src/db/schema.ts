import Database from "better-sqlite3";

export function createTables(db: Database.Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS user_links (
      discord_id TEXT UNIQUE NOT NULL,
      github_username TEXT NOT NULL,
      github_access_token TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS pr_threads (
      github_repo TEXT NOT NULL,
      pr_number INTEGER NOT NULL,
      discord_thread_id TEXT NOT NULL,
      pr_state TEXT NOT NULL DEFAULT 'open',
      PRIMARY KEY (github_repo, pr_number)
    );

    CREATE TABLE IF NOT EXISTS oauth_sessions (
      state TEXT PRIMARY KEY,
      discord_id TEXT NOT NULL,
      created_at INTEGER NOT NULL DEFAULT (unixepoch())
    );
  `);
}
