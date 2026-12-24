"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { apiFetch } from "@/lib/api";
import {
  ADMIN_KILLSWITCH_CAMPAIGNS,
  ADMIN_MASTER_KOL_LIST,
  type AdminCampaignKillSwitch,
  type AdminMasterKolItem,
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
  apiSynced: boolean;
}

const AdminPortalContext = createContext<AdminPortalContextValue | null>(null);

export function AdminPortalProvider({ children }: { children: ReactNode }) {
  const [searchQuery, setSearchQuery] = useState("");
  const [globalKillSwitchOn, setGlobalKillSwitchOnState] = useState(false);
  const [campaigns, setCampaigns] = useState<AdminCampaignKillSwitch[]>(
    ADMIN_KILLSWITCH_CAMPAIGNS
  );
  const [kolList, setKolList] = useState<AdminMasterKolItem[]>(
    ADMIN_MASTER_KOL_LIST
  );
  const [apiSynced, setApiSynced] = useState(false);

  // Sync live kill-switch & ops status from BE when authenticated as admin
  useEffect(() => {
    let active = true;
    async function hydrate() {
      try {
        const res = await apiFetch("/api/admin/ops/status");
        if (!active || !res.ok) return;
        const data = await res.json();
        setGlobalKillSwitchOnState(Boolean(data.killSwitchEnabled));
        setApiSynced(true);

        // Load Master KOL list
        const kolRes = await apiFetch("/api/admin/kols");
        if (!active || !kolRes.ok) return;
        const kolData = await kolRes.json();
        if (Array.isArray(kolData.kols)) {
          setKolList(kolData.kols.map((k: any) => ({
            id: k.id,
            handle: k.handle,
            niche: k.niche,
            publicAvgEngagement: k.publicAvgEngagement,
            referenceRateIdr: k.referenceRate,
            maxLimitIdr: k.maxLimit,
            calibrationStatus: "TERKALIBRASI" as const,
            consistencyPct: 95,
            lastCalibrationDate: new Date().toLocaleDateString('id-ID'),
          })));
        }
      } catch {
        // Keep local state if not logged in as admin
      }
    }
    hydrate();
    return () => {
      active = false;
    };
  }, []);

  function setGlobalKillSwitchOn(val: boolean) {
    setGlobalKillSwitchOnState(val);
    apiFetch("/api/admin/kill-switch", {
      method: "POST",
      body: JSON.stringify({
        enabled: val,
        reason: val
          ? "Diaktifkan melalui konsol Super Admin."
          : "Dinonaktifkan melalui konsol Super Admin.",
      }),
    }).catch(() => {});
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

  function recalibrateKol(id: string) {
    setKolList((prev) =>
      prev.map((kol) =>
        kol.id === id
          ? {
              ...kol,
              calibrationStatus: "TERKALIBRASI",
              consistencyPct: Math.min(98, kol.consistencyPct + 3),
            }
          : kol
      )
    );
  }

  function flagKolAnomaly(id: string) {
    setKolList((prev) =>
      prev.map((kol) =>
        kol.id === id
          ? { ...kol, calibrationStatus: "ANOMALI ER" }
          : kol
      )
    );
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
        apiSynced,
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
