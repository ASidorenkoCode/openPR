import {
  SlashCommandBuilder,
  REST,
  Routes,
  ChatInputCommandInteraction,
} from "discord.js";
import crypto from "crypto";
import { config } from "../config";
import { queries } from "../db";
import { client } from "./client";

const commands = [
  new SlashCommandBuilder()
    .setName("link-github")
    .setDescription("Link your GitHub account to receive PR notifications"),
  new SlashCommandBuilder()
    .setName("unlink-github")
    .setDescription("Unlink your GitHub account"),
  new SlashCommandBuilder()
    .setName("status")
    .setDescription("Check your GitHub link status"),
];

export async function registerCommands(): Promise<void> {
  const rest = new REST().setToken(config.discord.token);
  await rest.put(
    Routes.applicationGuildCommands(config.discord.clientId, config.discord.guildId),
    { body: commands.map((c) => c.toJSON()) },
  );
  console.log("Slash commands registered");
}

export function setupCommandHandlers(): void {
  client.on("interactionCreate", async (interaction) => {
    if (!interaction.isChatInputCommand()) return;

    switch (interaction.commandName) {
      case "link-github":
        await handleLinkGithub(interaction);
        break;
      case "unlink-github":
        await handleUnlinkGithub(interaction);
        break;
      case "status":
        await handleStatus(interaction);
        break;
    }
  });
}

async function handleLinkGithub(interaction: ChatInputCommandInteraction): Promise<void> {
  const state = crypto.randomBytes(20).toString("hex");
  queries.insertOAuthSession(state, interaction.user.id);

  const params = new URLSearchParams({
    client_id: config.github.clientId,
    redirect_uri: `${config.baseUrl}/auth/github/callback`,
    scope: "read:user",
    state,
  });

  const url = `https://github.com/login/oauth/authorize?${params}`;

  await interaction.reply({
    content: `Click here to link your GitHub account:\n${url}`,
    ephemeral: true,
  });
}

async function handleUnlinkGithub(interaction: ChatInputCommandInteraction): Promise<void> {
  const link = queries.getUserLinkByDiscordId(interaction.user.id);
  if (!link) {
    await interaction.reply({ content: "You don't have a linked GitHub account.", ephemeral: true });
    return;
  }

  queries.deleteUserLink(interaction.user.id);
  await interaction.reply({
    content: `Unlinked GitHub account **${link.github_username}**.`,
    ephemeral: true,
  });
}

async function handleStatus(interaction: ChatInputCommandInteraction): Promise<void> {
  const link = queries.getUserLinkByDiscordId(interaction.user.id);
  if (!link) {
    await interaction.reply({
      content: "No GitHub account linked. Use `/link-github` to get started.",
      ephemeral: true,
    });
    return;
  }

  await interaction.reply({
    content: `Linked to GitHub as **${link.github_username}**.`,
    ephemeral: true,
  });
}
