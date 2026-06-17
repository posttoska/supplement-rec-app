# supplement-rec — frontend

React 19 + Vite 7 + TypeScript + Tailwind 4 SPA.

## Develop

```bash
npm install
npm run dev
```

Opens on `http://localhost:5173`.

## Scripts

- `npm run dev` — Vite dev server with HMR
- `npm run build` — type-check (`tsc -b`) + production build
- `npm run preview` — preview the production build
- `npm run lint` — ESLint flat config
- `npm run typecheck` — TypeScript noEmit pass

## Stack

| Concern | Library |
|---------|---------|
| Build | Vite 7 |
| UI | React 19 + TypeScript 5.9 (strict) |
| Styling | Tailwind CSS 4 (via `@tailwindcss/vite`) |
| Routing | React Router 7 |
| Server cache | TanStack Query 5 |
| UI state | Zustand 5 |
| Forms | React Hook Form 7 + zod |
| HTTP | axios |
| Mock API | Mock Service Worker 2 |
| Auth client | `@supabase/supabase-js` |

See [iden_and_plan/PLAN_frontend.md](./iden_and_plan/PLAN_frontend.md) for the full implementation plan.
