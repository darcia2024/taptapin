import type { Metadata } from "next";
import { ArrowLeft, ShieldCheck, UserRound } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ChangePasswordForm } from "@/components/auth/change-password-form";
import { getAdminSession } from "@/lib/admin-authorization";
import { getOwnerSession } from "@/lib/owner-authorization";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Akun Saya | Go Review",
  description: "Kelola kata sandi akun Go Review.",
};

export default async function AccountPage() {
  const session = await getOwnerSession();

  if (!session) {
    redirect("/masuk?next=" + encodeURIComponent("/akun"));
  }

  const admin = await getAdminSession();
  const backHref = admin ? "/" : "/dashboard-pemilik-usaha";

  return (
    <main className="min-h-screen md3-surface px-4 py-5 md:px-8">
      <div className="mx-auto max-w-2xl space-y-6">
        <header className="md3-card-high p-6">
          <Link href={backHref} className="md3-button-tonal">
            <ArrowLeft className="size-4" aria-hidden="true" />
            Kembali ke dashboard
          </Link>

          <div className="mt-4 flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-2xl bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]">
              <UserRound className="size-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[var(--md-sys-color-primary)]">
                {session.user.name}
              </p>
              <p className="break-all text-sm text-muted-foreground">
                {session.user.email}
                {admin ? " · " + admin.role : ""}
              </p>
            </div>
          </div>

          <h1 className="mt-4 text-3xl font-semibold leading-tight text-foreground md:text-4xl">
            Akun saya
          </h1>
        </header>

        <section className="md3-card-high p-5 md:p-8">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-foreground">
            <ShieldCheck
              className="size-4 text-[var(--md-sys-color-primary)]"
              aria-hidden="true"
            />
            Ganti kata sandi
          </h2>
          <p className="mt-1 max-w-xl text-sm text-muted-foreground">
            Kalau kata sandimu dibuatkan oleh Admin Go Review, sebaiknya diganti sekarang
            supaya hanya kamu yang tahu.
          </p>

          <div className="mt-5">
            <ChangePasswordForm />
          </div>
        </section>
      </div>
    </main>
  );
}
