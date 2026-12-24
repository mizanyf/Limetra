"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function DashboardRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    async function redirectToFirstCampaign() {
      try {
        const res = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000"}/api/campaigns`,
          { credentials: "include" }
        );
        if (!res.ok) {
          router.push("/masuk");
          return;
        }
        const data = await res.json();
        if (data.campaigns?.[0]?.id) {
          router.push(`/dashboard/campaigns/${data.campaigns[0].id}`);
        } else {
          // ponytail: no campaigns yet, stay on dashboard (will show empty state)
          router.push("/dashboard/campaigns/demo");
        }
      } catch {
        router.push("/masuk");
      }
    }
    redirectToFirstCampaign();
  }, [router]);

  return (
    <div className="min-h-screen flex items-center justify-center">
      <p className="text-slate-600">Memuat kampanye...</p>
    </div>
  );
}
