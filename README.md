# Paper & Pencil Games 0.4 — Vite

Requires Node.js 24+, 22.13+, or 20.19+ and npm. Odd-numbered, non-LTS Node.js releases are not supported.

```sh
npm install
npm run dev
```

Open http://localhost:5173 (or the URL Vite prints). Edit the source in VS Code; Vite updates the browser automatically. For a phone on the same Wi-Fi, use the Network URL printed by Vite; firewall/WSL networking may need configuration.

The app uses hash routes such as `#/games`, `#/games/dots-and-boxes/play`, and
`#/games/tic-tac-toe/play`. Hash routing keeps refreshes and deep links working on static hosting
without server-side rewrite rules. Application code is organized under `src/`: global screens render
the catalog and application settings, `games/` registers the Dots & Boxes and Tic-Tac-Toe modules,
`state/` owns persistence, `services/` contains browser integrations, and `game/` retains the
Dots & Boxes model and board rendering compatibility paths.

```sh
npm run build
npm run preview
```

Preview at http://localhost:4173. Publish only `dist/` to static HTTPS hosting (e.g. GitHub Pages via Actions). The build generates a versioned offline cache list. Service worker registration is disabled in development to avoid stale assets. PWA installation and offline features need HTTPS or localhost. Browser data is origin-specific (host and port); export from the old version if needed. Import is not implemented.

Pencil sounds were recorded by Mario Martinez for this project. Classroom audio: Ambient Classroom Chatter by doom.blu (Freesound #636033), supplied MP3 retained unchanged. No frameworks or runtime dependencies.

The irregular button frame is adapted from DoodleCSS's MIT-licensed `button.svg` by Chris McCormick.
