import type { ReactNode } from "react";
import { BrandShellLayout } from "@/components/brand/BrandShellLayout";

export default async function BrandCampaignLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <BrandShellLayout campaignId={id}>{children}</BrandShellLayout>;
}
