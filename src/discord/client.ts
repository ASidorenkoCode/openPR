import { Client, GatewayIntentBits } from "discord.js";
import { config } from "../config";

export const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
  ],
});

client.once("ready", () => {
  console.log(`Discord bot online as ${client.user?.tag}`);
});

export async function startDiscord(): Promise<void> {
  await client.login(config.discord.token);
}
