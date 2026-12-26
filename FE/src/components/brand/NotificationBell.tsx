"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useEscapeKey } from "@/hooks/useEscapeKey";

interface Notification {
  id: string;
  title: string;
  message: string;
  isRead: boolean;
  link?: string | null;
  createdAt: string;
}

export function NotificationBell() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Notification[]>([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const ref = useRef<HTMLDivElement>(null);

  useEscapeKey(open, () => setOpen(false));

  useEffect(() => {
    let active = true;
    let timer: number | undefined;

    async function load() {
      try {
        const res = await apiFetch("/api/notifications");
        if (!active) return;
        if (res.status === 401) {
          if (timer) window.clearInterval(timer);
          setLoading(false);
          return;
        }
        if (!res.ok) {
          setError("Gagal memuat notifikasi.");
          setLoading(false);
          return;
        }
        const data = await res.json();
        if (!active) return;
        setItems(Array.isArray(data.notifications) ? data.notifications : []);
        setUnread(Number(data.unreadCount || 0));
        setError("");
      } catch {
        if (!active) return;
        setError("Tidak dapat terhubung ke server.");
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    timer = window.setInterval(load, 30000);
    return () => {
      active = false;
      if (timer) window.clearInterval(timer);
    };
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
      const res = await apiFetch("/api/notifications/read-all", { method: "POST" });
      if (!res.ok) return;
      setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnread(0);
    } catch {
      // ignore
    }
  }

  async function markOne(id: string) {
    try {
      const res = await apiFetch(`/api/notifications/${encodeURIComponent(id)}/read`, {
        method: "PATCH",
      });
      if (!res.ok) return;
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
        aria-expanded={open}
        aria-haspopup="menu"
        className="relative inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#526075] hover:text-[#111827] hover:bg-[#F3F4F6] transition-colors focus-visible:outline-2 focus-visible:outline-[#6D28D9]"
        aria-label="Notifikasi"
      >
        <Bell size={18} strokeWidth={1.75} aria-hidden="true" />
        {unread > 0 && (
          <span className="absolute top-1 right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-[#BE123C] text-[10px] font-bold text-white flex items-center justify-center">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 top-[calc(100%+6px)] z-50 w-[min(20rem,calc(100vw-2rem))] max-h-96 overflow-y-auto rounded-xl bg-white border border-[#EAECEF] shadow-[0_12px_32px_rgba(15,23,42,0.12)] p-2"
        >
          <div className="flex items-center justify-between px-2 py-1.5 border-b border-[#F1F3F7] mb-1">
            <span className="text-[13px] font-semibold text-[#111827]">Notifikasi</span>
            {unread > 0 && (
              <button
                type="button"
                onClick={markAll}
                className="text-[11px] font-semibold text-[#6D28D9] hover:text-[#5B21B6]"
              >
                Tandai semua dibaca
              </button>
            )}
          </div>
          {loading ? (
            <p className="px-2 py-4 text-[12px] text-[#526075] text-center">Memuat notifikasi...</p>
          ) : error ? (
            <p role="alert" className="px-2 py-4 text-[12px] text-[#BE123C] text-center">{error}</p>
          ) : items.length === 0 ? (
            <p className="px-2 py-4 text-[12px] text-[#526075] text-center">Belum ada notifikasi.</p>
          ) : (
            <ul className="space-y-1">
              {items.map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!n.isRead) await markOne(n.id);
                      setOpen(false);
                      if (n.link && n.link.startsWith("/")) {
                        router.push(n.link);
                      }
                    }}
                    className={`w-full text-left px-2.5 py-2 rounded-lg transition-colors ${
                      n.isRead ? "opacity-65 hover:bg-[#F8FAFC]" : "bg-[#FAF9FF] hover:bg-[#F5F3FF]"
                    }`}
                  >
                    <div className="text-[12.5px] font-semibold text-[#111827]">{n.title}</div>
                    <div className="text-[11.5px] text-[#526075] mt-0.5">{n.message}</div>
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
