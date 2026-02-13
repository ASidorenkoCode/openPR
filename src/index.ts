import { startDiscord } from "./discord/client";
import { registerCommands, setupCommandHandlers } from "./discord/commands";
import { startServer } from "./server";
import { queries } from "./db";

async function main(): Promise<void> {
  console.log("Starting discord-pr-bot...");

  // Clean up stale OAuth sessions on startup
  queries.deleteStaleOAuthSessions();

  // Periodically clean stale sessions (every 10 minutes)
  setInterval(() => {
    queries.deleteStaleOAuthSessions();
  }, 10 * 60 * 1000);

  // Register slash commands and set up handlers
  await registerCommands();
  setupCommandHandlers();

  // Start Discord bot
  await startDiscord();

  // Start Express server for webhooks + OAuth
  startServer();
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
