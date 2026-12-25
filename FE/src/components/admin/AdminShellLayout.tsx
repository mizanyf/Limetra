"use client";

import type { ReactNode } from "react";
import {
  Activity,
  ClipboardList,
  FlaskConical,
  Power,
  Settings,
  Users,
} from "lucide-react";
import {
  WorkspaceShell,
  type SidebarNavGroup,
} from "@/components/portal/WorkspaceShell";
import { AdminPortalProvider, useAdminPortal } from "./AdminPortalContext";

function AdminShellInner({ children }: { children: ReactNode }) {
  const { searchQuery, setSearchQuery, globalKillSwitchOn } = useAdminPortal();

  const navGroups: SidebarNavGroup[] = [
    {
      label: "OPERASI AI",
      items: [
        {
          label: "AI Ops",
          href: "/admin",
          exact: true,
          icon: <Activity size={17} strokeWidth={1.5} aria-hidden="true" />,
        },
        {
          label: "Kill-Switch",
          href: "/admin/kill-switch",
          badgeText: globalKillSwitchOn ? "ON" : "OFF",
          badgeTone: globalKillSwitchOn ? "rose" : "emerald",
          icon: <Power size={17} strokeWidth={1.5} aria-hidden="true" />,
        },
        {
          label: "Sandbox",
          href: "/admin/sandbox",
          icon: <FlaskConical size={17} strokeWidth={1.5} aria-hidden="true" />,
        },
      ],
    },
    {
      label: "DATA & KEPATUHAN",
      items: [
        {
          label: "Audit Logs",
          href: "/admin/audit-logs",
          icon: <ClipboardList size={17} strokeWidth={1.5} aria-hidden="true" />,
        },
        {
          label: "Master KOL",
          href: "/admin/master-kol",
          icon: <Users size={17} strokeWidth={1.5} aria-hidden="true" />,
        },
      ],
    },
    {
      label: "SISTEM",
      items: [
        {
          label: "Konfigurasi Engine",
          href: "/admin/settings",
          icon: <Settings size={17} strokeWidth={1.5} aria-hidden="true" />,
        },
      ],
    },
  ];

  return (
    <WorkspaceShell
      logoHref="/admin"
      logoLabel="Kembali ke Konsol Admin"
      switcherLabel={
        globalKillSwitchOn ? "AI Ops (Dijeda Global)" : "AI Ops Production"
      }
      switcherDot={globalKillSwitchOn ? "rose" : "emerald"}
      navGroups={navGroups}
      profileInitials="SA"
      profileName="Super Admin"
      profileRole="System Operator"
      roleLabel="Super Admin"
      topbarStatusText={
        globalKillSwitchOn ? "Kill-Switch Global Aktif" : "Engine Normal"
      }
      showAlertBadge={globalKillSwitchOn}
      searchPlaceholder="Cari event, KOL, atau sesi..."
      searchValue={searchQuery}
      onSearchChange={setSearchQuery}
      helpTitle="Konsol Operasi Super Admin"
      helpDescription="Super Admin mengawasi latensi guardrail, mengaktifkan Kill-Switch darurat lintas kampanye, mengaudit log lintas tenant, mengkalibrasi Master KOL publik, dan menguji skenario di Sandbox."
    >
      {children}
    </WorkspaceShell>
  );
}

export function AdminShellLayout({ children }: { children: ReactNode }) {
  return (
    <AdminPortalProvider>
      <AdminShellInner>{children}</AdminShellInner>
    </AdminPortalProvider>
  );
}
