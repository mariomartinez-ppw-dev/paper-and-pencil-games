import { doodles } from '../constants.js';

export function renderMenu(hasActiveGame) {
  return `<div class="center">${doodles}<h1>Dots &amp; Boxes</h1><p class="note">Two pencils. One page.</p><div class="menu">${hasActiveGame ? '<button data-action="resume">Resume Game</button>' : ''}<button data-action="new">New Game</button><button data-action="players">Players & Scores</button><button data-action="rules">How to Play</button><button data-action="settings">Settings</button><button data-action="credits">Credits</button></div></div>`;
}
