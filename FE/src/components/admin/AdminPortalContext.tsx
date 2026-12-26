"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { apiFetch } from "@/lib/api";
import type {
  AdminCampaignKillSwitch,
  AdminMasterKolItem,
} from "@/lib/mock/admin.mock";

interface AdminPortalContextValue {
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  globalKillSwitchOn: boolean;
  setGlobalKillSwitchOn: (val: boolean) => void;
  campaigns: AdminCampaignKillSwitch[];
  toggleCampaignEngine: (id: string) => void;
  kolList: AdminMasterKolItem[];
  recalibrateKol: (id: string) => void;
  flagKolAnomaly: (id: string) => void;
  error: string | null;
  refresh: () => void;
}

const AdminPortalContext = createContext<AdminPortalContextValue | null>(null);

export function AdminPortalProvider({ children }: { children: ReactNode }) {
  const [searchQuery, setSearchQuery] = useState("");
  const [globalKillSwitchOn, setGlobalKillSwitchOnState] = useState(false);
  const [campaigns, setCampaigns] = useState<AdminCampaignKillSwitch[]>([]);
  const [kolList, setKolList] = useState<AdminMasterKolItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  // Sync live kill-switch, ops status & Master KOL from BE when authenticated as admin.
  // Never fall back to fabricated mock data when the API rejects or fails.
  useEffect(() => {
    let active = true;
    async function hydrate() {
      setError(null);
      try {
        const res = await apiFetch("/api/admin/ops/status");
        if (!active) return;
        if (!res.ok) {
          setError(
            res.status === 401 || res.status === 403
              ? "Akses konsol admin ditolak."
              : "Gagal memuat status operasional AI."
          );
          return;
        }
        const data = await res.json();
        if (!active) return;
        setGlobalKillSwitchOnState(Boolean(data.killSwitchEnabled));

        const kolRes = await apiFetch("/api/admin/kols");
        if (!active) return;
        if (!kolRes.ok) {
          setKolList([]);
          setError(
            kolRes.status === 401 || kolRes.status === 403
              ? "Akses Master KOL ditolak."
              : "Gagal memuat Master KOL."
          );
          return;
        }
        const kolData = await kolRes.json();
        if (!active) return;
        if (Array.isArray(kolData.kols)) {
          setKolList(
            kolData.kols.map((k: Record<string, unknown>) => {
              const publicAvgEngagement = Number(k.publicAvgEngagement ?? 0);
              const referenceRate = Number(k.referenceRate ?? 0);
              const maxLimit = Number(k.maxLimit ?? 0);
              return {
                id: String(k.id ?? ""),
                handle: String(k.handle ?? ""),
                niche: String(k.niche ?? ""),
                publicAvgEngagement: Number.isFinite(publicAvgEngagement)
                  ? publicAvgEngagement
                  : 0,
                referenceRate: Number.isFinite(referenceRate)
                  ? referenceRate
                  : 0,
                maxLimit: Number.isFinite(maxLimit) ? maxLimit : 0,
                createdAt:
                  typeof k.createdAt === "string" ? k.createdAt : undefined,
                calibrationStatus:
                  k.calibrationStatus === "ANOMALI ER"
                    ? ("ANOMALI ER" as const)
                    : ("TERKALIBRASI" as const),
                benchmarkCpeIdr:
                  publicAvgEngagement > 0
                    ? Math.round(referenceRate / publicAvgEngagement)
                    : 0,
                consistencyPct: undefined,
                recentSessions: [],
              };
            })
          );
        } else {
          setKolList([]);
        }
      } catch {
        if (!active) return;
        setError("Tidak dapat terhubung ke server. Coba lagi.");
      }
    }
    hydrate();
    return () => {
      active = false;
    };
  }, [reloadKey]);

  async function setGlobalKillSwitchOn(val: boolean) {
    const previous = globalKillSwitchOn;
    setGlobalKillSwitchOnState(val);
    setError(null);
    try {
      const res = await apiFetch("/api/admin/kill-switch", {
        method: "POST",
        body: JSON.stringify({
          enabled: val,
          reason: val
            ? "Diaktifkan melalui konsol Super Admin."
            : "Dinonaktifkan melalui konsol Super Admin.",
        }),
      });
      if (!res.ok) {
        setGlobalKillSwitchOnState(previous);
        setError("Gagal memperbarui Kill-Switch.");
      }
    } catch {
      setGlobalKillSwitchOnState(previous);
      setError("Tidak dapat terhubung ke server. Coba lagi.");
    }
  }

  function toggleCampaignEngine(id: string) {
    setCampaigns((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const nextRunning = !item.running;
        return {
          ...item,
          running: nextRunning,
          statusNote: nextRunning
            ? "Engine Normal"
            : "Dijeda Sementara (Manual)",
        };
      })
    );
  }

  async function updateKolCalibration(
    id: string,
    calibrationStatus: "TERKALIBRASI" | "ANOMALI ER"
  ) {
    const previous = kolList;
    setError(null);
    setKolList((prev) =>
      prev.map((kol) =>
        kol.id === id
          ? {
              ...kol,
              calibrationStatus,
              consistencyPct:
                calibrationStatus === "TERKALIBRASI"
                  ? Math.min(98, (kol.consistencyPct ?? 90) + 3)
                  : kol.consistencyPct,
            }
          : kol
      )
    );
    try {
      const res = await apiFetch(`/api/admin/kols/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: JSON.stringify({ calibrationStatus }),
      });
      if (!res.ok) {
        setKolList(previous);
        setError("Gagal memperbarui status kalibrasi KOL.");
        return;
      }
      const data = await res.json().catch(() => ({}));
      const updated = data.kol as Record<string, unknown> | undefined;
      if (updated) {
        const publicAvgEngagement = Number(updated.publicAvgEngagement ?? 0);
        const referenceRate = Number(updated.referenceRate ?? 0);
        const maxLimit = Number(updated.maxLimit ?? 0);
        setKolList((prev) =>
          prev.map((kol) =>
            kol.id === id
              ? {
                  ...kol,
                  handle: String(updated.handle ?? kol.handle),
                  niche: String(updated.niche ?? kol.niche),
                  publicAvgEngagement: Number.isFinite(publicAvgEngagement)
                    ? publicAvgEngagement
                    : kol.publicAvgEngagement,
                  referenceRate: Number.isFinite(referenceRate)
                    ? referenceRate
                    : kol.referenceRate,
                  maxLimit: Number.isFinite(maxLimit) ? maxLimit : kol.maxLimit,
                  calibrationStatus:
                    updated.calibrationStatus === "ANOMALI ER"
                      ? "ANOMALI ER"
                      : "TERKALIBRASI",
                  benchmarkCpeIdr:
                    publicAvgEngagement > 0
                      ? Math.round(referenceRate / publicAvgEngagement)
                      : kol.benchmarkCpeIdr,
                }
              : kol
          )
        );
      }
    } catch {
      setKolList(previous);
      setError("Tidak dapat terhubung ke server saat memperbarui KOL.");
    }
  }

  function recalibrateKol(id: string) {
    void updateKolCalibration(id, "TERKALIBRASI");
  }

  function flagKolAnomaly(id: string) {
    void updateKolCalibration(id, "ANOMALI ER");
  }

  function refresh() {
    setReloadKey((key) => key + 1);
  }

  return (
    <AdminPortalContext.Provider
      value={{
        searchQuery,
        setSearchQuery,
        globalKillSwitchOn,
        setGlobalKillSwitchOn,
        campaigns,
        toggleCampaignEngine,
        kolList,
        recalibrateKol,
        flagKolAnomaly,
        error,
        refresh,
      }}
    >
      {children}
    </AdminPortalContext.Provider>
  );
}

export function useAdminPortal() {
  const ctx = useContext(AdminPortalContext);
  if (!ctx) {
    throw new Error("useAdminPortal must be used inside AdminPortalProvider");
  }
  return ctx;
}
