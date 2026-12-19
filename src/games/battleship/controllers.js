import { fire, placeFleet } from './Game.js';

/** @typedef {ReturnType<typeof import('./views.js').viewFor>} PlayerView */
/** @typedef {import('./Game.js').Action} Action */
/** @typedef {(action: Action) => boolean} SubmitAction */
/** @typedef {{update(view: PlayerView, submit: SubmitAction): void}} Controller */

/**
 * The session supplies only the bound player's view and accepts or rejects actions.
 * Other controllers can choose or relay actions through the same contract.
 * @implements {Controller}
 */
export class LocalHuman {
  #player;
  #submit;

  /** @param {PlayerView} view @param {SubmitAction} submit */
  update(view, submit) {
    this.#player = view.player;
    this.#submit = submit;
  }

  /** @param {import('./fleet.js').Ship[]} ships */
  placeFleet(ships) {
    return this.#submit?.(placeFleet(this.#player, ships)) ?? false;
  }

  /** @param {number} cell */
  fire(cell) {
    return this.#submit?.(fire(this.#player, cell)) ?? false;
  }
}
