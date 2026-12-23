import type { Metadata } from "next";
import { KreatorPortalClient } from "@/components/kreator/KreatorPortalClient";

export const metadata: Metadata = {
  title: "Portal Kreator | Limetra",
  description:
    "Ruang negosiasi kampanye tanpa login dengan rincian penawaran dan metrik publik kreator.",
};

export default async function KreatorNegotiatePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return <KreatorPortalClient token={token} />;
}
