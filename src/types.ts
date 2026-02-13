export interface UserLink {
  discord_id: string;
  github_username: string;
  github_access_token: string;
}

export interface PrThread {
  github_repo: string;
  pr_number: number;
  discord_thread_id: string;
  pr_state: string;
}

export interface OAuthSession {
  state: string;
  discord_id: string;
}
