"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import { useDeleteDepositMutation } from "@/redux/features/deposit/depositApi";

type Props = {
  depositId: string;
  orderId: string;
  status: string;
  customer: string;
  amount: string;
};

export default function DeleteDepositButton({
  depositId,
  orderId,
  status,
  customer,
  amount,
}: Props) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [remove, { isLoading }] = useDeleteDepositMutation();

  async function confirm(event: React.FormEvent) {
    event.preventDefault();
    if (isLoading || reason.trim().length < 3) return;
    setError("");
    try {
      const result = await remove({
        depositId,
        orderId,
        status,
        reason: reason.trim(),
      }).unwrap();
      if (!result.success || result.depositId !== depositId) throw new Error();
      dialog.current?.close();
      toast.success("Deposit deleted. Balances are unchanged.");
      router.replace("/deposits/all");
    } catch (e: unknown) {
      const response = e as { data?: { error?: string } };
      setError(
        response?.data?.error ||
          "Could not confirm deletion. Refresh the deposit before retrying.",
      );
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        className="inline-flex items-center gap-2 rounded-lg border border-rose-400/40 px-4 py-2 text-sm font-medium text-rose-300 hover:bg-rose-500/10"
      >
        <Trash2 size={16} aria-hidden /> Delete deposit
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="delete-title"
        onClose={() => {
          setReason("");
          setError("");
        }}
        onCancel={(event) => {
          if (isLoading) event.preventDefault();
        }}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-white/10 bg-[#11141B] p-6 text-left text-white shadow-xl backdrop:bg-black/75"
      >
        <form onSubmit={confirm} className="space-y-4">
          <h2 id="delete-title" className="text-xl font-semibold">
            Delete this deposit?
          </h2>
          <div className="space-y-1 rounded-lg bg-white/5 p-3 text-sm">
            <p className="font-semibold">
              {customer} · {amount}
            </p>
            <p className="capitalize">{status}</p>
            <p className="break-all text-xs text-gray-300">
              Order ID {orderId}
            </p>
          </div>
          <p className="text-sm leading-6 text-gray-300">
            This removes the deposit from deposit lists and keeps an audit
            record.
            {status === "pending" &&
              " This order can no longer receive automatic credit."}{" "}
            Balances and ledger entries will stay unchanged.
          </p>
          <label className="block text-sm">
            Reason for deletion
            <textarea
              autoFocus
              required
              minLength={3}
              maxLength={300}
              rows={3}
              disabled={isLoading}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              className="mt-2 block w-full rounded-lg border border-white/20 bg-black/30 p-3 text-white focus:border-teal-400"
            />
          </label>
          {error && (
            <p role="alert" className="text-sm text-rose-300">
              {error}
            </p>
          )}
          <div className="flex flex-wrap justify-end gap-3">
            <button
              type="button"
              disabled={isLoading}
              onClick={() => dialog.current?.close()}
              className="rounded-lg border border-white/20 px-4 py-2 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading || reason.trim().length < 3}
              className="rounded-lg bg-rose-700 px-4 py-2 text-sm font-semibold hover:bg-rose-600 disabled:opacity-50"
            >
              {isLoading ? "Deleting…" : "Delete deposit"}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
