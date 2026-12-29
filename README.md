# Neon Fall

A browser-based space-survival arcade game built with React, TypeScript, Vite, and a canvas game engine.

## Requirements

- Node.js 22
- npm

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (the development server uses localhost by default).

## Controls

- Move: drag on the playfield, or use `←` / `→` or `A` / `D`.
- Pause or resume: `P` or `Esc`.
- Sound: `M`.
- Firing is automatic during a run.

## Checks

```bash
npm run lint
npm test
npm run build
```

The test suite covers game-rule calculations, progression scaling, upgrade selection, collision helpers, and responsive arena layout.

## GitHub Pages

The repository includes a GitHub Pages deployment workflow. Vite is configured with the `/neon-fall/` base path for the project site.

## Development security

The Vite development server is intentionally bound to localhost by default. Do not expose a development server to an untrusted network. Keep real API keys and deployment secrets out of the repository.
