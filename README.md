# SENTRY-AI Core

Private commercial backend for SENTRY-AI Obra. The shared hackathon website remains in `hack-cchc-2026/sentry-ai`; the public demo and its Vercel project do not receive client data or code from this repository.

## Integrated progress slice

The private integration branch now connects the approved-plan/SQLite workflow with the independent progress and delay-forecast kernel. A dated, verified observation for an approved revision, BIM element and calendar activity is persisted with an actor-scoped retry receipt. Assessment returns either progress and its forecast scenario, or an explicit reason (insufficient, stale, conflicting, incompatible unit, wrong revision) with no invented quantity.

- [Architecture and next cut](docs/ARCHITECTURE.md)
- [Progress workflow, status contract and reproducible verification](docs/PROGRESS-WORKFLOW.md)
- [Approved-plan local workflow](docs/LOCAL-WORKFLOW.md)
- [First HTTP contract, not yet deployed](docs/HTTP-CONTRACT.md)

This remains a local, trusted-operator prototype with synthetic fixtures. It is not connected to the public demo and has no production identity, HTTP adapter, migrations or deployment. Do not turn the CLI actor argument into an unauthenticated browser login.

## Development
- Use a named feature branch for each change. Open a review before merging into `main`.
- Initial slice: approved drawing → observation → foreman acknowledgement, backed by real persistence with tests for tenant isolation and duplicate requests.
- Use fictional test records. Do not commit environment files, client plans, secrets, device identifiers or production dumps.
- The MVP requires a production identity provider and infrastructure before it can accept clients.
