"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000";

export default function RegisterPage() {
    const router = useRouter();
    const [fullName, setFullName] = useState<string>("");
    const [email, setEmail] = useState<string>("");
    const [password, setPassword] = useState<string>("");
    const [role, setRole] = useState<"STAFF" | "VIEWER">("STAFF");
    const [submitting, setSubmitting] = useState<boolean>(false);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setSubmitting(true);
        setErrorMsg(null);

        try {
            const res = await fetch(`${API_BASE}/api/v1/auth/register`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    full_name: fullName.trim(),
                    email: email.trim(),
                    password,
                    role,
                }),
            });

            const data = await res.json();
            if (!res.ok) {
                setErrorMsg(data?.error?.message ?? "Registration failed. Check your details.");
                return;
            }

            if (typeof window !== "undefined" && data?.access_token) {
                window.localStorage.setItem("bizops_token", data.access_token);
            }

            router.push("/inventory");
        } catch (err) {
            setErrorMsg(err instanceof Error ? err.message : "Network error while registering.");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="min-h-screen bg-white px-4 py-12 text-neutral-900">
            <main className="mx-auto w-full max-w-md space-y-5">
                <div className="flex items-center justify-between border-b border-neutral-200 pb-4">
                    <h1 className="text-2xl font-semibold tracking-tight text-neutral-950">
                        Create Account
                    </h1>
                    <Link
                        href="/login"
                        className="text-sm text-neutral-600 underline decoration-neutral-300 underline-offset-4 transition hover:text-neutral-950"
                    >
                        Sign In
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
                        <label htmlFor="reg-name" className="block text-xs font-medium text-neutral-700">
                            Full Name
                        </label>
                        <input
                            id="reg-name"
                            type="text"
                            required
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            className="mt-1.5 w-full rounded-lg border border-neutral-300 bg-white px-3.5 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none"
                        />
                    </div>

                    <div>
                        <label htmlFor="reg-email" className="block text-xs font-medium text-neutral-700">
                            Email
                        </label>
                        <input
                            id="reg-email"
                            type="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="mt-1.5 w-full rounded-lg border border-neutral-300 bg-white px-3.5 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none"
                        />
                    </div>

                    <div>
                        <label htmlFor="reg-password" className="block text-xs font-medium text-neutral-700">
                            Password
                        </label>
                        <input
                            id="reg-password"
                            type="password"
                            required
                            minLength={8}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="mt-1.5 w-full rounded-lg border border-neutral-300 bg-white px-3.5 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none"
                        />
                    </div>

                    <div>
                        <label htmlFor="reg-role" className="block text-xs font-medium text-neutral-700">
                            Role
                        </label>
                        <select
                            id="reg-role"
                            value={role}
                            onChange={(e) => setRole(e.target.value as "STAFF" | "VIEWER")}
                            className="mt-1.5 w-full rounded-lg border border-neutral-300 bg-white px-3.5 py-2 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none"
                        >
                            <option value="STAFF">STAFF</option>
                            <option value="VIEWER">VIEWER</option>
                        </select>
                    </div>

                    <button
                        type="submit"
                        disabled={submitting}
                        className="w-full rounded-lg bg-neutral-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-neutral-800 disabled:opacity-50"
                    >
                        {submitting ? "Creating Account..." : "Create Account"}
                    </button>
                </form>
            </main>
        </div>
    );
}