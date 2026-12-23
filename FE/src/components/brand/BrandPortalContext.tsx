"use client";

import {
  createContext,
  useContext,
  useState,
  type ReactNode,
} from "react";
import {
  BRAND_AGENT_BRAIN_DEFAULTS,
  BRAND_HITL_QUEUE,
  BRAND_RECENT_SESSIONS,
  BRAND_TRADEOFF_RULES,
  type BrandHitlQueueItem,
  type BrandNegotiationSession,
  type BrandTradeOffRule,
} from "@/lib/mock/brand.mock";

interface BrandPortalContextValue {
  campaignId: string;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  sessions: BrandNegotiationSession[];
  hitlQueue: BrandHitlQueueItem[];
  pendingHitlCount: number;
  approveHitlDeal: (id: string) => void;
  requestHitlRevision: (id: string) => void;
  takeoverHitlSession: (id: string) => void;
  takeoverSessionById: (sessionId: string) => void;
  secretCeilingIdr: number;
  setSecretCeilingIdr: (val: number) => void;
  targetMaxCpeIdr: number;
  setTargetMaxCpeIdr: (val: number) => void;
  escalationThresholdPct: number;
  setEscalationThresholdPct: (val: number) => void;
  manualTakeoverActive: boolean;
  setManualTakeoverActive: (val: boolean) => void;
  tradeOffRules: BrandTradeOffRule[];
  toggleTradeOffRule: (id: string) => void;
}

const BrandPortalContext = createContext<BrandPortalContextValue | null>(null);

export function BrandPortalProvider({
  campaignId,
  children,
}: {
  campaignId: string;
  children: ReactNode;
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [sessions, setSessions] = useState<BrandNegotiationSession[]>(
    BRAND_RECENT_SESSIONS
  );
  const [hitlQueue, setHitlQueue] =
    useState<BrandHitlQueueItem[]>(BRAND_HITL_QUEUE);
  const [secretCeilingIdr, setSecretCeilingIdr] = useState(
    BRAND_AGENT_BRAIN_DEFAULTS.secretCeilingIdr
  );
  const [targetMaxCpeIdr, setTargetMaxCpeIdr] = useState(
    BRAND_AGENT_BRAIN_DEFAULTS.targetMaxCpeIdr
  );
  const [escalationThresholdPct, setEscalationThresholdPct] = useState(
    BRAND_AGENT_BRAIN_DEFAULTS.escalationThresholdPct
  );
  const [manualTakeoverActive, setManualTakeoverActive] = useState(
    BRAND_AGENT_BRAIN_DEFAULTS.manualTakeoverActive
  );
  const [tradeOffRules, setTradeOffRules] = useState<BrandTradeOffRule[]>(
    BRAND_TRADEOFF_RULES
  );

  const pendingHitlCount = hitlQueue.filter(
    (item) => item.status === "PENDING_APPROVAL"
  ).length;

  function syncSessionStatus(
    sessionName: string,
    nextStatus: BrandNegotiationSession["status"]
  ) {
    setSessions((prev) =>
      prev.map((s) =>
        s.sessionName === sessionName ? { ...s, status: nextStatus } : s
      )
    );
  }

  function approveHitlDeal(id: string) {
    setHitlQueue((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        syncSessionStatus(item.sessionName, "AGREED");
        return { ...item, status: "AGREED" };
      })
    );
  }

  function requestHitlRevision(id: string) {
    setHitlQueue((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        syncSessionStatus(item.sessionName, "NEGOTIATING");
        return { ...item, status: "NEGOTIATING" };
      })
    );
  }

  function takeoverHitlSession(id: string) {
    setHitlQueue((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        syncSessionStatus(item.sessionName, "ESCALATED");
        return { ...item, status: "ESCALATED" };
      })
    );
  }

  function takeoverSessionById(sessionId: string) {
    const target = sessions.find((s) => s.id === sessionId);
    if (!target) return;
    setSessions((prev) =>
      prev.map((s) =>
        s.id === sessionId
          ? { ...s, status: "ESCALATED", tradeOff: "Diambil alih Brand Manager" }
          : s
      )
    );
    setHitlQueue((prev) =>
      prev.map((item) =>
        item.sessionName === target.sessionName
          ? { ...item, status: "ESCALATED" }
          : item
      )
    );
  }

  function toggleTradeOffRule(id: string) {
    setTradeOffRules((prev) =>
      prev.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r))
    );
  }

  return (
    <BrandPortalContext.Provider
      value={{
        campaignId,
        searchQuery,
        setSearchQuery,
        sessions,
        hitlQueue,
        pendingHitlCount,
        approveHitlDeal,
        requestHitlRevision,
        takeoverHitlSession,
        takeoverSessionById,
        secretCeilingIdr,
        setSecretCeilingIdr,
        targetMaxCpeIdr,
        setTargetMaxCpeIdr,
        escalationThresholdPct,
        setEscalationThresholdPct,
        manualTakeoverActive,
        setManualTakeoverActive,
        tradeOffRules,
        toggleTradeOffRule,
      }}
    >
      {children}
    </BrandPortalContext.Provider>
  );
}

export function useBrandPortal() {
  const ctx = useContext(BrandPortalContext);
  if (!ctx) {
    throw new Error("useBrandPortal must be used inside BrandPortalProvider");
  }
  return ctx;
}
