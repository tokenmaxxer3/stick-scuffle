# How the code works

- [The big picture](#the-big-picture)
- [Every file](#every-file)
- [The simulation](#the-simulation)
- [Moves are data](#moves-are-data)
- [Drawing](#drawing)
- [Drawing fast](#drawing-fast)
- [Cutscenes and hit moments](#cutscenes-and-hit-moments)
- [Sound](#sound)
- [Netcode](#netcode)
- [Server](#server)
- [Menus](#menus)
- [Recipes: adding things](#recipes-adding-things)
- [Code style](#code-style)

## The big picture

One repo, three npm workspaces: `client` (the game), `server` (passes messages between players) and `shared` (what both must agree on). The only packages are Vite, TypeScript, Vitest, tsx and ws. There is no engine and no physics library; don't add one.

```
keys ──> input.ts ──> one number per frame ──┐
                                             ├─> step(state, inputs, events)   60 times a second, deterministic
other players' numbers <── server <──────────┘            │
                                                          ├─> state  ──> renderer.ts, hud.ts, ultimates.ts ... (draw)
                                                          └─> events ──> effects.ts, sound.ts (particles, noise)
```

`client/src/app.ts` holds it all together: the loop, the menus' logic, and which kind of match is running. A match is a "controller" with a `tick()`:

- `game/local.ts` for practice and training,
- `game/online.ts` wrapped around `net/rollback.ts` for online matches,
- `net/loopback.ts` for two clients in one page with a fake bad connection.

Coordinates: x grows to the right, y grows **down**. A fighter's position is the point between the feet. The main floor is at y = 0. One unit is one pixel at normal zoom. All times are frames, 60 per second.

## Every file

### `shared/src/index.ts`

The list of fighters (`CHARACTER_IDS`) and maps (`STAGE_IDS`), limits, player colors, default match settings, and the types of every network message.

### `server/src`

| File | What it does |
|---|---|
| `index.ts` | Starts the server. Reads `PORT` and `ALLOWED_ORIGINS` |
| `server.ts` | Rooms, lobby, relaying inputs and checksums, reconnecting, rate limits, `/health` |
| `validate.ts` | Checks every message and rebuilds it from known fields |

### `client/src`

| File | What it does |
|---|---|
| `main.ts` | Creates the `App`. In development it is `window.app` |
| `app.ts` | The loop, every screen's logic, starting and ending matches |
| `settings.ts` | Name, input delay, volumes, low detail; kept in the browser's `localStorage` |
| `input/input.ts` | Keyboard and gamepad to input bits; rebinding |
| `style.css`, `ui/ui.css` | Page and menu styles |

### `client/src/sim` (deterministic, no browser code)

| File | What it does |
|---|---|
| `sim.ts` | `createGame` and `step`: movement, states, starting moves, grabs, teleports, physics, crates, orb, knockouts, end of match |
| `combat.ts` | Hits, knockback, blocking, combos, marks, projectiles |
| `types.ts` | Everything: `GameState`, `Fighter`, `MoveDef`, `Hitbox`, `CharacterDef`, `SimEvent`. Read this one first |
| `constants.ts` | Input bits, fighter states (`ST`), and every rule that is the same for all fighters |
| `stages.ts` | The maps: platforms, spawn points, blast zones |
| `dirs.ts` | Direction table for angles in steps of 5 degrees, instead of sin and cos |
| `prng.ts` | The random numbers, kept in the state |
| `checksum.ts` | Hash of the whole state, to find desyncs |
| `characters/*.ts` | One file per fighter: stats, body, moves, mark, CPU habits, combos |
| `characters/define.ts` | `defineCharacter` and helpers: `reach` (a grab's hitbox), `hurt` (damage inside a throw), `cutscene` (the second half of an ultimate) |
| `characters/weapons.ts` | The abilities on 5 for sword, hammer and gun, and the gun's shot |
| `characters/index.ts` | `ROSTER`, in the same order as `CHARACTER_IDS` |

### `client/src/game`, `client/src/net`

| File | What it does |
|---|---|
| `game/cpu.ts` | The computer opponent. Sees others 20, 12 or 6 frames late; plays from its fighter's `cpu` profile through normal inputs |
| `game/local.ts`, `game/online.ts` | The match controllers |
| `net/rollback.ts` | The rollback session: predict, roll back, stall, keep in step, compare checksums |
| `net/loopback.ts` | Two sessions in one page over a fake link |
| `net/socket.ts` | One WebSocket to the server: slow first connect, 10 s to resume |

### `client/src/render`

| File | What it does |
|---|---|
| `renderer.ts` | Camera, and the order everything is drawn in |
| `figure.ts` | A fighter on the stage: pose to joints, floppy points that chase them, face, accessory |
| `flesh.ts` | The body itself: muscle over bone, used everywhere a body is seen |
| `bust.ts`, `portrait.ts` | Heads, fists and torsos up close; portraits for menus and HUD. Painted once per color and mood |
| `poses.ts` | Stances, runs, the animation of every move (`ANIMS`), and how a body bends when it is hit (`FLINCH`) |
| `motion.ts` | What a fighter is doing to a pose and a body angle, with flips and tumbling |
| `moves.ts` | What each move looks like while it runs |
| `powers.ts` | Shared elements: flames, bolts, rocks, threads, slashes; the colors of each element (`ELEMENT`) |
| `effects.ts` | Everything events leave behind: sparks, blood, craters, impact frames, shake |
| `gore.ts` | Blood, smoke and torn bits as stamps |
| `kj.ts`, `jun.ts`, `shinji.ts` | How these three look; their moves, portrait and cutscene share it |
| `ultimates.ts` | The orb, the glare when an ultimate starts, the world that opens behind the stage |
| `catches.ts` | The hit on the stage before each cutscene, and the way into it |
| `cutscene.ts` | Plays a cutscene, and leaves it |
| `cinema.ts` | The toolbox for cutscenes: timing, ink, light, actors, impact frames |
| `scenes/*.ts` | One cutscene per fighter |
| `sets.ts` | Big scenery for ultimates: suns, a moon, a theatre, a dragon |
| `background.ts` | The three kingdom maps, and `THEMES` for all maps |
| `downpour.ts`, `undertow.ts`, `singularity.ts` | One map each. `downpour.ts` also has the noise and glow helpers everybody uses |
| `brawl.ts` | The endless fight behind the main menu |
| `intro.ts` | The versus screen |
| `hud.ts` | Plates, cooldowns, combo counter, clock |
| `knockout.ts` | Column of light, broken glass, "KO!" |
| `lettering.ts` | The heavy slanted lettering |
| `paint.ts` | Small helpers: `canvas`, `once`, `gradient`, `hash`, `calm` |
| `debug.ts` | The F1 overlay |

### `client/src/audio`

| File | What it does |
|---|---|
| `synth.ts` | A recipe for every sound, computed sample by sample |
| `maker.ts` | Runs the recipes on a thread of its own, so the picture never waits |
| `sound.ts` | Which event plays which sound; volume groups; rain |
| `scores.ts` | Music and noises of every cutscene and hit moment |
| `kj21.mp3` | The one audio file, for KJ's cutscene |

### `client/src/ui`

| File | What it does |
|---|---|
| `dom.ts` | `h()` to build elements, buttons, sliders, and the screen stack with keyboard and gamepad focus |
| `select.ts` | Character select, for practice, training and online rooms |
| `lobby.ts` | Turns the server's lobby message into a model for `select.ts` |
| `results.ts`, `movelist.ts`, `logo.ts`, `pictures.ts` | Results, move lists, the neon title, moving pictures on menu screens |

### Scripts and settings

| File | What it does |
|---|---|
| `scripts/dev.mjs` | `npm run dev`: client and server together |
| `scripts/play.mjs`, `scripts/play/*.js` | Plays the game in an invisible Chrome: `online`, `ultimate`, `strip` (every frame of a move), `flashes` (a count); see [WORKFLOW.md](WORKFLOW.md#looking-at-the-game) |
| `client/scripts/balance.ts`, `client/scripts/soak.ts` | Balance table, desync soak test |
| `.claude/launch.json` | Lets the Claude app start the `client` and `server` previews |
| `.github/workflows/pages.yml` | Tests, builds and deploys the page |
| `render.yaml` | Describes the server on Render |

## The simulation

`step(state, inputs, events)` moves the match one frame on, in this order: moving platforms, each fighter (`updateFighter`), victims being held, hits (`resolveCombat`), marks, projectiles, crates and orb, blast zones, end of match. While an ultimate stops time, everything that isn't the ultimate waits.

- **Phases** (`PHASE`): countdown (the versus screen's 200 frames, then 90 of "Ready, Set, Fight!"), play, over.
- **Fighter states** (`ST`): idle, run, jump squat, air, attack, hitstun, dodge, land, dead, respawn, out, block, broken, grabbed, dash.
- **Input** is one number of 18 bits per frame. A new bit needs a higher `MAX_INPUT` in `shared`, or the server rejects it.
- **Knockback:** `(base + growth × (percent + damage) / 100) / weight`. Longer combos do less damage and knockback, and repeated moves even less.
- **Combos:** key presses queue up (`MOVE_QUEUE`), and after a hit the next move pulls the attacker to the target (`chase`).
- **Blocking** stops everything but grabs. Posture is the damage it can take.
- **Marks:** moves 1 to 3 leave one, up to three; the 4 sets them off. See `Mark` in `types.ts`.

If you add a field to `Fighter` or `GameState`, set it in `newFighter` or `createGame`, and keep it a number, boolean, array or plain object. Copies for rollback and the checksum pick it up by themselves.

Events (`SimEvent`) tell the outside what happened. Their `id` is built from frame, fighter, kind and a tag. The tag must differ for two events of the same kind in the same frame.

## Moves are data

A move is an entry in `moves` of a fighter's file. The keys matter:

| Key | Move |
|---|---|
| `a1`, `a2`, ... | The basic string on J, linked with `next` |
| `up` | Uptilt on W + J |
| `m1` to `m4` | The number keys |
| `ult` | The ultimate. With `grab: 'ult2'` it has to catch somebody |
| `ult2` | What follows: the hit moment, the cutscene and the last blow, made by `cutscene(...)` |
| `m2t`, `m3t` | The throw after a grab |
| `counterStrike` | What a counter turns into |
| `w1`, `w2`, `w3` | Weapon abilities, the same for everyone |

A full example, with a lunge and one hitbox:

```ts
m4: { name: 'One Good Punch', desc: 'Shown in the move list.', startup: 14, active: 4, recovery: 27, heavy: true, cd: 350,
  lunge: [{ frame: 15, vx: 24, vy: 0 }],
  hitboxes: [{ x: 26, y: 42, r: 32, dmg: 13, base: 37, growth: 134, angle: 34 }] },
```

`x` is forward and `y` is **up** from the feet, unlike world coordinates. Angles are degrees: 0 forward, 90 up, 270 down. What else a move can do is in `MoveDef`: `projectile`, `teleport`, `grab` and `hold`, `counter`, `charge`, `armor`, `breaks`, `recoveryMove`, `leash`, invulnerable frames, several hits with `hits` and `every`. Most new moves need no new code.

What belongs to one fighter and can't be data goes into its `hooks.onHit`. Never write `if (char === ...)` in `sim.ts` or `combat.ts`.

`cpu` tells the computer how to play the fighter: preferred distance, aggression, opening moves by range, and `ult`, how far the ultimate reaches. The tests check that `ult` is true.

## Drawing

A fighter goes through these steps: state → `motion.ts` picks a pose from `poses.ts` → `figure.ts` turns it into joints (`solvePose`) and lets floppy points chase them → `flesh.ts` draws the body.

A **pose** is nine angles in degrees: torso lean, back shoulder, back elbow, front shoulder, front elbow, back hip, back knee, front hip, front knee. Limb angles count from straight down, positive toward where the fighter looks.

How a good move is timed, what an impact frame looks like and how powers burst and fade is in [ANIMATION.md](ANIMATION.md).

An **animation** is a list of keys `[when, pose, somersault, pirouette]`. `when` runs from 0 (the move starts) over 1 (it can hit) and 2 (it stops hitting) to 3 (it ends). It must begin and end in the stance and end on whole turns. The tests check that every move has one.

Draw moves from the fighter's move and frame alone, not from a timer of your own: after a rollback, the picture then corrects itself. The frame of a move stands still during the hit pause, and so does everything drawn from it. For a burst at the moment of contact, use `burst()` and `since` in `moves.ts`: they go on during the pause, last `FLASH` frames and lie behind the fighters, so nobody is covered. What stays behind after a move (craters, smoke) belongs in `effects.ts` and is started by an event. It draws in three layers: `bright` behind the fighters, `front` before them, `screen` over everything.

**Who is hit** bends in one of five ways: head back, folded around the belly, lifted, driven down, or hit from behind. `bendOf()` in `motion.ts` picks it from the direction of the launch and the height of the hit. Nothing to do for a new move.

## Drawing fast

The game runs at about 175 frames per second on the owner's PC. Keep it that way:

- **Paint once, stamp often.** `once(() => ...)` keeps a canvas; `drawImage` is cheap. Clouds, textures, glows, blood and portraits are all stamps.
- **Slow on a big screen:** large stroked outlines, many small paths, `shadowBlur`, `filter`, and a new gradient in every frame.
- **Low detail** (`renderer.low`, `fx.low`) must stay cheaper and still look good. In it, the background is one still picture.
- **Prepare big pictures early.** `prepare()` in `ultimates.ts` paints one part per frame while a match runs, so an ultimate doesn't stall when it starts. Register new ones in `SPRITES` (`moves.ts`), a scene's `parts`, or `CATCH_PARTS` (`catches.ts`).
- **Respect `calm`** from `paint.ts`: some people have set their computer to show less motion, so soften flashes.

## Cutscenes and hit moments

An ultimate of the catching kind runs like this:

1. `ult`: time stops for the others, the fighter glares (`drawCutIn`), then dashes or strikes.
2. It catches somebody, and the move becomes `ult2`. The first `lead` frames play **on the stage** (`catches.ts`): a short blow of the fighter's own, impact frames, then the fighter's own way into the cutscene (`enter`).
3. The cutscene (`scenes/<fighter>.ts`), on a picture of 800 × 390 and at 30 pictures a second.
4. `leave`: back to the stage, with the last blow.

A scene is a list of shots `[until, draw]` in seconds. Each `draw(c, t, foe, me, from)` paints one moment from the time alone. `track(t, [second, value...], ...)` moves things between keys. `strobe` and the `Ink` colors make impact frames, `actor` draws a fighter, `closeUp` a head, `bleed` blood, `say` or `lines` a spoken line.

These lengths must agree, and tests check them: `SCENE` in the fighter's file (or the length given to `cutscene(...)`), the last shot in the scene, and the score in `audio/scores.ts`.

## Sound

`RECIPES` in `synth.ts` builds each sound from parts: `air` (filtered noise), `struck` (something hit, with its overtones), `thump`, `glide`, `fade`, `drive`, `whoosh`. Each exists in three takes, so repeats differ. Recipes run once, on a worker, when the page opens; that takes about 4 seconds, and a sound that isn't ready stays silent.

`sound.ts` maps events to sounds. `POWERS` is for moves (`'<fighter> <move>'`), `POPS` for marks going off, `BLASTS` for the last hit of ultimates. Every sound belongs to a volume group.

A score in `scores.ts` is a list of cues `[second, sound, loudness, semitones, cut off after]`. Notes are the same recordings played at another pitch. The seconds count from the start of the cutscene; the hit moment before it has its own list.

Tests check that every recipe can be heard, never clips and ends silent.

## Netcode

- Every client runs the whole match. Only key presses travel.
- Your own input is used 2 frames later (a setting, 0 to 4). A missing input from others is guessed: the last one, repeated.
- If a guess was wrong, the session goes back to that frame and plays up to now again, at most 8 frames. Farther behind than that, it waits.
- Every 60 frames all clients compare a checksum. A difference logs `DESYNC at frame …` in the console and shows in the F1 overlay.
- `effects.ts` and `sound.ts` get each event once, and `cancel(id)` for those that turned out not to have happened.
- **Everyone in a room must run the same version.** Nothing checks that. After a deploy, old tabs need a reload.

## Server

It never runs the game. It makes rooms with 5-letter codes (no I or O), keeps the lobby, picks the seed and random fighters, and relays. Limits: 4 players, messages of 1 KB, 120 messages a second per connection, rooms gone after 30 minutes without use, 10 seconds to come back after a lost connection. It only accepts connections from the addresses in `ALLOWED_ORIGINS`; without that setting it accepts any, for local use.

A new message needs a type in `shared`, a check in `validate.ts`, handling in `server.ts` and in `app.ts` (`onServer`), and a test.

## Menus

Menus are plain DOM elements made with `h()` from `ui/dom.ts`, over the canvas that keeps drawing the fight. Text always goes in as text and never as HTML, because player names come from strangers. Everything must work with mouse, keyboard and gamepad.

Page addresses for testing: `?room=ABCDE` joins a room, `?fakeLag=120&jitter=30&delay=2` plays two clients side by side over a bad connection.

## Recipes: adding things

### A fighter

Copy the way Shinji was built (`git show 5f67c97 68a058a 488091c --stat` and later). Searching for `shinji` shows every place. In order:

1. `shared/src/index.ts`: add the id to `CHARACTER_IDS`, at the end. **This changes the server too**, so it has to redeploy.
2. `client/src/sim/characters/<id>.ts`: stats, body, moves, mark, hooks, CPU profile, two combos. Register it in `characters/index.ts` in the same position. Add the id to the types of `accessory` and `sound` in `sim/types.ts`.
3. Run `npm test`. It finds impossible combos, endless combos, missing grabs and wrong ultimate ranges.
4. `render/poses.ts`: `STANCE`, `RUN`, and `ANIMS` for every move.
5. Looks: `ELEMENT` colors in `powers.ts`; accessory and face in `figure.ts`; head, eyes, pose and backdrop in `portrait.ts`; own skin color, if any, in `OWN_SKIN` and `OWN`.
6. `render/moves.ts`: what each move looks like. `effects.ts`: what hits and knockouts leave behind. `renderer.ts`: colors of impact frames.
7. Ultimate: `SETS`, `WORLDS` and `GLOWS` in `ultimates.ts`; a hit moment in `CATCHES`; a scene in `scenes/`, registered in `cutscene.ts`.
8. Sound: recipes in `synth.ts`; `POWERS`, `POPS`, `BLASTS` in `sound.ts`; a score and its hit moment in `scores.ts`.
9. Balance at 400 fights per pairing, the soak test, and the README: tables, moves, combos.
10. The character select lays out its tiles for the number of fighters; look at it with one more.

### A move

Read the checklist in [ANIMATION.md](ANIMATION.md#checklist-for-every-new-move) first. Then change the entry in the fighter's file, its animation in `poses.ts`, its look in `moves.ts` and its sound in `POWERS`. Then check the two combos, the balance and the README's move table.

### A map

1. `STAGE_IDS` in `shared/src/index.ts` (the server has to redeploy) and `STAGES` in `sim/stages.ts`, in the same order: platforms, blast zones far outside the picture, four spawn points, where crates fall.
2. A file of its own in `render/` with a `Theme` (layers with a depth, `paint` once, `live` every frame), added to `THEMES` in `background.ts`. If it draws its own ground or something in front of the fighters, add it to `PLACES` in `renderer.ts`.
3. Look at it in low detail and measure it at 1440p.

### A sound

Add a recipe to `RECIPES`, then use its name in `sound.ts` or `scores.ts`. Compare its loudness with sounds like it; you can compute any recipe in Node and look at its peak and its loudest moment.

### A weapon

`WEAPON_MULT` in `constants.ts`, its ability in `characters/weapons.ts`, its number in `Fighter.weapon`, its drawing in `drawWeapon` (`renderer.ts`), sounds, and the CPU's use of it.

## Code style

- TypeScript in strict mode. `npm run build` must pass without errors.
- Comments are plain English and say what something is for, or why it is odd. Every file starts with one or two such lines.
- Names are short and say what a thing is in the game: `bleed`, `heldBy`, `appearBehind`.
- Reuse the helpers before writing new ones: `paint.ts`, `cinema.ts`, `powers.ts`, `gore.ts`, `lettering.ts`.
- No new packages, no layers "for later", no dead code.
