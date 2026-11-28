# Contributing

Two people, one repo. These rules keep history readable for each other and for our instructor.

## Branches

- `main`: stable, demo-ready. Only updated by merging `develop` at the end of a sprint.
- `develop`: integration branch. Feature branches merge here through a Pull Request.
- `feature/<sprint>-<short-name>`, for example `feature/s2-auth-module`, `feature/s2-db-entities`.
- `docs/<name>` for documentation-only work.

Never commit directly to `main`. Prefer a PR to `develop` even for small changes, so the other person sees it.

## Commit messages (Conventional Commits)

```
<type>(<scope>): <short summary in present tense>
```

Types: `feat`, `fix`, `docs`, `test`, `refactor`, `chore`, `ci`.
Scopes: `auth`, `db`, `complaints`, `booking`, `maintenance`, `announcements`, `ai`, `frontend`, `docs`, `ci`.

Examples:
- `docs(proposal): add project proposal PDF`
- `feat(db): add User and Department entities`
- `test(auth): add unit tests for login service`

Rules: one logical change per commit, commit small and often, mention the issue (`Closes #12`) in the PR.

## Pull requests

1. Branch from `develop`.
2. Push and open a PR into `develop` using the PR template.
3. The other member reviews (a short comment is enough) and merges.
4. End of sprint: merge `develop` into `main` and tag `sprint-N`.

## Issues

Every task is a GitHub Issue (user story style) assigned to a milestone (Sprint 1 to 4) and a person. The Project board columns are: Backlog, Sprint To Do, In Progress, In Review, Done.
