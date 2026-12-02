# Requirements Specification

## 1. Product requirements

The application shall provide a secure operations dashboard and AI
assistant for a fictional company. It shall use synthetic inventory,
supplier, and document data.

## 2. Functional requirements

### Authentication and roles

-   **FR-001:** Users shall sign in and sign out.
-   **FR-002:** The backend shall enforce role permissions on every
    protected operation.
-   **FR-003:** Users shall only view tasks, documents, and records they
    are authorized to access.
-   **FR-004:** Staff shall not approve their own purchase orders.
-   **FR-005:** Viewers shall have read-only access.

### Inventory

-   **FR-010:** Authorized users shall list, search, and filter
    inventory by SKU, name, category, and stock status.
-   **FR-011:** The system shall calculate low stock when quantity is
    less than or equal to reorder level.
-   **FR-012:** Authorized users shall create, update, or deactivate
    inventory items.
-   **FR-013:** Stock adjustments shall require a reason and create a
    stock movement record.
-   **FR-014:** Inventory quantity shall not become negative.

### Suppliers

-   **FR-020:** Users shall view and search supplier profiles.
-   **FR-021:** Authorized users shall manage supplier profiles and
    offers.
-   **FR-022:** Supplier offers shall include price, currency, unit,
    minimum order quantity, lead time, and last-updated date.
-   **FR-023:** The system shall compare offers using stored values and
    deterministic calculations.

### Documents and RAG

-   **FR-030:** Users shall upload PDF and TXT files within configured
    size limits.
-   **FR-031:** The system shall validate type and size before
    processing.
-   **FR-032:** The system shall extract text, chunk it, embed it, and
    store source metadata.
-   **FR-033:** Retrieval shall respect document access permissions.
-   **FR-034:** Answers based on documents shall include source document
    and page/section references when available.
-   **FR-035:** Conflicts between document information and database
    facts shall be surfaced.

### Agent

-   **FR-040:** Users shall submit natural-language operational tasks.
-   **FR-041:** The agent shall produce a structured plan and use only
    registered tools.
-   **FR-042:** Tool inputs shall be schema-validated and
    permission-checked by the backend.
-   **FR-043:** The agent shall ask for missing required information
    rather than guessing.
-   **FR-044:** The agent shall have configurable step, token, time, and
    retry limits.
-   **FR-045:** Users shall view task status, final result, and
    permitted execution trace.
-   **FR-046:** The agent shall not execute raw SQL, shell commands, or
    arbitrary code.

### Purchase orders

-   **FR-050:** The system shall create purchase order drafts.
-   **FR-051:** Totals shall be calculated by backend code.
-   **FR-052:** Drafts shall be submitted for approval.
-   **FR-053:** Authorized managers shall approve or reject pending
    orders with an optional reason.
-   **FR-054:** Approval shall apply to the exact order version
    reviewed.
-   **FR-055:** Approval and rejection shall be recorded in an audit
    trail.
-   **FR-056:** The MVP shall not send orders to suppliers or execute
    payments.

### Audit and operations

-   **FR-060:** The system shall record security-sensitive actions and
    approval events.
-   **FR-061:** Agent tool calls shall record tool name, status, timing,
    and redacted inputs/outputs.
-   **FR-062:** Errors shall be presented safely without leaking secrets
    or stack traces.

## 3. Non-functional requirements

-   **NFR-001 Security:** protected endpoints require authentication and
    authorization.
-   **NFR-002 Reliability:** failed tools shall not silently cause
    unintended writes.
-   **NFR-003 Maintainability:** routes, services, database models, and
    agent tools shall be separated.
-   **NFR-004 Testability:** business logic and tools shall be
    independently testable.
-   **NFR-005 Observability:** each agent task shall have a traceable
    task ID.
-   **NFR-006 Cost control:** model calls, tokens, retries, and task
    duration shall be bounded.
-   **NFR-007 Usability:** UI shall provide loading, empty, success, and
    error states.
-   **NFR-008 Privacy:** logs shall not contain API keys, passwords, or
    raw auth tokens.
-   **NFR-009 Accessibility:** primary workflows shall be keyboard
    operable and readable.

## 4. Acceptance criteria

The MVP is accepted when: 1. A user can sign in and access only
permitted features. 2. Inventory search and low-stock results match
database records. 3. Supplier comparison calculations are reproducible.
4. PDF/TXT content can be retrieved with citations. 5. The agent can use
registered tools for supported tasks. 6. A purchase order can be
drafted, submitted, approved, or rejected. 7. The agent cannot approve
an order or bypass role checks. 8. Retries do not create duplicate
drafts or duplicate approval events. 9. Automated tests cover core
business logic, authorization, RAG access filters, and approval
transitions. 10. The application can be deployed from documented
instructions.
