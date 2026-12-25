"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight, RefreshCw } from "lucide-react";
import { useGetAllDepositRequestsQuery } from "@/redux/features/deposit/depositApi";

const limit = 25;

export default function DepositReviewQueue() {
  const [page, setPage] = useState(1);
  const { currentData, isError, isFetching, refetch } =
    useGetAllDepositRequestsQuery(
      { status: "review", page, limit },
      { refetchOnMountOrArgChange: true },
    );
  const total = currentData?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / limit));
  useEffect(() => {
    if (currentData && page > pages) setPage(pages);
  }, [currentData, page, pages]);

  return (
    <main className="mx-auto min-h-screen max-w-5xl px-3 py-6 text-neutral-100 sm:px-6">
      <Link
        href="/deposits/all"
        className="text-sm text-emerald-300 hover:underline"
      >
        All deposits
      </Link>
      <div className="mt-3 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">
          Needs Review{" "}
          {currentData && <span className="ml-2 text-amber-300">{total}</span>}
        </h1>
        <button
          type="button"
          disabled={isFetching}
          onClick={() => refetch()}
          className="inline-flex items-center gap-2 rounded-lg border border-white/15 px-3 py-2 text-sm hover:bg-white/5"
        >
          <RefreshCw size={15} className={isFetching ? "animate-spin" : ""} />{" "}
          Refresh
        </button>
      </div>
      <p className="mt-2 text-sm text-neutral-400">
        Payments held for deposit limits across all dates. Check each receipt
        before approving.
      </p>
      <div className="mt-6 divide-y divide-white/10 overflow-hidden rounded-xl border border-white/10 bg-[#0E1014]">
        {isError ? (
          <p role="alert" className="p-6 text-rose-300">
            Could not load payments. Use Refresh to try again.
          </p>
        ) : !currentData ? (
          <p role="status" className="p-6 text-neutral-300">
            Loading payments...
          </p>
        ) : total === 0 ? (
          <p className="p-8 text-center text-neutral-300">
            No deposits are awaiting review.
          </p>
        ) : (
          currentData.deposits.map((d) => (
            <Link
              key={d._id}
              href={"/deposits/" + d._id}
              className="grid grid-cols-2 items-center gap-3 p-4 text-sm hover:bg-white/5 sm:grid-cols-[1.4fr_1fr_auto_auto] sm:gap-6"
            >
              <div className="min-w-0">
                <p className="break-words font-semibold">
                  {d.name || d.email || "Customer"}
                </p>
                <p className="mt-1 text-xs text-neutral-400">{d.customerId}</p>
              </div>
              <div className="text-right sm:text-left">
                <p>{d.provider === "BLOCKBEE" ? "BlockBee" : "Binance Pay"}</p>
                <p className="mt-1 text-xs text-neutral-400">
                  {d.verifiedAt &&
                    new Date(d.verifiedAt).toLocaleString("en-US")}
                </p>
              </div>
              <p className="font-semibold tabular-nums text-amber-200">
                {d.amount} USDT
              </p>
              <span className="inline-flex items-center justify-end gap-1 text-emerald-300">
                Review <ArrowUpRight size={16} />
              </span>
            </Link>
          ))
        )}
      </div>
      {pages > 1 && (
        <nav
          aria-label="Review pages"
          className="mt-5 flex items-center justify-between text-sm"
        >
          <button
            type="button"
            className="rounded-lg border border-white/15 px-3 py-2 disabled:opacity-40"
            disabled={page === 1 || isFetching}
            onClick={() => setPage(page - 1)}
          >
            Previous
          </button>
          <span>
            Page {page} of {pages}
          </span>
          <button
            type="button"
            className="rounded-lg border border-white/15 px-3 py-2 disabled:opacity-40"
            disabled={page >= pages || isFetching}
            onClick={() => setPage(page + 1)}
          >
            Next
          </button>
        </nav>
      )}
    </main>
  );
}
