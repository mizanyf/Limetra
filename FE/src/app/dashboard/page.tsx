"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function DashboardRedirectPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [noCampaigns, setNoCampaigns] = useState(false);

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
          // No campaigns yet - show empty state
          setNoCampaigns(true);
          setLoading(false);
        }
      } catch {
        router.push("/masuk");
      }
    }
    redirectToFirstCampaign();
  }, [router]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-slate-600">Memuat kampanye...</p>
      </div>
    );
  }

  if (noCampaigns) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center max-w-md px-6">
          <h1 className="text-2xl font-bold text-gray-900 mb-3">Belum Ada Kampanye</h1>
          <p className="text-gray-600 mb-6">
            Buat kampanye pertama Anda untuk mulai bernegosiasi dengan kreator.
          </p>
          <a
            href="/dashboard/campaigns/new"
            className="inline-block px-6 py-3 bg-violet-600 text-white font-medium rounded-lg hover:bg-violet-700"
          >
            Buat Kampanye
          </a>
        </div>
      </div>
    );
  }

  return null;
}
