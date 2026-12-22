// Pass runBattleshipRematch.toString() to Playwright CLI's run-code in a dedicated session.
export const runBattleshipRematch = async (page, theme = 'light') => {
  const key = 'paper-pencil-games-v1';
  const finishedOptions = { size: 6, salvo: false, peek: true };
  const nextOptions = { size: 10, salvo: true, peek: false };
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.evaluate(
    async ({ key, options, nextOptions, theme }) => {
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
      for (const [index, cell] of targets.slice(0, -1).entries()) {
        active = applyAction(active, fire(0, cell)).state;
        active = applyAction(active, fire(1, index + 28)).state;
      }
      globalThis.localStorage.clear();
      globalThis.localStorage.setItem(
        key,
        JSON.stringify({
          settings: { language: 'en', theme },
          games: { battleship: { active, options: nextOptions } },
        }),
      );
    },
    { key, options: finishedOptions, nextOptions, theme },
  );

  const button = (name) => page.getByRole('button', { name, exact: true });
  const readGame = () =>
    page.evaluate((key) => JSON.parse(globalThis.localStorage.getItem(key)).games.battleship, key);
  async function confirmReplacement(action, accept) {
    await page.evaluate((accept) => {
      globalThis.replacementPrompts = [];
      globalThis.confirm = (message) => {
        globalThis.replacementPrompts.push(message);
        return accept;
      };
    }, accept);
    await action();
    const prompts = await page.evaluate(() => globalThis.replacementPrompts);
    if (prompts.length !== 1 || prompts[0] !== 'Replace the unfinished game?') {
      throw new Error(`Expected one replacement prompt, got ${JSON.stringify(prompts)}`);
    }
  }
  const assertOptions = (actual, expected, label) => {
    for (const option of Object.keys(expected)) {
      if (actual[option] !== expected[option]) {
        throw new Error(`${label} used ${option}=${actual[option]}; expected ${expected[option]}`);
      }
    }
  };

  await page.reload();
  const menuUrl = new URL('/#/games/battleship', page.url()).href;
  await page.goto(menuUrl);
  await button('Resume game').click();
  const lastTarget = button('B5');
  await lastTarget.focus();
  await lastTarget.press('Enter');
  await page.waitForURL('**/#/games/battleship/game-over');
  const result = page.getByRole('dialog', { name: 'Game over' });
  const finalBoard = button('View final board').last();
  await result.getByRole('heading', { name: 'You won!' }).waitFor();
  const { active: finished, history } = await readGame();
  if (history.length !== 1) throw new Error('The victory should be recorded once');

  if (
    await page.evaluate(
      () => globalThis.matchMedia('(max-height: 540px) and (orientation: landscape)').matches,
    )
  ) {
    const aligned = await result.evaluate((dialog) => {
      const top = dialog.querySelector('.result-face.top');
      const bottom = dialog.querySelector('.result-face.bottom');
      const topRect = top.getBoundingClientRect();
      const bottomRect = bottom.getBoundingClientRect();
      const dialogRect = dialog.getBoundingClientRect();
      return (
        globalThis.getComputedStyle(top).getPropertyValue('--result-rotation') === '180deg' &&
        globalThis.getComputedStyle(bottom).getPropertyValue('--result-rotation') === '0deg' &&
        topRect.bottom <= bottomRect.top &&
        Math.abs(topRect.left - bottomRect.left) < 5 &&
        topRect.top >= dialogRect.top &&
        bottomRect.bottom <= dialogRect.bottom
      );
    });
    if (!aligned) throw new Error('Landscape result cards should fit and face their players');
  }

  await page.goBack();
  await page.waitForURL(menuUrl, { timeout: 3000 });
  await button('New game').waitFor();
  await page.goForward();
  await result.waitFor();
  await page.reload();
  await result.waitFor();
  await page.goto(new URL('/#/games/battleship/play', page.url()).href);
  await page.waitForURL('**/#/games/battleship/game-over');
  await finalBoard.click();
  await result.waitFor({ state: 'hidden' });
  if ((await page.locator('[data-battle-board] [data-ship]').count()) !== 6) {
    throw new Error('Both fleets should appear on the final board');
  }
  await button('Show result').first().click();
  await result.waitFor();
  await button('Replay moves').first().click();
  const replay = page.getByRole('region', { name: 'Replay controls' });
  await replay.waitFor();
  const progress = replay.getByRole('progressbar');
  if ((await progress.getAttribute('aria-valuemax')) !== '13') {
    throw new Error('Replay should include all 13 shots');
  }
  if (await page.locator('[data-fire-cell], [data-battleship-peek]').count()) {
    throw new Error('Replay boards should be read-only');
  }
  await Promise.all([
    page.locator('[data-battle-side="0"] .replay-shot-target:not([data-shot-result])').waitFor(),
    button('Next move').press('Enter'),
  ]);
  await replay.getByText('Move 1 of 13', { exact: true }).waitFor();
  await page.getByRole('img', { name: 'A1, Hit!', exact: true }).waitFor();
  await Promise.all([
    page.locator('[data-battle-side="1"] .replay-shot-target:not([data-shot-result])').waitFor(),
    button('Next move').press('Enter'),
  ]);
  await page.locator('[data-battle-side="1"] [data-shot-result="miss"]').waitFor();
  await button('Previous move').click();
  await replay.getByText('Move 1 of 13', { exact: true }).waitFor();
  if (await page.locator('.replay-shot-target').count()) {
    throw new Error('Moving backward should not preview a shot');
  }
  await button('Return to the beginning').click();
  await replay.getByText('Start · 0 of 13', { exact: true }).waitFor();
  await button('Replay speed: 1 times').click();
  await button('Replay speed: 2 times').waitFor();
  await button('Play replay').click();
  await replay.getByText('Move 1 of 13', { exact: true }).waitFor();
  await button('Pause replay').click();
  await button('Play replay').waitFor();
  await replay.getByRole('button', { name: /Results/ }).click();
  await result.waitFor();

  await button('Menu').last().click();
  await page.waitForURL('**/#/games/battleship');
  await button('New game').waitFor();
  await page.goto(new URL('/#/games/battleship/game-over', page.url()).href);
  await result.waitFor();
  await button('Rematch').last().click();
  await button('Ready').waitFor();
  assertOptions((await readGame()).active.options, finishedOptions, 'Rematch');
  assertOptions((await readGame()).options, nextOptions, 'Pending preferences after rematch');
  if ((await readGame()).history.length !== 1) throw new Error('Review duplicated the victory');

  await button('Game options').click();
  await button('Exit to menu').click();
  await button('Resume game').click();
  await button('Ready').waitFor();
  await button('Game options').click();
  await button('Exit to menu').click();

  await page.evaluate(
    ({ key, finished }) => {
      const store = JSON.parse(globalThis.localStorage.getItem(key));
      Object.assign(store.games.battleship, { active: finished, draft: null });
      globalThis.localStorage.setItem(key, JSON.stringify(store));
    },
    { key, finished },
  );
  await page.reload();
  await button('New game').click();
  await page.getByLabel('Your name').fill('Ana');
  await button('Continue →').click();
  await page.getByText('Pass the phone to Player 2', { exact: true }).waitFor();
  await page.getByLabel('Your name').fill('Ana');
  await button('Continue →').click();
  await button('Ready').waitFor();
  assertOptions((await readGame()).active.options, nextOptions, 'New game');
  const { players } = await readGame();
  if (players.map(({ name }) => name).join(',') !== 'Ana,Ana' || players[0].id === players[1].id) {
    throw new Error('Players with the same name should have distinct IDs');
  }

  await button('Ready').click();
  const beforeReplacement = await readGame();
  if (!beforeReplacement.active.boards[0].fleet) throw new Error('Expected a placed fleet');
  const setupUrl = new URL('/#/games/battleship/setup/player-2', page.url()).href;
  const submitSetup = () => button('Continue →').click();

  await page.goBack();
  await page.waitForURL(setupUrl);
  await confirmReplacement(submitSetup, false);
  await page.goto(menuUrl);
  await page.goto(setupUrl);
  await page.reload();
  await confirmReplacement(submitSetup, false);
  const stillSaved = await readGame();
  for (const key of ['active', 'draft', 'players', 'history']) {
    if (JSON.stringify(stillSaved[key]) !== JSON.stringify(beforeReplacement[key])) {
      throw new Error(`Canceling replacement changed ${key}`);
    }
  }

  await confirmReplacement(submitSetup, true);
  await button('Ready').waitFor();
  const replacement = await readGame();
  if (replacement.active.boards[0].fleet) throw new Error('Expected a new match after confirming');

  await page.goto(menuUrl);
  await button('New game').click();
  await button('Continue →').click();
  await page.waitForURL(setupUrl);
  await confirmReplacement(submitSetup, true);
  await button('Ready').waitFor();
  const nextGame = await readGame();
  if (nextGame.players.some(({ id }, index) => id !== players[index].id)) {
    throw new Error('Starting over changed the IDs of players with the same name');
  }

  return { rematch: finishedOptions, newGame: nextOptions };
};
