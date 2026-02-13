import express from "express";
import { config } from "./config";
import { oauthRouter } from "./github/oauth";
import { webhookRouter } from "./github/webhooks";

export function createServer(): express.Express {
  const app = express();

  // Parse JSON with raw body preserved for webhook signature verification
  app.use(
    express.json({
      verify: (req, _res, buf) => {
        (req as any).rawBody = buf;
      },
    }),
  );

  app.use(oauthRouter);
  app.use(webhookRouter);

  app.get("/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  return app;
}

export function startServer(): void {
  const app = createServer();
  app.listen(config.port, () => {
    console.log(`HTTP server listening on port ${config.port}`);
  });
}
