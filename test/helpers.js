// test/helpers.js — a fetch stub that settles only when its signal aborts.
// The interval keeps the event loop alive: Node 22's test runner exits on a promise held only by an unref'd timer.
export const hanging = (_url, { signal }) =>
  new Promise((_, reject) => {
    const keepAlive = setInterval(() => {}, 1000);
    signal.addEventListener(
      'abort',
      () => {
        clearInterval(keepAlive);
        reject(signal.reason);
      },
      { once: true },
    );
  });
