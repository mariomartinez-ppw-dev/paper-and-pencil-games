import assert from 'node:assert/strict';
import test from 'node:test';

import { setLocale } from '../src/i18n.js';
import { renderWelcome } from '../src/screens/welcome.js';

test('offers classroom ambience without enabling it by default', () => {
  setLocale('es');
  const html = renderWelcome({ ambient: false });

  assert.match(html, /aria-label="Ambiente de aula" aria-pressed="false">Escuchar el aula/);
  assert.match(html, /Los juegos de siempre, para volver a jugarlos juntos\./);
});

test('offers to quiet active classroom ambience', () => {
  setLocale('en');
  const html = renderWelcome({ ambient: true });

  assert.match(html, /aria-label="Classroom ambience" aria-pressed="true">Quiet the classroom/);
});
