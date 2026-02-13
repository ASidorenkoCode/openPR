import {
  ChannelType,
  EmbedBuilder,
  TextChannel,
  ThreadAutoArchiveDuration,
  ThreadChannel,
} from "discord.js";
import { client } from "./client";
import { config } from "../config";
import { queries } from "../db";

function truncateThreadName(name: string): string {
  return name.length > 100 ? name.slice(0, 97) + "..." : name;
}

export async function createPrThread(
  repo: string,
  prNumber: number,
  title: string,
  author: string,
  url: string,
  body: string | null,
  headBranch: string,
  baseBranch: string,
  changedFiles: number,
): Promise<ThreadChannel | null> {
  const channel = await client.channels.fetch(config.discord.prChannelId);
  if (!channel || channel.type !== ChannelType.GuildText) {
    console.error("PR channel not found or not a text channel");
    return null;
  }

  const textChannel = channel as TextChannel;
  const threadName = truncateThreadName(`PR #${prNumber}: ${title}`);

  const thread = await textChannel.threads.create({
    name: threadName,
    type: ChannelType.PrivateThread,
    autoArchiveDuration: ThreadAutoArchiveDuration.OneWeek,
  });

  const embed = new EmbedBuilder()
    .setTitle(`PR #${prNumber}: ${title}`)
    .setURL(url)
    .setColor(0x238636)
    .addFields(
      { name: "Author", value: author, inline: true },
      { name: "Branch", value: `\`${headBranch}\` -> \`${baseBranch}\``, inline: true },
      { name: "Files Changed", value: String(changedFiles), inline: true },
    )
    .setTimestamp();

  if (body) {
    const truncatedBody = body.length > 300 ? body.slice(0, 297) + "..." : body;
    embed.setDescription(truncatedBody);
  }

  await thread.send({ embeds: [embed] });

  queries.upsertPrThread(repo, prNumber, thread.id, "open");

  return thread;
}

export async function addUserToThread(
  threadId: string,
  discordId: string,
): Promise<void> {
  try {
    const thread = await client.channels.fetch(threadId);
    if (thread?.isThread()) {
      await (thread as ThreadChannel).members.add(discordId);
    }
  } catch (err) {
    console.error(`Failed to add user ${discordId} to thread ${threadId}:`, err);
  }
}

export async function postToThread(
  threadId: string,
  content: string,
): Promise<void> {
  try {
    const thread = await client.channels.fetch(threadId);
    if (thread?.isThread()) {
      await (thread as ThreadChannel).send(content);
    }
  } catch (err) {
    console.error(`Failed to post to thread ${threadId}:`, err);
  }
}

export async function postEmbedToThread(
  threadId: string,
  embed: EmbedBuilder,
): Promise<void> {
  try {
    const thread = await client.channels.fetch(threadId);
    if (thread?.isThread()) {
      await (thread as ThreadChannel).send({ embeds: [embed] });
    }
  } catch (err) {
    console.error(`Failed to post embed to thread ${threadId}:`, err);
  }
}

export async function archiveThread(threadId: string): Promise<void> {
  try {
    const thread = await client.channels.fetch(threadId);
    if (thread?.isThread()) {
      await (thread as ThreadChannel).setArchived(true);
    }
  } catch (err) {
    console.error(`Failed to archive thread ${threadId}:`, err);
  }
}
