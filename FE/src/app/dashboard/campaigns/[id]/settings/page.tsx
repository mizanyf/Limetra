"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Camera, Check, ShieldCheck, Trash2 } from "lucide-react";
import { useBrandPortal } from "@/components/brand/BrandPortalContext";

import { API_BASE, apiFetch, handleUnauthorized } from "@/lib/api";
import { useEscapeKey } from "@/hooks/useEscapeKey";
import { ToggleSwitch } from "@/components/ui/ToggleSwitch";

interface TeamMember {
  id: string;
  initials: string;
  roleTitle: string;
  scope: string;
  access: string;
}

function DeleteCampaignModal({
  open,
  onClose,
  campaignName,
  onConfirm,
  deleting,
  error,
}: {
  open: boolean;
  onClose: () => void;
  campaignName: string;
  onConfirm: () => void;
  deleting: boolean;
  error: string;
}) {
  useEscapeKey(open && !deleting, onClose);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#090514]/60"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-campaign-title"
      onClick={deleting ? undefined : onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-2xl bg-white border border-[#EAECEF] p-6 shadow-2xl space-y-5"
      >
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-full bg-rose-100 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-6 h-6 text-[#BE123C]" strokeWidth={2} aria-hidden="true" />
          </div>
          <div className="flex-1 min-w-0">
            <h2
              id="delete-campaign-title"
              className="text-[17px] font-semibold text-[#111827]"
            >
              Hapus Kampanye Permanen?
            </h2>
            <p className="text-[13px] text-[#526075] mt-1.5 leading-relaxed">
              Anda akan menghapus kampanye{" "}
              <span className="font-semibold text-[#111827]">
                &ldquo;{campaignName}&rdquo;
              </span>{" "}
              beserta seluruh data negosiasi, kreator, kontrak PDF, dan riwayat audit secara permanen.
            </p>
            <p className="text-[13px] font-semibold text-[#BE123C] mt-2">
              Tindakan ini tidak dapat dibatalkan.
            </p>
          </div>
        </div>

        {error ? (
          <p
            role="alert"
            className="rounded-[10px] border border-rose-200 bg-rose-50 px-3 py-2.5 text-[12.5px] font-medium text-[#BE123C]"
          >
            {error}
          </p>
        ) : null}

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={deleting}
            className="min-h-[44px] px-4 rounded-[10px] border border-[#E2E8F0] text-[13px] font-medium text-[#374151] hover:bg-[#F8FAFC] disabled:opacity-60 disabled:cursor-not-allowed"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={deleting}
            className="min-h-[44px] px-4 rounded-[10px] bg-[#BE123C] text-[13px] font-semibold text-white hover:bg-[#9F1239] disabled:opacity-60 disabled:cursor-not-allowed inline-flex items-center gap-2"
          >
            {deleting ? (
              <>
                <span className="inline-block w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Menghapus...</span>
              </>
            ) : (
              <>
                <Trash2 size={14} strokeWidth={2} aria-hidden="true" />
                <span>Ya, Hapus Permanen</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function BrandSettingsPage() {
  const router = useRouter();
  const { campaignId, currentCampaign, deleteCampaign, refreshCampaign } =
    useBrandPortal();
  
  const [campaignDraft, setCampaignDraft] = useState<{
    campaignId: string;
    title?: string;
    platformScope?: string;
    publishWindow?: string;
    notifyHitl?: boolean;
    notifyEscalation?: boolean;
    autoPdfDraft?: boolean;
  }>({ campaignId });

  const activeDraft =
    campaignDraft.campaignId === campaignId ? campaignDraft : { campaignId };
  const campaignName = activeDraft.title ?? currentCampaign?.title ?? "";
  const platformScope =
    activeDraft.platformScope ??
    (typeof currentCampaign?.platformScope === "string"
      ? currentCampaign.platformScope
      : "TikTok & Instagram");
  const publishWindow =
    activeDraft.publishWindow ??
    (typeof currentCampaign?.publishWindow === "string"
      ? currentCampaign.publishWindow
      : "14 Hari pasca-approval");
  const notifyHitl =
    activeDraft.notifyHitl ??
    (typeof currentCampaign?.notifyHitl === "boolean"
      ? currentCampaign.notifyHitl
      : true);
  const notifyEscalation =
    activeDraft.notifyEscalation ??
    (typeof currentCampaign?.notifyEscalation === "boolean"
      ? currentCampaign.notifyEscalation
      : true);
  const autoPdfDraft =
    activeDraft.autoPdfDraft ??
    (typeof currentCampaign?.autoPdfDraft === "boolean"
      ? currentCampaign.autoPdfDraft
      : true);

  const setCampaignName = (title: string) =>
    setCampaignDraft((prev) => ({
      ...(prev.campaignId === campaignId ? prev : { campaignId }),
      title,
    }));
  const setPlatformScope = (nextScope: string) =>
    setCampaignDraft((prev) => ({
      ...(prev.campaignId === campaignId ? prev : { campaignId }),
      platformScope: nextScope,
    }));
  const setPublishWindow = (nextWindow: string) =>
    setCampaignDraft((prev) => ({
      ...(prev.campaignId === campaignId ? prev : { campaignId }),
      publishWindow: nextWindow,
    }));
  const setNotifyHitl = (nextVal: boolean | ((prev: boolean) => boolean)) =>
    setCampaignDraft((prev) => {
      const base = prev.campaignId === campaignId ? prev : { campaignId };
      const current =
        base.notifyHitl ??
        (typeof currentCampaign?.notifyHitl === "boolean"
          ? currentCampaign.notifyHitl
          : true);
      return {
        ...base,
        notifyHitl: typeof nextVal === "function" ? nextVal(current) : nextVal,
      };
    });
  const setNotifyEscalation = (
    nextVal: boolean | ((prev: boolean) => boolean)
  ) =>
    setCampaignDraft((prev) => {
      const base = prev.campaignId === campaignId ? prev : { campaignId };
      const current =
        base.notifyEscalation ??
        (typeof currentCampaign?.notifyEscalation === "boolean"
          ? currentCampaign.notifyEscalation
          : true);
      return {
        ...base,
        notifyEscalation:
          typeof nextVal === "function" ? nextVal(current) : nextVal,
      };
    });
  const setAutoPdfDraft = (nextVal: boolean | ((prev: boolean) => boolean)) =>
    setCampaignDraft((prev) => {
      const base = prev.campaignId === campaignId ? prev : { campaignId };
      const current =
        base.autoPdfDraft ??
        (typeof currentCampaign?.autoPdfDraft === "boolean"
          ? currentCampaign.autoPdfDraft
          : true);
      return {
        ...base,
        autoPdfDraft: typeof nextVal === "function" ? nextVal(current) : nextVal,
      };
    });

  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [loadingTeam, setLoadingTeam] = useState(true);
  const [teamError, setTeamError] = useState("");
  const [teamReloadKey, setTeamReloadKey] = useState(0);

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [deleting, setDeleting] = useState(false);

  // --- Akun Saya ---
  const [profileName, setProfileName] = useState("");
  const [profileEmail, setProfileEmail] = useState("");
  const [profileEmailVerified, setProfileEmailVerified] = useState<boolean | null>(null);
  const [hasPassword, setHasPassword] = useState<boolean | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [failedAvatarUrl, setFailedAvatarUrl] = useState<string | null>(null);
  const [avatarLoading, setAvatarLoading] = useState(false);
  const [avatarError, setAvatarError] = useState("");
  const [avatarSuccess, setAvatarSuccess] = useState("");
  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const [totalBudgetInput, setTotalBudgetInput] = useState("");
  const [usageRightsDaysInput, setUsageRightsDaysInput] = useState("");
  const [deliverablesInput, setDeliverablesInput] = useState("");
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState("");
  const [profileFetchError, setProfileFetchError] = useState("");
  const [profileReloadKey, setProfileReloadKey] = useState(0);
  const [profileSuccess, setProfileSuccess] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [pwdLoading, setPwdLoading] = useState(false);
  const [pwdError, setPwdError] = useState("");
  const [pwdSuccess, setPwdSuccess] = useState(false);

  // Fetch logged-in user profile
  useEffect(() => {
    let active = true;
    async function fetchProfile() {
      setProfileFetchError("");
      try {
        const res = await apiFetch("/api/auth/me");
        if (!active) return;
        if (res.status === 401) {
          handleUnauthorized(router);
          return;
        }
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          setProfileFetchError(
            typeof data?.error === "string" && data.error
              ? data.error
              : "Gagal memuat data profil akun."
          );
          return;
        }
        if (data?.user) {
          setProfileName(
            data.user.brandName || data.user.fullName || data.user.email || ""
          );
          setProfileEmail(data.user.email || "");
          if (typeof data.user.emailVerified === "boolean") {
            setProfileEmailVerified(data.user.emailVerified);
          }
          if (typeof data.user.hasPassword === "boolean") {
            setHasPassword(data.user.hasPassword);
          }
          setAvatarUrl(typeof data.user.avatarUrl === "string" ? data.user.avatarUrl : null);
        }
      } catch {
        if (!active) return;
        setProfileFetchError("Tidak dapat terhubung ke server untuk memuat profil.");
      }
    }
    fetchProfile();
    return () => {
      active = false;
    };
  }, [router, profileReloadKey]);

  // Fetch team members
  useEffect(() => {
    let active = true;
    async function fetchTeamMembers() {
      setLoadingTeam(true);
      setTeamError("");

      if (campaignId === "new" || campaignId === "demo") {
        setTeamMembers([]);
        setLoadingTeam(false);
        return;
      }

      try {
        const res = await apiFetch(
          `/api/campaigns/${encodeURIComponent(campaignId)}/team-members`
        );
        if (!active) return;

        if (res.status === 401) {
          handleUnauthorized(router);
          setLoadingTeam(false);
          return;
        }

        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          setTeamMembers([]);
          setTeamError(
            typeof data?.error === "string" && data.error
              ? data.error
              : "Gagal memuat daftar tim."
          );
          return;
        }

        const data = await res.json().catch(() => ({}));
        setTeamMembers(Array.isArray(data.members) ? data.members : []);
      } catch (err) {
        if (!active) return;
        console.error("Failed to fetch team members:", err);
        setTeamMembers([]);
        setTeamError("Tidak dapat terhubung ke server.");
      } finally {
        if (active) setLoadingTeam(false);
      }
    }

    fetchTeamMembers();
    return () => {
      active = false;
    };
  }, [campaignId, router, teamReloadKey]);

  useEffect(() => {
    let active = true;
    if (!campaignId || campaignId === "new" || campaignId === "demo") return;
    apiFetch(`/api/campaigns/${encodeURIComponent(campaignId)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.campaign) return;
        if (typeof data.campaign.totalBudget === "number") {
          setTotalBudgetInput(String(data.campaign.totalBudget));
        }
        if (typeof data.campaign.usageRightsDays === "number") {
          setUsageRightsDaysInput(String(data.campaign.usageRightsDays));
        }
        if (Array.isArray(data.campaign.deliverables)) {
          setDeliverablesInput(data.campaign.deliverables.join(", "));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [campaignId]);

  async function handleSave() {
    if (saving) return;
    setSaving(true);
    setSaveError("");
    setSaved(false);

    try {
      const parsedBudget = Number(totalBudgetInput);
      const parsedRights = Number(usageRightsDaysInput);
      const parsedDeliverables = deliverablesInput
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      if (totalBudgetInput.trim() !== "" && (!Number.isFinite(parsedBudget) || parsedBudget <= 0)) {
        setSaveError("Total anggaran kampanye harus lebih dari 0.");
        setSaving(false);
        return;
      }

      const settingsPromise = apiFetch(
        `/api/campaigns/${encodeURIComponent(campaignId)}/settings`,
        {
          method: "PATCH",
          body: JSON.stringify({
            title: campaignName.trim(),
            platformScope: platformScope.trim(),
            publishWindow: publishWindow.trim(),
            notifyHitl,
            notifyEscalation,
            autoPdfDraft,
          }),
        }
      );

      const corePayload: Record<string, unknown> = {};
      if (campaignName.trim().length >= 3) corePayload.title = campaignName.trim();
      if (Number.isFinite(parsedBudget) && parsedBudget > 0) corePayload.totalBudget = parsedBudget;
      if (Number.isFinite(parsedRights) && parsedRights >= 0) corePayload.usageRightsDays = Math.round(parsedRights);
      if (parsedDeliverables.length > 0) corePayload.deliverables = parsedDeliverables;

      const corePromise =
        Object.keys(corePayload).length > 0
          ? apiFetch(`/api/campaigns/${encodeURIComponent(campaignId)}`, {
              method: "PATCH",
              body: JSON.stringify(corePayload),
            })
          : Promise.resolve(null);

      const [res, coreRes] = await Promise.all([settingsPromise, corePromise]);

      if (res.status === 401 || coreRes?.status === 401) {
        handleUnauthorized(router);
        setSaveError("Sesi Anda telah berakhir. Silakan masuk kembali.");
        return;
      }

      const data = await res.json().catch(() => ({}));
      const coreData = coreRes ? await coreRes.json().catch(() => ({})) : null;
      if (res.ok && (!coreRes || coreRes.ok)) {
        setSaved(true);
        // Refetch campaign data so sidebar dropdown & current campaign state stay in sync
        refreshCampaign();
        setTimeout(() => setSaved(false), 3000);
      } else {
        setSaveError(data.error || coreData?.error || "Gagal menyimpan pengaturan.");
      }
    } catch {
      setSaveError("Tidak dapat terhubung ke server.");
    } finally {
      setSaving(false);
    }
  }

  async function handleUpdateProfile() {
    if (profileLoading) return;
    setProfileLoading(true);
    setProfileError("");
    setProfileSuccess(false);

    try {
      const res = await apiFetch("/api/auth/profile", {
        method: "PATCH",
        body: JSON.stringify({ brandName: profileName.trim() }),
      });

      if (res.status === 401) {
        handleUnauthorized(router);
        return;
      }

      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setProfileSuccess(true);
        window.dispatchEvent(new Event("limetra-profile-updated"));
        setTimeout(() => setProfileSuccess(false), 3000);
      } else {
        setProfileError(data.error || "Gagal memperbarui profil.");
      }
    } catch {
      setProfileError("Tidak dapat terhubung ke server.");
    } finally {
      setProfileLoading(false);
    }
  }

  async function handleAvatarChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || avatarLoading) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setAvatarError("Format foto harus JPG, PNG, atau WebP.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setAvatarError("Ukuran foto maksimal 2 MB.");
      return;
    }

    setAvatarError("");
    setAvatarSuccess("");
    setAvatarLoading(true);
    try {
      const formData = new FormData();
      formData.append("avatar", file);
      const res = await apiFetch("/api/auth/avatar", {
        method: "POST",
        body: formData,
      });
      if (res.status === 401) {
        handleUnauthorized(router);
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAvatarError(data.error || "Gagal mengunggah foto profil.");
        return;
      }
      setAvatarUrl(typeof data.avatarUrl === "string" ? data.avatarUrl : null);
      setAvatarSuccess("Foto profil diperbarui.");
      window.dispatchEvent(new Event("limetra-profile-updated"));
      setTimeout(() => setAvatarSuccess(""), 3000);
    } catch {
      setAvatarError("Tidak dapat terhubung ke server.");
    } finally {
      setAvatarLoading(false);
    }
  }

  async function handleAvatarRemove() {
    if (!avatarUrl || avatarLoading) return;
    setAvatarError("");
    setAvatarSuccess("");
    setAvatarLoading(true);
    try {
      const res = await apiFetch("/api/auth/avatar", { method: "DELETE" });
      if (res.status === 401) {
        handleUnauthorized(router);
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAvatarError(data.error || "Gagal menghapus foto profil.");
        return;
      }
      setAvatarUrl(null);
      setAvatarSuccess("Foto profil dihapus.");
      window.dispatchEvent(new Event("limetra-profile-updated"));
      setTimeout(() => setAvatarSuccess(""), 3000);
    } catch {
      setAvatarError("Tidak dapat terhubung ke server.");
    } finally {
      setAvatarLoading(false);
    }
  }

  async function handleChangePassword() {
    if (pwdLoading) return;
    setPwdLoading(true);
    setPwdError("");
    setPwdSuccess(false);

    try {
      const res = await apiFetch("/api/auth/change-password", {
        method: "POST",
        body: JSON.stringify({ currentPassword, newPassword }),
      });

      if (res.status === 401) {
        handleUnauthorized(router);
        return;
      }

      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setPwdSuccess(true);
        setHasPassword(true);
        setCurrentPassword("");
        setNewPassword("");
        setTimeout(() => setPwdSuccess(false), 3000);
      } else {
        setPwdError(data.error || "Gagal memperbarui kata sandi.");
      }
    } catch {
      setPwdError("Tidak dapat terhubung ke server.");
    } finally {
      setPwdLoading(false);
    }
  }

  async function handleDeleteCampaign() {
    if (deleting) return;
    setDeleteError("");
    setDeleting(true);
    
    const result = await deleteCampaign(campaignId);
    
    if (!result.ok) {
      setDeleteError(result.error);
      setDeleting(false);
      return;
    }

    // Success - redirect based on remaining campaigns
    if (result.nextCampaignId) {
      // Switch to next campaign
      router.push(`/dashboard/campaigns/${result.nextCampaignId}`);
    } else {
      // No campaigns left - go to dashboard empty state
      router.push('/dashboard');
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[22px] font-semibold tracking-tight text-[#111827]">
          Pengaturan Kampanye
        </h1>
        <p className="text-[13px] text-[#526075] mt-0.5">
          Kelola informasi kampanye, notifikasi persetujuan, dan hak akses tim
          Brand.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 space-y-5">
            {/* Akun Saya - Edit Profil */}
            <section className="rounded-[14px] bg-white border border-[#EAECEF] p-6 space-y-4">
              <div className="pb-3 border-b border-[#F1F3F7]">
                <h2 className="text-[14px] font-semibold text-[#111827]">
                  Akun Saya
                </h2>
                <p className="text-[12px] text-[#526075] mt-0.5">
                  Perbarui nama brand dan lihat status verifikasi email. Pengaturan ini berlaku untuk seluruh akun Anda (global), bukan hanya kampanye ini.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <div className="w-14 h-14 rounded-full bg-[#261E40] text-[#DDD6FE] text-base font-semibold flex items-center justify-center overflow-hidden shrink-0 border border-[#E2E8F0]">
                  {avatarUrl && avatarUrl !== failedAvatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={avatarUrl.startsWith("http") ? avatarUrl : `${API_BASE}${avatarUrl}`}
                      alt={profileName || "Foto Profil"}
                      onError={() => setFailedAvatarUrl(avatarUrl)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    (profileName || "BM")
                      .split(/\s+/)
                      .filter(Boolean)
                      .slice(0, 2)
                      .map((p) => p[0]?.toUpperCase() || "")
                      .join("") || "BM"
                  )}
                </div>
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={avatarInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleAvatarChange}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={avatarLoading}
                      onClick={() => avatarInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-[10px] border border-[#CBD5E1] bg-white text-[12px] font-semibold text-[#111827] hover:bg-[#F8FAFC] disabled:opacity-50 transition-colors"
                    >
                      <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{avatarLoading ? "Memproses..." : avatarUrl ? "Ganti Foto" : "Unggah Foto"}</span>
                    </button>
                    {avatarUrl ? (
                      <button
                        type="button"
                        disabled={avatarLoading}
                        onClick={handleAvatarRemove}
                        className="inline-flex items-center gap-1 min-h-[36px] px-3 rounded-[10px] border border-rose-200 bg-white text-[12px] font-semibold text-[#BE123C] hover:bg-rose-50 disabled:opacity-50 transition-colors"
                      >
                        Hapus Foto
                      </button>
                    ) : null}
                  </div>
                  <p className="text-[11px] text-[#64748B]">
                    JPG, PNG, atau WebP • Maksimal 2 MB
                  </p>
                  {avatarError ? (
                    <p role="alert" className="text-[11.5px] font-medium text-[#BE123C]">
                      {avatarError}
                    </p>
                  ) : null}
                  {avatarSuccess ? (
                    <p className="text-[11.5px] font-medium text-[#047857]">
                      {avatarSuccess}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block space-y-1.5 sm:col-span-2">
                  <span className="text-[12px] font-medium text-[#475569]">
                    Nama Brand
                  </span>
                  <input
                    type="text"
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                    disabled={profileLoading}
                    className={`w-full h-10 rounded-[10px] border border-[#CBD5E1] bg-white px-3.5 text-[13.5px] font-medium text-[#111827] focus:border-[#6D28D9] focus:outline-none ${
                      profileLoading ? "opacity-70 cursor-not-allowed" : ""
                    }`}
                  />
                </label>
                <label className="block space-y-1.5 sm:col-span-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12px] font-medium text-[#475569]">
                      Email
                    </span>
                    {profileEmailVerified !== null ? (
                      <span
                        className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                          profileEmailVerified
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-amber-50 text-amber-800 border border-amber-200"
                        }`}
                      >
                        {profileEmailVerified ? "Terverifikasi" : "Belum Terverifikasi"}
                      </span>
                    ) : null}
                  </div>
                  <input
                    type="email"
                    value={profileEmail}
                    readOnly
                    className="w-full h-10 rounded-[10px] border border-transparent bg-[#F9FAFB] px-3.5 text-[13.5px] text-[#111827]"
                  />
                </label>
              </div>

              {profileFetchError ? (
                <div
                  role="alert"
                  className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-rose-200 bg-rose-50 px-3 py-2.5 text-[12px] text-[#BE123C]"
                >
                  <span className="font-medium">{profileFetchError}</span>
                  <button
                    type="button"
                    onClick={() => setProfileReloadKey((k) => k + 1)}
                    className="font-semibold text-[#5B21B6] hover:underline"
                  >
                    Coba Lagi
                  </button>
                </div>
              ) : null}
              {profileError ? (
                <p role="alert" className="text-[12px] font-medium text-[#BE123C]">
                  {profileError}
                </p>
              ) : null}
              {profileSuccess ? (
                <p className="text-[12px] font-medium text-[#047857]">
                  Profil berhasil diperbarui.
                </p>
              ) : null}

              <button
                type="button"
                onClick={handleUpdateProfile}
                disabled={profileLoading}
                className="min-h-[44px] px-4 rounded-[10px] bg-[#6D28D9] text-[13px] font-semibold text-white hover:bg-[#5B21B6] transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {profileLoading ? "Menyimpan..." : "Simpan Nama"}
              </button>
            </section>

            {/* Ganti Kata Sandi */}
            <section className="rounded-[14px] bg-white border border-[#EAECEF] p-6 space-y-4">
              <div className="pb-3 border-b border-[#F1F3F7]">
                <h2 className="text-[14px] font-semibold text-[#111827]">
                  Ganti Kata Sandi
                </h2>
                <p className="text-[12px] text-[#526075] mt-0.5">
                  Masukkan kata sandi saat ini dan kata sandi baru (minimal 8
                  karakter).
                </p>
              </div>

              <div className="space-y-3">
                <label className="block space-y-1.5">
                  <span className="text-[12px] font-medium text-[#475569]">
                    Kata Sandi Saat Ini
                  </span>
                  {hasPassword === false ? (
                    <p className="text-[11px] text-[#526075]">
                      Boleh dikosongkan jika Anda masuk via Google (belum punya kata sandi lokal).
                    </p>
                  ) : null}
                  <input
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    disabled={pwdLoading}
                    className={`w-full h-10 rounded-[10px] border border-[#CBD5E1] bg-white px-3.5 text-[13px] text-[#111827] focus:border-[#6D28D9] focus:outline-none ${
                      pwdLoading ? "opacity-70 cursor-not-allowed" : ""
                    }`}
                  />
                </label>
                <label className="block space-y-1.5">
                  <span className="text-[12px] font-medium text-[#475569]">
                    Kata Sandi Baru
                  </span>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    disabled={pwdLoading}
                    className={`w-full h-10 rounded-[10px] border border-[#CBD5E1] bg-white px-3.5 text-[13px] text-[#111827] focus:border-[#6D28D9] focus:outline-none ${
                      pwdLoading ? "opacity-70 cursor-not-allowed" : ""
                    }`}
                  />
                </label>
              </div>

              {pwdError ? (
                <p role="alert" className="text-[12px] font-medium text-[#BE123C]">
                  {pwdError}
                </p>
              ) : null}
              {pwdSuccess ? (
                <p className="text-[12px] font-medium text-[#047857]">
                  Kata sandi berhasil diperbarui.
                </p>
              ) : null}

              <button
                type="button"
                onClick={handleChangePassword}
                disabled={pwdLoading}
                className="min-h-[44px] px-4 rounded-[10px] bg-[#6D28D9] text-[13px] font-semibold text-white hover:bg-[#5B21B6] transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {pwdLoading ? "Memproses..." : "Ganti Kata Sandi"}
              </button>
            </section>

            <section className="rounded-[14px] bg-white border border-[#EAECEF] p-6 space-y-4">
              <div className="pb-3 border-b border-[#F1F3F7]">
                <h2 className="text-[14px] font-semibold text-[#111827]">
                  Informasi Kampanye
                </h2>
              <p className="text-[12px] text-[#526075] mt-0.5">
                Identitas publik kampanye yang tampil pada Portal Kreator dan
                ringkasan kontrak.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1.5 sm:col-span-2">
                <span className="text-[12px] font-medium text-[#475569]">
                  Nama Kampanye
                </span>
                <input
                  type="text"
                  value={campaignName}
                  onChange={(e) => setCampaignName(e.target.value)}
                  className="w-full h-10 rounded-[10px] border border-[#CBD5E1] bg-white px-3.5 text-[13.5px] font-medium text-[#111827] focus:border-[#6D28D9] focus:outline-none"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-[12px] font-medium text-[#475569]">
                  Kanal Utama
                </span>
                <input
                  type="text"
                  value={platformScope}
                  onChange={(e) => setPlatformScope(e.target.value)}
                  className="w-full h-10 rounded-[10px] border border-[#CBD5E1] bg-white px-3.5 text-[13px] text-[#111827] focus:border-[#6D28D9] focus:outline-none"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-[12px] font-medium text-[#475569]">
                  Batas Waktu Tayang
                </span>
                <input
                  type="text"
                  value={publishWindow}
                  onChange={(e) => setPublishWindow(e.target.value)}
                  className="w-full h-10 rounded-[10px] border border-[#CBD5E1] bg-white px-3.5 text-[13px] text-[#111827] focus:border-[#6D28D9] focus:outline-none"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-[12px] font-medium text-[#475569]">
                  Total Anggaran Kampanye (Rp)
                </span>
                <input
                  type="number"
                  min={1}
                  step={100000}
                  value={totalBudgetInput}
                  onChange={(e) => setTotalBudgetInput(e.target.value)}
                  placeholder="Contoh: 50000000"
                  className="w-full h-10 rounded-[10px] border border-[#CBD5E1] bg-white px-3.5 text-[13px] text-[#111827] tabular-nums focus:border-[#6D28D9] focus:outline-none"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-[12px] font-medium text-[#475569]">
                  Masa Hak Pakai Konten (Hari)
                </span>
                <input
                  type="number"
                  min={0}
                  max={365}
                  value={usageRightsDaysInput}
                  onChange={(e) => setUsageRightsDaysInput(e.target.value)}
                  placeholder="30"
                  className="w-full h-10 rounded-[10px] border border-[#CBD5E1] bg-white px-3.5 text-[13px] text-[#111827] tabular-nums focus:border-[#6D28D9] focus:outline-none"
                />
              </label>

              <label className="block space-y-1.5 sm:col-span-2">
                <span className="text-[12px] font-medium text-[#475569]">
                  Deliverables (pisahkan dengan koma)
                </span>
                <input
                  type="text"
                  value={deliverablesInput}
                  onChange={(e) => setDeliverablesInput(e.target.value)}
                  placeholder="Contoh: 1 Reels, 2 Story"
                  className="w-full h-10 rounded-[10px] border border-[#CBD5E1] bg-white px-3.5 text-[13px] text-[#111827] focus:border-[#6D28D9] focus:outline-none"
                />
              </label>
            </div>
          </section>

          <section className="rounded-[14px] bg-white border border-[#EAECEF] p-6 space-y-5">
            <div className="pb-3 border-b border-[#F1F3F7]">
              <h2 className="text-[14px] font-semibold text-[#111827]">
                Notifikasi & Otomatisasi Persetujuan
              </h2>
            </div>

            <div className="divide-y divide-[#F1F3F7]">
              {[
                {
                  id: "notify-hitl",
                  title: "Notifikasi Antrean Persetujuan",
                  desc: "Kirim peringatan instan saat @kreator menyetujui penawaran dan menunggu persetujuan manual.",
                  checked: notifyHitl,
                  toggle: () => setNotifyHitl((v) => !v),
                },
                {
                  id: "notify-esc",
                  title: "Peringatan Eskalasi Tarif",
                  desc: "Beri tahu Brand Manager ketika penawaran melewati batas CPE dan status berpindah ke Eskalasi (perlu peninjauan manual).",
                  checked: notifyEscalation,
                  toggle: () => setNotifyEscalation((v) => !v),
                },
                {
                  id: "auto-pdf",
                  title: "Siapkan Draf Sertifikat Audit Otomatis",
                  desc: "Tandai preferensi penyiapan draf kontrak otomatis saat status mencapai Menunggu Persetujuan (PDF kontrak final dapat diunduh setelah deal disetujui).",
                  checked: autoPdfDraft,
                  toggle: () => setAutoPdfDraft((v) => !v),
                },
              ].map((item) => (
                <div
                  key={item.id}
                  className="flex items-start justify-between gap-4 py-4 first:pt-0 last:pb-0"
                >
                  <div>
                    <p className="text-[13.5px] font-semibold text-[#111827]">
                      {item.title}
                    </p>
                    <p className="text-[12.5px] text-[#526075] mt-0.5 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                  <ToggleSwitch
                    checked={item.checked}
                    onChange={item.toggle}
                    aria-label={item.title}
                  />
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-[#F1F3F7]">
              {saved ? (
                <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#047857]">
                  <Check className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                  Preferensi disimpan
                </span>
              ) : null}
              {saveError ? (
                <span
                  role="alert"
                  className="text-[12.5px] font-medium text-[#BE123C]"
                >
                  {saveError}
                </span>
              ) : null}
              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="min-h-[44px] rounded-[10px] bg-[#6D28D9] px-4 text-[13px] font-semibold text-white hover:bg-[#5B21B6] transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {saving ? "Menyimpan..." : "Simpan Pengaturan"}
              </button>
            </div>
          </section>

          {/* Zona Berbahaya - Hapus Kampanye */}
          <section className="rounded-[14px] bg-white border border-rose-200 p-6 space-y-4">
            <div className="pb-3 border-b border-rose-100">
              <h2 className="text-[14px] font-semibold text-[#BE123C] flex items-center gap-2">
                <AlertTriangle size={16} strokeWidth={2} aria-hidden="true" />
                <span>Zona Berbahaya</span>
              </h2>
              <p className="text-[12px] text-[#526075] mt-0.5">
                Tindakan di bawah ini bersifat permanen dan tidak dapat dibatalkan.
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <p className="text-[13px] font-semibold text-[#111827]">
                  Hapus Kampanye Ini
                </p>
                <p className="text-[12.5px] text-[#526075] mt-1 leading-relaxed">
                  Menghapus kampanye akan menghapus seluruh data negosiasi, kreator yang diundang, 
                  kontrak PDF, riwayat audit, dan konfigurasi agen AI secara permanen. 
                  Data yang sudah dihapus tidak dapat dipulihkan.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setDeleteError("");
                  setDeleteModalOpen(true);
                }}
                disabled={deleting}
                className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-[10px] border-2 border-rose-300 bg-white text-[13px] font-semibold text-[#BE123C] hover:bg-rose-50 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <Trash2 size={15} strokeWidth={2} aria-hidden="true" />
                <span>Hapus Kampanye</span>
              </button>
            </div>
          </section>
        </div>

        <aside className="lg:col-span-5 rounded-[14px] bg-white border border-[#EAECEF] p-6 space-y-4">
          <div className="pb-3 border-b border-[#F1F3F7]">
            <h2 className="text-[14px] font-semibold text-[#111827]">
              Catatan Peran Tim Internal
            </h2>
            <p className="text-[12px] text-[#526075] mt-0.5">
              Catat pembagian peran dan tanggung jawab internal untuk kampanye ini (tidak mengirim undangan akun login eksternal).
            </p>
          </div>

          <ul className="divide-y divide-[#F1F3F7]">
            {loadingTeam ? (
              <li className="py-3.5 text-[12.5px] text-[#526075]">
                Memuat daftar tim...
              </li>
            ) : teamError ? (
              <li
                role="alert"
                className="py-3.5 text-[12.5px] text-[#BE123C] space-y-2"
              >
                <p>{teamError}</p>
                <button
                  type="button"
                  onClick={() => setTeamReloadKey((key) => key + 1)}
                  className="inline-flex items-center min-h-[44px] font-semibold text-[#5B21B6] hover:underline"
                >
                  Coba Lagi
                </button>
              </li>
            ) : teamMembers.length === 0 ? (
              <li className="py-3.5 text-[12.5px] text-[#526075]">
                Belum ada anggota tim untuk kampanye ini.
              </li>
            ) : (
              teamMembers.map((member) => (
                <li
                  key={member.id}
                  className="py-3.5 first:pt-0 last:pb-0 flex items-start justify-between gap-3"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="w-8 h-8 rounded-full bg-[#F5F3FF] text-[#5B21B6] text-[12px] font-semibold flex items-center justify-center shrink-0">
                      {member.initials}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold text-[#111827]">
                        {member.roleTitle}
                      </p>
                      <p className="text-[12px] text-[#526075] mt-0.5 leading-relaxed">
                        {member.scope}
                      </p>
                    </div>
                  </div>
                  <span className="text-[11.5px] font-semibold text-[#5B21B6] shrink-0">
                    {member.access}
                  </span>
                </li>
              ))
            )}
          </ul>

          <div className="pt-3 border-t border-[#F1F3F7] flex items-start gap-2 text-[12px] text-[#475569]">
            <ShieldCheck className="w-4 h-4 text-[#047857] shrink-0 mt-0.5" strokeWidth={1.75} aria-hidden="true" />
            <span>
              Hanya peran Pemilik yang dapat mengubah batas anggaran rahasia dan
              menyetujui kontrak final.
            </span>
          </div>
        </aside>
      </div>

      <DeleteCampaignModal
        open={deleteModalOpen}
        onClose={() => {
          setDeleteModalOpen(false);
          setDeleteError("");
        }}
        campaignName={campaignName}
        onConfirm={handleDeleteCampaign}
        deleting={deleting}
        error={deleteError}
      />
    </div>
  );
}
