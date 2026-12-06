"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000";

const SEEDED_USERS = {
    staff: {
        email: "staff@bizops.local",
        password: "StaffPass123!",
        label: "Staff",
    },
    manager: {
        email: "manager@bizops.local",
        password: "ManagerPass123!",
        label: "Manager",
    },
    viewer: {
        email: "viewer@bizops.local",
        password: "ViewerPass123!",
        label: "Viewer",
    },
} as const;

export default function LoginPage() {
    const router = useRouter();
    const [email, setEmail] = useState<string>(SEEDED_USERS.staff.email);
    const [password, setPassword] = useState<string>(SEEDED_USERS.staff.password);
    const [submitting, setSubmitting] = useState<boolean>(false);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    const handleQuickFill = (role: keyof typeof SEEDED_USERS) => {
        setErrorMsg(null);
        setEmail(SEEDED_USERS[role].email);
        setPassword(SEEDED_USERS[role].password);
    };

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setSubmitting(true);
        setErrorMsg(null);

        try {
            const res = await fetch(`${API_BASE}/api/v1/auth/login`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: email.trim(), password }),
            });

            const data = await res.json();
            if (!res.ok) {
                setErrorMsg(data?.error?.message ?? "Sign in failed. Check your credentials.");
                return;
            }

            if (typeof window !== "undefined" && data?.access_token) {
                window.localStorage.setItem("bizops_token", data.access_token);
            }

            router.push("/inventory");
        } catch (err) {
            setErrorMsg(err instanceof Error ? err.message : "Network error while signing in.");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="min-h-screen bg-white px-4 py-12 text-neutral-900">
            <main className="mx-auto w-full max-w-md space-y-5">
                <div className="flex items-center justify-between border-b border-neutral-200 pb-4">
                    <h1 className="text-2xl font-semibold tracking-tight text-neutral-950">
                        Sign In
                    </h1>
                    <Link
                        href="/inventory"
                        className="text-sm text-neutral-600 underline decoration-neutral-300 underline-offset-4 transition hover:text-neutral-950"
                    >
                        Go to Inventory
                    </Link>
                </div>

                {errorMsg && (
                    <div
                        role="alert"
                        className="rounded-xl border border-red-300 bg-red-50 p-3.5 text-sm text-red-800"
                    >
                        {errorMsg}
                    </div>
                )}

                <form
                    onSubmit={handleSubmit}
                    className="space-y-4 rounded-xl border border-neutral-200 bg-neutral-50 p-6"
                >
                    <div>
                        <label htmlFor="login-email" className="block text-xs font-medium text-neutral-700">
                            Email
                        </label>
                        <input
                            id="login-email"
                            type="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="mt-1.5 w-full rounded-lg border border-neutral-300 bg-white px-3.5 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none"
                        />
                    </div>

                    <div>
                        <label htmlFor="login-password" className="block text-xs font-medium text-neutral-700">
                            Password
                        </label>
                        <input
                            id="login-password"
                            type="password"
                            required
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="mt-1.5 w-full rounded-lg border border-neutral-300 bg-white px-3.5 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={submitting}
                        className="w-full rounded-lg bg-neutral-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-neutral-800 disabled:opacity-50"
                    >
                        {submitting ? "Signing In..." : "Sign In"}
                    </button>
                </form>

                <section className="rounded-xl border border-neutral-200 bg-neutral-50 p-4">
                    <p className="text-xs font-medium text-neutral-600">
                        Quick-fill seeded test users:
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                        {(Object.keys(SEEDED_USERS) as Array<keyof typeof SEEDED_USERS>).map((role) => (
                            <button
                                key={role}
                                type="button"
                                onClick={() => handleQuickFill(role)}
                                className="rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-xs font-medium text-neutral-800 transition hover:bg-neutral-100"
                            >
                                {SEEDED_USERS[role].label}
                            </button>
                        ))}
                    </div>
                </section>
                <p className="text-center text-xs text-neutral-600">
                    Need an account?{" "}
                    <Link
                        href="/register"
                        className="font-medium text-neutral-900 underline decoration-neutral-300 underline-offset-4 transition hover:text-neutral-950"
                    >
                        Register
                    </Link>
                </p>
            </main>
        </div>
    );
}