# Stick Scuffle: read this first

You are taking over a finished, live game. This file has the rules and the daily routine. The guides in `docs/` have the details; read the one you need before you touch that part.

| What | Where |
|---|---|
| Play the game | https://tokenmaxxer3.github.io/stick-scuffle/ |
| Code (this repo) | https://github.com/tokenmaxxer3/stick-scuffle |
| Deploys of the page | https://github.com/tokenmaxxer3/stick-scuffle/actions |
| Game server | `wss://stick-scuffle-server.onrender.com`, check it at https://stick-scuffle-server.onrender.com/health |

| Guide | Read it when |
|---|---|
| [docs/HISTORY.md](docs/HISTORY.md) | **Always, right after this file.** Where things stand, open problems, and what was done for every request |
| [docs/SETUP.md](docs/SETUP.md) | The PC is new, you run in a cloud session, or a tool, plugin or skill is missing |
| [docs/DESIGN.md](docs/DESIGN.md) | You change anything a player sees, hears or feels. What the owner likes and has turned down |
| [docs/ANIMATION.md](docs/ANIMATION.md) | You make or change a move, a power, an ultimate, a reaction to a hit or an impact frame. Rules with numbers, a checklist, and what the game still does badly |
| [docs/CODE.md](docs/CODE.md) | You write code. Every file, how it all fits together, and how to add fighters, moves, ultimates, maps and sounds |
| [docs/WORKFLOW.md](docs/WORKFLOW.md) | You test, measure, look at the game, or put something live. Also the traps that have already cost time |
| [docs/SPEC.md](docs/SPEC.md) | You want the original brief |
| [README.md](README.md) | You want what players are told: controls, every move, combos |

## What it is

An online platform fighter in the browser, with stick figures, for 2 to 4 players who each sit at their own PC. Eleven fighters, nine maps, weapons, ultimates with cutscenes. TypeScript and Canvas 2D without a game engine. Every client runs the same deterministic simulation (rollback netcode); the server only passes on key presses.

## The owner's standing rules

"The owner" is the person who gives you the prompts.

1. **Update these instructions after every prompt.** The owner asked for this. Before you finish a turn, add what you did to the log in `docs/HISTORY.md`, correct every guide your change made wrong, commit, and push. See [Keeping the instructions current](#keeping-the-instructions-current).
2. **Changes to the game go live only when the owner says "Put it live".** A push to `main` *is* going live. Until then, keep the work on the branch `next`.
3. **Just make the change.** No test screens, no lists of design options to choose from, unless the owner asks to see something first.
4. **Everything is drawn and synthesized in code.** No image or audio files; the only exceptions, by the owner's request, are `client/src/audio/kj21.mp3` and the sound of the clips that Jun's, Shinji's and Arsen's cutscenes follow (`jun.mp3`, `shinji.mp3`, `arsen.mp3` next to it) and of Arsen's attacks (`arsen-moves.mp3`). For sound effects the owner also allows free ones from the internet; ask before downloading (rule 6). Don't take names, art or sounds from other games. When the owner points to a video, take inspiration from it rather than copying it one to one.
5. **Fighters stay who they are.** Don't invent powers or symbols that don't fit them. **KJ, Jun and Shinji are the quality bar** for every fighter, move and cutscene: cinematic, never bland. See [the quality bar](docs/DESIGN.md#the-quality-bar).
6. **Ask before you download a file**, and never ask for, write down or commit passwords, tokens or keys. The owner signs in to things personally. This repo is public: no email addresses, real names or private paths in it.
7. **Say what changed in plain words**, by what a player notices. Say what you could not check. You can't hear, so sound is always one of those things.

## Rules the code must not break

- **The simulation is deterministic.** In `client/src/sim`: no `Math.random`, `Date`, `performance`, DOM or audio, and no `Math.sin/cos/tan/atan2/pow/exp/log`. Allowed are `+ - * /`, `Math.sqrt`, `floor`, `round`, `abs`, `min`, `max`. Angles come from the table in `sim/dirs.ts`, chance from `sim/prng.ts`. One slip and players see different fights (a "desync").
- **All state is plain data** in `GameState` (`sim/types.ts`). Never keep match state anywhere else.
- **Pictures and sounds never feed back into the simulation.** They read the state and the events. Every event has an id, so it isn't played twice when the netcode replays frames.
- **Stats and frame data live only in `client/src/sim/characters/`.**
- **No pairing of fighters worse than 65 to 35** in `npm run balance`.
- **A steady 60 frames per second**, also with "Detail: low". Paint once, then stamp the picture; see [docs/CODE.md](docs/CODE.md#drawing-fast).

## Commands

Run them in the repo's root folder.

| Command | What it does | Takes about |
|---|---|---|
| `npm install` | Gets the packages, once after cloning | up to 1 min |
| `npm run dev` | Game at http://localhost:5173/ and server on port 8080 | |
| `npm test` | All tests | 5 s |
| `npm run build` | Checks all types and builds the page | 5 s |
| `npm run balance -w client -- 400` | CPU against CPU, 400 fights per pairing. Ends with an error if a pairing is worse than 65 to 35 | 70 s |
| `npm run soak` | Five minutes of game time per fighter over a bad connection; must report no desync | 10 s |
| `npm run play -- ultimate Shinji` | Plays an ultimate in an invisible Chrome and saves pictures to `shots/` | 35 s |
| `npm run play -- online Jun Twine` | Plays a two-player match through the server and looks for desyncs. A map's name at the end plays it there | 50 s |
| `npm run play -- strip Jun 4 10 1 100` | A film strip of a move, every single frame side by side | 10 s |
| `npm run play -- scene Brick 0 18 24 6` | A whole cutscene as pictures on one page | 5 s |
| `npm run play -- win Ace,Jun 40,90,200 3` | Victory screens at these frames, side by side | 5 s |
| `npx tsx scripts/readme.ts` (in `client`) | Rewrites the README's part on the fighters from the game's data. Run it after every change to a fighter | 1 s |

The `npm run play` ones need `npm run dev` running, or `--live` to use the public page.

## What to do for every prompt

1. `git fetch`, then look at `git status` and at whether the branch `next` exists. If it does, unreleased work is waiting there: continue on it.
2. Read the top of [docs/HISTORY.md](docs/HISTORY.md) and the guide for the part you change.
3. Make the change. Look at it in the running game yourself, at more than one moment, facing both ways, and in low detail.
4. Run `npm test` and `npm run build`. If you touched `client/src/sim`, also run the balance check and the soak test.
5. Update the instructions (below), and the README if players should know.
6. Commit in small steps that say what changed, and push. Game changes go to the branch `next`, so nothing is lost with a PC and nothing goes live. While `next` exists, commit the instructions there too; without it, instructions go straight to `main`.
7. Tell the owner what changed, and ask whether to put it live.

On "Put it live": merge `next` into `main`, push, delete `next`, wait for both deploys, and then check the live page itself with `npm run play -- online --live` and by playing what changed. The steps are in [docs/WORKFLOW.md](docs/WORKFLOW.md#putting-it-live).

## Keeping the instructions current

After **every** prompt, also the small ones:

- `docs/HISTORY.md`: add an entry at the top of the log (date, what was asked, what you did, what you could not check). Correct "Where things stand" and "Open problems".
- `docs/DESIGN.md`: when the owner says what they like or don't like, or decides something.
- `docs/CODE.md`: when a file, a rule or a way of adding things changes.
- `docs/WORKFLOW.md`: when you learn how to check something, or fall into a new trap.
- `docs/SETUP.md`: when a tool, plugin or skill is added or turns out to be useless.
- This file: only for rules and commands. Keep it short; it is loaded into every session.

Write for someone who has never seen the project. Correct old sentences instead of adding new ones that contradict them. Changes to `*.md` and `docs/` alone don't redeploy the page or restart the server, so you can push them at any time.
