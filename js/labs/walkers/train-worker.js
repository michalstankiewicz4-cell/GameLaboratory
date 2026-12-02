// SDF Walkers · training thread: the 5-fold cross-validation and the training of the rating network run here, so the
// page keeps answering while it learns (network.js starts it; without workers — file:// — the page trains by itself).
// In:  { id, X, Y, M, Wt, y, n, h, K, epochs, cv: shuffled indices | null, chunk }
// Out: { id, type: 'cv', cv }                                   when cv was asked: share of unseen ratings it agreed with
//      { id, type: 'step', w }  every `chunk` epochs (0 — none): the weights so far, for the learning view on the page
//      { id, type: 'done', w }                                    the trained weights
importScripts('net-core.js');
onmessage = (e) => {
  const { id, X, Y, M, Wt, y, n, h, K, epochs, cv, chunk } = e.data;
  if (cv) {
    let hit = 0;
    for (let f = 0; f < 5; f++) {
      const test = cv.filter((_, i) => i % 5 === f), train = cv.filter((_, i) => i % 5 !== f);
      const m = createNet(n, h, f + 2, K);
      m.step(train.map((i) => X[i]), train.map((i) => Y[i]), train.map((i) => M[i]), epochs, train.map((i) => Wt[i]));
      test.forEach((i) => { if ((m.predict(X[i]) > 0.5) === (y[i] === 1)) hit++; });
    }
    postMessage({ id, type: 'cv', cv: hit / X.length });
  }
  const m = createNet(n, h, 1, K);
  while (m.epoch < epochs) {
    m.step(X, Y, M, chunk ? Math.min(chunk, epochs - m.epoch) : epochs, Wt);
    if (chunk && m.epoch < epochs) postMessage({ id, type: 'step', w: netWeights(m) });
  }
  postMessage({ id, type: 'done', w: netWeights(m) });
};
