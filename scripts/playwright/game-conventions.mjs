import { spawn, spawnSync } from 'node:child_process';
import { games } from '../../src/games/registry.js';
import { setLocale, t } from '../../src/i18n.js';
import { storageKey } from '../../src/state/app-store.js';
import { makeFixture } from './game-fixtures.mjs';

const base = 'http://127.0.0.1:5173';
const session = `game-conventions-${process.pid}`;
const registered = games.filter(({ status }) => status === 'available');
const fixtures = registered.flatMap(({ id, entryPath, descriptionKey }) => {
  const phases =
    id === 'battleship' ? ['fleet', 'battle'] : id === 'hangman' ? ['enter', 'play'] : ['play'];
  const descriptions = {};
  for (const locale of ['en', 'es']) {
    setLocale(locale);
    descriptions[locale] = t(descriptionKey);
    if (!descriptions[locale]?.trim() || descriptions[locale] === descriptionKey) {
      throw new Error(`${id}: missing ${locale} description`);
    }
  }
  return phases.map((phase) => ({
    id,
    entryPath,
    phase,
    descriptions,
    opening: makeFixture(id, 0, phase, false),
    progressed: makeFixture(id, 0, phase, true),
  }));
});

// Maximum of page and #app vertical overflow in the existing shorter portrait layouts.
const portraitLimits = {
  '320x568': { 'dots-and-boxes': 6, 'battleship/battle': 8, 'paper-soccer': 87 },
  '320x480': {
    'dots-and-boxes': 82,
    'tic-tac-toe': 80,
    sprouts: 38,
    'battleship/battle': 96,
    'paper-soccer': 175,
  },
};

async function verify(page, { base, fixtures, portraitLimits, storageKey }) {
  let assertions = 0;
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  function assert(condition, message) {
    if (!condition) throw new Error(message);
    assertions++;
  }
  const gameIds = [...new Set(fixtures.map(({ id }) => id))];
  const gameOptions = page.locator('#game-options[data-options-menu=false]');
  const pause = page.locator('[data-action=open-game-options]');
  const setStore = (store) =>
    page.evaluate(
      ({ storageKey, store }) => {
        localStorage.clear();
        sessionStorage.clear();
        localStorage.setItem(storageKey, JSON.stringify(store));
      },
      { storageKey, store },
    );
  const readStore = () => page.evaluate((key) => JSON.parse(localStorage.getItem(key)), storageKey);
  const layout = (locator) =>
    locator.evaluateAll((items) => {
      const rows = new Map();
      const sizes = new Set();
      for (const item of items) {
        const bounds = item.getBoundingClientRect();
        const top = Math.round(bounds.top);
        rows.set(top, (rows.get(top) ?? 0) + 1);
        sizes.add(`${Math.round(bounds.width)}×${Math.round(bounds.height)}`);
      }
      return { rows: [...rows.values()], sizes: sizes.size };
    });
  await page.goto(`${base}/#/games`);
  await page.setViewportSize({ width: 390, height: 844 });
  const icons = new Map();
  for (const language of ['en', 'es']) {
    await setStore({ settings: { language } });
    await page.goto(`${base}/?conventions=catalog-${language}#/games`);
    const cards = page.locator('[data-action=open-game]');
    await cards.first().waitFor();
    assert((await cards.count()) === gameIds.length, 'one catalog card per registered game');
    const grid = await layout(cards);
    assert(
      grid.rows.every((count) => count <= 2) &&
        grid.rows.length === Math.ceil(gameIds.length / 2) &&
        grid.sizes === 1,
      'catalog uses uniform two-column cards',
    );
    for (const id of gameIds) {
      const entry = fixtures.find((fixture) => fixture.id === id);
      const card = cards.and(page.locator(`[data-game="${id}"]`));
      const icon = card.locator('.game-icon');
      const art = await icon.innerHTML();
      assert(
        (await icon.locator('path, circle, ellipse, line, polygon, polyline, rect').count()) > 0,
        `${id}: catalog icon has artwork`,
      );
      icons.set(id, art);
      assert(
        (await card.locator('.game-card-subtitle').innerText()) === entry.descriptions[language],
        `${id}: localized catalog description matches the registry`,
      );
      await page.goto(`${base}/#/games/${id}/how-to-play`);
      const rules = page.locator('.rules-page');
      await rules.waitFor();
      const steps = rules.locator('.rules-step');
      assert(
        (await steps.count()) >= 2 && (await rules.locator('.rules-tagline').innerText()),
        `${id}: illustrated rules and objective`,
      );
      for (const step of await steps.all()) {
        assert(
          (await step.locator('.rules-illustration :is(svg, [role=img])').count()) > 0 &&
            (await step.locator('.rules-copy h3').innerText()) &&
            (await step.locator('.rules-copy p').innerText()),
          `${id}: a rules card is missing illustration or copy`,
        );
      }
      await page.goto(`${base}/#/games`);
      await cards.first().waitFor();
    }
  }

  const viewports = [
    [390, 844],
    [320, 568],
    [320, 480],
    [568, 320],
    [1280, 900],
  ];
  for (const [width, height] of viewports) {
    const viewport = `${width}x${height}`;
    await page.setViewportSize({ width, height });
    for (const { id, entryPath, phase, opening, progressed } of fixtures) {
      if (width > 390 && !['racetrack', 'four-in-a-row', 'rabbit-race'].includes(id)) continue;
      const tag = `${id}/${phase}`;
      const live = phase === 'enter' ? 'enter' : 'play';
      const navigateFixture = async (fixture, name) => {
        await setStore(fixture.store);
        await page.goto(
          `${base}/?conventions=${viewport}-${id}-${phase}-${name}#${entryPath}/${live}`,
        );
        await gameOptions.waitFor({ state: 'attached' });
        await pause.waitFor();
      };
      await navigateFixture(opening, 'opening');
      const limit = portraitLimits[viewport]?.[tag] ?? portraitLimits[viewport]?.[id] ?? 0;
      const overflow = await page.evaluate(() => {
        const page = globalThis.document.scrollingElement;
        const app = globalThis.document.querySelector('#app');
        return Math.max(
          0,
          page.scrollHeight - page.clientHeight,
          app.scrollHeight - app.clientHeight,
        );
      });
      assert(
        overflow <= limit,
        `${tag} ${viewport}: vertical overflow ${overflow}px, limit ${limit}px`,
      );
      if (id === 'racetrack') {
        const track = await page.locator('.race-board').boundingBox();
        const button = await pause.boundingBox();
        assert(
          track.width > 0 && track.height > 0 && track.y >= 0 && track.y + track.height <= height,
          `${tag} ${viewport}: track fits and remains visible`,
        );
        assert(
          button.width === 190 && button.height === 48 && button.y + button.height <= height,
          `${tag} ${viewport}: standard one-line pause button`,
        );
      }
      // Both hidden-information games include their entry phase in the layout check.
      if (viewport !== '390x844' || ['enter', 'fleet'].includes(phase)) continue;
      await navigateFixture(progressed, 'progressed');
      const before = (await readStore()).games[progressed.key];
      await pause.click();
      await gameOptions.waitFor();
      const switchButtons = gameOptions.locator('[data-action=switch-game]');
      const grid = await layout(switchButtons);
      assert(
        (await switchButtons.count()) === gameIds.length &&
          grid.rows.every((count) => count <= 4) &&
          grid.rows.length === Math.ceil(gameIds.length / 4) &&
          grid.sizes === 1,
        `${tag}: one uniform switch card per registered game`,
      );
      for (const gameId of gameIds) {
        const icon = switchButtons
          .and(page.locator(`[data-game="${gameId}"]`))
          .locator('.game-icon');
        assert(
          (await icon.innerHTML()) === icons.get(gameId),
          `${tag}: switch icon matches catalog for ${gameId}`,
        );
      }
      await gameOptions.locator('[data-action=request-restart]').click();
      const approvals = gameOptions.locator('[data-action=confirm-restart]');
      assert((await approvals.count()) === 2, `${tag}: restart requests both approvals`);
      await approvals.first().click();
      assert(
        (await approvals.first().isDisabled()) &&
          (await approvals.last().isEnabled()) &&
          JSON.stringify((await readStore()).games[progressed.key]) === JSON.stringify(before),
        `${tag}: one approval preserves progress`,
      );
      await approvals.last().click();
      await gameOptions.waitFor({ state: 'hidden' });
      const restarted = (await readStore()).games[progressed.key];
      assert(
        JSON.stringify(restarted) !== JSON.stringify(before) &&
          JSON.stringify(restarted.history) === JSON.stringify(before.history),
        `${tag}: both approvals restart and preserve history`,
      );
    }
  }
  assert(errors.length === 0, errors.join('\n'));
  return { games: gameIds.length, assertions };
}

function cli(...args) {
  const run = spawnSync('bash', ['scripts/playwright-cli.sh', '--session', session, ...args], {
    encoding: 'utf8',
  });
  if (run.error) throw run.error;
  if (run.status !== 0) throw new Error(run.stderr || run.stdout);
  return run.stdout;
}

async function serverReady() {
  return fetch(`${base}/src/games/registry.js`)
    .then(async (response) => response.ok && (await response.text()).includes('gameIds'))
    .catch(() => false);
}

let vite;
try {
  if (!(await serverReady())) {
    vite = spawn('npm', ['run', 'dev:qa'], { stdio: 'inherit' });
    const deadline = Date.now() + 10_000;
    while (!(await serverReady())) {
      if (vite.exitCode !== null || Date.now() > deadline) throw new Error('Vite did not start');
      await new Promise((resolve) => setTimeout(resolve, 150));
    }
  }
  cli('open', base, '--browser', 'firefox');
  const options = JSON.stringify({ base, fixtures, portraitLimits, storageKey });
  const output = cli('--raw', 'run-code', `async (page) => (${verify})(page, ${options})`);
  console.log(output.trim());
} finally {
  try {
    cli('close');
  } finally {
    vite?.kill();
  }
}
