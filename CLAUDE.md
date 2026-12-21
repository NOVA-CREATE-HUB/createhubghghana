@AGENTS.md

# CREATE Hub Ghana: website and CMS (hackathon entry)

Read these before you write code:
1. `docs/BRIEF.md`: what we are building and how it is judged. There is one prize, and "generic AI design" loses marks.
2. `docs/ARCHITECTURE.md`: the stack, directory ownership, content model, roles and security. **Stay inside the paths you own.**
3. `docs/CONTENT.md`: the real content we have. Never invent stats, names, quotes or photos. Mark demo content.
4. `docs/DESIGN.md`: the visual system, once it exists. Use its tokens and don't add colours or fonts.
5. Next 16 docs in `node_modules/next/dist/docs/`. APIs differ from what you remember.

## Layout: separate frontend and backend
- `apps/api` is the backend: Hono on port 4000, with its OpenAPI reference at http://localhost:4000/docs.
- `apps/web` is the frontend: Next.js on port 3000, with the public site at `/` and the CMS at `/admin`.
- `packages/contract` holds the shared zod schemas and types.
- The frontend reaches the backend only over HTTP. See `docs/ARCHITECTURE.md` and `docs/API.md`.

## Working rules
- Run everything with pnpm. Use `pnpm --filter api <script>` or `pnpm --filter web <script>`, and `pnpm dev` at the root to start both. DB: `pnpm --filter api db:migrate` and `pnpm --filter api db:seed`.
- Until the lead moves the Next app into `apps/web`, it still lives at the repo root.
- Don't commit. The lead commits at milestones. Don't run `git` commands that change state.
- Don't start a second dev server if one is already on :3000. Check with `lsof -i :3000`.
- `pnpm add` only what you need, and name each new dependency in your report.
- Before you report done, all of these must pass:
  - `pnpm typecheck`
  - `pnpm lint`
  - `pnpm build`, or at minimum load the pages you touched in the browser
  - the tests for your area
- Look at what you built. Use the browser-automation skill or the Playwright MCP to screenshot your pages at 375, 768, 1440 and 2560 px, then actually read the screenshots.
- Accessibility is required: semantic HTML, labelled controls, visible focus, 4.5:1 contrast, alt text, keyboard paths, and `prefers-reduced-motion`.
- Write copy in plain, specific, sentence-case English, from the user's point of view. No filler or hype.
- Report honestly: say what works, what you verified and how, and what is unfinished.
