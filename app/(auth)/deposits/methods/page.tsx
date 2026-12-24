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
  minAmount?: number;
  maxAmount?: number;
};

const methodsApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    listDepositChannels: builder.query<Method[], void>({
      query: () => "/deposit-methods",
    }),
    changeDepositChannel: builder.mutation<Method[], Method>({
      query: ({ key, revision, enabled, minAmount, maxAmount }) => ({
        url: "/admin/deposit-methods/" + key,
        method: "PUT",
        body: { enabled, revision, minAmount, maxAmount },
      }),
    }),
  }),
});

function LimitsForm({
  method,
  busy,
  save,
}: {
  method: Method;
  busy: boolean;
  save: (method: Method) => Promise<void>;
}) {
  const [min, setMin] = useState(String(method.minAmount));
  const [max, setMax] = useState(String(method.maxAmount));
  const minAmount = Number(min);
  const maxAmount = Number(max);
  const dirty =
    String(method.minAmount) !== min || String(method.maxAmount) !== max;
  const valid =
    [min, max].every(
      (v) =>
        /^\d{1,8}(?:\.\d{1,8})?$/.test(v) &&
        Number(v) <= Number.MAX_SAFE_INTEGER / 1e8,
    ) &&
    minAmount > 0 &&
    (maxAmount === 0 || maxAmount >= minAmount);

  return (
    <form
      className="mt-4 sm:ml-16"
      aria-label={method.name + " limits"}
      onSubmit={(event) => {
        event.preventDefault();
        if (!busy && dirty && valid)
          void save({ ...method, minAmount, maxAmount });
      }}
    >
      <div className="grid grid-cols-2 items-end gap-3 sm:grid-cols-[1fr_1fr_auto]">
        {(["Minimum", "Maximum"] as const).map((label, i) => (
          <label key={label} className="min-w-0 text-xs text-neutral-300">
            {label} (USDT)
            <input
              inputMode="decimal"
              required
              autoComplete="off"
              disabled={busy}
              value={i === 0 ? min : max}
              onChange={(e) => (i === 0 ? setMin : setMax)(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-white/15 bg-black/30 px-3 py-2 text-sm tabular-nums text-white focus:border-emerald-400 focus:outline-none"
            />
          </label>
        ))}
        <button
          type="submit"
          disabled={busy || !dirty || !valid}
          className="col-span-2 rounded-lg bg-emerald-400 px-4 py-2.5 text-sm font-semibold text-black disabled:cursor-not-allowed disabled:opacity-50 sm:col-span-1"
        >
          Save limits
        </button>
      </div>
      {dirty && !valid && (
        <p role="alert" className="mt-2 text-xs text-amber-300">
          Use up to 8 decimal places. Minimum must be positive. Maximum must be
          at least the minimum, or 0 for no maximum.
        </p>
      )}
    </form>
  );
}

export default function DepositMethodsPage() {
  const { data, isFetching, isError, refetch } =
    methodsApi.useListDepositChannelsQuery(undefined, {
      refetchOnMountOrArgChange: true,
      pollingInterval: 30000,
    });
  const [save, { isLoading }] = methodsApi.useChangeDepositChannelMutation();
  const [notice, setNotice] = useState("");
  const [pending, setPending] = useState("");
  async function update(method: Method, limits = false) {
    setPending(method.key);
    setNotice("");
    try {
      const result = await save(method).unwrap();
      const saved = result.find((m) => m.key === method.key);
      if (
        !saved ||
        saved.enabled !== method.enabled ||
        (limits &&
          (saved.minAmount !== method.minAmount ||
            saved.maxAmount !== method.maxAmount))
      ) {
        throw new Error("Settings not confirmed");
      }
      setNotice(
        method.name +
          (limits
            ? " limits saved."
            : method.enabled
              ? " enabled."
              : " disabled."),
      );
    } catch (error: any) {
      setNotice(
        error?.data?.message ||
          "Could not confirm the change. Check the latest status.",
      );
    } finally {
      await refetch();
      setPending("");
    }
  }

  return (
    <main className="mx-auto max-w-4xl px-3 py-6 text-white sm:px-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">
          Payment Methods
        </h1>
        <button
          type="button"
          aria-label="Refresh methods"
          onClick={() => refetch()}
          disabled={isFetching || isLoading}
          className="rounded-xl border border-white/10 p-3 hover:bg-white/10"
        >
          <RefreshCw size={16} className={isFetching ? "animate-spin" : ""} />
        </button>
      </div>
      <p className="mt-2 text-sm leading-6 text-neutral-400">
        Set limits per deposit before fees. A maximum of 0 means no upper limit.
        Turning a method off pauses new deposits and automatic approval of
        pending payments.
      </p>
      <p role="status" className="mt-3 text-sm text-emerald-200">
        {notice}
      </p>
      {isError && (
        <p role="alert" className="mt-5 text-amber-300">
          Unable to load current settings. Please refresh.
        </p>
      )}
      {!data && isFetching && <p className="mt-6">Loading methods…</p>}
      {data && (
        <section className="mt-6 divide-y divide-white/10 overflow-hidden rounded-2xl border border-white/10 bg-[#10141b]">
          <div className="flex justify-between bg-white/[.03] px-5 py-4 text-xs font-semibold uppercase tracking-widest text-neutral-400">
            <span>Deposit method</span>
            <span>{data.filter((m) => m.enabled).length} active</span>
          </div>
          {data.map((method) => {
            const Icon = method.key === "bank-card" ? CreditCard : WalletCards;
            return (
              <div key={method.key} className="px-4 py-5 sm:px-6">
                <div className="flex items-center gap-3 sm:gap-4">
                  <span
                    className={
                      "hidden rounded-xl p-3 sm:block " +
                      (method.enabled
                        ? "bg-emerald-400/10 text-emerald-300"
                        : "bg-white/5 text-neutral-400")
                    }
                  >
                    <Icon size={21} />
                  </span>
                  <div className="flex-1">
                    <h2 className="text-sm font-semibold sm:text-base">
                      {method.name}
                    </h2>
                    <p
                      className={
                        "mt-1 text-xs " +
                        (method.enabled
                          ? "text-emerald-300"
                          : "text-neutral-400")
                      }
                    >
                      {pending === method.key
                        ? "Updating…"
                        : !method.supported
                          ? "Payment integration required"
                          : method.enabled
                            ? "Available"
                            : "Unavailable"}
                    </p>
                  </div>
                  <button
                    role="switch"
                    aria-checked={method.enabled}
                    aria-label={method.name}
                    disabled={
                      !method.supported || !!pending || isError || isLoading
                    }
                    onClick={() =>
                      update({ ...method, enabled: !method.enabled })
                    }
                    className={
                      "flex items-center gap-3 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-50 " +
                      (method.enabled ? "text-emerald-300" : "text-neutral-400")
                    }
                  >
                    {method.enabled ? "ON" : "OFF"}
                    <span
                      className={
                        "block w-12 rounded-full p-1 " +
                        (method.enabled ? "bg-emerald-500" : "bg-neutral-600")
                      }
                    >
                      <span
                        className={
                          "block h-5 w-5 rounded-full bg-white shadow transition-transform " +
                          (method.enabled ? "translate-x-5" : "")
                        }
                      />
                    </span>
                  </button>
                </div>
                {method.supported &&
                  method.minAmount != null &&
                  method.maxAmount != null && (
                    <LimitsForm
                      key={method.revision}
                      method={method}
                      busy={!!pending || isError || isLoading}
                      save={(m) => update(m, true)}
                    />
                  )}
              </div>
            );
          })}
        </section>
      )}
    </main>
  );
}
