import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { OwnerDashboardPage } from "@/components/dashboard/owner-dashboard-page";
import { getOwnerDashboardData } from "@/lib/owner-dashboard";
import { getOwnerSession } from "@/lib/owner-authorization";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Dashboard Pemilik Usaha | Go Review",
  description: "Statistik tap dan scan kartu Go Review milik usaha kamu.",
};

export default async function OwnerDashboardRoute() {
  const session = await getOwnerSession();

  if (!session) {
    redirect("/masuk?next=" + encodeURIComponent("/dashboard-pemilik-usaha"));
  }

  const dashboard = await getOwnerDashboardData(session.user.id);

  return (
    <OwnerDashboardPage
      owner={{ name: session.user.name, email: session.user.email }}
      dashboard={dashboard}
    />
  );
}
