"use client";

import { useEffect, useRef, useState } from "react";
import { Bell } from "lucide-react";
import { apiFetch } from "@/lib/api";

interface Notification {
  id: string;
  title: string;
  message: string;
  isRead: boolean;
  link?: string | null;
  createdAt: string;
}

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Notification[]>([]);
  const [unread, setUnread] = useState(0);
  const ref = useRef<HTMLDivElement>(null);

  async function load() {
    try {
      const res = await apiFetch("/api/notifications");
      if (!res.ok) return;
      const data = await res.json();
      setItems(data.notifications || []);
      setUnread(data.unreadCount || 0);
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    load();
    const t = setInterval(load, 30000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  async function markAll() {
    try {
      await apiFetch("/api/notifications/read-all", { method: "POST" });
      setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnread(0);
    } catch {
      // ignore
    }
  }

  async function markOne(id: string) {
    try {
      await apiFetch(`/api/notifications/${id}/read`, { method: "PATCH" });
      setItems((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
      setUnread((u) => Math.max(0, u - 1));
    } catch {
      // ignore
    }
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/[0.06] hover:bg-white/[0.10] border border-white/[0.08] text-[#F3F4F6] transition-colors"
        aria-label="Notifikasi"
      >
        <Bell size={18} strokeWidth={1.75} />
        {unread > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-[10px] font-bold text-white flex items-center justify-center">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 top-[calc(100%+6px)] z-50 w-80 max-h-96 overflow-y-auto rounded-xl bg-[#181329] border border-white/[0.10] shadow-[0_12px_32px_rgba(0,0,0,0.45)] p-2">
          <div className="flex items-center justify-between px-2 py-1.5">
            <span className="text-[13px] font-semibold text-[#F3F4F6]">Notifikasi</span>
            {unread > 0 && (
              <button
                type="button"
                onClick={markAll}
                className="text-[11px] text-[#C4B5FD] hover:text-white"
              >
                Tandai semua dibaca
              </button>
            )}
          </div>
          {items.length === 0 ? (
            <p className="px-2 py-4 text-[12px] text-[#94A3B8] text-center">Belum ada notifikasi.</p>
          ) : (
            <ul className="space-y-1">
              {items.map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => {
                      if (!n.isRead) markOne(n.id);
                      if (n.link) window.location.href = n.link;
                    }}
                    className={`w-full text-left px-2 py-2 rounded-lg transition-colors ${
                      n.isRead ? "opacity-60" : "bg-white/[0.04]"
                    } hover:bg-white/[0.08]`}
                  >
                    <div className="text-[12.5px] font-semibold text-[#F3F4F6]">{n.title}</div>
                    <div className="text-[11.5px] text-[#94A3B8] mt-0.5">{n.message}</div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}