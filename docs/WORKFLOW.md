# Testing, looking, and going live

- [Which checks for which change](#which-checks-for-which-change)
- [Looking at the game](#looking-at-the-game)
- [Balance](#balance)
- [Speed](#speed)
- [Sound](#sound)
- [Studying a video](#studying-a-video)
- [Branches](#branches)
- [Putting it live](#putting-it-live)
- [When something is wrong](#when-something-is-wrong)
- [Traps](#traps)

## Which checks for which change

| You changed | Run |
|---|---|
| Anything | `npm test`, `npm run build` |
| `client/src/sim`, a fighter's data | also `npm run balance -w client -- 400` and `npm run soak` |
| `client/src/net`, `shared`, `server` | also `npm run soak` and `npm run play -- online` |
| Something you can see | Look at it: `npm run play -- ultimate <Fighter>`, a script of your own, or the built-in browser |
| Something drawn in every frame | Measure it at 1600 × 900 and 2560 × 1440, normal and low detail |

What the tests cover: the same inputs give the same match, with and without rollbacks, for every fighter; every listed combo at different speeds and online; no endless combos; blocking, grabs, teleports, dashes, marks, weapons, the orb and ultimates; skipping a cutscene; an animation for every move; every sound; the lengths of cutscenes and scores; the server's rooms and message checks.

A new rule of the game gets a test. So does a bug, before you fix it.

## Looking at the game

### In an invisible Chrome

This works whether or not the Claude window is visible, and it uses the real graphics card.

```powershell
npm run play -- ultimate Shinji
npm run play -- ultimate KJ 24 --size=2560,1440
npm run play -- online Jun Twine
npm run play -- online Brick Twine ez
npm run play -- online Sen Ace skip
npm run play -- online Jun Twine Blossom
npm run play -- online --live
```

With `ez` behind the two names, the host turns on EZ Mode, and the script checks that a guest can't. With `skip`, the first one lands the ultimate, one player votes to skip its cutscene, then the other, and the script checks that it takes both (local page only). `--live` plays the public page; otherwise `npm run dev` or both previews must be running. Pictures go to `shots/` (not in git). Look at them with the Read tool.

Write your own script for anything else, in `scripts/play/` if it is worth keeping, or anywhere on the disk by giving its path. It runs in the page as the body of an async function, with these helpers: `args`, `wait(ms)`, `await shot('name')`, `await button('text on it')`, `key('KeyD', true)`, `await press('KeyJ', 60)`. What it returns is printed. On the local page you also have `window.app`:

```js
// Volt's 3 in Training, at three moments.
app.startTraining(3, 0, 3); // Volt, against Ace, on Downpour; the maps are numbered as in STAGE_IDS
await wait(5200);           // versus screen and countdown
key('Digit3', true); await wait(60); key('Digit3', false);
for (const n of [1, 2, 3]) { await wait(120); await shot(`volt3-${n}`); }
return app.match.state.fighters.map((f) => Math.round(f.percent));
```

### Frame by frame

A move is over in a third of a second, so pictures taken by the clock miss the important moments. This makes a film strip of 24 frames on one picture, and stops the game between them, so nothing is skipped:

```powershell
npm run play -- strip Jun 4 10 1 100
```

The numbers are: fighter, key (`1` to `4`, `J`, or `5` for the ultimate; also `W+J`, `S+J`, `rush` for J out of a dash, `air` and `dive` for J and S+J in the air, `JJJJ` for the whole string and `JJJJ4` for the string and the finisher), first frame, every how many frames, percent of the other fighter. Two more are optional: how much of the stage to show (300 is close, 420 normal, 1100 shows a whole flight) and the distance between the two (50; below 0 the other one stands on the left, which is how you see a move facing left). Use it before and after every change to a move.

`npm run play -- flashes 4` counts how much of the picture flashes more than three times in a second, for the finishers; `5` for the ultimates (25 s, and the number is for the whole ultimate with its way into the cutscene), `none` for a run without any move. Why that matters is in [ANIMATION.md](ANIMATION.md#flashing-the-limit).

A whole cutscene on one page, at even distances: fighter, from second, to second, how many pictures, columns, against whom, and `low` for low detail. The best way to judge a scene, and to find what flashes:

```powershell
npm run play -- scene Brick 0 18 24 6 Jun
```

More pictures than fit into the window are cut off. For 32 of them in four columns add `--size=1600,1560`.

`npm run play -- win ace,jun 40,90,200 3` shows victory screens at these frames without playing a match (then: how many lose, and the window's size, for example `3 700,1000`).

**Changes between menus** last half a second. To see them, wrap `requestAnimationFrame` and `setTimeout` in your script so that time runs six times slower, press a sign, and take a picture every 0.4 seconds.

`npm run play -- life idle,run ace,jun 150` puts single frames of what somebody does between the hits side by side (idle, run, fidget, jump, guard, cheer, stop, land; add `"" -1` to face left). `npm run play -- faces Ace,Jun angry,hurt` shows portraits in several moods.

All of these need the local page. For one fighter alone, add the name: `flashes 5 Volt`. The number of a map goes last: `flashes 4 all 6` counts on the Lagoon. If it says that the ultimate hit nobody, run it again (it looks at the damage, so it also works for Vesper's, which is over in three seconds).

**A video for the owner**, with sound: stop the clock (`app.advance = () => {}`), then for every frame `app.tick()`, `app.draw()` and hand the canvas to a `VideoEncoder` (`avc1.640028`, `avc: { format: 'annexb' }`). A script's result may be the whole film as base64. Mix the score as described [below](#sound), and let `ffmpeg` put both together. 25 seconds take about half a minute.

`--calm` behind any of these plays like a computer that is set to show less motion. `--url=http://localhost:5199/` plays another copy of the game: to compare with an older version, check it out into a folder of its own with `git worktree add`, link `node_modules` into it, and serve it on another port (`npx vite --port 5199 --strictPort` in its `client`). The same trick lets you try something without disturbing the owner's running game. Remove the link before you remove the folder.

**Don't time the drawing by reading the picture back** (`getImageData` in every frame). Chrome then switches to slow drawing without the graphics card, and everything looks ten times slower than it is. Measure the gaps between `requestAnimationFrame` calls instead.

### In the app's built-in browser

Good for menus and for trying things by hand. Its page **stands still while the Claude window is covered or minimized** (about one frame per second). That looks like a broken game, but isn't. Use the invisible Chrome then, or step by hand: `app.advance(performance.now()); app.draw()`.

### What to look at

- Several moments of a move, not just one: start, hit, end.
- Facing left as well as right. In the air. Next to the edge.
- Every map if it touches the camera or background, and low detail.
- Two different fighters in different colors, so you notice colors that are fixed by mistake.

## Balance

`npm run balance -w client -- 400` lets hard CPUs fight, 400 times per pairing, and prints a table of win rates. It fails if a pairing is worse than 65 to 35. 400 fights can be five points off by luck alone, so a pairing outside the limit fights 1,600 more, and all 2,000 count ("fought on" in the table).

- It passes since 2026-12-23; the worst pairing is 64 to 36. Compare the table before and after your change.
- 100 fights are only good for a first look. 300 were once 5 points off. For a decision, use 400, and 1600 for a pairing close to the limit.
- **A new map changes the table**, because the fights are spread over all of them. Volt against KJ was close to the limit already (36 to 64), and the first layouts of Blossom and Catnap pushed it over (34 to 66). Volt likes wide ground and little to stand on: 49 % on Flatline, 29 % on Undertow. Wider ground and smaller platforms repaired it. To find such a thing, let one pairing fight 900 times on each map (half a minute, one process per map), with the layout changed for a trial.
- It plays without weapons and ultimates, and CPUs don't play like people. Treat it as a rough check.
- To balance, change stats and frame data in the fighter's file. Small steps: one value, 5 to 10 percent.

## Speed

`npm run play -- ultimate <Fighter>` prints frames per second and every frame that came later than 40 ms. Two things to know:

- Taking a picture costs up to 100 ms itself. The moments of the pictures are in their names; ignore late frames there.
- The very first time an effect is drawn, the graphics driver compiles something. That is a short hitch once, not a bug. In the middle of a cutscene it is one, though: look for a gradient with more than three colors, `filter`, or a picture that isn't in `parts`.

`--slow` lists the functions that were running in long frames. On the owner's PC, expect around 175 frames per second at 1600 × 900.

## Sound

You can't hear, so compute. The recipes in `audio/synth.ts` run in Node; compare a sound's peak, its loudest 50 ms and its length with one that is known to be right. A whole score can be mixed the same way: add up `RECIPES[sound]()` at the times in `SCORES[id]`, played at `2 ** (semitones / 12)` and times 0.45, and print the loudness of every half second. The quiet parts of the others are around -30 dB; Sen's first version had some at -40, which nobody would have heard. The tests catch silence, clipping and clicks. Say in your report that the owner has to listen.

## Studying a video

Do this on the owner's PC. A cloud session can't open YouTube unless the owner allows it, and that was never tried.

1. Open the video in the app's built-in browser, turn the sound off and decline optional cookies.
2. With JavaScript in the page, step through the video (`video.currentTime = t`, then wait until `!video.seeking && video.readyState >= 2`), and draw each picture into a canvas laid over the page, 25 or so in a grid. Steps of 1 to 5 seconds first, to find the interesting parts.
3. **For the timing, show only the drawings that differ.** Go through a part at the video's own frame rate, at `t0 + (i + 0.5) / fps`. Shrink each picture to 64 × 36, compare it with the last one you kept, and draw it into the grid only if the average difference is above a threshold (0.4 to 2.5 of 255 for thin stick figures, more for full pictures). Write the time and how many frames it was held next to it. That gives exact numbers, such as "3 drawings, one frame each".
4. Take a screenshot of the grid, and write down what happens when: poses, camera, colors, and how long each thing lasts.
5. Build your own version from the notes. Don't download the video, and don't trace it.

The frame rate is in `ytInitialPlayerResponse.streamingData.adaptiveFormats[].fps`. What is said is in the transcript: open the description, then "Show transcript". Some videos have none.

What goes wrong on YouTube:

- At the end it jumps to the next video. Set `video.loop = true` and keep it paused.
- After a long jump an advertisement can start (`.ad-showing`). Let it play, then draw the grid again.
- The first grid after opening a page is often empty, because the video has no size yet. Do it again.
- A screenshot can come out all grey: the browser hides it when it can't see what is under your grid. Show the Browser pane, load the page again, and lay the grid only over the player (`#movie_player`, `position: absolute`), not over the whole window.
- YouTube's list of search results can't be read with JavaScript. `find` with `watch?v=` gives titles, lengths and links; ` minute` gives a shorter list. The normal web search doesn't find videos.
- Jumping takes up to 1.5 s per picture in high quality. `movie_player.setPlaybackQualityRange('small', 'medium')` makes 25 pictures fit into one script. Wait 2 s before the screenshot, or it shows a half-empty grid.
- **The same picture all over the grid is an error, not a loop.** After a jump, YouTube sometimes keeps showing the start of the video although `currentTime` and even `requestVideoFrameCallback` say otherwise. Open the address with `&t=<seconds>s`, let it play, and take plain screenshots.
- A script may run for 45 seconds. Stay below 60 pictures per call.
- A grid is only right for about 35 to 40 seconds of video after the place where the page was opened. For later parts open the address again with `&t=<seconds>s`.
- Ten tabs are the limit. Use `navigate` in a tab you no longer need.

What the eight videos on impact frames taught is in [ANIMATION.md](ANIMATION.md).

## Branches

- `main` is what is live. **Every push of code to `main` goes live.**
- `next` holds finished work that waits for "Put it live". Push it after every prompt. Nothing deploys from it. It only exists while something is waiting.

```powershell
git switch -c next          # the first time; later: git switch next
git push -u origin next
```

Commit messages say in one line what changed for the game, for example "Give every ultimate its own synthesized score". Small commits, each one working. Claude's commits end with a `Co-Authored-By:` line.

## Putting it live

Only after the owner has said "Put it live".

1. Everything is committed, the tests and the build pass, and the log is up to date.
2. Bring it to `main`:

   ```powershell
   git switch main
   git pull
   git merge --ff-only next
   git push
   git push origin --delete next
   git branch -d next
   ```

3. Wait for the page, about a minute and a half: `gh run watch` (or `gh run list -L 1`). Without `gh` (it was missing on the owner's PC on 2026-12-25), load the page every 10 seconds until its `assets/index-*.js` contains a text that is new; `https://api.github.com/repos/tokenmaxxer3/stick-scuffle/actions/runs?per_page=1` says without signing in how the deploy is doing.
4. The server restarts too, which ends matches being played. It answers at https://stick-scuffle-server.onrender.com/health. If you changed `shared` or `server`, ask it for something only the new version does; answering is not enough. For a new map, `npm run play -- online Comet Brick Blossom --live` does it: it stops if the guest doesn't get the map.
5. Check that the page is the new one: its `assets/index-*.js` contains a text that is new. Make sure first that the old one doesn't contain it (`git grep` on the old `main`): "Lights Out" was new for Vesper, but Jun had it already, and the old page passed for the new one.
6. Play it: `npm run play -- online --live`, and what you changed, for example `npm run play -- ultimate Shinji --live`. Look at the pictures.
7. Write the date and the commit into `docs/HISTORY.md`, and tell the owner. Mention that a page opened up to 10 minutes before needs a reload.

Changes to `*.md` and `docs/` alone skip both deploys (`paths-ignore` in `pages.yml`, `buildFilter` in `render.yaml`).

## When something is wrong

| You see | Reason and answer |
|---|---|
| A blank page after a deploy | The browser kept the old page for up to 10 minutes, and it asks for files that are gone. Reload |
| "Waking up server…" for up to a minute | The free server sleeps when nobody plays. Normal |
| DESYNC | Something in `client/src/sim` isn't deterministic, or two versions are playing each other. Reload both first. Then run `npm run soak` and look for what your change reads: time, chance, trigonometry, the order of a set, anything outside the state |
| The live server refuses a script | It only accepts the game's own page. Test with `npm run play -- online --live` |
| Render says "success" but the old server still answers | Happened once, for 8 minutes. An empty commit started it again: `git commit --allow-empty -m "Redeploy the server"` |
| Online play fails for everybody | Is `VITE_SERVER_URL` set in the repository's variables, and the page's address in `ALLOWED_ORIGINS` in `render.yaml`? |

For any bug: reproduce it, find the cause, write a test that fails, fix it, and see the test pass. Don't guess.

## Cutting a recording

The cutscenes of Jun and Shinji run on the clocks of their clips. This is how their sound was made, with `ffmpeg` (it is on the owner's PC), from the pieces the owner sent:

- **Shinji:** 4:55 to 5:23 of *Combat gods REMAKE*. The scene's second 0 is 9.54 s into the file.
- **Jun:** 9:25 to 9:45 of *Combat gods II (UNCENSORED)*. The file starts at the scene's second 0.2, so ours fills the first two tenths.

```
ffmpeg -ss 9.54 -t 17.3 -i <file> -vn -map_metadata -1 -af "volume=-9.5dB,afade=t=in:d=0.01,afade=t=out:st=17:d=0.3" -ac 2 -ar 44100 -b:a 128k client/src/audio/shinji.mp3
ffmpeg -t 19.7 -i <file> -vn -map_metadata -1 -af "volume=-7.2dB,afade=t=in:d=0.01,afade=t=out:st=19.15:d=0.55" -ac 2 -ar 44100 -b:a 128k client/src/audio/jun.mp3
```

- **Find the start by the cuts in the picture**, not by the time YouTube shows: that was off by 0.12 s for Shinji and 0.2 s for Jun. `ffmpeg -i <file> -vf "select='gt(scene,0.08)',showinfo" -an -f null -` lists the clip's cuts; the right start is where they fall on the times in the scene's list of shots. All of them must be off by the same amount.
- **Make it as loud as `kj21.mp3`** (-12 LUFS): `ffmpeg -nostats -i <file> -af ebur128=framelog=quiet -f null -`.
- Keep `-map_metadata -1`, so that nothing about the file's origin ends up in the public repo.
- Put the start and the end into `RECORDED` in `scores.ts`; see [CODE.md](CODE.md#sound).
- Then play `npm run play -- ultimate <Name>`, name the source in the README's credits and license, and let the owner listen.

**Arsen's** is put together from nine places of *Weapon Master 5*, and his attacks from 21 more, so a script does it. It needs the whole clip, `ffmpeg`, and Python with `numpy` and `scipy`, and writes `arsen.mp3`, `arsen-moves.mp3` and `cuts.ts`:

```
python scripts/arsen_sound.py "<the clip>.mp4"
```

The lists at its top say which second of the clip goes where. It turns the music under the short pieces down and makes them all equally loud. If you move a piece of the film, move the shots in `scenes/arsen.ts` with it.

## Traps

- Don't run `npm test` next to `npm run balance`: the test that listens to every sound has 30 seconds, takes 4 by itself, and ran out of time.
- `press` holds a key for a moment in real time. If a slow picture swallows it on a version without the repair of 2026-12-23, the move is missing although the rules are fine. To tell the two apart, play the same keys through `step` in a small `tsx` script.
- The versus screen and the countdown take about 300 ticks. A picture of a fight needs 440 or more, or you photograph the intro.
- In Training, the fighters start 560 apart, and not every ultimate reaches that far. Walk closer first.
- The position of the ultimate in a fighter's `moveList` differs. Use `moveIndex.ult`.
- `ROSTER` and `CHARACTER_IDS`, `STAGES` and `STAGE_IDS` must be in the same order.
- The live server refuses every connection that doesn't come from the game's page (`ALLOWED_ORIGINS`), so a script in Node only gets an error, also from a healthy server. Ask it through the page: `--live` and a script that presses the buttons.
- After a change to `shared`, restart the local server. After the desktop app has restarted, both servers are gone; start them again.
- A `//` comment put into the middle of one of the long lines switches off the rest of that line. Put it at the end.
- On YouTube, wait until the ad is over before you jump to a time, and don't let the video repeat: an ad then repeats forever.
- The owner may be playing something else on this PC while you measure. Then every time is several times too long. Draw what you compare in turn, picture by picture, so it slows all of them alike, and look at the differences only.
- A canvas that isn't attached to the page may have no real size. Times measured on it mean nothing.
- On a computer without a graphics card (a cloud session), many game frames pass between two pictures, so a script's key presses arrive late and the same keys can do different damage. That is not a desync. To compare numbers, use low detail, or run `step` in Node as the tests do.
- Heavy scripts running next to `npm test` (the balance check, for one) can make the audio test time out after 30 s. Run it again on its own before you look for a bug; alone, everything takes 9 s.
- Every `npm run play` starts its own Chrome on a port of its own (since 2026-12-25). Before that, two at once could share one, and each saved the other's picture.
- Don't start more than three `npm run play` at the same moment. With four, one got stuck and never ended.
- Downpour's lightning brightens the whole picture every 840 frames. Compare brightness and colors on another map.
- A script that stops the clock (`app.advance = () => {}`) right after starting a match also stops the water of the menu, and it covers every picture. Wait 1.5 s first.
- `gh run list` shows a deploy only a few seconds after the push.
- Windows writes other line endings; git's warnings about CRLF are harmless.
- Don't open a visible test browser on the owner's screen. It has been closed by accident.
- Stop only programs you started yourself.
- An impact frame that looks fine alone can flicker in a row of blows. Count with `flashes 5 <Fighter>` after every change to a cutscene, and with `flashes 4` after every change to the scenery: hard black lines on a bright map count too, because they sweep over the picture when the camera follows somebody who flies.
- Before you call a move broken or fine, try it with real key presses at several distances. Dash attacks ran through anybody closer than two steps for a while; the test had only tried two distances.
- Somebody who lies on the floor, seen from above, looks as if they stood in front of a wall. Turn the camera by 20 to 25 degrees, splay the feet, and give them a soft shadow instead of a hard one.
- Wings of single long shapes look like claws. Three rows that overlap, each shorter and brighter than the one behind it, look like a wing (`pinions` in `scenes/corner.ts`).
- `jolt` in `cinema.ts` with a strength below 0 zooms in, more and more. When the strength fades out by a formula, clamp it at 0.
- Look at the first two seconds of an ultimate in the real game (`ultimate <Name>`), not only at the sheet of its cutscene. Arsen's last picture covered the whole hit before the film, and only the real game shows that.
- A script that waits for the game can hang if you save a file while it runs, because the page then loads again.
- A fighter who beats one opponent far too often usually does it with one move. Take its numbers away for a trial (`Object.assign(ROSTER[i].moves.m4, …)` in a script of your own in `client/scripts`, 300 fights per version, eight versions at once: half a minute) and see which one matters, before you make him weaker everywhere. With Sen it was the far end of his finisher against Volt. Afterwards check all pairings: a change for one opponent moves the other nine.
- The key that closes a menu is still down when the fight goes on. Space on "Resume" skipped the cutscene behind the pause menu, until `InputReader` learned to wait for Jump and Attack to be let go (`stale`).
- In the invisible Chrome the page has no window focus, so focus events don't fire there. `document.activeElement` still works.
- **After many edits the dev server hands out two copies of a file**, one of them with `?t=...` behind its name. A script that prepares something in one copy and measures the other finds hitches that don't exist. Restart the dev server before you measure first-time hitches.
