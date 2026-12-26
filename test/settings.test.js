import assert from 'node:assert/strict';
import test from 'node:test';

import { setLocale } from '../src/i18n.js';
import { renderCredits, renderSettings } from '../src/screens/static.js';

const settings = {
  language: 'auto',
  theme: 'system',
  paper: 'ruled',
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
    /id="settings-skipPlayerSetup-label">Skip player setup<\/span><span class="setting-description" id="settings-skipPlayerSetup-description">Reuses each game's last players<\/span>/,
  );
  assert.match(
    disabled,
    /data-setting="skipPlayerSetup" aria-labelledby="settings-skipPlayerSetup-label" aria-describedby="settings-skipPlayerSetup-description"/,
  );
  assert.match(enabled, /data-setting="skipPlayerSetup" checked/);
});

test('renders the three help texts in English and Spanish', () => {
  setLocale('en');
  const english = renderSettings(settings);
  assert.equal((english.match(/class="setting-description"/g) ?? []).length, 3);
  assert.match(english, /Soft sounds in the background/);
  assert.match(
    english,
    /id="settings-about">About<\/h3>\s*<button[^>]*data-action="credits">Credits/,
  );
  assert.match(renderCredits(), /data-action="settings">Back/);
  assert.match(
    english,
    /<\/div>\s*<p class="setting-description" id="settings-data-description">Importing replaces your current data\./,
  );
  assert.match(
    english,
    /data-setting="ambient" checked aria-labelledby="settings-ambient-label" aria-describedby="settings-ambient-description"/,
  );
  for (const action of ['export', 'import']) {
    assert.ok(
      english.includes(`data-action="${action}" aria-describedby="settings-data-description"`),
    );
  }

  setLocale('es');
  const spanish = renderSettings(settings);
  assert.match(spanish, /Reutiliza los últimos jugadores de cada juego/);
  assert.match(spanish, /Sonidos suaves de fondo/);
  assert.match(
    spanish,
    /id="settings-about">Acerca de<\/h3>\s*<button[^>]*data-action="credits">Créditos/,
  );
  assert.match(spanish, /Al importar se reemplazan tus datos actuales\./);
  setLocale('en');
});

test('keeps the ambience help associated alongside the muted note', () => {
  const muted = renderSettings({ ...settings, sound: false });
  assert.match(
    muted,
    /data-setting="ambient" checked disabled aria-labelledby="settings-ambient-label" aria-describedby="settings-ambient-description settings-sound-disabled"/,
  );
  assert.match(muted, /id="settings-ambient-description">/);
  assert.match(muted, /id="settings-sound-disabled" class="sound-disabled-note">/);
});

test('renders Paper collapsed with the saved preview and six radio choices', () => {
  const html = renderSettings(settings);
  assert.match(html, /aria-expanded="false" aria-controls="settings-paper-choices"/);
  assert.match(html, /class="paper-swatch" data-paper="ruled"/);
  assert.match(html, /id="settings-paper-name">Ruled<\/span>/);
  assert.match(html, /id="settings-paper-choices" aria-labelledby="settings-paper-label" hidden/);
  assert.equal((html.match(/type="radio" name="paper"/g) ?? []).length, 6);
  assert.match(html, /data-setting="paper" value="ruled" checked/);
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
