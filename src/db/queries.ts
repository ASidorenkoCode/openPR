import Database from "better-sqlite3";
import type { UserLink, PrThread, OAuthSession } from "../types";

export function createQueries(db: Database.Database) {
  const upsertUserLink = db.prepare<[string, string, string]>(`
    INSERT INTO user_links (discord_id, github_username, github_access_token)
    VALUES (?, ?, ?)
    ON CONFLICT(discord_id) DO UPDATE SET
      github_username = excluded.github_username,
      github_access_token = excluded.github_access_token
  `);

  const getUserLinkByDiscordId = db.prepare<[string]>(`
    SELECT * FROM user_links WHERE discord_id = ?
  `);

  const getUserLinkByGithub = db.prepare<[string]>(`
    SELECT * FROM user_links WHERE github_username = ?
  `);

  const deleteUserLink = db.prepare<[string]>(`
    DELETE FROM user_links WHERE discord_id = ?
  `);

  const upsertPrThread = db.prepare<[string, number, string, string]>(`
    INSERT INTO pr_threads (github_repo, pr_number, discord_thread_id, pr_state)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(github_repo, pr_number) DO UPDATE SET
      discord_thread_id = excluded.discord_thread_id,
      pr_state = excluded.pr_state
  `);

  const getPrThread = db.prepare<[string, number]>(`
    SELECT * FROM pr_threads WHERE github_repo = ? AND pr_number = ?
  `);

  const updatePrState = db.prepare<[string, string, number]>(`
    UPDATE pr_threads SET pr_state = ? WHERE github_repo = ? AND pr_number = ?
  `);

  const insertOAuthSession = db.prepare<[string, string]>(`
    INSERT INTO oauth_sessions (state, discord_id) VALUES (?, ?)
  `);

  const getOAuthSession = db.prepare<[string]>(`
    SELECT * FROM oauth_sessions WHERE state = ?
  `);

  const deleteOAuthSession = db.prepare<[string]>(`
    DELETE FROM oauth_sessions WHERE state = ?
  `);

  const deleteStaleOAuthSessions = db.prepare(`
    DELETE FROM oauth_sessions WHERE created_at < unixepoch() - 600
  `);

  return {
    upsertUserLink: (discordId: string, githubUsername: string, token: string) =>
      upsertUserLink.run(discordId, githubUsername, token),

    getUserLinkByDiscordId: (discordId: string) =>
      getUserLinkByDiscordId.get(discordId) as UserLink | undefined,

    getUserLinkByGithub: (githubUsername: string) =>
      getUserLinkByGithub.get(githubUsername) as UserLink | undefined,

    deleteUserLink: (discordId: string) =>
      deleteUserLink.run(discordId),

    upsertPrThread: (repo: string, prNumber: number, threadId: string, state: string) =>
      upsertPrThread.run(repo, prNumber, threadId, state),

    getPrThread: (repo: string, prNumber: number) =>
      getPrThread.get(repo, prNumber) as PrThread | undefined,

    updatePrState: (state: string, repo: string, prNumber: number) =>
      updatePrState.run(state, repo, prNumber),

    insertOAuthSession: (state: string, discordId: string) =>
      insertOAuthSession.run(state, discordId),

    getOAuthSession: (state: string) =>
      getOAuthSession.get(state) as OAuthSession | undefined,

    deleteOAuthSession: (state: string) =>
      deleteOAuthSession.run(state),

    deleteStaleOAuthSessions: () =>
      deleteStaleOAuthSessions.run(),
  };
}
