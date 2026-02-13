# openPR

Discord bot that creates private threads for GitHub PRs with OAuth account linking, webhook handling, and automatic thread management.

## Setup

1. Copy `.env.example` to `.env` and fill in all values
2. `npm install`
3. `npm run dev`

## Features

- Private threads per PR with rich embeds
- GitHub OAuth account linking
- Auto-adds PR author and reviewers to threads
- Syncs comments, reviews, and merge/close events

## Commands

- `/link-github` - Link your GitHub account via OAuth
- `/unlink-github` - Unlink your GitHub account
- `/status` - Check your link status

## Local Testing

Use [ngrok](https://ngrok.com) to expose your local server for webhooks:
```bash
ngrok http 3000
```

## Docker

```bash
docker compose up
```
