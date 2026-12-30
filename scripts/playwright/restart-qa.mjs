import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { kickoff } from '../../src/games/paper-soccer/config.js';
import { storageKey } from '../../src/state/app-store.js';
import { fixtureGameKeys, makeFixture, secret } from './game-fixtures.mjs';

const fixtures = Object.keys(fixtureGameKeys).flatMap((game) => {
  if (game === 'hangman') {
    return [0, 1].flatMap((side) => [
      makeFixture(game, side, 'enter', false),
      makeFixture(game, side, 'enter', true),
      makeFixture(game, side, 'play', false),
      makeFixture(game, side, 'play', true),
      makeFixture(game, side, 'play', true, { legacy: true }),
    ]);
  }
  if (game === 'battleship') {
    return [
      makeFixture(game, 0, 'fleet', false),
      makeFixture(game, 0, 'battle', false),
      ...[0, 1].flatMap((side) => [
        makeFixture(game, side, 'fleet', true),
        makeFixture(game, side, 'battle', true),
      ]),
    ];
  }
  return [0, 1].flatMap((side) => [
    makeFixture(game, side, 'play', false),
    makeFixture(game, side, 'play', true),
  ]);
});

async function verify(page, fixtures, storageKey, secret, kickoff, baseUrl, artifacts) {
  let assertions = 0;
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const assert = (value, message) => {
    if (!value) throw new Error(message);
    assertions += 1;
  };
  const same = (a, b, label) => assert(JSON.stringify(a) === JSON.stringify(b), label);
  const read = () =>
    page.evaluate((key) => JSON.parse(globalThis.localStorage.getItem(key)), storageKey);
  const dialog = page.locator('#game-options');
  const pause = page.locator('[data-action="open-game-options"]').last();
  const restart = dialog.getByRole('button', { name: 'Restart match', exact: true });
  const confirm = (side) => dialog.locator(`[data-action="confirm-restart"][data-i="${side}"]`);
  const screenshot = (name) => page.screenshot({ path: `${artifacts}/${name}.png` });
  const pauseBoxes = new Map();

  for (const { game, key, side, phase, progress, legacy, store } of fixtures) {
    const label = `${game}/${phase}/P${side + 1}/${progress ? 'played' : 'empty'}${legacy ? '/legacy' : ''}`;
    try {
      const entry = game === 'hangman' && phase === 'enter';
      const fleet = game === 'battleship' && phase === 'fleet';
      const battle = game === 'battleship' && phase === 'battle';
      const shouldConfirm = progress || (!entry && game === 'hangman') || battle;
      await page.setViewportSize(side ? { width: 568, height: 320 } : { width: 360, height: 590 });
      await page.goto(`${baseUrl}/#/games`);
      await page.evaluate(
        ({ storageKey, store }) => {
          globalThis.localStorage.clear();
          globalThis.sessionStorage.clear();
          globalThis.localStorage.setItem(storageKey, JSON.stringify(store));
        },
        { storageKey, store },
      );
      await page.reload();
      await page.goto(`${baseUrl}/#/games/${game}/${entry ? 'enter' : 'play'}`);
      if (fleet && side) await page.locator('[data-battleship="pass"]').click();
      await pause.waitFor();
      assert(
        (await page.locator('[data-action="request-restart"]').count()) === 1,
        'one restart action',
      );
      assert(
        (await dialog.locator('[data-action="request-restart"]').count()) === 1,
        'restart inside pause',
      );
      if (['dots-and-boxes', 'hex', 'sprouts'].includes(game)) {
        const box = await pause.boundingBox();
        const boxKey = `${game}/${side}`;
        if (progress) {
          same(box, pauseBoxes.get(boxKey), 'pause button geometry changed');
          if (!side) await screenshot(game);
        } else {
          pauseBoxes.set(boxKey, box);
        }
      }
      const word = page.locator('#hangman-word');
      if (entry && progress) {
        for (const letter of ['M', 'A', 'R']) {
          await page.locator(`[data-hangman-key="${letter}"]`).click();
        }
        await page.locator('[data-hangman-reveal]').click();
      }
      if (game === 'hangman' && phase === 'play' && progress) {
        await page.locator('[data-hangman-letter="Z"]').click();
      }
      if (fleet && progress && !side) await page.locator('[data-battleship="random"]').click();
      if (battle) {
        const peek = page.locator(`[data-battleship-peek="${side}"]`);
        await peek.focus();
        await page.keyboard.down('Space');
        assert((await page.locator('[data-ship]').count()) > 0, 'peek exposed its own fleet');
        await page.keyboard.up('Space');
      }
      const before = await read();
      const beforeGame = before.games[key];
      const verifyPrivacy = async () => {
        if (entry) assert((await word.getAttribute('type')) === 'password', 'word masked');
        if (game === 'hangman')
          assert(!(await page.locator('#app').innerText()).includes(secret), 'word private');
        if (game === 'battleship')
          assert(
            (await page.locator('[data-ship], [data-placement-ship]').count()) === 0,
            'fleet private',
          );
      };
      const open = async () => {
        await pause.press('Enter');
        await dialog.waitFor();
        const order = await dialog
          .locator('[data-action], #switch-game-title')
          .evaluateAll((items) => items.map((item) => item.getAttribute('data-action') ?? item.id));
        same(
          [...new Set(order)],
          [
            'close-game-options',
            'request-restart',
            'switch-game-title',
            'switch-game',
            'toggle-game-sound',
            `${game === 'dots-and-boxes' ? 'pause' : `${game}-menu`}`,
          ],
          'menu order',
        );
        const exit = await dialog.locator('.game-options-exit').boundingBox();
        assert(
          exit.y >= 0 && exit.y + exit.height <= page.viewportSize().height,
          'exit fits short screen',
        );
        if (side) {
          const overflow = await dialog
            .locator('.game-options-scroll')
            .evaluate((scroll) => scroll.scrollHeight - scroll.clientHeight);
          assert(overflow <= 1, `pause menu overflows the landscape screen by ${overflow}px`);
        }
        await dialog.locator('[data-action="toggle-game-sound"]').last().scrollIntoViewIfNeeded();
        await verifyPrivacy();
      };
      await open();
      if (game === 'dots-and-boxes' && progress && !side) {
        await dialog.locator('.game-options-scroll').evaluate((scroll) => (scroll.scrollTop = 0));
        await screenshot('pausa');
      }
      await restart.click();
      if (shouldConfirm) {
        assert(
          (await dialog.locator('.restart-side h2').count()) === 2,
          'two player-facing titles',
        );
        assert(
          (await dialog.locator('.game-options-layout').count()) === 0,
          'confirmation replaces pause',
        );
        const { width, height } = page.viewportSize();
        for (const element of await dialog
          .locator('.restart-side, .restart-confirmation-copy')
          .all()) {
          const { x, y, width: w, height: h } = await element.boundingBox();
          assert(x >= 0 && y >= 0 && x + w <= width && y + h <= height, 'confirmation fits screen');
        }
        await verifyPrivacy();
        if (game === 'dots-and-boxes' && !side) await screenshot('confirmacion');
        if (legacy) {
          for (const player of [0, 1]) {
            assert(
              (await confirm(player).textContent()).includes(`Player ${player + 1}`),
              'legacy player label appears on confirmation',
            );
          }
        }
        await confirm(side).focus();
        await page.keyboard.down('Enter');
        await page.keyboard.down('Enter');
        await page.keyboard.up('Enter');
        assert(await dialog.isVisible(), 'holding Enter leaves confirmation open');
        assert(
          await confirm(1 - side).isEnabled(),
          'holding Enter cannot approve for the other player',
        );
        assert(await confirm(side).isDisabled(), 'first approval stays recorded');
        assert(
          (await dialog.getByRole('status').textContent()) === 'Waiting for the other player.',
          'waiting status',
        );
        assert(
          await confirm(1 - side).evaluate(
            (button) => button === button.ownerDocument.activeElement,
          ),
          'focus on other player',
        );
        same((await read()).games[key], beforeGame, 'only one approval preserves state');
        if (game === 'hex' && side) await screenshot('falta-un-jugador');
        await dialog.getByRole('button', { name: 'Keep playing' }).click();
        await dialog.waitFor({ state: 'hidden' });
        same((await read()).games[key], beforeGame, 'cancel preserves turn and progress');
        await verifyPrivacy();
        if (entry) assert((await word.inputValue()) === 'MAR', 'cancel preserves typed word');
        if (fleet) {
          await page.locator('[data-battleship="reveal"]').click();
          assert(
            (await page.locator('[data-ship]').count()) === 3,
            'fleet appears only when requested',
          );
        }
        await open();
        await restart.click();
        assert(await confirm(side).isEnabled(), 'cancel clears approvals');
        await confirm(side).press('Enter');
        await confirm(1 - side).press('Enter');
      }
      await dialog.waitFor({ state: 'hidden' });
      await pause.waitFor();
      const after = await read();
      const next = after.games[key];
      same(after.settings, before.settings, 'sound and preferences preserved');
      same(next.history, beforeGame.history, 'history preserved');
      same(next.last, beforeGame.last, 'player setup preserved');
      if (game === 'hangman') {
        await word.waitFor();
        assert((await word.inputValue()) === '', 'new word entry is empty');
        assert((await read()).games[key].active == null, 'secret no longer stored');
        same(next.proposer, beforeGame.proposer, 'same proposer');
        if (legacy) {
          assert(
            await page
              .getByRole('heading', { name: new RegExp(`Player ${next.proposer + 1}`) })
              .isVisible(),
            'legacy proposer label appears on the new word entry',
          );
        }
      } else if (game === 'battleship') {
        await page.locator('.battleship-placement[data-player-side="0"]').waitFor();
        same(next.active.options, beforeGame.active.options, 'battle options preserved');
        same(next.options, beforeGame.options, 'next-game options preserved');
        same(next.players, beforeGame.players, 'fleet players preserved');
        assert(
          next.active.boards.every(({ fleet, shots }) => !fleet && shots.length === 0),
          'fleets and shots cleared',
        );
        await verifyPrivacy();
      } else {
        const { active } = next;
        const previous = beforeGame.active;
        same(active.players, previous.players, 'names and colors preserved');
        same(active.turn, previous.first ?? previous.xPlayer, 'same starting player');
        for (const setting of [
          'first',
          'xPlayer',
          'size',
          'n',
          'spotCount',
          'initialSpots',
          'trackId',
          'track',
        ]) {
          same(active[setting], previous[setting], setting + ' preserved');
        }
        if (game === 'rabbit-race') {
          assert(active.actions.length === 0, 'actions cleared');
          same(active.bushes, previous.initialBushes, 'initial bushes restored');
          same(active.difficulty, previous.difficulty, 'path difficulty preserved');
          same(active.drawBushes, previous.drawBushes, 'bush drawing rule preserved');
          same(next.options, beforeGame.options, 'next-game options preserved');
        } else {
          assert(active.moves.length === 0, 'moves cleared');
        }
        if (active.board)
          assert(
            active.board.every((cell) => cell === null),
            'board cleared',
          );
        if (active.edges) assert(!Object.keys(active.edges).length, 'lines cleared');
        if (active.curves) same(active.spots, active.initialSpots, 'initial spots restored');
        if (active.ball) same(active.ball, kickoff, 'ball returns to kickoff');
        if (game === 'tic-tac-toe')
          same(next.session, beforeGame.session, 'session wins and draws preserved');
      }
    } catch (error) {
      throw new Error(label + ' — ' + error.message, { cause: error });
    }
  }
  if (errors.length) throw new Error(errors.join('\n'));
  return { flows: fixtures.length, assertions };
}

const baseUrl = 'http://127.0.0.1:5173';
const artifacts = 'output/playwright/restart-qa';
const session = 'restart-qa';
mkdirSync(artifacts, { recursive: true });
function cli(...args) {
  const result = spawnSync('bash', ['scripts/playwright-cli.sh', '--session', session, ...args], {
    encoding: 'utf8',
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(result.stderr || result.stdout);
  return result.stdout;
}

if (!process.argv.includes('--reuse')) cli('open', baseUrl, '--browser', 'firefox');
try {
  const args = [fixtures, storageKey, secret, kickoff, baseUrl, artifacts].map((arg) =>
    JSON.stringify(arg),
  );
  const temp = mkdtempSync(join(tmpdir(), 'paper-pencil-restart-'));
  try {
    const filename = join(temp, 'verify.js');
    writeFileSync(filename, `async (page) => (${verify})(page, ${args.join(',')})`);
    console.log(cli('--raw', 'run-code', '--filename', filename).trim());
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
} finally {
  if (!process.argv.includes('--reuse')) cli('close');
}
