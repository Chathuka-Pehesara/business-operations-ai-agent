# Architecture

## 1. Architecture style

Use a modular monolith: one Next.js frontend, one FastAPI backend, and
one PostgreSQL database. This keeps deployment and development
manageable while preserving clear module boundaries.

## 2. Components

-   **Web frontend:** dashboard, inventory, suppliers, documents, agent
    task UI, purchase orders, approvals.
-   **FastAPI API:** authentication integration, request validation,
    authorization, business services.
-   **Agent orchestration:** LangGraph workflow, bounded planning, tool
    registry, task state.
-   **Business services:** deterministic inventory, supplier comparison,
    and purchase order rules.
-   **RAG pipeline:** file validation, text extraction, chunking,
    embedding, retrieval, citations.
-   **PostgreSQL:** business records, task state, audit events, document
    metadata, and pgvector embeddings.
-   **Private object storage:** uploaded source documents.
-   **LLM and embedding provider:** external API accessed through
    provider adapters.

## 3. Request flow

1.  Frontend sends authenticated request.
2.  API validates schema and identity.
3.  Authorization policy checks user, role, and record scope.
4.  Business service or agent workflow processes the request.
5.  Tool execution validates arguments and policy.
6.  Database changes occur through services and transactions.
7.  Task and audit events are recorded.
8.  API returns task status or result.

## 4. Agent workflow

Suggested graph:
`START -> classify_request -> plan -> policy_check -> execute_tool -> evaluate_result`

For read-only tasks, continue to response generation. For draft
creation, route to draft validation and then return the draft. For
approval-related tasks, interrupt for a permitted human decision and
resume only after the server validates that decision.

The LLM must not own authorization, total calculations, or state
transitions. Those remain backend responsibilities.

## 5. Data flow boundaries

-   User input is untrusted.
-   Retrieved document text is untrusted.
-   LLM output is untrusted until schema and policy validation.
-   Tool results are structured application data.
-   Database writes are performed only by authorized services.
-   Secrets are never included in prompts.

## 6. Deployment topology

-   Next.js frontend: Vercel or equivalent.
-   FastAPI backend: Render or Railway.
-   PostgreSQL with pgvector: managed database.
-   Documents: private object storage.
-   LLM/embedding: hosted provider.
-   CI: GitHub Actions.

## 7. Architecture decisions

### ADR-001 --- Modular monolith

**Decision:** Use a modular monolith for MVP. **Reason:** Lower
operational complexity and easier debugging for a solo undergraduate
project. **Trade-off:** Modules are not independently deployed.

### ADR-002 --- Hosted LLM first

**Decision:** Use a hosted LLM API initially. **Reason:** Laptop memory
is limited; model quality and tool calling are more important than local
inference for the first version. **Trade-off:** API usage has cost and
provider dependency. Add usage limits and provider abstraction.

### ADR-003 --- PostgreSQL + pgvector

**Decision:** Store business data and vectors in PostgreSQL. **Reason:**
One database simplifies access control, migrations, and deployment.
**Trade-off:** Dedicated vector infrastructure may be considered only if
measured scale requires it.

## 8. Scalability path

If task duration or traffic grows, introduce a background worker and
queue. Do not introduce microservices or a separate vector database
before performance measurements justify them.
