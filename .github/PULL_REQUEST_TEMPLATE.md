<!-- The PR title becomes the release-notes line. Write it for users as a Conventional Commit:
     feat|fix|docs|chore|ci|test|refactor(scope)!: what changed for the user.
     Use (security) as the scope for security fixes and ! for breaking changes. No internal task codes. -->

## What changed

<!-- Keep this focused. Describe the user/developer outcome, not every implementation detail. -->

-

## Before / Now

- Before:
- Now:

## Why

<!-- Link the relevant issue/task, or explain the reason for the change. -->

-

## Scope

- [ ] Product behavior
- [ ] Architecture
- [ ] Documentation / governance
- [ ] Tests
- [ ] Build / CI / tooling
- [ ] Research / evidence only

## Source of truth

<!-- What current authority justifies this change? Prefer AGENTS.md, the README, accepted decisions, or current architecture/code. Do not cite archived audits/conversations as work orders. -->

- Relevant authority:
- Decision / issue / requirement:

## Verification

- [ ] `pnpm install --frozen-lockfile && pnpm build`
- [ ] Production smoke test (page, `/api/cards`, `/api/download`) or CI green
- [ ] Relevant tests added/updated
- [ ] Manual smoke test completed (if applicable)
- [ ] Documentation synchronized with the document that owns the changed claim

## Safety / compatibility

- [ ] No unrelated files or behavior changed
- [ ] No new runtime dependency / hosted service / telemetry added without an explicit product decision
- [ ] No third-party skill/capability was silently installed or executed
- [ ] Breaking changes are documented below (or none)

## Notes

<!-- Follow-ups, migration notes, screenshots, known limitations, or additional context. Delete if unnecessary. -->
