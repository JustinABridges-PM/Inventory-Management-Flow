# Setting up the Trio TCG Inventory app

The app is a Google Apps Script web app (D-038). The code is in `apps-script/`, and the data lives in the
"Trio Inventory System (database)" Google Sheet. No business data goes in this repo.

Do every step on Windows PowerShell, signed in to Google as the Trio account, unless a step says otherwise.

## One time: tools

1. Install Node.js (LTS) from nodejs.org, and Git from git-scm.com.
2. In PowerShell:
   ```
   Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
   npm install -g @google/clasp
   clasp login
   ```
   Sign in as the Trio account in the browser window and click Allow.
3. Turn on the Apps Script API: https://script.google.com/home/usersettings (as the Trio account).

## One time: create the app

```
cd $HOME\Documents
git clone https://github.com/JustinABridges-PM/Inventory-Management-Flow.git
cd Inventory-Management-Flow
clasp create-script --type standalone --title "Trio Inventory App" --rootDir apps-script
git checkout -- apps-script/appsscript.json
clasp push
```

- If `create-script` isn't recognized, your clasp is older: use `clasp create` with the same options.
- `clasp create-script` can overwrite `appsscript.json`; `git checkout` puts ours back.
- When `clasp push` asks to overwrite the manifest, answer **y**.
- `.clasp.json` (the link to your script) stays on your laptop; Git ignores it.

## One time: settings

1. Run `clasp open-script` (older clasp: `clasp open`) to open the script editor.
2. Project Settings (gear icon) → **Script properties** → add:
   | Property | Value |
   | --- | --- |
   | `SHEET_ID` | The ID of the database Sheet: the long code between `/d/` and `/edit` in its link |
   | `USERS` | Approved accounts and their initials, comma-separated: `trio-account@gmail.com=JB, zach-account@gmail.com=ZB` |
3. Share the database Sheet as **Editor** with every account in `USERS`. The app runs as the person using it, so
   each person needs their own edit access.

## One time: deploy

1. In the script editor: **Deploy → New deployment → Select type: Web app**.
2. Description: `v1`. Execute as: **User accessing the web app**. Who has access: **Anyone with Google account**.
3. Click **Deploy**, then **Authorize access** and allow it. Google may show "Google hasn't verified this app":
   click **Advanced → Go to Trio Inventory App**. This is your own script, so that's expected.
4. Copy the **Web app URL**. That's the one link you and Zach bookmark.

Anyone not listed in `USERS` sees a "Not approved" page, even with the link.

## Every update

```
cd $HOME\Documents\Inventory-Management-Flow
git pull
clasp push
```

Then in the script editor: **Deploy → Manage deployments → ✏️ Edit → Version: New version → Deploy**.
The URL stays the same.

To try changes before releasing them, use **Deploy → Test deployments**, which always runs the latest pushed code.

## Local test (optional, for development)

`test/run_test.js` runs the server code against a JSON export of the Sheet (kept out of Git in `test/out/`):

```
node test/run_test.js test/out/db.json
```
