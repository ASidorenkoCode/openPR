import { Octokit } from "@octokit/rest";

export function createOctokit(token: string): Octokit {
  return new Octokit({ auth: token });
}

export async function fetchPrDetails(
  token: string,
  owner: string,
  repo: string,
  prNumber: number,
) {
  const octokit = createOctokit(token);
  const { data } = await octokit.pulls.get({ owner, repo, pull_number: prNumber });
  return data;
}

export async function fetchGitHubUser(token: string) {
  const octokit = createOctokit(token);
  const { data } = await octokit.users.getAuthenticated();
  return data;
}
