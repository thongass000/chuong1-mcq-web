# Receiving exam reports on GitHub

In exam mode, pressing "Nộp bài" sends one anonymous report per attempt (no name) to a Google Apps Script web app.
The script commits it as a JSON file to a GitHub repo of your choice:

    reports/<subject>/<yyyy-mm-dd>/<attemptId>.json

The GitHub token lives only in the script's settings on Google, never in the website.

## 1. Pick where reports go

Either of these works:

- **A separate repo** (recommended), for example `on-tap-reports`, private or public.
- **A `reports` branch of this repo.** GitHub Pages deploys only `main`, so report commits never trigger a site rebuild. This repo is public, so the reports will be public too.

## 2. Create a token

GitHub > Settings > Developer settings > Fine-grained tokens > Generate new token:

- Repository access: only the repo from step 1
- Permissions: Contents = Read and write

## 3. Deploy the script

1. Go to script.google.com > New project, paste `Code.gs`, save.
2. Project Settings > Script properties, add:
   - `GITHUB_TOKEN` = the token
   - `GITHUB_REPO` = `your-user/on-tap-reports`
   - `GITHUB_BRANCH` = optional (for example `reports`); defaults to the repo's default branch
3. Deploy > New deployment > type **Web app**, execute as **Me**, access **Anyone**. Authorize when asked.
4. Copy the Web app URL (ends with `/exec`) into `config.js` as `reportUrl`, then commit and push.

## Notes

- The page cannot read the script's reply (browser CORS), so "sent" means the request left the browser. The Retry button cannot create duplicates: each attempt has a unique ID and the same path is rejected by GitHub.
- Anyone who knows the web app URL can post fake reports to it. Treat the data as a log, not proof.
- Leave `reportUrl` empty to turn reporting off completely.
