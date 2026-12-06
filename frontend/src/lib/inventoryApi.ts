const API_BASE_URL =
    process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://127.0.0.1:8000/api/v1";

export type MovementType = "ADJUSTMENT" | "RECEIPT" | "ISSUE";

export interface InventoryItem {
    id: number;
    sku: string;
    name: string;
    category: string;
    unit: string;
    quantity: string;
    reorder_level: string;
    is_low_stock: boolean;
    is_active: boolean;
}

export interface StockMovement {
    id: number;
    item_id: number;
    actor_user_id: number;
    movement_type: MovementType;
    delta_quantity: string;
    resulting_quantity: string;
    reason: string;
    created_at: string;
}

export interface InventoryCreatePayload {
    sku: string;
    name: string;
    category: string;
    unit: string;
    quantity: string;
    reorder_level: string;
}

export interface StockAdjustPayload {
    delta_quantity: string;
    reason: string;
    movement_type: MovementType;
}

async function requestJson<T>(
    path: string,
    token: string,
    init?: RequestInit
): Promise<T> {
    const response = await fetch(`${API_BASE_URL}${path}`, {
        ...init,
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
            ...(init?.headers ?? {}),
        },
    });

    const data = await response.json().catch(() => null);
    if (!response.ok) {
        const message =
            data?.error?.message ?? `Request failed with status ${response.status}`;
        throw new Error(message);
    }
    return data as T;
}

export function fetchInventory(
    token: string,
    filters: {
        sku?: string;
        name?: string;
        category?: string;
        lowStockOnly?: boolean;
    }
): Promise<InventoryItem[]> {
    const params = new URLSearchParams();
    if (filters.sku?.trim()) params.set("sku", filters.sku.trim());
    if (filters.name?.trim()) params.set("name", filters.name.trim());
    if (filters.category?.trim()) params.set("category", filters.category.trim());
    if (filters.lowStockOnly) params.set("low_stock_only", "true");

    const query = params.toString();
    return requestJson<InventoryItem[]>(
        `/inventory${query ? `?${query}` : ""}`,
        token
    );
}

export function fetchInventoryItem(
    token: string,
    itemId: number
): Promise<InventoryItem> {
    return requestJson<InventoryItem>(`/inventory/${itemId}`, token);
}

export function createInventoryItem(
    token: string,
    payload: InventoryCreatePayload
): Promise<InventoryItem> {
    return requestJson<InventoryItem>("/inventory", token, {
        method: "POST",
        body: JSON.stringify(payload),
    });
}

export function adjustInventoryStock(
    token: string,
    itemId: number,
    payload: StockAdjustPayload
): Promise<InventoryItem> {
    return requestJson<InventoryItem>(`/inventory/${itemId}/adjust`, token, {
        method: "POST",
        body: JSON.stringify(payload),
    });
}

export function deactivateInventoryItem(
    token: string,
    itemId: number
): Promise<InventoryItem> {
    return requestJson<InventoryItem>(`/inventory/${itemId}/deactivate`, token, {
        method: "PATCH",
    });
}

export function fetchItemMovements(
    token: string,
    itemId: number
): Promise<StockMovement[]> {
    return requestJson<StockMovement[]>(`/inventory/${itemId}/movements`, token);
}