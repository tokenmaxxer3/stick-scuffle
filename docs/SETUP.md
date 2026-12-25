# Setting up a new PC

The game itself doesn't run on anybody's PC. The page is on GitHub Pages and the server on Render, so both stay online while you move, and the old PC can be switched off. All the code and these instructions are in this repo.

## Part 1: for the owner

A few minutes, for Windows. Claude does the rest in part 2.

1. Open PowerShell and install Git and the Claude app:

   ```powershell
   winget install -e --id Git.Git
   winget install -e --id Anthropic.Claude
   ```

2. Close PowerShell and open it again, so that it finds Git. Then get the game. This needs no sign-in, and puts it into `Documents\stick-scuffle`:

   ```powershell
   git clone https://github.com/tokenmaxxer3/stick-scuffle "$HOME\Documents\stick-scuffle"
   ```

3. Open the Claude app, sign in with the same account as before, and start a session in the Code tab: on this computer (Local, not the cloud), in the folder `Documents\stick-scuffle`.

4. Send this as the first message:

   > This is a new PC. Read CLAUDE.md and docs/HISTORY.md, then do part 2 of docs/SETUP.md. You may install Node.js, the GitHub CLI and Google Chrome with winget. Tell me when I have to sign in to something. When everything works, do the next step in docs/HISTORY.md.

## Part 2: for Claude

If the folder is empty and `git status` says "not a git repository", step 2 of part 1 was skipped. Get the game into the folder you are in: `git clone https://github.com/tokenmaxxer3/stick-scuffle .`

0. Install what is missing (check with `node -v`, `gh --version`), if the owner has allowed it:

   ```powershell
   winget install -e --id OpenJS.NodeJS.LTS
   winget install -e --id GitHub.cli
   winget install -e --id Google.Chrome
   ```

   A shell that was already open doesn't find new programs. Read `PATH` again, or ask the owner to restart the Claude app. The GitHub CLI is for watching deploys. If it is there, ask the owner to run `gh auth login` in PowerShell: GitHub.com, HTTPS, yes, "Login with a web browser".

1. Set the git identity for this repo only: the owner's GitHub account, with the private address that GitHub gives everybody. Never use a real email address, this repo is public:

   ```powershell
   $u = Invoke-RestMethod https://api.github.com/users/tokenmaxxer3
   git config user.name $u.login
   git config user.email "$($u.id)+$($u.login)@users.noreply.github.com"
   ```

2. Install the packages and check that everything works:

   ```powershell
   npm install
   npm test
   npm run build
   ```

   All tests pass and the build ends without errors.

3. Look for unreleased work: `git branch -r`. If there is an `origin/next`, run `git switch next` and read its `docs/HISTORY.md`.

4. Start both previews from `.claude/launch.json` with the app's own preview tool (`client` on port 5173, `server` on port 8080). Without that tool, use `npm run dev`. Open http://localhost:5173/: fighters are brawling behind the main menu.

5. Check the invisible browser and the graphics card:

   ```powershell
   npm run play -- ultimate KJ
   ```

   It prints the frames per second and puts pictures into `shots/`. Look at a few. If it doesn't find Chrome, set the environment variable `CHROME` to the path of the program.

6. Check that you may push: `git push --dry-run`. If it says "could not read Username", nobody has signed in on this PC yet. Ask the owner to run `git push` once in PowerShell, in the project's folder: Git for Windows opens the browser to sign in to GitHub, and remembers it. After that, Claude can push too (tried on 2026-12-23). With the GitHub CLI, `gh variable list` also shows `VITE_SERVER_URL`.

7. Tell the owner in a few words what works and what doesn't.

## In a Claude cloud session

Claude can also work without the owner's PC, in a session at claude.ai/code or in the Claude app. It gets a fresh Linux computer with the repo already on it. Skip parts 1 and 2 and do this:

1. `npm ci`, `npm test`, `npm run build`.
2. Start `npm run dev` in the background. `npm run play` finds the Chrome that is already there.
3. Leave the git identity as it is. The session signs its commits with it.

What is different there:

| Thing | In the cloud |
|---|---|
| Graphics card | None, so Chrome draws slowly. Pictures are right, but **frames per second mean nothing**, and key presses can arrive some frames late; see [WORKFLOW.md](WORKFLOW.md#traps) |
| `npm run balance -w client -- 400` | About 95 s instead of 30 |
| The live page and the server | Allowed in the owner's Default environment since 2026-12-23. In another environment, `--live` and `/health` need the hosts `tokenmaxxer3.github.io` and `stick-scuffle-server.onrender.com`; ask the owner to allow them |
| `gh` | Only `gh api`. Deploys: `gh api 'repos/tokenmaxxer3/stick-scuffle/actions/runs?per_page=3'`. The repository's variables can't be read |
| Push refused (403) | Claude has no write access to the repo. The owner connects GitHub at https://claude.ai/connect-github |
| Branch | The session starts on a branch of its own, `claude/...`. The owner decided on 2026-12-23 to use `next` and `main` instead, as [CLAUDE.md](../CLAUDE.md) describes. Look for unreleased work in `claude/...` branches too |
| Files | The computer is deleted afterwards. What isn't pushed is gone |

## What doesn't move by itself

| Thing | What to do |
|---|---|
| Earlier chats with Claude, and Claude's private notes | They stay on the old PC. What matters from both is in these guides |
| The game's settings (name, volumes, changed keys) | They are stored in the browser. Set them again |
| Sign-ins to GitHub and Render | Sign in again. Only the owner does that |
| Passwords and keys | There are none in the project. The server needs no secrets |

## Accounts

| Service | Used for | Notes |
|---|---|---|
| GitHub, `tokenmaxxer3` | Code, and hosting the page | The page's address of the server is the repository variable `VITE_SERVER_URL` (Settings > Secrets and variables > Actions > Variables) |
| Render | Hosting the server | Service `stick-scuffle-server`, made from `render.yaml`, free plan, Frankfurt. It deploys by itself; you rarely need the dashboard at https://dashboard.render.com |

## Claude's settings

- **Model:** Claude Opus 5.6 (`claude-opus-5-6`) made most of the game, Opus 5.5 the first part.
- **App:** the Claude desktop app, Code tab. Its built-in browser and its previews are the main way to look at the game.
- **Permissions:** auto mode.
- **Agents:** none. Everything was done in one session, one thing after another.

## Plugins

Twenty-one plugins are switched on for the owner's Claude account. **They come back by themselves** after signing in to the Claude app with the same account. Check with `ListPlugins`, or under Customize in the app.

### Useful here

| Plugin | What for |
|---|---|
| superpowers | Ways of working: `systematic-debugging` for every bug, `verification-before-completion` before saying that something is done, `brainstorming`, `test-driven-development` |
| frontend-design | Before designing a menu or a screen, so it doesn't look generic |
| render | `render-blueprints` for `render.yaml`, `render-debug` when a deploy fails. Its live tools need a sign-in that was never done; the skills work without it |
| playwright | A second browser. It opens a visible window, which got closed in the middle of a test. Prefer `npm run play` |
| typescript-lsp | Jump to definitions. Needs `npm i -g typescript-language-server typescript` |
| writing-skills | `google-dev-docs` and `plain-language` for these guides and the README |
| code-review, commit-commands | A review of a change; commit helpers |
| gamegene | Advice on game design. Needs a sign-in that was never done |

### Switched on, but not needed for this game

backend-design, design, feature-dev, github (its connection fails with a header error; git and the public web address below do everything), token-saver, coding-agent-skills (also shown as `agentic-sdlc`), caveman, lua-lsp and roblox-dev.

Three more make finished sound, picture or video files: moose-tracker, soundweaver and creative-claw. Everything in this game is drawn and synthesized in code (rule 4 in [CLAUDE.md](../CLAUDE.md)), so ask the owner before you use anything from them.

### Installed on the PC itself

These two don't come back by themselves on a new PC. Both are optional, and both are on the owner's PC of today.

| Tool | What it does | Install |
|---|---|---|
| rtk | Shortens the output of commands to save tokens | `winget install -e --id rtk-ai.rtk`, then `rtk init --global` |
| ponytail | "Lazy developer" mode: the smallest change that works. **The owner chose `lite` here** (2026-12-24; before that it was off): build what was asked, and name a smaller option in one line. Since 2026-12-25 every new session on this PC starts on `lite`, in all projects, because the owner sent `/ponytail default lite`. That is stored inside the Claude app: on a new PC, after reinstalling the app, or for Claude Code in a terminal, it has to be sent again, or sessions start on `full` | In a terminal with Claude Code: `/plugin marketplace add DietrichGebert/ponytail`, then `/plugin install ponytail@ponytail` |

Traps with rtk: it cuts long output, so a list may look complete when it isn't (`rtk bypass <command>` shows everything), and it rewrites commands, which can make auto mode refuse a call. Send that one call again by itself.

## Skills that were really used

| Skill | When |
|---|---|
| `anthropic-skills:built-in-browser` | Before the first use of the app's browser |
| `frontend-design:frontend-design` | For the menus, the HUD and the character select |
| `superpowers:systematic-debugging` | For the stutter: measure first, then fix |
| `writing-skills:google-dev-docs` | For these guides |

There are no skills made for this project; these guides take their place.

## Tools Claude used most

| Tool | For |
|---|---|
| Bash (Git Bash) | Nearly everything: reading, searching, editing with short scripts, tests, git |
| Built-in browser (`mcp__Claude_Browser__*`) | Looking at the running game, clicking through menus, studying videos |
| `preview_start` | Starting `client` and `server` |
| Read, Write, Edit, Grep, Glob | Files, and looking at saved pictures |
| `gh` | Watching deploys (`gh run list`, `gh run watch`). Not installed on the owner's PC of today. Without it: `curl -s "https://api.github.com/repos/tokenmaxxer3/stick-scuffle/actions/runs?per_page=3"`, which needs no sign-in |
| Python 3 (optional) | Short editing scripts: `winget install -e --id Python.Python.3.14` |

Versions on the old PC: Windows 11, Node 26.15, npm 11.21, Git 2.56, gh 2.108, Chrome 159. The deploys use Node 24. Anything from Node 20 should do for the game; `npm run play` needs Node 22 or newer.
