import { Router } from "express";
import { config } from "../config";
import { queries } from "../db";
import { fetchGitHubUser } from "./api";

export const oauthRouter = Router();

oauthRouter.get("/auth/github/callback", async (req, res) => {
  const { code, state } = req.query;

  if (!code || !state || typeof code !== "string" || typeof state !== "string") {
    res.status(400).send("Missing code or state parameter.");
    return;
  }

  const session = queries.getOAuthSession(state);
  if (!session) {
    res.status(400).send("Invalid or expired OAuth session. Please run /link-github again.");
    return;
  }

  queries.deleteOAuthSession(state);

  try {
    const tokenResponse = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        client_id: config.github.clientId,
        client_secret: config.github.clientSecret,
        code,
      }),
    });

    const tokenData = (await tokenResponse.json()) as { access_token?: string; error?: string };

    if (!tokenData.access_token) {
      res.status(400).send("Failed to exchange code for token.");
      return;
    }

    const user = await fetchGitHubUser(tokenData.access_token);
    queries.upsertUserLink(session.discord_id, user.login, tokenData.access_token);

    res.send(
      `<h1>GitHub account linked!</h1>` +
      `<p>Linked <strong>${user.login}</strong> to your Discord account.</p>` +
      `<p>You can close this tab and return to Discord.</p>`,
    );
  } catch (err) {
    console.error("OAuth callback error:", err);
    res.status(500).send("An error occurred during authentication.");
  }
});
