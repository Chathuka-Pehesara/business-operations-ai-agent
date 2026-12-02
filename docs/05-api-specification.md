# API Specification

## 1. Conventions

Base path: `/api/v1` Content type: `application/json` unless uploading
multipart files. Authentication: bearer token or secure session
validated by backend. All errors use a consistent envelope:

``` json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "The request could not be processed.",
    "request_id": "..."
  }
}
```

## 2. Endpoints

### Inventory

-   `GET /inventory?query=&category=&stock_status=&page=&page_size=`
-   `GET /inventory/low-stock`
-   `GET /inventory/{item_id}`
-   `POST /inventory`
-   `PATCH /inventory/{item_id}`
-   `POST /inventory/{item_id}/adjustments`

Adjustment request:

``` json
{
  "quantity_delta": -2,
  "reason": "Damaged material"
}
```

### Suppliers

-   `GET /suppliers?query=&status=`
-   `GET /suppliers/{supplier_id}`
-   `POST /suppliers`
-   `PATCH /suppliers/{supplier_id}`
-   `GET /suppliers/{supplier_id}/offers`
-   `GET /inventory/{item_id}/offers`
-   `POST /supplier-offers`
-   `POST /supplier-offers/compare`

### Documents

-   `POST /documents/upload` --- multipart PDF/TXT upload.
-   `GET /documents`
-   `GET /documents/{document_id}`
-   `DELETE /documents/{document_id}` --- permitted users only; remove
    vectors and storage object according to retention policy.
-   `POST /documents/{document_id}/reprocess`

### Agent

-   `POST /agent/tasks`
-   `GET /agent/tasks/{task_id}`
-   `GET /agent/tasks/{task_id}/trace`
-   `POST /agent/tasks/{task_id}/cancel`

Task request:

``` json
{
  "message": "Find low-stock cotton yarn and prepare a draft for 50 kg."
}
```

Task response:

``` json
{
  "task_id": "uuid",
  "status": "queued"
}
```

### Purchase orders

-   `POST /purchase-orders`
-   `GET /purchase-orders?status=&page=`
-   `GET /purchase-orders/{po_id}`
-   `PATCH /purchase-orders/{po_id}` --- draft only.
-   `POST /purchase-orders/{po_id}/submit`
-   `POST /purchase-orders/{po_id}/approve`
-   `POST /purchase-orders/{po_id}/reject`
-   `POST /purchase-orders/{po_id}/cancel`

Approval request:

``` json
{
  "expected_version": 3,
  "reason": "Reviewed supplier and quantities"
}
```

## 3. Authorization summary

-   Inventory read: staff, manager, admin, viewer.
-   Inventory write: manager, admin.
-   Supplier read: all authenticated roles.
-   Supplier write: manager, admin.
-   Agent task creation: staff, manager, admin.
-   Purchase order draft: staff, manager, admin.
-   Approval/rejection: manager, admin; creator cannot approve own
    order.
-   User and role administration: admin only.

## 4. Status and errors

Use HTTP 401 for unauthenticated, 403 for forbidden, 404 for unavailable
or unauthorized resource where appropriate, 409 for state/version
conflicts, 422 for validation errors, 429 for rate limits, and 500/503
for unexpected or unavailable services.

## 5. API implementation notes

-   Validate all request and response schemas.
-   Apply pagination and bounded page sizes.
-   Use idempotency keys for draft creation and other retryable writes.
-   Do not trust organization IDs supplied by client; derive scope from
    authenticated identity.
-   Generate OpenAPI from FastAPI and keep this document aligned with
    implementation.
