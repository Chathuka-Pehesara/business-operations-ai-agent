"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    const token =
      typeof window !== "undefined"
        ? window.localStorage.getItem("bizops_token")
        : null;

    const target = token ? "/dashboard" : "/login";
    router.replace(target);

    const timer = window.setTimeout(() => {
      if (window.location.pathname === "/") {
        window.location.replace(target);
      }
    }, 300);

    return () => window.clearTimeout(timer);
  }, [router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-white text-sm text-neutral-600">
      Redirecting...
    </div>
  );
}