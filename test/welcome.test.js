import assert from 'node:assert/strict';
import test from 'node:test';

import { setLocale } from '../src/i18n.js';
import { renderWelcome } from '../src/screens/welcome.js';

test('offers classroom ambience without enabling it by default', () => {
  setLocale('es');
  const html = renderWelcome({ ambient: false });

  assert.match(html, /aria-label="Ambiente de aula" aria-pressed="false"/);
  assert.match(html, /Ambiente de aula: .*Desactivado/);
  assert.match(html, /Juegos de papel y lápiz/);
  assert.match(html, /Los juegos de las últimas páginas del cuaderno\./);
  assert.match(html, /Abrir el cuaderno/);
});

test('offers to quiet active classroom ambience', () => {
  setLocale('en');
  const html = renderWelcome({ ambient: true });

  assert.match(html, /aria-label="Classroom ambience" aria-pressed="true"/);
  assert.match(html, /Classroom ambience: .*On/);
  assert.match(html, /Paper & Pencil Games/);
  assert.match(html, /The games from the back of your notebook\./);
  assert.match(html, /Open the notebook/);
});

test('shows classroom ambience as off when global sound is disabled', () => {
  setLocale('en');
  const html = renderWelcome({ ambient: true, sound: false });

  assert.match(html, /aria-pressed="false" disabled aria-describedby="welcome-sound-disabled"/);
  assert.match(html, /Classroom ambience: .*Off/);
});
