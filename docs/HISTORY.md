# Where things stand, and how we got here

Play: https://tokenmaxxer3.github.io/stick-scuffle/ · Code: https://github.com/tokenmaxxer3/stick-scuffle

**Update this file after every prompt:** the first two sections, and a new entry at the top of the log.

## Where things stand

- **Live:** the game as of commit `ce38a8d` (2026-12-25): Vesper, the twelfth fighter, with a katana, a short blade and an ultimate on the stage. Earlier the same day: two calm maps, Blossom and Catnap; Ace's new cutscene, and skipping cutscenes by vote. On 2026-12-24: a victory screen after every match, different for each fighter, and menus that change under water; Sen, the swordsman, the eleventh fighter; Arsen changes weapons in one flowing movement in his ultimate; the combo counter is at the left edge of the screen, with a setting; Arsen, the Weapon Master, the tropical look with the new map Lagoon, Jun's ultimate drawn from scratch with the sound of its clip, Shinji's ultimate, new blood, and very quick taps on the keyboard no longer get lost. On 2026-12-23: the big rework, EZ Mode, the number of breakouts and the cartoon look with stickmen. The server does the same as since `ef7c62e`; only one of its tests changed.
- **Waiting on `next`:** nothing; the branch doesn't exist right now.
- **Next step:** the cutscenes that still have the weakness the owner named, one after the other: Brick, Zip, Volt, Comet and Twine; see [CODE.md](CODE.md#drawing-a-cutscene-from-scratch). The owner started this on 2026-12-25 ("Start on cutscenes, beginning with ace"), and Ace's is done. The owner hasn't said yet what they think of the victory screens, the menus and Sen. Then what's left in [where the game falls short](ANIMATION.md#where-it-falls-short).
- **Waiting for the owner:** whether they like the second Vesper (they found the first one boring), who is a fighter of our own in place of the one they asked for by name; whether they like the names and titles of Arsen and Sen, the lines on the twelve victory posters ("OUT COLD.", "THE HUNT IS OVER." and so on), and that their ultimates always knock out; all of that was our choice. Eight more ideas for fighters, with videos, are in [DESIGN.md](DESIGN.md#ideas-for-new-fighters).
- **Not reacted to yet:** the new fighting, animations, cutscenes, sounds and weapons of the rework, the two live updates before it, and EZ Mode, the cartoon look, the blood and the settings that came after it. The bodies of the rework were turned down ("these new characters aint it") and are gone.

## Open problems

| What | Details |
|---|---|
| Never tested | Firefox, a real gamepad, two different PCs or networks, and all sound by ear |
| Very quick taps on a gamepad can get lost | Browsers only tell which buttons are down right now, so a tap shorter than one slow picture is never seen. On the keyboard this is repaired |
| A page opened before a deploy can go blank | GitHub lets browsers keep it for 10 minutes. A reload fixes it. The owner was offered an automatic reload and didn't take it up; don't offer it again |
| Players on different versions can desync | Nothing checks the version when joining a room |
| Too much flashing | The ultimates still flash more than three times in a second on 24 % (Twine) to 58 % (KJ) of the picture (Arsen: 28 %, Sen: 20 %, Vesper: 32 %), the finishers on 15 to 29 % (Sen: 19 %, Vesper: 15 %) on the brightest map, which is about 7 points more than before the cartoon look: ink lines and glossy blood have more contrast, and they sweep over the picture when the camera follows somebody. On dark maps it is far less. Three is the limit of the web standard, because more can trigger seizures. The owner was offered fewer cuts and didn't take it up; don't offer it again. All numbers in [ANIMATION.md](ANIMATION.md#flashing-the-limit) |
| Nobody has played the new fighting yet | Guts, breaking out, slipping, parrying and clashing were tried by CPUs and tests only. How hard they are for a person is a guess; the numbers are at the end of `sim/constants.ts` |
| The Lagoon moves a lot of light and dark past you | When the camera follows somebody who was launched, the finishers count 33 to 46 % in our flash counter there, against 14 to 30 % on the castle hill. The impact frames are the same; it is sand, palms and sea sliding by. Blossom and Catnap have about a third less. Numbers in [ANIMATION.md](ANIMATION.md#flashing-the-limit) |
| First-time hitches | The first ultimate after opening the page can stutter for a moment, while the graphics driver compiles. Undertow and Singularity take about 0.6 s to paint the first time, in the black before the versus screen; opening Settings, Controls, Fighters or the character select for the first time takes about a tenth of a second, most of it while the water covers the screen. The big "KO!" (115 ms) and everything in Arsen's ultimate are painted before the fight since he came; for the other ultimates, `ahead` in their scenes would do the same (Ace has one late picture of 60 to 80 ms at the moment his ultimate hits, before the cutscene, on the live page too; Jun one) |

## Log

Newest first. "Live" means it was put on `main` after the owner said so, and checked on the public page.

### 2026-12-25: Vesper's finishing blow is called Last Light (live, `ce38a8d`)

- **Asked:** "Rename it", after we said that Jun's second power has the same name.
- **Done:** Vesper's finishing blow is **Last Light** in the game, the README and the guides. Jun keeps "Lights Out", and Vesper's victory poster still says "LIGHTS OUT.". Older entries below use the old name.
- **Checked:** 581 tests, the build, the soak test and the balance (unchanged); on the public page the new name on the Fighters screen, and Vesper against Jun online without a desync.

### 2026-12-25: Vesper is live

- **Asked:** "Put it live".
- **Done:** `next` merged into `main` (`cadba31`), page and server deployed, `next` deleted.
- **Checked on the public page:** Vesper against Jun online without a desync, so the server knows him too; his ultimate at 200 pictures per second with none late.
- **Found on the way:** Jun's second power is called "Lights Out" as well, the same name as Vesper's finishing blow. Two different moves share a name now; renamed right after, see above.
- **Not checked:** what the owner and their friends think of him, and nothing by ear.

### 2026-12-25: Vesper again, with two blades and an ultimate that is a move (live since 2026-12-25, `cadba31`)

- **Asked:** "Make the ult faster paced and more hype and aura. Change his main weapon to a katana and then maybe a blade secondary. I want a unique ult, maybe dont even make it a cutscene just make it a cool move. Generally just make the character cooler cause this was pretty boring".
- **Done:**
  - **Who he is now:** the bell ringer, his case, rope and clock are gone. A low, wide stance with a black katana trailing behind him and a short pale blade held in front, a torn hood with a tail that burns black, and nothing but two amber eyes under it. Runs bent low with both blades behind him, blocks with them crossed.
  - **Moves:** all twelve drawn anew and renamed (First Dark, Splinter, Kickstart, Crossfade, Skyline, Low Sun, Blackout, Pinwheel, Sundown, Corona, Not Yet, Already There, Dead of Night). Already There throws the short blade and he arrives with it. The answer to a broken stance is now **Lights Out**: the short blade holds them, the katana catches fire, one cut; it comes 14 frames sooner than before.
  - **Ultimate, Evenfall:** no cutscene, 3.1 seconds, all on the stage. The sun goes black, he burns, he is through them; thirteen cuts from all sides, each sooner than the last, and every one stays in the air; a moment of silence high above with the sword on fire; one stroke, and the sky opens where it went. How an ultimate without a cutscene is built is in [CODE.md](CODE.md#cutscenes-and-hit-moments).
  - **Around him:** portrait, menu picture, backdrop, buttons, victory pose and poster ("LIGHTS OUT."), all his sounds and music.
- **Our choices:** all names, that the fire is black and amber, and that the ultimate can't be skipped because there is nothing to skip.
- **Found on the way:** the flash counter took every ultimate shorter than five seconds for a miss; it looks at the damage now. And his black fire flickered far too much at first (52 % of the picture, now 32 %), see [ANIMATION.md](ANIMATION.md#flashing-the-limit).
- **Checked:** 581 tests, the build, 400 fights per pairing (worst 64 to 36, not his; Vesper wins 53 %), five minutes per fighter over a bad connection without a desync, an online match against Sen through the local server; all moves, the broken stance and the ultimate, the ultimate facing both ways and in low detail, at about 200 pictures per second with none late.
- **Not checked:** nothing by ear. Nobody but CPUs has fought him.

### 2026-12-25: Vesper, the twelfth fighter, first version (replaced the same day)

- **Asked:** a sword fighter from another game, by name. We said that characters from other games stay out and offered one of our own with that feel. The owner: "Do it here", with two wishes: an ultimate with a black sword whose effects feel like a clip they sent (link and what we took from it in [DESIGN.md](DESIGN.md#videos-the-owner-sent)), and "a posture passive (exclusive for this character) where if you hit enough attacks in a short amount of time, you posture break the enemy allowing you to hit a deathblow".
- **Done:**
  - **Who he is:** the man who rings the evening bell. Bottle green, a bone-white hood with a long tail, a short notched blade, a rope with a hook, and on his back an oak case with the hour hand of a clock in it, Evenfall. Name, looks, sword, story and music are our own.
  - **Stance, only his:** hits in quick succession wear it down, blocked and parried ones more; a gauge over the other one shows it, and every hit rings a little higher. Broken, they are on their knees for a second and a half, and any attack of his becomes **Last Bell**: it gets dark, the clock hand points at twelve, and comes down. They can't break out of that one.
  - **Ultimate, Evenfall:** 22 seconds. It is noon and stays noon until somebody makes him open the case. Shadows swing round like clock hands, the afternoon passes over his face, the sun goes out over the sword; one stroke from twelve to six, night with stars, and then all the light comes back at once. Its own score, and a catch in which one clock hand wipes the fight away.
  - **Around him:** portrait, buttons, idle, run, guard, victory pose and poster ("TIME TO GO HOME."), about twenty sounds, CPU, combos, EZ Mode, room for twelve on the character select (two rows of seven) and the Fighters page.
- **Our choices:** everything about who he is, all names, and that his ultimate always knocks out.
- **Found on the way:** the trail of a swing used to hang in the air, frozen, while an ultimate caught somebody (Arsen's and Sen's too); and two `npm run play` at once could mix up their pictures.
- **Checked:** 582 tests, the build, 400 fights per pairing (worst 64 to 36; Vesper wins 54 %, at most 59 % against one fighter), five minutes per fighter over a bad connection without a desync, two online matches through the local server, one with skipping; every move, the broken stance and Last Bell facing both ways and in low detail; the ultimate from start to end at 200 pictures per second, none late; the character select in a wide and in an upright window.
- **Not checked:** nothing by ear. How it feels to have your stance broken by a person: only CPUs have fought him.

### 2026-12-25: Blossom and Catnap are live

- **Asked:** "Put it live".
- **Done:** `next` merged into `main` (`e0f2dd1`), page deployed, `next` deleted.
- **Checked on the public page:** Comet against Brick on Blossom and KJ against Volt on Catnap, online, without a desync. The host's choice of map reached the guest, so the server is the new version, too.
- **Not checked:** what the owner and their friends think of the two maps; nobody has said anything yet.

### 2026-12-25: Two calm maps, Blossom and Catnap (live since 2026-12-25, `e0f2dd1`)

- **Asked:** "Add 2 new maps, make them easy on the eyes, happy and not too many platforms, generally just something nice and simple to play".
- **Done:**
  - **Blossom:** a garden terrace by a pond on a spring morning. A big cherry tree, a pergola with a bench, a barrow of tulips, two butterflies; behind them a pond with lily pads and a duck with three ducklings, a pavilion, a red footbridge, blossoming trees that are mirrored in the water, and hills with a little snow. Wide ground and one small platform, the top of the pergola. After a KO the ducks flap and more petals fall.
  - **Catnap:** the top of a painted dresser by a sunny window, with everybody as tall as a pencil. A cat sleeps on a cushion in the middle, breathes, and moves the tip of its tail. After a KO it lifts its head, looks annoyed, and sleeps on, and two sparrows outside jump. Wide ground, a pile of books at the left and a biscuit tin at the right to stand on.
  - Both are in the map picker with their preview, in practice, Training and online. `npm run play -- online` can be told a map now.
- **Our choices:** the names, what is in the pictures, and that the two have no ambience: only the Lagoon and Downpour have one.
- **Found on the way:** the first version was so light that Blossom flashed as much as the Lagoon; both are a step deeper now. And the first layouts made Volt lose too often against KJ (34 to 66), so the ground got wider and the platforms smaller. Both stories are in the guides ([ANIMATION.md](ANIMATION.md#flashing-the-limit), [WORKFLOW.md](WORKFLOW.md#balance)).
- **Checked:** 540 tests (one is new: the lists of maps are in the same order), the build, 400 fights per pairing (worst 64 to 36), five minutes per fighter over a bad connection without a desync, an online match on each of them; both in pictures from many places, in high and low detail, with four fighters, in an ultra-wide, an upright and a small window, and after a KO; 200 pictures per second with four fighters at 2560 × 1440, none late; flashes with all eleven finishers.
- **Not checked:** how they feel to people, and nothing by ear. No player has seen them.

### 2026-12-25: Ace's cutscene and skipping are live

- **Asked:** "Put it live", after trying it on the local page.
- **Done:** `next` merged into `main` (`bba142e`), page deployed, `next` deleted.
- **Checked on the public page:** a skip with Space in Training, from the hint to the blow; Ace's whole ultimate, 199 pictures per second, with one late picture of 123 ms at the hit, the known first-time hitch, while two other games ran next to it; Sen against Ace online without a desync; the server answers.
- **Not checked there:** two players voting. The script needs a dev build to hand out an ultimate; on the local page it works.

### 2026-12-25: The owner tries out what was on `next`

- **Asked:** "let me test", when we asked whether to put it live.
- **Done:** started the local page and the local server again (they had stopped with the desktop app), opened the page for the owner, and told them how to get to a cutscene. No change to the game.

### 2026-12-25: Cutscenes can be skipped (live since 2026-12-25, `bba142e`)

- **Asked:** "add skipping cutscenes. If all players vote yes, it gets skipped. CPU does not count only real players. keybind should be space."
- **Done:** in the cutscene of an ultimate, Space is a vote to skip it (A on a gamepad). Once every real player has voted, it jumps to its last third of a second, and the blow and everything after it come exactly as if everybody had watched. Alone against CPUs, or in Training, one press is enough. A small hint in the corner shows the key, green once you have voted, and with several players a dot in everybody's color, full once they have voted. The README and the Controls screen say it, too.
- **Our choices:** a player who is already out of the match still has a vote, because they are watching, too. The first half second takes no votes: Space is also Jump, and whoever is being caught is still hammering it. Space stays the key for it even if Jump is moved to another one. A vote can't be taken back.
- **Found on the way:** Space on "Resume" in the pause menu counted as a vote. Now a key that confirms something in a menu means nothing to the fight until it is let go; before, it also made you jump or attack.
- **Checked:** for all eleven fighters, that the match after a skip is the same as after watching, down to the last number; two players through the real server, one voting after the other; one player against three CPUs, in high and low detail; a pretended gamepad in Training; no jump after a skip, no late picture; the last pictures of all eleven cutscenes; the Controls screen. 539 tests, the build, balance (worst pairing 64 to 36, as before), and the soak test, which now votes too: 41 of 47 cutscenes skipped over a bad connection, no desync.
- **Not checked:** how the music sounds when it is cut off, a real gamepad, and three or four people voting online (only in tests).

### 2026-12-25: Ace's cutscene, drawn from scratch (live since 2026-12-25, `bba142e`)

- **Asked:** "Start on cutscenes, beginning with ace", and "You can also look at arsen and sen, they have good quality cutscenes."
- **Why the old one was weak:** 12.6 seconds of beats of 0.2 s, fire in front of almost every picture, the model from the fights, a victim who did nothing, no idea and no quiet moment. Sen's and Arsen's have one place, one idea, close-ups between the wide shots, a victim who acts, and an aftermath.
- **Done:** a new story in a new place, 25.1 seconds long, 18 shots. A boxing ring on a rock above the clouds, at night. Ace catches a spark in his fist, and the four posts of the ring catch fire. He boxes one round and is much better; his fist leaves glowing prints on them. Then he drops his hands to show off, and gets a punch in the face. He lies on his back on the big bird that is painted on the ring floor, the fires go out one after the other, and the other one celebrates. One spark is left at the end of his headband. It falls on the paint, and the painted wings catch fire under him: that is where his wings come from. While they are still cheering, it gets light behind them. An uppercut through the clouds into the day; he spreads his wings in front of the sun, closes his hand around it, and it is dark. He dives back with it. From far away one sees a star fall on the ring, and a circle of fire turns the night into morning. He walks away, opens his hand and blows out the last spark, which burns the hole through which the fight comes back.
  - His face has eyes with a flame in them, thick brows, a grin on one side. His headband burns at the ends for as long as he does. Opponents are afraid, attack, are glad, and stop being glad.
  - The music is new too: four notes that are his. They go out with the fires, come back with the wings, and are in major in the morning.
- **Not changed:** what the ultimate does, how strong it is, and the moment it catches somebody.
- **Checked:** every shot as pictures, parts of it against each of the ten others, all of it in low detail, the beginning with `--calm`; the ultimate in the running game, 199 pictures per second, one late picture at the hit, which the live page has too; Ace against Jun online without a desync; 523 tests, the build, balance (worst pairing 64 to 36) and the soak test. Flashing: 50 % as before, all of it in the curtain of fire before the cutscene; the cutscene alone has 16 %, like Sen's. With less motion 33 %, before 39 %. The new score is about as loud as Brick's and Sen's, by calculation.
- **Not checked:** how it sounds, and whether the owner likes the story, which is our own.

### 2026-12-25: A new session gets ready

- **Asked:** "Set yourself up".
- **Done:** went through part 2 of [SETUP.md](SETUP.md) on the owner's PC. Nothing was missing, so nothing was installed. No change to the game.
- **Checked:** 523 tests, the build, KJ's ultimate twice (198 pictures per second; one or two late ones of 58 to 98 ms, each time at another moment, besides the one at the start), Sen against Jun online on the local page without a desync, the main menu; the live page and the server answer; pushing works. The old branch `claude/compassionate-ride-pokglz` holds nothing that isn't in `main`.
- **Set by the owner afterwards:** ponytail on `lite` again ("/ponytail lite"), and then for every new session too ("/ponytail default lite"; checked, it is saved), as [SETUP.md](SETUP.md#installed-on-the-pc-itself) says.
- **Not checked:** sound. Balance and soak test were not run, because no code was touched.

### 2026-12-24: The victory screens and the water between the menus are live

- **Asked:** "Put it live".
- **Done:** `next` merged into `main` (`b5bdc67`), page deployed, `next` deleted.
- **Checked on the public page:** Sen against Ace online to the end, with the same victory for both, one skipping while the other watches, and both back in the lobby; Shinji against Comet online without a desync; Settings and Fighters, there and back, in slow motion. No errors.

### 2026-12-24: A victory screen for everybody, and menus that change under water (live since 2026-12-24, `b5bdc67`)

- **Asked:** after every match the winner should get a "Finish" or victory screen that everybody sees, unique to the fighter, inspired by *Persona 5 Royal* and *Persona 3 Reload* after an All-Out Attack. And the menus should change from one section to the next as cool as in those two games. Four videos; they are in [DESIGN.md](DESIGN.md#videos-the-owner-sent).
- **Done:**
  - **Victory screen, 4.2 seconds:** the winner's color cuts across the last picture of the fight. On a flat stage of their own, with the losers on the ground as black shapes, they do one thing only they would do: Ace blows out his fist, Brick puts his fist into his palm and the ground jumps, Zip's eight shadows come home, Volt lifts one finger and the sky answers, Comet catches a star, Twine makes the losers bow with him, KJ cracks his neck, Jun sends his pack away and draws, Shinji stands there before the others know they've lost, Arsen looks for the right weapon, Sen shakes the blade dry and breathes out. Then a dark moment, and a poster slams in: a new large picture of them, a line of their own, who won, and the losers thrown through the ink. Then the results as before. Anything pressed once the poster is up moves on; everybody skips for themselves. A draw has none.
  - **Menus:** water in the color of the sign you pressed spreads from that sign, its name stays on it, and your fighter (the one picked last) dives through; then it opens like a hole onto the next screen. Back: the water comes up from below and drains, and they jump out. Character select, Fighters and the way from the poster to the results: a breaker from left to right, and they ride it on a surfboard (after a match it's the winner). Pause: a splash from above; "Resume" is instant. About half a second each. The next screen can be used at once, so nobody has to wait. With reduced motion there is none of it. The stripes that did this before are gone.
  - **Sound:** a fanfare for each of the eleven in the key of their ultimate, with the noises of what they do, and a splash for the menus.
- **Checked:** 523 tests (two new ones: nobody lacks a pose, a poster or a fanfare; the water knows its way), the build. An online match through the local server to the end: both saw the same victory at the same moment, one skipped it while the other kept watching, both got back to the lobby, no errors. All eleven at several moments, with one to three losers, a long name, in normal, small, wide and upright windows. Skipping with Escape and Enter, hurried clicking through menus, `--calm`. No late picture during a victory in high detail, and in low detail one of 60 ms; at most two flashes in a second. On the way we found that Enter and the gamepad's button did nothing on the victory screen; repaired.
- **Also:** one server test failed one time in eleven, because its list of fighters stopped at Arsen and the server's random pick can be Sen. It reads the game's own list now.
- **Not checked:** all of the sound (we can't hear), a real gamepad, three or four people online. The rules of the game weren't touched, so no balance or soak run.

### 2026-12-24: The combo counter's place, repaired and live

- **Asked:** "Put it live", about the repair of the overlap found during the last release.
- **Done:** `next` merged into `main` (`b214687`), page deployed, `next` deleted.
- **Checked on the public page:** five hits with the ultimate ready, and the word under the count is clear of the hints; Sen against Arsen online without a desync.

### 2026-12-24: Sen, the flowing weapon changes and the combo counter are live

- **Asked:** "Put it live".
- **Done:** `next` merged into `main` (`ef7c62e`), page and server deployed, `next` deleted.
- **Checked before:** 521 tests, the build, 400 fights per pairing (worst 64 to 36), five minutes per fighter over a bad connection without a desync, Sen against Arsen online on the local page. One test ran out of time while the balance check ran next to it, and passed three times by itself.
- **Checked on the public page:** Sen against Arsen online without a desync (the old server would have refused Sen), both ultimates (one late picture of 71 ms at the start of Sen's), and the combo counter with real hits in all three settings.
- **Found:** with an ultimate ready or a weapon in hand, the hints J, W+J, S+J cover the word under the combo count ("Nasty"). Repaired and live since `b214687`, see above: the counter stands 516 units above the bottom now, clear of five moves and the hints, and several combos at once stand next to each other. Looked at with five moves, with three combos, and with "12 hits, Merciless" in a narrow window; tests and build pass.

### 2026-12-24: Arsen changes weapons fluidly, combo counter at the side (live since 2026-12-24, `ef7c62e`)

- **Asked:** in the Weapon Master's ultimate the switch between weapons is sudden and has no transition; it should be fluid. The combo meter should be at the side of the screen, with a setting for side, as before, or none; side is the default.
- **Done:**
  - **Ultimate:** the cards that showed each weapon by itself are gone. All seven changes are one movement without a cut: he pulls the longsword out of the snow; plants it, swings around it and comes up with the daggers; throws them in a somersault and catches the chain sticks; throws those and flips onto the motorbike as it rolls in; kicks off it in front of the moon and catches the long gun as he falls; vaults over the gun and takes the scythe out of the air; throws it over his shoulder, catches the katana and kneels; and lands on the handle of the greatsword that crashes down. Used weapons stay standing in the field. Names are still shown. The blows are where they were, so the sound still fits.
  - **Combo counter:** at the left edge, over your moves, a quarter bigger than before because it is farther from the fight. It slides in and out. If several combos run at once, each has a place of its own. "Combo counter" in Settings: Side, Over them, Off.
- **Checked:** 521 tests, the build, all changes picture by picture against Ace, and in larger steps against Brick, Twine and Sen, in low detail and with `--calm`; no picture late in the ultimate; flashing 28 % (was 33 %). The counter in training, with three combos at once, in a small window and in low detail, all three choices in the settings and that they are kept.
- **Not checked:** how the changes feel with the sound (we can't hear), and the counter in a real fight between people. The rules of the game weren't touched, so no balance or soak run.

### 2026-12-24: The rest of Sen (live since 2026-12-24, `ef7c62e`)

- **Asked:** "Build the rest", after his ultimate. No comment on the ultimate itself, so it stayed as it was.
- **Done:** everything that was still KJ's is his own now.
  - **Moves:** Pommel, Scabbard, Only Now and Click (J, J, J, J); Upstream (W+J), Ankle Deep (S+J), In Passing (out of a dash), Eddy (in the air), Drop (down from the air); Wellspring (1: the water under him carries both up, and nobody can touch him as it starts), Not There (2: whoever you hit was water), Reflection (3: a grab; he cuts the picture in the pool, and the one above it bleeds), Horizon (4: one line through the whole picture, and everything above it slips).
  - **Mechanic:** he stands still for two thirds of a second and holds his breath, seen as water under his feet. The next hit counts as a counter ("Exhale"). His mark, Ripples, gives a third of it back each.
  - **Pictures:** the sword is only out while he cuts. The pools really mirror what stands over them. His finisher has an impact frame of its own.
  - **Sounds:** water, and wood that a blade slides into; ten new ones.
  - **Around him:** portrait with a thumb on the sword, his lake behind it, room for eleven on the character select (Random is as wide as the others now) and on the Fighters page. The Fighters page also shows the damage of moves with different hits correctly now ("4.2 + 2 × 1.2 + 3.6"), and the main menu no longer says "all nine".
- **Balance:** he wins 51 % of all fights; worst pairing in the game 64 to 36, his own 62 to 38 (against Brick). On the way he beat Volt 69 to 31, because his finisher hit as hard at its far end as up close; it is hardest up close now.
- **Checked:** 519 tests, the build, 400 fights per pairing, five minutes per fighter over a bad connection without a desync, Sen against Jun online on the local page without a desync, the ultimate again, every move in pictures (some facing left, against several opponents), all three weapons in his hands, the finisher with `--calm`, flashing (finisher 19 %, as much as Arsen's), 200 pictures per second with a full breath, also in low detail; standing and the finisher on all seven maps in low detail, facing left.
- **Not checked:** how anything sounds; how he feels to play for a person.

### 2026-12-24: Sen's ultimate, One Breath (live since 2026-12-24, `ef7c62e`)

- **Asked:** "Just his ultimate first", after One, Hyun's swordsman, had been suggested as the next fighter.
- **Done:** the whole ultimate of a new fighter, 21 seconds of film plus the hit on the stage. The idea: it is all one held breath. He breathes in, they try everything, he answers with one cut, nobody notices, and only when the sword clicks back into its sheath does it open. Then he breathes out.
  - **On the stage:** eyes closed, hand to the grip, one flat cut from where he stands (reach 338, no dash). He sheathes it and turns his back, they go down on one knee, and water rises from the bottom of the screen: the reflection in it already is the lake of the film.
  - **The film:** a mountain lake at dawn that mirrors everybody. The truth shows in the mirror first: the one standing on the water is whole, their reflection slides apart.
  - **Sound:** eleven of his own (breath, drops, steps in water, sheath, click) and a score of plucked strings that gets quieter before the cut instead of louder.
- **Our choices, for the owner to judge:** the name Sen, "The held breath", "One Breath", the look (almost black, mint edge, half closed green eyes, a long black sword with a green edge, a pale ribbon), and that it always knocks out, like the ultimates of the other four.
- **Checked:** 513 tests, the build (he isn't in it), 400 fights per pairing (worst 64 to 36), five minutes per fighter over a bad connection, Arsen against KJ online without a desync, the ultimate in the real game (200 pictures per second, none late), against all ten opponents, facing both ways, from close and from as far as it reaches, in low detail and with `--calm`, flashing (20 %, the least of all).
- **Not checked:** how it sounds; only loudness and timing were measured. One test failed once while balance, soak and a match ran at the same time; alone, all pass, twice.

### 2026-12-24: How sure we are about a new fighter

- **Asked:** "are you confident that you would be able to pull this off to the standards of kJ JUN AND SHINJI AND ARSEN?"
- **Answered:** not equally for all. Surest with One, because his footage is a whole stick figure fight of that quality; he is suggested first now, instead of Blot. The reasons for all nine are in [DESIGN.md](DESIGN.md#ideas-for-new-fighters). No change to the game.
- **Corrected:** a good clip for Swap exists. It had been taken for a loop, because the script that makes the grids showed pictures from the start of the video; see [WORKFLOW.md](WORKFLOW.md#studying-a-video).
- **Not checked:** the time fighter's video (same trouble), and sound.

### 2026-12-24: Six more ideas for fighters

- **Asked:** "Give suggestions for new characters. Take inspiration (basically copy) of existing characters on youtube and different media".
- **Done:** six ideas, each with a video, the seconds that matter, what would be new in the game and what to watch out for: Blot (portals), Toll (reaper), Lucky (gambler), Swap (wrestler who changes places), Slugger (batter) and Tipsy (drunken master). They are in [DESIGN.md](DESIGN.md#ideas-for-new-fighters), next to the three from before. Nothing was built.
- **Not checked:** the videos were seen as 25 still pictures each, without sound.

### 2026-12-24: A new session gets ready

- **Asked:** "set yourself up".
- **Done:** went through part 2 of [SETUP.md](SETUP.md) on the owner's PC. Everything was there already, so nothing was installed. No change to the game.
- **Corrected in [SETUP.md](SETUP.md):** there are 21 plugins now, not 18; how to watch a deploy without the GitHub CLI, which this PC doesn't have; and that ponytail comes back on with every new session.
- **Decided by the owner afterwards:** ponytail runs on `lite` ("/ponytail lite"), not off.
- **Checked:** 479 tests, the build, KJ's ultimate (199 pictures per second), Arsen against Jun online on the local page without a desync, the main menu; the live page and the server answer; pushing works.
- **Not checked:** sound. Balance and soak test were not run, because no code was touched.

### 2026-12-24: "Put it live": Arsen

- **Done:** `next` merged into `main` (`26b51e4`) and deleted. The page was new after one minute, the server within two.
- **Checked on the public page:** his ultimate from the first hit to the katana in pictures, at 200 pictures per second with none late; both recordings are there; an online match, Arsen against Twine, without a desync. That match also shows that the server is new: the old one refuses a fighter it doesn't know.
- **Not checked:** how he sounds and how he feels to play.

### 2026-12-24: Arsen, the Weapon Master (live since the same day)

- **Asked:** "start with weapon master. Remember to make it extremely high erffort", "make sure there is a emphasis on the different weapons. I want to be able to see that hes actually using different weapons. Especially during the ultimate, as most of the ultimates have been too quick to be able to see whats happening", "take huge inspiration (pretty much copy) and then also use the sound effects". The owner sent the whole of *Weapon Master 5* by YeonAnims.
- **Done:**
  - **A tenth fighter:** a white stickman with a red scarf, whose eyes take the color of what he holds. Thirteen weapons, another one for every move: katana, two daggers, trident and scythe in the string; claws upward, a half-moon shield low, a motorbike out of a dash, two pistols in the air, a black longsword down; fire staff, chain sticks, long gun and greatsword on 1 to 4.
  - **Left Behind:** every weapon that hits you stays in the air around you, up to three, his plain attacks included. The greatsword drives them all home.
  - **Choose Your Weapon,** his ultimate: weapons rain down, he hurls the trident, and then a film of 27 s in a field of snow full of weapons. Seven of them come one after the other, each shown up close with its name, used and left standing, and then the greatsword. It knocks out at any percentage.
  - **Sound:** his film plays nine pieces of the clip put together, his attacks 21 short ones with our own sounds quietly under them. A script cuts them; see [WORKFLOW.md](WORKFLOW.md#cutting-a-recording).
  - **Menus:** the character select has two rows of six, and his buttons show the weapon of each move.
  - **For everybody:** the first "KO!" of a fight no longer holds up the picture for a tenth of a second.
- **Found on the way:** the last picture of his film covered the whole hit before it, so nobody would have seen the weapons rain down; repaired, and a test checks it for all ten. His staff vanished in its own fire, his chain sticks under pink coils, and the longsword was too thin for a dark map; all three are drawn bigger and in front now.
- **Checked:** 479 tests, the build, 400 fights per pairing (he wins 50 %; worst pairing of all 64 to 36), five minutes per fighter over a bad connection, online matches against Twine and Jun without a desync, every move in film strips, also facing left and in the air, the film against eight opponents, in low detail and with `--calm`, the ultimate in the real game (199 pictures per second, none late), flashing (finisher 20 %, ultimate 33 %), the menus in three window sizes.
- **Not checked:** how anything sounds, above all the seams between the nine pieces and how loud the attacks are; how he feels to play for a person; a real gamepad, Firefox.

### 2026-12-24: Ideas for new fighters

- **Asked:** "Can you name a few examples of characters we could add?", and then: "the characters neeed videos to take inspiration from when you make them".
- **Done:** looked at eleven videos on YouTube and suggested four fighters with links and times: Weapon Master (suggested first), a time fighter, King and One. They are in [DESIGN.md](DESIGN.md#ideas-for-new-fighters), with what was left out and why. Nothing was built.
- **Not checked:** the videos were seen as grids of still pictures, without sound. Before building, the chosen one has to be studied frame by frame.
- **Found:** the browser sometimes hides a whole screenshot of a video page. What helps is in [WORKFLOW.md](WORKFLOW.md#studying-a-video).

### 2026-12-24: "Put it live": the tropical look and Jun

- **Done:** `next` merged into `main` (`0da9a3c`) and deleted. The page was new after 39 seconds, the server within five minutes (first looked at after four and a half).
- **Checked on the public page:** main menu, Settings, character select and a training fight on the Lagoon, without an error; about 200 pictures per second in the menu and in the fight; Jun's whole ultimate at 200, without a hitch; his recording and the surf really start; a new room starts on the Lagoon, which only the new server does; an online match, Jun against Twine, without a desync.
- **Found:** a script outside the browser can't ask the live server anything, because it only lets the game's own page in. See the traps in [WORKFLOW.md](WORKFLOW.md#traps).

### 2026-12-24: The tropical look and the Lagoon (live since the same day)

- **Asked:** "make the game have a more tropical vibe, menus should look nice vibrant and main menu should be sunny and beautiful, also add like a nice beachside or sunny day map or something."
- **Done:**
  - **A seventh map, Lagoon,** now the default and the place of the endless fight behind the main menu: a rock with a sandy top in a turquoise bay, a volcano with steam, limestone pillars, huts on stilts, sailing boats, palms, a beach with parasols. Dolphins jump and macaws cross; after a knockout all of them do. You can stand on the roof of the beach bar and on both floors of the lookout.
  - **Main menu:** painted wooden signs on a bamboo rack, Play online on a surfboard, and a painted title with a stick man who kicks the C.
  - **Every other menu** belongs to the same beach: wooden boards, paper cards, shells as switches, leaves and flowers in the corners. The purple-black, the steel and the neon are gone from the menus; Downpour keeps its neon.
  - **Sound:** quiet surf on the Lagoon and in the main menu, a little louder than the rain on Downpour at its peaks and softer on average; menu sounds like a wooden xylophone. The volume is now called "Sea, rain and thunder".
- **Found on the way:** the balance check failed with Brick against Volt at 34 to 66. Over 3,500 fights it is 38 to 62, and the Lagoon is Brick's best map (47 %), so that was luck. The check now lets such a pairing fight 1,600 more and counts all of them.
- **Checked:** every menu in pictures, also in a tall, narrow window; the main menu with the keyboard alone; the map from eight places, in high and low detail; an online match on the Lagoon without a desync; 442 tests, the build, the soak test, the balance. Drawing the Lagoon takes about as long as Undertow, in both levels of detail.
- **Not checked:** how anything sounds, a real gamepad, Firefox.

### 2026-12-24: The sound of Jun's clip (live since the same day)

- **Asked:** the owner sent the piece from 9:25 to 9:45, for the sound of Jun's ultimate.
- **Done:** his cutscene plays it (`client/src/audio/jun.mp3`) from second 0.2 to the end. It is the clip's whole sound, so its effects and voice replace ours. Ours stay for the hit before it, the first two tenths, which the file doesn't have, and the tear at the end, under which the clip fades out. Until the file has loaded, our score plays.
- **Found on the way:** the file starts 0.2 s later than YouTube's clock had said. All 21 cuts are off by the same amount, to within one picture of the clip, so the scene itself is right.
- **Checked:** in the real game it starts at second 0.2 and runs to 19.9 in one piece; the browser plays it in step with the clip to the millisecond; as loud as Shinji's; no jump in loudness at either end; an online match against Twine without a desync; 441 tests and the build.
- **Not checked:** how it sounds, above all the start and the end.

### 2026-12-24: Jun's ultimate from scratch (live since the same day)

- **Asked:** "do the same with jun: 9:25 to 9:45" of [Combat gods II (UNCENSORED)](https://www.youtube.com/watch?v=axyvgpBNkpg). The same as for Shinji: follow the clip closely, draw everything from scratch, and use its sound.
- **Done:**
  - **The scene:** 22 shots on the clip's own clock, 19.9 s instead of 17.2. The fight for each other's hands, the throw, the elbow in the neck and the X-ray, "NO MORE GAMES." with a mouth that says it, the shock in the ground, the second exchange, the glowing punch, four fingers across the face, the pressure points up close, ten beats of red and black, the cross of claws, both palms, the circle of characters, the ribs, the frozen moment, and 狼牙拳击 in four colors.
  - **Hands:** new figures with fingers that hold, block, claw and press, and arms that really cross. Jun has a face of his own that talks, snarls and lights up. All nine opponents get scared and hit.
  - **Score:** synthesized, cut to the new shots, as loud as the others.
  - Against another Jun, the one who gets hit is pale, so you can tell them apart.
- **The clip's sound was not in yet:** YouTube allows no downloads, so the owner was asked for the file. (Settled since, see the entry above.)
- **Problems found and repaired on the way:** Jun looked at the floor in every lunge, because the head leans with the trunk; the first glowing arm held up a picture for 60 ms; the X-ray of the ribs flashed on 53 % of the picture.
- **Checked:** 441 tests, the build, balance (worst pairing 64 to 37), five minutes per fighter over a bad connection, an online match against Twine (no desync), the ultimate in the real game (199 pictures per second, none late), all nine opponents, low detail, `--calm`, flashing (31 %, was 38 %). Shinji's scene shares its ground with Jun's now and is the same as before, pixel for pixel.
- **Not checked:** the score and all other sound by ear, a real gamepad, two real PCs, Firefox.

### 2026-12-24: "Put it live"

- **Done:** `next` merged into `main` (`f2e7efe`) and deleted. The page was new after about a minute.
- **Checked on the live page:** Shinji's ultimate from the hit to the end, picture by picture; the recording starts with the first picture and runs its full length; an online match against Zip without a desync; the server answers.
- **Not checked:** all sound by ear, a real gamepad, two real PCs, Firefox.
- **For the next check of sound on the live page:** the game's own objects (`app`) only exist in the local version. A script for `--live` has to go through the menus, like `scripts/play/ultimate.js`.

### 2026-12-24: "Use the clip's music" (live since the same day)

- **Asked:** the clip's music in Shinji's ultimate, after being told that anyone could then download it. The owner then sent the piece from 4:55 to 5:23.
- **Done:** his cutscene plays it (`client/src/audio/shinji.mp3`) from the first picture to second 17, where the clip part ends and our own ending begins. It is the clip's whole sound, so its effects and voices replace ours for that time. The hit before it and "TOO LATE." keep their synthesized sounds. Until the file has loaded, our score plays.
- **Found on the way:** the start was 0.12 s off from what YouTube's clock had said. How it was found and cut is in [WORKFLOW.md](WORKFLOW.md#cutting-a-recording).
- **Checked:** the clip's cuts fall on ours within 0.04 s, except two shots of ours that have no cut there; in the real game it starts with the first picture; as loud as KJ's to within half a decibel; KJ's own recording still plays; 441 tests and the build.
- **Not checked:** how it sounds, above all the change to our own ending at second 17.

### 2026-12-24: Shinji's ultimate from scratch, and new blood (live since the same day)

- **Asked:** blood like in a clip the owner sent (9:02 to 9:12); Shinji's ultimate reworked "similar to how KJ's was animated", closely after the clip it comes from (5:05 to 5:22), "actually drawn from scratch and stuff, not just basic models"; and the music of that clip. The owner's reason: all cutscenes but KJ's show the fighters' everyday model, which gives "very mild animations".
- **Done:**
  - **Shinji's ultimate:** 29 new shots on the clip's own clock (second 0 is 5:04.5 there). He gets up from his knees and wipes his mouth, "I'VE HAD ENOUGH!", blows out of nowhere, everything they throw goes through him, the counter, a flurry with a big character for each blow, the scream, one fist, the X-ray, the long flight. The end is ours: "TOO LATE.", and all his blows arrive at once. Nothing in it uses the model from the fights: 65 poses of its own, faces that talk, scream and squint, and a face for each of the nine opponents that is scared and gets hit.
  - **Blood:** a mist, loops that swing out and tear, fine drops, speckled pools. As much as before.
  - **Score:** synthesized again, cut to the new shots; as loud as the old one.
- **The clip's music is not in.** The owner has permission and said it wouldn't be public, but repo and page are, and even a push to `next` publishes a file. Nothing was downloaded. (Settled since, see the entry above.)
- **Problems found and repaired on the way:** blood in front of the opponent hid how they took a hit; one gradient with five colors held up a picture for 140 ms.
- **Checked:** 440 tests, the build, an online match (no desync), the ultimate in the real game, all nine opponents, low detail, `--calm`, the time each picture takes (4 to 9 ms, like KJ's), flashing (55 %, was 66 %). The rules of the fight weren't touched, so no balance or soak run.
- **Not checked:** the score and all other sound by ear, a real gamepad, two real PCs, Firefox.

### 2026-12-23: What to do about the things that can't be checked

- **Asked:** what the owner should do about sound, feel, a real gamepad, two PCs and Firefox, which every report lists as not checked.
- **Answered:** nothing has to be done. One match online with a friend covers sound, feel and two PCs; a gamepad and Firefox only matter if somebody uses them. No change to the game.

### 2026-12-23: "Put it live": the rework and EZ Mode

- **Asked:** "Put it live".
- **Done:** 23 commits from `next` went to `main`, up to `7c646de`. Page and server came up by themselves.
- **Checked on the public page:** an online match in EZ Mode (needs the new server; a guest can't change the setting) and a normal one, both without a desync or an error; Brick's ultimate at 197 pictures per second; Settings and Sound; a training fight in EZ Mode.
- **Found:** a key that goes down and up again within one slow picture is never seen by the game. It happened with the 2 of an EZ combo, while the first fireball was being drawn for 49 ms. The rules are fine: the same keys at the same pace give the same combo as in the old version. It was like that before, too. **Repaired (live since 2026-12-24):** `InputReader` remembers each tap until the fight has looked at it once, for at most a quarter of a second. Four new tests; with taps that are over at once, all four moves of an EZ combo come out for Ace, Brick, Zip, Jun, KJ and Shinji, where the live page does nothing at all.
- **Not checked:** sound, how it feels to a person, a real gamepad, two real PCs, Firefox.

### 2026-12-23: EZ Mode, and back to a cartoon (live)

- **Asked:** an EZ Mode where you can just press 1 2 3 4 as before, with the new attacks kept, that only the host can turn on, in rooms and in training; a setting for how many breakouts there are; settings screens that match a theme; cooler blood; a more cartoonish look with stickmen like KJ instead of the new bodies.
- **Done:**
  - **EZ Mode:** every hit goes into every move, the combos of the old version work again, and there is no parry, clash, counter or slip. In rooms, against the CPU and in training. A tag shows it in the fight; pause menu and Fighters screen list its combos.
  - **Breakouts:** from none to five, two normally, none in EZ Mode unless the host raises it. The bar under the name has that many parts.
  - **Stickmen:** round heads, limbs like tubes, balls for fists and feet, thick ink, one thing to wear each. The same bodies in menus, portraits, cutscenes and the pile of losers behind the main menu.
  - **Cartoon worlds:** all six maps, fire, smoke, explosions and stone are drawn in flat tones with outlines. Scenery has lines in its own colors, so the fighters stand out.
  - **Blood:** thick glossy drops that run together into pools, hang over the edge in drips, and leave footprints when somebody runs through.
  - **Settings:** Settings, Sound, Controls, Play online and Connecting are lit signs on the main menu's scaffold, with lamps, glowing volume bars and key caps. The rules of a match and the training panel are boxes in the same style.
- **Problems found and repaired on the way:** the EZ combos ran off the bottom of the Fighters screen, long ones off the side of the pause menu; the hint of the main menu ran past the scaffold; black lines on the bright maps made finishers flicker about twice as much, colored ones took back a part of it; the wall of fire that leads into Ace's cutscene is calmer.
- **Checked:** all 436 tests, the build, balance at 400 fights per pairing (worst 64 to 37), the soak test, two online matches (one in EZ Mode, set by the host; a guest can't), the EZ combos against the old version's, steady pictures with four fighters in high and low detail, all nine cutscenes as sheets, all maps in both details, everybody's portraits, all menus, the settings with keyboard only, in three window sizes and with `--calm`.
- **Not checked:** how EZ Mode and any of it feels to a person, sound (none was changed), a real gamepad, two real PCs, Firefox.

### 2026-12-23: the big rework (live)

- **Asked:** idle poses and walks that are alive and unlike each other; realistic fire for Ace; Brick's cutscene, and the early fighters in general, up to the standard of KJ, Jun and Shinji, with a note about that standard; sounds that aren't the same at different pitches; fighting with skill and variety instead of one combo for everybody; a new main menu, a better character select; new weapons; better portraits; Jun's dagger visible; look for problems and fix them.
- **Done:**
  - **Fighting:** every fighter has routes of their own and three new listed combos. Four new plain attacks each (low, out of a dash, in the air, dive). Parry, clash, counter hits, guts, breaking out of a combo, slipping a finisher, holding 4 to delay it, shaking off a grab, steering while flying. The CPU uses all of it.
  - **Display:** what can follow a hit lights up, a guts bar, and the key for the way out under your feet.
  - **Bodies:** idle, fidgets, walk, run, jump, landing, guard and victory pose for each fighter, with props and footprints. Shinji's walk at the end of his cutscene is new.
  - **Looks:** new models and outfits for the early six, and new portraits with a place of their own behind each. Jun carries his dagger in a sheath and draws it.
  - **Fire:** simulated flames, blasts and smoke. Every fighter's blows leave something else in the air.
  - **Cutscenes:** Brick, Ace, Zip, Volt, Comet and Twine have new ones, 12 to 19 seconds long.
  - **Sound:** every fighter but KJ, whose sounds the owner likes, got new ones, each made of a material of their own; new ones for powers, weapons, steps, the new fight events and the menus.
  - **Weapons:** painted sword, two-handed war hammer and revolver, with swings, trails, tracers, sounds, and crates on parachutes.
  - **Menus:** the main menu is a scaffold of neon signs across from the roof with the endless fight. A Fighters screen performs every move and combo. Character select has the fighters' worlds behind it and slabs their heads stick out of. A pause menu with your combos.
- **Problems found and repaired on the way:** dash attacks ran through anybody who stood close; the balance had two pairings past the limit (the worst is 64 to 36 now); the move list showed the default keys even if you had changed them; the text on the results screen was dimmed; the training panel covered a part of every cutscene.
- **Checked:** all 355 tests, the build, balance at 400 fights per pairing, the soak test, Jun against Brick online (no desync), steady pictures with four fighters in high and low detail, every attack mirrored left and right, all menus in three window sizes, and `--calm`.
- **Not checked:** all sound by ear, how the new fighting feels to a person, a real gamepad, two real PCs, Firefox. In low detail only three cutscenes and a finisher were looked at.

### 2026-12-23: live (`e99d946`)

- **Asked:** "Put it live", for the four changes below.
- **Checked on the live page:** it is the new version; Jun against Twine online, in sync, no errors; KJ's finisher at normal speed; the first 14 seconds of Volt's ultimate. The other fighters were only checked before the update.
- **Not checked:** sound, and a real match against a person.

### 2026-12-23: hits you can see and feel (`ac03e0f` to `e99d946`)

- **Asked:** make the four changes that came out of the animation guide.
- **Done, only pictures, no rules of the fight:**
  - **Finishers:** flare, ink and explosion lie behind the fighters and burn out sooner, so both can be seen from the blow to the flight.
  - **Reactions:** whoever is hit bends away from the blow, in five ways, worst pose first, and straightens up at the end.
  - **Impact frames:** the scenery darkens for 8 frames before a finisher lands. Then three drawings of three frames instead of two of two, in three compositions. The victim has the attacker's color, so the two don't melt together.
  - **Flashing:** drawings are held longer and sorted by brightness, neighboring shots match, flames, speed lines and shake are calmer. Numbers in [ANIMATION.md](ANIMATION.md#flashing-the-limit).
- **Also:** `strip` and `flashes` moved to `scripts/play/`; `npm run play` knows `--calm`.
- **Checked:** all 304 tests (4 new), the build, Jun against Twine online (no desync), film strips of all nine finishers, facing left and low detail with Brick and Shinji, and the changed parts of all ultimates except KJ's. Pictures come as evenly as in the old version; the short stutter at the first finisher after opening the page was there before.
- **Not checked:** how it feels in a real match against a person, sound (none was changed, but the impact frames are longer now), and KJ's ultimate by eye beyond its ending; the rest of it was only measured.
- **Not run:** balance and soak test, because `client/src/sim` was not touched.

### 2026-12-23: this PC may push

- **Asked:** nothing new; the owner signed in to GitHub with `git push`.
- **Done:** the animation guide is on GitHub (`fe7adc0`). Pushing works from this PC without the GitHub CLI, which is not installed here. No change to the game.
- **Checked:** the PC and GitHub are at the same commit, and the push of the guide started no deploy.

### 2026-12-23: the animation guide

- **Asked:** set up this PC, watch all eight videos frame by frame in the built-in browser, and write `docs/ANIMATION.md`.
- **Done:** the guide: rules with numbers, a checklist for every new move, what the game does today and eleven things it does badly, and notes on each video. The earlier findings from web searches were checked at their sources; what couldn't be confirmed there is left out. Two new scripts in `docs/play/`: `strip.js` shows every frame of a move side by side, `flashes.js` counts flashes. The other guides link to it, and [WORKFLOW.md](WORKFLOW.md#studying-a-video) now says how to get exact timings out of a video. No change to the game.
- **Found on the way:** on finishers the effects hide both fighters for about ten frames; the first blow of a combo folds the victim toward the attacker; the game flashes more than the web standard allows (see open problems).
- **Checked:** all tests, the build, KJ's ultimate in the invisible Chrome, and film strips of moves of Ace, Brick, KJ, Jun and Shinji.
- **Not checked:** the sound of the videos and of the game. The numbers in the guide that are marked "ours" haven't been tried in the game yet. The flash count is a script of our own, not a medical test.
- **Also:** the setup was tried on a real new PC for the first time. The project folder was still empty, because step 2 of part 1 had been skipped; [SETUP.md](SETUP.md) covers that now.

### 2026-12-23: the animation study is handed over

- **Asked:** study eight videos on impact frames and stick figure animation and write down what they teach. Then, because the cloud session can't open YouTube: get everything ready for a new chat.
- **Done:** only the handover. No change to the game.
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
