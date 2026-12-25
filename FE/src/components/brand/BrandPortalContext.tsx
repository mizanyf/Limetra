"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import {
  BRAND_AGENT_BRAIN_DEFAULTS,
  BRAND_TRADEOFF_RULES,
  type BrandHitlQueueItem,
  type BrandNegotiationSession,
  type BrandTradeOffRule,
} from "@/lib/mock/brand.mock";

export interface CampaignSummary {
  id: string;
  title: string;
  status: string;
  platformScope?: string;
  publishWindow?: string;
  notifyHitl?: boolean;
  notifyEscalation?: boolean;
  autoPdfDraft?: boolean;
}

export interface CampaignKpis {
  totalCreators: number;
  activeNegotiations: number;
  pendingHitl: number;
  avgCpe: number;
  targetCpe: number;
  tradeoffPercentage: number;
}

export interface CpeTrendPoint {
  week: string;
  projectedCpe: number;
  targetCpe: number;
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
  campaignsLoaded: boolean;
  currentCampaign: CampaignSummary | null;
  createCampaign: (input: CreateCampaignInput) => Promise<{ ok: true; campaign: CampaignSummary } | { ok: false; error: string }>;
  deleteCampaign: (id: string) => Promise<{ ok: true; nextCampaignId: string | null } | { ok: false; error: string }>;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  sessions: BrandNegotiationSession[];
  hitlQueue: BrandHitlQueueItem[];
  pendingHitlCount: number;
  kpis: CampaignKpis | null;
  cpeTrend: CpeTrendPoint[];
  isLoading: boolean;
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
  const router = useRouter();
  const [campaigns, setCampaigns] = useState<CampaignSummary[]>([]);
  const [campaignsLoaded, setCampaignsLoaded] = useState(false);
  const [currentCampaign, setCurrentCampaign] = useState<CampaignSummary | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [sessions, setSessions] = useState<BrandNegotiationSession[]>([]);
  const [hitlQueue, setHitlQueue] = useState<BrandHitlQueueItem[]>([]);
  const [kpis, setKpis] = useState<CampaignKpis | null>(null);
  const [cpeTrend, setCpeTrend] = useState<CpeTrendPoint[]>([]);
  const [isLoading, setIsLoading] = useState(false);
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
        if (!active) return;
        if (!res.ok) {
          setCampaigns([]);
          setCurrentCampaign(null);
          setCampaignsLoaded(true);
          return;
        }
        const data = await res.json();
        if (!active) return;
        if (Array.isArray(data.campaigns)) {
          // Exclude legacy placeholder ids that must never be opened as campaigns
          const campaignList = data.campaigns
            .filter((c: { id: string }) => c.id !== "demo" && c.id !== "new")
            .map((c: {
              id: string;
              title: string;
              status: string;
              platformScope?: string;
              publishWindow?: string;
              notifyHitl?: boolean;
              notifyEscalation?: boolean;
              autoPdfDraft?: boolean;
            }) => ({
              id: c.id,
              title: c.title,
              status: c.status,
              platformScope: c.platformScope,
              publishWindow: c.publishWindow,
              notifyHitl: c.notifyHitl,
              notifyEscalation: c.notifyEscalation,
              autoPdfDraft: c.autoPdfDraft,
            }));
          setCampaigns(campaignList);

          // Keep current campaign in sync with the validated list
          const current =
            campaignList.find((c: CampaignSummary) => c.id === campaignId) ?? null;
          setCurrentCampaign(current);
        } else {
          setCampaigns([]);
          setCurrentCampaign(null);
        }
        setCampaignsLoaded(true);
      } catch {
        if (!active) return;
        // On failure clear the list so the page falls back to the dashboard empty state
        setCampaigns([]);
        setCurrentCampaign(null);
        setCampaignsLoaded(true);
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

  async function deleteCampaign(id: string) {
    try {
      const res = await apiFetch(`/api/campaigns/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        return { ok: false as const, error: data.error || "Gagal menghapus kampanye." };
      }
      
      // Remove from local state
      setCampaigns((prev) => {
        const updated = prev.filter((c) => c.id !== id);
        return updated;
      });
      
      // Determine next campaign
      const remaining = campaigns.filter((c) => c.id !== id);
      const nextCampaignId = remaining.length > 0 ? remaining[0].id : null;
      
      return { ok: true as const, nextCampaignId };
    } catch {
      return { ok: false as const, error: "Tidak dapat terhubung ke server." };
    }
  }

  const isPlaceholderCampaignId = campaignId === "demo" || campaignId === "new";
  const campaignExists = campaigns.some((c) => c.id === campaignId);

  // Invalid / placeholder campaign ids must always fall back to /dashboard
  useEffect(() => {
    if (isPlaceholderCampaignId) {
      router.replace("/dashboard");
      return;
    }
    if (!campaignsLoaded) return;
    if (campaigns.length === 0 || !campaignExists) {
      router.replace("/dashboard");
    }
  }, [campaignExists, campaigns.length, campaignsLoaded, isPlaceholderCampaignId, router]);

  // Sync live campaign config & negotiations from BE when authenticated
  useEffect(() => {
    // Skip API calls until we know the campaign belongs to this user
    if (isPlaceholderCampaignId) {
      setHitlQueue([]);
      setSessions([]);
      setKpis(null);
      setCpeTrend([]);
      setIsLoading(false);
      setApiSynced(true);
      return;
    }

    if (!campaignsLoaded || campaigns.length === 0 || !campaignExists) {
      setHitlQueue([]);
      setSessions([]);
      setKpis(null);
      setCpeTrend([]);
      setIsLoading(false);
      return;
    }

    // Create AbortController for race condition prevention
    const abortController = new AbortController();
    const signal = abortController.signal;
    
    setIsLoading(true);

    async function hydrate() {
      try {
        const campRes = await apiFetch(`/api/campaigns/${encodeURIComponent(campaignId)}`, { signal });
        if (signal.aborted) return;
        
        if (!campRes.ok) {
          console.warn(`Campaign ${campaignId} not found or access denied`);
          setSessions([]);
          setHitlQueue([]);
          setKpis(null);
          setCpeTrend([]);
          setIsLoading(false);
          router.replace("/dashboard");
          return;
        }

        const data = await campRes.json();
        if (signal.aborted) return;

        if (data.campaign) {
          setCurrentCampaign({
            id: data.campaign.id ?? campaignId,
            title: data.campaign.title ?? "",
            status: data.campaign.status ?? "ACTIVE",
            platformScope: data.campaign.platformScope,
            publishWindow: data.campaign.publishWindow,
            notifyHitl: data.campaign.notifyHitl,
            notifyEscalation: data.campaign.notifyEscalation,
            autoPdfDraft: data.campaign.autoPdfDraft,
          });
        }

        setApiSynced(true);
        
        // Map negotiations to sessions - NO FALLBACK to mock data
        if (Array.isArray(data.negotiations) && data.negotiations.length > 0) {
          setSessions(
            data.negotiations.map(
              (n: {
                id: string;
                creatorHandle: string;
                currentOfferAmount: number;
                publicAvgEngagement: number;
                tradeOffApplied: string | null;
                status: BrandNegotiationSession["status"];
              }) => {
                const estCpe = Math.round(
                  Number(n.currentOfferAmount || 0) /
                    Math.max(Number(n.publicAvgEngagement || 1), 1)
                );
                return {
                  id: n.id,
                  creatorHandle: n.creatorHandle,
                  sessionName: `Sesi ${n.creatorHandle}`,
                  status: n.status,
                  publicFeeIdr: Number(n.currentOfferAmount || 0),
                  currentOfferIdr: Number(n.currentOfferAmount || 0),
                  projectedCpeIdr: estCpe,
                  tradeOff: n.tradeOffApplied || "Belum ada",
                  updatedAt: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
                };
              }
            )
          );
        } else {
          setSessions([]);
        }

        // Fetch KPIs with abort signal
        const kpiRes = await apiFetch(`/api/campaigns/${encodeURIComponent(campaignId)}/kpis`, { signal });
        if (!signal.aborted && kpiRes.ok) {
          const kpiData = await kpiRes.json();
          if (!signal.aborted) {
            setKpis(kpiData);
          }
        } else if (!signal.aborted) {
          setKpis(null);
        }

        // Fetch CPE Trend with abort signal
        const trendRes = await apiFetch(`/api/campaigns/${encodeURIComponent(campaignId)}/cpe-trend`, { signal });
        if (!signal.aborted && trendRes.ok) {
          const trendData = await trendRes.json();
          if (!signal.aborted) {
            setCpeTrend(Array.isArray(trendData.trend) ? trendData.trend : []);
          }
        } else if (!signal.aborted) {
          setCpeTrend([]);
        }

        const brainRes = await apiFetch(`/api/campaigns/${encodeURIComponent(campaignId)}/agent-brain`, { signal });
        if (signal.aborted || !brainRes.ok) {
          if (!signal.aborted) setIsLoading(false);
          return;
        }
        const brain = await brainRes.json();
        if (signal.aborted) return;
        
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

        const hitlRes = await apiFetch(`/api/campaigns/${encodeURIComponent(campaignId)}/hitl-queue`, { signal });
        if (signal.aborted) return;
        
        if (!hitlRes.ok) {
          setHitlQueue([]);
          setIsLoading(false);
          return;
        }
        const hitlData = await hitlRes.json();
        if (signal.aborted) return;
        
        // Map HITL queue - NO FALLBACK to mock data
        if (Array.isArray(hitlData.items) && hitlData.items.length > 0) {
          setHitlQueue(hitlData.items.map((item: any) => ({
            id: item.negotiationId,
            sessionName: `Sesi ${item.creatorHandle}`,
            creatorHandle: item.creatorHandle,
            status: item.status,
            initialOfferIdr: item.creatorAskedAmount,
            finalOfferIdr: item.proposedAmount,
            projectedCpeIdr: item.estimatedCpe,
            estimatedViews: item.publicAvgEngagement || 25000,
            engagementRate: 5.5,
            tradeOffAgreed: item.tradeOffApplied || "Tidak ada",
            preLlmClean: true,
            ceilingSafe: item.withinBudgetFence,
            cpeValid: item.withinBudgetFence,
            recentExcerpts: [],
          })));
        } else {
          setHitlQueue([]);
        }
        
        if (!signal.aborted) {
          setIsLoading(false);
        }
      } catch (err: any) {
        if (err.name === 'AbortError' || signal.aborted) {
          console.log('Campaign fetch aborted (race condition prevented)');
          return;
        }
        console.error('Campaign hydration error:', err);
        // On error, clear to empty states instead of keeping mock data
        if (!signal.aborted) {
          setSessions([]);
          setHitlQueue([]);
          setKpis(null);
          setCpeTrend([]);
          setIsLoading(false);
        }
      }
    }
    
    hydrate();
    
    return () => {
      abortController.abort();
    };
  }, [campaignExists, campaignId, campaigns.length, campaignsLoaded, isPlaceholderCampaignId, router]);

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
        campaignsLoaded,
        currentCampaign,
        createCampaign,
        deleteCampaign,
        searchQuery,
        setSearchQuery,
        sessions,
        hitlQueue,
        pendingHitlCount,
        kpis,
        cpeTrend,
        isLoading,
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
