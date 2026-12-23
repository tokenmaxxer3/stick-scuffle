# The original brief

This is what the owner asked for on day one (2026-12-21), word for word, apart from headings and one email address. It still explains *why* the project is built the way it is. The parts on architecture, determinism, netcode, the server and deployment still hold.

**Later requests win.** These parts are out of date:

| The brief says | The game now |
|---|---|
| Light and Heavy attacks, four directions each | **J** basic attack, **W + J** uptilt, **1** to **4** strictly special moves, **5** weapon ability or ultimate |
| Arrow keys or W move and jump | Only A and D move, Space jumps, W does nothing alone, arrow keys only aim the gun |
| No shields | **F** blocks, with very little posture |
| No dash button | Double-tap A or D to dash |
| 1 byte of input per frame | 18 bits (`MAX_INPUT` in `shared/src/index.ts`) |
| 4 characters with their old movesets | 9 fighters, all with new moves; see the README |
| 3 stages | 6, with Downpour as the default |
| Sword and hammer | Also a gun with 6 bullets; every weapon has an ability |
| Nothing about ultimates, marks, blood, cutscenes, the versus intro | All of them exist |
| Combos listed as Light and Heavy presses | `combos` in each character file, checked by `npm test` |
| "Use no names, art, sounds or characters from those games" | Still true. KJ, Jun and Shinji come from stick figure animations at the owner's request and are credited in the README |

---

Build a small, polished 2D platform fighter that runs in the browser and is played online. Each player is on their own PC, with 2–4 players per match, and every player picks a character from a roster where each character has its own moveset. For the look and the chaos, take Stick Fight: The Game (Landfall) as the model: colored stick figures, floppy physics and fast rounds. For the combat, use systems from Super Smash Bros. and Brawlhalla: a damage % instead of a health bar, knockback that grows with %, KOs by launching opponents off-screen, stocks, real combos, and characters who all use the same controls but play very differently. Keep the scope small and the feel tight. Everything must be original. Use no names, art, sounds or characters from those games. "Stick Scuffle" is a working title.

## Architecture

- One repo using npm workspaces:
   - client/: Vite + TypeScript + HTML5 Canvas 2D, no game engine, no physics library. The game simulation lives in client/src/sim and the characters in client/src/sim/characters.
   - server/: Node + TypeScript + the ws library
   - shared/: network message types, constants, and the list of character ids
- Netcode: a deterministic simulation with rollback (GGPO-style). Clients send only their inputs and every client runs the same simulation. The server never runs the game. It manages rooms and relays inputs over WebSockets.
- The client is a static site on GitHub Pages. The server runs on Render.
- No image or audio files. Draw everything in code and make all sound effects with the Web Audio API.
- Fixed 60 Hz simulation step, separate from rendering. All timing is counted in frames.
- Characters and moves are data, with a small amount of code for unique mechanics (see Characters).

## Determinism rules (rollback breaks without these)

- All game state lives in one plain-data object (numbers, arrays, plain objects) so it can be snapshotted and restored quickly. checksum(state) hashes it.
- Character definitions are constants and never change during a match. The state stores only each fighter's character id plus their runtime values (position, velocity, %, current move, timers, and so on).
- Projectiles are entities stored in the game state.
- The sim reads only the state, the constant data and that frame's inputs. Never use Date.now, performance.now, Math.random, the DOM or audio inside the sim. Randomness comes from a seeded PRNG (e.g. mulberry32) kept in the state, seeded by the server at match start.
- Don't use Math.sin/cos/tan/atan2/pow/exp/log inside the sim, because browsers can return slightly different results. Launch angles come from a precomputed table of direction vectors stored as constants. + - * /, Math.sqrt, floor and round are safe.
- Purely visual effects live outside the sim and never feed back into it: ragdoll, particles, screen shake, camera, HUD animations.

## Rollback netcode

- Each frame's input is a 1-byte bitmask: left, right, up, down, jump, light, heavy, dodge.
- Input delay is 2 frames by default (setting: 0–4).
- If a remote input hasn't arrived, predict it by repeating that player's last input. When the real input arrives and differs, restore the snapshot from that frame and re-simulate up to the present.
- Snapshots are kept in a ring buffer and rollback goes at most 8 frames. If a player falls further behind than that, stall until their inputs arrive.
- Keep clients in step: a client running ahead of the others drops a frame now and then until they match.
- Sounds and hit effects must not repeat during re-simulation. Give every effect an id (frame + fighter + move), play each id once, and drop effects from frames that were rolled back and didn't happen.
- Desync check: every 60 frames, clients exchange the checksum of their latest confirmed frame. On a mismatch, log the frame and show DESYNC in the debug overlay.
- Testing tools:
   - Loopback mode: two clients in one page with fake latency and jitter (e.g. ?fakeLag=120&jitter=30).
   - Vitest tests: for every character, the same recorded inputs run twice give the same checksums, and a run with random rollbacks forced in ends with the same checksum as a run without them.

## Server

- Jobs: create a room with a 5-letter code, join by code, keep lobby state (including each player's character and color), assign player slots, resolve "Random" character picks, pick the match seed, broadcast match start, relay inputs and checksums inside a room, answer ping/pong.
- Validate every message: schema check, maximum message size, at most 4 players per room, a rate limit per connection, player names of at most 16 characters of plain text, and character ids that exist in the shared roster list. Ignore messages from clients that aren't in a room.
- Delete a room when it's empty or after 30 idle minutes. Serve a /health endpoint that returns 200.
- No accounts and no database.

## Menus, lobby and match flow

- Main menu: Play Online (Create Room / Join Room), Practice vs CPU (offline), Training (offline), Controls, Settings.
- Create Room shows the code and a share link (…?room=ABCDE). Opening the link joins the room directly.
- Lobby: each player's name, character, color and ping.
- Character select inside the lobby: each player picks a character or Random, and a color. Several players can pick the same character, but colors must be unique. Each character card shows the name, a one-line playstyle, and bars for speed, power, weight and range.
- The host chooses the stage, stocks (1–5), an optional 3-minute timer, and weapons on/off. Everyone presses Ready, then the host starts.
- After the match, the results screen shows the winner, each player's character, KOs, damage dealt and longest combo, then everyone returns to the same lobby. Players can switch characters before the rematch.
- If a player disconnects mid-match, end the match for everyone, show "<name> left" and return to the lobby. No dropping in or out mid-match.
- If the client loses the server connection, show "Reconnecting…". Go back to the menu if it isn't back within 10 s.

## Characters

### How characters are built

- Each character is one file in client/src/sim/characters/ that exports: id, name, a one-line playstyle, stats, poses, moves, and optional mechanic hooks. Adding a character means adding one file and registering it in the roster, with no engine changes unless it needs a new building block.
- Stats: weight (scales the knockback they take), run speed, air speed, jump height, gravity, max fall speed, number of air jumps, hurtbox size.
- Every character has the same move slots, so the controls never change:
   - ground Light and Heavy × neutral / side / up / down
   - air Light and Heavy × neutral / side / up / down (air up-heavy is the recovery move)
   - dash attack
- Moves are built from shared building blocks, so most moves need no new code: hitbox (optionally multi-hit), lunge (a movement impulse), projectile spawn, armor, counter, teleport. Each move has frame data as described under Combat.
- Unique mechanics are small named hooks in the deterministic sim (onUpdate, onHit, onLand). Never scatter character-specific checks across the engine.
- Look: still stick figures drawn in the player's color, but every character has its own silhouette (line thickness, head size, proportions, one accessory) and its own poses. Players must be able to tell characters apart at a glance, even in the same color.
- Every character gets a move list, shown in the pause menu and in Training.

### Starting roster (4)

- Ace, all-rounder. Average in everything, 2 air jumps.
   - Mechanic: ground down-heavy is a counter. If Ace is hit during frames 4–20 of the move, he slips past the attack and strikes back.
   - Build Ace first and use him as the baseline for tuning everyone else.
- Brick, heavyweight. Slow, weight 1.3, 1 air jump, big knockback, KOs early, short combos.
   - Mechanic: while charging a heavy, he has armor. Hits under 8% damage don't put him in hitstun (he still takes the damage).
- Zip, speedster. Fast, weight 0.8, 3 air jumps, quick multi-hit lights with low damage each, the longest combos, gets KO'd early.
   - Mechanic: on hit, a dash can cancel the recovery frames of any light attack.
- Volt, zoner. Average speed, weight 0.9, weak up close.
   - Mechanic: neutral heavy fires an energy ball. Charging makes it bigger and slower. At most 2 of his balls on screen at once.
   - His recovery is a short teleport in the held direction.

## Balance

- A headless balance script runs hard-CPU vs hard-CPU matches for every character pairing using the deterministic sim (much faster than real time) and prints a win-rate table. Treat it as a rough check, not the only measure.
- Tune stats and frame data only in the character data files.

## Movement

- Movement values come from each character's stats.
- Running with acceleration and friction. One ground jump + the character's air jumps. Short hop vs full hop. Fast-fall. Drop through soft platforms.
- Wall-jump off stage walls, once per time in the air.
- Dodge (the same for all characters): spot dodge on the ground, directional air dodge in the air. About 12 invincible frames and about a 1 s cooldown. One air dodge per time in the air.
- Recovery: each character's air up-heavy, usable once per time in the air.

## Combat

- Two attack buttons, Light and Heavy. The direction held (neutral, side, up, down) picks the move from the character's moveset.
- Frame data for each move: startup, active and recovery frames, hitboxes, damage %, base knockback, knockback growth, launch angle, plus any building-block options (armor threshold, projectile, multi-hit count, and so on).
- Damage % runs from 0 to 999. There is no health bar.
- Knockback: kb = (base + growth * (targetPercent + damage) / 100) / targetWeight, launched along the move's angle. Hitstun = kb * 0.4 frames (tune this).
- Hitstop: 3 + damage * 0.5 frames. Screen shake scales with knockback.
- Ground heavies can be charged: hold up to 60 frames for up to 1.5x damage and knockback.
- Each character has at least one spike (a move that launches downward).
- No shields. Dodging is the defense.
- KO: crossing a blast zone costs a stock and sets off a burst at the screen edge. The fighter respawns on a platform with 2 s of invincibility.

## Combos (the core of the game)

- 6-frame input buffer.
- Each character has a jab string (Light → Light → Light, or a longer multi-hit for Zip) that ends in a launcher.
- On hit: a light attack can cancel into a heavy during its recovery, and attacks can be jump-cancelled into aerials.
- Tune hitstun so every character has true combos at 0–60%, and combos naturally end at high % because the target flies too far.
- Anti-infinite rules, within a single combo:
   - hit n gets hitstun × 0.85^(n-1) and damage × 0.9^(n-1)
   - a move used again in the same combo deals 0.7× knockback and hitstun
- Combo counter near the victim (e.g. "4 HITS · 31%"). Track the longest combo per player.
- Write 2 combos per character into the README that really work, including online at 2 frames of input delay, with the % range for each.

## Stages (3)

- Plateau: a main platform with 2 floating soft platforms.
- Flatline: a wide flat platform with walls under the edges.
- Drift: a main platform plus one platform that moves side to side, driven by the frame counter.
- Each stage needs blast zones well outside the visible area, spawn points, and a simple parallax background.

## Camera

- Smash-style camera that pans and zooms to keep every fighter in frame.
- A fighter who goes off-screen is shown as an edge bubble at their position.

## Controls (one player per PC; rebindable and saved to localStorage)

- Keyboard: WASD or arrow keys move/aim, Space jump, J light, K heavy, L or Shift dodge.
- Gamepad: stick or d-pad to move, A jump, X light, B heavy, LT/RT dodge.

## Practice vs CPU and Training (offline only)

- The CPU can play any character. It has 3 difficulty levels with reaction delays of 20 / 12 / 6 frames.
- The CPU sends virtual inputs through the normal input interface.
- Shared behaviour: get back to the stage first whenever it's off-stage, and sometimes dodge.
- Each character has a CPU playstyle profile (preferred distance, favourite moves, how aggressive it is):
   - Ace mixes it up
   - Brick waits and punishes
   - Zip rushes in
   - Volt keeps its distance and shoots
- Training: pick your character and the dummy's character, set and reset %, see the move list and the debug overlay.

## HUD and debug

- HUD: each player's name, a small drawing of their character's head in their color, stock icons, ping, and a damage % that shakes on hit and changes from white to yellow to red.
- Debug overlay (F1): hitboxes, hurtboxes, fighter states, current move and frame, ping, rollback frames, frame advantage, DESYNC warning.

## Game feel

Hitstop, screen shake, line-burst hit sparks, launch trails, dust on landing and turning, slow-motion zoom on the match-winning KO. Generated sound effects for attacks, hits (scaled to damage), KOs and jumps. Each character also gets its own attack sound (Brick deep thuds, Zip sharp snaps, Volt an electric buzz, Ace in between).

## Weapons (last milestone; host can turn them off)

- A crate falls about every 15 s at a position chosen by the seeded PRNG. Press Light while touching it to pick it up.
- Sword: longer reach. Hammer: slow, huge knockback.
- A weapon changes the hitbox size, damage and knockback of the holder's own moves through a multiplier table, so it works with every character.
- Light + Heavy together throws the weapon: 8% damage, light knockback.

## Milestones (the game stays playable after each one; commit and push after each)

1. Repo setup, game loop, input, one stage, movement, camera (offline).
2. Character system and move building blocks, with Ace complete: frame data, %, knockback, hitstun, hitstop, blast zones, stocks, HUD, Training with a dummy.
3. Deterministic sim + rollback in loopback mode with fake lag. Determinism tests pass.
4. Server, rooms, codes, links, lobby with character select, input relay. Ace vs Ace works between two browser windows, then between two PCs.
5. Brick, Zip and Volt with their mechanics, 3–4 player matches, dodges, wall-jumps, ragdoll, effects, audio.
6. Results screen, CPU practice with character profiles, balance script, the other 2 stages, control rebinding, move lists.
7. Weapons, polish, deployment, README.

## Deployment

- Client: a GitHub Actions workflow builds client/ and deploys it to GitHub Pages on every push to main. Set Vite's base to /stick-scuffle/. The server URL comes from VITE_SERVER_URL, stored as a GitHub repository variable. Production must use wss://.
- Server: a render.yaml Blueprint for a Node web service from server/, in the region closest to the players (e.g. Frankfurt for Europe). I will sign in to Render and connect the repo myself. Tell me when it's ready and what to click.
- Free Render instances can sleep when idle, so show "Waking up server…" on the menu while the first connection is being made.

## GitHub

- Run git init first and set the git identity for this repo only. (The address is left out here, because this repo is public.)
- Create the repo and push: gh repo create tokenmaxxer3/stick-scuffle --public --source=. --push
- If gh isn't signed in, stop and ask me to run gh auth login. Never ask for, write down or commit passwords, tokens or API keys. Put .env in .gitignore.
- Add a .gitignore (node_modules, dist, .env) and an MIT license. Make small, clearly described commits.

## Definition of done

- npm install, then npm run dev starts the client and server locally. npm run build and npm test pass with no TypeScript errors.
- All 4 characters are playable online with complete movesets, and their unique mechanics work.
- Players on different PCs and different networks can create and join a room by code or link and play a full 3-stock match, with 2 players and with 4, using any mix of characters.
- With 100 ms of fake latency, controls still feel responsive and a 5-minute match finishes with no DESYNC, for every character.
- In the balance script, no pairing is worse than 65/35.
- Steady 60 fps with 4 fighters in Chrome and Firefox, including during rollbacks.
- The README combos (2 per character) work online.
- Live: client on GitHub Pages, server on Render. The README has the play URL, how to play online, controls, each character's move list and combos, and how to run it locally.
