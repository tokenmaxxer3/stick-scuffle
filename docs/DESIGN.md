# What the owner wants

Decisions about the look, sound and feel of the game. They come from the owner's requests and reactions, so they beat your own taste. The log of every request is in [HISTORY.md](HISTORY.md).

## The style in one paragraph

Halfway between cartoonish and brutal. Clean, athletic stick figures with real muscles and personality, in worlds that are detailed, textured and always moving. Fights are fast and loud: impact frames, lightning, flying bodies, some blood. Ultimates are the best thing in the game.

## Look

- **Fighters.** The current models are approved ("Green light to the new models"): athletic bodies, personality instead of a scowl. No googly eyes or cute props, but nothing grittier or angrier either. They live in `render/flesh.ts`, `render/figure.ts`, `render/bust.ts` and `render/portrait.ts`.
- **Blood.** Yes, at the current amount. It was tuned up on request, then "a small bit" down again. Don't add more.
- **Backgrounds.** Detailed, textured and atmospheric, with a lot going on. The owner turned down bright pastel shapes with smooth gradients ("too bright and looks very simple and claudey") and also empty, gloomy ones. Downpour is the quality to aim for. Every map needs its own theme that no other map has.
- **Moves.** Real powers: elements, beams, teleports, clones. "Pretty much every move is a punch" was a complaint. Every move has a full animation in several steps, not a raised fist.
- **Flying bodies.** Launched fighters lean back, flip and tumble.
- **Menus, HUD, character select.** Personality and plenty of animation, like the big platform fighters. Plain panels were called "bland".
- **Knockouts.** Big: a column of light, broken glass, "KO!".

## Ultimates and cutscenes

- The ultimate is each fighter's coolest moment. It has to catch somebody; if it misses, it is used up.
- **It must visibly hit on the stage first.** Then comes a transition into the cutscene that only this fighter has, and then the cutscene. Jumping straight into the cutscene was a complaint ("you cant even tell that it happened"). A new fighter needs one too (`render/catches.ts`).
- Use impact frames: single frames in two or three flat colors when a blow lands. "They give hype and aura." How to make them is in [ANIMATION.md](ANIMATION.md#impact-frames).
- Keep to who the fighter is. Shinji once made the sun rise and said "GOOD MORNING."; the owner had it removed as weird. No invented powers, symbols or lines that don't come from the character.
- KJ, Jun and Shinji set the bar for quality.

## Sound

- Every sound has a recipe of its own. Early on they were all the same sound at different pitches, and the owner hated it. Gunshots must sound like gunshots.
- **Rain, wind and whooshes stay very quiet.** The owner asked to turn them down "ALOT".
- **The knockout must not be loud.**
- Every ultimate has its own synthesized music, cut to its shots.
- KJ's cutscene plays the sound of the clip the owner supplied. That is settled; leave it as it is and don't bring it up again. If it ever has to go, replace `client/src/audio/kj21.mp3`; the cutscene then stays silent until its synthesized ending.

## Controls (settled)

| Key | Does | Decided |
|---|---|---|
| A, D | Move. Twice quickly: dash | W and the arrow keys never move or jump |
| Space | Jump | |
| J | Basic attack string; fires the gun | The only basic attack |
| W + J | Uptilt: takes both fighters into the air | W alone does nothing |
| 1 2 3 4 | Strictly special moves | Never basic attacks |
| 5 | Weapon ability, or the ultimate after catching the orb | |
| F | Block, with very limited posture | |
| E | Grab a crate, throw a weapon, catch the orb | |
| Arrow keys | Aim the gun in eight directions, nothing else | |
| Shift, Q | Dodge | |

## How fighters play

- Combos should be easy: press any number after a hit and the fighter glides to the target. The model is Anime Battle Arena on Roblox: five keys, five moves, free combinations.
- **1** launches and is the way back to the stage. **4** is the finisher. One of **2** and **3** is a grab; every moveset has at least one.
- Everyone but KJ leaves marks with 1, 2 and 3 that the 4 sets off. Each fighter's mark does something different.
- A new fighter gets its own mechanic, silhouette, poses, mark, sounds, ultimate, hit moment and music. Flashy and unique.
- Every fighter has exactly two listed combos that can't be escaped from 0 to 100 %, and no endless one.
- Weapons: each one adds an ability on 5. The gun has 6 bullets.
- KJ is meant as "the staple of the game". Don't rework him unless asked.

## The nine fighters

| # | Fighter | Idea | Mechanic | Ultimate |
|---|---|---|---|---|
| 0 | Ace | Fire. The all-rounder everyone else is tuned against | 3 is a counter | Firebird |
| 1 | Brick | Stone and gravity. Heavy and slow | Armor against weak hits | Colossus |
| 2 | Zip | Wind and shadows. Light, three air jumps | 2 is ready again as soon as it hits | Midnight |
| 3 | Volt | Lightning. Keeps his distance | Energy balls, teleport | Storm Dragon |
| 4 | Comet | Starlight. Fast, risky | Hold 4 to charge | Morning Star |
| 5 | Twine | Living thread. Tall puppeteer | Webs that hang in the air; grabs across the stage if you are on his thread | Curtain Call |
| 6 | KJ | Bare fists, from the animation *KJ's Final Ride* | No marks, heavy hits | Unlimited Flex Works (the 21 Series) |
| 7 | Jun | Dagger, open hands, clones, the red fighter from *Combat Gods II* | Clones that rush from all sides | No More Games |
| 8 | Shinji | Sheer speed, the yellow fighter from *Combat Gods* | Every hit lands a second time half a second later | Too Late |

The number is the index in `ROSTER`. Only the ultimates of KJ, Jun and Shinji knock out at any percentage.

## Videos the owner sent

Watch the part that matters when you work on these things. How to watch a video is in [WORKFLOW.md](WORKFLOW.md#studying-a-video).

| Video | For |
|---|---|
| https://www.youtube.com/watch?v=N8SR6gv65u4 | How bodies fly: flips, leaning back |
| https://www.youtube.com/watch?v=_hnYvYa5k0Q | Ultimates and the orb that grants them |
| https://www.youtube.com/watch?v=8JQ_OtGGG1c | The versus intro before a fight |
| https://www.youtube.com/watch?v=X2Cv8DbygpA | *Combat gods REMAKE*, from 3:40: moves and impact frames; 5:05 to 5:20 is Shinji's ultimate |
| https://www.youtube.com/watch?v=axyvgpBNkpg | From 8:00: moves and ultimates |
| https://www.youtube.com/watch?v=d_qGO4GrbQM | *Combat gods*, from 4:00: the same |
| https://www.youtube.com/watch?v=sEaOdUkNUBw | *Jun No More Games*: Jun's ultimate |
| https://www.youtube.com/watch?v=XEtHpGSSTOU | *Combat gods II*: Jun's moves (the red fighter) |

KJ's cutscene follows a clip the owner cut from *KJ's Final Ride* (6:17 to 6:38).

On 2026-12-23 the owner sent eight more, to learn animation from: impact frames, stick figure fights, explosions. They were watched frame by frame; links, notes and what follows from them are in [ANIMATION.md](ANIMATION.md).

## How the owner likes to work

- Short requests, big freedom: "Make it great as always." Take the idea further yourself, within the style above.
- Show pictures first only when asked ("show the models before proceeding"), then wait for a "green light".
- "Put it live" is the go for `main`. Nothing else is.
- The owner tests by playing and tells you what feels off.
