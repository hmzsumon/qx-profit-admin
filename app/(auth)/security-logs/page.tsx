"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Search,
  ShieldCheck,
} from "lucide-react";
import { apiSlice } from "@/redux/features/api/apiSlice";
import s from "./logs.module.css";

type EventRow = {
  _id: string;
  at: string;
  requestId: string;
  kind: string;
  method: string;
  route: string;
  status: number;
  result: string;
  uid?: string;
  email?: string;
  role?: string;
  target?: string;
  amount?: number;
  ip?: string;
  source: string;
  country?: string;
  city?: string;
  device: string;
  browser: string;
  alert?: string;
};
type ResponsePage = {
  items: EventRow[];
  total: number;
  alerts: number;
  page: number;
  limit: number;
};
const logs = apiSlice.injectEndpoints({
  endpoints: (build) => ({
    securityLogs: build.query<ResponsePage, string>({
      query: (query) => "/admin/security-logs?" + query,
      keepUnusedDataFor: 0,
    }),
  }),
});
const kinds = [
  "Login",
  "Logout",
  "Password",
  "Deposit",
  "Withdrawal",
  "Transfer",
  "Reward",
  "Admin",
  "Account",
];
const results = ["Success", "Failed", "Challenge", "Interrupted"];
const dates = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Dhaka",
  day: "2-digit",
  month: "short",
  year: "numeric",
});
const times = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Dhaka",
  timeStyle: "medium",
});
const regions = new Intl.DisplayNames(["en"], { type: "region" });
function eventTitle(row: EventRow) {
  return row.route
    .split("/")
    .filter((x) => x && !x.startsWith(":") && x !== "admin")
    .join(" · ")
    .replaceAll("-", " ");
}

export default function SecurityLogs() {
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState({
    q: "",
    kind: "",
    result: "",
    from: "",
    to: "",
    admin: "",
    alerts: "",
  });
  const [page, setPage] = useState(1);
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("recent") === "1") {
      setFilters((prev) => ({ ...prev, alerts: "1" }));
    }
  }, []);
  function change(key: keyof typeof filters, value: string) {
    setPage(1);
    setFilters((prev) => ({ ...prev, [key]: value }));
  }
  useEffect(() => {
    const timer = setTimeout(() => change("q", search.trim()), 350);
    return () => clearTimeout(timer);
  }, [search]);
  const params = new URLSearchParams({ ...filters, page: String(page) });
  if (filters.from) params.set("from", filters.from + "T00:00:00+06:00");
  if (filters.to) params.set("to", filters.to + "T23:59:59.999+06:00");
  const invalid = Boolean(
    filters.from && filters.to && filters.from > filters.to,
  );
  const {
    currentData: data,
    isFetching,
    isError,
    refetch,
  } = logs.useSecurityLogsQuery(params.toString(), {
    pollingInterval: 30000,
    skip: invalid,
  });
  const pages = Math.max(
    1,
    Math.ceil((data?.total || 0) / (data?.limit || 25)),
  );
  return (
    <div className={s.page}>
      <header className={s.heading}>
        <div>
          <h1>
            <ShieldCheck size={24} /> Security Logs
          </h1>
          <p>Last 90 days · Dhaka time · Refreshes every 30s</p>
        </div>
        <button disabled={isFetching || invalid} onClick={() => refetch()}>
          <RefreshCw size={15} /> Refresh
        </button>
      </header>
      <section className={s.panel} aria-label="Filter security logs">
        <div className={s.filters}>
          <label className={s.search}>
            <Search size={17} />
            <input
              aria-label="Search logs"
              type="search"
              maxLength={100}
              value={search}
              placeholder="UID, email, IP, location or request ID"
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          <select
            aria-label="Activity"
            value={filters.kind}
            onChange={(e) => change("kind", e.target.value)}
          >
            <option value="">All activities</option>
            {kinds.map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
          <select
            aria-label="Outcome"
            value={filters.result}
            onChange={(e) => change("result", e.target.value)}
          >
            <option value="">All outcomes</option>
            {results.map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
          {(["from", "to"] as const).map((k) => (
            <label key={k}>
              {k === "from" ? "From" : "To"}
              <input
                type="date"
                value={filters[k]}
                onChange={(e) => change(k, e.target.value)}
              />
            </label>
          ))}
        </div>
        <div className={s.tools}>
          <button
            aria-pressed={!!filters.alerts}
            className={s.alert}
            onClick={() => change("alerts", filters.alerts ? "" : "1")}
          >
            <AlertTriangle size={15} /> Alerts {data?.alerts ?? "–"}
          </button>
          <button
            aria-pressed={!!filters.admin}
            onClick={() => change("admin", filters.admin ? "" : "1")}
          >
            Admin activity
          </button>
          <button
            onClick={() => {
              setSearch("");
              setPage(1);
              setFilters({
                q: "",
                kind: "",
                result: "",
                from: "",
                to: "",
                alerts: "",
                admin: "",
              });
            }}
          >
            Reset
          </button>
          <span aria-live="polite">
            {data ? data.total.toLocaleString() + " events" : ""}
          </span>
        </div>
      </section>
      <p>
        Location is approximate and may reflect a proxy. Amounts are requested
        values, not proof of payment.
      </p>
      {invalid || isError || !data || !data.items.length ? (
        <div className={s.empty} role="status">
          {invalid
            ? "Choose a valid date range."
            : isError
              ? "Unable to load logs. Check your admin session and retry."
              : !data
                ? "Loading activity…"
                : "No matching activity."}
        </div>
      ) : (
        <section className={s.list} aria-label="Security events">
          <div className={s.columns}>
            <span>Time</span>
            <span>Account</span>
            <span>Activity</span>
            <span>Network & device</span>
            <span>Outcome</span>
          </div>
          {data.items.map((row) => {
            const time = new Date(row.at);
            const country =
              row.country && /^[A-Z]{2}$/.test(row.country)
                ? regions.of(row.country)
                : row.country;
            return (
              <article key={row._id} className={s.event}>
                <div className={s.line}>
                  <div>
                    <strong>{times.format(time)}</strong>
                    <small>{dates.format(time)}</small>
                  </div>
                  <div>
                    <strong>{row.uid || "Unverified"}</strong>
                    <small>{row.email || "—"}</small>
                    {row.role && <small>{row.role}</small>}
                  </div>
                  <div>
                    <strong>{row.kind}</strong>
                    <small>{eventTitle(row)}</small>
                    {row.target && <small>Target · {row.target}</small>}
                    {row.amount !== undefined && (
                      <small>{row.amount} USDT requested</small>
                    )}
                  </div>
                  <div>
                    <strong>{row.ip || "Unknown IP"}</strong>
                    <small>
                      {[row.city, country].filter(Boolean).join(", ") ||
                        "Location unavailable"}
                    </small>
                    <small>
                      {row.device} · {row.browser}
                    </small>
                  </div>
                  <span className={s.badge} data-result={row.result}>
                    {row.result} · {row.status}
                  </span>
                </div>
                {row.alert && (
                  <div className={s.warning}>
                    <AlertTriangle size={15} />
                    {row.alert}
                  </div>
                )}
                <details>
                  <summary>Request details</summary>
                  <code>
                    {row.method} {row.route}
                  </code>
                  <small>Request ID · {row.requestId}</small>
                  <small>IP source · {row.source}</small>
                </details>
              </article>
            );
          })}
        </section>
      )}
      <footer className={s.tools}>
        <button
          disabled={page === 1 || isFetching}
          onClick={() => setPage(page - 1)}
        >
          <ChevronLeft size={16} /> Previous
        </button>
        <span>
          Page {page} / {pages}
        </span>
        <button
          disabled={page >= pages || isFetching}
          onClick={() => setPage(page + 1)}
        >
          Next <ChevronRight size={16} />
        </button>
      </footer>
    </div>
  );
}
