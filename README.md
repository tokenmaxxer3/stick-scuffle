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

| Action | Keyboard | Gamepad |
|---|---|---|
| Move, aim attacks | WASD or arrow keys | Left stick or D-pad |
| Jump (hold for a full jump, tap for a short hop) | Space | A |
| Light attack, pick up a crate you are touching | J | X |
| Heavy attack (hold on the ground to charge) | K | B |
| Dodge (add a direction in the air) | L or Shift | LT or RT |
| Throw a held weapon | Light + Heavy | Light + Heavy |
| Drop through a thin platform, fall faster | Down | Down |
| Pause, move list | Esc | – |
| Hitboxes and network stats | F1 | – |

Every key and button can be changed under **Controls**.

Hold a direction with an attack to get a different move. Moves are listed facing right; "Side" means left or right. Lights that hit can be cancelled into a heavy, and any move that hits can be cancelled into a jump.

**Weapon crates** fall about every 15 seconds (the host can turn them off). The sword reaches farther. The hammer is slow and hits very hard. A thrown weapon does 8%.

## Characters

Startup is in frames at 60 per second: 3f means the move can hit after 3 frames.

The combos are true combos: once the first hit lands, the rest can't be escaped in the listed % range. "Full jump" means hold jump; "Forward" means toward the opponent. Start next to the opponent. The ranges were measured on Ace, each press may come up to 3 frames late, and they work online at the default 2 frames of input delay. All of that is checked by `npm test`.

### Ace

All-rounder with a counter. Good at everything, best at nothing. Weight 1.0, 2 air jumps.

| Input | Move | Damage | Startup | What it does |
|---|---|---|---|---|
| Light | Jab | 2.5% | 3f | Quick punch. Press again to continue the string. |
| Light, Light | Jab 2 | 2.5% | 3f | Second punch of the string. |
| Light, Light, Light | Rising Kick | 5% | 4f | String finisher that launches upward. |
| Side + Light | Side Kick | 6% | 4f | Fast poke with good reach. |
| Up + Light | Uppercut | 5% | 4f | Pops opponents straight up for juggles. |
| Down + Light | Low Sweep | 5% | 4f | Low kick that pops opponents up a little. |
| Heavy | Haymaker | 13% | 11f | Stepping punch. Charge it for power. |
| Side + Heavy | Spin Kick | 15% | 13f | His strongest sideways launcher. |
| Up + Heavy | Sky Splitter | 14% | 11f | Two-handed overhead strike that launches upward. |
| Down + Heavy | Slip Counter | – | 20f | Counter: if hit on frames 4-20, Ace slips past and strikes back. |
| Run + Light | Shoulder Rush | 8% | 6f | Running shoulder charge. |
| Air Light | Twirl Kick | 6% | 4f | Kicks all around him. |
| Air Side + Light | Air Jab | 7% | 5f | Fast forward punch in the air. |
| Air Up + Light | Flip Kick | 6% | 5f | Upward kick for juggles. |
| Air Down + Light | Drop Kick | 7% | 7f | Kicks down and forward. |
| Air Heavy | Cyclone | 3×2.5 + 6% | 8f | Spinning multi-hit that ends in a launch. |
| Air Side + Heavy | Heavy Swing | 12% | 11f | Big forward swing that knocks opponents away. |
| Air Up + Heavy | Rising Uppercut | 8% | 4f | Recovery: launches Ace upward. Once per jump. |
| Air Down + Heavy | Meteor Stomp | 13% | 14f | Spike: slams opponents straight down. |

Combos:

- **Pop and twirl** (10–80%): Up+Light, full jump, Light (Twirl Kick)
- **Eye of the storm** (40–100%): Up+Light, full jump, Heavy (Cyclone)

### Brick

Heavyweight. Slow but KOs early. Charging heavies shrug off hits under 8%. Weight 1.3, 1 air jump.

| Input | Move | Damage | Startup | What it does |
|---|---|---|---|---|
| Light | Hammer Fist | 4% | 5f | Heavy jab. Press again to continue the string. |
| Light, Light | Backhand | 4% | 5f | Second hit of the string. |
| Light, Light, Light | Rising Elbow | 7% | 5f | String finisher that launches upward. |
| Side + Light | Shove | 8% | 7f | Two-handed push with good reach. |
| Up + Light | Helmet Butt | 7% | 6f | Upward headbutt. |
| Down + Light | Stomp | 7% | 6f | Low stomp that pops opponents up. |
| Heavy | Boulder Punch | 18% | 15f | Huge straight punch. Armored while charging. |
| Side + Heavy | Wrecking Swing | 20% | 16f | His strongest sideways launcher. Armored while charging. |
| Up + Heavy | Skyward Heave | 17% | 14f | Two-fisted upward smash. Armored while charging. |
| Down + Heavy | Ground Pound | 16% | 15f | Smashes the floor and hits both sides. Armored while charging. |
| Run + Light | Bulldozer | 11% | 8f | Running shoulder tackle. |
| Air Light | Body Spin | 8% | 6f | Spins with arms out. |
| Air Side + Light | Big Hook | 9% | 7f | Wide hook in the air. |
| Air Up + Light | Helmet Bash | 8% | 6f | Upward bash for juggles. |
| Air Down + Light | Knee Drop | 9% | 9f | Drops a knee down and forward. |
| Air Heavy | Cannonball | 15% | 12f | Curls up and crashes outward. |
| Air Side + Heavy | Anvil Swing | 17% | 14f | Massive forward swing. |
| Air Up + Heavy | Rocket Leap | 10% | 6f | Recovery: a big jump with a fist up. Once per jump. |
| Air Down + Heavy | Meteor Drop | 16% | 16f | Spike: drops like a stone and slams opponents down. |

Combos:

- **Sweep and swat** (20–70%): Down+Light, full jump holding forward, Light
- **Rocket** (20–150%): Up+Light, full jump, Up+Heavy (Rocket Leap)

### Zip

Speedster. Long combos, light body. After a light hits, Dodge dashes out of it. Weight 0.8, 3 air jumps.

| Input | Move | Damage | Startup | What it does |
|---|---|---|---|---|
| Light | Flurry | 1.5% | 2f | Very fast jab. Press again to continue the string. |
| Light, Light | Flurry 2 | 1.5% | 2f | Second jab of the string. |
| Light, Light, Light | Blur | 3×1% | 2f | A burst of three rapid jabs. |
| Light, Light, Light, Light | Rising Flip | 4% | 3f | String finisher that launches upward. |
| Side + Light | Snap Kick | 4% | 3f | Quick forward kick. |
| Up + Light | Flick Up | 3.5% | 3f | Fast upward kick for juggles. |
| Down + Light | Ankle Tap | 3.5% | 3f | Low kick that pops opponents up. |
| Heavy | Palm Burst | 10% | 9f | Quick palm strike. Charge it for power. |
| Side + Heavy | Drill Kick | 3×1.7 + 6% | 10f | Spinning multi-hit kick that ends in a launch. |
| Up + Heavy | Spiral Up | 3×2 + 5% | 9f | Upward spin: several hits, then a launch. |
| Down + Heavy | Split Sweep | 8% | 8f | Kicks both sides at once. |
| Run + Light | Dart | 4.5% | 4f | Running lunge. Slips through attacks as it starts and through projectiles until it ends. |
| Air Light | Whirl | 2×2 + 3% | 3f | Spinning kicks all around. |
| Air Side + Light | Jab Kick | 4.5% | 4f | Fast forward kick in the air. |
| Air Up + Light | Scissor Up | 4% | 4f | Upward scissor kick for juggles. |
| Air Down + Light | Pogo | 4% | 5f | Kicks down and forward. |
| Air Heavy | Tornado | 4×1.5 + 5% | 6f | Spinning multi-hit that ends in a launch. |
| Air Side + Heavy | Flying Knee | 9% | 8f | Strong forward knee. |
| Air Up + Heavy | Updraft | 3×1.5 + 4% | 3f | Recovery: spins upward, hitting several times. Once per jump. |
| Air Down + Heavy | Needle Drop | 8% | 10f | Spike: dives feet first and drives opponents down. |

Combos:

- **Blink sweep** (0–110%): Down+Light, Dodge+Forward (blink), Forward+Heavy
- **Whirlwind** (20–110%): Up+Light, full jump, Heavy (Tornado)

### Volt

Zoner. Keeps you away with energy balls; weak up close. Teleports to recover. Weight 0.9, 2 air jumps.

| Input | Move | Damage | Startup | What it does |
|---|---|---|---|---|
| Light | Spark Tap | 2% | 4f | Weak jab. Press again to continue the string. |
| Light, Light | Spark Tap 2 | 2% | 4f | Second tap of the string. |
| Light, Light, Light | Static Pop | 4% | 4f | String finisher that pops opponents up. |
| Side + Light | Arc Lash | 5% | 7f | Long-reaching electric lash. |
| Up + Light | Antenna Zap | 4% | 5f | Zaps the air above. |
| Down + Light | Ground Spark | 4% | 6f | Low spark along the floor. |
| Heavy | Volt Ball | 8.5% | 16f | Fires an energy ball. Charge: bigger, slower, stronger. Two at most. |
| Side + Heavy | Coil Burst | 13% | 12f | Long-range forward blast. |
| Up + Heavy | Thunderhead | 12% | 12f | Lightning above his head. |
| Down + Heavy | Ground Surge | 11% | 14f | Electricity bursts out on both sides. |
| Run + Light | Lightning Slide | 6% | 6f | Running slide. |
| Air Light | Static Ring | 5% | 5f | Ring of static around him. |
| Air Side + Light | Air Arc | 5.5% | 6f | Forward arc with good reach. |
| Air Up + Light | Spark Crown | 5% | 5f | Upward zap for juggles. |
| Air Down + Light | Drop Shock | 6% | 7f | Downward zap. |
| Air Heavy | Air Volt Ball | 7% | 12f | Fires a smaller energy ball in the air. Two at most. |
| Air Side + Heavy | Overload Palm | 11% | 12f | Strong forward palm. |
| Air Up + Heavy | Blink | – | 8f | Recovery: teleports in the held direction (up if none). Once per jump. |
| Air Down + Heavy | Lightning Rod | 10% | 14f | Spike: a bolt straight down. |

Combos:

- **Spark lift** (30–90%): Up+Light, full jump, Light
- **Chain lightning** (40–130%): Up+Light, full jump holding forward, Up+Light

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
