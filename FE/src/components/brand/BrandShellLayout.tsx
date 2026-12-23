"use client";

import type { ReactNode } from "react";
import {
  Activity,
  FileText,
  LayoutGrid,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  UserCheck,
} from "lucide-react";
import {
  WorkspaceShell,
  type SidebarNavGroup,
} from "@/components/portal/WorkspaceShell";
import { BrandPortalProvider, useBrandPortal } from "./BrandPortalContext";

function BrandShellInner({ children }: { children: ReactNode }) {
  const {
    campaignId,
    searchQuery,
    setSearchQuery,
    pendingHitlCount,
    manualTakeoverActive,
  } = useBrandPortal();

  const base = `/dashboard/campaigns/${campaignId}`;

  const navGroups: SidebarNavGroup[] = [
    {
      label: "WORKSPACE",
      items: [
        {
          label: "Kampanye",
          href: base,
          exact: true,
          icon: <LayoutGrid size={17} strokeWidth={1.5} aria-hidden="true" />,
        },
        {
          label: "Antrean Persetujuan",
          href: `${base}/hitl`,
          badgeText: String(pendingHitlCount).padStart(2, "0"),
          badgeTone: "violet",
          icon: <ShieldCheck size={17} strokeWidth={1.5} aria-hidden="true" />,
        },
        {
          label: "Aturan Negosiasi AI",
          href: `${base}/agent-brain`,
          icon: <SlidersHorizontal size={17} strokeWidth={1.5} aria-hidden="true" />,
        },
      ],
    },
    {
      label: "DOKUMEN & AUDIT",
      items: [
        {
          label: "Kontrak PDF",
          href: `${base}/contracts`,
          icon: <FileText size={17} strokeWidth={1.5} aria-hidden="true" />,
        },
        {
          label: "Audit Log",
          href: `${base}/audit`,
          icon: <Activity size={17} strokeWidth={1.5} aria-hidden="true" />,
        },
      ],
    },
    {
      label: "KONTROL",
      items: [
        {
          label: "Ambil Alih Chat",
          href: `${base}/takeover`,
          icon: <UserCheck size={17} strokeWidth={1.5} aria-hidden="true" />,
        },
        {
          label: "Pengaturan",
          href: `${base}/settings`,
          icon: <Settings size={17} strokeWidth={1.5} aria-hidden="true" />,
        },
      ],
    },
  ];

  return (
    <WorkspaceShell
      switcherLabel="Kampanye Aktif"
      navGroups={navGroups}
      profileInitials="BM"
      profileName="Brand Manager"
      profileRole="Pemilik Kampanye"
      roleLabel="Portal Brand"
      topbarStatusText={
        manualTakeoverActive ? "Chat Diambil Alih" : "Batas Anggaran Aktif"
      }
      topbarStatusTone={manualTakeoverActive ? "amber" : "emerald"}
      searchPlaceholder="Cari @kreator atau status..."
      searchValue={searchQuery}
      onSearchChange={setSearchQuery}
      helpTitle="Panduan Portal Brand"
      helpDescription="Batas anggaran rahasia disimpan aman di server dan tidak pernah dibagikan ke AI maupun kreator. Setiap kesepakatan baru bisa resmi disetujui setelah Anda meninjau dan mengeklik Setujui."
    >
      {children}
    </WorkspaceShell>
  );
}

export function BrandShellLayout({
  campaignId,
  children,
}: {
  campaignId: string;
  children: ReactNode;
}) {
  return (
    <BrandPortalProvider campaignId={campaignId}>
      <BrandShellInner>{children}</BrandShellInner>
    </BrandPortalProvider>
  );
}
