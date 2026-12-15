"use client";

import { apiSlice } from "@/redux/features/api/apiSlice";
import { CreditCard, RefreshCw, WalletCards } from "lucide-react";
import { useState } from "react";

type Method = {
  key: string;
  name: string;
  supported: boolean;
  enabled: boolean;
  revision: number;
};

const methodsApi = apiSlice.injectEndpoints({
  endpoints: builder => ({
    listDepositChannels: builder.query<Method[], void>({
      query: () => "/deposit-methods",
    }),
    changeDepositChannel: builder.mutation<Method[], Method>({
      query: ({ key, revision, enabled }) => ({
        url: "/admin/deposit-methods/" + key,
        method: "PUT",
        body: { enabled, revision },
      }),
    }),
  }),
});

export default function DepositMethodsPage() {
  const { data, isFetching, isError, refetch } = methodsApi.useListDepositChannelsQuery(undefined, {
    refetchOnMountOrArgChange: true,
    pollingInterval: 30000,
  });
  const [save, { isLoading }] = methodsApi.useChangeDepositChannelMutation();
  const [notice, setNotice] = useState("");
  const [pending, setPending] = useState("");
  async function toggle(method: Method) {
    setPending(method.key);
    setNotice("");
    try {
      await save({ ...method, enabled: !method.enabled }).unwrap();
      setNotice(method.name + (method.enabled ? " disabled." : " enabled."));
    } catch (error: any) {
      setNotice(error?.data?.message || "Could not confirm the change. Check the latest status.");
    } finally {
      await refetch();
      setPending("");
    }
  }

  return (
    <main className="mx-auto max-w-4xl px-3 py-6 text-white sm:px-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">Payment Methods</h1>
        <button type="button" aria-label="Refresh methods" onClick={() => refetch()} disabled={isFetching || isLoading}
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
              <h2 className="text-sm font-semibold sm:text-base">{method.name}</h2>
              <p className={"mt-1 text-xs " + (method.enabled ? "text-emerald-300" : "text-neutral-400")}>
                {pending === method.key ? "Updating…" : !method.supported ? "Payment integration required" : method.enabled ? "Available" : "Unavailable"}
              </p>
            </div>
            <button role="switch" aria-checked={method.enabled} aria-label={method.name}
              disabled={!method.supported || !!pending || isError || isLoading}
              onClick={() => toggle(method)}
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
    </main>
  );
}
