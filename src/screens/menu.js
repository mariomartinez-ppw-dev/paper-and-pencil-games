const paperPages = [
  {
    crease: { x: 57, y: -9, height: 116, angle: 12 },
    texture: 'water-ring',
    marks: [
      { type: 'note', content: 'p. 12   /   7 × 8 = 5…', x: 4, y: 7, size: 15, angle: -10 },
      { type: 'sketch', content: 'star', x: 88, y: 24, size: 27, angle: 8 },
      { type: 'note', content: 'don’t forget homew…', x: 55, y: 93, size: 15, angle: 7 },
    ],
  },
  {
    crease: { x: 19, y: 4, height: 108, angle: -8 },
    texture: 'corner-fold',
    marks: [
      { type: 'sketch', content: 'cloud', x: 5, y: 9, size: 43, angle: -5 },
      { type: 'note', content: 'M. + ?', x: 78, y: 20, size: 17, angle: 9 },
      { type: 'sketch', content: 'butterfly', x: 82, y: 88, size: 34, angle: -12 },
      { type: 'note faded', content: 'frid…', x: 7, y: 91, size: 14, angle: -4 },
    ],
  },
  {
    crease: { x: 76, y: -7, height: 119, angle: 7 },
    texture: 'erased-smudge',
    marks: [
      { type: 'note', content: '12, 24, 48, …', x: 8, y: 8, size: 15, angle: -7 },
      { type: 'sketch', content: 'sun', x: 86, y: 23, size: 33, angle: 3 },
      { type: 'sketch', content: 'boxes', x: 4, y: 87, size: 42, angle: 6 },
      { type: 'note crossed', content: 'Alex', x: 68, y: 94, size: 16, angle: -5 },
    ],
  },
  {
    crease: { x: 38, y: 8, height: 103, angle: -13 },
    texture: 'worn-edge',
    marks: [
      { type: 'note', content: 'bring colors', x: 6, y: 8, size: 15, angle: -8 },
      { type: 'sketch', content: 'moon', x: 87, y: 22, size: 29, angle: 11 },
      { type: 'sketch', content: 'leaf', x: 5, y: 89, size: 37, angle: -15 },
      { type: 'note', content: '*  *   ?', x: 72, y: 94, size: 16, angle: 5 },
    ],
  },
  {
    crease: { x: 68, y: 2, height: 111, angle: -5 },
    texture: 'water-ring-low',
    marks: [
      { type: 'note faded', content: 'page 34', x: 6, y: 8, size: 14, angle: -6 },
      { type: 'sketch', content: 'half-sun', x: 92, y: 24, size: 36, angle: -2 },
      { type: 'note', content: '3 + 9 +', x: 5, y: 92, size: 16, angle: 8 },
    ],
  },
];

const sketches = {
  star: '<svg viewBox="0 0 48 48"><path d="M25 5l4 13 13 1-11 8 4 13-11-8-11 8 4-13-11-8 14-1z"/></svg>',
  cloud:
    '<svg viewBox="0 0 64 38"><path d="M3 29c7 2 10-1 11-5-1-7 8-11 13-6 5-13 22-7 21 4 12-2 15 12 7 14-11 2-36-1-52-7"/></svg>',
  butterfly:
    '<svg viewBox="0 0 56 48"><path d="M27 22C19 4 5 7 8 19c2 7 10 8 19 7M29 22C38 6 51 10 48 21c-2 6-10 7-19 5M27 25c-7 2-14 8-9 14 4 5 9-4 10-11M30 25c7 3 13 9 8 15-4 4-8-5-9-12M28 18c-1 9 0 17 2 25"/></svg>',
  sun: '<svg viewBox="0 0 54 54"><path d="M19 27c0-12 17-13 18-1 1 11-16 13-18 1M27 3v9M27 42v8M4 27h9M41 27h9M10 10l7 7M38 38l6 6M44 9l-7 8"/></svg>',
  boxes:
    '<svg viewBox="0 0 60 48"><path d="M7 7h18M35 7h18M7 24h18M35 24h18M7 41h18M35 41h18M7 7v13M30 7v13M53 7v13M7 28v13M30 24v17"/><g class="sketch-dots"><circle cx="7" cy="7" r="1.5"/><circle cx="30" cy="7" r="1.5"/><circle cx="53" cy="7" r="1.5"/><circle cx="7" cy="24" r="1.5"/><circle cx="30" cy="24" r="1.5"/><circle cx="53" cy="24" r="1.5"/><circle cx="7" cy="41" r="1.5"/><circle cx="30" cy="41" r="1.5"/><circle cx="53" cy="41" r="1.5"/></g></svg>',
  moon: '<svg viewBox="0 0 48 52"><path d="M35 5c-20 5-22 34 0 41C10 53 2 17 22 7c5-3 10-3 13-2z"/></svg>',
  leaf: '<svg viewBox="0 0 58 46"><path d="M5 39C11 13 31 6 52 7 45 29 27 40 6 40M9 37c13-10 22-16 37-25M23 27l-1-11M32 21l7 7"/></svg>',
  'half-sun':
    '<svg viewBox="0 0 54 54"><path d="M16 30c2-13 20-13 22 0M27 5v9M7 20l8 4M47 20l-8 4M13 8l7 8M41 8l-7 8"/></svg>',
};

function jitter(random, amount) {
  return (random() * 2 - 1) * amount;
}

function styleFor(mark, random) {
  const x = mark.x + jitter(random, 2.5);
  const y = mark.y + jitter(random, 1.5);
  const size = mark.size * (0.92 + random() * 0.16);
  const angle = mark.angle + jitter(random, 3);
  return `--mark-x:${x.toFixed(2)}%;--mark-y:${y.toFixed(2)}%;--mark-size:${size.toFixed(2)}px;--mark-angle:${angle.toFixed(2)}deg`;
}

function renderMark(mark, random) {
  const content = mark.type.includes('sketch') ? sketches[mark.content] : mark.content;
  return `<span class="paper-mark ${mark.type}" style="${styleFor(mark, random)}">${content}</span>`;
}

export function renderPaperDetails(random = Math.random) {
  const page = paperPages[Math.floor(random() * paperPages.length)];
  const creaseX = page.crease.x + jitter(random, 3);
  const creaseAngle = page.crease.angle + jitter(random, 2);
  const creaseStyle = `--crease-x:${creaseX.toFixed(2)}%;--crease-y:${page.crease.y}%;--crease-height:${page.crease.height}%;--crease-angle:${creaseAngle.toFixed(2)}deg`;
  const marks = page.marks.map((mark) => renderMark(mark, random)).join('');
  return `<div class="paper-details" aria-hidden="true"><span class="paper-crease" style="${creaseStyle}"></span><span class="paper-texture ${page.texture}"></span>${marks}</div>`;
}

export function renderMenu(hasActiveGame, random = Math.random) {
  return `<div class="center menu-page">${renderPaperDetails(random)}<h1>Dots &amp; Boxes</h1><p class="note">Two pencils. One page.</p><div class="menu">${hasActiveGame ? '<button data-action="resume">Resume Game</button>' : ''}<button data-action="new">New Game</button><button data-action="players">Players & Scores</button><button data-action="rules">How to Play</button><button data-action="settings">Settings</button><button data-action="credits">Credits</button></div></div>`;
}
