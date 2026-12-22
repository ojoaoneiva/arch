# Instructions for GitHub Copilot

Project: Grafita, a CAD/BIM desktop app (TypeScript monorepo, pnpm). Follow `CLAUDE.md` and `docs/09-quality-and-standards.md`.

- Code, identifiers, commits and comments in English; user-facing text only through i18n keys (never literal strings in components).
- TypeScript strict; no `any`; named exports only; `Result<T, E>` for expected errors; immutable data; Zod at every boundary.
- Size limits are enforced by lint: file ≤ 300 lines, function ≤ 50, complexity ≤ 10, nesting ≤ 3, parameters ≤ 4. Split by responsibility instead of disabling a rule.
- Organize by feature; no `utils`/`helpers`/`common` folders; import other packages only through `@grafita/<name>`.
- Write tests with the code (Vitest; fast-check for properties). Keep coverage thresholds.
- Before finishing, run `pnpm verify:pr`; every commit message must follow Conventional Commits.
- Never add a dependency without checking its license (no GPL/AGPL/LGPL). Never add network calls, telemetry or real user files.
