# AGENTS.md

## Operating Principles
- Keep the deterministic tournament rules engine as the source of truth; AI can propose drafts only.
- Always add or update tests for scoring, handicap math, and projections when related logic changes.
- Prefer small, focused PRs with clear changelogs.
- Keep architecture and API docs updated as behavior evolves.
- Never commit secrets, tokens, or credentials into the repository.
- If uncertain, leave a clear `TODO:` with context and rationale.
