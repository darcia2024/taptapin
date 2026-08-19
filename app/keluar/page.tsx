import type { Metadata } from "next";
import { LogOut } from "lucide-react";
import { OwnerLogoutTrigger } from "@/components/auth/owner-logout-trigger";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Keluar | Go Review",
  robots: { index: false, follow: false },
};

export default function OwnerLogoutPage() {
  return (
    <main className="flex min-h-screen items-center justify-center md3-surface px-4 py-10">
      <div className="md3-card-high flex w-full max-w-sm flex-col items-center gap-4 p-8 text-center">
        <span className="flex size-14 items-center justify-center rounded-full bg-[var(--md-sys-color-surface-container-highest)] text-[var(--md-sys-color-on-surface-variant)]">
          <LogOut className="size-7" aria-hidden="true" />
        </span>
        <h1 className="text-xl font-semibold text-foreground">Keluar dari akun</h1>
        <OwnerLogoutTrigger />
      </div>
    </main>
  );
}
