"use client";

import { useGetPendingWithdrawsQuery } from "@/redux/features/withdraw/withdrawApi";
import { RefreshCw, Search, X } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

type Withdrawal = {
  _id: string;
  userId?: string;
  customerId?: string;
  name?: string;
  email?: string;
  sl_no?: string;
  createdAt: string;
  netWork: string;
  amount: number;
  netAmount: number;
  status: string;
};

const money = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 8,
});

export default function PendingWithdrawPage() {
  const [search, setSearch] = useState("");
  const { data, error, isLoading, isFetching, refetch } =
    useGetPendingWithdrawsQuery(undefined, { refetchOnMountOrArgChange: true });
  // The API returns 404 instead of an empty list when the queue is empty.
  const empty =
    error &&
    "status" in error &&
    error.status === 404 &&
    (error.data as { message?: string })?.message ===
      "No pending withdraws found";
  const requests = useMemo(() => {
    const rows: Withdrawal[] = data?.withdraws ?? [];
    return rows
      .filter((row) => row.status === "pending")
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  }, [data]);
  const query = search.trim().toLowerCase();
  const results = useMemo(
    () =>
      query
        ? requests.filter((row) =>
            [row.customerId, row.email, row.name, row.userId].some(
              (value) =>
                typeof value === "string" &&
                value.toLowerCase().includes(query),
            ),
          )
        : requests,
    [requests, query],
  );
  const failed = !!error && !empty;
  return (
    <main className="mx-auto w-full min-w-0 max-w-7xl space-y-5 p-4 text-neutral-100 md:p-8">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-semibold tracking-tight md:text-2xl">
          Pending Withdrawals
        </h1>
        <button
          type="button"
          onClick={() => refetch()}
          disabled={isFetching}
          className="flex items-center gap-2 rounded-lg border border-neutral-700 px-3 py-2 text-sm hover:bg-neutral-800 disabled:opacity-60"
        >
          <RefreshCw size={15} className={isFetching ? "animate-spin" : ""} />{" "}
          Refresh
        </button>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-lg">
          <Search
            size={17}
            className="absolute left-3 top-3.5 text-neutral-400"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by UID, email or name"
            aria-label="Search by UID, email or name"
            className="h-11 w-full rounded-lg border border-neutral-700 bg-neutral-900 px-10 text-sm outline-none focus:border-emerald-500"
          />
          {search && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setSearch("")}
              className="absolute right-2 top-2 p-1 text-neutral-400 hover:text-white"
            >
              <X size={18} />
            </button>
          )}
        </div>
        {!failed && !isLoading && (
          <span aria-live="polite" className="text-sm text-neutral-400">
            {empty ? 0 : results.length} of {empty ? 0 : requests.length}{" "}
            pending
          </span>
        )}
      </div>
      <div
        className="overflow-x-auto rounded-xl border border-neutral-800"
        aria-busy={isFetching}
      >
        {isLoading || failed || empty || !results.length ? (
          <p
            role="status"
            className="p-10 text-center text-sm text-neutral-400"
          >
            {isLoading
              ? "Loading withdrawals…"
              : failed
                ? "Could not load withdrawals. Please refresh."
                : empty || !requests.length
                  ? "No pending withdrawals."
                  : "No matching withdrawals."}
          </p>
        ) : (
          <table className="w-full whitespace-nowrap text-left text-sm">
            <thead className="bg-neutral-900 text-xs text-neutral-400">
              <tr>
                {[
                  "Request",
                  "UID",
                  "Name / Email",
                  "Network",
                  "Amount (USDT)",
                  "Net (USDT)",
                  "Details",
                ].map((title, i) => (
                  <th
                    key={title}
                    scope="col"
                    className={`px-4 py-3 font-medium ${i === 4 || i === 5 ? "text-right" : ""}`}
                  >
                    {title}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-800">
              {results.map((row) => (
                <tr key={row._id} className="hover:bg-neutral-900">
                  <td className="px-4 py-3">
                    {row.sl_no || row._id}
                    <div className="mt-1 text-xs text-neutral-400">
                      {new Date(row.createdAt).toLocaleString("en-GB")}
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs">
                    {row.customerId || "—"}
                  </td>
                  <td className="px-4 py-3">
                    {row.name || "—"}
                    <div className="mt-1 text-xs text-neutral-400">
                      {row.email || "—"}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    {row.netWork === "BINANCE_PAY"
                      ? "Binance Pay"
                      : row.netWork}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {money.format(row.amount)}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-emerald-400">
                    {row.netAmount == null ? "—" : money.format(row.netAmount)}
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      href={`/withdrawals/${row._id}`}
                      className="rounded-md border border-neutral-700 px-3 py-1.5 hover:bg-neutral-800"
                    >
                      View
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </main>
  );
}
