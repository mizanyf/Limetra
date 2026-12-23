import { redirect } from "next/navigation";

export default async function BrandAuditLogRedirectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  redirect(`/dashboard/campaigns/${id}/audit`);
}
