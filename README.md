# Stick Scuffle

A stick-figure platform fighter for 2–4 players, each on their own computer, in the browser. Knock the others off the stage; the more damage they carry, the farther they fly.

**Play: https://tokenmaxxer3.github.io/stick-scuffle/**

Everything here is original: characters, art (drawn in code) and sounds (synthesized in code).

## Play online

1. Open the link above, enter a name and choose **Play online**, then **Create room**.
2. Send the 5-letter code or the invite link (**Copy invite link**) to 1–3 friends. They open the link, or choose **Play online** and enter the code.
3. Everyone picks a character and presses **Ready**. The host sets the stage, stocks, timer and weapons, then starts.

The game server sleeps when nobody has used it for a while. The first connection can then take up to a minute; the game keeps trying and says so.

If your connection drops during a match, the game reconnects by itself for up to 10 seconds. Matches use rollback netcode with 2 frames of input delay, which you can change in Settings.

No friends around? **Practice vs CPU** has 1–3 opponents at three levels. **Training** has a dummy, hitboxes (F1) and position reset (R).

## Controls

Every fighter has five moves, one per key. No directions to hold.

| Action | Keyboard | Gamepad |
|---|---|---|
| Moves 1 to 5 | 1, 2, 3, 4, 5 | X, Y, B, RB, RT |
| Move left and right | A and D, or arrow keys | Left stick or D-pad |
| Jump (hold for a full jump, tap for a short hop) | Space, W or Up | A |
| Dodge (add a direction in the air) | Shift or Q | LT |
| Pick up a crate you are touching, throw a held weapon | E | LB |
| Drop through a thin platform, fall faster | S or Down | Down |
| Pause, move list | Esc | – |
| Hitboxes and network stats | F1 | – |

Every key and button can be changed under **Controls**.

**Weapon crates** fall about every 15 seconds (the host can turn them off). The sword reaches farther. The hammer is slow and hits very hard. A thrown weapon does 8%.

### How combos work

1. Get close and press **1** a few times. The last hit of the string pops the opponent up.
2. Press any other number. When a move has hit, the next one glides you to the opponent by itself, on the ground or in the air.
3. Finish with **5**. It hits hardest and sends them flying.

You can press the numbers quickly: they are remembered and played in order while your hits land. Each move except the punches has a cooldown, shown in the lower left corner, so a combo ends when you run out of moves. A jump also cancels a move that hit.

The roles are the same for everyone: 1 is the string, 2 launches and gets you back to the stage, 3 closes the distance (Volt's reaches far instead), 4 is the special, 5 is the finisher.

## Characters

The listed combos can't be escaped once the first hit lands. `npm test` checks them on Ace from 0 to 100%, at different pressing speeds, and online at the default 2 frames of input delay.

### Ace

All-rounder. Every move links into every other, and his 4 counters. Weight 1.0, 2 air jumps.

| Press | Move | Damage | Cooldown | What it does |
|---|---|---|---|---|
| 1 | Jab | 2.5% | – | Quick punch. Keep pressing 1 for the string. |
| 1, 1 | Cross | 2.5% | – | Second punch. |
| 1, 1, 1 | Rising Kick | 5% | 1 s | Pops them up, ready for any other move. |
| 2 | Rising Uppercut | 7% | 2 s | Launches them and carries Ace up. Gets him back to the stage. |
| 3 | Shoulder Rush | 7% | 3 s | Charges forward, on the ground or in the air. |
| 4 | Slip Strike | 9% | 5.5 s | Spinning strike. Get hit while winding up and Ace slips past and strikes back harder. |
| 5 | Spin Kick | 15% | 6 s | Finisher. Sends them flying sideways. |

Combos:

- **Bread and butter** (5 hits): 1 1 1 2 5
- **Everything** (7 hits): 1 1 1 2 4 3 5

### Brick

Heavyweight. Slow but KOs early. Weak hits do not stop his 3, 4 and 5. Weight 1.3, 1 air jump.

| Press | Move | Damage | Cooldown | What it does |
|---|---|---|---|---|
| 1 | Hammer Fist | 4.2% | – | Heavy jab. Keep pressing 1 for the string. |
| 1, 1 | Backhand | 4.2% | – | Second hit. |
| 1, 1, 1 | Rising Elbow | 7.4% | 1 s | Pops them up, ready for any other move. |
| 2 | Rocket Leap | 8.4% | 2.5 s | Leaps fist first and launches them. Gets him back to the stage. |
| 3 | Bulldozer | 9.5% | 3.5 s | Tackle that shrugs off the lightest hits, on the ground or in the air. |
| 4 | Ground Pound | 11.5% | 6 s | Armored. Smashes both sides; in the air he drops onto them. |
| 5 | Wrecking Swing | 18% | 7 s | Armored finisher. The hardest hit in the game. |

Combos:

- **Demolition** (4 hits): 1 1 1 5
- **Rocket ride** (7 hits): 1 1 1 3 2 4 5

### Zip

Speedster. The longest combos, but light. His 3 is ready again whenever it hits. Weight 0.8, 3 air jumps.

| Press | Move | Damage | Cooldown | What it does |
|---|---|---|---|---|
| 1 | Flurry | 1.8% | – | Very fast jab. Keep pressing 1 for the string. |
| 1, 1 | Flurry 2 | 1.8% | – | Second jab. |
| 1, 1, 1 | Blur | 3×1.2% | – | Three rapid jabs. |
| 1, 1, 1, 1 | Rising Flip | 4.5% | 1 s | Pops them up, ready for any other move. |
| 2 | Updraft | 3×1.8 + 4.5% | 1.7 s | Spins upward, hitting several times. Gets him back to the stage. |
| 3 | Dart | 5.5% | 2.5 s | Lunge that slips through projectiles. Ready again as soon as it hits, up to three times in a combo. |
| 4 | Tornado | 4×1.8 + 5.5% | 4 s | Spinning kicks all around him, then a launch. |
| 5 | Drill Kick | 3×1.8 + 9% | 5 s | Finisher. Drills through them, then sends them flying. |

Combos:

- **Pinball** (15 hits): 1 1 1 1 3 2 5
- **Hurricane** (20 hits): 1 1 1 1 2 4 3 5

### Volt

Zoner. Keeps you away with energy balls and long reach; weak up close. Weight 0.9, 2 air jumps.

| Press | Move | Damage | Cooldown | What it does |
|---|---|---|---|---|
| 1 | Spark Tap | 2% | – | Weak jab. Keep pressing 1 for the string. |
| 1, 1 | Spark Tap 2 | 2% | – | Second tap. |
| 1, 1, 1 | Static Pop | 4% | 1 s | Pops them up, ready for any other move. |
| 2 | Blink | 5% | 2.5 s | Shocks everyone close, then teleports up (hold a direction to go diagonally). Gets him back to the stage. |
| 3 | Arc Lash | 7% | 1.7 s | Electric lash with the longest reach. |
| 4 | Volt Ball | 6% | 1.3 s | Fires an energy ball. Two at most. |
| 5 | Coil Burst | 13% | 6 s | Finisher. A blast well in front of him; strongest at the tip. |

Combos:

- **Short circuit** (5 hits): 1 1 1 3 5
- **Overload** (7 hits): 1 1 1 2 4 3 5

## Run it locally

You need [Node.js](https://nodejs.org) 20 or newer.

```
npm install
npm run dev
```

This starts the client at http://localhost:5173/ and the game server on port 8080. Open the page in two windows to play against yourself.

| Command | What it does |
|---|---|
| `npm run build` | Type-checks everything and builds the client into `client/dist` |
| `npm test` | Runs the tests (determinism, rollback, combos, weapons, server) |
| `npm run balance` | Plays 100 CPU matches per pairing; fails if one is worse than 65/35. Use `npm run balance -w client -- 300` for more matches |
| `npm run soak` | Plays 5 minutes per character over a fake 100 ms connection and checks for desyncs |

To see rollback at work, open http://localhost:5173/?fakeLag=120&jitter=30 and press F1. It runs two clients side by side with 120 ms of lag each way.

## How it works

- `client/src/sim` is the game itself: deterministic, 60 steps per second, no browser code. Stats and frame data live in `client/src/sim/characters`.
- `client/src/net` is the rollback netcode. Players exchange only inputs; checksums are compared every second to detect desyncs.
- `server` relays messages between the players in a room and never runs the game.
- `shared` holds the message types both sides use.

## Deployment

The client deploys to GitHub Pages on every push to `main` (`.github/workflows/pages.yml`). The server is a [Render](https://render.com) web service described by `render.yaml`.

To set up your own copy:

1. On Render, choose **New > Blueprint**, connect the repository and apply. Set `ALLOWED_ORIGINS` in `render.yaml` to the address of your page.
2. On GitHub, under **Settings > Pages**, set **Source** to **GitHub Actions**.
3. Under **Settings > Secrets and variables > Actions > Variables**, add `VITE_SERVER_URL` with your server's address, such as `wss://stick-scuffle-server.onrender.com`.
4. Under **Actions**, run **Deploy client to GitHub Pages** again.

## License

[MIT](LICENSE)
