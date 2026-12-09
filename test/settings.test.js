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

test('renders the global player setup preference', () => {
  setLocale('en');
  const disabled = renderSettings(settings);
  const enabled = renderSettings({ ...settings, skipPlayerSetup: true });

  assert.match(
    disabled,
    /Skip player setup<input type="checkbox" data-setting="skipPlayerSetup" >/,
  );
  assert.match(enabled, /data-setting="skipPlayerSetup" checked/);
});
