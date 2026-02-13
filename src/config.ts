function requireEnv(key: string): string {
  const value = process.env[key];
  if (!value) {
    console.error(`Missing required environment variable: ${key}`);
    process.exit(1);
  }
  return value;
}

export const config = {
  discord: {
    token: requireEnv("DISCORD_TOKEN"),
    clientId: requireEnv("DISCORD_CLIENT_ID"),
    guildId: requireEnv("DISCORD_GUILD_ID"),
    prChannelId: requireEnv("PR_CHANNEL_ID"),
  },
  github: {
    clientId: requireEnv("GITHUB_CLIENT_ID"),
    clientSecret: requireEnv("GITHUB_CLIENT_SECRET"),
    webhookSecret: requireEnv("GITHUB_WEBHOOK_SECRET"),
  },
  port: parseInt(process.env.PORT || "3000", 10),
  baseUrl: requireEnv("BASE_URL"),
  dbPath: process.env.DB_PATH || "./data/bot.db",
};
