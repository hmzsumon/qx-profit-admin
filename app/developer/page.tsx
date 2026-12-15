"use client";

import PaymentMethods from "./PaymentMethods";
import { useEffect, useState } from "react";
import { Code2, LockKeyhole, ArrowRight, ShieldCheck, RefreshCw } from "lucide-react";

type Policy = { enabled: boolean; revision: number; changedAt: string | null };
const url = "/api/v1/developer/";
const action = "rounded-xl bg-emerald-300 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-200 disabled:opacity-50";

export default function DeveloperPage() {
  const [pin, setPin] = useState("");
  const [token, setToken] = useState("");
  const [policy, setPolicy] = useState<Policy | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!token) return;
    const timer = window.setTimeout(() => {
      setPolicy(null);
      setToken("");
      setMessage("Session expired. Enter your code again.");
    }, 15 * 60_000);
    return () => clearTimeout(timer);
  }, [token]);

  function lock() {
    setToken("");
    setPolicy(null);
    setMessage("");
    void fetch(url + "session", {
      method: "DELETE", headers: { Authorization: "Bearer " + token },
    }).catch(() => undefined);
  }

  async function request(change = false) {
    if (busy) return;
    setBusy(true);
    setMessage("");
    let key = token;
    try {
      if (!key) {
        setPin("");
        const login = await fetch(url + "session", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ pin }),
        });
        if (login.status === 429) {
          setMessage("Too many attempts. Try again in " + Math.max(1, Math.ceil(Number(login.headers.get("Retry-After") || 900) / 60)) + " min.");
          return;
        }
        if (login.status === 401) return setMessage("Incorrect code. Please try again.");
        if (!login.ok) throw new Error();
        key = (await login.json()).token;
        setToken(key);
      }
      const response = await fetch(url + "deposit-policy", {
        method: change ? "PUT" : "GET", cache: "no-store",
        headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
        body: change && policy ? JSON.stringify({ enabled: !policy.enabled, revision: policy.revision }) : undefined,
      });
      if (response.status === 401) {
        setToken("");
        setPolicy(null);
        return setMessage("Session expired. Enter your code again.");
      }
      if (!response.ok && response.status !== 409) throw new Error();
      setPolicy(await response.json());
      if (response.status === 409) setMessage("Changed in another session. Review the latest setting.");
      else if (change) setMessage("Saved. Refresh open dashboards to see the change.");
    } catch {
      setPolicy(null);
      setMessage("Could not confirm the live setting. Please retry.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-[#090e15] px-5 py-12 text-slate-100" style={{backgroundImage:"radial-gradient(ellipse at top, #12312f, transparent 65%)"}}>
      <section className="w-full max-w-lg">
        <header className="mb-6 flex items-center gap-3 text-sm font-semibold">
          <Code2 className="text-emerald-300" /> QX Profit <span className="font-normal text-slate-400">/ Developer</span>
          {token && <button disabled={busy} onClick={lock} className="ml-auto flex items-center gap-2 text-slate-300"><LockKeyhole size={15}/> Lock</button>}
        </header>
        <div className="rounded-3xl border border-white/10 bg-[#101923] p-6 shadow-2xl sm:p-9">
          {!policy ? <form onSubmit={e => { e.preventDefault(); void request(); }}>
            <LockKeyhole className="mb-6 rounded-2xl bg-emerald-300/10 p-3 text-emerald-300" size={50}/>
            <h1 className="text-2xl font-semibold tracking-tight">Developer access</h1>
            {!token && <><label htmlFor="pin" className="mt-3 block text-sm text-slate-400">Enter your six-digit code to manage deposit settings.</label>
            <input id="pin" type="password" inputMode="numeric" autoComplete="off" maxLength={6} required pattern="[0-9]{6}" value={pin} onChange={e => setPin(e.target.value.replace(/\D/g,""))} placeholder="••••••" className="mt-6 w-full rounded-xl border border-white/15 bg-black/25 py-4 text-center text-2xl tracking-[.5em] outline-none focus:border-emerald-300"/></>}
            <button disabled={busy || (!token && pin.length !== 6)} className={action+" mt-5 flex w-full items-center justify-center gap-2"}>{busy ? "Checking…" : token ? "Retry" : "Unlock"} <ArrowRight size={17}/></button>
          </form> : <>
            <div className="flex items-center justify-between gap-3">
              <h1 className="text-xl font-semibold">USDT email only</h1>
              <button role="switch" aria-label="USDT email only" aria-checked={policy.enabled} disabled={busy} onClick={() => void request(true)} className={"flex items-center gap-2 text-sm font-bold disabled:opacity-50 " + (policy.enabled ? "text-emerald-300" : "text-slate-400")}>
                {policy.enabled ? "ON" : "OFF"}
                <span className={"block w-12 rounded-full p-1 " + (policy.enabled ? "bg-emerald-300" : "bg-slate-600")}><span className={"block h-5 w-5 rounded-full bg-white shadow transition-transform " + (policy.enabled ? "translate-x-5" : "")}/></span>
              </button>
            </div>
            <p className="mt-4 text-sm leading-6 text-slate-300">{policy.enabled ? "New automatic USDT deposits are excluded from admin lists, totals and alerts. Only automatic USDT deposits trigger the finance email." : "All deposits are visible in admin reports, including previously filtered records. Normal admin alerts and finance emails are restored for future deposits."}</p>
            <div className="my-5 rounded-xl bg-black/20 p-4 text-sm"><div className="mb-1 text-xs text-slate-400">Finance email</div>Configured finance inbox</div>
            <div className="flex gap-2 text-sm text-slate-300"><ShieldCheck size={19} className="shrink-0 text-emerald-300"/>Customer balances, history and confirmations stay unchanged.</div>
            <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-4 text-xs text-slate-400">
              {busy ? "Updating…" : policy.changedAt ? "Updated " + new Date(policy.changedAt).toLocaleString() : "Initial setting"}
              <button aria-label="Refresh setting" disabled={busy} onClick={() => void request()} className="p-2"><RefreshCw size={16}/></button>
            </div>
          </>}
          <p role="status" className="mt-4 text-sm text-amber-200 empty:hidden">{message}</p>
        </div>
        {token && policy && <PaymentMethods token={token} onExpired={() => {
          setToken("");
          setPolicy(null);
          setMessage("Session expired. Enter your code again.");
        }}/>}
        <p className="mt-5 text-center text-xs text-slate-400">Private session · Locks after 15 minutes</p>
      </section>
    </main>
  );
}
