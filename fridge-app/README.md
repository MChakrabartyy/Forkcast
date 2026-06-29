# Forkcast — app source

This is the application code. For the project overview, screenshots, architecture, and roadmap, see the [root README](../README.md).

## Quick start

```bash
npm install
npm run dev
```

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Vite dev server with HMR |
| `npm run build` | `tsc -b` type-check, then production build to `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | oxlint |

## Adding UI components

This project uses shadcn/ui (Nova preset). Add primitives with:

```bash
npx shadcn@latest add <component-name>
```

Verify it actually writes to `src/components/ui/` and not a stray `@/` directory at the repo root — the path-alias resolution has misfired before on this machine.
