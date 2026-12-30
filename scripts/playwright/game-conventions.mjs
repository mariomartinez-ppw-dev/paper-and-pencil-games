import { spawn, spawnSync } from 'node:child_process';
import { games } from '../../src/games/registry.js';
import { setLocale, t } from '../../src/i18n.js';
import { storageKey } from '../../src/state/app-store.js';
import { makeFixture, makeRacetrackFinishFixture } from './game-fixtures.mjs';

const base = 'http://127.0.0.1:5173';
const session = `game-conventions-${process.pid}`;
const registered = games.filter(({ status }) => status === 'available');
const faceToFaceGames = [
  'dots-and-boxes',
  'tic-tac-toe',
  'hex',
  'sprouts',
  'paper-soccer',
  'racetrack',
];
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
    alternate: faceToFaceGames.includes(id) ? makeFixture(id, 1, phase, false) : null,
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

async function verify(
  page,
  { base, fixtures, portraitLimits, storageKey, faceToFaceGames, raceFinish },
) {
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
    [360, 640],
    [320, 568],
    [320, 480],
    [568, 320],
    [1280, 900],
  ];
  for (const [width, height] of viewports) {
    const viewport = `${width}x${height}`;
    await page.setViewportSize({ width, height });
    for (const { id, entryPath, phase, opening, alternate, progressed } of fixtures) {
      const faceToFace = faceToFaceGames.includes(id);
      if (
        width > 390 &&
        !['racetrack', 'four-in-a-row', 'rabbit-race'].includes(id) &&
        !(viewport === '568x320' && faceToFace)
      )
        continue;
      const tag = `${id}/${phase}`;
      const live = phase === 'enter' ? 'enter' : 'play';
      const navigateFixture = async (fixture, name, theme = 'light') => {
        await setStore({
          ...fixture.store,
          settings: {
            ...fixture.store.settings,
            theme,
          },
        });
        await page.goto(
          `${base}/?conventions=${viewport}-${id}-${phase}-${name}#${entryPath}/${live}`,
        );
        await gameOptions.waitFor({ state: 'attached' });
        await pause.waitFor();
      };
      await navigateFixture(opening, 'opening', viewport === '568x320' ? 'dark' : 'light');
      assert((await pause.count()) === 1, `${tag}: one pause button`);
      if (faceToFace && ['390x844', '360x640', '568x320'].includes(viewport)) {
        const board = await page.locator('.game > .boardwrap').boundingBox();
        assert(board.width > width / 4, `${tag} ${viewport}: board has room between the panels`);
        assert(
          (await page.locator('.player-turn button.color-trigger:has(> .chip)').count()) === 2 &&
            (await page.locator('.player button[data-action=open-game-options]').count()) === 0,
          `${tag}: both ink selectors remain in the panels and pause is separate`,
        );
        const statuses = await page
          .locator('.player-turn .player-details > small')
          .evaluateAll((items) =>
            items.map((item) => {
              const style = globalThis.getComputedStyle(item);
              return {
                text: item.textContent,
                style: [style.color, style.fontWeight, style.fontSize],
              };
            }),
          );
        assert(
          statuses
            .map(({ text }) => text)
            .sort()
            .join('|') === 'Waiting|Your turn' &&
            JSON.stringify(statuses[0].style) === JSON.stringify(statuses[1].style),
          `${tag}: Your turn and Waiting share the original status style`,
        );
        const button = await pause.boundingBox();
        assert(
          (await pause.textContent()).trim() === 'Pause game' &&
            (await page.locator('.game > .tools > .game-options-trigger:not(.compact)').count()) ===
              1 &&
            button.height >= 44 &&
            button.y >= board.y + board.height - 0.5,
          `${tag} ${viewport}: shared pause is below the board`,
        );
        assert(
          (await page
            .locator('.player-turn-outline path')
            .evaluate((path) => globalThis.getComputedStyle(path).strokeWidth)) === '3px',
          `${tag}: active-player outline uses the 3px weight`,
        );
        await pause.press('Enter');
        await gameOptions.waitFor();
        await gameOptions.locator('[data-action=close-game-options]').press('Enter');
        await gameOptions.waitFor({ state: 'hidden' });
        assert(
          await pause.evaluate((el) => el === globalThis.document.activeElement),
          `${tag}: focus returns to the pause button`,
        );
      }
      if (faceToFace && viewport === '360x640') {
        const bounds = () =>
          page
            .locator(
              '.player-turn, .player-turn .player-name > span, .player-turn .color-trigger, .player-turn .chip, .player-turn .player-details > small, .player-turn > .score, .player-turn > .race-speed, .game > .tools > .game-options-trigger',
            )
            .evaluateAll((items) =>
              items.map((item) => {
                const { x, y, width, height } = item.getBoundingClientRect();
                return [x, y, width, height];
              }),
            );
        const sameBounds = (before, after) =>
          before.length === after.length &&
          after.every((box, index) =>
            box.every((value, coordinate) => Math.abs(value - before[index][coordinate]) < 0.5),
          );
        const framesFit = () =>
          page
            .locator('.player-turn')
            .evaluateAll((frames) =>
              frames.every(
                (frame) =>
                  frame.scrollWidth <= frame.clientWidth + 1 &&
                  frame.scrollHeight <= frame.clientHeight + 1,
              ),
            );
        const before = await bounds();
        await page.locator('.turn-cue-pulse').waitFor();
        assert(await framesFit(), `${tag}: turn text fits at 360px`);
        for (const side of [0, 1]) {
          const color = page.locator(`.player-turn .color-trigger[data-i="${side}"]`);
          const dot = color.locator('.chip');
          const button = await color.boundingBox();
          assert(button.width >= 48 && button.height >= 48, `${tag}: side ${side} color hit area`);
          assert(
            (await dot.evaluate((item) => globalThis.getComputedStyle(item).width)) === '22px',
            `${tag}: side ${side} dot remains small`,
          );
          await dot.click();
          const selector = page.locator(`#${await color.getAttribute('aria-controls')}`);
          await selector.waitFor();
          const rotation = await selector.evaluate(
            (item) => globalThis.getComputedStyle(item.closest('.player')).transform,
          );
          assert(
            rotation === (side ? 'matrix(-1, 0, 0, -1, 0, 0)' : 'none'),
            `${tag}: selector faces side ${side}`,
          );
          const previousColor = await dot.evaluate(
            (item) => globalThis.getComputedStyle(item).backgroundColor,
          );
          await selector.locator('.color-option[aria-pressed="false"]').first().click();
          await selector.waitFor({ state: 'hidden' });
          assert(
            (await dot.evaluate((item) => globalThis.getComputedStyle(item).backgroundColor)) !==
              previousColor,
            `${tag}: selected color updates the dot for side ${side}`,
          );
        }
        if (id === 'dots-and-boxes') {
          await page.locator('[data-edge]').first().press('Enter');
          await page.locator('[data-turn-cue$="/1"].turn-cue-pulse').waitFor();
          assert(
            sameBounds(before, await bounds()),
            `${tag}: player areas stay in place after a move`,
          );
        }
        if (id === 'tic-tac-toe') {
          await page.evaluate(() => {
            const prototype = globalThis.SVGElement.prototype;
            const animate = prototype.animate;
            let completedStrokes = 0;
            prototype.animate = function (...args) {
              const animation = animate.apply(this, args);
              if (this.matches('.ttt-mark path')) {
                animation.finished.then(
                  () => completedStrokes++,
                  () => {},
                );
              }
              return animation;
            };
            const observer = new globalThis.MutationObserver((records) => {
              for (const { target } of records) {
                if (!target.matches('[data-turn-cue$="/1"].turn-cue-pulse')) continue;
                target.dataset.completedCueStrokes = completedStrokes;
                prototype.animate = animate;
                observer.disconnect();
                break;
              }
            });
            observer.observe(globalThis.document.querySelector('#app'), {
              subtree: true,
              attributes: true,
              attributeFilter: ['class'],
            });
          });
          await page.locator('.ttt-cell[data-cell="0"]').press('Enter');
          const cue = page.locator('[data-completed-cue-strokes]');
          await cue.waitFor();
          assert(
            (await cue.getAttribute('data-completed-cue-strokes')) === '2',
            `${tag}: board pulse waits for both X strokes`,
          );
        }
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await navigateFixture(alternate, 'other-turn', 'dark');
        const after = await bounds();
        assert(
          sameBounds(before, after),
          `${tag}: player areas keep their sizes and positions across turns (${JSON.stringify([before, after])})`,
        );
        assert(await framesFit(), `${tag}: other player's turn text fits at 360px`);
        const strength = await page
          .locator('[data-turn-cue]')
          .evaluate((el) =>
            globalThis.getComputedStyle(el).getPropertyValue('--turn-cue-strength').trim(),
          );
        assert(
          strength === '0.38' && (await page.locator('.turn-cue-pulse').count()) === 0,
          `${tag}: reduced motion shows a static tint`,
        );
        await page.emulateMedia({ reducedMotion: 'no-preference' });
      }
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
        assert(
          track.width > 0 && track.height > 0 && track.y >= 0 && track.y + track.height <= height,
          `${tag} ${viewport}: track fits and remains visible`,
        );
        if (['390x844', '320x480', '568x320'].includes(viewport)) {
          await navigateFixture(raceFinish, 'finish');
          const track = page.locator('.race-board');
          const before = await track.boundingBox();
          await page.locator(`[data-race-target="${raceFinish.finish}"]`).press('Enter');
          const resultDialog = page.locator('#game-result[open]');
          await resultDialog.waitFor();
          await resultDialog.locator('[data-action=view-final-board]').first().press('Enter');
          await resultDialog.waitFor({ state: 'hidden' });
          const after = await track.boundingBox();
          assert(
            Object.keys(before).every((key) => Math.abs(before[key] - after[key]) < 0.5),
            `${tag} ${viewport}: finishing leaves the track fixed (${JSON.stringify([before, after])})`,
          );
        }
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
  const options = JSON.stringify({
    base,
    fixtures,
    portraitLimits,
    storageKey,
    faceToFaceGames,
    raceFinish: makeRacetrackFinishFixture(),
  });
  const output = cli('--raw', 'run-code', `async (page) => (${verify})(page, ${options})`);
  console.log(output.trim());
} finally {
  try {
    cli('close');
  } finally {
    vite?.kill();
  }
}
