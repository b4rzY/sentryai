# SENTRY-AI Core

Private commercial backend for SENTRY-AI Obra. The shared hackathon website remains in `hack-cchc-2026/sentry-ai`; the public demo and its Vercel project do not receive client data or code from this repository.

## Development
- Use a named feature branch for each change. Open a review before merging into `main`.
- Initial slice: approved drawing → observation → foreman acknowledgement, backed by real persistence with tests for tenant isolation and duplicate requests.
- Use fictional test records. Do not commit environment files, client plans, secrets, device identifiers or production dumps.
- The MVP requires a production identity provider and infrastructure before it can accept clients.
