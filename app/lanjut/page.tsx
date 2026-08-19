import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/admin-authorization";
import { getOwnerSession } from "@/lib/owner-authorization";

export const dynamic = "force-dynamic";

/**
 * Penentu tujuan setelah masuk. Peran baru bisa dibaca setelah sesi ada, jadi
 * pengarahan admin/pemilik dilakukan di sini — bukan saat form login dirender.
 */
export default async function AfterLoginPage() {
  const session = await getOwnerSession();

  if (!session) {
    redirect("/masuk");
  }

  const admin = await getAdminSession();

  redirect(admin ? "/" : "/dashboard-pemilik-usaha");
}
