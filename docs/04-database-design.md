# Database Design

## 1. Conventions

-   Primary keys: UUID.
-   Timestamps: UTC in database; localize in UI.
-   Money: use fixed-precision `NUMERIC`, never floating point.
-   Quantities: `NUMERIC` with explicit unit.
-   Business tables should include `created_at` and `updated_at`.
-   Use migrations for all schema changes.

## 2. Core entities

### organizations

-   `id` UUID PK
-   `name` text
-   `created_at` timestamptz

### users

-   `id` UUID PK (maps to authentication provider identity)
-   `organization_id` UUID FK
-   `display_name` text
-   `role` enum: admin, operations_manager, staff, viewer
-   `is_active` boolean
-   timestamps

### inventory_items

-   `id` UUID PK
-   `organization_id` UUID FK
-   `sku` text unique within organization
-   `name`, `category` text
-   `quantity` numeric
-   `unit` text
-   `reorder_level` numeric
-   `unit_cost` numeric
-   `currency` text
-   `is_active` boolean
-   timestamps

### stock_movements

-   `id` UUID PK
-   `organization_id` UUID FK
-   `inventory_item_id` UUID FK
-   `movement_type` enum: receipt, issue, adjustment
-   `quantity_delta` numeric
-   `reason` text
-   `created_by` UUID FK
-   `created_at` timestamptz

### suppliers

-   `id` UUID PK
-   `organization_id` UUID FK
-   `name` text
-   `contact_name`, `email`, `phone` text (synthetic in demo)
-   `status` enum: active, inactive
-   timestamps

### supplier_offers

-   `id` UUID PK
-   `organization_id` UUID FK
-   `supplier_id` UUID FK
-   `inventory_item_id` UUID FK
-   `unit_price` numeric
-   `currency` text
-   `unit` text
-   `minimum_order_quantity` numeric
-   `lead_time_days` integer
-   `last_updated_at` timestamptz
-   `is_active` boolean

### documents

-   `id` UUID PK
-   `organization_id` UUID FK
-   `uploaded_by` UUID FK
-   `storage_key` text
-   `original_filename` text (sanitized)
-   `mime_type` text
-   `size_bytes` bigint
-   `status` enum: uploaded, processing, ready, failed
-   `created_at` timestamptz

### document_chunks

-   `id` UUID PK
-   `organization_id` UUID FK
-   `document_id` UUID FK
-   `chunk_index` integer
-   `content` text
-   `page_number` integer nullable
-   `embedding` vector (configured dimension)
-   metadata JSONB

### agent_tasks

-   `id` UUID PK
-   `organization_id` UUID FK
-   `created_by` UUID FK
-   `user_request` text
-   `status` enum: queued, running, awaiting_approval, completed,
    failed, cancelled
-   `result` JSONB nullable
-   `error_code` text nullable
-   `started_at`, `finished_at` timestamptz nullable
-   timestamps

### agent_tool_calls

-   `id` UUID PK
-   `task_id` UUID FK
-   `tool_name` text
-   `input_redacted` JSONB
-   `output_redacted` JSONB
-   `status` text
-   `duration_ms` integer
-   `created_at` timestamptz

### purchase_orders

-   `id` UUID PK
-   `organization_id` UUID FK
-   `po_number` text unique within organization
-   `supplier_id` UUID FK
-   `status` enum: draft, pending_approval, approved, rejected,
    cancelled
-   `currency` text
-   `subtotal` numeric
-   `created_by` UUID FK
-   `version` integer
-   `submitted_at`, `approved_at` timestamptz nullable
-   timestamps

### purchase_order_items

-   `id` UUID PK
-   `purchase_order_id` UUID FK
-   `inventory_item_id` UUID FK
-   `description` text
-   `quantity` numeric
-   `unit` text
-   `unit_price` numeric
-   `line_total` numeric

### approvals

-   `id` UUID PK
-   `purchase_order_id` UUID FK
-   `order_version` integer
-   `decision` enum: approved, rejected
-   `decision_by` UUID FK
-   `reason` text nullable
-   `created_at` timestamptz

### audit_logs

-   `id` UUID PK
-   `organization_id` UUID FK
-   `actor_user_id` UUID nullable
-   `action` text
-   `resource_type` text
-   `resource_id` UUID nullable
-   `metadata_redacted` JSONB
-   `created_at` timestamptz

## 3. Relationships

-   Organization has many users, inventory items, suppliers, documents,
    tasks, and purchase orders.
-   Supplier has many supplier offers and purchase orders.
-   Inventory item has many stock movements and supplier offers.
-   Document has many document chunks.
-   Agent task has many tool calls.
-   Purchase order has many line items and approval events.

## 4. Constraints and indexes

-   Unique `(organization_id, sku)`.
-   Unique `(organization_id, po_number)`.
-   Check inventory quantity \>= 0.
-   Check reorder level \>= 0.
-   Check offer price \>= 0 and MOQ \> 0.
-   Check purchase order quantity \> 0.
-   Index inventory SKU, name, category, and stock status.
-   Index supplier offer by item and supplier.
-   Index tasks by organization, creator, and created time.
-   Index documents and chunks by organization and document ID.
-   Add vector index after choosing embedding dimensions and measuring
    retrieval needs.

## 5. Data integrity

Use transactions for stock adjustments and purchase order state changes.
Approval must verify the order version and pending status in the same
transaction. Store currency and unit explicitly; do not compare unlike
currencies or units without a defined conversion policy.
