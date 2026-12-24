// Counts how often the picture flashes, for the limit in docs/ANIMATION.md: at most three flashes in any second.
// npm run play -- flashes [4 | 5 | none] [fighter | all] [map, 0 to 6]     4: the finisher, at 100 %. 5: the ultimate. none: nothing happens, to compare with.
// A flash is there and back again: two opposite changes of at least 10 % relative luminance, the darker side below 80 %. The picture is counted in 32 x 18 fields.
const [what = '4', only = 'all', map = '0'] = args, NAMES = ['ace', 'brick', 'zip', 'volt', 'comet', 'twine', 'kj', 'jun', 'shinji', 'arsen', 'sen'], [W, H] = [32, 18];
const lin = Array.from({ length: 256 }, (_, i) => (i / 255 <= 0.04045 ? i / 255 / 12.92 : ((i / 255 + 0.055) / 1.055) ** 2.4));
// Smaller in three steps: in one, only a few pixels of each field would count.
const steps = [[512, 288], [128, 72], [W, H]].map(([w, h]) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d', { willReadFrequently: w === W }); c.imageSmoothingQuality = 'high'; return [cv, c, w, h]; });
const out = {};
for (const name of only !== 'all' ? [only.toLowerCase()] : what === 'none' ? ['ace'] : NAMES.slice(0, 10)) { // Sen is only on the local page
  app.startTraining(NAMES.indexOf(name), name === 'ace' ? 1 : 0, +map); // not on Downpour: its lightning flashes too
  app.advance = () => {};
  for (let i = 0; i < 330; i++) app.tick();
  const [me, foe] = app.match.state.fighters;
  foe.x = me.x + 60; foe.percent = app.training.percent = what === '4' ? 100 : 0; me.ult = what === '5';
  for (let i = 0; i < 30; i++) app.tick();
  if (what !== 'none') key(`Digit${what}`, true);
  const last = new Float32Array(W * H).fill(-1), way = new Int8Array(W * H), turns = Array.from({ length: W * H }, () => []);
  let share = 0, at = 0, most = 0, longest = 0, end = what === '5' ? 1500 : 90;
  for (let n = 0; n < end; n++) {
    app.tick(); app.draw(); longest = Math.max(longest, app.match.state.fighters[0].moveFrame);
    if (n === 8 && what !== 'none') key(`Digit${what}`, false);
    let from = app.renderer.canvas;
    for (const [cv, c, w, h] of steps) { c.drawImage(from, 0, 0, w, h); from = cv; }
    const d = steps[2][1].getImageData(0, 0, W, H).data;
    let over = 0;
    for (let i = 0; i < W * H; i++) {
      const l = 0.2126 * lin[d[i * 4]] + 0.7152 * lin[d[i * 4 + 1]] + 0.0722 * lin[d[i * 4 + 2]], by = l - last[i], to = Math.sign(by), t = turns[i];
      if (last[i] < 0 || to === way[i]) last[i] = l;
      else if (Math.abs(by) >= 0.1 && Math.min(l, last[i]) < 0.8) { way[i] = to; last[i] = l; t.push(n); }
      while (t.length && t[0] <= n - 60) t.shift();
      if (t.length >> 1 > 3) over++;
      most = Math.max(most, t.length >> 1);
    }
    if (over > share) [share, at] = [over, n];
    if (what === '5' && n > 200 && app.match.state.fighters[0].move < 0) end = Math.min(end, n + 60);
    if (n % 120 === 0) await wait(0);
  }
  out[name] = what === '5' && longest < 300 ? 'the ultimate hit nobody, so this counts for nothing: run it again' : `${Math.round((share / (W * H)) * 100)} % of the picture flashes more than three times in a second${share ? `, around frame ${at}` : ''}; the most in one field: ${most}`;
}
return out;
