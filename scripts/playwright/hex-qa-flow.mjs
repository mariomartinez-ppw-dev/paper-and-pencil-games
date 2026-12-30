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

  async function triggerAndCountAnimations({ trigger, container, animationName, minimum }) {
    return page.evaluate(
      ({ trigger, container, animationName, minimum }) => {
        const button = document.querySelector(trigger);
        const element = document.querySelector(container);
        if (!button || !element) {
          throw new Error(`Unable to observe ${animationName}: trigger or container is missing`);
        }

        return new Promise((resolvePromise, reject) => {
          let count = 0;
          const timeout = setTimeout(() => {
            element.removeEventListener('animationstart', handleAnimationStart, true);
            const active = element
              .getAnimations({ subtree: true })
              .map((animation) => `${animation.animationName}:${animation.playState}`);
            reject(
              new Error(
                `Expected ${minimum} ${animationName} starts, observed ${count}; ` +
                  `container classes: ${element.className.baseVal}; active: ${active.join(', ')}`,
              ),
            );
          }, 5000);

          function handleAnimationStart(event) {
            if (event.animationName !== animationName) return;
            count += 1;
            if (count < minimum) return;
            clearTimeout(timeout);
            element.removeEventListener('animationstart', handleAnimationStart, true);
            resolvePromise(count);
          }

          element.addEventListener('animationstart', handleAnimationStart, true);
          button.click();
        });
      },
      { trigger, container, animationName, minimum },
    );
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

  async function resultCardsFit() {
    await page.locator('#game-result.result-dealing').waitFor({ state: 'hidden' });
    return page.locator('#game-result[open]').evaluate((dialog) => {
      const layout = dialog.querySelector('.game-result-layout');
      const { width, height, top } = layout.getBoundingClientRect();
      const inset = parseFloat(getComputedStyle(layout).paddingBlockStart);
      const availableHeight = height - 2 * inset;
      const faces = [...layout.querySelectorAll('.result-face')];
      return (
        faces.length === 2 &&
        faces.every((face, index) => {
          const box = face.getBoundingClientRect();
          const centerX = box.left + box.width / 2;
          const centerY = box.top + box.height / 2;
          const targetY = top + inset + availableHeight * (index ? 0.75 : 0.25);
          return (
            Math.abs(centerX - innerWidth / 2) < 1 &&
            Math.abs(centerY - targetY) < 1 &&
            box.width <= width + 1 &&
            face.scrollHeight <= face.clientHeight + 1 &&
            [...face.querySelectorAll('[data-result-action]')].every((button) => {
              const action = button.getBoundingClientRect();
              return action.height >= 48 && action.top >= box.top && action.bottom <= box.bottom;
            })
          );
        })
      );
    });
  }

  async function reopenResult(side = 0) {
    return page.locator(`[data-action="show-result"][data-i="${side}"]`).evaluate((button) => {
      button.click();
      const dialog = document.querySelector('#game-result');
      const faces = [...dialog.querySelectorAll('.result-face')];
      return {
        open: dialog.open,
        preparing: dialog.classList.contains('result-preparing'),
        dealing: dialog.classList.contains('result-dealing'),
        animations: dialog.getAnimations({ subtree: true }).length,
        visibilities: faces.map((face) => getComputedStyle(face).visibility),
        willChanges: faces.map((face) => getComputedStyle(face).willChange),
      };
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

    await page.getByRole('button', { name: 'Pause game', exact: true }).click();
    await page.getByRole('button', { name: 'Restart match' }).click();
    await page.getByRole('button', { name: 'Keep playing' }).click();
    await assertCount(page.locator('.hex-cell.occupied'), 7, 'cancelled restart preserved board');
    await page.getByRole('button', { name: 'Pause game', exact: true }).click();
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
    await page.locator('.hex-board').waitFor();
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
    await assertCount(page.locator('[data-hex-cell]'), 49, 'swap turn keeps the board interactive');
    await assertCount(
      page.getByRole('button', { name: "Take Alice's first stone and swap sides" }),
      1,
      'first stone is directly swappable',
    );
    await assertCount(page.locator('.hex-swap-indicator'), 1, 'first stone shows swap indicator');
    await page.reload();
    await page.getByRole('button', { name: "Take Alice's first stone and swap sides" }).waitFor();
    await screenshot('short-height-swap-pending');
    await page.getByRole('button', { name: "Take Alice's first stone and swap sides" }).click();
    await assertCount(page.locator('.hex-cell.swappable'), 0, 'swap option consumed');
    await assertCount(page.locator('.hex-swap-indicator'), 0, 'swap removed the indicator');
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

    await loadFixture(fixtures.swapPending, '/games/hex/play', { width: 740, height: 360 });
    await page.locator('[data-hex-cell="0"]').click();
    await assertCount(page.locator('.hex-cell.occupied'), 2, 'empty-cell choice places a stone');
    await assertCount(page.locator('.hex-swap-indicator'), 0, 'second move removed the indicator');
    const kept = (await readStore()).games.hex.active;
    assert(kept.swap.decision === 'keep', 'empty-cell choice kept the original sides');
    assert(kept.board[0] === 1, 'empty-cell choice placed the second player stone');
    assert(kept.sides[0] === 'horizontal' && kept.sides[1] === 'vertical', 'sides stayed put');
    assert(kept.turn === 0, 'turn passed after keeping sides');

    await loadFixture(fixtures.swapPendingDark, '/games/hex/play', { width: 402, height: 864 });
    assert((await page.locator('html').getAttribute('data-theme')) === 'dark', 'dark swap theme');
    await assertCount(page.locator('.hex-swap-indicator'), 1, 'dark theme shows swap indicator');
    await screenshot('mobile-dark-swap-pending');

    await loadFixture(fixtures.swapPending, '/games/hex/play', { width: 740, height: 360 });
    await page.getByRole('button', { name: "Take Alice's first stone and swap sides" }).focus();
    await page.keyboard.press('Enter');
    assert((await readStore()).games.hex.active.swap.decision === 'swap', 'keyboard swap works');
    summary.push({ flow: 'short-height-direct-swap-or-play', assertions: 20 });

    await loadFixture(fixtures.completed, '/games/hex/game-over', { width: 1280, height: 800 });
    await page.locator('#game-result[open]').waitFor();
    await page.locator('#game-result.result-dealing').waitFor();
    assert(
      await page
        .locator('#game-result')
        .evaluate((dialog) => dialog.classList.contains('result-dealing')),
      'initial result uses the controlled entry animation',
    );
    await assertCount(page.locator('.hex-cell'), 49, 'completed cells');
    await assertCount(page.locator('.hex-cell.winning'), 7, 'winning path');
    await assertCount(page.locator('[data-hex-cell]'), 0, 'completed board is read-only');
    await page.locator('#game-result').evaluate(async (dialog) => {
      await Promise.allSettled(
        dialog.getAnimations({ subtree: true }).map((animation) => animation.finished),
      );
    });
    assert(
      !(await page
        .locator('#game-result')
        .evaluate((dialog) => dialog.classList.contains('result-dealing'))),
      'finished result releases its entry class',
    );
    assert(
      (await page
        .locator('#game-result')
        .evaluate((dialog) => dialog.getAnimations({ subtree: true }).length)) === 0,
      'finished result releases compositor animations',
    );
    await screenshot('completed-result-dialog');
    const openBoardBox = await page.locator('.hex-board').boundingBox();
    const traceAnimations = await triggerAndCountAnimations({
      trigger: '[data-action="view-final-board"][data-i="0"]',
      container: '.hex-board',
      animationName: 'hex-winning-fill',
      minimum: 7,
    });
    await page.locator('.hex-board.trace-winning').waitFor();
    assert(
      !(await page.locator('#game-result').evaluate((dialog) => dialog.open)),
      'final board visible',
    );
    const closedBoardBox = await page.locator('.hex-board').boundingBox();
    assert(
      Math.abs(openBoardBox.width - closedBoardBox.width) < 0.1,
      'dialog does not resize board width',
    );
    assert(
      Math.abs(openBoardBox.height - closedBoardBox.height) < 0.1,
      'dialog does not resize board height',
    );
    assert(
      await page
        .locator('.hex-board')
        .evaluate((board) => board.classList.contains('trace-winning')),
      'final board replays the winning trace',
    );
    assert(traceAnimations >= 7, 'winning trace animates each path cell');
    const traceDelays = await page
      .locator('.winning-space')
      .evaluateAll((spaces) =>
        spaces.map((space) => space.style.getPropertyValue('--hex-winning-delay')),
      );
    assert(
      traceDelays[0] === '480ms' && traceDelays[3] === '0ms' && traceDelays.at(-1) === '480ms',
      'winning trace travels from the completing move toward both sides',
    );
    await page.locator('.hex-board').evaluate(async (board) => {
      await Promise.allSettled(
        board.getAnimations({ subtree: true }).map((animation) => animation.finished),
      );
    });
    assert(
      (await page
        .locator('.hex-board')
        .evaluate((board) => board.getAnimations({ subtree: true }).length)) === 0,
      'finished winning trace releases its animations',
    );
    assert(
      await page.locator('.winning-space').evaluateAll((spaces) =>
        spaces.every((space) => {
          const cell = space.querySelector('.hex-cell');
          const stone = space.querySelector('.hex-stone');
          return getComputedStyle(cell).fill === getComputedStyle(stone).fill;
        }),
      ),
      'finished winning trace keeps every path cell colored',
    );
    await screenshot('completed-winning-path');
    const resultDialog = await page.locator('#game-result').elementHandle();
    const preparedResult = await reopenResult();
    assert(
      preparedResult.open && preparedResult.preparing && !preparedResult.dealing,
      'reopened result paints a prepared frame before dealing',
    );
    assert(preparedResult.animations === 0, 'prepared result has no stale compositor animations');
    assert(
      preparedResult.visibilities.every((visibility) => visibility === 'hidden'),
      'prepared result keeps both cards hidden',
    );
    assert(
      preparedResult.willChanges.every((willChange) => willChange === 'auto'),
      'prepared result does not retain promoted card layers',
    );
    await page.locator('#game-result.result-dealing').waitFor();
    assert(await page.locator('#game-result').evaluate((dialog) => dialog.open), 'result reopened');
    assert(
      await page
        .locator('#game-result')
        .evaluate((dialog, previous) => dialog === previous, resultDialog),
      'reopened result keeps the stable native dialog',
    );
    assert(
      await page
        .locator('#game-result')
        .evaluate((dialog) => dialog.classList.contains('result-dealing')),
      'reopened result resets its entry state',
    );
    const reopenedAnimations = await page
      .locator('#game-result')
      .evaluate((dialog) =>
        dialog.getAnimations({ subtree: true }).map((item) => item.animationName),
      );
    assert(
      reopenedAnimations.length === 2 &&
        reopenedAnimations.every((animationName) => animationName === 'result-card-deal'),
      'reopened result deals both player cards',
    );
    await page.waitForTimeout(160);
    await screenshot('desktop-reopened-result-dialog');
    const replayedTraceAnimations = await triggerAndCountAnimations({
      trigger: '[data-action="view-final-board"][data-i="0"]',
      container: '.hex-board',
      animationName: 'hex-winning-fill',
      minimum: 7,
    });
    await page.locator('.hex-board.trace-winning').waitFor();
    assert(
      !(await page.locator('#game-result').evaluate((dialog) => dialog.open)),
      'final board is visible after closing reopened results',
    );
    assert(
      replayedTraceAnimations >= 7,
      `each final-board request replays the winning trace (${replayedTraceAnimations} animations)`,
    );
    await screenshot('reopened-result-winning-path');

    await loadFixture(fixtures.completed, '/games/hex/game-over', { width: 402, height: 875 });
    await page.locator('#game-result[open]').waitFor();
    const mobileOpenBoardBox = await page.locator('.hex-board').boundingBox();
    await page.locator('#game-result').evaluate(async (dialog) => {
      await Promise.allSettled(
        dialog.getAnimations({ subtree: true }).map((animation) => animation.finished),
      );
    });
    const mobileTopResultBox = await page.locator('.result-face.top').boundingBox();
    const mobileBottomResultBox = await page.locator('.result-face.bottom').boundingBox();
    assert(
      mobileTopResultBox.y + mobileTopResultBox.height <= mobileOpenBoardBox.y + 8,
      'top result stays above the mobile board',
    );
    assert(
      mobileBottomResultBox.y >= mobileOpenBoardBox.y + mobileOpenBoardBox.height - 8,
      'bottom result stays below the mobile board',
    );
    await screenshot('mobile-completed-result-dialog');
    await page.locator('[data-action="view-final-board"][data-i="0"]').click();
    const mobileClosedBoardBox = await page.locator('.hex-board').boundingBox();
    assert(
      Math.abs(mobileOpenBoardBox.width - mobileClosedBoardBox.width) < 0.1,
      'mobile dialog does not resize board width',
    );
    assert(
      Math.abs(mobileOpenBoardBox.height - mobileClosedBoardBox.height) < 0.1,
      'mobile dialog does not resize board height',
    );
    await page.locator('[data-action="show-result"][data-i="0"]').click();
    await page.locator('#game-result.result-dealing').waitFor();
    assert(
      await page
        .locator('#game-result')
        .evaluate((dialog) => dialog.open && dialog.classList.contains('result-dealing')),
      'mobile result reopens with both card entries',
    );
    const completedBoard = await page.locator('.hex-board').elementHandle();
    await page.locator('[data-action="hex-rematch"][data-i="0"]').click();
    await page.waitForURL((url) => url.hash === '#/games/hex/play');
    await page.waitForFunction((board) => !board.isConnected, completedBoard);
    await page.locator('.hex-board').waitFor();
    await assertCount(page.locator('.hex-cell'), 49, 'rematch size');
    await assertCount(page.locator('.hex-cell.occupied'), 0, 'rematch empty board');
    const rematchStore = await readStore();
    assert(!rematchStore.games.hex.completed, 'rematch cleared completed game');
    assert(rematchStore.games.hex.active.first === 1, 'rematch swapped starting player');
    assert(rematchStore.games.hex.active.turn === 1, 'rematch starts with swapped player');
    summary.push({ flow: 'winning-path-final-board-rematch', assertions: 35 });

    for (const game of [
      {
        name: 'dots-and-boxes',
        fixture: fixtures.dotsCompleted,
        route: '/games/dots-and-boxes/game-over',
        board: '.board',
      },
      {
        name: 'tic-tac-toe',
        fixture: fixtures.ticTacToeCompleted,
        route: '/games/tic-tac-toe/game-over',
        board: '.ttt-board',
      },
      {
        name: 'hangman',
        fixture: fixtures.hangmanCompleted,
        route: '/games/hangman/game-over',
        board: '.hangman-drawing',
      },
    ]) {
      await loadFixture(game.fixture, game.route, { width: 402, height: 875 });
      await page.locator('#game-result[open].result-dealing').waitFor();
      assert(
        await page.locator('#game-result').evaluate((dialog) => {
          const style = getComputedStyle(dialog);
          return style.overflowY === 'hidden';
        }),
        `${game.name} result scrollbar is hidden during the animation`,
      );
      const initialAnimations = await page
        .locator('#game-result')
        .evaluate((dialog) =>
          dialog.getAnimations({ subtree: true }).map((item) => item.animationName),
        );
      assert(
        initialAnimations.length === 2 &&
          initialAnimations.every((animationName) => animationName === 'result-card-deal'),
        `${game.name} initially deals both player cards`,
      );
      const entryDirections = await page
        .locator('.result-face')
        .evaluateAll((faces) =>
          faces.map((face) => getComputedStyle(face).getPropertyValue('--result-entry-y').trim()),
        );
      assert(
        entryDirections.includes('-45dvh') && entryDirections.includes('45dvh'),
        `${game.name} cards enter from opposite player sides`,
      );
      const openBox = await page.locator(game.board).boundingBox();
      await page.locator('#game-result').evaluate(async (dialog) => {
        await Promise.allSettled(
          dialog.getAnimations({ subtree: true }).map((animation) => animation.finished),
        );
      });
      await page.locator('[data-action="view-final-board"][data-i="0"]').click();
      const closedBox = await page.locator(game.board).boundingBox();
      assert(
        Math.abs(openBox.width - closedBox.width) < 0.1 &&
          Math.abs(openBox.height - closedBox.height) < 0.1,
        `${game.name} result does not resize its board`,
      );
      const stableDialog = await page.locator('#game-result').elementHandle();
      const preparedResult = await reopenResult();
      assert(
        preparedResult.open &&
          preparedResult.preparing &&
          !preparedResult.dealing &&
          preparedResult.animations === 0 &&
          preparedResult.visibilities.every((visibility) => visibility === 'hidden') &&
          preparedResult.willChanges.every((willChange) => willChange === 'auto'),
        `${game.name} paints hidden unpromoted cards before reopening`,
      );
      await page.locator('#game-result.result-dealing').waitFor();
      assert(
        await page
          .locator('#game-result')
          .evaluate((dialog, previous) => dialog === previous, stableDialog),
        `${game.name} reuses its stable native dialog`,
      );
      const reopenedAnimations = await page
        .locator('#game-result')
        .evaluate((dialog) =>
          dialog.getAnimations({ subtree: true }).map((item) => item.animationName),
        );
      assert(
        reopenedAnimations.length === 2 &&
          reopenedAnimations.every((animationName) => animationName === 'result-card-deal'),
        `${game.name} reopens by dealing both player cards`,
      );
      await page.waitForTimeout(160);
      await screenshot(`${game.name}-reopened-result-dialog`);
      for (const [width, height] of [
        [360, 400],
        [402, 460],
      ]) {
        await page.setViewportSize({ width, height });
        assert(
          await resultCardsFit(),
          `${game.name} shows both centered cards and all actions at ${width} × ${height}`,
        );
      }
      if (game.name === 'hangman') {
        const playSurface = page.locator(
          '.hangman-turn-header, .hangman-drawing, .hangman-guess-summary, .hangman-keyboard',
        );
        const playSurfaceGeometry = () =>
          playSurface.evaluateAll((items) =>
            items.map((item) => {
              const { x, y, width, height } = item.getBoundingClientRect();
              return [x, y, width, height];
            }),
          );
        const withResults = await playSurfaceGeometry();
        const keyboard = page.locator('.hangman-keyboard');
        assert(
          await keyboard.evaluate((element) => {
            const keys = [...element.querySelectorAll('[data-hangman-letter]')];
            const rows = new Set(keys.map((key) => key.getBoundingClientRect().top));
            return (
              keys.length === 27 &&
              rows.size === 3 &&
              keys.every((key) => key.getBoundingClientRect().height >= 48)
            );
          }),
          'Hangman keeps three full-size rows under the results',
        );
        await page.locator('[data-action="view-final-board"][data-i="0"]').click();
        await page.locator('#game-result[open]').waitFor({ state: 'hidden' });
        const withoutResults = await playSurfaceGeometry();
        assert(
          withResults.every((box, index) =>
            box.every((measure, axis) => Math.abs(measure - withoutResults[index][axis]) < 0.1),
          ),
          'Hangman keeps the title, drawing, summary and keyboard in place when closing results',
        );
      }
    }
    summary.push({ flow: 'shared-result-dialog-reopen', assertions: 29 });

    await loadFixture(fixtures.paperSoccerCompleted, '/games/paper-soccer/game-over', {
      width: 360,
      height: 560,
    });
    await page.locator('#game-result[open]').waitFor();
    assert(await resultCardsFit(), 'Paper Soccer shows all result actions at 360 × 560');
    await screenshot('paper-soccer-short-portrait-results');
    await page.setViewportSize({ width: 405, height: 871 });
    assert(
      await page.locator('.result-review-actions').evaluateAll((rows) =>
        rows.every((row) => {
          const [board, replay] = [...row.querySelectorAll('button')].map((button) =>
            button.getBoundingClientRect(),
          );
          return (
            Math.abs(board.top - replay.top) >= 48 && Math.abs(board.width - row.clientWidth) < 1
          );
        }),
      ),
      'Paper Soccer stacks full-width review actions in tall portrait',
    );
    summary.push({ flow: 'paper-soccer-portrait-results', assertions: 2 });

    await loadFixture(fixtures.battleshipCompleted, '/games/battleship/game-over', {
      width: 740,
      height: 360,
    });
    await page.locator('#game-result[open].result-dealing').waitFor();
    assert(await resultCardsFit(), 'Battleship shows all result actions at 740 × 360');
    assert(
      await page.locator('.result-review-actions').evaluateAll((rows) =>
        rows.every((row) => {
          const [board, replay] = [...row.querySelectorAll('button')].map((button) =>
            button.getBoundingClientRect(),
          );
          return Math.abs(board.top - replay.top) < 1 && board.height >= 48 && replay.height >= 48;
        }),
      ),
      'Battleship review buttons share one row on both short landscape cards',
    );
    await screenshot('battleship-short-landscape-results');
    summary.push({ flow: 'short-landscape-battleship-results', assertions: 2 });

    const ticTacToeReplay = structuredClone(fixtures.ticTacToeCompleted);
    ticTacToeReplay.games.ticTacToe.completed.moves = [0, 3, 1, 4, 2].map((cell) => ({ cell }));
    await loadFixture(ticTacToeReplay, '/games/tic-tac-toe/game-over', { width: 740, height: 360 });
    await page.locator('[data-action="replay-open"][data-i="1"]').click();
    const landscapeControls = page.locator('.replay-controls.top');
    const landscapePanel = await landscapeControls.boundingBox();
    const landscapeBoard = await page.locator('.ttt-board').boundingBox();
    assert(
      landscapePanel && landscapePanel.x + landscapePanel.width <= landscapeBoard.x,
      'player two replay controls stay to the left of the board in short landscape',
    );
    await landscapeControls.getByRole('button', { name: '← Results' }).click();
    await page.locator('#game-result[open]').waitFor();
    summary.push({ flow: 'short-landscape-replay', assertions: 2 });

    assert(
      browserMessages.length === 0,
      `console warnings/errors: ${JSON.stringify(browserMessages)}`,
    );
    assert(pageErrors.length === 0, `page errors: ${JSON.stringify(pageErrors)}`);
    await context.tracing.stop({ path: `${artifactDirectory}/hex-qa-trace.zip` });
    return {
      ok: true,
      browser: page.context().browser()?.browserType().name() ?? 'unknown',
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
