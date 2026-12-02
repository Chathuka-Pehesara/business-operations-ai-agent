# Deployment Guide

## 1. Environments

Maintain separate development and production environments. Use synthetic
data in development and demo environments.

## 2. Required configuration

Backend environment variables (example names): - `DATABASE_URL` -
`AUTH_ISSUER_URL` or provider-specific auth configuration -
`AUTH_PUBLIC_KEY` / JWKS configuration as applicable - `LLM_API_KEY` -
`LLM_MODEL` - `EMBEDDING_MODEL` - `OBJECT_STORAGE_ENDPOINT` -
`OBJECT_STORAGE_BUCKET` - `OBJECT_STORAGE_ACCESS_KEY` -
`OBJECT_STORAGE_SECRET_KEY` - `CORS_ORIGINS` - `MAX_UPLOAD_BYTES` -
`AGENT_MAX_STEPS` - `AGENT_TIMEOUT_SECONDS`

Frontend: - `NEXT_PUBLIC_API_BASE_URL` - Public authentication
configuration only

Never put server API keys in `NEXT_PUBLIC_*` variables.

## 3. Local setup

1.  Install Python, Node.js, pnpm, and Docker Desktop.
2.  Clone the repository.
3.  Copy `.env.example` to `.env` and add local values.
4.  Start PostgreSQL with Docker Compose.
5.  Install backend dependencies.
6.  Run Alembic migrations.
7.  Load synthetic seed data.
8.  Start FastAPI.
9.  Install frontend dependencies.
10. Start Next.js.
11. Run backend and frontend tests.

## 4. Database deployment

-   Use managed PostgreSQL with backups.
-   Enable pgvector if used.
-   Run migrations as a controlled release step.
-   Use a least-privilege database user for application runtime.
-   Restrict database network access.
-   Test backup restoration before relying on backups.

## 5. Application deployment

-   Deploy frontend to Vercel or equivalent.
-   Deploy FastAPI to Render/Railway or equivalent.
-   Configure environment variables through platform secret settings.
-   Set production CORS to the exact frontend origin.
-   Configure health checks.
-   Configure private object storage and upload limits.
-   Verify authentication redirect URLs.

## 6. CI/CD

CI should: - Install pinned dependencies - Run formatting/linting - Run
unit and integration tests - Build frontend - Scan dependencies - Block
deployment on critical test failures

## 7. Operational checks

After deployment: - Verify login and role behavior. - Verify inventory
query. - Verify document upload and retrieval. - Verify agent task
trace. - Verify PO approval/version protection. - Verify logs do not
expose secrets. - Verify rate limits and error handling.

## 8. Rollback

Keep prior deployable versions. If a release fails, roll back the
application and apply a database rollback or forward-fix plan
appropriate to the migration. Avoid destructive migrations without a
backup and recovery plan.
