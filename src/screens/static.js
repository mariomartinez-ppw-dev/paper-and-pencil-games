export function renderSettings(settings) {
  const themes = ['system', 'light', 'dark']
    .map(
      (theme) =>
        `<option ${settings.theme === theme ? 'selected' : ''} value="${theme}">${theme}</option>`,
    )
    .join('');
  const toggles = [
    ['sound', 'Pencil sounds'],
    ['ambient', 'Classroom ambience'],
    ['vibration', 'Vibration'],
  ]
    .map(
      ([key, label]) =>
        `<label>${label}<input type="checkbox" data-setting="${key}" ${settings[key] ? 'checked' : ''}></label>`,
    )
    .join('');

  return `<h2>Settings</h2><div class="settings"><label>Theme <select data-setting="theme">${themes}</select></label>${toggles}<button data-action="export">Export history</button><button data-action="menu">Back</button></div>`;
}

export function renderRules() {
  return '<section class="static-page"><h2>How to Play</h2><p>Take turns drawing one line between two adjacent dots. Complete a box to score one point and play again. Keep going as long as you complete boxes. The player with the most boxes wins.</p><button data-action="menu">Back</button></section>';
}

export function renderCredits() {
  return '<section class="static-page"><h2>Credits</h2><p>Dots &amp; Boxes · Prototype 0.4</p><p>Inspired by traditional pencil-and-paper games. Colors inspired by the PICO-8 palette. Pencil sounds recorded by Mario Martinez and played with Web Audio. Classroom ambience: Ambient Classroom Chatter by doom.blu (Freesound #636033).</p><button data-action="menu">Back</button></section>';
}
