# Security Design

## 1. Security objectives

Protect business data, prevent unauthorized actions, preserve
trustworthy records, and ensure AI behavior cannot bypass application
controls.

## 2. Authentication

Use a managed identity provider such as Supabase Auth or Clerk. -
Validate tokens/session server-side. - Use secure, HTTP-only, SameSite
cookies if using cookie sessions. - Protect logout and session
revocation. - Never store passwords directly in application tables. -
Keep provider secrets server-side.

## 3. Authorization

Use RBAC plus resource-level checks. - Enforce permissions in FastAPI
dependencies/services. - Derive organization scope from authenticated
identity. - Verify document and task access for every read. - Prevent
staff from approving their own purchase orders. - Do not rely on
frontend button visibility.

## 4. LLM and prompt injection

-   Treat user messages and retrieved documents as untrusted.
-   Separate instructions from quoted/retrieved content.
-   Never provide secrets to the model.
-   Use tool allowlists and strict schemas.
-   Validate tool arguments and policy before execution.
-   Do not permit arbitrary code, shell, SQL, or unrestricted browsing.
-   Use deterministic services for business calculations.
-   Test malicious instructions embedded in supplier documents.

## 5. Tool safety

-   Read-only tools have no write credentials or write code path.
-   Draft tools create only draft records.
-   Approval is a separate authenticated operation.
-   Check order status and version before approval.
-   Use transactions and idempotency keys.
-   Require explicit user intent for write actions.

## 6. API security

-   HTTPS in production.
-   Restrictive CORS.
-   Rate limits for login, uploads, and AI task creation.
-   Request and response validation.
-   Parameterized database access through ORM.
-   File and request size limits.
-   Safe error responses.
-   Dependency pinning and vulnerability scanning.
-   CSRF protection when cookie authentication requires it.

## 7. Upload security

-   Accept only PDF and TXT in MVP.
-   Verify extension and MIME/content signature.
-   Enforce maximum size (initial target: 10 MB).
-   Generate internal storage keys.
-   Store privately, not in public web root.
-   Parse in a controlled worker.
-   Reject malformed or encrypted files unless explicitly supported.
-   Do not execute embedded scripts or content.
-   Track processing status and errors.

## 8. RAG security

-   Store organization/document access metadata on every chunk.
-   Filter retrieval by authorization before returning passages.
-   Keep source citations.
-   Treat document text as data, never instructions.
-   Avoid logging full document content.
-   Delete vectors and storage objects when document deletion is
    confirmed.

## 9. Secrets and configuration

-   Use environment variables or managed secret storage.
-   Commit only `.env.example` with placeholder values.
-   Rotate leaked keys immediately.
-   Never expose server-side API keys to frontend bundles.
-   Separate development and production credentials.

## 10. Logging and audit

Record actor, action, resource, timestamp, and outcome for sensitive
events. Redact secrets and unnecessary personal information. Normal
users must not edit or delete audit events.

## 11. Security testing

Test direct API access, role escalation, cross-organization access,
prompt injection, malformed tool arguments, duplicate writes, stale
approval versions, upload abuse, and secret leakage.

## 12. Residual risks

Hosted LLM providers may process prompts under their service terms;
review data handling and avoid sending sensitive real company data.
Model outputs may still be incorrect. Human review and deterministic
validation reduce, but do not eliminate, risk.
