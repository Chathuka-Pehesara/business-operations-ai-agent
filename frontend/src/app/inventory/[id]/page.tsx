"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
    deactivateInventoryItem,
    fetchInventoryItem,
    fetchItemMovements,
    InventoryItem,
    StockMovement,
} from "@/lib/inventoryApi";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000";

interface CurrentUser {
    id: number;
    email: string;
    full_name: string;
    role: string;
}

export default function InventoryItemDetailPage() {
    const router = useRouter();
    const params = useParams<{ id: string }>();
    const itemId = Number(params.id);

    const [token, setToken] = useState("");
    const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);
    const [item, setItem] = useState<InventoryItem | null>(null);
    const [movements, setMovements] = useState<StockMovement[]>([]);
    const [loading, setLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [statusMsg, setStatusMsg] = useState<string | null>(null);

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
                if (res.ok) {
                    const profile = (await res.json()) as CurrentUser;
                    setCurrentUser(profile);
                }
            } catch {
                // Handled by item fetch if session is invalid
            }
        }

        void loadSession(saved);
    }, [router]);

    useEffect(() => {
        async function loadDetails() {
            if (!token.trim() || Number.isNaN(itemId)) {
                setLoading(false);
                return;
            }
            setLoading(true);
            setErrorMsg(null);
            try {
                const [itemData, movementData] = await Promise.all([
                    fetchInventoryItem(token.trim(), itemId),
                    fetchItemMovements(token.trim(), itemId),
                ]);
                setItem(itemData);
                setMovements(movementData);
            } catch (err) {
                setErrorMsg(err instanceof Error ? err.message : "Failed to load item details");
            } finally {
                setLoading(false);
            }
        }
        void loadDetails();
    }, [token, itemId]);

    const handleDeactivate = async () => {
        if (!isAdmin || !item || !token.trim()) return;
        setErrorMsg(null);
        setStatusMsg(null);
        try {
            await deactivateInventoryItem(token.trim(), item.id);
            setStatusMsg(`Deactivated ${item.sku}.`);
            const refreshed = await fetchInventoryItem(token.trim(), item.id);
            setItem(refreshed);
        } catch (err) {
            setErrorMsg(err instanceof Error ? err.message : "Failed to deactivate item");
        }
    };

    return (
        <div className="min-h-screen bg-white text-neutral-900">
            <main className="mx-auto max-w-5xl space-y-6 px-6 py-8">
                <header className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-200 pb-5">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight text-neutral-950">
                            Item &amp; Stock Movement History
                        </h1>
                        {currentUser && (
                            <p className="mt-1 text-sm text-neutral-600">
                                {currentUser.full_name} · {currentUser.role}
                            </p>
                        )}
                    </div>

                    <div className="flex items-center gap-2.5">
                        {isAdmin && item && item.is_active && (
                            <button
                                type="button"
                                onClick={() => void handleDeactivate()}
                                className="rounded-lg border border-red-300 bg-red-50 px-3.5 py-2 text-sm font-medium text-red-700 transition hover:bg-red-100"
                            >
                                Deactivate Item
                            </button>
                        )}
                        <Link
                            href="/inventory"
                            className="rounded-lg border border-neutral-300 bg-white px-3.5 py-2 text-sm font-medium text-neutral-800 transition hover:bg-neutral-100"
                        >
                            Back to Inventory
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

                {loading ? (
                    <p className="text-sm text-neutral-500">Loading movement history...</p>
                ) : !item ? (
                    <p className="text-sm text-neutral-500">Item record not available.</p>
                ) : (
                    <>
                        <section className="grid grid-cols-1 gap-4 rounded-xl border border-neutral-200 bg-neutral-50 p-5 text-sm sm:grid-cols-3">
                            <div>
                                <p className="text-xs font-medium text-neutral-500">SKU &amp; Name</p>
                                <p className="mt-1 font-medium text-neutral-950">
                                    <span className="font-mono">{item.sku}</span> — {item.name}
                                </p>
                                <p className="mt-0.5 text-xs text-neutral-600">{item.category}</p>
                            </div>
                            <div>
                                <p className="text-xs font-medium text-neutral-500">Current Stock</p>
                                <p className="mt-1 text-base font-semibold text-neutral-950">
                                    {item.quantity} {item.unit}
                                </p>
                                <p className="mt-0.5 text-xs text-neutral-600">
                                    Reorder at {item.reorder_level} {item.unit}
                                </p>
                            </div>
                            <div>
                                <p className="text-xs font-medium text-neutral-500">Status</p>
                                <div className="mt-1.5 flex flex-wrap gap-2">
                                    {item.is_low_stock ? (
                                        <span className="rounded-md bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900">
                                            Low Stock
                                        </span>
                                    ) : (
                                        <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-900">
                                            Healthy
                                        </span>
                                    )}
                                    {!item.is_active && (
                                        <span className="rounded-md bg-neutral-200 px-2 py-0.5 text-xs font-semibold text-neutral-700">
                                            Inactive
                                        </span>
                                    )}
                                </div>
                            </div>
                        </section>

                        <section className="overflow-x-auto rounded-xl border border-neutral-200 bg-white">
                            <table className="w-full border-collapse text-left text-sm">
                                <thead className="border-b border-neutral-200 bg-neutral-100 text-xs uppercase tracking-wider text-neutral-600">
                                    <tr>
                                        <th className="p-3.5 font-medium">When</th>
                                        <th className="p-3.5 font-medium">Type</th>
                                        <th className="p-3.5 font-medium">Delta</th>
                                        <th className="p-3.5 font-medium">Resulting Qty</th>
                                        <th className="p-3.5 font-medium">Reason</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-neutral-200">
                                    {movements.length === 0 ? (
                                        <tr>
                                            <td colSpan={5} className="p-5 text-center text-neutral-500">
                                                No stock movements recorded yet.
                                            </td>
                                        </tr>
                                    ) : (
                                        movements.map((mv) => (
                                            <tr key={mv.id} className="hover:bg-neutral-50">
                                                <td className="p-3.5 text-neutral-700">
                                                    {new Date(mv.created_at).toLocaleString()}
                                                </td>
                                                <td className="p-3.5 font-medium text-neutral-900">
                                                    {mv.movement_type}
                                                </td>
                                                <td className="p-3.5 text-neutral-800">
                                                    {mv.delta_quantity} {item.unit}
                                                </td>
                                                <td className="p-3.5 text-neutral-800">
                                                    {mv.resulting_quantity} {item.unit}
                                                </td>
                                                <td className="p-3.5 text-neutral-700">{mv.reason}</td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </section>
                    </>
                )}
            </main>
        </div>
    );
}