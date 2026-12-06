"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
    fetchInventoryItem,
    fetchItemMovements,
    InventoryItem,
    StockMovement,
} from "@/lib/inventoryApi";

export default function InventoryItemDetailPage() {
    const params = useParams<{ id: string }>();
    const itemId = Number(params.id);

    const [token, setToken] = useState("");
    const [item, setItem] = useState<InventoryItem | null>(null);
    const [movements, setMovements] = useState<StockMovement[]>([]);
    const [loading, setLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    useEffect(() => {
        const saved =
            typeof window !== "undefined"
                ? window.localStorage.getItem("bizops_token") ?? ""
                : "";
        setToken(saved);
    }, []);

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

    return (
        <main className="mx-auto max-w-5xl space-y-6 p-6">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-bold">Item & Stock Movement History</h1>
                <Link href="/inventory" className="text-sm underline">
                    Back to Inventory
                </Link>
            </div>

            {errorMsg && (
                <div role="alert" className="rounded border border-red-400 bg-red-50 p-3 text-sm text-red-800">
                    {errorMsg}
                </div>
            )}

            {loading ? (
                <p className="text-sm text-gray-500">Loading movement history...</p>
            ) : !item ? (
                <p className="text-sm text-gray-500">
                    Item not loaded. Make sure your Bearer token is saved on the Inventory page.
                </p>
            ) : (
                <>
                    <section className="rounded border p-4 text-sm">
                        <p>
                            <strong>SKU:</strong> <span className="font-mono">{item.sku}</span>
                        </p>
                        <p>
                            <strong>Name:</strong> {item.name} ({item.category})
                        </p>
                        <p>
                            <strong>Current Stock:</strong> {item.quantity} {item.unit} (Reorder at{" "}
                            {item.reorder_level} {item.unit})
                        </p>
                    </section>

                    <section className="overflow-x-auto rounded border">
                        <table className="w-full border-collapse text-left text-sm">
                            <thead className="border-b bg-gray-50">
                                <tr>
                                    <th className="p-3">When</th>
                                    <th className="p-3">Type</th>
                                    <th className="p-3">Delta</th>
                                    <th className="p-3">Resulting Qty</th>
                                    <th className="p-3">Reason</th>
                                </tr>
                            </thead>
                            <tbody>
                                {movements.length === 0 ? (
                                    <tr>
                                        <td colSpan={5} className="p-4 text-center text-gray-500">
                                            No stock movements recorded yet.
                                        </td>
                                    </tr>
                                ) : (
                                    movements.map((mv) => (
                                        <tr key={mv.id} className="border-b">
                                            <td className="p-3">{new Date(mv.created_at).toLocaleString()}</td>
                                            <td className="p-3">{mv.movement_type}</td>
                                            <td className="p-3">
                                                {mv.delta_quantity} {item.unit}
                                            </td>
                                            <td className="p-3">
                                                {mv.resulting_quantity} {item.unit}
                                            </td>
                                            <td className="p-3">{mv.reason}</td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </section>
                </>
            )}
        </main>
    );
}