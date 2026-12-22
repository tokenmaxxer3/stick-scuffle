# Stick Scuffle

A stick-figure platform fighter for 2–4 players, each on their own computer, in the browser. Knock the others off the stage; the more damage they carry, the farther they fly.

**Play: https://tokenmaxxer3.github.io/stick-scuffle/**

The art is drawn in code and the sounds are synthesized in code. Everything is original except KJ, who comes from an animation (see [Credits](#credits)).

## Play online

1. Open the link above, enter a name and choose **Play online**, then **Create room**.
2. Send the 5-letter code or the invite link (**Copy invite link**) to 1–3 friends. They open the link, or choose **Play online** and enter the code.
3. Everyone picks a fighter (or **Random**) and a color, and presses **Ready**. The host sets the stage, stocks and timer, turns weapons and orbs on or off, then starts.

The game server sleeps when nobody has used it for a while. The first connection can then take up to a minute; the game keeps trying and says so.

If your connection drops during a match, the game reconnects by itself for up to 10 seconds. Matches use rollback netcode with 2 frames of input delay, which you can change in Settings.

Every fight opens with a versus screen that introduces the fighters. Against the CPU you can skip it with **J** or **Enter** (A on a gamepad).

No friends around? **Practice vs CPU** has 1–3 opponents at three levels. **Training** has a dummy that can stand, jump or block, plus weapons, your ultimate, hitboxes (F1) and position reset (R).

Runs slowly? Set **Detail** to low in Settings or the pause menu. Too loud? **Sound volumes** in Settings and **Sound** in the pause menu have a master volume and one each for attacks, hits, movement, pickups, rain and thunder, and the menu.

## Controls

Every fighter has a basic attack and four powers, one per number key: fire for Ace, stone and gravity for Brick, wind and shadows for Zip, lightning for Volt, starlight for Comet, living thread for Twine, bare fists for KJ. Holding a weapon adds a fifth, and catching the orb turns it into an ultimate.

| Action | Keyboard | Gamepad |
|---|---|---|
| Move left and right | A and D | Left stick or D-pad |
| Dash, on the ground or in the air | A or D twice, quickly | Left or right twice, quickly |
| Jump (hold for a full jump, tap for a short hop) | Space | A |
| Basic attack | J | X |
| Uptilt: takes you and your opponent into the air | W + J | Up + X |
| Moves 1 to 4 | 1, 2, 3, 4 | Y, B, RB, RT |
| Weapon ability, or your ultimate | 5 | Right stick click |
| Aim the gun, in eight directions | Arrow keys | Right stick |
| Fire the gun | J | X |
| Block (hold, on the ground) | F | LT |
| Dodge (add a direction in the air) | Shift or Q | LB |
| Catch the orb, pick up a crate you are touching, throw a held weapon | E | Left stick click |
| Drop through a thin platform, fall faster | S | Down |
| Pause, move list | Esc | – |
| Hitboxes and network stats | F1 | – |

Every key and button can be changed under **Controls**.

### Dashing

A dash covers about two body lengths in a sixth of a second. You can go straight from it into an attack, a move, a jump or a block. In the air it holds your height for a moment, which helps you get back to the stage, but you get only one until you land. A dash does not protect you from hits; a dodge does.

### Combos

1. Get close and press **J** a few times. The last hit of the string pops the opponent up. **W + J** takes both of you into the air instead, and you can go on with J there.
2. Press any number. When something has hit, the next move glides you to the opponent by itself, on the ground or in the air.
3. Finish with **4**. It hits hardest and sends them flying.

You can press the keys quickly: they are remembered and played in order while your hits land. The moves have cooldowns, shown in the lower left corner, so a combo ends when you run out of them. A jump also cancels a move that hit.

Every fighter's **1** launches and gets you back to the stage, and **4** is the finisher. One of **2** and **3** is a grab.

### Blocking and grabs

Holding **F** stops every hit, but only for a moment. Blocking uses up your posture (the bar under your feet): a little while you hold it, and as much as the damage of each hit you block. It takes about one string, or three seconds of holding. When it runs out your guard breaks and you are helpless for over a second. Posture comes back while you are not blocking.

Grabs go through a block. Hit first, dodge or jump to beat a grab.

### Weapons

Crates fall about every 15 seconds (the host can turn them off). The sword reaches farther. The hammer is slow and hits very hard. The gun shoots. A thrown weapon does 8%. Each weapon has its own ability on **5**:

| Weapon | Ability | Damage | Cooldown | What it does |
|---|---|---|---|---|
| Sword | Impale | 16% | 6 s | Lunges sword first. Whoever it catches is run through the stomach, then kicked off the blade. Goes through blocks. |
| Hammer | Earthshaker | 11% | 7 s | Leaps and brings the hammer down on both sides. Breaks any block. |
| Gun | Pistol Whip | 9% | 5 s | Cracks them with the grip. Needs no bullets. |

The gun has six bullets of 5% each. Hold the arrow keys to aim (two at once for a diagonal) and press **J** to fire; without an arrow key it fires straight ahead. A bullet pushes whoever it hits along its path, and a block stops it. When the gun is empty, J is your basic attack again and **E** throws the gun away.

### Ultimates

A glowing orb flies over the stage about every half minute (the host can turn it off together with the weapons). Hit it, or touch it and press **E**, and you start to burn: **5** is now your ultimate. You keep it until you use it or get knocked out.

Time stops for everyone else while an ultimate starts. After that they have a tenth of a second to get away. It can't be blocked, countered or interrupted, and it knocks out most fighters from about 60 to 90%. KJ's is different: his dash has to catch somebody. If it misses, it is used up; if it catches someone, they are out, whatever their damage.

| Fighter | Ultimate | What happens |
|---|---|---|
| Ace | Firebird | He becomes a giant phoenix, sweeps everyone up in a loop across the stage and dives back down as an exploding sun. |
| Brick | Colossus | A stone giant rises behind the stage, pulls everyone in, claps, punches and brings both fists down. |
| Zip | Midnight | Night falls. He disappears and cuts everyone in reach from all sides; then all the cuts open at once. |
| Volt | Storm Dragon | A dragon of lightning rushes across the stage, coils around everyone it caught and strikes from above. |
| Comet | Morning Star | High above the world he gathers a little light from everything alive into a new star, and drops it on everybody. |
| Twine | Curtain Call | The stage becomes a puppet theatre. Two giant hands dance everyone he caught through the air, then golden shears cut the strings. |
| KJ | Unlimited Flex Works | The 21 Series. He dashes, grabs the first person in his way, and the whole match stands still for a 20-second cutscene that ends in one punch. |

## Maps

- **Downpour** (default): a wide rooftop over a harbor city on a stormy night, with two scaffolds and a girder that a crane swings across.
- **Undertow**: the deck of a sunken ship in a drowned city, with a wide yard and a crow's nest above it.
- **Singularity**: a station hanging over a black hole while a planet falls apart next to it. A short stage, with a rock drifting off either end.
- **Plateau**: a sunny hill below the castle, with two platforms.
- **Flatline**: the festival square at sunset. One wide floor and nothing else.
- **Drift**: a terrace in the clouds, with one platform that moves from side to side.

## Characters

The listed combos can't be escaped once the first hit lands. `npm test` checks them on Ace from 0 to 100%, at different pressing speeds, and online at the default 2 frames of input delay.

### Ace

Fire. An all-rounder whose moves all link, and whose 3 counters with a teleport. Weight 0.9, 2 air jumps.

| Press | Move | Damage | Cooldown | What it does |
|---|---|---|---|---|
| J | Jab | 2.5% | – | Quick punch. Keep pressing for the string. |
| J, J | Side Kick | 2.5% | – | Second hit. |
| J, J, J | Rising Kick | 5% | 1 s | Pops them up, ready for any move. |
| W + J | Lift Punch | 4% | 1.5 s | Takes both of you into the air. |
| 1 | Phoenix Rise | 7% | 2 s | Shoots up on burning wings and launches them. Gets him back to the stage. |
| 2 | Falling Star | 9% | 3.5 s | Grab. Carries them into the sky and crashes down with them in a ball of fire. Goes through blocks. |
| 3 | Mirage | 9% | 5.5 s | A ring of fire all around. Get hit while winding up and Ace vanishes, appears behind the attacker and strikes back harder. |
| 4 | Sun Cannon | 15% | 6 s | Finisher. A beam of fire from both hands; strongest up close. |
| 5 with the orb | Firebird | up to 38% | – | Ultimate. Turns into a giant bird of flame, sweeps everyone up in a loop across the stage and dives back down with them as an exploding sun. |
| J with a gun | Shot | 5% | 0.2 s | Fires where the arrow keys point, or straight ahead. Six bullets, then J is the basic attack again. |

Combos:

- **Bread and butter** (5 hits): J J J 2 4
- **Everything** (10 hits): J J W+J J J J 1 3 2 4

### Brick

Stone and gravity. A heavyweight: slow, but KOs early. Weak hits do not stop his 2, 3 and 4. Weight 1.3, 1 air jump.

| Press | Move | Damage | Cooldown | What it does |
|---|---|---|---|---|
| J | Hammer Fist | 4% | – | Heavy jab. Keep pressing for the string. |
| J, J | Headbutt | 4% | – | Second hit. |
| J, J, J | Stone Pop | 7.8% | 1 s | Stomps, and a rock pops them up, ready for any move. |
| W + J | Heave | 6.4% | 1.7 s | Takes both of you into the air. |
| 1 | Pillar | 8.9% | 2.5 s | A stone pillar bursts out of the ground and shoots him up. Gets him back to the stage. |
| 2 | Gravity Grip | 11.7% | 4.5 s | Grab from afar. Lifts them off their feet without touching them and slams them into the floor. Goes through blocks. |
| 3 | Quake | 12.2% | 7.2 s | Armored. Smashes the ground, and rocks burst out on both sides, farther and farther out. In the air he drops first. |
| 4 | Meteor | 19% | 7 s | Armored finisher. Calls down a meteor right in front of him. The hardest hit in the game. |
| 5 with the orb | Colossus | up to 37% | – | Ultimate. A stone giant rises behind the stage. Its pull lifts everyone near into its reach, then it claps, punches and brings both fists down. |
| J with a gun | Shot | 5% | 0.2 s | Fires where the arrow keys point, or straight ahead. Six bullets, then J is the basic attack again. |

Combos:

- **Demolition** (4 hits): J J J 4
- **Rocket ride** (10 hits): J J W+J J J J 2 1 3 4

### Zip

Wind and shadows. Teleports, and has the longest combos, but light. His 2 is ready again whenever it hits. Weight 0.8, 3 air jumps.

| Press | Move | Damage | Cooldown | What it does |
|---|---|---|---|---|
| J | Flurry | 1.7% | – | Very fast jab. Keep pressing for the string. |
| J, J | Snap Kick | 1.7% | – | Second hit. |
| J, J, J | Blur | 3×1.1% | – | Three rapid jabs. |
| J, J, J, J | Rising Flip | 4.2% | 1 s | Pops them up, ready for any move. |
| W + J | Flick Up | 2.8% | 1.3 s | Takes both of you into the air. |
| 1 | Cyclone | 3×1.7 + 4.2% | 1.7 s | Rides a whirlwind up, hitting several times. Gets him back to the stage. |
| 2 | Flash Step | 6.4% | 3.5 s | Vanishes and cuts them from behind, or just moves ahead if nobody is near. Ready again as soon as it hits, up to three times in a combo. |
| 3 | Shadow Dance | 11.9% | 4 s | Grab. Hits them from both sides, blinking back and forth. Goes through blocks. |
| 4 | Three Shadows | 3×1.7 + 8.4% | 5 s | Finisher. His shadows cut through them one after another, then he sends them flying. |
| 5 with the orb | Midnight | up to 34% | – | Ultimate. Night falls. Zip disappears and cuts everyone in reach from every side at once; when he turns his back, all the wounds open together. |
| J with a gun | Shot | 5% | 0.2 s | Fires where the arrow keys point, or straight ahead. Six bullets, then J is the basic attack again. |

Combos:

- **Pinball** (15 hits): J J J J 2 1 4
- **Hurricane** (23 hits): J J W+J J J J J 2 1 3 4

### Volt

Lightning. Keeps you away with energy balls and long reach; weak up close. Weight 1.0, 2 air jumps.

| Press | Move | Damage | Cooldown | What it does |
|---|---|---|---|---|
| J | Spark Tap | 2.4% | – | Weak jab. Keep pressing for the string. |
| J, J | Spark Kick | 2.4% | – | Second hit. |
| J, J, J | Static Pop | 4.8% | 1 s | Pops them up, ready for any move. |
| W + J | Static Lift | 4.2% | 1.5 s | Takes both of you into the air. |
| 1 | Blink | 6% | 2.5 s | Shocks everyone close, then teleports up (hold a direction to go diagonally). Gets him back to the stage. |
| 2 | Live Wire | 10.2% | 3.5 s | Grab. A long electric lash that catches them, reels them in and shocks them. Goes through blocks. |
| 3 | Volt Ball | 6.6% | 1.1 s | Fires an energy ball. Two at most. |
| 4 | Thunderbolt | 15.5% | 6 s | Finisher. Lightning strikes a step in front of him and hits everything below it; weaker right next to him. |
| 5 with the orb | Storm Dragon | up to 41% | – | Ultimate. Calls a dragon of lightning out of the sky. It rushes across the stage, coils around everyone it caught and strikes through the coil from above. |
| J with a gun | Shot | 5% | 0.2 s | Fires where the arrow keys point, or straight ahead. Six bullets, then J is the basic attack again. |

Combos:

- **Short circuit** (8 hits): J J J 2 4
- **Overload** (13 hits): J J W+J J J J 1 3 2 4

### Comet

Starlight. Rushes in, blinks around and shoots volleys. Hold his 4 to charge it into the biggest blast there is. Weight 1.0, 2 air jumps.

| Press | Move | Damage | Cooldown | What it does |
|---|---|---|---|---|
| J | Glint | 2.5% | – | Quick palm strike. Keep pressing for the string. |
| J, J | Glare | 2.5% | – | Second hit. |
| J, J, J | Meteor Shower | 3×1.4% | – | Three hits too fast to see. |
| J, J, J, J | Moonrise | 5% | 1 s | Pops them up, ready for any move. |
| W + J | Zenith | 3.8% | 1.5 s | Takes both of you into the air. |
| 1 | Shooting Star | 7.4% | 2.2 s | Turns into a shooting star and streaks up and forward, straight through them. Gets him back to the stage. |
| 2 | Vanishing Point | 10% | 3.7 s | Grab. Kicks them into the sky, vanishes, is there before they are and hammers them back down. Goes through blocks. |
| 3 | Star Barrage | 2.3% | 3.5 s | A volley of five stars from both hands. |
| 4 | Supernova | 15% | 6 s | Finisher. Gathers starlight between his hands and lets it burst. Hold 4 to charge: bigger, stronger, and full it breaks a block. |
| 5 with the orb | Morning Star | up to 36% | – | Ultimate. High above the world he asks everything alive for a little of its light, gathers it into a new star over his head and drops it on everybody. |
| J with a gun | Shot | 5% | 0.2 s | Fires where the arrow keys point, or straight ahead. Six bullets, then J is the basic attack again. |

Combos:

- **Light show** (9 hits): J J J J 2 4
- **Seven wishes** (17 hits): J J W+J J J J J 1 3 2 4

### Twine

Living thread. A puppeteer: anyone he hits is on his string for a while, and his 2 yanks them back from across the stage. Weight 0.9, 2 air jumps.

| Press | Move | Damage | Cooldown | What it does |
|---|---|---|---|---|
| J | Needle | 2.3% | – | A long, thin jab. Keep pressing for the string. |
| J, J | Cross Stitch | 2.3% | – | Second hit. |
| J, J, J | Pulled Thread | 4.7% | 1 s | Pops them up, ready for any move. |
| W + J | On Strings | 4% | 1.5 s | Takes both of you into the air. |
| 1 | Skyhook | 6.8% | 2.3 s | Shoots a thread into the sky and swings up on it, feet first. Gets him back to the stage. |
| 2 | Puppet Show | 10.6% | 4.5 s | Grab. Strings them up and slams them into the floor on one side, then the other. Reaches anyone on his thread, however far. Goes through blocks. |
| 3 | Tripwire | 6% | 3.3 s | Throws out a web that stays in the air. Whoever touches it is flung up and on his thread. Two at most. |
| 4 | Cat's Cradle | 15.5% | 6 s | Finisher. A net of thread criss-crosses in front of him and snaps shut; strongest at its far end. |
| 5 with the orb | Curtain Call | up to 32% | – | Ultimate. The curtain rises on a giant theatre. Huge hands string everyone up, make them dance across the stage, and cut every thread at once. |
| J with a gun | Shot | 5% | 0.2 s | Fires where the arrow keys point, or straight ahead. Six bullets, then J is the basic attack again. |

Combos:

- **Opening act** (7 hits): J J J 2 4
- **Tangled up** (12 hits): J J W+J J J J 1 3 2 4

### KJ

Bare fists. Slower to start than most, but every hit is heavy. His ultimate has to catch someone, and whoever it catches is gone. Weight 1.1, 2 air jumps.

| Press | Move | Damage | Cooldown | What it does |
|---|---|---|---|---|
| J | Straight | 3.2% | – | One plain punch. Keep pressing for the string. |
| J, J | Backfist | 3.2% | – | Spins and brings the back of his other hand around. |
| J, J, J | Swift Sweep | 3.2% | – | Drops low and takes their legs away. |
| J, J, J, J | Knee | 6% | 1 s | Pops them up, ready for any move. |
| W + J | Skyward | 4.6% | 1.6 s | An uppercut that takes both of you into the air. |
| 1 | Stoic Bomb | 9.2% | 2.1 s | Folds his arms and goes off like a bomb, straight up on a pillar of light. Gets him back to the stage. |
| 2 | Ravage | 13.9% | 4 s | Grab. Three blows to the body, then he drives them into the floor and it cracks. Goes through blocks. |
| 3 | Five Seasons | 5×2 + 6.5% | 5.5 s | More fists than anyone can count, each bigger than a man, all straight ahead. |
| 4 | 20 Series | 17% | 6.7 s | Finisher. One punch, thrown with his whole body. The air in front of his fist hits as hard as the fist. |
| 5 with the orb | Unlimited Flex Works | 100% | – | Ultimate. The 21 Series. A dash that grabs the first person in its way. If it misses, that was it. If it catches someone, no one can help them any more, whatever their %. |
| J with a gun | Shot | 5% | 0.2 s | Fires where the arrow keys point, or straight ahead. Six bullets, then J is the basic attack again. |

Combos:

- **Bored already** (9 hits): J J J J 2 4
- **All the seasons** (18 hits): J J W+J J J J J 1 3 2 4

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
| `npm test` | Runs the tests (determinism, rollback, combos, blocking, grabs, weapons, animations, connection, server) |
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

## Credits

KJ and the 21 Series come from the animation *KJ's Final Ride*: animation by Stealth (Da Sassy Owl) and King, voice by Sora, character by KJ (kilojoule19). The cutscene of his ultimate is redrawn in code after that scene (`client/src/render/cutscene.ts`). Its sound (`client/src/audio/kj21.mp3`) is taken from the animation; the music in it is *God only knows* by A-One (composer ELEMENTAS, lyricist Yassie).

## License

[MIT](LICENSE), except KJ and `client/src/audio/kj21.mp3`, which belong to the people named above.
