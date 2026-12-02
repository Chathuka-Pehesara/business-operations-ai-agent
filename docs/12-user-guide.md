# User Guide

## 1. Sign in

Open the deployed application and sign in using the demo account
provided by the project maintainer. Demo credentials should be shared
separately from the public repository.

## 2. Inventory

Open Inventory to search by SKU or item name. Use the low-stock filter
to view items whose quantity is at or below their reorder level. Stock
changes require an authorized role and a reason.

## 3. Suppliers

Open Suppliers to view supplier profiles and offers. Compare offers for
the same item, quantity, currency, and unit. The system should identify
offers that do not meet minimum order quantity.

## 4. Documents

Open Documents and upload a supported PDF or TXT supplier document. Wait
until processing status is Ready. Ask the assistant a question about the
document and check the cited source and page/section.

Do not upload confidential or real supplier information to the public
demo.

## 5. AI assistant

Enter an operational request in the Agent page. The assistant may
retrieve inventory, compare supplier offers, search documents, or
prepare a purchase order draft.

If the request lacks required details, answer the clarification
question. Review the task trace and verify important results against the
source records.

## 6. Purchase orders

A draft is not an approved order. Review supplier, item, quantity, unit
price, currency, and total before submitting for approval.

Managers can approve or reject pending orders. Approval changes the
internal status only; the MVP does not send an order to a supplier or
make a payment.

## 7. Troubleshooting

-   **Task failed:** retry once if it appears to be a temporary error;
    check task trace.
-   **No document result:** confirm the document is Ready and that you
    have access.
-   **Cannot approve:** confirm your role, that you are not the creator,
    and that the order is still pending.
-   **Offer not comparable:** check currency, unit, minimum order
    quantity, and offer status.
-   **Upload rejected:** use a PDF or TXT under the configured size
    limit.

## 8. Safe use

Treat AI responses as assistance, not authority. Verify supplier terms
and purchase order details before approval. Do not use the demo for real
purchasing or upload sensitive business data.
