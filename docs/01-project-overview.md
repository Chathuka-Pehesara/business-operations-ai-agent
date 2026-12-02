# Business Operations AI Agent --- Project Overview

## 1. Purpose

The Business Operations AI Agent is a portfolio-grade application that
helps authorized staff answer operational questions, inspect inventory,
compare supplier offers, search supplier documents, and prepare purchase
order drafts.

The project demonstrates applied AI engineering: tool calling, workflow
orchestration, retrieval-augmented generation (RAG), backend business
rules, human-in-the-loop approvals, security controls, and measurable
evaluation.

## 2. Scope

The initial version is a single fictional organization using synthetic
business data. It is not connected to real suppliers, payment systems,
or external purchasing services.

### Included

-   Role-based user access
-   Inventory and stock movement management
-   Supplier profiles and supplier offers
-   Supplier PDF/TXT upload and document retrieval
-   AI task planning and approved tool execution
-   Purchase order draft and approval workflow
-   Agent traces, audit events, tests, and deployment documentation

### Excluded from the MVP

-   Real supplier emails or orders
-   Payments or financial transactions
-   Autonomous purchase approval
-   Live ERP integrations
-   Arbitrary web browsing by the agent
-   Model fine-tuning
-   Image OCR and complex document formats

## 3. Users

-   **Admin:** manages users, roles, inventory, suppliers, and system
    configuration.
-   **Operations Manager:** manages operational records and approves or
    rejects purchase orders.
-   **Staff:** views operational data and prepares drafts.
-   **Viewer:** read-only access to permitted records.

## 4. Example scenario

A staff member asks: "We have low cotton yarn. Compare supplier offers
and prepare a purchase order for 50 kg."

The agent retrieves current stock and supplier offers, applies
deterministic comparison rules, explains the result, and creates a draft
if required details are available. A manager reviews the exact draft and
approves or rejects it. No external order is sent.

## 5. Success criteria

The project is successful when: - Business facts come from database or
cited documents, not model guesses. - Tool access is validated
server-side. - The agent can complete defined tasks with traceable tool
calls. - Purchase order approval requires an authorized human. -
Automated tests cover business rules, permissions, and workflow
safety. - A deployed demo, architecture diagram, and evaluation report
are available.

## 6. Constraints

Development should remain manageable on an 8 GB RAM laptop. Use a hosted
LLM and embedding API during development, a small synthetic dataset, and
managed PostgreSQL. Keep provider integrations behind interfaces so they
can be changed later.

## 7. Project principles

1.  The LLM proposes; the backend validates and executes.
2.  Deterministic calculations belong in code.
3.  Retrieved documents are untrusted data.
4.  Write actions are limited and auditable.
5.  Human approval is required for consequential actions.
6.  The MVP favors reliability over feature count.
