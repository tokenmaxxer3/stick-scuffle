# Stick Scuffle

A stick-figure platform fighter for 2–4 players, each on their own computer, in the browser. Knock the others off the stage; the more damage they carry, the farther they fly.

**Play: https://tokenmaxxer3.github.io/stick-scuffle/**

Working on the code? Start with [CLAUDE.md](CLAUDE.md). It leads to guides for [setting up a PC](docs/SETUP.md), [the code](docs/CODE.md), [testing and going live](docs/WORKFLOW.md), [the style of the game](docs/DESIGN.md) and [what has been done so far](docs/HISTORY.md).

The art is drawn in code and the sounds are synthesized in code, except for the recordings in the cutscenes of KJ, Jun, Shinji and Arsen and in Arsen's attacks. Everything is original except KJ, who comes from an animation, and Jun, Shinji, Arsen and Sen, who are modeled on some (see [Credits](#credits)).

The fights are bloody, and so are the cutscenes.

## Play online

1. Open the link above, enter a name and choose **Play online**, then **Create room**.
2. Send the 5-letter code or the invite link (**Copy invite link**) to 1–3 friends. They open the link, or choose **Play online** and enter the code.
3. Everyone picks a fighter (or **Random**) and a color, and presses **Ready**. The host sets the stage, stocks and timer, turns weapons and orbs and [EZ Mode](#ez-mode) on or off, picks how many breakouts there are, then starts.

The game server sleeps when nobody has used it for a while. The first connection can then take up to a minute; the game keeps trying and says so.

If your connection drops during a match, the game reconnects by itself for up to 10 seconds. Matches use rollback netcode with 2 frames of input delay, which you can change in Settings.

Every fight opens with a versus screen that introduces the fighters. Against the CPU you can skip it with **J** or **Enter** (A on a gamepad).

After every match the winner gets a victory screen of their own, and everybody sees it. Press anything once the poster is up to go on to the results.

No friends around? **VS CPU** has 1–3 opponents at three levels. **Training** has a dummy that can stand, jump, block or fight back, plus weapons, your ultimate, hitboxes (F1) and position reset (R); nobody runs out of guts there. **Fighters** introduces all eleven and performs every move, combo and ultimate for you on a little stage.

The combo counter sits at the left edge of the screen. **Combo counter** in Settings puts it over whoever is being hit, or turns it off.

Runs slowly? Set **Detail** to low in Settings or the pause menu. Too loud? **Sound**, in Settings and in the pause menu, has a master volume and one each for attacks, hits, movement, pickups, the sea, rain and thunder, and the menu.

## Controls

Every fighter has six plain attacks and four powers, one per number key: fire for Ace, stone and gravity for Brick, wind and shadows for Zip, lightning for Volt, starlight for Comet, living thread for Twine, bare fists for KJ, a dagger and clones for Jun, sheer speed for Shinji, a different weapon every time for Arsen, one long sword and still water for Sen, a notched blade and a bell rope for Vesper. Holding a weapon adds a fifth, and catching the orb turns it into an ultimate.

| Action | Keyboard | Gamepad |
|---|---|---|
| Move left and right | A and D | Left stick or D-pad |
| Dash, on the ground or in the air | A or D twice, quickly | Left or right twice, quickly |
| Jump (hold for a full jump, tap for a short hop) | Space | A |
| Attack; keep pressing for the string | J | X |
| Launcher: takes you and your opponent into the air | W + J | Up + X |
| Low hit | S + J | Down + X |
| Dash attack | J right after a dash | X right after a dash |
| Attack in the air; dive | J; S + J | X; Down + X |
| Moves 1 to 4 | 1, 2, 3, 4 | Y, B, RB, RT |
| Weapon ability, or your ultimate | 5 | Right stick click |
| Aim the gun, in eight directions | Arrow keys | Right stick |
| Fire the gun | J | X |
| Block (hold, on the ground); parry (tap just before a hit) | F | LT |
| Dodge (add a direction in the air); slip a finisher; break out of a combo | Shift or Q | LB |
| Grab: catch the orb, pick up a crate you are touching, throw a held weapon, break a grab | E | Left stick click |
| Drop through a thin platform, fall faster | S | Down |
| Skip a cutscene: every player has to press it; CPUs don't count | Space | A |
| Pause, move list | Esc | – |
| Hitboxes and network stats | F1 | – |

Every key and button can be changed under **Controls**; only skipping a cutscene is always Space.

### Dashing

A dash covers about two body lengths in a sixth of a second. You can go straight from it into an attack, a move, a jump or a block. In the air it holds your height for a moment, which helps you get back to the stage, but you get only one until you land. A dash does not protect you from hits; a dodge does.

### Combos

There is no one combo that everybody does. Each fighter has routes of their own: what goes into what is different for each of them.

1. **Get in.** A jab, a low hit, a dash attack, a dive or a well-placed 1, 2 or 3: they all start something else.
2. **Go on.** Whatever can follow lights up in the lower left corner the moment you hit. Press it while the last hit lands, and the next one glides you to the opponent. Keys are remembered for a moment, so you can press them early.
3. **Mix.** A fighter gets only one or two of 1, 2 and 3 into a combo for free (Zip gets all three). One more costs **guts**; its icon has a gold frame then.
4. **Finish with 4.** It hits hardest, but everybody sees it coming: the last blow of a combo takes a moment to land. Hold **4** to make it land later than they expect.

Moves have cooldowns, so a combo ends when you run out of them. A jump also cancels a move that hit. Three combos per fighter are listed below, under **Fighters** in the main menu and in the pause menu.

### Getting out

The one who gets hit first has not lost yet:

| What | How | Costs |
|---|---|---|
| **Break out** | Dodge after two hits: you blast everyone off you. Whoever sees it coming and blocks gets to hit you | 1 guts |
| **Slip** | Dodge when the ring around you turns green, just before a finisher lands. You are gone and they hit nothing; too early, and it is over | Nothing, and you get guts for it |
| **Steer** | Hold a direction while you fly, to come down where they don't expect it | |
| **Break a grab** | E, right as they grab you | |

**Guts** are the gold bar under your name. You start every life with a full bar, and get them back by being hit, a little by hitting, and for a parry or a slip. How many there are, two if nobody changes it, is the setting **Breakouts**: from none to five.

### EZ Mode

For everybody who just wants to press 1, 2, 3, 4. Turn it on where you set up a fight: in a room (only the host can), against the CPU or in training.

- **Every hit goes into every move.** Land one, then press 1, 2, 3 and 4 in any order. Mashing is fine, up to eight keys are remembered.
- The new attacks are all still there: low hits, dash attacks, air attacks, dives and launchers.
- No parry, clash, counter or slip, and no way to shake off a grab. Breaking out is off too, unless you set **Breakouts** to more than none.
- Every fighter has two combos made for it. They are listed below and under **Fighters**, in the tab **EZ Mode combos**.

### Parry, clash and counter

- **Parry:** tap block just before a hit. It staggers them, and your next hit is free. A shot flies back faster than it came. Holding block is safe, but it isn't a parry.
- **Clash:** two attacks at the same time bounce off each other. Whoever is quicker after that wins the exchange.
- **Counter:** hit somebody in the middle of their own attack, and it does a quarter more damage.
- **Held breath (Sen only):** when he stands still for two thirds of a second, water gathers under his feet. His next hit then counts as a counter, whatever the other one was doing. Being hit takes it away.
- **Stance (Vesper only):** every hit he lands wears down your stance, a hit you block or parry even more, and a gauge over you shows how far it is. Left alone for a moment, you recover. When it breaks, you are on your knees for a second and a half, and his next attack is Last Bell, a blow you can't get out of.

### Marks

Everyone but KJ leaves something on the people they hit. The first hit of each **1**, **2** and **3** adds a mark, up to three, and they are gone five seconds after the last one. The finisher, **4**, sets them all off: more damage, more knockback, and an impact frame when there are two or more. What a mark does until then depends on the fighter.

| Fighter | Mark | What it does |
|---|---|---|
| Ace | Embers | Keep burning |
| Brick | Weight | Makes them fall faster |
| Zip | Cuts | Nothing yet, but they are many and quick |
| Volt | Static | Jumps to everyone close by when it goes off |
| Comet | Stars | Each one takes a second off his cooldowns when it goes off |
| Twine | Stitches | Keep them on his thread for Puppet Show |
| Jun | Pressure Points | Nothing yet, until One Inch wakes them all up |
| Shinji | Late Blows | Land by themselves half a second after the hit, unless they are blocked or dodged |
| Arsen | Left Behind | The weapon that hit you stays in the air around you. His plain attacks leave them too, but only a weapon that isn't there yet |
| Sen | Ripples | Each one gives him back a third of his breath when it goes off |

### Blocking and grabs

Holding **F** stops every hit, but only for a moment. Blocking uses up your posture (the bar under your feet): a little while you hold it, and as much as the damage of each hit you block. It takes about one string, or three seconds of holding. When it runs out your guard breaks and you are helpless for over a second. Posture comes back while you are not blocking.

Grabs go through a block. Hit first, dodge, jump or press **E** at the right moment to beat a grab.

### Weapons

Crates fall on parachutes about every 15 seconds (the host can turn them off). The sword reaches farther. The hammer takes both hands, is slow and hits very hard. With either one, your plain attacks turn into swings. The gun shoots. A thrown weapon does 8%. Each weapon has its own ability on **5**:

| Weapon | Ability | Damage | Cooldown | What it does |
|---|---|---|---|---|
| Sword | Impale | 16% | 6 s | Lunges sword first. Whoever it catches is run through the stomach, then kicked off the blade. Goes through blocks. |
| Hammer | Earthshaker | 11% | 7 s | Leaps and brings the hammer down on both sides. Breaks any block. |
| Gun | Pistol Whip | 9% | 5 s | Cracks them with the grip. Needs no bullets. |

The gun has six bullets of 5% each. Hold the arrow keys to aim (two at once for a diagonal) and press **J** to fire; without an arrow key it fires straight ahead. A bullet pushes whoever it hits along its path, and a block stops it. When the gun is empty, J is your basic attack again and **E** throws the gun away.

### Ultimates

A glowing orb flies over the stage about every half minute (the host can turn it off together with the weapons). Hit it, or touch it and press **E**, and you start to burn: **5** is now your ultimate. You keep it until you use it or get knocked out.

Time stops for everyone else while an ultimate starts. After that they have a tenth of a second to get away. It can't be blocked, countered or interrupted, but it has to catch somebody: if it misses, it is used up. If it catches someone, you first see it happen up close on the stage, a short blow of its own for every fighter. Then the stage goes, each time in another way, and the whole match stands still for a cutscene of about twelve seconds, and the blow at the end does 45% and knocks out most fighters who already had about 50%, light ones sooner and heavy ones later. Those of KJ, Jun, Shinji, Arsen and Sen take between 19 and 27 seconds, and whoever they catch is out, whatever their damage.

Seen it before? **Space** (A on a gamepad) is a vote to skip the cutscene. Once every player in the match has voted, also those who are already out, it jumps to its last moment and the blow lands as always. The dots next to the key show who has voted. CPUs and the training dummy have no vote.

| Fighter | Ultimate | How he catches you | What happens then |
|---|---|---|---|
| Ace | Firebird | A dash across half the stage as a bird of flame | A boxing ring above the clouds, at night. He gets careless, goes down, and every fire goes out but one spark. It is enough: he comes back with wings, takes the sun out of the sky, and brings it down on you. |
| Brick | Colossus | Everything close to him, on both sides, falls toward him | He stops your punch with one hand, makes you kneel, throws you above the clouds and gets as big as the mountains. Then his fist comes down. |
| Zip | Midnight | He appears behind the nearest fighter ahead of him | Cuts out of the dark, too many shadows, and one long silence before it all opens. |
| Volt | Storm Dragon | One long lash of lightning straight ahead | He shocks you down to the bones, and then the dragon in the storm wakes up. |
| Comet | Morning Star | A jump, and a dive some way ahead | He kicks you off the planet, draws a constellation with you, collects a light from everyone down there and brings it home, with you under it. |
| Twine | Curtain Call | Nine threads, almost as far as the screen | You have the leading part in his puppet theatre, until the golden shears close. |
| KJ | Unlimited Flex Works | A dash that grabs the first person in his way | The 21 Series, ending in one punch. |
| Jun | No More Games | He and his clones run low; he grabs the first person in his way | He wins the fight for your hands, throws you and breaks your neck. No more games: he stops everything you have left, presses where it hurts, tears at you faster than the eye can follow, and puts everything he knows into two open hands. |
| Shinji | Too Late | He crosses the stage as one line of light and takes the first person in the way with him | He hits you faster than you can fall, on a plain where nothing is left standing, puts everything into one fist, and turns his back. Then every punch he threw lands once more. |
| Arsen | Choose Your Weapon | Weapons rain down around him; he hurls the trident straight ahead | In a field of snow full of weapons he shows you a longsword, daggers, chain sticks, a motorbike, a gun, a scythe and a katana, one after the other, and then the greatsword. Which one does he choose? All of them. |
| Sen | One Breath | One flat cut from where he stands, longer than any sword | He breathes in. On a lake as still as glass you try everything you have, and he answers with a single cut. Nothing happens, until the sword clicks back into its sheath. Then he breathes out. |
| Vesper | Evenfall | A black clock hand comes down from twelve to six, right in front of him | He is on his way home, and you come after him. So he sets down the case he carries, and it gets late: the shadows swing round, the sun goes out over his sword, and one stroke makes it night. When he puts it away again, all the light comes back at once, and it takes you with it |

The cutscenes and the hardest hits flash. If your system asks for less motion, the flashes in fights are left out and those in the cutscenes are held still and dimmed.

## Maps

- **Lagoon** (default): a rock with a sandy top in a sunny bay, between a volcano and the beach. A beach bar to stand on at the left, a lookout with two floors at the right.
- **Blossom**: a garden terrace by a pond on a mild spring morning. Wide ground and one small platform, the top of a pergola. Bright and calm, with nothing to dodge.
- **Catnap**: the top of a dresser by a sunny window, where a cat sleeps through the whole fight, or nearly. Wide ground, a pile of books at the left and a biscuit tin at the right to stand on.
- **Downpour**: a wide rooftop over a harbor city on a stormy night, with two scaffolds and a girder that a crane swings across.
- **Undertow**: the deck of a sunken ship in a drowned city, with a wide yard and a crow's nest above it.
- **Singularity**: a station hanging over a black hole while a planet falls apart next to it. A short stage, with a rock drifting off either end.
- **Plateau**: a sunny hill below the castle, with two platforms.
- **Flatline**: the festival square at sunset. One wide floor and nothing else.
- **Drift**: a terrace in the clouds, with one platform that moves from side to side.

## Characters

Weights and numbers come straight from the game. "Goes into" is what can follow when it hits. The listed combos work on Ace from 0 to 100% as long as nobody breaks out; `npm test` checks them at different pressing speeds, and online at the default 2 frames of input delay.

<!-- fighters: written by client/scripts/readme.ts -->

### Ace

*The burning fist.* Fire. An all-rounder whose moves all link, and whose 3 counters with a teleport. Weight 0.92, 2 air jumps.

**Embers:** Every move but the finisher leaves an ember on them that keeps burning. Sun Cannon blows them all up.

| Press | Move | Damage | Cooldown | Goes into | What it does |
|---|---|---|---|---|---|
| J | Jab | 2.5% | – | J, 1, 2, 3, 4, S+J, W+J | Quick punch. Keep pressing for the string. |
| J, J | Side Kick | 2.5% | – |  | Second hit. |
| J, J, J | Rising Kick | 4.5% | 1 s |  | Pops them up. |
| W + J | Lift Punch | 4% | 1.5 s | J, 1, 2, 3, 4, S+J | Takes both of you into the air. |
| S + J | Ember Sweep | 4.5% | 0.6 s | J, 1, 2, 3, W+J | Drops under a punch and sweeps their legs with a trail of fire. |
| Dash, then J | Flare Knee | 5.4% | 0.4 s | J, 1, 2, 3, S+J, W+J | Out of a dash: a flying knee with fire behind it. |
| In the air: J | Wheel Kick | 5% | – | J, 1, 2, 3, S+J, W+J | A burning kick all the way around. |
| In the air: S + J | Falling Ember | 6.4% | 0.8 s | J, 1, 2, W+J | Heel first, straight down, on fire. |
| 1 | Phoenix Rise | 7% | 2 s | J, 2, 3, 4, S+J | Shoots up on burning wings and launches them. Gets him back to the stage. |
| 2 | Falling Star | 9% | 3.5 s | 1, 3, 4, S+J | Grab. Carries them into the sky and crashes down with them in a ball of fire. Goes through blocks. |
| 3 | Mirage | 9.5% | 7 s | 1, 2, 4, W+J | A ring of fire all around. Get hit while winding up and Ace vanishes, appears behind the attacker and strikes back harder. |
| 4 | Sun Cannon | 15% | 6 s | – | Finisher. A beam of fire from both hands; strongest up close. |
| 5 with the orb | Firebird | 45% | – | – | Ultimate. Bursts into a bird of flame and shoots forward. Whoever it catches is carried up to the sun, and comes back down with it. |

Combos:

- **Bread and butter** (5 hits): J J J 2 4
- **From the ashes** (7 hits): S+J W+J J J J 1 4
- **Everything burns** (5 hits): 3 W+J S+J 2 4
- In EZ Mode: **Bread and butter** (5 hits) J J J 2 4; **Everything** (10 hits) J J W+J J J J 1 3 2 4

### Brick

*The falling mountain.* Stone and gravity. A heavyweight: slow, but KOs early. Weak hits do not stop his 2, 3 and 4. Weight 1.40, 1 air jump.

**Weight:** Every move but the finisher makes them heavier, so they fall faster. Meteor lands harder on them.

| Press | Move | Damage | Cooldown | Goes into | What it does |
|---|---|---|---|---|---|
| J | Hammer Fist | 4% | – | J, 2, 4, S+J, W+J | Heavy jab. Keep pressing for the string. |
| J, J | Headbutt | 4% | – |  | Second hit. |
| J, J, J | Stone Pop | 8.4% | 1 s |  | Stomps, and a rock pops them up. |
| W + J | Heave | 6.4% | 1.7 s | 2, S+J | Takes both of you into the air. |
| S + J | Tremor | 7% | 1 s | 1, 4, W+J | One stamp, and the floor jumps up under them. Weak hits do not stop him. |
| Dash, then J | Avalanche | 9% | 0.8 s | 2 | Out of a dash: his shoulder, with all of him behind it. Weak hits do not stop him. |
| In the air: J | Double Hammer | 8% | – | 2 | Both fists, from over his head. |
| In the air: S + J | Landslide | 10% | 1.2 s | 2, S+J | Curls up and drops like a boulder. |
| 1 | Pillar | 8.9% | 2.5 s | 4, S+J | A stone pillar bursts out of the ground and shoots him up. Gets him back to the stage. |
| 2 | Gravity Grip | 11.7% | 4 s | 4, S+J | Grab from afar. Lifts them off their feet without touching them and slams them into the floor. Goes through blocks. |
| 3 | Quake | 12.2% | 7.2 s | 1, 4 | Armored. Smashes the ground, and rocks burst out on both sides, farther and farther out. In the air he drops first. |
| 4 | Meteor | 19% | 6.3 s | – | Armored finisher. Calls down a meteor right in front of him. The hardest hit in the game. |
| 5 with the orb | Colossus | 45% | – | – | Ultimate. Everything close to him, in front and behind, loses its weight and falls toward him. Whoever he gets hold of finds out how big a mountain is. |

Combos:

- **Demolition** (4 hits): J J J 4
- **Ground up** (3 hits): S+J 1 4
- **Rockfall** (5 hits): J W+J S+J 2 4
- In EZ Mode: **Demolition** (4 hits) J J J 4; **Rocket ride** (10 hits) J J W+J J J J 2 1 3 4

### Zip

*The ninth shadow.* Wind and shadows. Teleports, and has the longest combos, but light. His 2 is ready again whenever it hits. Weight 0.88, 3 air jumps.

**Cuts:** Every move but the finisher leaves a cut they do not feel yet. Three Shadows opens them all at once.

| Press | Move | Damage | Cooldown | Goes into | What it does |
|---|---|---|---|---|---|
| J | Flurry | 1.7% | – | J, 2, 3, S+J, W+J | Very fast jab. Keep pressing for the string. |
| J, J | Snap Kick | 1.7% | – |  | Second hit. |
| J, J, J | Blur | 3×1.1% | – |  | Three rapid jabs. |
| J, J, J, J | Rising Flip | 4.2% | 1 s |  | Pops them up. |
| W + J | Flick Up | 2.8% | 1.3 s | J, 1, 2, S+J | Takes both of you into the air. |
| S + J | Grass Cutter | 3.8% | 0.6 s | J, 2, 3 | Slides under everything, blade out. |
| Dash, then J | Slipstream | 3.8% | 0.4 s | J, 2, S+J | Out of a dash: goes past them, and the wind behind him cuts. |
| In the air: J | Pinwheel | 3×1.1 + 2% | – | J, 2, S+J | Spins with his blade out, several cuts. |
| In the air: S + J | Kite | 3.6% | – | J, 1, 2, S+J | A kick down at an angle, faster than falling. Hops off whoever it hits. |
| 1 | Cyclone | 3×1.7 + 4.2% | 1.7 s | 2, 4, S+J | Rides a whirlwind up, hitting several times. Gets him back to the stage. |
| 2 | Flash Step | 7.4% | 3.5 s | J, 1, 2, 3, W+J | Vanishes and cuts them from behind, or just moves ahead if nobody is near. Ready again as soon as it hits, up to three times in a combo. |
| 3 | Shadow Dance | 11.9% | 4 s | 2, 4 | Grab. Hits them from both sides, blinking back and forth. Goes through blocks. |
| 4 | Three Shadows | 3×1.7 + 9.8% | 5 s | – | Finisher. His shadows cut through them one after another, then he sends them flying. |
| 5 with the orb | Midnight | 45% | – | – | Ultimate. Gone, and behind the nearest one ahead of him before they can turn around. Night falls, and all the cuts open at once. |

Combos:

- **Pinball** (16 hits): J J J J 2 3 4
- **Kite strings** (13 hits): 2 2 W+J S+J 2 1 4
- **Hurricane** (19 hits): J J W+J J J J J 2 3 4
- In EZ Mode: **Pinball** (15 hits) J J J J 2 1 4; **Hurricane** (23 hits) J J W+J J J J J 2 1 3 4

### Volt

*The living storm.* Lightning. Keeps you away with energy balls and long reach; weak up close. Weight 1.03, 2 air jumps.

**Static:** Every move but the finisher charges them up. Thunderbolt lets it all out, and it jumps to everyone close to them.

| Press | Move | Damage | Cooldown | Goes into | What it does |
|---|---|---|---|---|---|
| J | Spark Tap | 2.4% | – | J, 1, 2, 3, S+J | Weak jab. Keep pressing for the string. |
| J, J | Spark Kick | 2.4% | – |  | Second hit. |
| J, J, J | Static Pop | 4.8% | 1 s |  | Pops them up. |
| W + J | Static Lift | 4.2% | 1.5 s | J, 3, 4 | Takes both of you into the air. |
| S + J | Ground Wire | 4.2% | 0.8 s | 2, 3, W+J | Touches the floor, and a spark runs along it. |
| Dash, then J | Arc | 4.6% | 0.7 s | J, 2 | Out of a dash: he is a bolt of lightning for a moment, and nothing can touch him. |
| In the air: J | Static Field | 3×1.1 + 2.2% | – | J, 2 | Lets it out in every direction. Hangs in the air while it does. |
| In the air: S + J | Ground Strike | 7.6% | 1.2 s | 2, S+J | Strikes the ground below him. There is no in-between. |
| 1 | Blink | 6% | 2.5 s | 3, S+J | Shocks everyone close, then teleports up (hold a direction to go diagonally). Gets him back to the stage. |
| 2 | Live Wire | 10.2% | 3.5 s | 3, 4, S+J | Grab. A long electric lash that catches them, reels them in and shocks them. Goes through blocks. |
| 3 | Volt Ball | 6.6% | 1.1 s | 1, 2, 4 | Fires an energy ball. Two at most. |
| 4 | Thunderbolt | 15.5% | 6 s | – | Finisher. Lightning strikes a step in front of him and hits everything below it; weaker right next to him. |
| 5 with the orb | Storm Dragon | 45% | – | – | Ultimate. One long lash of lightning straight ahead. Whoever it touches is dragged into the storm, and something lives in there. |

Combos:

- **Short circuit** (5 hits): J J J 3 4
- **Grounded** (8 hits): 2 S+J W+J 3 4
- **Overload** (11 hits): S+J W+J J J J 3 2 4
- In EZ Mode: **Short circuit** (8 hits) J J J 2 4; **Overload** (13 hits) J J W+J J J J 1 3 2 4

### Comet

*The last wish.* Starlight. Rushes in, blinks around and shoots volleys. Hold his 4 to charge it into the biggest blast there is. Weight 0.93, 2 air jumps.

**Stars:** Every move but the finisher leaves a star circling them. Supernova sets them off, and each one shortens his cooldowns by a second.

| Press | Move | Damage | Cooldown | Goes into | What it does |
|---|---|---|---|---|---|
| J | Glint | 2.5% | – | J, 1, 2, 3, S+J, W+J | Quick palm strike. Keep pressing for the string. |
| J, J | Glare | 2.5% | – |  | Second hit. |
| J, J, J | Meteor Shower | 3×1.4% | – |  | Three hits too fast to see. |
| J, J, J, J | Moonrise | 5% | 1 s |  | Pops them up. |
| W + J | Zenith | 3.8% | 1.5 s | J, 1, 3, S+J | Takes both of you into the air. |
| S + J | Low Orbit | 4.3% | 0.6 s | J, 2, W+J | One leg all the way around, on both sides. |
| Dash, then J | Headlong | 5.6% | 0.4 s | J, 1, S+J | Out of a dash: head first, trailing light, and he bounces off them. |
| In the air: J | Starwheel | 3×1.1 + 2.4% | – | J, 1, S+J | Cartwheels through the air, throwing sparks. |
| In the air: S + J | Falling Wish | 5% | – | J, 1, 2, 3, S+J, W+J | Stamps down on them and springs back up, ready to do it again. |
| 1 | Shooting Star | 7.4% | 2.2 s | 3, 4, S+J | Turns into a shooting star and streaks up and forward, straight through them. Gets him back to the stage. |
| 2 | Vanishing Point | 10% | 3.7 s | 3, 4, S+J | Grab. Kicks them into the sky, vanishes, is there before they are and hammers them back down. Goes through blocks. |
| 3 | Star Barrage | 5×2.3% | 3.5 s | 1, 4 | A volley of five stars from both hands. |
| 4 | Supernova | 15% | 6 s | – | Finisher. Gathers starlight between his hands and lets it burst. Hold 4 to charge: bigger, stronger, and full it breaks a block. |
| 5 with the orb | Morning Star | 45% | – | – | Ultimate. Jumps, and comes down as a shooting star some way ahead. Whoever it hits leaves the planet with him. |

Combos:

- **Light show** (8 hits): J J J J 1 4
- **Skipping stone** (6 hits): W+J S+J S+J S+J 1 4
- **Encore** (11 hits): 2 S+J S+J S+J 3 4
- In EZ Mode: **Light show** (9 hits) J J J J 2 4; **Seven wishes** (17 hits) J J W+J J J J J 1 3 2 4

### Twine

*The smiling puppeteer.* Living thread. A puppeteer: anyone he hits is on his string for a while, and his 2 yanks them back from across the stage. Weight 0.95, 2 air jumps.

**Stitches:** Every move but the finisher sews a stitch, which keeps them on his thread for Puppet Show, however long ago he hit them. Cat's Cradle rips them out.

| Press | Move | Damage | Cooldown | Goes into | What it does |
|---|---|---|---|---|---|
| J | Needle | 2.3% | – | J, 2, 3, S+J | A long, thin jab. Keep pressing for the string. |
| J, J | Cross Stitch | 2.3% | – |  | Second hit. |
| J, J, J | Pulled Thread | 4.7% | 1 s |  | Pops them up. |
| W + J | On Strings | 4% | 1.5 s | J, 3 | Takes both of you into the air. |
| S + J | Trip Thread | 4.4% | 1 s | 2, 3, 4, W+J | A thread along the floor, pulled tight. It takes their legs and brings them closer. |
| Dash, then J | Swing In | 5.2% | 0.5 s | 2, S+J | Out of a dash: swings in on a thread, feet first. |
| In the air: J | Pins and Needles | 5.4% | – | 2, S+J | A fan of needles, longer than any arm. |
| In the air: S + J | Yo-Yo | 5.6% | 0.8 s | 3, S+J | Lets himself down on a thread, and it pulls him back up if he hits. |
| 1 | Skyhook | 6.8% | 2.3 s | 3, S+J | Shoots a thread into the sky and swings up on it, feet first. Gets him back to the stage. |
| 2 | Puppet Show | 10.6% | 4.5 s | 3, 4 | Grab. Strings them up and slams them into the floor on one side, then the other. Reaches anyone on his thread, however far. Goes through blocks. |
| 3 | Tripwire | 6% | 3.3 s | 1, 2, 4, S+J | Throws out a web that stays in the air. Whoever touches it is flung up and on his thread. Two at most. |
| 4 | Cat's Cradle | 15% | 6 s | – | Finisher. A net of thread criss-crosses in front of him and snaps shut; strongest at its far end. |
| 5 with the orb | Curtain Call | 45% | – | – | Ultimate. Nine threads shoot out across the stage. Whoever they reach has the leading part tonight. |

Combos:

- **Come closer** (6 hits): S+J 3 2 4
- **Opening act** (8 hits): J J J 3 2 4
- **Tangled up** (10 hits): 3 S+J W+J J J J 2 4
- In EZ Mode: **Opening act** (7 hits) J J J 2 4; **Tangled up** (12 hits) J J W+J J J J 1 3 2 4

### KJ

*The undefeated.* Bare fists. Slower to start than most, but every hit is heavy. His ultimate has to catch someone, and whoever it catches is gone. Weight 1.12, 2 air jumps.

| Press | Move | Damage | Cooldown | Goes into | What it does |
|---|---|---|---|---|---|
| J | Straight | 3.2% | – | J, 1, 2, 3, S+J, W+J | One plain punch. Keep pressing for the string. |
| J, J | Backfist | 3.2% | – |  | Spins and brings the back of his other hand around. |
| J, J, J | Swift Sweep | 3.2% | – |  | Drops low and takes their legs away. |
| J, J, J, J | Knee | 6% | 1 s |  | Pops them up. |
| W + J | Skyward | 4.6% | 1.6 s | 3, S+J | An uppercut that takes both of you into the air. |
| S + J | Shin Breaker | 7% | 0.7 s | 1, 2, W+J | One low kick, without looking down. |
| Dash, then J | Both Feet | 9% | 0.8 s | 1 | Out of a dash: a dropkick with everything he weighs. |
| In the air: J | Shrug | 6.4% | – | 1 | The back of his hand. He is looking somewhere else. |
| In the air: S + J | Get Down | 9% | 1 s | 2 | One stamp from above, and they hit the floor first. |
| 1 | Stoic Bomb | 9.2% | 2.1 s | 4, S+J | Folds his arms and goes off like a bomb, straight up on a pillar of light. Gets him back to the stage. |
| 2 | Ravage | 13.9% | 4 s | 4 | Grab. Three blows to the body, then he drives them into the floor and it cracks. Goes through blocks. |
| 3 | Five Seasons | 5×2 + 6.5% | 5.5 s | 4, S+J | More fists than anyone can count, each bigger than a man, all straight ahead. |
| 4 | 20 Series | 18% | 6 s | – | Finisher. One punch, thrown with his whole body. The air in front of his fist hits as hard as the fist. |
| 5 with the orb | Unlimited Flex Works | 100% | – | – | Ultimate. The 21 Series. A dash that grabs the first person in its way. If it misses, that was it. If it catches someone, no one can help them any more, whatever their %. |

Combos:

- **Bored already** (9 hits): J J J J 2 4
- **All the seasons** (9 hits): S+J W+J 3 4
- **Stay down** (9 hits): J J W+J S+J 2 4
- In EZ Mode: **Bored already** (9 hits) J J J J 2 4; **All the seasons** (18 hits) J J W+J J J J J 1 3 2 4

### Jun

*The last wolf.* Open hands, a dagger and his own clones. Attacks from every side at once, but has to be close enough to touch for the finisher. Weight 1.01, 2 air jumps.

**Pressure Points:** Every move but the finisher presses a point that goes numb. One Inch wakes them all up.

| Press | Move | Damage | Cooldown | Goes into | What it does |
|---|---|---|---|---|---|
| J | Open Palm | 2.6% | – | J, 1, 2, 3, S+J, W+J | The heel of his hand, straight to the chest. Keep pressing for the string. |
| J, J | Elbow | 2.6% | – |  | Steps in behind it. |
| J, J, J | Wolf Claw | 3×1.4% | – |  | Three swipes, three lines each. |
| J, J, J, J | Heaven Kick | 5% | 1 s |  | Drops onto one hand and kicks straight up. Pops them up. |
| W + J | Jawbreaker | 4% | 1.5 s | J, 3, S+J | An uppercut that shows everyone their skull. Takes both of you into the air. |
| S + J | Hamstring | 4.6% | 0.6 s | 1, 3, W+J | Goes down on one hand and draws the dagger across their legs. |
| Dash, then J | Fang | 5.4% | 0.5 s | J, 1, S+J | Out of a dash: straight past them, and the cut opens behind him. |
| In the air: J | Crescent | 5% | – | J, 1, S+J | The dagger, in half a circle over his head. |
| In the air: S + J | Nail | 6.8% | 0.8 s | J, 2 | Point first, both hands on the grip. |
| 1 | Follow the Knife | 7% | 2.3 s | 2, 4, S+J | Throws his dagger and is there to catch it, twice, cutting around him each time. Goes up; hold a direction to go diagonally. Gets him back to the stage. |
| 2 | Lights Out | 12.6% | 3.9 s | 3, 4 | Grab. Draws the dagger and the world goes black. Thin white lines go through them, he is behind them, and the blade is back in its sheath. Goes through blocks. |
| 3 | Pack of One | 5×2.3% | 5 s | J, 1, 2, 4, S+J, W+J | One hand seal, a burst of black smoke, and five of him. They appear all around whoever is near and rush in one after another, the last from the sky. |
| 4 | One Inch | 17% | 5.8 s | – | Finisher. His fist is already touching them. It moves one inch. |
| 5 with the orb | No More Games | 100% | – | – | Ultimate. Runs low with the whole pack around him and grabs the first person in his way. If he misses, that was it. If he catches someone, they do not get up again, whatever their %. |

Combos:

- **Surrounded** (12 hits): J J J J 3 4
- **Every bone** (14 hits): 1 S+J J J J J 2 4
- **The whole pack** (19 hits): S+J W+J J J J J 3 2 4
- In EZ Mode: **Surrounded** (12 hits) J J J J 3 4; **Every bone** (21 hits) J J W+J J J J J 1 3 2 4

### Shinji

*Faster than the pain.* Lightning steps and a fist of gold. Every move hits twice: once when he is there, and again when he is long gone. Fast and fragile. Weight 0.98, 2 air jumps.

**Late Blows:** Every move but the finisher lands once more by itself, a moment later. They can still be blocked or dodged. One Good Punch lands all of them at once.

| Press | Move | Damage | Cooldown | Goes into | What it does |
|---|---|---|---|---|---|
| J | Left | 2.9% | – | J, 1, 2, S+J, W+J | One straight punch, there before you see it. Keep pressing for the string. |
| J, J | Right | 2.9% | – |  | The other one, with his whole back in it. |
| J, J, J | And the Rest | 5×0.95% | – |  | Five more, too fast to count. |
| J, J, J, J | Wrong Side | 4.4% | 1 s |  | He is already behind them, and kicks them into the air from there. |
| W + J | Knee to Heaven | 3.8% | 1.5 s | J, 1, 2 | Drives his knee up through their chin. Takes both of you into the air. |
| S + J | Look Down | 3.8% | 0.6 s | 2, 3, W+J | He is under your fist, and your legs are already gone. |
| Dash, then J | One Step | 5.8% | 0.6 s | J, 2, W+J | Out of a dash: one step and one punch. The step is most of the stage. |
| In the air: J | Flicker | 3×0.9 + 2.2% | – | J, 2, W+J | Four punches in the time of one. |
| In the air: S + J | Heel | 6% | 0.8 s | 3, S+J | Lightning strikes from him downward. |
| 1 | Skybreak | 3×1.2 + 3% | 2.8 s | 3, S+J | Four steps of lightning, left, right, left, right, straight up through whoever is there. Hold a direction to go diagonally. Gets him back to the stage. |
| 2 | Before You Fall | 16.2% | 3.9 s | 1, 3, 4 | Grab. The arm, the leg, the spine, each from another side, and they have not even started to fall. Goes through blocks. |
| 3 | Nothing Happened | 5×0.9% | 6 s | J, 4 | Goes straight through them five times. Nothing happens. Then everything does: it leaves all three Late Blows at once. |
| 4 | One Good Punch | 14.5% | 5.8 s | – | Finisher. Lightning gathers around his fist, and then he has already thrown it. Hold 4 to charge: stronger, and full it breaks a block. |
| 5 with the orb | Too Late | 100% | – | – | Ultimate. Crosses the stage as one line of light and takes the first person in the way with him. If he misses, that was it. If he catches someone, it is already over, whatever their %. |

Combos:

- **Already gone** (13 hits): J J J J 2 4
- **Under your fist** (21 hits): S+J 3 J J J J 2 4
- **All of it** (24 hits): 3 J J W+J J J J J 2 4
- In EZ Mode: **Already gone** (15 hits) J J J J 3 4; **All of it** (24 hits) J J W+J J J J J 1 3 2 4

### Arsen

*The Weapon Master.* Thirteen weapons, one for every move. Whatever hits you stays in the air around you, until the greatsword drives it all home. Weight 1.05, 2 air jumps.

**Left Behind:** Every different weapon that hits them, the plain attacks too, stays in the air around them, three at most. Greatsword drives them all home.

| Press | Move | Damage | Cooldown | Goes into | What it does |
|---|---|---|---|---|---|
| J | Katana | 3% | – | J, 1, 3, 4, S+J, W+J | Drawn and through them in one breath. Keep pressing for the next weapon. |
| J, J | Twin Daggers | 2×1.6% | – |  | Both hands, one cross. |
| J, J, J | Trident | 3.7% | – |  | A long thrust with all three points. |
| J, J, J, J | Scythe | 5.8% | 1 s |  | Hooks them from below and tears them off the ground. |
| W + J | Claws | 4% | 1.5 s | 3 | Two iron claws, straight up. Takes both of you into the air. |
| S + J | Half-Moon Shield | 4.8% | 1.2 s | J, 1 | Slides in low behind a shield like half a moon and takes their feet away. |
| Dash, then J | Motorbike | 6.6% | 0.9 s | 4, S+J | Out of a dash: a motorbike out of nowhere, straight through them, front wheel first. |
| In the air: J | Twin Pistols | 3×1.1 + 2.3% | – | 4, S+J | Head over heels, firing in every direction. |
| In the air: S + J | Black Longsword | 7% | 1 s | 3, W+J | Throws it into the ground below him and comes down with it. Blades of light burst out where it lands. |
| 1 | Fire Staff | 3×1.6 + 4% | 2.3 s | 4 | Whirls a staff that burns at both ends over his head until it lifts him off the ground, hitting all the way up. Gets him back to the stage. |
| 2 | Chain Sticks | 11.4% | 4 s | 4, S+J, W+J | Grab. Throws the chain around them, whirls them overhead and brings them down with everything it carries. Goes through blocks. |
| 3 | Long Gun | 8% | 4.2 s | 4 | A gun longer than he is. It hums, everything goes quiet, and a blue shot is across the stage. The kick pushes him back. |
| 4 | Greatsword | 15.5% | 5.8 s | – | Finisher. As broad as he is, and it catches fire on the way down. Every weapon left in the air strikes with it. Hold 4 to charge: stronger, and full it breaks a block. |
| 5 with the orb | Choose Your Weapon | 100% | – | – | Ultimate. Throws a trident straight ahead. Whoever it pins sees what else he brought. If he misses, that was it. If he hits, it is over, whatever their %. |

Combos:

- **One of each** (6 hits): J J J J 4
- **Take your pick** (6 hits): 2 S+J J 4
- **The whole rack** (8 hits): S+J J J J W+J 3 4
- In EZ Mode: **One of each** (9 hits) J J J J 2 4; **The whole rack** (14 hits) S+J W+J J J J J 1 3 2 4

### Sen

*The held breath.* Waits, and cuts once. Stand still for a moment to hold your breath: the next hit lands as if they had run right into it. Long reach, slow feet. Weight 1.00, 2 air jumps.

**Ripples:** Every move but the finisher leaves a ripple under them. Horizon stills them all, and each gives him back a third of a breath.

| Press | Move | Damage | Cooldown | Goes into | What it does |
|---|---|---|---|---|---|
| J | Pommel | 2.8% | – | J, 1, 3, S+J, W+J | The end of the grip, into the stomach. The sword stays where it is. Keep pressing for the next one. |
| J, J | Scabbard | 3% | – |  | Swings the sheath up under the chin, with the sword still in it. |
| J, J, J | Only Now | 4% | – |  | He draws. One flat cut, longer than an arm and a sword. |
| J, J, J, J | Click | 6% | 1 s |  | Turns his back on them and puts the sword away. With the click, the last cut opens and throws them up. |
| W + J | Upstream | 4.8% | 1.6 s | 2, S+J | From the hip to the sky, and the water goes with it. Takes both of you into the air. |
| S + J | Ankle Deep | 5.6% | 1.2 s | J, 1, 3 | Down on one knee: a cut a hand above the ground, as far as the water splashes. |
| Dash, then J | In Passing | 7.4% | 0.9 s | 2, S+J | Out of a dash: walks straight past them. The cut is behind him, and so are they. |
| In the air: J | Eddy | 6.4% | – | 2, S+J | One slow turn with the blade held flat, all the way around him. |
| In the air: S + J | Drop | 8% | 1 s | J, 2 | Straight down, point first, without a sound. Rings run out from where he lands. |
| 1 | Wellspring | 4.2 + 2×1.2 + 3.6% | 2.3 s | 2, 4, S+J | Cuts the ground open under him, and the water below carries him up, with everyone who is standing in it. Nobody can touch him as it starts. Gets him back to the stage. |
| 2 | Not There | 8% | 3.6 s | 3, 4, S+J | Whoever stood there was only water. He is already a step back, and coming. |
| 3 | Reflection | 11.4% | 4.2 s | 1, 2, 4, W+J | Grab. Hooks them with the sheath and holds them over still water. Then he cuts what he sees in it. Goes through blocks. |
| 4 | Horizon | 17% | 6.1 s | – | Finisher. One flat cut, as far as you can see, and everything above it slips. Hardest up close. It stills every ripple left under them. |
| 5 with the orb | One Breath | 100% | – | – | Ultimate. One cut from where he stands, longer than any sword. If it misses, that was it. Whoever it touches has as long as he can hold his breath. |

Combos:

- **Say nothing** (7 hits): J J J J 3 4
- **Look down** (5 hits): 3 W+J 2 4
- **Upstream** (10 hits): S+J J J J J 3 W+J 2 4
- In EZ Mode: **Say nothing** (6 hits) J J J J 2 4; **High water** (13 hits) S+J W+J J J J J 1 3 2 4

### Vesper

*The evening bell.* Stays on you until you break. Hits in quick succession wear down your stance, even through a block. Once it breaks, your next attack is the Last Bell. Weight 1.02, 2 air jumps.

**Stance:** Only Vesper can break one. Everything he lands but the finisher wears it down, blocked hits even more, and it comes back once he leaves them alone. Broken, they are on their knees, and his next attack is Last Bell.

| Press | Move | Damage | Cooldown | Goes into | What it does |
|---|---|---|---|---|---|
| J | Latch | 2.4% | – | J, 1, 2, 3, S+J, W+J | A short cut from the elbow. Keep pressing for the next one. |
| J, J | Notch | 2.7% | – |  | Back again with the teeth of the blade, which catch on whatever they hold up. |
| J, J, J | Knock | 3.2% | – |  | A knee, where the guard was a moment ago. |
| J, J, J, J | Quarter Past | 5.6% | 1 s |  | All the way around, with the case on his back swinging after him. Throws them up. |
| W + J | Lych Gate | 4.6% | 1.6 s | J, 2, 3 | Opens upward, from the knee to over his head, and takes both of you into the air. |
| S + J | Doorstep | 5.4% | 1.2 s | 1, 3, W+J | Drops onto one hand and sweeps the case along the ground. Takes their feet away. |
| Dash, then J | Late Visitor | 7% | 0.9 s | J, 2 | Out of a dash: the shoulder first, the blade right behind it. |
| In the air: J | Swing | 6% | – | J, 2 | Turns over once like a bell, blade out. |
| In the air: S + J | Dead Weight | 7% | 1 s | J, 1 | Swings the case under his feet and rides it down. |
| 1 | Bell Rope | 3.6 + 3.8% | 2.3 s | 4, S+J | The hook goes up, and he goes after it, blade first. Gets him back to the stage. |
| 2 | Stand Fast | 8% | 3.8 s | J, 3, 4 | Holds the blade up, teeth out. Whoever strikes it is caught and answered at once, and it costs them half their stance. If nobody does, he cuts anyway. |
| 3 | Come Here | 11% | 4.3 s | 1, 4, S+J | Grab. Throws the hook on its rope, farther than anybody can reach, and pulls them in. Goes through blocks. |
| 4 | Closing Time | 14% | 6.1 s | – | Finisher. Both hands on the case, all the way over his head, and down. The sword inside it hums. |
| 5 with the orb | Evenfall | 100% | – | – | Ultimate. He draws the sword he carries, and its shadow falls over everybody in front of him. If it misses, he puts it away again. Whoever it falls on sees the sun go out. |

Combos:

- **Knock first** (6 hits): J J J 3 1 4
- **Look who is here** (6 hits): 3 S+J W+J 2 4
- **Off the hinges** (8 hits): W+J J J J J 3 1 4
- In EZ Mode: **Knock first** (6 hits) J J J J 3 4; **Round the clock** (10 hits) S+J W+J J J J J 3 2 1 4

<!-- end of fighters -->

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
| `npm run play -- online` | Plays a two-player match in an invisible Chrome and checks for desyncs. `npm run play -- ultimate KJ` plays an ultimate and saves pictures |

To see rollback at work, open http://localhost:5173/?fakeLag=120&jitter=30 and press F1. It runs two clients side by side with 120 ms of lag each way.

## How it works

- `client/src/sim` is the game itself: deterministic, 60 steps per second, no browser code. Stats and frame data live in `client/src/sim/characters`.
- `client/src/net` is the rollback netcode. Players exchange only inputs; checksums are compared every second to detect desyncs.
- `server` relays messages between the players in a room and never runs the game.
- `shared` holds the message types both sides use.
- `client/src/render/scenes` holds the ultimates' cutscenes, and `client/src/audio/scores.ts` the music under them. All of them are drawn in code and all music is synthesized, except for the recordings in those of KJ, Jun, Shinji and Arsen. `client/src/audio/arsen-moves.mp3` holds the recorded pieces for Arsen's attacks.

## Deployment

The client deploys to GitHub Pages on every push to `main` (`.github/workflows/pages.yml`), except for changes to the instructions alone. The server is a [Render](https://render.com) web service described by `render.yaml`.

To set up your own copy:

1. On Render, choose **New > Blueprint**, connect the repository and apply. Set `ALLOWED_ORIGINS` in `render.yaml` to the address of your page.
2. On GitHub, under **Settings > Pages**, set **Source** to **GitHub Actions**.
3. Under **Settings > Secrets and variables > Actions > Variables**, add `VITE_SERVER_URL` with your server's address, such as `wss://stick-scuffle-server.onrender.com`.
4. Under **Actions**, run **Deploy client to GitHub Pages** again.

## Credits

KJ and the 21 Series come from the animation *KJ's Final Ride*: animation by Stealth (Da Sassy Owl) and King, voice by Sora, character by KJ (kilojoule19). The cutscene of his ultimate is redrawn in code after that scene (`client/src/render/scenes/kj.ts`). Its sound (`client/src/audio/kj21.mp3`) is taken from the animation; the music in it is *God only knows* by A-One (composer ELEMENTAS, lyricist Yassie).

Jun and his moves follow the fighter of the same name in the *Combat Gods II* stick figure animations, seen in [Combat gods II](https://www.youtube.com/watch?v=XEtHpGSSTOU) by Jhanzou and [Jun No More Games](https://www.youtube.com/watch?v=sEaOdUkNUBw) by hiklo. The cutscene of his ultimate is redrawn in code after a scene in the first one (`client/src/render/scenes/jun.ts`). Its sound (`client/src/audio/jun.mp3`) is taken from [the uncensored version](https://www.youtube.com/watch?v=axyvgpBNkpg) of that scene.

Shinji follows the yellow fighter in [Combat gods](https://www.youtube.com/watch?v=d_qGO4GrbQM), [Combat gods REMAKE](https://www.youtube.com/watch?v=X2Cv8DbygpA) and [Combat gods II](https://www.youtube.com/watch?v=XEtHpGSSTOU) by Jhanzou. The cutscene of his ultimate is redrawn in code after a scene in the remake (`client/src/render/scenes/shinji.ts`), with its own ending. Its sound up to that ending (`client/src/audio/shinji.mp3`) is taken from the remake; his moves are new ones in the same spirit.

Arsen follows the white fighter in [Weapon Master 5](https://www.youtube.com/watch?v=7Vr5-AlNF8w) by YeonAnims. His weapons, his moves and the cutscene of his ultimate are redrawn in code after that animation (`client/src/render/armory.ts`, `client/src/render/scenes/arsen.ts`). The sounds of his cutscene (`client/src/audio/arsen.mp3`) and of his attacks (`client/src/audio/arsen-moves.mp3`) are cut from it.

Sen is modeled on One, the swordsman in the *One vs Many* animations by Hyun ([Prelude](https://www.youtube.com/watch?v=PvR3_9MCkGw), [One vs Skid](https://www.youtube.com/watch?v=bgTdqbJMooY)). His moves, his cutscene and all his sounds are our own, in the same spirit.

## License

[MIT](LICENSE), except KJ, Jun, Shinji, Arsen and Sen as characters and the recordings `kj21.mp3`, `jun.mp3`, `shinji.mp3`, `arsen.mp3` and `arsen-moves.mp3` in `client/src/audio`, which belong to the people named above.
