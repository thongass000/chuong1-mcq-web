# Receiving exam reports

In exam mode, pressing "Nộp bài" sends one report per attempt to a Google Apps Script web app.
The script appends a row to a Google Sheet and, optionally, commits the full report as JSON to a GitHub repo.

## 1. Google Sheet (saves every attempt as a row)

1. Create a new Google Sheet, then Extensions > Apps Script.
2. Replace the editor content with `Code.gs` from this folder and save.
3. Deploy > New deployment > type **Web app**.
   - Execute as: **Me**
   - Who has access: **Anyone**
4. Authorize when asked, then copy the **Web app URL** (ends with `/exec`).
5. Paste it into `config.js` as `reportUrl`, commit and push.

Each attempt appears in a sheet called `Reports` (created automatically).

## 2. Also save to GitHub (optional)

Use a **separate private repo** for reports. This site's repo is public, so anything committed there is readable by anyone.

1. Create a private repo, for example `on-tap-reports`.
2. GitHub > Settings > Developer settings > Fine-grained tokens > Generate:
   - Repository access: only that repo
   - Permissions: Contents = Read and write
3. In Apps Script > Project Settings > Script properties, add:
   - `GITHUB_TOKEN` = the token
   - `GITHUB_REPO` = `your-user/on-tap-reports`
   - `GITHUB_BRANCH` = optional, defaults to the repo's default branch
   - `SAVE_SHEET` = `false` if you want GitHub only
4. Redeploy: Deploy > Manage deployments > edit > New version.

Reports land at `reports/<subject>/<date>/<attemptId>.json`.

The token stays in Google's script properties; it is never in the website.

## Notes

- The page cannot read the script's reply (browser CORS), so "sent" means the request left the browser. Duplicates from the Retry button are ignored by `attemptId`.
- Anyone who knows the web app URL can post reports to it. Use the sheet as a log, not as proof.
- Leave `reportUrl` empty to turn reporting off completely.
