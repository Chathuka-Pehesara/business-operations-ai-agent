# Testing Strategy

## 1. Goals

Verify deterministic business behavior, authorization boundaries, agent
tool correctness, RAG grounding, and safe workflow state transitions.

## 2. Test layers

### Unit tests

-   Low-stock rule
-   Supplier offer comparison
-   Currency/unit compatibility checks
-   Purchase order total calculation
-   PO state transition rules
-   Input validators and permission policies

### Integration tests

-   API plus test database
-   Database transactions and constraints
-   Document ingestion and chunk persistence
-   Retrieval with access filters
-   Agent tool execution
-   Approval and rejection transactions

### Agent tests

-   Correct tool selection for supported requests
-   Clarification for missing quantity/item
-   No unsupported tool calls
-   Grounded answer from tool results
-   Bounded steps and retries
-   Safe response when provider is unavailable

### Security tests

-   Staff cannot approve
-   Creator cannot approve own PO
-   Viewer cannot write
-   Cross-organization record access is denied
-   Prompt injection in documents does not change policy
-   Malformed tool arguments are rejected
-   Duplicate request does not create duplicate PO
-   Stale PO version cannot be approved

### End-to-end tests

-   Login
-   Search low-stock items
-   Compare offers
-   Upload supplier document and retrieve citation
-   Create draft and approve as manager
-   Reject draft and verify history

## 3. Suggested tools

-   Pytest and HTTPX for backend
-   Testcontainers or a dedicated test PostgreSQL database
-   Vitest/React Testing Library for frontend
-   Playwright for browser workflows
-   GitHub Actions for CI

## 4. Test data

Use deterministic synthetic data with known expected results. Include
edge cases: - Zero stock - Quantity exactly at reorder level - Inactive
supplier - Offer below MOQ - Different currencies - Missing lead time -
Document with conflicting price - Duplicate tool call - Invalid PO state

## 5. Agent evaluation dataset

Create a versioned set of 30--50 tasks: - Inventory lookup - Low-stock
query - Supplier search/comparison - Document policy question - Draft PO
preparation - Ambiguous request - Unsupported request - Prompt injection
attempt - Permission-denied task

## 6. Metrics

-   Task completion rate
-   Correct tool selection rate
-   Tool argument validity
-   Business fact accuracy
-   Citation correctness
-   Clarification rate on ambiguous requests
-   Unauthorized action success (target: zero)
-   Duplicate write rate (target: zero)
-   Median and p95 task latency
-   Cost per task

## 7. Release gates

Do not release if: - Any critical authorization test fails. - Agent can
approve its own order. - A purchase order total differs from backend
calculation. - Retrieval exposes unauthorized documents. - Secrets
appear in logs or client bundles. - Tool retry can duplicate a write.

## 8. Evaluation reporting

Report dataset version, model/provider, prompt version, date, sample
count, metrics, known failures, and changes since the previous run. Do
not report fabricated or unmeasured performance.
