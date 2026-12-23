# Where things stand, and how we got here

Play: https://tokenmaxxer3.github.io/stick-scuffle/ · Code: https://github.com/tokenmaxxer3/stick-scuffle

**Update this file after every prompt:** the first two sections, and a new entry at the top of the log.

## Where things stand

- **Live:** the game as of commit `da70f6b` (2026-12-23), page and server.
- **Waiting for "Put it live":** nothing. There is no `next` branch.
- **Next step:** the animation guide, see [The next job](#the-next-job-the-animation-guide). Nothing of it is done yet. If the PC is new, do [SETUP.md](SETUP.md) first.
- **Not reacted to yet:** the last live update (hit moments before the cutscenes, Shinji's new finish, less blood).

## The next job: the animation guide

Delete this section when the job is done.

**What the owner asked for (2026-12-23), word for word:** "Study everything about impact frames, animation, stickman animation etc. This way you can create quality movesets and animations and cool powers for the game. Remember to note this down inside of the github vault thing. This is going to be a great tool for you to use when needed." The "vault" is this `docs` folder.

**The videos, none of them watched yet:**

1. https://www.youtube.com/watch?v=jJMDwMRycd4
2. https://www.youtube.com/watch?v=6UaUi5fBmJc
3. https://www.youtube.com/watch?v=SWCoTziH_98
4. https://www.youtube.com/watch?v=CtO_XE2Nrho
5. https://www.youtube.com/watch?v=HiqEBf-gn-I
6. https://www.youtube.com/watch?v=XWLX25o650c
7. https://www.youtube.com/watch?v=FshTCeFbK9o
8. https://www.youtube.com/watch?v=frVz12Guzzw

**Where to do it:** on the owner's PC, in the app's built-in browser, as described in [WORKFLOW.md](WORKFLOW.md#studying-a-video). A cloud session can't open YouTube.

**What to deliver:** a new guide `docs/ANIMATION.md`, linked in the table at the top of `CLAUDE.md`. It is for a Claude that is about to make a move, a power, an ultimate or an impact frame, so it needs rules with numbers (which frame, how many frames, how far, which colors) more than theory:

- Timing and poses of a hit: windup, smear, contact, hold, follow-through, settling. Weight. What a body does when it is hit and when it flies.
- Impact frames: when they come, how many, how long each lasts, colors, shapes, what the figures look like in them, and when to leave them out.
- What is special about stick figures: silhouettes, line of action, bending limbs, fight choreography, camera.
- Powers: how fire, lightning, smoke, shockwaves, debris and speed lines are built up and fall apart.
- For each of these, where it lives in this game: `poses.ts`, `motion.ts`, `moves.ts`, `powers.ts`, `effects.ts`, `cinema.ts`, `catches.ts`. What the game already does, and where it falls short.
- A short checklist to go through for every new move.
- Notes on each video: title, author, what it teaches, at what time. Mark what was seen in a video, and what comes from elsewhere.

It changes only instructions, so it goes straight to `main`. The game itself doesn't change until the owner asks for it.

**Found so far**, only from summaries of web searches, not checked at the source:

- Impact frames are usually given as 1 to 3 pictures, right on the contact, in black and white, inverted or a few strong colors. A darkened background often comes just before.
- A punch is one or two pictures of the arm moving, then many of the reaction.
- *Skullgirls* gave a punch about six pictures, and mixed smears with an overshoot that is pulled back: [GDC talk](https://gdcvault.com/play/1020575/Animation-Bootcamp-Fluid-and-Powerful).
- *Guilty Gear Xrd* holds each pose like a drawing and doesn't blend between them, because blending looked wrong: [article](https://gamedeveloper.com/art/video-behind-the-scenes-of-i-guilty-gear-xrd-i-s-striking-2d-3d-art).
- Sakurai on hitstop: shake the one who is hit more than the attacker, sideways on the ground and up and down in the air, and let it fade: [summary](https://www.gonintendo.com/contents/13581-sakurai-s-latest-game-dev-video-features-8-hit-stop-techniques), [his column](https://sourcegaming.info/2015/11/11/thoughts-on-hitstop-sakurais-famitsu-column-vol-490-1/).
- Nothing useful turned up on stick figure animators' own advice. The videos have to cover that.

## Open problems

| What | Details |
|---|---|
| Two pairings just past the balance limit | At 400 fights each, Brick beats Shinji 67 to 33, and Shinji beats Twine 67 to 33. The limit is 65. The owner knows; nobody has asked for a change |
| Never tested | Firefox, a real gamepad, two different PCs or networks, and all sound by ear |
| A page opened before a deploy can go blank | GitHub lets browsers keep it for 10 minutes. A reload fixes it. The owner was offered an automatic reload and didn't take it up; don't offer it again |
| Players on different versions can desync | Nothing checks the version when joining a room |
| First-time hitches | The first ultimate after opening the page can stutter for a moment, while the graphics driver compiles |

## Log

Newest first. "Live" means it was put on `main` after the owner said so, and checked on the public page.

### 2026-12-23: the animation study is handed over

- **Asked:** study eight videos on impact frames and stick figure animation and write down what they teach. Then, because the cloud session can't open YouTube: get everything ready for a new chat.
- **Done:** only the handover, in [The next job](#the-next-job-the-animation-guide). No change to the game.
- **Not done:** none of the videos were watched, and the guide isn't written.
- **Also:** the owner is on a new PC and asked for a prompt to start with. Part 1 of [SETUP.md](SETUP.md) is shorter now: the owner gets Git, the Claude app and the repo, and Claude installs the rest. This way was not tried on a real new PC.

### 2026-12-23: a cloud session gets ready

- **Asked:** study the project, read the instructions, get set up.
- **Done:** read all guides and the main code. No change to the game. New in the instructions: how to work in a cloud session ([SETUP.md](SETUP.md#in-a-claude-cloud-session)).
- **Checked:** all 300 tests, the build, the soak test (no desync), the balance (only the two known pairings are out of range, 67 to 33), KJ's ultimate and Jun against Twine online, on the local page; Shinji against Ace online on the live page, in sync.
- **Not checked:** speed, because there is no graphics card.
- **Decided:** cloud sessions use `next` and `main` like everybody else, not a branch of their own.

### 2026-12-23: instructions for a new PC

- **Asked:** instructions on GitHub with everything a new Claude needs, all skills and plugins, a link to the page, and to keep writing them after every prompt.
- **Done:** `CLAUDE.md` and the guides in `docs/`. The invisible Chrome that Claude used for checking is now `npm run play`, with the scripts `online` and `ultimate`. Pushes that only change instructions no longer redeploy the page or restart the server.
- **Checked:** a fresh copy installs, passes all tests and builds by following `docs/SETUP.md`; every link works; KJ against Volt online on the live page stayed in sync. The game itself did not change.
- **Not checked:** part 1 of `docs/SETUP.md` on a really new PC.
- **Decided:** finished work that waits for "Put it live" goes to a branch `next` on GitHub, so it can't be lost with a PC.

### 2026-12-23: live (`da70f6b`)

- **Checked on the live page:** Shinji against Ace online, in sync to the results; Shinji's whole ultimate; KJ's hit moment. The other seven ultimates were only checked before the update.

### 2026-12-23: models, Shinji without the sun, hit moments (`f67d8d5`, `da70f6b`)

- **Asked:** a little less blood, and models between the cartoonish and the brutal ones; the owner saw pictures first and gave a green light. Then: remove Shinji's sun and "GOOD MORNING.", with a cooler finish but no made-up powers. And show each ultimate connect on the stage before its cutscene, in a way of its own for each fighter.
- **Done:** all three. Shinji's ultimate is now "Too Late": he turns his back, and every punch lands once more. His 4 is "One Good Punch". New file `render/catches.ts`.

### 2026-12-23: the stutter (`a971ada`)

- **Asked:** "Fix the stutter."
- **Cause:** sounds were computed on the main thread the first time they were needed, up to a sixth of a second each.
- **Done:** a worker makes them all when the page opens.

### 2026-12-23: Shinji and the brutal look (`5f67c97` to `ef65f5b`, live)

- **Asked:** a ninth fighter after the yellow one in *Combat gods*, very fast, with impact frames everywhere, and an ultimate close to 5:05 to 5:20 of the remake. From then on less cartoonish: more brutal fights, more blood. (Softened later the same day, see above.)
- **Done:** Shinji, whose hits land a second time; bodies with muscles for everyone; more blood in fights and cutscenes.

### 2026-12-22: Jun (`3422ed7` to `4e8abc0`, live)

- **Asked:** an eighth fighter after the red one in *Combat Gods II*, with a dash grab ultimate like KJ's.
- **Done:** dagger, open hands, clones, "No More Games". Fighters, speed lines and blood are drawn about twice as fast.

### 2026-12-22: invisible fighters (`5c1fca4`, live)

- Fighters lost their body when the first thing they were drawn doing was a dash. Fixed, with a test.

### 2026-12-22: rework of all fighters but KJ (`e64d822` to `b6fec56`, live)

- **Asked:** bring the other six up to KJ's quality, with crazy visuals and new mechanics, but the same themes. Impact frames in cutscenes.
- **Done:** marks that the 4 sets off, new drawings for all moves, a cutscene and a score for every ultimate. Ultimates now have to catch someone.

### 2026-12-22: menus, HUD, versus intro, knockouts (`220ddd2`, `2d3ab22`, live)

- **Asked:** more personality in all of them, bigger knockouts, and an intro before every fight.

### 2026-12-22: KJ (`e8689dc` to `1bb432e`, live)

- **Asked:** a seventh fighter from a clip of *KJ's Final Ride*, with a dash grab that starts a cutscene, using the clip's voice and music.
- **Done:** KJ and the 21 Series, redrawn in code. Credits in the README; he and the sound are excluded from the license.

### 2026-12-22: two maps, two fighters (`1a7bd6f` to `bc19897`, live)

- **Asked:** two maps with themes of their own at Downpour's quality, and two unique, flashy fighters.
- **Done:** Undertow, Singularity, Comet, Twine.

### 2026-12-22: the brawl behind the menu (`1f64df0`, live)

- **Asked:** a main menu where four or five stick figures fight without end while the bodies pile up.

### 2026-12-22: ultimates, rain, low detail, volumes (`e59e318` to `cfd5fe3`, live)

- **Asked:** thunder and rain, a faster Downpour with a low detail mode, ultimates from an orb that flies around, the rain and wind much quieter, and a volume for each kind of sound.

### 2026-12-22: Downpour (`07a34b4`, live)

- **Asked:** a new map, because the kingdom was too bright and simple. The old maps stay. It became the default.
- Brick's armor went from 8 to 6 for balance (`bc5a180`).

### 2026-12-22: powers, blood, dashes (`2a83f72` to `858e09d`, live)

- **Asked:** moves that aren't all punches: powers, teleports; blood splatters; dashes.

### 2026-12-22: sounds, backgrounds, animations, flying bodies (`6bfea43` to `ca04eec`, live)

- **Asked:** new sounds that don't all sound alike, a quieter knockout, a more expressive background, real animations, and bodies that flip when they fly.
- Also fixed: ghost connections, skipped results, a stuck combo counter.

### 2026-12-22: the gun (`38e6442`, live)

- **Asked:** a gun aimed with the arrow keys and fired with J, with 6 bullets, that drops like the other weapons.

### 2026-12-21: new controls (`4876ce8` to `8818e24`, live)

- **Asked:** five moves on five keys, free combos, like Anime Battle Arena. Then: 1 to 4 strictly moves, the basic attack on J, uptilt on W + J, blocking on F with little posture, a grab in every moveset, an ability for every weapon, and slightly more stun and bigger hitboxes.

### 2026-12-21: the first version (`372a2f4` to `cc80646`, live)

- **Asked:** the game in [SPEC.md](SPEC.md).
- **Done:** simulation, rollback netcode, server, four fighters, three maps, CPU, training, weapons, tests, deployment.
