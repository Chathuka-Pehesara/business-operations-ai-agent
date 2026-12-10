"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000";

interface UserProfile {
    id: number;
    email: string;
    full_name: string;
    role: string;
    is_active: boolean;
}

export default function DashboardPage() {
    const router = useRouter();
    const [user, setUser] = useState<UserProfile | null>(null);
    const [loading, setLoading] = useState<boolean>(true);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    useEffect(() => {
        const token =
            typeof window !== "undefined"
                ? window.localStorage.getItem("bizops_token")
                : null;

        if (!token) {
            router.replace("/login");
            return;
        }

        async function loadUser(authToken: string) {
            try {
                const res = await fetch(`${API_BASE}/api/v1/auth/me`, {
                    headers: { Authorization: `Bearer ${authToken}` },
                });

                if (!res.ok) {
                    window.localStorage.removeItem("bizops_token");
                    router.replace("/login");
                    return;
                }

                const profile = (await res.json()) as UserProfile;
                setUser(profile);
            } catch (err) {
                setErrorMsg(
                    err instanceof Error ? err.message : "Failed to load user profile."
                );
            } finally {
                setLoading(false);
            }
        }

        void loadUser(token);
    }, [router]);

    const handleSignOut = () => {
        if (typeof window !== "undefined") {
            window.localStorage.removeItem("bizops_token");
        }
        router.replace("/login");
    };

    return (
        <div className="min-h-screen bg-white px-4 py-12 text-neutral-900">
            <main className="mx-auto w-full max-w-4xl space-y-6">
                <header className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-200 pb-4">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight text-neutral-950">
                            Dashboard
                        </h1>
                        <p className="mt-1 text-sm text-neutral-600">
                            {loading
                                ? "Checking session..."
                                : user
                                    ? `${user.full_name} (${user.email}) · ${user.role}`
                                    : "Workspace overview"}
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={handleSignOut}
                        className="rounded-lg border border-neutral-300 bg-white px-3.5 py-2 text-sm font-medium text-neutral-800 transition hover:bg-neutral-100"
                    >
                        Sign Out
                    </button>
                </header>

                {errorMsg && (
                    <div
                        role="alert"
                        className="rounded-xl border border-red-300 bg-red-50 p-3.5 text-sm text-red-800"
                    >
                        {errorMsg}
                    </div>
                )}

                <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-5">
                        <h2 className="text-base font-semibold text-neutral-950">
                            Inventory
                        </h2>
                        <p className="mt-1 text-sm text-neutral-600">
                            View items, low-stock alerts, stock adjustments, and movement history.
                        </p>
                        <div className="mt-4">
                            <Link
                                href="/inventory"
                                className="inline-block rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-neutral-800"
                            >
                                Open Inventory
                            </Link>
                        </div>
                    </div>

                    <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-5">
                        <h2 className="text-base font-semibold text-neutral-950">
                            Suppliers &amp; Offers
                        </h2>
                        <p className="mt-1 text-sm text-neutral-600">
                            Review supplier pricing, lead times, and active offers.
                        </p>
                        <div className="mt-4">
                            <Link
                                href="/suppliers"
                                className="inline-block rounded-lg border border-neutral-300 bg-white px-4 py-2 text-sm font-medium text-neutral-900 transition hover:bg-neutral-100"
                            >
                                Open Suppliers
                            </Link>
                        </div>
                    </div>

                    <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-5">
                        <h2 className="text-base font-semibold text-neutral-950">
                            Purchase Orders
                        </h2>
                        <p className="mt-1 text-sm text-neutral-600">
                            Create draft purchase orders and monitor approval status.
                        </p>
                        <div className="mt-4">
                            <Link
                                href="/purchase-orders"
                                className="inline-block rounded-lg border border-neutral-300 bg-white px-4 py-2 text-sm font-medium text-neutral-900 transition hover:bg-neutral-100"
                            >
                                Open POs
                            </Link>
                        </div>
                    </div>
                </section>
            </main>
        </div>
    );
}