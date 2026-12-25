# Animation, impact frames and powers

Read this before you make a move, a power, an ultimate or an impact frame. It turns eight videos, three talks and articles, and measurements of our own game into rules with numbers.

- [How to read this](#how-to-read-this)
- [The short version](#the-short-version)
- [Checklist for every new move](#checklist-for-every-new-move)
- [A hit, part by part](#a-hit-part-by-part)
- [The one who is hit](#the-one-who-is-hit)
- [Impact frames](#impact-frames)
- [Flashing: the limit](#flashing-the-limit)
- [Stick figures](#stick-figures)
- [Powers](#powers)
- [Bodies that live](#bodies-that-live)
- [The game today, and where it falls short](#the-game-today-and-where-it-falls-short)
- [Notes on each video](#notes-on-each-video)
- [Other sources](#other-sources)

## How to read this

**Where a rule comes from** is marked:

| Mark | Meaning |
|---|---|
| **V1** to **V8** | Seen in that video, frame by frame. A time such as V1 2:41 tells you where. See [the notes](#notes-on-each-video) |
| **SK**, **GG**, **SB**, **W3C** | From elsewhere: the *Skullgirls* talk, the *Guilty Gear Xrd* talk, Sakurai's column on *Smash Bros.*, the web standard on flashing. See [other sources](#other-sources) |
| **game** | Measured in our game on 2026-12-23, in the code or on a film strip |
| **ours** | Our own conclusion, fitted to this game. No source says it. Change it when you know better |

**Frames.** The game runs at 60 frames a second. Animators count drawings, and usually make 12 or 24 a second. In this guide, **"f" is always a game frame** (1/60 s):

| A drawing held for | Lasts | In the game |
|---|---|---|
| one picture at 24 a second ("on ones") | 42 ms | 2 to 3 f |
| two pictures at 24 ("on twos", 12 drawings a second) | 83 ms | 5 f |
| three pictures at 24 | 125 ms | 7 to 8 f |
| one picture at 30 | 33 ms | 2 f |

No drawing in the eight videos was on the screen for less than 2 f. A single f can carry speed, but nobody can read a shape in it (**ours**). **What a player should see needs at least 2 f, and 5 f if it is a warning.**

## The short version

1. **Slow, sudden, still.** Gather slowly, strike in one or two frames, then hold the end pose. Even speed is the most common mistake (V7 1:48, V8 2:39).
2. **The pose does the work, not the effect.** Fist all the way out, body behind it, readable as a black shape. Effects must not cover it.
3. **The body answers the blow.** It bends away from where it was hit, a different way each time.
4. **Impact frames are for the hardest moments only.** Black and white, one point that everything flies away from, three drawings, gone in a sixth of a second.
5. **Darken first, then flash.** A bright hit needs a dark moment before it.
6. **Everything bursts fast and dies slowly.** Nearly full size at once, then slower and slower, then smaller. Not even growth and an even fade.

What that means in frames, for our moves (**ours**, from the videos and today's frame data):

| | Jab (`a1`, `a2`) | Middle (`a3`, `up`, `m1` to `m3`) | Finisher (`m4`) | Last blow of an ultimate |
|---|---|---|---|---|
| Startup today | 2 to 5 f | 2 to 13 f | 8 to 16 f | free |
| Into the windup pose | 1 to 2 f | 2 to 3 f | 4 to 6 f | 10 to 20 f |
| Windup held still | 1 f | 1 to 5 f | 4 to 10 f | 30 f or more |
| The strike itself | 1 f | 1 to 2 f | 2 f | 2 to 4 f |
| Contact pose held | the hit pause + 2 f | the hit pause + 3 f | the hit pause + 6 f | 40 to 60 f |
| Back to the stance | 5 to 8 f | 8 to 14 f | 12 to 20 f | slowly |
| Scenery darkens before | no | no | the last 8 f | the last 30 f |
| Impact frame | no | no (Shinji: a small torn window) | 3 drawings of 3 f, only on hard hits | 3 to 5 drawings of 4 f |
| Camera | nothing | a small knock | a knock along the blow | moves while the pose holds |

## Checklist for every new move

**Pose**

- [ ] Look at the windup and the contact pose as plain black shapes. Can you tell which move it is, and which way it goes?
- [ ] The line through head, back and rear leg bends one way in the windup and the other way at contact.
- [ ] The striking arm or leg is fully stretched at contact (elbow or knee at 0 to 6 degrees), and no other limb is hidden behind the body.
- [ ] It doesn't look like another move of the same fighter, nor like the same move of another one.

**Timing**

- [ ] The windup pose stands still for a moment: two keys with the same pose.
- [ ] From the last windup key to contact takes 1 or 2 f.
- [ ] The contact pose stands still after the hit pause: a second key at 1.5 to 2.2 that is nearly the same.
- [ ] The planted foot stays planted.
- [ ] Everything that announces the hit can be seen for at least 5 f.

**Effects**

- [ ] A smear or trail for 2 to 4 f, thickest at the fist, thin where it came from.
- [ ] Within 4 f after contact (or after the impact frame), both fighters can be seen again.
- [ ] Nothing drawn in `moves.ts` stands frozen through the hit pause, unless you want that.
- [ ] It breaks up into pieces, streaks or smoke and gets smaller. It doesn't only get more transparent.
- [ ] Three colors of the fighter's element, light inside and dark outside. One small spot of another color at most.

**Then look at it**

- [ ] `npm run play -- strip Jun 4 10 1 100`: every single frame, side by side.
- [ ] `npm run play -- flashes 4 Jun`: not worse than before.
- [ ] Facing left, in the air, in low detail, and with `calm`.

## A hit, part by part

### Windup

- **Always have one.** Even one drawing is enough, because it gives the strike something to stand out from (**SK**). A blow without a windup looks bad, but so does one that takes too long (V7 1:32).
- **Bend against the blow.** The body leans back, the striking arm is pulled behind it, the weight sits on the rear leg (sketch at V7 1:34).
- **Then stop.** Measured windups are held 10 f before a punch (V8 2:52) and 40 f before a sword stroke (V1). Before its biggest blows, V5 stands still for up to 42 drawings, 1.75 s.
- The bigger the move, the clearer the windup must be: something like a handstand kick has to be announced (V7 5:25).
- **Big blow: stillness first.** In V4 the figure sits still for 0.6 s and draws the sword for 2.8 s; in V3 a raised foot hangs for 0.8 s. Then everything happens in one second. For an ultimate, give the last quiet moment at least 30 f (**ours**).

In the code, `at` runs from 0 to 1 during the startup. A hold from `a` to `b` lasts `(b - a) × (startup + 1)` frames. With a startup of 15, keys with the same pose at 0.35 and 0.9 stand still for 9 f:

```ts
m4: anim(FH, [0.35, WOUND_UP], [0.9, WOUND_UP], [1, CONTACT], [2.2, CONTACT], ...)
```

### Smear

- **One or two drawings between windup and contact, no more.** V8 uses a single in-between of 3 f; V7 has none for a jab.
- **What it looks like:** white, half transparent streaks along the path, starting behind the fist and thickest at the fist. Straight bars for punches, a crescent for hooks, uppercuts and kicks (V8 3:40). Gone after 2 to 4 f.
- For something faster, the whole arm turns into jagged streaks for one drawing each (V4 0:00.8), or the whole body into a flat streak (V1 0:38.7).
- A sword gets one huge single shape for two drawings, and then an empty stage (V1).

### Contact

- **The extended pose must be on the screen when it hits**, not one frame later.
- **Overshoot:** for one drawing the blow goes past its final pose and is then pulled back (**SK**, with examples from *Street Fighter III*). In our keys (**ours**): `[1, a little too far], [1.3, CONTACT]`.
- **Exaggerate.** Lean farther than a real person could (V8 1:37 shows the same punch tame and exaggerated).

### Hold

- **The hit pause** is part of the drawing. A small pause right after contact makes the blow heavy (V8 3:20); **SK** and **SB** say the same.
- Contact poses in V8's combo stay 6 to 10 f, and the last one 62 f. A jab in V7 stays 2 to 3 f and comes straight back.
- Longer pauses for more damage, with an upper limit. In a game for up to four, keep them short: during the pause a third player can hit you (**SB**).

### Follow-through and settling

- **Bring a jab back at once** (V7 3:36): 2 to 3 drawings, about 8 f.
- **Give a big blow time to recover** (V7 8:19, 10:29). Gathering and recovering poses are held 3 to 8 pictures at 30 a second, the extended ones only 1 or 2.
- The rest of the body arrives later than the fist: the rear leg follows (V7 3:52). Where there is no room for drawings in between, what follows after the blow makes up for it (**SK**).
- **Don't ease into the stance.** The stance is moving already, so go there directly (**SK**).
- After the biggest blow the figure stands in its end pose for a second or longer while the camera moves (V3 3:53, V8).

### Weight

- Heavy means a longer windup, a longer hold and a slower recovery. The strike itself is as fast as a light one (**ours**, from V5 and V8).
- Before a stamp or a jump, the body sinks (V1, V7). After landing, hold the low pose one drawing longer if it feels too quick (V7 8:54).
- The ground answers: dust, cracks, rubble (V1, V3, V5, V6). For a light move, dust is enough.

### Chains of moves

- **Start each blow from where the last one ended**, not from the stance (V7 6:29).
- In V7's good version, one combo goes jab, cross, low sweep, handstand kick, two kicks in the air: the height and the limb change every time. The bad version has four blows in 0.6 s with no pause anywhere.
- Before the big one, land and gather (V7 6:48).
- In the opening clip of V8 a blow lands every 8 to 12 f.
- In a jump, watch the path of the head: a clean arc, wide steps where it is fast and narrow ones at the top (V7 7:25).

## The one who is hit

- **Bend away from the blow, around the point of contact.** A kick to the belly folds the body into a C: hips back, arms and legs trailing toward the attacker (V8 3:17). A blow to the head throws the head back first; an uppercut lifts and stretches (**ours**).
- **A different bend for every blow of a combo.** In the opening clip of V8 the victim folds, drops, snaps back and is lifted, all within a second.
- **The worst pose comes first.** Pain has to be readable in the very first drawing. *Smash Bros.* then moves from the first flinch into the painful pose over 4 frames, during the hit pause (**SB**).
- **Shake the victim during the pause:** starting wide and getting smaller until it ends, sideways on the ground, up and down in the air. The attacker trembles too, much less. More when the camera is far away. What can be hit doesn't move along (**SB**).
- **Flight:** fast at first, then slower. For the first 2 or 3 drawings the body is a curled shape at the end of a thick streak, then the streak thins out (V5 0:12). Then it tumbles, on ones.
- **Depth:** in V3 and V5 the body flies past the camera, once huge and close, then tiny. Good for cutscenes.
- **After the blow the winner relaxes slowly**, while the loser is still flying (V8 3:17).

## Impact frames

### When

- **Rarely.** Only for the most explosive moments (V2 0:26). If every blow has one, none counts.
- **Right at contact:** the extended pose, then the impact frames, then the color picture with everything already flying.
- They also hide a cut: two exactly inverted drawings for 5 f cover any change of scene (V4 0:17.85).
- They don't repair a weak animation (V2 18:02). First the poses and the timing, then this.

**Leave them out** for jabs and throws' small blows, for a second hit within a second, and with `calm`.

### Before

- **Dim the scenery.** V1 darkens everything for the last 0.5 s, with torn white bands sweeping across. V2 darkens the background while the power builds up. It is the cheapest thing with the biggest effect.
- **One flare.** A thin cross of light in the element's color at the point of contact, one drawing long (V2 13:11).
- Or a warning in the ground: cracks light up about 15 f before the blast (V6 0:12.5).

### How many and how long

| Seen in | What came before | Drawings | Each | Together |
|---|---|---|---|---|
| V1 0:39.7 | dimmed for 0.5 s | 3 | 2.5 f | 8 f |
| V2 0:18.4 | charging in the dark, a flare | 3, then 3 of fading light | 2.5 f | 8 + 8 f |
| V2 0:19.0 | nothing | 1 inverted, 1 very bright | 2.5 f | 5 f, normal again after 12 more |
| V3 4:51, the stamp | the foot hangs for 0.8 s | 5 | 4 to 6 f | 24 f |
| V3 4:54, the punch | the fist comes closer | 5 | 4 to 6 f | 24 f |
| V4 0:15.3 | 2.8 s of drawing a sword | 23 | 2.5 f | 57 f |
| V5 0:11.9, the punch | speed lines, 1 drawing | 5 | 2.5, 2.5, 5, 5, 5 f | 20 f |
| V5 0:14.7, the stamp | the foot is planted, a ripple | 5 | 5 f | 25 f |
| V6 0:12.7 | cracks light up | 7 | 2 to 6 f | 26 f |
| **Our fights** | dimmed for 8 f before a finisher | 3, or 2 if the hit pause is shorter than 8 f | 3 f | **9 f**, or 6 |
| **Our hit moments** (`catches.ts`) | a windup | 2 to 5 | 3 f, or 2 f if there are more than three | 6 to 10 f |
| **Our cutscenes** (`strobe`) | the shot before | 1 to 3 | 4 f | 4 to 12 f |

So use (**ours**):

- **In a fight: 3 drawings of 3 f.** They must fit into the hit pause (7 to 12 f for our finishers), or somebody loses frames in which they could act. If the pause is shorter, 2 drawings. The game does this by itself.
- **In a hit moment or a cutscene: 3 to 5 drawings of 4 f.** Hold the first one and the last one a little longer.
- Never as many as V4: 23 flickering drawings are far beyond [the limit](#flashing-the-limit).

### What is in them

Think of **a light too bright for the eye**, right where the fist lands (V2 0:44). Everything follows from that:

- **One point.** All lines, spikes and pieces fly away from it. In V1 and V3 you draw that point first, then arrows away from it, then the rest.
- **Black and white only**, no gray (V2 1:14). A color may sit in the fringes or in one small spot: a thin red rim (V3), a cyan edge (V4). It never replaces the black or the white (V2 13:44).
- **Straight, fast, tapered lines** in bundles with gaps between them, not an even wreath (V2 7:48, 10:36). They start a little away from the point, so a halo stays free (V2 8:41).
- **Shadows point away from the light**: long black shapes behind every figure and rock (V2 2:09).
- **Things turn into spiky black shapes**, and their hatching points away from the blow too (V1 0:47).
- **Rough edges.** Clean circles look like a logo.

**The figures** in them:

- Flat shapes without a face, in the extended pose.
- In V5 they are white on black and then black on white; in V1 the victim is a white figure inside a tall black spike.
- Attacker and victim must stay two shapes. Where they overlap, use two flat colors or a gap between them (**ours**).

### Drawings to choose from

| | Drawing | What it is |
|---|---|---|
| A | **Dark** | Black ground. White star at the contact with long points left, right, up and down. Lines run out to the edges |
| B | **Light** | White ground. Black spikes and shapes, all pointing away from the contact |
| C | **Grown** | B again, but everything has moved outward: larger, nearer to the edges, more white in the middle |
| D | **Reversed** | The exact inverse of the one before |
| E | **Nearly empty** | White with only the shadow, or one small black star |
| F | **Over the picture** | The color picture, with white and black shards on top. A good way back |

Orders that work:

- **B, C, D**, then color: V1's recipe (1:39 to 1:57). C grows out of B, D flips it.
- **Dark lines from the edges, fewer lines, nearly empty**: V2's recipe (14:48). The light expands until it swallows everything.
- **Dark, dark, light, light, dark**: V3 (1:36), with the star growing from one to the next.

**Sort them by brightness** when there are more than three: all the dark ones, then all the light ones, or the other way around. The eye still gets a new picture each time, but only one flash. `steady()` in `cinema.ts` does it.

What makes it flicker nicely is that **every drawing is different**: another weight, another place for the big shapes (V2 9:01). And hold each drawing still. Don't redraw it in every frame.

### After

- **Too bright, then normal:** the color picture comes back overexposed and settles in 3 to 5 drawings (V2 15:27).
- Rubble, dust and shards are already at nearly full size in the first color picture (V1, V6).
- The camera keeps shaking a little; the pose holds.

### In our code

| Place | What |
|---|---|
| `effects.ts`, `strike()` | Starts one. `EACH`: frames per drawing. `IMPACT_GAP`: frames until the next one is allowed. `WINDOW`, `WINDOW_GAP`: the same for Shinji's torn windows. `GATHER`: how long the scenery darkens before a finisher |
| `renderer.ts`, `drawImpact()` | Paints each drawing once, keeps the picture, and stamps it until the next one |
| `renderer.ts`, `paintImpact()` | The three compositions: lines from everywhere, lines through them along the blow, a black star. Each one light, then grown, then reversed. The victim has the attacker's element color, with a gap around the figure |
| `cinema.ts`, `glare()` | The bundles of tapered lines, with a halo that stays free |
| `cinema.ts`, `steady()` | Sorts drawings, so that a series turns from dark to light only once |
| `cinema.ts`, `strobe()`, `Ink`, `blot`, `rays` | The same for cutscenes. `strobe` zooms in by 5 % per drawing, then shakes for 0.35 s |
| `catches.ts`, `inks:` | The colors of each hit moment |

## Flashing: the limit

Black and white pictures in quick succession can trigger seizures in people with photosensitive epilepsy. The web standard (**W3C**) allows **at most three flashes in any one second**, unless the area is small. A flash is one change and back again. Saturated red counts as more dangerous.

- One impact frame of three drawings, dark, light, dark, costs one to two flashes. So **no second one within a second** (**ours**).
- Longer sequences: change the shapes, not the brightness. Three dark drawings in a row with a growing star don't flash.
- `calm` (the computer is set to show less motion) must take out full-screen impact frames and hold those of the cutscenes still. It does. It isn't free of flicker, though: flames, bolts and flying pieces still move, and the count is 23 % for Shinji's finisher and 33 and 42 % for the ultimates of Ace and Shinji. Check with `--calm`.
- **Neighboring shots need the same brightness.** A dark picture of 2 f between two light ones is a flash, just like an impact frame. For quick exchanges of blows, take inks that are about as bright as the scene.
- **A bright edge that is torn anew every other frame is a strobe**, no matter how dark the shape inside is. Vesper's black fire counted 52 % that way. Holding each tear for 9 f, one edge for the whole fire instead of one for each tongue, half as many rings, and an impact frame in amber instead of cream brought it to 32 %, and the fire looks heavier (**game**).
- **Everything that gets a new random shape** (speed lines, rays, bolts, flames) gets it at most 7 times a second: `held(t, 7)` in cutscenes, `Math.floor(time / 5)` for smaller things in fights.
- **Camera shake flickers too**, when hard edges jump far. `jolt` in `cinema.ts` moves 15 times a second and only a little.
- **Let impact frames lead into what follows:** dark to light before a bright picture, light to dark before a dark one.
- Count with `npm run play -- flashes 4` or `5`. It is a rough check of our own, not a medical test, and stricter than the standard: it also counts small fields and things that fly past.

**The game is still over that limit, but less than it was** (**game**, share of the picture that flashes more than three times in a second; "first" is `da70f6b`, "before" is `e99d946`, "new" are the reworked fighters, "now" the same with the cartoon look, `7c646de`, which is what is live since 2026-12-23. Two runs can differ by 3 points):

| | Finisher first | before | new | now | Ultimate first | before | new | now |
|---|---|---|---|---|---|---|---|---|
| Ace | 18 % | 16 % | 22 % | 29 % | 89 % | 60 % | 45 % | 51 % |
| Brick | 28 % | 19 % | 15 % | 24 % | 86 % | 30 % | 29 % | 33 % |
| Zip | 25 % | 11 % | 12 % | 15 % | 100 % | 22 % | 29 % | 31 % |
| Volt | 18 % | 14 % | 10 % | 17 % | 99 % | 53 % | 53 % | 52 % |
| Comet | 16 % | 9 % | 11 % | 18 % | 88 % | 35 % | 24 % | 28 % |
| Twine | 14 % | 11 % | 13 % | 22 % | 51 % | 19 % | 20 % | 24 % |
| KJ | 30 % | 12 % | 13 % | 20 % | 61 % | 58 % | 55 % | 58 % |
| Jun | 22 % | 12 % | 13 % | 18 % | 66 % | 37 % | 40 % | 38 %, redrawn 31 % |
| Shinji | 33 % | 26 % | 25 % | 29 % | 100 % | 62 % | 63 % | 66 %, redrawn 55 % |
| Arsen | – | – | – | 20 % | – | – | – | 33 %, without cuts between weapons 28 % |
| Sen (2026-12-24) | – | – | – | 19 % | – | – | – | 20 % |
| Vesper (2026-12-25) | – | – | – | 15 % | – | – | – | 27 % with a cutscene, 32 % as a move on the stage |

The finishers went up again with the cartoon look, because ink lines, blood and flames in flat tones have harder edges. That is counted on the brightest map; on Singularity the same finisher of Volt's has 3 %. What brought it down a little: scenery outlined in its own colors instead of black.

**On the Lagoon, the default map since 2026-12-24, the finishers count 33 to 46 %** instead of the 14 to 30 % of the castle hill (map 0, which the table uses); Volt's and Zip's have 2 to 18 % on the other maps. The impact frames are the same everywhere. The rest is scenery that slides past while the camera follows somebody who was launched: bright sand, dark palms, blue sea, each in turn in the same field. That is movement and not flicker, but the count can't tell them apart. Taking the bar and the lookout away saves 11 points, softer colors on the whole rock 3 to 4, walls between the poles nothing.

**How light a map is decides a lot.** On Blossom the finishers count 19 to 35 % (25 % on average), on Catnap 18 to 32 % (24 %), on the Lagoon 31 to 43 % (37 %, all measured on 2026-12-25). In its first, very light version Blossom had as many as the Lagoon, 36 %, although nothing in it is dark: when a finisher darkens the picture, white falls a long way and a medium tone doesn't. Making every color 0.08 darker in OKLCH, with 20 % more chroma so that it stays cheerful, took 11 points off. A see-through veil over the picture does the same for the count, but makes it look dusty.

When nothing happens it is 0 %. What is left: for Volt it is mostly the dragon's coils, which are movement and not flicker; for Ace the way into the cutscene, a curtain of fire (his new cutscene alone has 16 %); for Shinji the eleven blows after "TOO LATE."; for KJ the shards at the end. The owner was offered fewer cuts in these scenes and didn't take it up; don't offer it again.

**An example of what helps:** put pictures in order from bright to dark. The five X-ray pictures of Jun's ribs jumped back and forth and gave 53 %; four of them, sorted, gave 31 % and lost nothing. Another one: Comet's constellation had an impact frame at every star, a white picture and a fade to white, all within 1.7 s: 65 %. With an impact frame at every third star, a dark picture instead of the white one and no fade it is 24 %, and it reads better.

## Stick figures

### Poses

- **Every key pose must be readable alone**, as a black shape (V8 1:08).
- A stick figure has no face, hands or clothes to explain it. **Only the angles speak**, so use all of them: head, back, both elbows, both knees.
- **A punch:** arm all the way out, body leaning behind it, rear leg stretched, the other arm back as a counterweight (V8 1:08 to 1:51).
- **One line through the whole body**, from the rear foot to the fist. In the windup it is an arch backward, in the strike an arch or a straight line forward (V7 1:34).
- **A dash** is nearly horizontal: head in front, legs trailing (V8 4:05). A crouch is a ball (V1).
- **Poses first.** Set start, end and the extremes, and look at them without anything in between. If the fight reads that way, it is good (V8 1:56).
- Study real fights and other animations frame by frame, and keep a list of moves (V8 0:24).

### Blending or not

- *Guilty Gear Xrd* doesn't blend between poses at all. Every drawing is posed and held; it looks less smooth, but the poses are clearer (**GG** 30:00 to 34:36). The camera and the background still move in every frame, because a stuttering camera looks ugly (**GG** 43:35).
- Holding all drawings equally long isn't necessary either. Longer holds on the key poses make fewer drawings do (**SK**).
- Our game blends. That is fine for running and breathing. **For blows, make the holds in the keys** (two equal keys) and leave as little as possible in between (**ours**).

### Fight choreography

- Give and take: a run-up, a blow, a reaction, a pause. In V8's combo (4:05), three blows come close together, then the figure gathers for the last one.
- Draw the one who is hit with as much care as the attacker: the reaction shows how strong the blow was (**ours**, from V5 and V8).
- Contrast in size: a dot far away, then the whole screen (V4 0:07.2 to 0:09.7, V6 0:06.9). A figure that rushes the camera goes from small to full screen in about 10 drawings, half a second.
- A little character between the blows, such as a held grin or a look, makes the blow count for more (V3 0:51, V5).

### Camera

| Moment | What the camera does | Seen in |
|---|---|---|
| Hit | A small, quick shake | V8 3:20 |
| Power goes into the ground | Whips along the wave of rubble, 10 to 20 f | V3 4:52, V5 0:15.4 |
| Push-through of the last blow | Moves closer over about 34 f, while the pose holds | V8 4:07 |
| After the last blow | Turns slowly around the held pose for a second | V3 3:53 |
| Just before the hit | Jumps to a close-up: an eye, a fist, a grin | V3, V5 |

**Between two weapons or powers: no cut** (**ours**, asked for by the owner). The camera goes in while he changes, shows the new thing with its name, and goes out again before the first blow. To find cuts that are left, compare neighboring pictures: in Arsen's old changes one picture in each differed from the one before by 40 to 127 of 255, now none by more than 46, and the seams between shots don't stand out.

In a fight with up to four players the camera belongs to everybody. There, only knock and shake it; the rest is for hit moments and cutscenes (**ours**).

## Powers

### What all of them share

1. **A warning or a spark**, small, with the surroundings darkest right then (V6 0:03.3).
2. **The burst.** Nearly full size within 2 to 4 f, brightest at the start.
3. **The hold.** It swells slowly while its colors cool from the outside in.
4. **The falling apart.** Holes, pieces, streaks. Pieces get smaller and disappear; they don't fade evenly.

**In drawings:** on ones during the burst, then on twos, then on threes (V1: rubble moves on ones for half a second, then slower and slower until 1.3 s after the hit).

**Growth in code** (**ours**): size `1 - (1 - k) ** 3` or `** 4`, never `k`. In V4 a ring reaches full screen in 20 f and gets slower all the way.

### Fire and explosions

Measured in V6 (0:03.3 to 0:04.0), 40 f in all, about 14 drawings:

| f | Color | Shape |
|---|---|---|
| 0 to 3 | a spark of yellow, scenery at its darkest | a point |
| 3 to 12 | white, yellow and red, with a black core | round lobes, full size at once |
| 12 to 24 | orange, with yellow spots that shrink | swells slowly |
| 24 to 32 | brown and olive | lobes come apart |
| 32 to 40 | dark gray with a thin red rim | smoke, rising |

Pale plumes shoot straight up on both sides between f 6 and 28. Behind it the scenery slowly gets its light back.

**In our code:** `FIREBALL` and `boom()` in `sets.ts` already go from white hot to smoke in five drawings with the right growth. `flame` in `powers.ts` and `TONGUES`, `lick`, `pyre` in `sets.ts` for things that burn.

### Lightning and energy

- The electric blast in V6 (0:03.9 to 0:04.5, 36 f): cyan and white with bolts, then blue and purple, then dark violet with shrinking bolts, then nearly black.
- **Bolts start thick and get thinner until they are gone**, over about 8 drawings, 24 f (V6 0:13.9). Each drawing has another path.
- Three nested bands: dark outside, color, white core. Hard corners, tapered ends (**ours**).
- For a surge at the camera: petals from the inside out, one color step every 3 to 4 drawings, screen full after 10 (V6 0:04.6).

**In our code:** `bolt` in `powers.ts`, `fork` in `sets.ts`, `surge` in `shinji.ts`. What `effects.ts` leaves behind already gets thinner with its life and jumps to a new path every 4 or 5 f. Don't go below that; it flashes.

### Smoke and dust

- **Lobed clouds**, dark behind and light in front, with a torn outline (V6 0:00.9).
- Dust at a blow: small for 6 f, then nearly full size with one jump, then half a second of slow swelling while pieces hang in the air (V6 0:13.1 to 0:13.8).
- **Smoke dies by breaking up:** it rises, falls into round bits, and those shrink to dots within half a second (V6 0:09.7).
- Someone who vanishes leaves smoke and a few white streaks. The streaks go first (V6 0:09.6).

**In our code:** `cloud` in `gore.ts`, `puff` and `PUFF` in `jun.ts`, dust and smoke particles in `effects.ts`. They mostly fade; breaking up into shrinking bits is missing.

### Shockwaves

- A ring from a point to full size in 15 to 20 f, fast first, and thinner the bigger it gets (V4 0:17.9).
- On the ground a flat ellipse, there for 6 to 10 f (V6 0:02.1). In the air one or two flat smoke rings that rise and widen.
- One strong ring is better than three weak ones (**ours**).

**In our code:** `wave` slows down as it should. The plain `ring` in `effects.ts` grows evenly.

### Rubble and ground

- **There at once and nearly full size.** In V1 the rocks are in the first color picture.
- Rings of blocks pop up around a planted foot, tilted away from it (V3 2:01, V5 0:15.1), and a wave of rubble runs outward.
- Rocks go up fast, hang, then fall. The hanging is what looks heavy (V6 0:13.3).
- Cracks: the glowing line first, the breaking afterward.

**In our code:** `crack`, `rock` and `scorch` in `effects.ts`, `boulder` in `sets.ts`. Rising blocks around a stamp don't exist yet; they would suit Brick.

### Speed lines, slashes and flashes

- Speed lines come in from the side **one drawing before** the blow (V5 0:11.8), or stand around it for 2 to 4 f.
- A slash is one closed crescent, there at once, then thinner from the tail to the tip (V2 0:19).
- A flash such as a gun shot: big and yellow with a black outline for 2 to 3 f, then small for 3 drawings, gone after 12 f (V1, after 3:17).

**In our code:** `SPEED` in `kj.ts`, `crescent`, `cut` and `streaks` in `cinema.ts`, `slash` in `powers.ts`, `flare` in `kj.ts`.

### Colors

- Two or three flat tones per power, light inside. The hottest moment is white (V6).
- In V4 the whole world is white with thin black lines, so one red or blue figure is enough color. **The quieter the picture before, the stronger the power.**
- Keep to the fighter's three `ELEMENT` colors.

## Bodies that live

What the animations between the hits are built on (`life.ts`, 2026-12-23). The owner found them "unique but all look pretty much the same", and one walk "insanely clunky".

- **Start from the person, not from the pose.** One sentence for each, and everything follows from it: KJ is bored and has his arms down; Jun is a wolf, low, always about to go; Shinji is relaxed until he isn't; Brick has to move his own weight; Twine hangs from threads; Volt floats; Ace bounces like a boxer; Zip stands on his toes; Comet shows off.
- **Place the feet, then work out the legs.** Whoever draws a walk as hip and knee angles gets sliding feet. A foot on the ground moves back exactly as fast as the body moves on.
- **A walk needs weight:** the hips are lowest just after a foot lands and highest as the legs pass each other; shoulders turn against the hips; arms follow late; the head stays calmest.
- **Nothing starts or stops at the same time.** Chest, shoulders, arms and head breathe a little after each other.
- **After a while they do something of their own** (`FIDGET`): that is where character shows most.
- **Every state has a way in and a way out:** pushing off, stopping, landing, relaxing again.
- Check with `npm run play -- life idle,run Ace,Jun`: single frames side by side. If two fighters look alike as black shapes, one of them isn't done.

## The game today, and where it falls short

### What our moves do (measured)

Lowest / middle / highest of the first nine fighters (without Arsen), in f:

| | Startup | Can hit | Recovery | Last stretch to contact | Limb stays out, without the pause | Hit pause |
|---|---|---|---|---|---|---|
| Basic string (32 moves) | 2 / 4 / 5 | 2 / 3 / 10 | 7 / 10 / 20 | 2 | 5 | 3 / 4 / 6 |
| Uptilts (9) | 3 / 4 / 6 | 4 | 12 / 15 / 18 | 2 | 2 | 4 / 5 / 6 |
| `m1` to `m3` (27) | 3 / 6 / 13 | 1 / 7 / 21 | 14 / 19 / 28 | 2 | 13 | 3 to 7 |
| Finishers `m4` (9) | 8 / 14 / 16 | 3 / 4 / 13 | 18 / 25 / 30 | 1 | 19 | 7 / 9 / 12 |

The full-screen impact frame needs a knockback above 135. Finishers reach that from 41 % (Jun), 44 % (Brick), 54 % (KJ), 61 % (Shinji), 62 % (Comet), 69 % (Zip, Volt), 74 % (Ace) and 80 % (Twine), against a fighter of normal weight and outside a combo.

### What is already right. Keep it

- **The snap.** In most moves, the last stretch to contact takes 1 or 2 f.
- **Held windups** of the finishers. Brick stands with his fists raised for 10 f.
- **A flare one moment before contact** (KJ's 4, frames 13 to 15), as in V2.
- **Hit pauses** that grow with the damage and end at 20.
- **Flight:** the body lines up with its path, slows down, tumbles, and leaves a trail as thick as itself.
- **Explosions** that burst fast and cool down in five drawings.
- **Impact frames** with real poses as flat shapes, `calm`, and a pause of 40 f between two of them.

### Where it falls short

The most gain for the least work comes first. Each of these needs the owner's go.

| # | What you see | Why | What to do |
|---|---|---|---|
| 1 | **The cutscenes still flash more than they should**, see [the limit](#flashing-the-limit). Ace, Volt, KJ and Shinji most | Fast cuts, and big bright things that fly past | Fewer cuts within a second in the places named there. That changes how the scenes look, so ask the owner first |
| 2 | **The camera shakes at random** | `shake` has no direction. `kick` does, but only knockouts and Shinji's 4 use it | `kick` along the blow for every knockback above 90, 8 to 20 units |
| 3 | **The shudder of a victim** is always sideways and stops abruptly | One line in `renderer.ts` (`jitter`) | Let it fade with the pause; up and down in the air; a third of it for the attacker |
| 4 | **Rings grow evenly** | `ring` in `effects.ts` | Ease it out like `wave` |
| 5 | **Some things are too short to see.** Brick's boulder is on the screen for 2 f before it lands | It starts at the end of the windup | At least 5 f |
| 6 | **Limbs never stretch**, and only KJ's fists have a smear. The others have an arc of their own (`arcs.ts`) and the trail of a limb | `figure.ts` keeps the length of every bone | One drawing with the striking limb about 15 % longer, or the `smear` from `powers.ts` in the colors of the others |

**Repaired on 2026-12-23**, so that nobody brings it back:

| What it was | What keeps it away |
|---|---|
| On a finisher, flare, ink and blood hid both fighters for about ten frames, because a move stands still during the hit pause and its effects stood still with it | `burst()` in `moves.ts` and `since`, which goes on during the pause: a burst lasts `FLASH` = 12 f from contact and lies behind the figures. In `effects.ts`, everything in `BRIGHT` is drawn behind them too |
| The first blow of a combo folded the victim toward the attacker | Five bends in `FLINCH` (`poses.ts`), picked by `bendOf()` in `motion.ts` from the launch and the height of the hit |
| Nothing got dark before a big hit | `dim` rises during the last 8 f of every finisher's windup |
| The impact frame was over after 4 f and always looked the same; both fighters melted into one shape | `drawImpact()` and `paintImpact()`, see [in our code](#in-our-code) |

## Notes on each video

All eight were watched on 2026-12-23 in the built-in browser, frame by frame where something happens. **Their sound was not heard.** What is spoken comes from the automatic captions. Times are minutes:seconds. Take ideas from them, but don't copy a scene.

### V1: Quick guide on IMPACT FRAMES!

ZiShen44, 3:43, 24 pictures a second. https://www.youtube.com/watch?v=jJMDwMRycd4. Text on the screen, no speech.

| Time | What |
|---|---|
| 0:20 | There is no strict rule for impact frames; this is one basic way |
| 0:29 | The same jump and landing without and with impact frames. **The best comparison of all eight videos** |
| 0:47 | How to: lay the picture before and after underneath, mark the point, arrows away from it, turn rocks and victim into black spikes |
| 1:25 | White lines of light out of the contact |
| 1:39 | Second drawing: the same pattern, grown outward. Third: colors reversed |
| 2:05 | Whom to study: Hiroyuki Imaishi, Ian Zhang, Yutaka Nakamura |
| 2:41 | Dim the background just before the hit |
| 3:01 | Gray gradients toward the light instead of flat black, as a variation |
| 3:17 to the end | Gun shots, a sword stroke, close-ups with yellow sparks |

### V2: How to add IMPACT frames to your animation

Howard Wimshurst Animation, 18:41, 24 pictures a second. https://www.youtube.com/watch?v=6UaUi5fBmJc

| Time | What |
|---|---|
| 0:18 | The finished example: charge, flare, three drawings, bright color. A second hit with inverted colors |
| 0:26 | Only for the most explosive moments |
| 0:44 | The idea: a light too strong for eye and camera |
| 1:14 to 2:27 | Black and white, one point, straight lines along the form, shadows away from the light |
| 2:51 | Few drawings. They needn't move; draw over the one before |
| 4:11 | What to look at: welding, fireworks, light leaking into a camera |
| 7:48 to 11:00 | Drawing it: single strokes from the edge, a halo, small lines gathered into big shapes |
| 12:55 | Putting it together: darker background while charging, a flare, color only in the fringes, brightness that settles |
| 14:48 | The order: lines from the edges, lines draw back, nearly white |
| 16:09 | The quick way: invert one picture, then very bright, then back to normal |

### V3: How to Animate Impact Frames || Beginner Animation Tutorial

Besty Animates, 5:22, drawn at 12 a second in FlipaClip. https://www.youtube.com/watch?v=SWCoTziH_98

| Time | What |
|---|---|
| 0:03 | Clips by others: long four-pointed stars, black splashes with a thin red rim, a hot dot that grows before it bursts |
| 0:51 | The scene as a storyboard: standoff, grin, stamp, impact, the victim's eyes, punch |
| 1:36 | The pattern: two dark, two light, one dark |
| 1:45 | Draw the light first, under the foot. Keep it rough |
| 2:01 | Let the ground break into blocks |
| 3:05 | The punch: a distorted scribble, then dark, light, and a black star as the light |
| 3:53 | Settle in one pose, then let the camera turn and move in |
| 4:28 | Sound sells it |
| 4:48 to 5:00 | The finished scene |

### V4: [ IMPACT FRAMES ]

ian zhang, 0:19, 24 drawings a second. https://www.youtube.com/watch?v=CtO_XE2Nrho. No explanation. It took almost a year, says the description. **The best work of the eight.**

| Time | What |
|---|---|
| 0:00 | A grab: the arm becomes jagged streaks, one drawing each |
| 0:07 | A figure comes from a dot to half the screen in a second, winds up and leaps off again as a dot |
| 0:10 | Complete stillness for 0.6 s, then pieces of a building flash in and out |
| 0:12.5 | A sword is drawn very slowly |
| 0:15.3 | 23 impact frames in one second. Nine of them are used again in another order |
| 0:16.3 | The aftermath in color: cracks, arcs, shards, lightning |
| 0:17.85 | A pair of inverted drawings, then a ring that grows to the full screen and gets slower |

### V5: impact frame test - Flipaclip Animation

polyolk, 0:18, 24 pictures a second, black lines on white. https://www.youtube.com/watch?v=HiqEBf-gn-I. No explanation. The simplest figures, so the timing is easy to see.

| Time | What |
|---|---|
| 0:00 to 0:11 | Long holds before anything happens, up to 1.75 s, and close-ups of mouth, foot and eye |
| 0:11.8 | The punch: speed lines, scribble, dark, light, shading, scribble. The first drawings are short, the later ones longer |
| 0:12.2 | The victim flies off curled up, on a thick streak, past the camera |
| 0:14.5 | The stamp: foot down, a ripple of dust, dark with a growing star, light with a black star |
| 0:15.1 | Blocks around the foot, the camera whips along the rubble |
| 0:17.3 | The last blow, seen in an eye |

### V6: IMPACT FRAME X EXPLOSION PRACTICE (Flipaclip)

Animaniac, 0:16, about 20 drawings a second. https://www.youtube.com/watch?v=XWLX25o650c. No explanation. **The best source for explosions.**

| Time | What |
|---|---|
| 0:00.5 | A beam lands; a dome of dirt; flat rings of smoke |
| 0:03.3 | An explosion of fire, from spark to smoke |
| 0:03.9 | An electric one |
| 0:04.6 | A burst at the camera, petals in changing colors |
| 0:06.9 | A runner from far away to close up, who vanishes in smoke |
| 0:12.3 | Cracks light up, then seven impact frames, then dust that jumps to full size |
| 0:13.8 | The second blast, with lightning that gets thinner |

### V7: How to Animate CLEAN Attacks (Full Walkthrough)

Team Stickman Media, 12:25, animated at 24 a second in Adobe Animate. https://www.youtube.com/watch?v=FshTCeFbK9o. **The best source for combos.**

| Time | What |
|---|---|
| 1:24 | Five things: windup, follow-through, timing, spacing, impact. Each with a bad example |
| 3:36 | A jab: fully out for one picture, then straight back |
| 3:52 | Feet that stay planted, a rear leg that follows |
| 4:55 | More drawings, or doubled ones, only where it is slow |
| 5:25 | Announcing a big kick |
| 6:29 | Going from one attack into the next |
| 7:25 | Arcs and spacing in a jump |
| 8:19, 10:29 | Time to recover |
| 9:44 | The finished combo next to a bad one |

### V8: How to Animate Epic Stick Figure Fights: Tips & Tricks!

Allen Stark Tutorial, 4:51. https://www.youtube.com/watch?v=frVz12Guzzw

| Time | What |
|---|---|
| 0:00 | A clip signed Hyun: dashes as streaks, a blow every 8 to 12 f, another reaction each time |
| 0:24 | Study fights and keep a list of moves |
| 1:08 | Clear poses; at 1:37 the same punch tame and exaggerated |
| 1:56 | Key poses first; at 2:22 with and without the drawings in between |
| 2:39 | Slow windup, sudden strike |
| 3:20 | Shake, smear and a short pause at contact |
| 4:05 | A finished combo |

## Other sources

Opened and checked on 2026-12-23. These are not among the owner's videos.

| Mark | Source | What was checked |
|---|---|---|
| **SK** | Mariel Cartwright, *Fluid and Powerful Animation Within Frame Restrictions*, GDC 2014, about *Skullgirls*: https://www.youtube.com/watch?v=Mw0h9WmBlsw | The slides, not the speech: windup 2:45, follow-through 5:00, smears 6:15, overshoot 7:00, holds 11:30, hit pause 13:00, stance 13:45. Two moves got better by *losing* drawings (16:00 to 18:15) |
| **GG** | Junya C. Motomura on *Guilty Gear Xrd*, GDC 2015: https://www.youtube.com/watch?v=yhGjCzxJV3E | Captions: no blending 29:15 to 34:36, camera 43:16 |
| **SB** | Masahiro Sakurai's column on hit pauses in *Smash Bros.*, a fan translation: https://sourcegaming.info/2015/11/11/thoughts-on-hitstop-sakurais-famitsu-column-vol-490-1/ | The whole text |
| **W3C** | The rule on flashing: https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold.html | The first half of the page |
