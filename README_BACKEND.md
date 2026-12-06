# WebsitePilot – Inquiry API (MVP)

This is a **not-yet-production** backend prototype. It accepts explicit website inquiries, records the privacy-notice acknowledgement and (separately) an optional marketing opt-in, and exposes protected CRM endpoints.

## Run locally

Requires Python 3.11+.

1. Create a virtual environment and install: python -m pip install -r requirements.txt
2. Copy .env.example to a private environment file.
3. Set WEBSITEPILOT_ADMIN_TOKEN to a long random secret in your private shell environment. Never commit it.
4. Start locally: uvicorn backend.app:app --host 127.0.0.1 --port 8000

The API binds to localhost only in the example command. Do not expose it directly to the internet.

## API

- POST /api/inquiries: public inquiry intake; requires privacy_notice_ack=true and the currently configured notice version. Marketing opt-in is separate and optional.
- GET /api/admin/inquiries: list CRM records (Bearer token required).
- PATCH /api/admin/inquiries/{id}: change status (Bearer token required).
- DELETE /api/admin/inquiries/{id}: delete a record (Bearer token required).
- POST /api/admin/retention/purge: delete records older than WEBSITEPILOT_RETENTION_DAYS (Bearer token required).
- GET /health: process health only; it does not prove database readiness.

No email, marketing messages, payments, external analytics, or third-party processors are integrated.

## Security and privacy boundaries

- SQLite is local storage, not a multi-instance production database.
- Admin auth is a static Bearer token from environment configuration; rotate it out-of-band and never commit it.
- CORS is deny-by-default unless origins are explicitly configured.
- The in-process rate limiter is best-effort only; configure equivalent limits at a trusted reverse proxy for multi-worker/production use.
- Serve only behind HTTPS; configure trusted proxy headers carefully. Do not trust arbitrary forwarded client-IP headers.
- Configure backups, access monitoring, incident response, and database encryption/volume protections before real personal data is accepted.
- The notice acknowledgement is **not** treated as the legal basis for processing. The controller must determine and document the correct GDPR legal basis and publish complete notices before launch.
- Optional marketing permission is recorded separately with timestamp and text version; this prototype does not send marketing.
- Retention default (180 days) is a placeholder, not legal advice. Set and approve an actual retention schedule before production and schedule the purge endpoint securely.
- No account registration, role management, MFA, audit log, export workflow, or production secret manager is included.

## Launch blockers

Before handling real inquiries: complete and review the privacy notice and controller details, decide lawful basis and retention, implement operator authentication with MFA/role controls, deploy HTTPS and secure managed storage, configure reverse-proxy rate limiting, backups and monitoring, test restoration/deletion, and obtain a security/privacy review. Do not connect the public landing page until these are complete.
