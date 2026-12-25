"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { apiFetch, clearStoredToken } from "@/lib/api";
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

export type HitlActionResult = { ok: true } | { ok: false; error: string };

interface BrainSnapshot {
  secretCeilingIdr: number;
  targetMaxCpeIdr: number;
  escalationThresholdPct: number;
  manualTakeoverActive: boolean;
  maxRounds: number;
  allowNonCashTradeOff: boolean;
  tradeOffRules: BrandTradeOffRule[];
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
  periodDays: number;
  setPeriodDays: (days: number) => void;
  refreshCampaign: () => void;
  campaignNotFound: boolean;
  isLoading: boolean;
  approveHitlDeal: (id: string) => Promise<HitlActionResult>;
  requestHitlRevision: (id: string) => Promise<HitlActionResult>;
  takeoverHitlSession: (id: string) => Promise<HitlActionResult>;
  takeoverSessionById: (sessionId: string) => Promise<HitlActionResult>;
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
  saveAgentBrain: () => Promise<HitlActionResult>;
  savingAgentBrain: boolean;
  apiSynced: boolean;
  error: string | null;
  retry: () => void;
}

const BrandPortalContext = createContext<BrandPortalContextValue | null>(null);

function mapTradeOffRules(rules: unknown): BrandTradeOffRule[] {
  if (!Array.isArray(rules)) return [];
  return rules
    .filter(
      (rule): rule is Record<string, unknown> =>
        Boolean(rule) && typeof rule === "object"
    )
    .map((rule) => {
      const cashAdjustment =
        typeof rule.cashAdjustment === "number"
          ? rule.cashAdjustment
          : undefined;
      return {
        id: String(rule.id ?? ""),
        name: String(rule.label ?? rule.name ?? ""),
        weightLabel:
          typeof cashAdjustment === "number"
            ? cashAdjustment === 0
              ? "Non-tunai"
              : `Penyesuaian ${cashAdjustment}`
            : "Non-tunai",
        description: String(rule.description ?? ""),
        enabled: rule.enabled !== false,
        ...(cashAdjustment !== undefined ? { cashAdjustment } : {}),
      };
    });
}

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
  const [periodDays, setPeriodDays] = useState(30);
  const [hydrateNotFound, setHydrateNotFound] = useState(false);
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
  const [maxRounds, setMaxRounds] = useState(5);
  const [allowNonCashTradeOff, setAllowNonCashTradeOff] = useState(true);
  const [tradeOffRules, setTradeOffRules] = useState<BrandTradeOffRule[]>(
    BRAND_TRADEOFF_RULES
  );
  const [savedBrain, setSavedBrain] = useState<BrainSnapshot>({
    secretCeilingIdr: BRAND_AGENT_BRAIN_DEFAULTS.secretCeilingIdr,
    targetMaxCpeIdr: BRAND_AGENT_BRAIN_DEFAULTS.targetMaxCpeIdr,
    escalationThresholdPct:
      BRAND_AGENT_BRAIN_DEFAULTS.escalationThresholdPct,
    manualTakeoverActive: BRAND_AGENT_BRAIN_DEFAULTS.manualTakeoverActive,
    maxRounds: 5,
    allowNonCashTradeOff: true,
    tradeOffRules: BRAND_TRADEOFF_RULES,
  });
  const [savingAgentBrain, setSavingAgentBrain] = useState(false);
  const [apiSynced, setApiSynced] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  function retry() {
    setError(null);
    setCampaignsLoaded(false);
    setReloadKey((key) => key + 1);
  }

  function refreshCampaign() {
    setReloadKey((key) => key + 1);
  }

  // Sync live campaign list from BE
  useEffect(() => {
    let active = true;
    async function loadCampaigns() {
      try {
        const res = await apiFetch("/api/campaigns");
        if (!active) return;

        if (res.status === 401) {
          clearStoredToken();
          router.replace("/masuk");
          return;
        }

        if (!res.ok) {
          setCampaigns([]);
          setCurrentCampaign(null);
          setError("Tidak dapat terhubung ke server. Coba lagi.");
          setCampaignsLoaded(true);
          return;
        }

        const data = await res.json().catch(() => null);
        if (!active) return;

        if (!data || !Array.isArray(data.campaigns)) {
          setCampaigns([]);
          setCurrentCampaign(null);
          setError("Gagal memuat daftar kampanye.");
          setCampaignsLoaded(true);
          return;
        }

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
        setHydrateNotFound(false);
        setError(null);
        setCampaignsLoaded(true);
      } catch {
        if (!active) return;
        setCampaigns([]);
        setCurrentCampaign(null);
        setError("Tidak dapat terhubung ke server. Coba lagi.");
        setCampaignsLoaded(true);
      }
    }
    loadCampaigns();
    return () => {
      active = false;
    };
  }, [campaignId, reloadKey, router]);

  async function createCampaign(input: CreateCampaignInput) {
    try {
      const res = await apiFetch("/api/campaigns", {
        method: "POST",
        body: JSON.stringify(input),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        clearStoredToken();
        router.replace("/masuk");
        return { ok: false as const, error: "Sesi Anda telah berakhir. Silakan masuk kembali." };
      }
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
      return { ok: false as const, error: "Tidak dapat terhubung ke server. Coba lagi." };
    }
  }

  async function deleteCampaign(id: string) {
    try {
      const res = await apiFetch(`/api/campaigns/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (res.status === 401) {
        clearStoredToken();
        router.replace("/masuk");
        return { ok: false as const, error: "Sesi Anda telah berakhir. Silakan masuk kembali." };
      }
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
      return { ok: false as const, error: "Tidak dapat terhubung ke server. Coba lagi." };
    }
  }

  const isPlaceholderCampaignId = campaignId === "demo" || campaignId === "new";
  const campaignExists = campaigns.some((c) => c.id === campaignId);

  // Legacy placeholder ids always fall back to /dashboard.
  // Invalid / missing ids are shown as a dedicated "Kampanye tidak ditemukan" state instead.
  useEffect(() => {
    if (isPlaceholderCampaignId) {
      router.replace("/dashboard");
    }
  }, [isPlaceholderCampaignId, router]);

  const campaignNotFound =
    campaignsLoaded &&
    !error &&
    !isPlaceholderCampaignId &&
    (!campaignExists || hydrateNotFound);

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

    setHydrateNotFound(false);
    setIsLoading(true);

    async function hydrate() {
      try {
        const campRes = await apiFetch(`/api/campaigns/${encodeURIComponent(campaignId)}`, { signal });
        if (signal.aborted) return;

        if (!campRes.ok) {
          if (campRes.status === 401) {
            clearStoredToken();
            router.replace("/masuk");
            setSessions([]);
            setHitlQueue([]);
            setKpis(null);
            setCpeTrend([]);
            setIsLoading(false);
            return;
          }
          if (campRes.status === 403 || campRes.status === 404) {
            setHydrateNotFound(true);
            setSessions([]);
            setHitlQueue([]);
            setKpis(null);
            setCpeTrend([]);
            setIsLoading(false);
            return;
          }
          setError("Tidak dapat terhubung ke server. Coba lagi.");
          setSessions([]);
          setHitlQueue([]);
          setKpis(null);
          setCpeTrend([]);
          setIsLoading(false);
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
        const kpiRes = await apiFetch(
          `/api/campaigns/${encodeURIComponent(campaignId)}/kpis?days=${periodDays}`,
          { signal }
        );
        if (!signal.aborted && kpiRes.ok) {
          const kpiData = await kpiRes.json();
          if (!signal.aborted) {
            setKpis(kpiData);
          }
        } else if (!signal.aborted) {
          setKpis(null);
        }

        // Fetch CPE Trend with abort signal
        const trendRes = await apiFetch(
          `/api/campaigns/${encodeURIComponent(campaignId)}/cpe-trend?days=${periodDays}`,
          { signal }
        );
        if (!signal.aborted && trendRes.ok) {
          const trendData = await trendRes.json();
          if (!signal.aborted) {
            setCpeTrend(Array.isArray(trendData.trend) ? trendData.trend : []);
          }
        } else if (!signal.aborted) {
          setCpeTrend([]);
        }

        const brainRes = await apiFetch(`/api/campaigns/${encodeURIComponent(campaignId)}/agent-brain`, { signal });
        if (signal.aborted) return;
        if (!brainRes.ok) {
          if (brainRes.status === 401) {
            clearStoredToken();
            router.replace("/masuk");
          } else {
            setError("Tidak dapat terhubung ke server. Coba lagi.");
          }
          setIsLoading(false);
          return;
        }
        const brain = await brainRes.json();
        if (signal.aborted) return;

        const nextCeiling =
          typeof brain.secretCeiling === "number"
            ? brain.secretCeiling
            : secretCeilingIdr;
        const nextTarget =
          typeof brain.targetCpe === "number"
            ? brain.targetCpe
            : targetMaxCpeIdr;
        const nextEscalation =
          typeof brain.autoEscalateAbovePercent === "number"
            ? brain.autoEscalateAbovePercent
            : BRAND_AGENT_BRAIN_DEFAULTS.escalationThresholdPct;
        const nextManual = Boolean(brain.manualTakeoverActive);
        const nextMaxRounds =
          typeof brain.maxRounds === "number" ? brain.maxRounds : 5;
        const nextAllowNonCash =
          typeof brain.allowNonCashTradeOff === "boolean"
            ? brain.allowNonCashTradeOff
            : true;
        const nextRules = Array.isArray(brain.tradeOffRules)
          ? mapTradeOffRules(brain.tradeOffRules)
          : BRAND_TRADEOFF_RULES;

        setSecretCeilingIdr(nextCeiling);
        setTargetMaxCpeIdr(nextTarget);
        setEscalationThresholdPct(nextEscalation);
        setManualTakeoverActive(nextManual);
        setMaxRounds(nextMaxRounds);
        setAllowNonCashTradeOff(nextAllowNonCash);
        setTradeOffRules(nextRules);
        setSavedBrain({
          secretCeilingIdr: nextCeiling,
          targetMaxCpeIdr: nextTarget,
          escalationThresholdPct: nextEscalation,
          manualTakeoverActive: nextManual,
          maxRounds: nextMaxRounds,
          allowNonCashTradeOff: nextAllowNonCash,
          tradeOffRules: nextRules,
        });

        const hitlRes = await apiFetch(`/api/campaigns/${encodeURIComponent(campaignId)}/hitl-queue`, { signal });
        if (signal.aborted) return;

        if (!hitlRes.ok) {
          if (hitlRes.status === 401) {
            clearStoredToken();
            router.replace("/masuk");
          }
          setHitlQueue([]);
          setIsLoading(false);
          return;
        }
        const hitlData = await hitlRes.json();
        if (signal.aborted) return;

        // Map HITL queue - NO FALLBACK to mock data
        if (Array.isArray(hitlData.items) && hitlData.items.length > 0) {
          setHitlQueue(hitlData.items.map((item: any) => {
            const views = Number(item.publicAvgEngagement);
            return {
              id: item.negotiationId,
              sessionName: `Sesi ${item.creatorHandle}`,
              creatorHandle: item.creatorHandle,
              status: item.status,
              initialOfferIdr: item.creatorAskedAmount,
              finalOfferIdr: item.proposedAmount,
              projectedCpeIdr: item.estimatedCpe,
              estimatedViews: Number.isFinite(views) && views > 0 ? views : 0,
              engagementRate: null,
              tradeOffAgreed: item.tradeOffApplied || "Tidak ada",
              preLlmClean: true,
              ceilingSafe: item.withinBudgetFence,
              cpeValid: item.withinBudgetFence,
              recentExcerpts: [],
            };
          }));
        } else {
          setHitlQueue([]);
        }

        if (!signal.aborted) {
          setIsLoading(false);
        }
      } catch (err: any) {
        if (err.name === 'AbortError' || signal.aborted) {
          return;
        }
        console.error('Campaign hydration error:', err);
        // On connection error show retryable error state; never clear session
        if (!signal.aborted) {
          setError("Tidak dapat terhubung ke server. Coba lagi.");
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
  }, [
    campaignExists,
    campaignId,
    campaigns.length,
    campaignsLoaded,
    isPlaceholderCampaignId,
    periodDays,
    reloadKey,
    router,
  ]);

  const pendingHitlCount = hitlQueue.filter(
    (item) => item.status === "PENDING_APPROVAL"
  ).length;

  async function postNegotiationAction(
    id: string,
    action: "approve" | "reject" | "escalate",
    body: Record<string, unknown>
  ): Promise<HitlActionResult> {
    try {
      const res = await apiFetch(
        `/api/negotiations/${encodeURIComponent(id)}/${action}`,
        {
          method: "POST",
          body: JSON.stringify(body),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        clearStoredToken();
        router.replace("/masuk");
        return { ok: false, error: "Sesi Anda telah berakhir. Silakan masuk kembali." };
      }
      if (!res.ok) {
        return {
          ok: false,
          error:
            typeof data?.error === "string" && data.error
              ? data.error
              : "Permintaan gagal diproses.",
        };
      }
      return { ok: true };
    } catch {
      return { ok: false, error: "Tidak dapat terhubung ke server. Coba lagi." };
    }
  }

  async function approveHitlDeal(id: string): Promise<HitlActionResult> {
    const result = await postNegotiationAction(id, "approve", {
      note: "Disetujui manual melalui Antrean Persetujuan.",
    });
    if (!result.ok) return result;

    setHitlQueue((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, status: "AGREED" } : item
      )
    );
    setSessions((prev) =>
      prev.map((session) =>
        session.id === id ? { ...session, status: "AGREED" } : session
      )
    );
    return { ok: true };
  }

  async function requestHitlRevision(id: string): Promise<HitlActionResult> {
    const result = await postNegotiationAction(id, "reject", {
      reason: "Perlu revisi penawaran.",
      reopen: true,
    });
    if (!result.ok) return result;

    setHitlQueue((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, status: "NEGOTIATING" } : item
      )
    );
    setSessions((prev) =>
      prev.map((session) =>
        session.id === id ? { ...session, status: "NEGOTIATING" } : session
      )
    );
    return { ok: true };
  }

  async function takeoverHitlSession(id: string): Promise<HitlActionResult> {
    const result = await postNegotiationAction(id, "escalate", {});
    if (!result.ok) return result;

    setHitlQueue((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, status: "ESCALATED" } : item
      )
    );
    setSessions((prev) =>
      prev.map((session) =>
        session.id === id ? { ...session, status: "ESCALATED" } : session
      )
    );
    return { ok: true };
  }

  async function takeoverSessionById(sessionId: string): Promise<HitlActionResult> {
    const result = await postNegotiationAction(sessionId, "escalate", {});
    if (!result.ok) return result;

    setSessions((prev) =>
      prev.map((s) =>
        s.id === sessionId
          ? { ...s, status: "ESCALATED", tradeOff: "Diambil alih Brand Manager" }
          : s
      )
    );
    setHitlQueue((prev) =>
      prev.map((item) =>
        item.id === sessionId ? { ...item, status: "ESCALATED" } : item
      )
    );
    return { ok: true };
  }

  function toggleTradeOffRule(id: string) {
    // Draft-only update: persistence happens explicitly via saveAgentBrain()
    setTradeOffRules((prev) =>
      prev.map((rule) =>
        rule.id === id ? { ...rule, enabled: !rule.enabled } : rule
      )
    );
  }

  async function saveAgentBrain(): Promise<HitlActionResult> {
    if (isPlaceholderCampaignId) {
      return { ok: false, error: "Kampanye belum tersedia." };
    }

    const ceiling = Math.round(secretCeilingIdr);
    const target = Math.round(targetMaxCpeIdr);
    const escalate = Math.round(escalationThresholdPct);

    if (!Number.isFinite(ceiling) || ceiling <= 0) {
      return { ok: false, error: "Batas maksimal anggaran harus lebih dari 0." };
    }
    if (!Number.isFinite(target) || target <= 0) {
      return { ok: false, error: "Target CPE harus lebih dari 0." };
    }
    if (!Number.isFinite(escalate) || escalate < 100 || escalate > 300) {
      return {
        ok: false,
        error: "Ambang eskalasi otomatis harus berada pada rentang 100%–300%.",
      };
    }

    const rulesPayload = tradeOffRules.map((rule) => ({
      id: rule.id,
      label: rule.name,
      description: rule.description,
      ...(typeof rule.cashAdjustment === "number"
        ? { cashAdjustment: rule.cashAdjustment }
        : {}),
      enabled: rule.enabled,
    }));

    const rollbackToSaved = () => {
      setSecretCeilingIdr(savedBrain.secretCeilingIdr);
      setTargetMaxCpeIdr(savedBrain.targetMaxCpeIdr);
      setEscalationThresholdPct(savedBrain.escalationThresholdPct);
      setManualTakeoverActive(savedBrain.manualTakeoverActive);
      setMaxRounds(savedBrain.maxRounds);
      setAllowNonCashTradeOff(savedBrain.allowNonCashTradeOff);
      setTradeOffRules(savedBrain.tradeOffRules);
    };

    setSavingAgentBrain(true);
    try {
      const res = await apiFetch(
        `/api/campaigns/${encodeURIComponent(campaignId)}/agent-brain`,
        {
          method: "PATCH",
          body: JSON.stringify({
            secretCeiling: ceiling,
            targetCpe: target,
            maxRounds,
            allowNonCashTradeOff,
            autoEscalateAbovePercent: escalate,
            manualTakeoverActive,
            tradeOffRules: rulesPayload,
          }),
        }
      );
      const data = await res.json().catch(() => null);

      if (res.status === 401) {
        clearStoredToken();
        router.replace("/masuk");
        rollbackToSaved();
        return { ok: false, error: "Sesi Anda telah berakhir. Silakan masuk kembali." };
      }

      if (!res.ok || !data) {
        rollbackToSaved();
        return {
          ok: false,
          error:
            typeof data?.error === "string" && data.error
              ? data.error
              : "Gagal menyimpan pengaturan Agent Brain.",
        };
      }

      const nextCeiling =
        typeof data.secretCeiling === "number" ? data.secretCeiling : ceiling;
      const nextTarget =
        typeof data.targetCpe === "number" ? data.targetCpe : target;
      const nextEscalation =
        typeof data.autoEscalateAbovePercent === "number"
          ? data.autoEscalateAbovePercent
          : escalate;
      const nextManual =
        typeof data.manualTakeoverActive === "boolean"
          ? data.manualTakeoverActive
          : manualTakeoverActive;
      const nextMaxRounds =
        typeof data.maxRounds === "number" ? data.maxRounds : maxRounds;
      const nextAllow =
        typeof data.allowNonCashTradeOff === "boolean"
          ? data.allowNonCashTradeOff
          : allowNonCashTradeOff;
      const nextRules = Array.isArray(data.tradeOffRules)
        ? mapTradeOffRules(data.tradeOffRules)
        : tradeOffRules;

      setSecretCeilingIdr(nextCeiling);
      setTargetMaxCpeIdr(nextTarget);
      setEscalationThresholdPct(nextEscalation);
      setManualTakeoverActive(nextManual);
      setMaxRounds(nextMaxRounds);
      setAllowNonCashTradeOff(nextAllow);
      setTradeOffRules(nextRules);
      setSavedBrain({
        secretCeilingIdr: nextCeiling,
        targetMaxCpeIdr: nextTarget,
        escalationThresholdPct: nextEscalation,
        manualTakeoverActive: nextManual,
        maxRounds: nextMaxRounds,
        allowNonCashTradeOff: nextAllow,
        tradeOffRules: nextRules,
      });
      return { ok: true };
    } catch {
      rollbackToSaved();
      return { ok: false, error: "Tidak dapat terhubung ke server. Coba lagi." };
    } finally {
      setSavingAgentBrain(false);
    }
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
        periodDays,
        setPeriodDays,
        refreshCampaign,
        campaignNotFound,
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
        saveAgentBrain,
        savingAgentBrain,
        apiSynced,
        error,
        retry,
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
