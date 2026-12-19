// Pass runBattleshipRematch.toString() to Playwright CLI's run-code in a dedicated session.
export const runBattleshipRematch = async (page) => {
  const key = 'paper-pencil-games-v1';
  const finishedOptions = { size: 6, salvo: false, peek: true };
  const nextOptions = { size: 10, salvo: true, peek: false };
  await page.evaluate(
    async ({ key, options }) => {
      const { createGame, applyAction, placeFleet, fire } =
        await import('/src/games/battleship/Game.js');
      const fleet = [
        { id: 'cruiser', cells: [0, 1, 2] },
        { id: 'destroyer', cells: [12, 13] },
        { id: 'patrolBoat', cells: [24, 25] },
      ];
      let active = createGame(options);
      for (const player of [0, 1]) {
        active = applyAction(active, placeFleet(player, fleet)).state;
      }
      const targets = fleet.flatMap(({ cells }) => cells);
      for (const [index, cell] of targets.entries()) {
        active = applyAction(active, fire(0, cell)).state;
        if (active.phase === 'battle') {
          active = applyAction(active, fire(1, index + 28)).state;
        }
      }
      globalThis.localStorage.clear();
      globalThis.localStorage.setItem(
        key,
        JSON.stringify({
          settings: { language: 'en' },
          games: { battleship: { active, options } },
        }),
      );
    },
    { key, options: finishedOptions },
  );

  const button = (name) => page.getByRole('button', { name, exact: true });
  const readGame = () =>
    page.evaluate((key) => JSON.parse(globalThis.localStorage.getItem(key)).games.battleship, key);
  const assertOptions = (actual, expected, label) => {
    for (const option of Object.keys(expected)) {
      if (actual[option] !== expected[option]) {
        throw new Error(`${label} used ${option}=${actual[option]}; expected ${expected[option]}`);
      }
    }
  };

  await page.reload();
  await page.goto(new URL('/#/games/battleship/play', page.url()).href);
  await button('Game options').click();
  await button('Exit to menu').click();
  await button('Game options').click();
  await button('Board: 6 × 6').click();
  await button('Board: 8 × 8').click();
  await button('Salvo: Off').click();
  await button('Peek: On').click();
  await button('Exit to menu').click();
  const { active: finished, options } = await readGame();
  assertOptions(options, nextOptions, 'Pending preferences');

  await page.goto(new URL('/#/games/battleship/play', page.url()).href);
  await button('Play again').last().click();
  await button('Ready').waitFor();
  assertOptions((await readGame()).active.options, finishedOptions, 'Play again');
  assertOptions((await readGame()).options, nextOptions, 'Pending preferences after Play again');

  await page.evaluate(
    ({ key, finished }) => {
      const store = JSON.parse(globalThis.localStorage.getItem(key));
      Object.assign(store.games.battleship, { active: finished, draft: null });
      globalThis.localStorage.setItem(key, JSON.stringify(store));
    },
    { key, finished },
  );
  await page.reload();
  await button('Game options').click();
  await button('Exit to menu').click();
  await button('New game').click();
  await button('Ready').waitFor();
  assertOptions((await readGame()).active.options, nextOptions, 'New game');
  return { rematch: finishedOptions, newGame: nextOptions };
};
