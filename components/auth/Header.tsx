"use client";

import { useGetAdminNotificationsQuery } from "@/redux/features/admin/adminNotificationApi";
import { Bell, CircleUserRound, Menu, X, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { apiSlice } from "@/redux/features/api/apiSlice";
import { useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import CapitaliseLogo from "../branding/CapitaliseLogo";
import NotificationDrawer from "./NotificationDrawer";
import UserMenu from "./UserMenu";

const security = apiSlice.injectEndpoints({
  endpoints: build => ({
    recentSecurityAlerts: build.query<{count:number},void>({
      query: () => "/admin/security-logs?recent=1",
      keepUnusedDataFor: 0,
    }),
  }),
});

/** Props DashboardLayout */
type Props = {
  open: boolean; // mobile sidebar state (Drawer)
  onToggle: () => void; // toggle mobile sidebar
};

export default function Header({ open, onToggle }: Props) {
  const [notifOpen, setNotifOpen] = useState(false);
  const [balanceOpen, setBalanceOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);

  const { user } = useSelector((state: any) => state.auth);

  const { data: notifData } = useGetAdminNotificationsQuery(undefined, {
    pollingInterval: 20_000,
    skip: !user?._id,
  });
  const unreadCount = notifData?.notifications?.length ?? 0;
  const {data: alerts} = security.useRecentSecurityAlertsQuery(undefined, {
    pollingInterval: 30000, skip: user?.role !== "admin",
  });

  // ESC দিয়ে যে কোনো ওভারলে/পপওভার বন্ধ
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setNotifOpen(false);
        setBalanceOpen(false);
        setUserOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // ক্লিক-আউটসাইডে বন্ধ করার জন্য রেফারেন্স
  const balanceRef = useRef<HTMLDivElement>(null);
  const userRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      const t = e.target as Node;
      if (balanceRef.current && !balanceRef.current.contains(t)) {
        setBalanceOpen(false);
      }
      if (userRef.current && !userRef.current.contains(t)) {
        setUserOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  return (
    <header className="fixed inset-x-0 top-0 z-50 h-16 border-b border-neutral-900/60 bg-neutral-950/80 backdrop-blur supports-[backdrop-filter]:bg-neutral-950/60">
      {/* ফুল-উইডথ কন্টেইনার */}
      <div className="mx-auto flex h-full w-full items-center justify-between px-2 sm:px-4 lg:px-6">
        {/* Left: mobile menu + brand */}
        <div className="flex min-w-0 items-center gap-3">
          {/* মোবাইল: Drawer টগল (Menu ↔ X) */}
          <button
            className="rounded-lg p-2 text-neutral-300 hover:bg-neutral-900 hover:text-white md:hidden"
            onClick={onToggle}
            aria-label={open ? "Close menu" : "Open menu"}
          >
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>

          {/* ব্র্যান্ড / লোগো */}
          <div>
            <CapitaliseLogo
              variant="full"
              size={28}
              className="text-white"
              wordmarkClassName="text-white"
            />
          </div>
        </div>

        {/* Right actions */}
        <div className="flex items-center gap-1 sm:gap-2">
          {!!alerts?.count && (
            <Link href="/security-logs?recent=1" title="Security alerts in the last 24 hours"
              aria-label={alerts.count+" security alerts in the last 24 hours"}
              className="flex items-center gap-1 rounded-lg bg-amber-400/10 p-2 text-xs text-amber-300">
              <ShieldAlert size={18}/>{alerts.count>99?"99+":alerts.count}
            </Link>
          )}
          {/* ব্যাল্যান্স (ডেস্কটপে দেখাবে) */}

          {/* নোটিফিকেশন : সব স্ক্রিনে */}
          <button
            className="relative rounded-lg p-2 text-neutral-300 hover:bg-neutral-900 hover:text-white"
            onClick={() => {
              setNotifOpen(true);
              setUserOpen(false);
              setBalanceOpen(false);
            }}
            aria-haspopup="dialog"
            aria-expanded={notifOpen}
            aria-label={
              unreadCount > 0
                ? `Notifications, ${unreadCount} unread`
                : "Notifications"
            }
          >
            <Bell size={20} />
            {unreadCount > 0 && (
              <span className="pointer-events-none absolute -right-0.5 -top-0.5 min-w-[18px] rounded-full border border-neutral-950 bg-red-600 px-1 text-center text-[10px] font-bold leading-4 text-white">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </button>

          {/* ইউজার মেনু (ডেস্কটপে) */}
          <div ref={userRef} className="relative hidden md:block">
            <button
              onClick={() => {
                setUserOpen((v) => !v);
                setBalanceOpen(false);
                setNotifOpen(false);
              }}
              aria-haspopup="menu"
              aria-expanded={userOpen}
              className={`rounded-lg p-2 text-neutral-300 hover:bg-neutral-900 hover:text-white ${
                userOpen ? "ring-1 ring-neutral-700" : ""
              }`}
            >
              <CircleUserRound size={20} />
            </button>
            <UserMenu open={userOpen} />
          </div>
        </div>
      </div>

      {/* রাইট-সাইড নোটিফিকেশন ড্রয়ার (header-এর নিচ থেকে শুরু) */}
      <NotificationDrawer
        open={notifOpen}
        onClose={() => setNotifOpen(false)}
        topOffset={64}
      />
    </header>
  );
}
