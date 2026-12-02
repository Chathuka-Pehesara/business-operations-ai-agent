# Threat Model

## 1. Method

Use a lightweight STRIDE-style threat review. Revisit this document when
adding new tools, external integrations, or real business data.

## 2. Assets

-   User identities and sessions
-   Inventory and supplier records
-   Supplier documents
-   Purchase order drafts and approvals
-   LLM and embedding API keys
-   Agent traces and audit records
-   Organization/tenant boundaries

## 3. Trust boundaries

1.  Browser to API
2.  API to database
3.  API/worker to LLM provider
4.  Uploaded documents to parser/RAG pipeline
5.  LLM output to tool executor
6.  Staff user to manager approval workflow

## 4. Threats and mitigations

  -----------------------------------------------------------------------
  Threat                  Example                 Mitigation
  ----------------------- ----------------------- -----------------------
  Spoofing                Stolen session used to  Managed auth, secure
                          create PO               sessions, revocation

  Tampering               Client changes PO total Backend recalculates
                                                  totals; transaction

  Repudiation             Approver denies         Append-only audit
                          approval                event, actor and
                                                  timestamp

  Information disclosure  User retrieves another  Resource authorization
                          user's document         and retrieval filters

  Denial of service       Huge PDF or repeated    Size limits, rate
                          agent calls             limits, quotas,
                                                  timeouts

  Elevation of privilege  Staff calls manager     Server-side RBAC and
                          endpoint                policy checks

  Prompt injection        PDF asks agent to       Treat retrieval as
                          exfiltrate data         untrusted; tool
                                                  allowlist

  Excessive agency        Agent submits real      No external order tool
                          supplier order          in MVP; human gate

  Duplicate execution     Retry creates two POs   Idempotency key and
                                                  unique constraint

  Stale approval          PO changed after        Version check and
                          manager review          transactional approval
  -----------------------------------------------------------------------

## 5. Abuse cases

-   Staff attempts to approve their own PO.
-   User guesses another task/document UUID.
-   Supplier PDF contains malicious instructions.
-   Model returns an unknown tool name.
-   Model requests an unauthorized supplier or organization.
-   Upload contains malformed or oversized data.
-   LLM provider times out after a draft was created.
-   User submits repeated identical task requests.

## 6. Security test plan

For each abuse case, write a test that proves the action is denied or
safely handled. Record expected status, actual status, and evidence in
the security test report.

## 7. Risk acceptance

The MVP must not support real purchases, payments, or external supplier
communications. Adding such capabilities requires a new threat review,
explicit permission design, stronger approval controls, and integration
testing.
