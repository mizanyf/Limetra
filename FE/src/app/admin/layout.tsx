import type { ReactNode } from "react";
import { AdminShellLayout } from "@/components/admin/AdminShellLayout";

export default function AdminRootLayout({ children }: { children: ReactNode }) {
  return <AdminShellLayout>{children}</AdminShellLayout>;
}
