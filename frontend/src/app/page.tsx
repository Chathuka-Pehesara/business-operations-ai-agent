import Link from "next/link";

export default function Home() {
  return (
    <div className="min-h-screen bg-white text-neutral-900">
      <main className="mx-auto max-w-4xl px-6 py-16">
        <h1 className="text-3xl font-semibold tracking-tight">
          Business Operations AI Agent
        </h1>
        <p className="mt-2 text-neutral-600">
          Phase 2 workspace is active. Jump directly to your operational views below.
        </p>

        <div className="mt-8 flex flex-wrap gap-4">
          <Link
            href="/inventory"
            className="rounded-lg bg-neutral-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-neutral-800"
          >
            Inventory
          </Link>
          <Link
            href="/suppliers"
            className="rounded-lg border border-neutral-300 px-4 py-2.5 text-sm font-medium text-neutral-900 hover:bg-neutral-100"
          >
            Suppliers &amp; Offers
          </Link>
          <Link
            href="/purchase-orders"
            className="rounded-lg border border-neutral-300 px-4 py-2.5 text-sm font-medium text-neutral-900 hover:bg-neutral-100"
          >
            Purchase Orders
          </Link>
        </div>
      </main>
    </div>
  );
}