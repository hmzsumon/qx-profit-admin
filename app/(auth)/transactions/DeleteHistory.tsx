"use client";
import { useRef, useState } from "react";
import { Trash2 } from "lucide-react";
import baseUrl from "@/config/baseUrl";

type Mode = "selected" | "month" | "all";
type Preview = { id: string; count: number; scope: string };
async function post(path: string, body: unknown) {
  const response = await fetch(baseUrl + "/admin/transactions/delete-" + path, {
    method: "POST",
    credentials: "include",
    cache: "no-store",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data)
    throw Error(
      response.status >= 500
        ? "Could not verify completion. Refresh the list."
        : data?.message || "Request failed.",
    );
  return data;
}
export default function DeleteHistory({
  ids,
  clear,
  refresh,
}: {
  ids: string[];
  clear: () => void;
  refresh: () => void;
}) {
  const [month, setMonth] = useState("");
  const [preview, setPreview] = useState<Preview | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const button =
    "rounded-lg border border-white/15 px-3 py-2 text-sm disabled:opacity-40 hover:bg-white/5";
  async function review(mode: Mode) {
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const result = await post(
        "preview",
        mode === "month"
          ? { mode, month }
          : mode === "selected"
            ? { mode, ids }
            : { mode },
      );
      const scope =
        mode === "month"
          ? "All users · " + month + " (Dhaka time)"
          : mode === "all"
            ? "ALL users · ALL dates"
            : "Only your selected records across pages";
      setPreview({ ...result, scope });
      dialog.current?.showModal();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="mb-3 flex flex-wrap items-center gap-2 rounded-xl border border-white/10 bg-white/[.025] p-3">
        <button
          className={button + " text-rose-300"}
          disabled={!ids.length || busy}
          onClick={() => review("selected")}
        >
          Delete selected ({ids.length})
        </button>
        {ids.length > 0 && (
          <button className={button} onClick={clear} disabled={busy}>
            Clear selection
          </button>
        )}
        <input
          className={
            button + " min-w-0 max-w-full bg-[#101318] [color-scheme:dark]"
          }
          type="month"
          aria-label="Month to delete in Dhaka time"
          value={month}
          disabled={busy}
          placeholder="YYYY-MM"
          onChange={(e) => setMonth(e.target.value)}
        />
        <button
          className={button}
          disabled={!month || busy}
          onClick={() => review("month")}
        >
          Delete month
        </button>
        <button
          className={button + " ml-auto flex items-center gap-2 text-rose-300"}
          onClick={() => review("all")}
          disabled={busy}
        >
          <Trash2 size={15} /> Delete all
        </button>
        <p className="w-full text-xs text-white/60">
          Month and all apply to every user, regardless of filters. Review the
          count before confirming.
        </p>
        {message && (
          <p role="status" className="text-teal-300">
            {message}
          </p>
        )}
        {!preview && error && (
          <p role="alert" className="text-rose-300">
            {error}
          </p>
        )}
      </div>
      <dialog
        className="m-auto w-[min(92vw,430px)] rounded-2xl border border-white/15 bg-[#13161d] p-5 text-white backdrop:bg-black/75"
        ref={dialog}
        aria-labelledby="delete-title"
        onCancel={(e) => {
          if (busy) e.preventDefault();
        }}
        onClose={() => {
          setPreview(null);
          setError("");
        }}
      >
        {preview && (
          <form
            className="space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              if (busy) return;
              const form = e.currentTarget,
                fields = new FormData(form);
              setBusy(true);
              setError("");
              try {
                const result = await post("confirm", {
                  id: preview.id,
                  password: fields.get("password"),
                  confirmation: fields.get("confirmation"),
                });
                setMessage(
                  "Permanently deleted " + result.deleted + " transactions.",
                );
                dialog.current?.close();
                clear();
                refresh();
              } catch (err) {
                setError((err as Error).message);
              } finally {
                form.reset();
                setBusy(false);
              }
            }}
          >
            <h2
              id="delete-title"
              className="text-lg font-semibold text-rose-300"
            >
              Permanently delete {preview.count.toLocaleString()} transactions?
            </h2>
            <p className="font-medium">{preview.scope}</p>
            <p className="text-sm text-white/70">
              This removes history from admin and user views. It cannot be
              undone. Balances, deposit orders, withdrawals and security logs
              remain. Preview expires in 5 minutes.
            </p>
            <label className="block text-sm">
              Type <strong>DELETE {preview.count}</strong>
              <input
                name="confirmation"
                required
                autoComplete="off"
                pattern={"DELETE " + preview.count}
                className="mt-2 w-full rounded-lg border border-white/20 bg-black/30 p-3"
              />
            </label>
            <label className="block text-sm">
              Admin password
              <input
                name="password"
                type="password"
                autoComplete="current-password"
                required
                className="mt-2 w-full rounded-lg border border-white/20 bg-black/30 p-3"
              />
            </label>
            {error && (
              <p role="alert" className="text-rose-300">
                {error}
              </p>
            )}
            <div className="flex flex-wrap justify-end gap-2">
              <button
                className={button}
                type="button"
                disabled={busy}
                onClick={() => dialog.current?.close()}
              >
                Cancel
              </button>
              <button
                className="rounded-lg bg-rose-700 px-3 py-2 text-sm disabled:opacity-50"
                disabled={busy}
              >
                {busy ? "Deleting…" : "Delete permanently"}
              </button>
            </div>
          </form>
        )}
      </dialog>
    </>
  );
}
