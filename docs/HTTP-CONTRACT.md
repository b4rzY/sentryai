# First HTTP contract (next adapter; not deployed)

JSON over same-origin HTTPS via an authenticated, private gateway. The deployed browser must never submit actor ID, tenant ID, or role as authority. The gateway validates the real identity, and the server resolves the user's active membership and access to the site before touching storage. Data scopes are per tenant in the core and must remain so in the adapter.

1. `GET /v1/sites/{site}/approved-plan` → the currently approved revision for that site, or 404 for inaccessible/unknown site. The approved plan may be served from private storage only after a fresh authorization check. A QR is an identifier, never a permission.
2. `POST /v1/sites/{site}/observations` with `Idempotency-Key` and a bounded JSON body with plan revision, location/element, measured discrepancy and references to authorised evidence. Response 201 on first intake, same result on exact retry, 409 on conflicting reuse or a stale revision. Distinguish an observation from a certification; do not call an unreviewed observation safe.
3. `POST /v1/sites/{site}/issues/{issue}/ack` → reviewed/acknowledged by an authorized foreman. Both site and issue must belong to the same scope. Return the same state on an exact retry and preserve a single first acknowledgement. Roles cannot be granted by client headers or payloads.

Use 401 for an invalid/missing session; 403 for a known resource the actor can see but cannot mutate; 404 for an otherwise hidden resource; 400 for invalid input; 409 for conflicts; 429 for bounded rate limits. Keep the public hackathon preview disconnected. No realtime alerts, licensing or paid deployment in the first core change.

**Adapter acceptance:** real OIDC broker or platform identity, deny by default on configuration failure, transport tests with two distinct authenticated tenants and role checks, and no publicly reachable synthetic login. Add OpenAPI once payload names are locked to the implemented core.
