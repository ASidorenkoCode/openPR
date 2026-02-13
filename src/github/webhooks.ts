import { Router, Request, Response } from "express";
import crypto from "crypto";
import { EmbedBuilder } from "discord.js";
import { config } from "../config";
import { queries } from "../db";
import {
  createPrThread,
  addUserToThread,
  postToThread,
  postEmbedToThread,
  archiveThread,
} from "../discord/threads";

export const webhookRouter = Router();

function verifySignature(req: Request): boolean {
  const signature = req.headers["x-hub-signature-256"] as string | undefined;
  if (!signature) return false;

  const rawBody = (req as Request & { rawBody?: Buffer }).rawBody;
  if (!rawBody) return false;

  const expected =
    "sha256=" +
    crypto
      .createHmac("sha256", config.github.webhookSecret)
      .update(rawBody)
      .digest("hex");

  return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
}

webhookRouter.post("/webhooks/github", async (req: Request, res: Response) => {
  if (!verifySignature(req)) {
    res.status(401).send("Invalid signature");
    return;
  }

  const event = req.headers["x-github-event"] as string;
  const payload = req.body;

  console.log(`Received webhook: ${event} (action: ${payload.action})`);
  res.status(200).send("OK");

  try {
    switch (event) {
      case "pull_request":
        console.log(`Handling pull_request.${payload.action} for ${payload.repository?.full_name}#${payload.pull_request?.number}`);
        await handlePullRequest(payload);
        break;
      case "pull_request_review":
        await handlePullRequestReview(payload);
        break;
      case "issue_comment":
        if (payload.issue?.pull_request) {
          await handlePrComment(payload);
        }
        break;
    }
  } catch (err) {
    console.error(`Error handling ${event} event:`, err);
  }
});

async function handlePullRequest(payload: any): Promise<void> {
  const { action, pull_request: pr, repository } = payload;
  const repo = repository.full_name;
  const prNumber = pr.number;

  switch (action) {
    case "opened":
    case "reopened": {
      const thread = await createPrThread(
        repo,
        prNumber,
        pr.title,
        pr.user.login,
        pr.html_url,
        pr.body,
        pr.head.ref,
        pr.base.ref,
        pr.changed_files ?? 0,
      );

      if (!thread) return;

      // Add PR author
      await addGitHubUserToThread(thread.id, pr.user.login);

      // Add requested reviewers
      for (const reviewer of pr.requested_reviewers ?? []) {
        await addGitHubUserToThread(thread.id, reviewer.login);
      }
      break;
    }

    case "synchronize": {
      const existing = queries.getPrThread(repo, prNumber);
      if (!existing) return;

      const commits = payload.after ? payload.after.slice(0, 7) : "new";
      const embed = new EmbedBuilder()
        .setTitle("New commits pushed")
        .setURL(pr.html_url)
        .setColor(0x58a6ff)
        .setDescription(
          `**${pr.user.login}** pushed ${commits !== "new" ? `commit \`${commits}\`` : "new commits"} to \`${pr.head.ref}\``,
        )
        .setTimestamp();

      await postEmbedToThread(existing.discord_thread_id, embed);
      break;
    }

    case "review_requested": {
      const existing = queries.getPrThread(repo, prNumber);
      if (!existing) return;

      const reviewer = payload.requested_reviewer;
      if (reviewer) {
        await addGitHubUserToThread(existing.discord_thread_id, reviewer.login);
      }
      break;
    }

    case "closed": {
      const existing = queries.getPrThread(repo, prNumber);
      if (!existing) return;

      const merged = pr.merged;
      const state = merged ? "merged" : "closed";

      const embed = new EmbedBuilder()
        .setTitle(merged ? "PR Merged" : "PR Closed")
        .setURL(pr.html_url)
        .setColor(merged ? 0x8957e5 : 0xda3633)
        .setDescription(
          merged
            ? `Merged by **${pr.merged_by?.login ?? "unknown"}**`
            : `Closed by **${pr.user.login}**`,
        )
        .setTimestamp();

      await postEmbedToThread(existing.discord_thread_id, embed);
      queries.updatePrState(state, repo, prNumber);
      await archiveThread(existing.discord_thread_id);
      break;
    }
  }
}

async function handlePullRequestReview(payload: any): Promise<void> {
  const { review, pull_request: pr, repository } = payload;
  const repo = repository.full_name;

  const existing = queries.getPrThread(repo, pr.number);
  if (!existing) return;

  const stateMap: Record<string, { label: string; color: number }> = {
    approved: { label: "Approved", color: 0x238636 },
    changes_requested: { label: "Changes Requested", color: 0xda3633 },
    commented: { label: "Reviewed", color: 0x848d97 },
  };

  const info = stateMap[review.state] ?? { label: review.state, color: 0x848d97 };

  const embed = new EmbedBuilder()
    .setTitle(`${info.label} by ${review.user.login}`)
    .setURL(review.html_url)
    .setColor(info.color)
    .setTimestamp();

  if (review.body) {
    const body = review.body.length > 300 ? review.body.slice(0, 297) + "..." : review.body;
    embed.setDescription(body);
  }

  await postEmbedToThread(existing.discord_thread_id, embed);
  await addGitHubUserToThread(existing.discord_thread_id, review.user.login);
}

async function handlePrComment(payload: any): Promise<void> {
  const { comment, issue, repository } = payload;
  if (payload.action !== "created") return;

  const repo = repository.full_name;
  const prNumber = issue.number;

  const existing = queries.getPrThread(repo, prNumber);
  if (!existing) return;

  const body =
    comment.body.length > 500
      ? comment.body.slice(0, 497) + "..."
      : comment.body;

  const embed = new EmbedBuilder()
    .setAuthor({ name: comment.user.login, url: comment.user.html_url })
    .setDescription(body)
    .setURL(comment.html_url)
    .setColor(0x58a6ff)
    .setTimestamp(new Date(comment.created_at));

  await postEmbedToThread(existing.discord_thread_id, embed);
  await addGitHubUserToThread(existing.discord_thread_id, comment.user.login);
}

async function addGitHubUserToThread(threadId: string, githubUsername: string): Promise<void> {
  const link = queries.getUserLinkByGithub(githubUsername);
  if (link) {
    await addUserToThread(threadId, link.discord_id);
  } else {
    await postToThread(
      threadId,
      `GitHub user **${githubUsername}** is not linked to a Discord account. ` +
      `They can use \`/link-github\` to connect their account.`,
    );
  }
}
