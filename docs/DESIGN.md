# What the owner wants

Decisions about the look, sound and feel of the game. They come from the owner's requests and reactions, so they beat your own taste. The log of every request is in [HISTORY.md](HISTORY.md).

## The quality bar

**KJ, Jun and Shinji are the standard for everything.** The owner, on 2026-12-23: "characters should be HIGH QUALITY like KJ, Jun and Shinji", "we want insane characters with crazy moves", "this is supposed to be cinematic, not bland", "nothing half-good or half-bad, only greatness". The six fighters before KJ were called "pretty ass": bland, weak designs, weak ultimates. They got new animations, powers, sounds, portraits and cutscenes that day (see [HISTORY.md](HISTORY.md)). Their new bodies were turned down the same day, and became stickmen again; about the rest the owner hasn't said anything yet.

Before a fighter, a move or a cutscene counts as finished, compare it side by side with KJ's, Jun's or Shinji's. What makes those three good:

- **Somebody is in there.** One clear personality that shows in how they stand, walk, win, look at you and hit: KJ is bored, Jun is a hunter, Shinji has already left.
- **A silhouette and a face nobody else has**, still recognizable as a black shape.
- **Moves nobody else could do.** If you can swap the color and give the move to another fighter, it isn't done.
- **The ultimate is a short film:** a beginning, a turn and an end, with different distances, angles and speeds, silence before the biggest blow, and one picture you remember. Not a row of effects.
- **It doesn't look like the others.** Idle, walk, run, jump, guard, win, sounds, portrait: all their own. "They are unique but all look pretty much the same" was a complaint.

## The style in one paragraph

A cartoon with a lot of blood. Stick figures like KJ, with round heads, limbs like tubes and a thick line of ink, in worlds that are drawn the same way, detailed and always moving. Fights are fast and loud: impact frames, lightning, flying bodies, some blood. Ultimates are the best thing in the game.

## Look

- **Fighters are stickmen, like KJ.** The owner, on 2026-12-23: "I lowkey wanna go back to a more cartoonish theme, but still keeping the blood and stuff. These new characters aint it, go back to a more stickman type (similar to kj)". That turned down the bodies with muscles, stone and lava skin of the same day. So: a round head, limbs of one thickness, balls for fists and feet, one flat color with one edge of shade, a bold outline. **One** thing they wear tells them apart (headband, beanie, scarf, a bolt, a star of hair, a top hat). No googly eyes or cute props, and nothing grittier or angrier either. How it is drawn is in [CODE.md](CODE.md#drawing).
- **Everything is a drawing.** Flat tones with hard edges and ink around them, also for fire, smoke, stone, clouds and blood. Black lines are for the fighters and the stage; scenery far away gets lines in a darker tone of its own color, or it competes with the fighters.
- **Blood.** Yes, at the current amount. It was tuned up on request, then "a small bit" down again. Don't add more. On 2026-12-24: "Make the blood look good", like 9:02 to 9:12 of [this clip](https://www.youtube.com/watch?v=axyvgpBNkpg). That is dark red and flat, without ink around it and without shine: a fine mist where it hits, thin loops that swing out and tear, small drops, and pools made of specks. Glossy blobs were the version before. It lies behind whoever loses it, never in front: how they take the hit has to be plain to see.
- **Backgrounds.** Detailed, textured and atmospheric, with a lot going on. The owner turned down bright pastel shapes with smooth gradients ("too bright and looks very simple and claudey") and also empty, gloomy ones. Downpour and the Lagoon are the quality to aim for: the Lagoon is bright and sunny, which is fine, because it has flat tones, ink, texture and something going on everywhere. Every map needs its own theme that no other map has. On 2026-12-25 the owner asked for two maps that are "easy on the eyes, happy and not too many platforms, generally just something nice and simple to play". That became Blossom and Catnap: soft, full colors of about the same brightness, lines in a darker tone of each thing and black ones only where somebody can stand, hardly any movement, wide ground with one or two platforms, no hazards. They are still flat tones with something drawn everywhere, not smooth pastel. The owner hasn't seen them yet.
- **Moves.** Real powers: elements, beams, teleports, clones. "Pretty much every move is a punch" was a complaint. Every move has a full animation in several steps, not a raised fist.
- **How they move.** Everybody stands, walks, runs, jumps, stops, guards, fidgets and celebrates in their own way, and it has to come from who they are. "Insanely clunky" was the word for Shinji walking away at the end of his old cutscene: a walk needs weight on each step, hips and shoulders that turn against each other, and feet that don't slide.
- **Fire.** Realistic and easy to look at: soft-edged, layered from dark red to nearly white, with smoke. The flat cartoon flames of the first version were "pretty bad". With the cartoon look it kept the simulated shapes, but in flat tones with a dark edge; the owner hasn't judged that yet. It must not hide the fighters.
- **Jun's dagger** is always visible: in its sheath while he fights with his hands, drawn when he cuts. Only seeing the slashes was a complaint.
- **Weapons** are drawn like the fighters, with swings, sounds and pictures of their own.
- **Portraits** show a personality, not a mug shot. The owner likes KJ's and Jun's best.
- **Flying bodies.** Launched fighters lean back, flip and tumble.
- **Menus, HUD, character select.** Personality and plenty of animation, like the big platform fighters and the big versus fighters. Plain panels were called "bland". The endless fight behind the main menu is liked and stays. "The settings still look the same and dont match a theme" was a complaint, so **every menu belongs to one place**. Since 2026-12-24 that is **a sunny beach**, because the owner asked for "a more tropical vibe, menus should look nice vibrant and main menu should be sunny and beautiful". The main menu is painted boards on a rack of bamboo in front of the Lagoon. Settings, Sound, Controls, Play online and Connecting are the sign you pressed, opened up. Character select, Fighters, pause and results stand in front of the same bay (`ui/shore.ts`), with leaves and flowers in the corners.
  - **Materials:** paper with dark writing for text, wooden planks for rules and settings, paint in the colors of `PAINT`, a thick dark plum outline (`--dark`), sun yellow for what is selected. The slanted fight pictures keep their black edge and their own worlds. No gray, no purple-black, no neon outside Downpour.
  - **A new setting** becomes a row on such planks with shells or a painted slider, never a gray panel. White writing only on paint or deep sea blue, or with a dark outline.
  - **From one menu to the next** nothing is ever just cut: water in the color of the pressed sign, with your fighter in it (`render/tide.ts`). Asked for on 2026-12-24 ("transition really cool between different sections", like *Persona 5 Royal* and *Persona 3 Reload*). What those two do: a change takes half a second, large flat shapes, the chosen word stays and grows, and a person moves through the picture. Ours takes the same idea to the beach.
- **Victory screen.** Every match ends with one, for everybody, "unique to the character you are playing". First an act of about a second that only this fighter would do, then a poster with one short line. The line is dry and says something about them; no boasting that would fit anybody. Flat colors, comic dots, ink, no shading like in the cutscenes.
- **Knockouts.** Big: a column of light, broken glass, "KO!".

## Ultimates and cutscenes

- The ultimate is each fighter's coolest moment. It has to catch somebody; if it misses, it is used up.
- **It must visibly hit on the stage first.** Then comes a transition into the cutscene that only this fighter has, and then the cutscene. Jumping straight into the cutscene was a complaint ("you cant even tell that it happened"). A new fighter needs one too (`render/catches.ts`).
- Use impact frames: single frames in two or three flat colors when a blow lands. "They give hype and aura." How to make them is in [ANIMATION.md](ANIMATION.md#impact-frames).
- Keep to who the fighter is. Shinji once made the sun rise and said "GOOD MORNING."; the owner had it removed as weird. No invented powers, symbols or lines that don't come from the character.
- KJ, Jun and Shinji set the bar, see [the quality bar](#the-quality-bar).
- **Draw a cutscene from scratch; don't pose the model from the fights.** The owner, on 2026-12-24: the cutscenes "show the characters basic character model usually, which typically offers very mild animations. In KJ's cutscene, the moves are clear, the effects are beautiful and the most important part, the animation is actually animated like from scratch", "you see how his mouth moves, he has more emotions and the cutscene actually looks like it was animated not just put together lazily." So: clear moves with poses of their own, close-ups with a face that moves, emotions on both sides, and effects made for that one picture. Shinji's was the first one done that way, and the owner followed with "do the same with jun", so this is what they want for everybody. On 2026-12-25 they named Arsen's and Sen's as good quality too, so those two are worth comparing with as well. Ace's is done since then; Brick, Zip, Volt, Comet and Twine aren't yet.
- **Slow enough to see what happens.** The owner, on 2026-12-24, about Arsen: "I want to be able to see that hes actually using different weapons. Especially during the ultimate, as most of the ultimates have been too quick to be able to see whats happening." So: one idea per shot, shown before it is used, held long enough to be recognized, with its name on the screen if it is a thing. Arsen's film gives every weapon about three seconds and is 27 s long.
- **One thing flows into the next.** The owner, on 2026-12-24, about Arsen's ultimate: "when he switches between weapons its really sudden and doesnt transition whhatsoever. I would much prefer if he switches weapons fluidly." So no cards and no cuts between weapons: he lets go of one in the same movement in which he gets the next, and the camera stays with him.
- **Without a film to follow, start from one sentence.** Ace's: he gets careless, goes out, and the last spark lights the wings that are painted under him. From that come the place, the beginning, the turn and the end, and one picture that everybody remembers.
- **Cutscenes can be skipped, but only together.** The owner, on 2026-12-25: "If all players vote yes, it gets skipped. CPU does not count only real players. keybind should be space." Our choices: whoever is already out of the match still has a vote, the last third of a second and the blow are always shown, and the hint is small, in the corner.
- **Effects must not hide what makes them.** A burning staff has to be seen as a staff. Keep the thing itself clean and in front, and put its fire and light behind it or at its ends.

## Sound

- Every sound has a recipe of its own. Twice the owner complained that they are "all the same but different pitches", so now every fighter is made of a material of their own (fire, stone, wind and blades, current, glass, wood and thread, and so on) and a test compares the sounds with each other. Gunshots must sound like gunshots.
- The owner allowed free sounds from the internet (2026-12-23). None are used so far. Ask before downloading, and take only ones that are free to use (CC0).
- **Rain, wind and whooshes stay very quiet.** The owner asked to turn them down "ALOT".
- **The knockout must not be loud.**
- Every ultimate has its own synthesized music, cut to its shots. Shinji's plays the sound of the clip it follows, up to our own ending: the owner asked for it on 2026-12-24, knowing that repo and page are public, and sent the file. That is settled, like KJ's.
- KJ's cutscene plays the sound of the clip the owner supplied. That is settled; leave it as it is and don't bring it up again. If it ever has to go, replace `client/src/audio/kj21.mp3`; the cutscene then stays silent until its synthesized ending. Jun's and Shinji's play the sound of the clips they follow, which the owner sent as well (2026-12-24). So does Arsen's, and his attacks use pieces of the same clip: the owner sent *Weapon Master 5* and asked for its sound effects.

## Controls (settled)

| Key | Does | Decided |
|---|---|---|
| A, D | Move. Twice quickly: dash | W and the arrow keys never move or jump |
| Space | Jump | |
| J | Attack string; fires the gun. Out of a dash and in the air it is another attack | The basic attack |
| W + J | Launcher: takes both fighters into the air | W alone does nothing |
| S + J | Low hit; in the air a dive | Added with the new fighting |
| 1 2 3 4 | Strictly special moves | Never basic attacks |
| 5 | Weapon ability, or the ultimate after catching the orb | |
| F | Block, with very limited posture; tapped just before a hit it parries | |
| E | Grab a crate, throw a weapon, catch the orb, shake off a grab | |
| Arrow keys | Aim the gun in eight directions, nothing else | |
| Shift, Q | Dodge; slip a finisher; break out of a combo | |

## How fighters play

- **Skill and variety, not who hits first.** The old rule was "combos should be easy: any number after a hit". On 2026-12-23 the owner turned that around: "The combat in the game is way to no skill. It's all about who gets the first punch, which leads to full light chain, then 1, 2, 3 then 4. It's all the same on every character. I want variation, i want to be able to switch it up." So now:
  - What can follow what is different for each fighter (`links`), and only one or two of 1, 2 and 3 fit into a combo for free (`flow`). More costs guts.
  - The one being hit always has an answer: break out, slip the finisher, steer the fall, shake off a grab. The one hitting has an answer to that: wait and block, or hold 4.
  - A fight between two hits is a game of its own: parry, clash, counter, low against high, dash attacks and dives.
  - The display shows it all: what can follow lights up, and the way out appears under your feet. Combos stay easy to *press*; the skill is in what you choose.
- **EZ Mode** is the way it was before, for those who want it: "reverts combat to its old state where you could just press 1 2 3 4", with the new kinds of attacks kept. Only the host can turn it on. Don't take anything away from it, and don't let new rules of the normal game leak into it.
- **The host decides how many breakouts there are**, from none to five. Two is normal, none in EZ Mode.
- Gliding to the opponent after a hit stays (the model was Anime Battle Arena on Roblox: five keys, five moves).
- **1** launches and is the way back to the stage. **4** is the finisher. One of **2** and **3** is a grab; every moveset has at least one.
- Everyone but KJ leaves marks with 1, 2 and 3 that the 4 sets off. Each fighter's mark does something different.
- A new fighter gets its own mechanic, silhouette, poses, mark, sounds, ultimate, hit moment and music. Flashy and unique.
- Every fighter has exactly three listed combos that work from 0 to 100 % unless the other one breaks out, and no endless one. They have to be different from everybody else's; `npx tsx scripts/combosearch.ts` finds candidates.
- Weapons: each one adds an ability on 5, and sword and hammer change the plain attacks into swings. The gun has 6 bullets.
- KJ is meant as "the staple of the game". Don't rework him unless asked.

## The twelve fighters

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
| 9 | Arsen | Every weapon there is, the white fighter from *Weapon Master 5* | Another weapon for every move, thirteen in all; what hits you stays in the air around you until the greatsword drives it home | Choose Your Weapon |
| 10 | Sen | One long sword and still water, after One from *One vs Many* | Stands still to hold his breath; the next hit then counts as a counter. Slow feet, the longest reach | One Breath |
| 11 | Vesper | The last light, a character of our own. Bottle green, a torn bone-white hood with a tail that burns black at its end, only two amber eyes in the dark under it, a black katana (Evenfall) in one hand and a short pale blade (Daybreak) in the other | Only he can break a stance: hits in quick succession wear it down, also through a block; broken, they are on their knees and his next attack is Lights Out | Evenfall, the only one without a cutscene |

The number is the index in `ROSTER`. Only the ultimates of KJ, Jun, Shinji, Arsen, Sen and Vesper knock out at any percentage. The names and titles of Arsen and Sen, and that their ultimates always knock out, were our choice; the owner has been told and may want them different.

## Videos the owner sent

Watch the part that matters when you work on these things. How to watch a video is in [WORKFLOW.md](WORKFLOW.md#studying-a-video).

| Video | For |
|---|---|
| https://www.youtube.com/watch?v=N8SR6gv65u4 | How bodies fly: flips, leaning back |
| https://www.youtube.com/watch?v=_hnYvYa5k0Q | Ultimates and the orb that grants them |
| https://www.youtube.com/watch?v=8JQ_OtGGG1c | The versus intro before a fight |
| https://www.youtube.com/watch?v=X2Cv8DbygpA | *Combat gods REMAKE*, from 3:40: moves and impact frames; 5:05 to 5:22 is Shinji's ultimate, and his cutscene follows it shot by shot |
| https://www.youtube.com/watch?v=axyvgpBNkpg | From 8:00: moves and ultimates; 9:02 to 9:12 is how blood should look; 9:25 to 9:45 is Jun's ultimate |
| https://www.youtube.com/watch?v=d_qGO4GrbQM | *Combat gods*, from 4:00: the same |
| https://www.youtube.com/watch?v=sEaOdUkNUBw | *Jun No More Games*: Jun's ultimate |
| https://www.youtube.com/watch?v=XEtHpGSSTOU | *Combat gods II*: Jun's moves (the red fighter) |
| https://www.youtube.com/watch?v=7Vr5-AlNF8w | *Weapon Master 5* by YeonAnims: everything about Arsen. "Take huge inspiration (pretty much copy) and then also use the sound effects". The owner sent the whole file |
| https://www.youtube.com/watch?v=mcG93FZupiA | From 0:26 to 0:39: how the effects of Vesper's ultimate should feel. What we took from it: solid black shapes with hot torn edges that fill the picture, near darkness and one moment of stillness before the blow, and everything breaking into pieces after it. What we didn't: its character, sword, wave or shots |
| https://www.youtube.com/watch?v=PRNCg6ichcU | *Persona 5 Royal*, what comes after an All-Out Attack: inspiration for the victory screen |
| https://www.youtube.com/watch?v=V8ffG-LDMjE | *Persona 3 Reload*, the same |
| https://www.youtube.com/watch?v=VqJnmphV9R8 | *Persona 5 Royal*, menus: how one section turns into the next |
| https://www.youtube.com/watch?v=4d6x1CIgLSc | *Persona 3 Reload*, menus: the same, with water |

KJ's cutscene follows a clip the owner cut from *KJ's Final Ride* (6:17 to 6:38).

On 2026-12-23 the owner sent eight more, to learn animation from: impact frames, stick figure fights, explosions. They were watched frame by frame; links, notes and what follows from them are in [ANIMATION.md](ANIMATION.md).

## Ideas for new fighters

The owner wants every new fighter to have **videos to work from**, the way KJ, Jun and Shinji do. No video, no fighter. These were watched in overview (about 36 pictures each, more where it got interesting) and suggested on 2026-12-24. The owner chose the Weapon Master ("I really like this one"), who is now Arsen; the other three are still ideas. Credit the animator in the README, and ask the owner for the file if the clip's sound is wanted.

| Idea | Videos | What to look at | New in the game | Mind this |
|---|---|---|---|---|
| **A time fighter** | [Time Fight](https://www.youtube.com/watch?v=74d8SrJohU0) by Terkoiz | 1:16 to 1:26: fighters next to their own doubles. For an ultimate: 1:30 to 1:57, a burning figure climbs out of a turquoise portal | Going back to where you were two seconds ago | Jun already has clones: here it must be the past self |
| **King** | [KJ's Final Ride](https://www.youtube.com/watch?v=YpPsaXARlXQ), the same video as KJ's cutscene | 3:28 and 4:22 to 4:30: gold with a dark scarf. For an ultimate: 5:08 to 5:20, charging up in purple | A rival for KJ | Volt and Shinji have lightning already |
| **One**, built as **Sen** (see [HISTORY.md](HISTORY.md)) | *One vs Many* by Hyun: [Prelude](https://www.youtube.com/watch?v=PvR3_9MCkGw), [the short one](https://www.youtube.com/watch?v=34NfuVCrfok) (not watched yet), [One vs Skid](https://www.youtube.com/watch?v=bgTdqbJMooY) | Prelude, 0:40 and 1:21: the blade that glows green. One vs Skid, 3:20 to 4:40: the fight | A swordsman who waits and answers with one cut | Zip has fast cuts; this one has to be slow and exact |

Six more were suggested later on 2026-12-24, when the owner asked for characters to "basically copy" from YouTube and other media. Each video was looked at as 25 still pictures, without sound. The names are placeholders of ours. Copy how they fight, move and feel; names, looks and sounds are our own, as with Arsen, because the originals belong to big studios and this repo is public.

| Idea | Copied from | Videos and what to look at | New in the game | Mind this |
|---|---|---|---|---|
| **Blot**, the man full of holes | The Spot, *Spider-Man: Across the Spider-Verse* | [The fight in the shop](https://www.youtube.com/watch?v=EeMMin95YAI), 1:05 to 3:02 and 5:09 to 5:33: kicks and falls through his own holes. For an ultimate: [this one](https://www.youtube.com/watch?v=3PvJj0vrO8g), 0:44 to 0:58, the whole picture turns into black and white ink and he becomes a giant | Two holes that stay on the stage: fists, shots and fighters go in at one and come out at the other | Arsen is white already, so this one has to be dark. Volt teleports; here it is the holes that count |
| **Toll**, the reaper | Death, the wolf in *Puss in Boots: The Last Wish* | [The last fight](https://www.youtube.com/watch?v=1o8GWhoD53I), 1:24 to 3:40: a ring of fire, two sickles, joined to one double blade at 1:54, the lunge at 2:43 | Walks slowly and never hurries; the more hurt you are, the faster and longer his cuts. A whistle warns you | Arsen has a scythe, Jun is a hunter: this one is calm and enjoys it |
| **Lucky**, the gambler | Hakari, *Jujutsu Kaisen* | [All his moves as a stick figure](https://www.youtube.com/watch?v=8LC1bpQq6zs) by Dart: 0:08 to 0:40 the moves, 0:44 to 0:51 the slot machines, 0:54 to 1:19 the jackpot | Every finisher turns three reels. Three alike: some seconds of music, green light and healing | Chance has to come from `sim/prng.ts`, and he mustn't win by luck alone |
| **Swap**, the wrestler who claps | Todo, *Jujutsu Kaisen* | [Boogie Woogie](https://www.youtube.com/watch?v=v-CpYSTDbek), 88 s from Crunchyroll's own channel: the fight that is all about the swaps. Also [the fight against Mahito](https://www.youtube.com/watch?v=CbRVrLZKn0o), 1:37 to 2:49 | A clap swaps his place with yours, also at the edge. Real throws: he would be the grappler the game lacks | Online, a swap must not look like a jump of the netcode |
| **Slugger**, the batter | Metal Bat, *One Punch Man* and *The Strongest Battlegrounds*, where KJ comes from as well | [All his moves as a stick figure](https://www.youtube.com/watch?v=D5gDtUR-3io) by DrakeDG18: 0:21 to 1:11 the moves, 1:17 to 2:08 the same pumped up | The more damage he has taken, the harder he hits. Knocks shots back with the bat | Arsen has many weapons; this is one bat and a temper |
| **Tipsy**, the drunken master | Jackie Chan's *Drunken Master* | [As stick figures](https://www.youtube.com/watch?v=5JEcNUMG0B4), 1:02 to 1:55: one against four, falling, leaning, kicking from the floor | Sways and falls out of the way of hits by himself; every sip makes the moves wilder | Funny, but he has to hit as hard as KJ |

**How sure we are to reach [the quality bar](#the-quality-bar)** (the owner asked on 2026-12-24). KJ, Jun, Shinji and Arsen got there because each follows a first-rate stick figure animation shot by shot, and because the owner sent the sound. The cutscenes of the first six, made without one, are the ones that fell short. So the footage decides:

- **Surest: One.** A whole sword fight as stick figures (One vs Skid, 3:20 to 4:40), with a character in it. The owner then said "Just his ultimate first": show the ultimate of a new fighter before the rest is built.
  - **Who Sen is:** he waits. Nothing on him moves that doesn't have to, he never looks at whoever attacks him, and he cuts once. No rows of fast cuts (that is Zip), no second weapon (Arsen), no shouting: his portrait never opens its mouth.
  - **What his moves are made of:** the sword is in its sheath unless he is cutting, and goes back before the other one falls. The sheath fights too (a blow under the chin, the hook of his grab). Water shows the truth before it happens: in Reflection he cuts the picture in the pool, and the one above it bleeds.
- **Vesper: a fighter from another game, asked for by name.** The owner asked for one on 2026-12-25 and then for two things in particular: an ultimate with a black sword, and a posture that breaks and allows a deathblow. Characters, names and swords of other games stay out (rule 4 in [CLAUDE.md](../CLAUDE.md)), so we said so and built a fighter of our own around those two wishes. Do the same the next time: keep what it should feel like, invent who it is.
  - **The first version was turned down** (2026-12-25): "this was pretty boring". He was a polite bell ringer with a case on his back, a notched blade and a 22 second cutscene that built up slowly. The owner asked for a katana and a second blade, an ultimate that is "faster paced and more hype and aura" and "maybe dont even make it a cutscene just make it a cool move". What to take from it for the next fighter: **a fighter has to look dangerous standing still.** A clever story doesn't replace that, and slow is not the same as grand.
  - **Who Vesper is:** the one who puts out the light. Low, wide, always about to jump, and sure of himself. You never see a face, only two amber eyes.
  - **What his moves are made of:** two blades that never rest: where one ends the other begins, with a heel or a spin between them. Quick blows are pale steel. The black with a torn amber edge belongs to the katana when it matters, and black fire to the big moments: Corona, Dead of Night, Lights Out, Evenfall.
- **Good chance: Blot, Toll, Swap.** Great footage, but from films and anime, so every pose has to be turned into a stick figure first.
- **Half: Lucky, Slugger, Tipsy, King.** For the first three the moves are clear, but the drawings are plain and the ultimate would be our own invention. King is the other way round: superb pictures, but only seconds of him, so the moves would be ours.
- **Not judged:** the time fighter; his video couldn't be looked at that day.

Looked at and left out: JK (only rough fan animations found), Gildedguy (a cartoon robot rather than a stick figure), Yoyo (very simple drawings), *Shock 3* (the same), *Beard Ninja* by Endo (another swordsman, with less fighting than One). No good, long video of a stick figure wrestler was found, although a real grappler is what the game lacks most (Swap, above, would be one).

## How the owner likes to work

- Short requests, big freedom: "Make it great as always." Take the idea further yourself, within the style above.
- Show pictures first only when asked ("show the models before proceeding"), then wait for a "green light".
- "Put it live" is the go for `main`. Nothing else is.
- The owner tests by playing and tells you what feels off.
