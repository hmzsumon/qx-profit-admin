"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { CheckCircle2, ExternalLink } from "lucide-react";
import toast from "react-hot-toast";
import {
  useApproveHeldDepositMutation,
  type Deposit,
} from "@/redux/features/deposit/depositApi";

type Props = {
  deposit: Deposit;
  review?: { allowed: boolean; message?: string };
};

export default function DepositReview({ deposit, review }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const submitting = useRef(false);
  const [reason, setReason] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState("");
  const [approve, { isLoading }] = useApproveHeldDepositMutation();
  const { _id, orderId, txId, updatedAt, amount, customerId, provider } =
    deposit;
  const allowed = !!(
    review?.allowed &&
    orderId &&
    txId &&
    updatedAt &&
    deposit.requiresReview &&
    deposit.status === "pending"
  );
  const label = provider === "BLOCKBEE" ? "BlockBee" : "Binance Pay";
  const explorer =
    provider === "BLOCKBEE" && txId && /^0x[a-f0-9]{64}$/i.test(txId)
      ? "https://bscscan.com/tx/" + txId
      : undefined;
  const back = (
    <Link
      href="/deposits/review"
      className="text-xs font-medium text-emerald-300 underline underline-offset-4"
    >
      Needs Review
    </Link>
  );

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (
      submitting.current ||
      !allowed ||
      !confirmed ||
      !orderId ||
      !txId ||
      !updatedAt ||
      reason.trim().length < 3
    )
      return;
    submitting.current = true;
    setError("");
    try {
      const result = await approve({
        depositId: _id,
        orderId,
        txId,
        updatedAt,
        reason: reason.trim(),
        confirmed: true,
      }).unwrap();
      if (
        !result.success ||
        result.depositId !== _id ||
        result.status !== "approved"
      )
        throw new Error();
      dialog.current?.close();
      toast.success(result.amount + " USDT credited.");
    } catch (e) {
      const response = e as { data?: { error?: string } };
      const message =
        response?.data?.error ||
        "Could not confirm approval. Check the latest status before retrying.";
      setError(message);
      toast.error(message);
    } finally {
      submitting.current = false;
    }
  }

  if (deposit.reviewApprovedBy && deposit.isApproved) {
    return (
      <section className="mb-5 space-y-2 rounded-xl border border-emerald-400/25 bg-emerald-400/5 p-4 text-sm">
        <h3 className="flex items-center gap-2 font-semibold text-emerald-300">
          <CheckCircle2 size={18} /> Approved after review
        </h3>
        <p>
          Credited {amount} USDT to {customerId}. Admin ID{" "}
          {deposit.reviewApprovedBy}
        </p>
        <p className="break-words text-neutral-300">{deposit.reviewReason}</p>
        {back}
      </section>
    );
  }
  return (
    <section className="mb-5 rounded-xl border border-amber-400/30 bg-amber-400/5 p-4 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-semibold text-amber-200">Deposit limit review</h3>
        {back}
      </div>
      <p className="mt-2 text-amber-100">{deposit.note}</p>
      {allowed ? (
        <>
          <p className="mt-3 text-emerald-300">
            KYC approved &middot; Verified {label} receipt on file
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <span>
              Credit to {customerId}{" "}
              <strong className="ml-1">{amount} USDT</strong>
            </span>
            <div className="flex flex-wrap items-center gap-4">
              {explorer && (
                <a
                  href={explorer}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-neutral-200 underline"
                >
                  View on BscScan <ExternalLink size={14} />
                </a>
              )}
              <button
                type="button"
                onClick={() => dialog.current?.showModal()}
                className="rounded-lg bg-emerald-400 px-4 py-2.5 font-semibold text-black hover:bg-emerald-300"
              >
                Review &amp; approve
              </button>
            </div>
          </div>
        </>
      ) : (
        <p role="alert" className="mt-3 text-rose-200">
          {review?.message ||
            "Approval unavailable. Refresh to check the payment."}
        </p>
      )}

      <dialog
        ref={dialog}
        aria-labelledby="approval-title"
        onCancel={(e) => {
          if (isLoading) e.preventDefault();
        }}
        onClose={() => {
          setReason("");
          setConfirmed(false);
          setError("");
        }}
        className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg overflow-auto rounded-2xl border border-white/10 bg-[#11141B] p-5 text-white shadow-xl backdrop:bg-black/75"
      >
        <form onSubmit={submit} className="space-y-4">
          <h2 id="approval-title" className="text-xl font-semibold">
            Approve this deposit?
          </h2>
          <div className="space-y-2 rounded-lg bg-white/5 p-3">
            <p className="font-semibold">
              {deposit.name} &middot; {customerId}
            </p>
            <p className="text-lg font-semibold text-emerald-300">
              Credit {amount} USDT
            </p>
            <p className="text-neutral-300">
              {label} &middot; Received {deposit.receivedAmount} USDT after fees
            </p>
            <p className="break-all text-xs text-neutral-300">
              Order ID {orderId}
            </p>
            <p className="break-all text-xs text-neutral-300">
              Transaction ID {txId}
            </p>
            {deposit.providerPaymentId && deposit.providerPaymentId !== txId && (
              <p className="break-all text-xs text-neutral-300">
                {label} reference {deposit.providerPaymentId}
              </p>
            )}
            {deposit.verifiedAt && (
              <p className="text-xs text-neutral-300">
                Verified {new Date(deposit.verifiedAt).toLocaleString("en-US")}
              </p>
            )}
          </div>
          <p>
            This credits the full deposit amount before fees. Only this payment
            will bypass the amount limit.
          </p>
          <label className="block">
            Reason for approval
            <textarea
              autoFocus
              required
              minLength={3}
              maxLength={300}
              rows={3}
              disabled={isLoading}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="mt-2 w-full rounded-lg border border-white/20 bg-black/30 p-3 focus:border-emerald-400"
            />
          </label>
          <label className="flex items-start gap-3 text-neutral-200">
            <input
              className="mt-1 accent-emerald-400"
              type="checkbox"
              checked={confirmed}
              required
              disabled={isLoading}
              onChange={(e) => setConfirmed(e.target.checked)}
            />
            I checked the payment with {label}, confirmed the customer and
            amount, and checked for any previous credit.
          </label>
          {error && (
            <p role="alert" className="text-rose-300">
              {error}
            </p>
          )}
          <div className="flex flex-wrap justify-end gap-3">
            <button
              type="button"
              disabled={isLoading}
              onClick={() => dialog.current?.close()}
              className="rounded-lg border border-white/25 px-4 py-2"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={
                !allowed || !confirmed || isLoading || reason.trim().length < 3
              }
              className="rounded-lg bg-emerald-400 px-4 py-2.5 font-semibold text-black disabled:opacity-40"
            >
              {isLoading ? "Approving..." : "Approve & credit"}
            </button>
          </div>
        </form>
      </dialog>
    </section>
  );
}
