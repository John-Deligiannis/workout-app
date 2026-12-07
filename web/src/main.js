/* Boot */
(async function boot() {
  await Store.init();
  const saved = await Store.load();
  S = migrate(saved || defaultState());
  S._rev = 1;
  render();
  setInterval(tick, 500);
  if (S.active) keepAwake(true);
  Store.connectRemote(() => S, remote => {
    S = migrate(remote);
    S._rev = 1;
    Store.save(S);
    render();
  });
})();
/* Test and debugging hook (read-only use from the console) */
window.__ov = { state: () => S, commit: () => commit(), render: () => render(), engine: { suggest, buildIndex, generateProgram, prsForWorkout, getEx } };
