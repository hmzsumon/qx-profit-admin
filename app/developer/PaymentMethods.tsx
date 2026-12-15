"use client";

import { CreditCard, RefreshCw, WalletCards } from "lucide-react";
import { useState, useEffect, useRef } from "react";

type Method = {
  key: string;
  name: string;
  supported: boolean;
  enabled: boolean;
  revision: number;
};

const endpoint = "/api/v1/developer/deposit-methods";

export default function PaymentMethods({ token, onExpired }: {
  token: string;
  onExpired: () => void;
}) {
  const [data, setData] = useState<Method[]>();
  const [isError, setError] = useState(false);
  const [pending, setPending] = useState("");
  const [notice, setNotice] = useState("");
  const active = useRef<AbortController | null>(null);

  async function request(method?: Method) {
    active.current?.abort();
    const controller = new AbortController();
    active.current = controller;
    setPending(method?.key ?? "refresh");
    setNotice("");
    try {
      const response = await fetch(endpoint + (method ? "/" + method.key : ""), {
        method: method ? "PUT" : "GET",
        headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
        cache: "no-store",
        signal: controller.signal,
        body: method ? JSON.stringify({ enabled: !method.enabled, revision: method.revision }) : undefined,
      });
      if (response.status === 401) return onExpired();
      if (response.status === 409) {
        await request();
        setNotice("Changed elsewhere. Review the latest settings.");
        return;
      }
      if (!response.ok) throw new Error();
      const updated: Method[] = await response.json();
      if (controller.signal.aborted) return;
      setData(updated);
      setError(false);
      if (method) setNotice(method.name + (method.enabled ? " disabled." : " enabled."));
    } catch {
      if (!controller.signal.aborted) {
        setError(true);
        setData(undefined);
      }
    } finally {
      if (active.current === controller) setPending("");
    }
  }

  useEffect(() => {
    void request();
    return () => active.current?.abort();
    // Only reload when the developer session changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const isFetching = pending === "refresh";
  return (
    <section className="mt-5 rounded-3xl border border-white/10 bg-[#101923] p-5 sm:p-7">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-xl font-semibold tracking-tight">Payment Methods</h2>
        <button type="button" aria-label="Refresh methods" onClick={() => void request()} disabled={!!pending}
          className="rounded-xl border border-white/10 p-3 hover:bg-white/10">
          <RefreshCw size={16} className={isFetching ? "animate-spin" : ""}/>
        </button>
      </div>
      <p className="mt-2 text-sm leading-6 text-neutral-400">
        All methods stay visible. Turning a method off stops new deposits. Pending deposits can still be verified.
      </p>
      {isError && <p role="alert" className="mt-5 text-amber-300">Unable to load current settings. Please refresh.</p>}
      {!data && isFetching && <p className="mt-6">Loading methods…</p>}
      {data && <section className="mt-6 divide-y divide-white/10 overflow-hidden rounded-2xl border border-white/10 bg-[#10141b]">
        <div className="flex justify-between bg-white/[.03] px-5 py-4 text-xs font-semibold uppercase tracking-widest text-neutral-400">
          <span>Deposit method</span><span>{data.filter(m => m.enabled).length} active</span>
        </div>
        {data.map(method => {
          const Icon = method.key === "bank-card" ? CreditCard : WalletCards;
          return <div key={method.key} className="flex items-center gap-3 px-4 py-5 sm:gap-4 sm:px-6">
            <span className={"hidden rounded-xl p-3 sm:block " + (method.enabled ? "bg-emerald-400/10 text-emerald-300" : "bg-white/5 text-neutral-400")}><Icon size={21}/></span>
            <div className="flex-1">
              <h3 className="text-sm font-semibold sm:text-base">{method.name}</h3>
              <p className={"mt-1 text-xs " + (method.enabled ? "text-emerald-300" : "text-neutral-400")}>
                {pending === method.key ? "Updating…" : !method.supported ? "Payment integration required" : method.enabled ? "Available" : "Unavailable"}
              </p>
            </div>
            <button role="switch" aria-checked={method.enabled} aria-label={method.name}
              disabled={!method.supported || !!pending || isError}
              onClick={() => void request(method)}
              className={"flex items-center gap-3 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-50 " + (method.enabled ? "text-emerald-300" : "text-neutral-400")}>
              {method.enabled ? "ON" : "OFF"}
              <span className={"block w-12 rounded-full p-1 " + (method.enabled ? "bg-emerald-500" : "bg-neutral-600")}>
                <span className={"block h-5 w-5 rounded-full bg-white shadow transition-transform " + (method.enabled ? "translate-x-5" : "")}/>
              </span>
            </button>
          </div>;
        })}
      </section>}
      <p role="status" className="mt-4 text-sm text-neutral-300">{notice}</p>
    </section>
  );
}
