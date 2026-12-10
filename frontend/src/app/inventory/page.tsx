"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useCallback, useEffect, useState } from "react";
import {
    adjustInventoryStock,
    createInventoryItem,
    deactivateInventoryItem,
    fetchInventory,
    InventoryItem,
    MovementType,
} from "@/lib/inventoryApi";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000";

interface CurrentUser {
    id: number;
    email: string;
    full_name: string;
    role: string;
    is_active: boolean;
}

export default function InventoryPage() {
    const router = useRouter();
    const [token, setToken] = useState<string>("");
    const [authReady, setAuthReady] = useState<boolean>(false);
    const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);
    const [items, setItems] = useState<InventoryItem[]>([]);
    const [loading, setLoading] = useState<boolean>(false);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [statusMsg, setStatusMsg] = useState<string | null>(null);

    // Filters
    const [skuFilter, setSkuFilter] = useState("");
    const [nameFilter, setNameFilter] = useState("");
    const [categoryFilter, setCategoryFilter] = useState("");
    const [lowStockOnly, setLowStockOnly] = useState(false);

    // Admin create item form
    const [sku, setSku] = useState("");
    const [name, setName] = useState("");
    const [category, setCategory] = useState("");
    const [unit, setUnit] = useState("");
    const [quantity, setQuantity] = useState("0.000");
    const [reorderLevel, setReorderLevel] = useState("0.000");

    // Stock adjustment form
    const [selectedItemId, setSelectedItemId] = useState<number | null>(null);
    const [deltaQty, setDeltaQty] = useState("-1.000");
    const [movementType, setMovementType] = useState<MovementType>("ISSUE");
    const [reason, setReason] = useState("");

    const isAdmin = currentUser?.role === "ADMIN";

    useEffect(() => {
        const saved =
            typeof window !== "undefined"
                ? window.localStorage.getItem("bizops_token") ?? ""
                : "";

        if (!saved.trim()) {
            router.replace("/login");
            return;
        }

        setToken(saved);

        async function loadSession(authToken: string) {
            try {
                const res = await fetch(`${API_BASE}/api/v1/auth/me`, {
                    headers: { Authorization: `Bearer ${authToken}` },
                });
                if (!res.ok) {
                    if (typeof window !== "undefined") {
                        window.localStorage.removeItem("bizops_token");
                    }
                    router.replace("/login");
                    return;
                }
                const profile = (await res.json()) as CurrentUser;
                setCurrentUser(profile);
            } catch (err) {
                setErrorMsg(
                    err instanceof Error ? err.message : "Unable to verify user session."
                );
            } finally {
                setAuthReady(true);
            }
        }

        void loadSession(saved);
    }, [router]);

    const loadItems = useCallback(async () => {
        if (!token.trim()) {
            setItems([]);
            return;
        }
        setLoading(true);
        setErrorMsg(null);
        try {
            const data = await fetchInventory(token.trim(), {
                sku: skuFilter,
                name: nameFilter,
                category: categoryFilter,
                lowStockOnly,
            });
            setItems(data);
            if (data.length > 0 && selectedItemId === null) {
                setSelectedItemId(data[0].id);
            }
        } catch (err) {
            setErrorMsg(err instanceof Error ? err.message : "Failed to load inventory");
        } finally {
            setLoading(false);
        }
    }, [token, skuFilter, nameFilter, categoryFilter, lowStockOnly, selectedItemId]);

    useEffect(() => {
        if (authReady && token.trim()) {
            void loadItems();
        }
    }, [authReady, token, loadItems]);

    const handleCreateItem = async (e: FormEvent) => {
        e.preventDefault();
        if (!isAdmin) return;

        setErrorMsg(null);
        setStatusMsg(null);
        try {
            const created = await createInventoryItem(token.trim(), {
                sku: sku.trim(),
                name: name.trim(),
                category: category.trim(),
                unit: unit.trim(),
                quantity,
                reorder_level: reorderLevel,
            });
            setSku("");
            setName("");
            setCategory("");
            setUnit("");
            setStatusMsg(`Created item ${created.sku} (${created.name}).`);
            await loadItems();
        } catch (err) {
            setErrorMsg(err instanceof Error ? err.message : "Could not create item");
        }
    };

    const handleAdjustStock = async (e: FormEvent) => {
        e.preventDefault();
        if (!selectedItemId) {
            setErrorMsg("Select an inventory item first.");
            return;
        }
        setErrorMsg(null);
        setStatusMsg(null);
        try {
            const updated = await adjustInventoryStock(token.trim(), selectedItemId, {
                delta_quantity: deltaQty,
                movement_type: movementType,
                reason: reason.trim(),
            });
            setReason("");
            setStatusMsg(
                `Adjusted ${updated.sku}: new quantity is ${updated.quantity} ${updated.unit}.`
            );
            await loadItems();
        } catch (err) {
            setErrorMsg(err instanceof Error ? err.message : "Stock adjustment failed");
        }
    };

    const handleDeactivate = async (itemId: number, itemSku: string) => {
        if (!isAdmin) return;

        setErrorMsg(null);
        setStatusMsg(null);
        try {
            await deactivateInventoryItem(token.trim(), itemId);
            setStatusMsg(`Deactivated ${itemSku}.`);
            await loadItems();
        } catch (err) {
            setErrorMsg(err instanceof Error ? err.message : "Failed to deactivate item");
        }
    };

    const inputClass =
        "w-full rounded-lg border border-neutral-300 bg-white px-3.5 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none";

    return (
        <div className="min-h-screen bg-white text-neutral-900">
            <main className="mx-auto max-w-6xl space-y-6 px-6 py-8">
                <header className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-200 pb-5">
                    <div>
                        <div className="flex items-center gap-3">
                            <h1 className="text-2xl font-semibold tracking-tight text-neutral-950">
                                Inventory Management
                            </h1>
                            {currentUser && (
                                <span className="rounded-full border border-neutral-300 bg-neutral-100 px-2.5 py-0.5 text-xs font-medium text-neutral-800">
                                    {currentUser.role}
                                </span>
                            )}
                        </div>
                        <p className="mt-1 text-sm text-neutral-600">
                            {currentUser
                                ? `${currentUser.full_name} · ${currentUser.email}`
                                : "Stock tracking, adjustments, and movement history."}
                        </p>
                    </div>

                    <div className="flex items-center gap-2.5">
                        <Link
                            href="/dashboard"
                            className="rounded-lg border border-neutral-300 bg-white px-3.5 py-2 text-sm font-medium text-neutral-800 transition hover:bg-neutral-100"
                        >
                            Dashboard
                        </Link>
                    </div>
                </header>

                {errorMsg && (
                    <div
                        role="alert"
                        className="rounded-xl border border-red-300 bg-red-50 p-3.5 text-sm text-red-800"
                    >
                        {errorMsg}
                    </div>
                )}

                {statusMsg && (
                    <div
                        role="status"
                        className="rounded-xl border border-emerald-300 bg-emerald-50 p-3.5 text-sm text-emerald-800"
                    >
                        {statusMsg}
                    </div>
                )}

                <section
                    aria-label="Inventory filters"
                    className="grid grid-cols-1 gap-3 rounded-xl border border-neutral-200 bg-neutral-50 p-4 md:grid-cols-5"
                >
                    <input
                        type="text"
                        aria-label="Filter by SKU"
                        placeholder="SKU"
                        value={skuFilter}
                        onChange={(e) => setSkuFilter(e.target.value)}
                        className={inputClass}
                    />
                    <input
                        type="text"
                        aria-label="Filter by Name"
                        placeholder="Item name"
                        value={nameFilter}
                        onChange={(e) => setNameFilter(e.target.value)}
                        className={inputClass}
                    />
                    <input
                        type="text"
                        aria-label="Filter by Category"
                        placeholder="Category"
                        value={categoryFilter}
                        onChange={(e) => setCategoryFilter(e.target.value)}
                        className={inputClass}
                    />
                    <label className="flex items-center gap-2 px-1 text-sm text-neutral-700">
                        <input
                            type="checkbox"
                            checked={lowStockOnly}
                            onChange={(e) => setLowStockOnly(e.target.checked)}
                            className="h-4 w-4 rounded border-neutral-300 accent-neutral-900"
                        />
                        Low stock only
                    </label>
                    <button
                        type="button"
                        onClick={() => void loadItems()}
                        className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-neutral-800"
                    >
                        Refresh
                    </button>
                </section>

                <section
                    aria-label="Inventory items"
                    className="overflow-x-auto rounded-xl border border-neutral-200 bg-white"
                >
                    <table className="w-full border-collapse text-left text-sm">
                        <thead className="border-b border-neutral-200 bg-neutral-100 text-xs uppercase tracking-wider text-neutral-600">
                            <tr>
                                <th className="p-3.5 font-medium">SKU</th>
                                <th className="p-3.5 font-medium">Name</th>
                                <th className="p-3.5 font-medium">Category</th>
                                <th className="p-3.5 font-medium">Quantity</th>
                                <th className="p-3.5 font-medium">Reorder Level</th>
                                <th className="p-3.5 font-medium">Status</th>
                                <th className="p-3.5 font-medium">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-neutral-200">
                            {loading ? (
                                <tr>
                                    <td colSpan={7} className="p-5 text-center text-neutral-500">
                                        Loading inventory...
                                    </td>
                                </tr>
                            ) : items.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="p-5 text-center text-neutral-500">
                                        No matching inventory items found.
                                    </td>
                                </tr>
                            ) : (
                                items.map((item) => (
                                    <tr key={item.id} className="hover:bg-neutral-50">
                                        <td className="p-3.5 font-mono text-neutral-800">{item.sku}</td>
                                        <td className="p-3.5 font-medium text-neutral-950">
                                            <Link
                                                href={`/inventory/${item.id}`}
                                                className="underline decoration-neutral-300 underline-offset-4 hover:text-neutral-700"
                                            >
                                                {item.name}
                                            </Link>
                                        </td>
                                        <td className="p-3.5 text-neutral-700">{item.category}</td>
                                        <td className="p-3.5 text-neutral-800">
                                            {item.quantity} {item.unit}
                                        </td>
                                        <td className="p-3.5 text-neutral-700">
                                            {item.reorder_level} {item.unit}
                                        </td>
                                        <td className="p-3.5">
                                            {item.is_low_stock ? (
                                                <span className="rounded-md bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900">
                                                    Low Stock
                                                </span>
                                            ) : (
                                                <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-900">
                                                    Healthy
                                                </span>
                                            )}
                                        </td>
                                        <td className="p-3.5">
                                            <div className="flex flex-wrap gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => setSelectedItemId(item.id)}
                                                    className="rounded-lg border border-neutral-300 bg-white px-2.5 py-1 text-xs font-medium text-neutral-800 transition hover:bg-neutral-100"
                                                >
                                                    Adjust
                                                </button>
                                                <Link
                                                    href={`/inventory/${item.id}`}
                                                    className="rounded-lg border border-neutral-300 bg-white px-2.5 py-1 text-xs font-medium text-neutral-800 transition hover:bg-neutral-100"
                                                >
                                                    History
                                                </Link>
                                                {isAdmin && (
                                                    <button
                                                        type="button"
                                                        onClick={() => void handleDeactivate(item.id, item.sku)}
                                                        className="rounded-lg border border-red-300 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700 transition hover:bg-red-100"
                                                    >
                                                        Deactivate
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </section>

                <div
                    className={`grid grid-cols-1 gap-6 ${isAdmin ? "md:grid-cols-2" : "md:grid-cols-1"
                        }`}
                >
                    {isAdmin && (
                        <form
                            onSubmit={handleCreateItem}
                            className="space-y-3.5 rounded-xl border border-neutral-200 bg-neutral-50 p-6"
                        >
                            <div className="flex items-center justify-between">
                                <h2 className="text-base font-semibold text-neutral-950">
                                    Create Inventory Item
                                </h2>
                                <span className="rounded-md bg-neutral-200 px-2 py-0.5 text-xs font-medium text-neutral-800">
                                    Admin Only
                                </span>
                            </div>
                            <input
                                type="text"
                                required
                                placeholder="SKU"
                                value={sku}
                                onChange={(e) => setSku(e.target.value)}
                                className={inputClass}
                            />
                            <input
                                type="text"
                                required
                                placeholder="Item name"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                className={inputClass}
                            />
                            <div className="grid grid-cols-2 gap-3">
                                <input
                                    type="text"
                                    required
                                    placeholder="Category"
                                    value={category}
                                    onChange={(e) => setCategory(e.target.value)}
                                    className={inputClass}
                                />
                                <input
                                    type="text"
                                    required
                                    placeholder="Unit"
                                    value={unit}
                                    onChange={(e) => setUnit(e.target.value)}
                                    className={inputClass}
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-medium text-neutral-700">
                                        Initial Quantity
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        value={quantity}
                                        onChange={(e) => setQuantity(e.target.value)}
                                        className={`mt-1.5 ${inputClass}`}
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-neutral-700">
                                        Reorder Level
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        value={reorderLevel}
                                        onChange={(e) => setReorderLevel(e.target.value)}
                                        className={`mt-1.5 ${inputClass}`}
                                    />
                                </div>
                            </div>
                            <button
                                type="submit"
                                className="rounded-lg bg-neutral-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-neutral-800"
                            >
                                Create Item
                            </button>
                        </form>
                    )}

                    <form
                        onSubmit={handleAdjustStock}
                        className="space-y-3.5 rounded-xl border border-neutral-200 bg-neutral-50 p-6"
                    >
                        <h2 className="text-base font-semibold text-neutral-950">
                            Adjust Stock
                        </h2>
                        <div>
                            <label htmlFor="adjust-item" className="block text-xs font-medium text-neutral-700">
                                Target Item
                            </label>
                            <select
                                id="adjust-item"
                                value={selectedItemId ?? ""}
                                onChange={(e) => setSelectedItemId(Number(e.target.value) || null)}
                                className={`mt-1.5 ${inputClass}`}
                            >
                                <option value="">Select item</option>
                                {items.map((item) => (
                                    <option key={item.id} value={item.id}>
                                        {item.sku} — {item.name} ({item.quantity} {item.unit})
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label htmlFor="movement-type" className="block text-xs font-medium text-neutral-700">
                                    Movement Type
                                </label>
                                <select
                                    id="movement-type"
                                    value={movementType}
                                    onChange={(e) => setMovementType(e.target.value as MovementType)}
                                    className={`mt-1.5 ${inputClass}`}
                                >
                                    <option value="ISSUE">ISSUE</option>
                                    <option value="RECEIPT">RECEIPT</option>
                                    <option value="ADJUSTMENT">ADJUSTMENT</option>
                                </select>
                            </div>
                            <div>
                                <label htmlFor="delta-qty" className="block text-xs font-medium text-neutral-700">
                                    Delta Quantity
                                </label>
                                <input
                                    id="delta-qty"
                                    type="text"
                                    required
                                    value={deltaQty}
                                    onChange={(e) => setDeltaQty(e.target.value)}
                                    className={`mt-1.5 ${inputClass}`}
                                />
                            </div>
                        </div>
                        <div>
                            <label htmlFor="adjust-reason" className="block text-xs font-medium text-neutral-700">
                                Adjustment Reason
                            </label>
                            <input
                                id="adjust-reason"
                                type="text"
                                required
                                placeholder="Enter adjustment reason"
                                value={reason}
                                onChange={(e) => setReason(e.target.value)}
                                className={`mt-1.5 ${inputClass}`}
                            />
                        </div>
                        <button
                            type="submit"
                            className="rounded-lg bg-neutral-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-neutral-800"
                        >
                            Record Adjustment
                        </button>
                    </form>
                </div>
            </main>
        </div>
    );
}