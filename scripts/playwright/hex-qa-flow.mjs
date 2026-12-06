export async function runHexQa(page, fixtures, baseUrl, artifactDirectory) {
  const storageKey = 'paper-pencil-games-v1';
  const summary = [];
  const browserMessages = [];
  const pageErrors = [];
  const context = page.context();

  page.on('console', (message) => {
    if (['warning', 'error'].includes(message.type())) {
      browserMessages.push({ type: message.type(), text: message.text() });
    }
  });
  page.on('pageerror', (error) => pageErrors.push(error.message));

  function assert(condition, message) {
    if (!condition) throw new Error(message);
  }

  async function assertCount(locator, expected, label) {
    const actual = await locator.count();
    assert(actual === expected, `${label}: expected ${expected}, received ${actual}`);
  }

  async function readStore() {
    return page.evaluate((key) => JSON.parse(localStorage.getItem(key)), storageKey);
  }

  async function loadFixture(fixture, hash, viewport) {
    await page.setViewportSize(viewport);
    await page.goto(`${baseUrl}/#/games`);
    await page.evaluate(
      ({ key, value }) => {
        localStorage.clear();
        sessionStorage.clear();
        localStorage.setItem(key, JSON.stringify(value));
      },
      { key: storageKey, value: fixture },
    );
    await page.reload();
    await page.goto(`${baseUrl}/#${hash}`);
    await page.locator('#app').waitFor();
  }

  async function screenshot(name) {
    await page.screenshot({
      path: `${artifactDirectory}/${name}.png`,
      fullPage: true,
    });
  }

  await context.tracing.start({ screenshots: true, snapshots: true, sources: true });
  let traceStarted = true;

  try {
    await loadFixture(fixtures.desktop7, '/games/hex/play', { width: 1280, height: 800 });
    assert((await page.locator('html').getAttribute('data-theme')) === 'light', 'light theme');
    assert((await page.locator('html').getAttribute('lang')) === 'en', 'English locale');
    await assertCount(page.locator('.hex-cell'), 49, '7x7 cells');
    await assertCount(page.locator('.hex-cell.occupied'), 6, '7x7 occupied cells');
    await assertCount(page.locator('[data-hex-cell]'), 43, '7x7 available cells');

    const keyboardCell = page.locator('[data-hex-cell="3"]');
    await keyboardCell.focus();
    await page.keyboard.press('Enter');
    await assertCount(page.locator('.hex-cell.occupied'), 7, 'keyboard move');
    await page.reload();
    await assertCount(page.locator('.hex-cell.occupied'), 7, 'reload persisted keyboard move');
    await screenshot('desktop-light-7x7');

    await page.getByRole('button', { name: 'Game options' }).click();
    await page.getByRole('button', { name: 'Restart match' }).click();
    await page.getByRole('button', { name: 'Keep playing' }).click();
    await assertCount(page.locator('.hex-cell.occupied'), 7, 'cancelled restart preserved board');
    await page.getByRole('button', { name: 'Restart match' }).click();
    await page.locator('[data-action="confirm-restart"][data-i="0"]').click();
    await assertCount(
      page.locator('.hex-cell.occupied'),
      7,
      'single restart approval preserved board',
    );
    await page.locator('[data-action="confirm-restart"][data-i="1"]').click();
    await assertCount(page.locator('.hex-cell.occupied'), 0, 'two approvals restarted board');
    const restarted = (await readStore()).games.hex.active;
    assert(restarted.size === 7, 'restart preserved board size');
    assert(restarted.first === 0 && restarted.turn === 0, 'restart preserved starting player');
    assert(restarted.players[0].color === '#FF004D', 'restart preserved colors');
    assert(restarted.swap.decided === false && restarted.firstMove === null, 'restart reset state');
    summary.push({ flow: 'desktop-light-7x7', assertions: 13 });

    await loadFixture(fixtures.mobile9, '/games/hex', { width: 402, height: 864 });
    assert((await page.locator('html').getAttribute('data-theme')) === 'dark', 'dark theme');
    assert((await page.locator('html').getAttribute('lang')) === 'es', 'Spanish locale');
    await page.getByRole('button', { name: 'Continuar partida' }).click();
    await assertCount(page.locator('.hex-cell'), 81, '9x9 cells');
    await assertCount(page.locator('.hex-cell.occupied'), 6, 'resumed occupied cells');
    assert(page.url().endsWith('#/games/hex/play'), 'resume navigated to the board');
    const mobileWidth = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      inner: innerWidth,
    }));
    assert(mobileWidth.scroll <= mobileWidth.inner, 'mobile layout has no horizontal overflow');
    await screenshot('mobile-dark-9x9-es');

    await page.goto(`${baseUrl}/#/settings`);
    await page.locator('[data-setting="language"]').selectOption('en');
    assert(
      (await page.locator('html').getAttribute('lang')) === 'en',
      'language changed to English',
    );
    await page.reload();
    assert((await page.locator('html').getAttribute('lang')) === 'en', 'language persisted');
    assert(
      (await page.locator('html').getAttribute('data-theme')) === 'dark',
      'dark theme persisted',
    );
    summary.push({ flow: 'mobile-dark-9x9-resume-locales', assertions: 10 });

    await loadFixture(fixtures.swapPending, '/games/hex/play', { width: 740, height: 360 });
    await assertCount(page.locator('.hex-cell'), 49, 'short-height cells');
    await assertCount(page.locator('[data-hex-cell]'), 0, 'swap blocks board interaction');
    await page.getByRole('button', { name: 'Swap sides' }).waitFor();
    await page.reload();
    await page.getByRole('button', { name: 'Swap sides' }).waitFor();
    await screenshot('short-height-swap-pending');
    await page.getByRole('button', { name: 'Swap sides' }).click();
    await assertCount(page.getByRole('button', { name: 'Swap sides' }), 0, 'swap choice closed');
    const swapped = (await readStore()).games.hex.active;
    assert(swapped.swap.decision === 'swap', 'swap decision persisted');
    assert(swapped.board[24] === 1, 'first stone transferred to second player');
    assert(swapped.sides[0] === 'vertical' && swapped.sides[1] === 'horizontal', 'sides swapped');
    assert(swapped.turn === 0, 'turn returned to first player after swap');
    const shortWidth = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      inner: innerWidth,
    }));
    assert(shortWidth.scroll <= shortWidth.inner, 'short layout has no horizontal overflow');
    summary.push({ flow: 'short-height-swap-reload', assertions: 9 });

    await loadFixture(fixtures.completed, '/games/hex/game-over', { width: 1280, height: 800 });
    await page.locator('#game-result[open]').waitFor();
    await assertCount(page.locator('.hex-cell'), 49, 'completed cells');
    await assertCount(page.locator('.hex-cell.winning'), 7, 'winning path');
    await assertCount(page.locator('[data-hex-cell]'), 0, 'completed board is read-only');
    await page.locator('#game-result').evaluate(async (dialog) => {
      await Promise.allSettled(
        dialog.getAnimations({ subtree: true }).map((animation) => animation.finished),
      );
    });
    await screenshot('completed-result-dialog');
    await page.locator('[data-action="view-final-board"][data-i="0"]').click();
    assert(
      !(await page.locator('#game-result').evaluate((dialog) => dialog.open)),
      'final board visible',
    );
    await screenshot('completed-winning-path');
    await page.locator('[data-action="show-result"][data-i="0"]').click();
    await page.locator('[data-action="hex-rematch"][data-i="0"]').click();
    await page.locator('.hex-board').waitFor();
    await assertCount(page.locator('.hex-cell'), 49, 'rematch size');
    await assertCount(page.locator('.hex-cell.occupied'), 0, 'rematch empty board');
    const rematchStore = await readStore();
    assert(!rematchStore.games.hex.completed, 'rematch cleared completed game');
    assert(rematchStore.games.hex.active.first === 1, 'rematch swapped starting player');
    assert(rematchStore.games.hex.active.turn === 1, 'rematch starts with swapped player');
    summary.push({ flow: 'winning-path-final-board-rematch', assertions: 10 });

    assert(
      browserMessages.length === 0,
      `console warnings/errors: ${JSON.stringify(browserMessages)}`,
    );
    assert(pageErrors.length === 0, `page errors: ${JSON.stringify(pageErrors)}`);
    await context.tracing.stop({ path: `${artifactDirectory}/hex-qa-trace.zip` });
    return {
      ok: true,
      browser: 'chromium',
      headless: true,
      flows: summary,
      assertions: summary.reduce((total, flow) => total + flow.assertions, 0),
      consoleWarningsOrErrors: browserMessages.length,
      pageErrors: pageErrors.length,
    };
  } catch (error) {
    await page.screenshot({
      path: `${artifactDirectory}/failure.png`,
      fullPage: true,
    });
    if (traceStarted) {
      await context.tracing.stop({ path: `${artifactDirectory}/hex-qa-trace.zip` });
    }
    throw error;
  }
}
