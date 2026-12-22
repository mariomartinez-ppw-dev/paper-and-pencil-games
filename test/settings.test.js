import assert from 'node:assert/strict';
import test from 'node:test';

import { setLocale } from '../src/i18n.js';
import { renderSettings } from '../src/screens/static.js';

const settings = {
  language: 'auto',
  theme: 'system',
  skipPlayerSetup: false,
  sound: true,
  ambient: true,
  vibration: false,
};

test('renders the global player setup preference and associates its help', () => {
  setLocale('en');
  const disabled = renderSettings(settings);
  const enabled = renderSettings({ ...settings, skipPlayerSetup: true });

  assert.match(
    disabled,
    /Skip player setup<input type="checkbox" data-setting="skipPlayerSetup" aria-describedby="settings-skipPlayerSetup-description">/,
  );
  assert.match(disabled, /id="settings-skipPlayerSetup-description">Skips player setup/);
  assert.match(enabled, /data-setting="skipPlayerSetup" checked/);
});

test('renders the three help texts in English and Spanish', () => {
  setLocale('en');
  const english = renderSettings(settings);
  assert.equal((english.match(/class="setting-description"/g) ?? []).length, 3);
  assert.match(english, /Plays soft classroom sounds in the background\./);
  assert.match(english, /Importing replaces your current data\./);
  assert.match(
    english,
    /data-setting="ambient" checked aria-describedby="settings-ambient-description"/,
  );
  for (const action of ['export', 'import']) {
    assert.ok(
      english.includes(`data-action="${action}" aria-describedby="settings-data-description"`),
    );
  }

  setLocale('es');
  const spanish = renderSettings(settings);
  assert.match(spanish, /Omite la selección de jugadores y usa los últimos datos/);
  assert.match(spanish, /Reproduce de fondo sonidos suaves de un salón de clases\./);
  assert.match(spanish, /Al importar se reemplazan tus datos actuales\./);
  setLocale('en');
});

test('keeps the ambience help associated alongside the muted note', () => {
  const muted = renderSettings({ ...settings, sound: false });
  assert.match(
    muted,
    /data-setting="ambient" checked disabled aria-describedby="settings-ambient-description settings-sound-disabled"/,
  );
  assert.match(muted, /id="settings-ambient-description">/);
  assert.match(muted, /id="settings-sound-disabled" class="sound-disabled-note">/);
});

test('only renders vibration when supported and reflects the saved preference', () => {
  const saved = { ...settings, vibration: true };
  assert.doesNotMatch(renderSettings(saved), /data-setting="vibration"/);
  assert.match(
    renderSettings(saved, { vibrationSupported: true }),
    /data-setting="vibration" checked/,
  );
  assert.match(renderSettings(settings, { vibrationSupported: true }), /data-setting="vibration">/);
});
