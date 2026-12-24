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
  BRAND_AGENT_BRAIN_DEFAULTS,
  BRAND_HITL_QUEUE,
  BRAND_RECENT_SESSIONS,
  BRAND_TRADEOFF_RULES,
  type BrandHitlQueueItem,
  type BrandNegotiationSession,
  type BrandTradeOffRule,
} from "@/lib/mock/brand.mock";

export interface CampaignSummary {
  id: string;
  title: string;
  status: string;
}

interface CreateCampaignInput {
  title: string;
  totalBudget: number;
  secretCeiling: number;
  targetCpe: number;
}

interface BrandPortalContextValue {
  campaignId: string;
  campaigns: CampaignSummary[];
  createCampaign: (input: CreateCampaignInput) => Promise<{ ok: true; campaign: CampaignSummary } | { ok: false; error: string }>;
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
  apiSynced: boolean;
}

const BrandPortalContext = createContext<BrandPortalContextValue | null>(null);

export function BrandPortalProvider({
  campaignId,
  children,
}: {
  campaignId: string;
  children: ReactNode;
}) {
  const [campaigns, setCampaigns] = useState<CampaignSummary[]>([]);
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
  const [apiSynced, setApiSynced] = useState(false);

  // Sync live campaign list from BE
  useEffect(() => {
    let active = true;
    async function loadCampaigns() {
      try {
        const res = await apiFetch("/api/campaigns");
        if (!active || !res.ok) return;
        const data = await res.json();
        if (Array.isArray(data.campaigns)) {
          setCampaigns(
            data.campaigns.map((c: { id: string; title: string; status: string }) => ({
              id: c.id,
              title: c.title,
              status: c.status,
            }))
          );
        }
      } catch {
        // Fallback silently when previewing offline
      }
    }
    loadCampaigns();
    return () => {
      active = false;
    };
  }, [campaignId]);

  async function createCampaign(input: CreateCampaignInput) {
    try {
      const res = await apiFetch("/api/campaigns", {
        method: "POST",
        body: JSON.stringify(input),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.campaign) {
        return { ok: false as const, error: data.error || "Gagal membuat kampanye baru." };
      }
      const created: CampaignSummary = {
        id: data.campaign.id,
        title: data.campaign.title,
        status: data.campaign.status,
      };
      setCampaigns((prev) => [created, ...prev.filter((c) => c.id !== created.id)]);
      return { ok: true as const, campaign: created };
    } catch {
      return { ok: false as const, error: "Tidak dapat terhubung ke server." };
    }
  }

  // Sync live campaign config & negotiations from BE when authenticated
  useEffect(() => {
    let active = true;
    async function hydrate() {
      try {
        const campRes = await apiFetch(`/api/campaigns/${encodeURIComponent(campaignId)}`);
        if (!active) return;
        
        if (!campRes.ok) {
          // Campaign not found or access denied → redirect to dashboard
          if (typeof window !== 'undefined') {
            window.location.href = '/dashboard';
          }
          return;
        }

        const data = await campRes.json();
        setApiSynced(true);
        if (Array.isArray(data.negotiations) && data.negotiations.length > 0) {
          setSessions((prev) =>
            data.negotiations.map(
              (n: {
                id: string;
                creatorHandle: string;
                currentOfferAmount: number;
                publicAvgEngagement: number;
                tradeOffApplied: string | null;
                status: BrandNegotiationSession["status"];
              }, idx: number) => {
                const fallback = prev[idx] || BRAND_RECENT_SESSIONS[0];
                const estCpe = Math.round(
                  Number(n.currentOfferAmount || 0) /
                    Math.max(Number(n.publicAvgEngagement || 1), 1)
                );
                return {
                  ...fallback,
                  id: n.id,
                  creatorHandle: n.creatorHandle,
                  sessionName: `Sesi ${n.creatorHandle}`,
                  currentOfferIdr: Number(n.currentOfferAmount || 0),
                  projectedCpeIdr: estCpe,
                  tradeOff: n.tradeOffApplied || fallback.tradeOff,
                  status: n.status,
                };
              }
            )
          );
        }

        const brainRes = await apiFetch(`/api/campaigns/${encodeURIComponent(campaignId)}/agent-brain`);
        if (!active || !brainRes.ok) return;
        const brain = await brainRes.json();
        if (typeof brain.secretCeiling === "number") {
          setSecretCeilingIdr(brain.secretCeiling);
        }
        if (typeof brain.targetCpe === "number") {
          setTargetMaxCpeIdr(brain.targetCpe);
        }
        if (typeof brain.autoEscalateAbovePercent === "number") {
          setEscalationThresholdPct(brain.autoEscalateAbovePercent);
        }
        if (Array.isArray(brain.tradeOffRules)) {
          setTradeOffRules(brain.tradeOffRules.map((r: any) => ({
            id: r.id,
            name: r.label,
            weightLabel: r.label,
            description: r.description || "",
            enabled: r.enabled !== false,
          })));
        }

        const hitlRes = await apiFetch(`/api/campaigns/${encodeURIComponent(campaignId)}/hitl-queue`);
        if (!active || !hitlRes.ok) return;
        const hitlData = await hitlRes.json();
        if (Array.isArray(hitlData.items)) {
          setHitlQueue(hitlData.items.map((item: any, idx: number) => {
            const fallback = BRAND_HITL_QUEUE[idx] || BRAND_HITL_QUEUE[0];
            return {
              id: item.negotiationId,
              sessionName: `Sesi ${item.creatorHandle}`,
              creatorHandle: item.creatorHandle,
              status: item.status,
              initialOfferIdr: item.creatorAskedAmount,
              finalOfferIdr: item.proposedAmount,
              projectedCpeIdr: item.estimatedCpe,
              estimatedViews: fallback.estimatedViews,
              engagementRate: fallback.engagementRate,
              tradeOffAgreed: item.tradeOffApplied || "Tidak ada",
              preLlmClean: true,
              ceilingSafe: item.withinBudgetFence,
              cpeValid: item.withinBudgetFence,
              recentExcerpts: fallback.recentExcerpts,
            };
          }));
        }
      } catch {
        // Keep graceful local preview state if API unreachable
      }
    }
    hydrate();
    return () => {
      active = false;
    };
  }, [campaignId]);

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
    apiFetch(`/api/negotiations/${encodeURIComponent(id)}/approve`, {
      method: "POST",
      body: JSON.stringify({ note: "Disetujui manual melalui Antrean Persetujuan." }),
    }).catch(() => {});
  }

  function requestHitlRevision(id: string) {
    setHitlQueue((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        syncSessionStatus(item.sessionName, "NEGOTIATING");
        return { ...item, status: "NEGOTIATING" };
      })
    );
    apiFetch(`/api/negotiations/${encodeURIComponent(id)}/reject`, {
      method: "POST",
      body: JSON.stringify({ reason: "Perlu revisi penawaran.", reopen: true }),
    }).catch(() => {});
  }

  function takeoverHitlSession(id: string) {
    setHitlQueue((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        syncSessionStatus(item.sessionName, "ESCALATED");
        return { ...item, status: "ESCALATED" };
      })
    );
    apiFetch(`/api/negotiations/${encodeURIComponent(id)}/escalate`, {
      method: "POST",
      body: JSON.stringify({}),
    }).catch(() => {});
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
    apiFetch(`/api/negotiations/${encodeURIComponent(sessionId)}/escalate`, {
      method: "POST",
      body: JSON.stringify({}),
    }).catch(() => {});
  }

  function toggleTradeOffRule(id: string) {
    setTradeOffRules((prev) => {
      const next = prev.map((r) =>
        r.id === id ? { ...r, enabled: !r.enabled } : r
      );
      apiFetch(`/api/campaigns/${encodeURIComponent(campaignId)}/agent-brain`, {
        method: "PATCH",
        body: JSON.stringify({
          tradeOffRules: next.map((r) => ({
            id: r.id,
            label: r.name,
            description: r.description,
            enabled: r.enabled,
          })),
        }),
      }).catch(() => {});
      return next;
    });
  }

  return (
    <BrandPortalContext.Provider
      value={{
        campaignId,
        campaigns,
        createCampaign,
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
        apiSynced,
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
