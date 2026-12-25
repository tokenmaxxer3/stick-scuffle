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
| `settings.ts` | Name, input delay, volumes, low detail, where combos are counted (`combos`); kept in the browser's `localStorage` |
| `input/input.ts` | Keyboard and gamepad to input bits; rebinding. A quick tap waits until the fight has looked at it once |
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
| `characters/*.ts` | One file per fighter: stats, body, moves, what goes into what (`links`, `flow`), mark, CPU habits, combos |
| `characters/define.ts` | `defineCharacter` and helpers: `reach` (a grab's hitbox), `hurt` (damage inside a throw), `cutscene` (the second half of an ultimate) |
| `characters/weapons.ts` | The abilities on 5 for sword, hammer and gun, and the gun's shot |
| `characters/index.ts` | `ROSTER`, in the same order as `CHARACTER_IDS`. Whoever isn't finished comes last, behind `import.meta.env?.DEV`: then they are on the local page and in the tests, but not in the build, the balance check or the soak test. Nobody is at the moment |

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
| `flesh.ts` | The body itself: round head, tubes for limbs, balls for fists and feet, ink around all of it. Used everywhere a body is seen |
| `bust.ts`, `portrait.ts` | Heads, fists and torsos up close; portraits for menus and HUD. Painted once per color and mood |
| `life.ts` | Everything a body does when it isn't hitting anybody: idle, fidgets, walk, run, jump, land, stop, guard, win. No two fighters share a pose. Feet are placed first and the legs worked out from them, so nobody slides |
| `props.ts` | What they have with them meanwhile (a spinning dagger, thread between the fingers, sparks), and what their feet leave on the ground |
| `outfits.ts` | What tells them apart on the stage: a color, one thing they wear, and a face in a few strokes |
| `looks.ts` | The same for the first six up close, for portraits and cutscenes |
| `backdrops.ts` | The place behind each portrait |
| `poses.ts` | The animation of every move (`ANIMS`), the swings of sword and hammer, and how a body bends when it is hit (`FLINCH`) |
| `motion.ts` | What a fighter is doing to a pose and a body angle, with flips and tumbling |
| `moves.ts` | What each move looks like while it runs |
| `powers.ts` | Shared elements: bolts, rocks, threads, slashes; the colors of each element (`ELEMENT`) |
| `fire.ts` | Fire, blasts and smoke: a small simulation of hot air, run once, its pictures kept in flat tones and stamped. Other colors make starlight and discharges of the same films |
| `arcs.ts` | What a fist or a foot leaves in the air, for everybody something else |
| `arms.ts` | Sword, hammer, gun, their swings, tracers, and the supply crates |
| `neon.ts` | The letters and stick figures of neon signs (`tube`), for Downpour. The painted signs of the main menu and the carvings on the Lagoon follow the same lines |
| `tropics.ts` | What the beach is made of, for the Lagoon and all menus: the paints (`PAINT`), palms, flowers, leaves, bamboo with its lashings, painted wooden boards (`board`) and brush strokes |
| `effects.ts` | Everything events leave behind: sparks, blood, craters, impact frames, shake. Drops that land near a stain run into it and make it grow; `tread` leaves footprints when somebody walks through one |
| `gore.ts` | Blood, smoke and torn bits as stamps. `GUSH`: four sprays of eight drawings each, `gush` steps through them; `POOL` and `SPLASH` for the ground |
| `kj.ts`, `jun.ts`, `shinji.ts` | How these three look; their moves, portrait and cutscene share it |
| `armory.ts` | Arsen's thirteen weapons and Sen's sword and sheath (`Arm`): how each is painted, its colors (`HUE`, `LIGHT`), size and tip. Painted once and stamped (`drawArm`); `flatArm` is the same as a silhouette |
| `arsen.ts` | Arsen's hands: which weapon each move holds and where it points (`HOLDS`), what he drops, what stays in the air around a victim (`Rack`), and the pictures on his buttons (`emblem`) |
| `arsenal.ts` | What his weapons do beyond being swung: fire, chain lightning, blades of light, the blue shot |
| `field.ts` | The field of snow full of weapons, for his ultimate and portrait; `planted` puts any weapon into the ground |
| `sen.ts` | Sen's sword, sheath, ribbon, head and eyes, used on the stage, in his portrait and in his cutscene. It imports nothing from `cinema.ts` or `scenes/`, or the imports go in a circle |
| `iai.ts` | Sen's hands: where sword and sheath point during each move (`CUTS`), and whether the sheath is at his hip. The same machinery as Arsen's (`Rack`), but he keeps what he holds |
| `vesper.ts` | What Vesper wears and carries (`hood`, `sheath`, `evenfall` the katana, `daybreak` the short blade) and the brushes for his dark: `gloam` (any shape, black with a torn bright edge), `blackfire` (one tongue of black fire), `nightfire` (many tongues that share one edge), `dial` (the path of a blade), `flakes`. Imports nothing from `cinema.ts` or `scenes/` |
| `nightfall.ts` | Vesper's hands (`Blades`, the same machinery as Arsen's `Rack`, with something in both), what his moves look like (`NIGHTFALL`), and the gauge over somebody whose stance he wears down (`worn`) |
| `eclipse.ts` | The sea behind Vesper's ultimate at sunset (`DUSKFALL`) and with the sun put out (`ECLIPSE`), and that sun (`blackSun`) |
| `stillwater.ts` | What Sen's moves look like (`STILLWATER`): cuts that split, splashes, the pool that really mirrors what stands over it (`pool`), the ripples under a victim, and his held breath |
| `ring.ts` | The place of Ace's ultimate: a boxing ring above the clouds, by night, with its four fires, and in the morning; the same from far away and its floor from above (`MAT`); rows of clouds to fly through. The bird painted on the floor (`bird`, `feather`, `bone`) has the same feathers as his wings |
| `lake.ts` | The lake of Sen's ultimate at four times of day, and water: `mirror` (reflects anything, in waves), `ring`, `rings`, `splash`, `bead` (one drop) |
| `ultimates.ts` | The orb, the glare when an ultimate starts, the world that opens behind the stage |
| `catches.ts` | The hit on the stage before each cutscene, and the way into it |
| `cutscene.ts` | Plays a cutscene, and leaves it |
| `finish.ts` | The victory screen after a match, in this order: cut, act, dark, poster (`ACT`, `SLAM`, `END` in frames). `warm` paints one of its large pictures per call, while the last blow still hangs in the air |
| `posters.ts` | What is different for each fighter there (`POSTERS`): line, colors, stage, what they do (`keys`, `act`) and what is behind them |
| `heroes.ts` | The large picture of each on their poster (`HEROES`), drawn like the portraits |
| `tide.ts` | The water between two menus: `dive`, `back`, `surf`, `drop` (`drawTide`) |
| `cinema.ts` | The toolbox for cutscenes: timing, ink, light, actors, impact frames |
| `scenes/<fighter>.ts` | One cutscene per fighter, except Vesper, who has none |
| `scenes/stage.ts`, `melee.ts` | Helpers for scenes with the model from the fights: camera, ground, dust, somebody's joints; an exchange of blows |
| `scenes/drawn.ts`, `keys.ts` | For scenes drawn from scratch: bodies, faces and flames; and their key poses |
| `scenes/near.ts`, `grips.ts` | The same from closer: figures with hands and fingers, holds in which arms cross, Jun's face; any opponent with a mood (`them`, `MAD`, `ROAR`); and their key poses |
| `scenes/land.ts` | The battlefield under Jun's and Shinji's scenes, sharp or out of focus, painted once and pushed sideways |
| `scenes/rack.ts` | Arsen's cutscene: him with anything in his hands, his scarf, his face up close, the name of a weapon on the screen (`title`), a weapon without him (`grasped`), the night in a weapon's color (`wash`) |
| `scenes/corner.ts` | Ace in his cutscene (`scenes/ace.ts`): his face (`mien`), his headband (`tails`), him in every pose with tape and burning fists (`ace`, `ACES`), his wings (`pinions`), what his fist leaves on somebody (`brand`) |
| `scenes/sheath.ts` | Sen in his cutscene (`scenes/sen.ts`): his poses, and him with the sword in, half out or drawn |
| `scenes/film.ts`, `fist.ts` | The X-ray: skull, elbow, ribs, cracks; Shinji's fist up close and the blows that break the picture at the end |
| `dragon.ts` | The head of Volt's dragon |
| `sets.ts` | Big scenery for ultimates: suns, a moon, a theatre, a dragon |
| `background.ts` | The three kingdom maps, and `THEMES` for all maps |
| `downpour.ts`, `undertow.ts`, `singularity.ts`, `lagoon.ts`, `blossom.ts`, `catnap.ts` | One map each. `downpour.ts` also has the noise and glow helpers everybody uses, `lagoon.ts` clouds (`cumulus`) and balls of leaves or blossom (`jungle`) in any colors |
| `brawl.ts` | The endless fight behind the main menu, on the Lagoon |
| `intro.ts` | The versus screen |
| `hud.ts` | Plates with damage and guts, cooldowns, what can follow a hit, the way out of a combo, combo counter (at the side, over the victim, or none: `HudInfo.combos`), clock |
| `knockout.ts` | Column of light, broken glass, "KO!" |
| `lettering.ts` | The heavy slanted lettering |
| `paint.ts` | Small helpers: `canvas`, `once`, `gradient`, `hash`, `calm`; `level`, which keeps a map's layer in line with the stage in a tall window; and the outlines: `INK`, `inked`, `rimmed` |
| `debug.ts` | The F1 overlay |

### `client/src/audio`

| File | What it does |
|---|---|
| `tools.ts` | What sounds are built from: noise, tones, struck bodies, strings, sparks, tubes, rooms; and `loudness` and `level` |
| `voices.ts` | What each fighter sounds like: a material of their own, with light and heavy blows, swings, steps and more |
| `feats.ts` | Powers, weapons, what happens between two fighters (parry, clash, breakout), and the menu |
| `synth.ts` | Everything else, and `RECIPES`, which joins them all |
| `maker.ts` | Runs the recipes on a thread of its own, so the picture never waits |
| `sound.ts` | Which event plays which sound; volume groups; `ambience`, the surf or the rain around a map |
| `scores.ts` | Music and noises of every cutscene and hit moment |
| `kj21.mp3` | The recording for KJ's cutscene |
| `jun.mp3` | The recording for Jun's, from the clip it follows. Covers everything from second 0.2 on and fades out while the picture tears apart, which has our own sound on top |
| `shinji.mp3` | The recording for Shinji's, from the clip it follows. Covers the first 17 seconds; the ending is synthesized |
| `arsen.mp3` | The recording for Arsen's, put together from *Weapon Master 5*: nine pieces, one per weapon and two for the quiet parts |
| `arsen-moves.mp3`, `cuts.ts` | 21 short pieces for his attacks, one after the other in one file, and where each of them starts. Both are written by `scripts/arsen_sound.py`; don't edit `cuts.ts` by hand |

### `client/src/ui`

| File | What it does |
|---|---|
| `dom.ts` | `h()` to build elements, buttons, sliders, and the screen stack with keyboard and gamepad focus |
| `tide.ts` | Lets the water of `render/tide.ts` run over the page, and says when everything is covered. `UI.show` in `dom.ts` calls it for every new screen; `tideOf` there picks the kind |
| `finish.ts` | The victory screen as a screen: plays by itself, skipped with any key once the poster is up |
| `title.ts` | The main menu: painted signs (`plank`) on a rack of bamboo (`rack`). The other screens use both |
| `board.ts` | Every screen behind it (Settings, Sound, Controls, Play online, Connecting): `board` is the sign with whatever rows you give it, `shells` a choice with one shell per option, `small` a small sign as a button |
| `shore.ts` | The beach behind character select, Fighters, pause and results |
| `select.ts` | Character select, for practice, training and online rooms |
| `theater.ts` | A small stage with a real simulation and the real renderer that performs a move, a combo or an ultimate over and over |
| `fighters.ts` | The Fighters screen, also the move list in a match; and `keycaps` |
| `pause.ts` | The pause menu |
| `lobby.ts` | Turns the server's lobby message into a model for `select.ts`; `combatRules`, the rows for EZ Mode and breakouts on every screen that sets up a fight |
| `movelist.ts` | Every attack of a fighter as data, with keys, damage and what it goes into. The Fighters screen, the pause menu and the README are made from it |
| `results.ts`, `logo.ts`, `pictures.ts` | Results, the painted title, moving pictures on menu screens |

### Scripts and settings

| File | What it does |
|---|---|
| `scripts/dev.mjs` | `npm run dev`: client and server together |
| `scripts/play.mjs`, `scripts/play/*.js` | Plays the game in an invisible Chrome: `online`, `ultimate`, `strip` (every frame of a move), `scene` (a cutscene on one page), `life` (idle, run and so on in single frames), `faces` (portraits), `win` (victory screens), `flashes` (a count, on any map); see [WORKFLOW.md](WORKFLOW.md#looking-at-the-game) |
| `client/scripts/balance.ts`, `client/scripts/soak.ts` | Balance table, desync soak test |
| `client/scripts/combosearch.ts` | Finds combos that work from 0 to 100 %: `npx tsx scripts/combosearch.ts jun 9` |
| `client/scripts/readme.ts` | Writes the README's part on each fighter from the game's data: `npx tsx scripts/readme.ts` |
| `.claude/launch.json` | Lets the Claude app start the `client` and `server` previews |
| `.github/workflows/pages.yml` | Tests, builds and deploys the page |
| `render.yaml` | Describes the server on Render |

## The simulation

`step(state, inputs, events)` moves the match one frame on, in this order: moving platforms, each fighter (`updateFighter`), victims being held, hits (`resolveCombat`), marks, projectiles, crates and orb, blast zones, end of match. While an ultimate stops time, everything that isn't the ultimate waits.

- **Phases** (`PHASE`): countdown (the versus screen's 200 frames, then 90 of "Ready, Set, Fight!"), play, over.
- **Fighter states** (`ST`): idle, run, jump squat, air, attack, hitstun, dodge, land, dead, respawn, out, block, broken, grabbed, dash, burst (breaking out of a combo).
- **Input** is one number of 18 bits per frame. A new bit needs a higher `MAX_INPUT` in `shared`, or the server rejects it.
- **Knockback:** `(base + growth × (percent + damage) / 100) / weight`. Longer combos do less damage and knockback, and repeated moves even less.
- **Combos:** key presses queue up (`MOVE_QUEUE`), and after a hit the next move pulls the attacker to the target (`chase`). `linkOf(f, v, slot)` decides what may follow: 0 no, 1 yes, 2 for one guts. It reads the fighter's `links` (a letter for each kind of move, and the letters it goes into) and `flow` (how many of 1 to 3 fit in for free). The display and the move list ask the same function or data, so they can't be wrong.
- **Guts** (`f.guts`, 0 to `s.breakouts`): everybody starts a life with all of them; earned by being hit, hitting, parrying and slipping; spent on an extra move and on breaking out.
- **The finisher at the end of a combo** dooms its victim (`doom`, `doomedBy`, `untilBlow`): `WINDUP` frames until it lands, up to `DELAY` more while 4 is held. A dodge in the last `SLIP_WINDOW` frames slips it.
- **Between two hits:** a block in its first `PARRY_FRAMES` parries, and sends shots back (`RETURNED`); two attacks at the same time clash; a hit into somebody's attack is a counter (`COUNTER_MULT`).
- **EZ Mode** (`s.ez`) is the game before all of that. `linkOf` always says yes, the queue is longer (`EZ_QUEUE`), and parry, clash, counter, slip, steering, shaking off a grab and the finisher's delay are off. A new rule for fights needs a look at `s.ez` too. Its combos are `ezCombos` in each fighter's file, and tests play them.
- **A dash attack** ends its run in front of the first opponent (`stops`, `stopShort`).
- **Blocking** stops everything but grabs. Posture is the damage it can take.
- **Marks:** moves 1 to 3 leave one, up to three; the 4 sets them off. See `Mark` in `types.ts`.
- **Held breath:** a fighter with `breath` (Sen) fills `Fighter.breath` while standing still, one per frame. Full, the next hit that isn't inside a combo counts as a counter and uses it up; being hit empties it. The event `breath` has a `victim` when it was used, and none when it just filled up. The CPU waits for it when nobody is near.
- **Stance:** a fighter with `stance` (Vesper) wears down `Fighter.stance` of whoever he hits (`wearDown` in `combat.ts`; the numbers are `STANCE` in `constants.ts`, how much one takes is `stance.max` of the character). `stanceBy` is who did it, `stanceRest` how long it stays before it recovers. At the maximum the event `open` goes out and the victim is in `ST.BREAK`; `openTo` in `sim.ts` says whether somebody may finish them, and then any attack becomes the move marked `final` (`m4t`), which can't be shaken off. While a `final` move winds up, the camera goes closer if only two are left.

If you add a field to `Fighter` or `GameState`, set it in `newFighter` or `createGame`, and keep it a number, boolean, array or plain object. Copies for rollback and the checksum pick it up by themselves.

Events (`SimEvent`) tell the outside what happened. Their `id` is built from frame, fighter, kind and a tag. The tag must differ for two events of the same kind in the same frame.

## Moves are data

A move is an entry in `moves` of a fighter's file. The keys matter:

| Key | Move |
|---|---|
| `a1`, `a2`, ... | The basic string on J, linked with `next` |
| `up` | Launcher on W + J |
| `low` | S + J |
| `rush`, `air`, `dive` | J out of a dash, J in the air, S + J in the air |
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

A **pose** is nine angles in degrees: torso lean, back shoulder, back elbow, front shoulder, front elbow, back hip, back knee, front hip, front knee. It can have three more (a test wants 9 or 12 numbers, nothing in between). Limb angles count from straight down, positive toward where the fighter looks.

How a good move is timed, what an impact frame looks like and how powers burst and fade is in [ANIMATION.md](ANIMATION.md).

**The cartoon look** comes from three helpers. Use them for anything new:

- `inked(c, w, draw, ink)` draws whatever `draw` paints twice, first `w` wider in ink, so everything gets its outline by itself. Light and haze (see-through colors, blending) get none. Call it once per part that needs its own line. Its cost is real; use it for what is painted once, or for a few shapes per frame. With `'own'` for ink, each part gets a line in a darker tone of itself: for scenery.
- `rimmed(canvas, w)` puts the outline around a finished picture. It needs that much room at its sides.
- `texture(w, h, pixel, tones)` in `downpour.ts` paints noise in flat tones, five if you don't say otherwise; 0 leaves it smooth, for light and haze.

Bodies have their own ink in `flesh.ts`: the outline is black with the player's color around it.

An **animation** is a list of keys `[when, pose, somersault, pirouette]`. `when` runs from 0 (the move starts) over 1 (it can hit) and 2 (it stops hitting) to 3 (it ends). It must begin and end in the stance and end on whole turns. The tests check that every move has one.

Draw moves from the fighter's move and frame alone, not from a timer of your own: after a rollback, the picture then corrects itself. The frame of a move stands still during the hit pause, and so does everything drawn from it. For a burst at the moment of contact, use `burst()` and `since` in `moves.ts`: they go on during the pause, last `FLASH` frames and lie behind the fighters, so nobody is covered. What stays behind after a move (craters, smoke) belongs in `effects.ts` and is started by an event. It draws in three layers: `bright` behind the fighters, `front` before them, `screen` over everything.

**Who is hit** bends in one of five ways: head back, folded around the belly, lifted, driven down, or hit from behind. `bendOf()` in `motion.ts` picks it from the direction of the launch and the height of the hit. Nothing to do for a new move.

## Drawing fast

The game runs at about 175 frames per second on the owner's PC. Keep it that way:

- **Paint once, stamp often.** `once(() => ...)` keeps a canvas; `drawImage` is cheap. Clouds, textures, glows, blood and portraits are all stamps.
- **Slow on a big screen:** large stroked outlines, many small paths, `shadowBlur`, `filter`, and a new gradient in every frame.
- **Low detail** (`renderer.low`, `fx.low`) must stay cheaper and still look good. In it, the background is one still picture.
- **Prepare big pictures early.** `prepare()` in `ultimates.ts` paints one part per frame while a match runs, so an ultimate doesn't stall when it starts. Register new ones in `SPRITES` (`moves.ts`), a scene's `parts`, or `CATCH_PARTS` (`catches.ts`).
- **The menus' pictures** are painted ahead too, by `prepareMenus()`, while the title is on.
- **Respect `calm`** from `paint.ts`: some people have set their computer to show less motion, so soften flashes.

## Cutscenes and hit moments

An ultimate of the catching kind runs like this:

1. `ult`: time stops for the others, the fighter glares (`drawCutIn`), then dashes or strikes.
2. It catches somebody, and the move becomes `ult2`. The first `lead` frames play **on the stage** (`catches.ts`): a short blow of the fighter's own, impact frames, then the fighter's own way into the cutscene (`enter`).
3. The cutscene (`scenes/<fighter>.ts`), on a picture of 800 × 390 and at 30 pictures a second.
   - **An ultimate without a cutscene** (Vesper): give `cutscene(…)` in the character file a length of 0, so `lead` and `cutscene` are the same, leave out `enter` and `from` in `CATCHES`, and don't register a scene in `cutscene.ts`. Everything then happens in the catch: `me` and `foe` say where both are at every frame, `draw` paints around them, `cam` moves the camera. The victim has to be where the last `hold` of the move says when it ends. There is nothing to skip, so no vote. All of its sound is in `CATCHES` in `scores.ts`, and its entry in `SCORES` is empty.
4. `leave`: back to the stage, with the last blow.

**Skipping** (`voteToSkip` in `sim.ts`): while `starOf(s)` finds somebody in part 3, a fresh press of Jump sets the player's bit in `s.votes`. Once every fighter without `cpu` has voted, `updateFighter` runs for everybody until `SKIP.last` frames before the end, all in one step, so the match is exactly where it would be after watching (a test compares the two for every fighter). Nothing that counts by `s.frame` moves on. The first `SKIP.from` frames take no votes, because people still mash Jump to get away. No new input bit: `InputReader.read(film)` puts Jump on Space while a cutscene is on, whatever Jump is bound to. A match with CPUs needs `cpu: true` for them in `MatchConfig.players`, or it waits for their votes. The picture and the sound follow by themselves; `drawSkip` in `hud.ts` is the hint.

A scene is a list of shots `[until, draw]` in seconds. Each `draw(c, t, foe, me, from)` paints one moment from the time alone. `track(t, [second, value...], ...)` moves things between keys. `strobe` and the `Ink` colors make impact frames, `actor` draws a fighter, `closeUp` a head, `bleed` blood, `say` or `lines` a spoken line.

### Drawing a cutscene from scratch

The owner wants this for every cutscene, see [DESIGN.md](DESIGN.md#ultimates-and-cutscenes). `scenes/shinji.ts`, `scenes/jun.ts`, `scenes/arsen.ts`, `scenes/sen.ts` and `scenes/ace.ts` are the examples: poses and flames, hands, things held in hands, and the last two for a story of our own in a place of its own.

- **Watch the source frame by frame and write a list of shots with times first**: who does what, how long each drawing is held, where the light comes from.
- **A body** is a `Draw`: 18 numbers for neck, hip, bend, hands and feet, for somebody 100 tall who looks right. `D(...)` makes one, `keys.ts` keeps them (`ME` for who hits, `YOU` for who gets hit). `play(t, [time, pose], ...)` goes from pose to pose and holds a pose that is listed twice; `between` mixes two.
- **`body(c, pose, x, y, size, way, skin)`** draws it. Skins: `golden()` for Shinji, `victim(who, mood)` for any opponent with their own head, `shadow(who, color)` for a flat shape. `spot(...)` tells where a hand or the head ends up, so a fist can sit exactly in a face (`onto` in `shinji.ts`).
- **When hands matter** (holds, blocks, claws, palms) use `near.ts` instead: `N(...)` is a `Draw` with two hands in it, made by `fist`, `open`, `claw`, `grab`, `press` and so on. `man(...)` draws it, `prey(who, face)` is any opponent, `wolf(face)` Jun. `where(pose, 'p1', ...)` is the middle of a palm, `locked` lets the arms of two people cross. Two people stand 58 units apart, so a hand at x reaches the other one's body at 58 - x. **The head leans with the trunk:** somebody deep in a lunge needs a `tip` below 0, or they look at the floor.
- **Faces up close:** `mug` for Shinji, `snarl` for Jun, `dread` for any opponent. `mimic(face, t, [time, change], ...)` moves eyes, mouth and head; that is how somebody speaks a line or gets scared.
- **Order:** ground, blood, whoever gets hit, whoever hits, light.
- **One movement across several things** (Arsen changing weapons, `scenes/arsen.ts`): `track` stops at every key, `flow` runs through them, so use `flow` for where somebody is and for the camera. `act` draws him along a list of stances, `holding` says where his hand is at any moment, so that a weapon that is thrown or caught leaves and arrives exactly there. Let the shot run on until the first blow with the next thing and start the next shot in the same pose, place and camera; then the change of shot can't be seen.
- **Give every shot something that nobody else has**, and put all big still pictures into `parts`, or the first showing stutters. The same goes for new kinds of gradients: more than three colors, or one in the mode `lighter`, cost 70 to 140 ms the first time. A `halo` and a glowing arm count, too: put the halo and `WARM` into `parts`.
- **Silhouettes, titles and impact frames are painted when they are first drawn.** List the seconds at which that happens in the scene's `ahead`: those pictures are drawn once, out of sight, before the fight (`rehearsal` in `cutscene.ts`). The first and the last picture always are.
- **`leave` must draw nothing while `age` is below 0.** The hit on the stage is still going on then, and the last picture would cover it. A test checks that.

These lengths must agree, and tests check them: `SCENE` in the fighter's file (or the length given to `cutscene(...)`), the last shot in the scene, and the score in `audio/scores.ts`.

## Sound

Each sound is built from the parts in `tools.ts`: `air` (filtered noise), `struck` and `knock` (something hit, with its overtones), `pluck`, `arc`, `sparks`, `gravel`, `room` and more. **A new sound for a fighter starts from what the fighter is made of**, never from another sound at another pitch; a test compares the blows of all fighters with each other. `LOUD` sets how loud each one ends up. Each exists in three takes, so repeats differ. Recipes run once, on a worker, when the page opens; that takes about 4 seconds, and a sound that isn't ready stays silent.

`sound.ts` maps events to sounds. `HITS` says which blow of which move sounds like what. `POWERS` is for moves (`'<fighter> <move>'`), `POPS` for marks going off, `BLASTS` for the last hit of ultimates. Every sound belongs to a volume group.

A score in `scores.ts` is a list of cues `[second, sound, loudness, semitones, cut off after]`. Notes are the same recordings played at another pitch. The seconds count from the start of the cutscene; the hit moment before it has its own list.

A fighter in `RECORDED` plays a recording instead. The numbers there are the second it starts, the second our own cues take over again, and, if it rings on under them, the second it ends. Our cues before the start are cut off when it begins. To add one, import the file in `sound.ts`, add it to `RECORDINGS`, and `scoreOf` leaves out what it covers. Until it has loaded the score plays, so keep both in step with the picture. How to cut one is in [WORKFLOW.md](WORKFLOW.md#cutting-a-recording).

**Recorded pieces for moves:** `CUTS` in `cuts.ts` lists them by when they play (`hit a1`, `attack m4`, `shoot`, `grab m2t`). Where there is one, it plays, and the synthesized sound stays under it at 40 %, so the blow keeps its weight and nothing is silent before the file has loaded. Only Arsen has them.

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

Menus are plain DOM elements made with `h()` from `ui/dom.ts`, over the canvas that keeps drawing the fight. Signs, tubes and boxes are painted on small canvases inside them, with an `aria-label` that says what they are. A screen for settings is one call of `board()`; its rows are `lamps`, `slider` or anything else with the class `nav`, and the keyboard and gamepad find them by themselves. Text always goes in as text and never as HTML, because player names come from strangers. Everything must work with mouse, keyboard and gamepad.

Keys in the menus' texts are written as the default ones (`J`, `W+J`); `KEYS` in `movelist.ts` holds what the player has put them on, and `keycaps` shows those.

The main menu keeps drawing the brawl; character select and the Fighters screen cover it, so it stands still there. A screen's backdrop needs `z-index: -1` inside `isolation: isolate`, or it covers every text that isn't positioned.

**Changing screens:** `ui.show(screen)` puts the new screen under the old one, at once usable and with the focus, but invisible (`.under`), and lets the water run. When everything is covered, the old one goes and the new one gets the class `enter`, which starts its own animations. Showing another screen meanwhile ends the water at once. `ui.hide()` is instant, `ui.hide(true)` goes through the water. The color comes from `--accent` of the pressed sign (or of the board you leave), the big word from its `data-sign` or its text if that is short.

**After a match:** `celebrate` in `app.ts` shows the victory screen and then the results. Every client does that for itself; nothing is sent. The results only come if the victory screen is still up, so they can't land on the next match.

Page addresses for testing: `?room=ABCDE` joins a room, `?fakeLag=120&jitter=30&delay=2` plays two clients side by side over a bad connection.

## Recipes: adding things

### A fighter

Copy the way Arsen was built (`git show 0c6a952 --stat` and the three commits after it). Read [the quality bar](DESIGN.md#the-quality-bar) first: KJ, Jun and Shinji are the standard. Searching for `arsen` and `shinji` shows every place. In order:

1. `shared/src/index.ts`: add the id to `CHARACTER_IDS`, at the end. **This changes the server too**, so it has to redeploy.
2. `client/src/sim/characters/<id>.ts`: stats, body, moves (also `low`, `rush`, `air`, `dive`), `links` and `flow` unlike anybody else's, mark, hooks, CPU profile, three combos. Register it in `characters/index.ts` in the same position. Add the id to the types of `accessory` and `sound` in `sim/types.ts`.
3. Run `npm test`. It finds impossible combos, endless combos, missing grabs and wrong ultimate ranges.
4. `render/life.ts`: every table in it (idle, fidgets, gaits, landing, guard, cheer). `render/poses.ts`: `ANIMS` for every move.
5. Looks: `ELEMENT` colors in `powers.ts`; the outfit in `outfits.ts`, and up close in `looks.ts` or a file like `jun.ts`; an arc in `arcs.ts`; head, eyes and pose in `portrait.ts`; the place behind it in `backdrops.ts`; own skin color, if any, in `OWN_SKIN` and `OWN`.
6. `render/moves.ts`: what each move looks like. `effects.ts`: what hits and knockouts leave behind. `renderer.ts`: colors of impact frames.
7. Ultimate: `SETS`, `WORLDS` and `GLOWS` in `ultimates.ts`; a hit moment in `CATCHES`; a scene in `scenes/`, registered in `cutscene.ts` (or none, see [Cutscenes and hit moments](#cutscenes-and-hit-moments)).
8. Sound: a voice in `voices.ts`, powers in `feats.ts`; `HITS`, `POWERS`, `POPS`, `BLASTS` in `sound.ts`; a score and its hit moment in `scores.ts`, and a fanfare for the victory screen in `WINS`. A test fails without it.
9. Victory: a pose in `heroes.ts`, and a poster with a line and an act in `posters.ts`. Look at it with `npm run play -- win <id>`.
10. Balance at 400 fights per pairing, the soak test, and the README (`npx tsx scripts/readme.ts` in `client`, and the tables on marks and ultimates by hand).
11. The character select has two rows of seven, and with twelve fighters and Random (as wide as two) both are full: **a thirteenth fighter fits only if Random gets as narrow as the others**. The Fighters page has one row for all faces next to "Back", and that is full too. Look at both.
12. `scripts/play/`: the lists of names in `strip.js`, `flashes.js` and `life.js`.

### A move

Read the checklist in [ANIMATION.md](ANIMATION.md#checklist-for-every-new-move) first. Then change the entry in the fighter's file, its animation in `poses.ts`, its look in `moves.ts` and its sound in `POWERS`. Then check the three combos and the balance, and run `npx tsx scripts/readme.ts` in `client`.

### A map

1. `STAGE_IDS` in `shared/src/index.ts` (the server has to redeploy) and `STAGES` in `sim/stages.ts`, in the same order: platforms, blast zones far outside the picture, four spawn points, where crates fall.
2. A file of its own in `render/` with a `Theme` (layers with a depth, `paint` once, `live` every frame), added to `THEMES` in `background.ts`. If it draws its own ground, add it to `PLACES` in `renderer.ts`: `stage`, which also gets `cheer` (above 0 after a KO), and `front` if something passes in front of the fighters. In low detail, `stage` should only stamp one still picture.
3. When the camera looks up, every layer moves down a little, and the first color of `sky` shows above it. Indoors, make that the color of the wall.
4. Look at it in low detail, in a wide, a small and an upright window, and measure it at 1440p. Count the flashes with `npm run play -- flashes 4 all <number>` and keep the map in the middle of the brightness range (see [ANIMATION.md](ANIMATION.md#flashing-the-limit)).
5. Run the balance check: a layout changes who wins (see [WORKFLOW.md](WORKFLOW.md#balance)).
6. The README's list of maps, and an ambience in `app.ts` (`weather`) if it needs one.

### A sound

Add a recipe to `RECIPES`, then use its name in `sound.ts` or `scores.ts`. Compare its loudness with sounds like it; you can compute any recipe in Node and look at its peak and its loudest moment.

### A weapon

`WEAPON_MULT` in `constants.ts`, its ability in `characters/weapons.ts`, its number in `Fighter.weapon`, its drawing in `arms.ts`, how it is carried (`carry` in `motion.ts`) and swung (`ANIMS` in `poses.ts`), sounds, and the CPU's use of it.

## Code style

- TypeScript in strict mode. `npm run build` must pass without errors.
- Comments are plain English and say what something is for, or why it is odd. Every file starts with one or two such lines.
- Names are short and say what a thing is in the game: `bleed`, `heldBy`, `appearBehind`.
- Reuse the helpers before writing new ones: `paint.ts`, `cinema.ts`, `powers.ts`, `gore.ts`, `lettering.ts`.
- No new packages, no layers "for later", no dead code.
