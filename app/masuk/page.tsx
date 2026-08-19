import type { Metadata } from "next";
import { QrCode } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { OwnerLoginForm } from "@/components/auth/owner-login-form";
import { getOwnerSession } from "@/lib/owner-authorization";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Masuk | Go Review",
  description: "Masuk sebagai admin Go Review atau pemilik usaha.",
};

type PageProps = {
  searchParams: Promise<{ next?: string }>;
};

/** Hanya izinkan tujuan internal, supaya `?next=` tidak bisa dipakai mengarahkan ke situs lain. */
function safeNextPath(value: string | undefined, fallback: string): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) {
    return fallback;
  }

  return value;
}

export default async function OwnerLoginPage({ searchParams }: PageProps) {
  const { next } = await searchParams;

  // Tanpa ?next=, tujuan ditentukan /lanjut setelah peran akun terbaca.
  const nextPath = safeNextPath(next, "/lanjut");

  if (await getOwnerSession()) {
    redirect(nextPath);
  }

  return (
    <main className="flex min-h-screen items-center justify-center md3-surface px-4 py-10">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="flex size-14 items-center justify-center rounded-[20px] bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)]">
            <QrCode className="size-6" aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm font-semibold text-[var(--md-sys-color-primary)]">Go Review</p>
            <h1 className="mt-1 text-2xl font-semibold text-foreground">Masuk ke Go Review</h1>
          </div>
          <p className="max-w-sm text-sm text-muted-foreground">
            Satu pintu masuk untuk admin Go Review dan pemilik usaha. Tujuan setelah masuk
            menyesuaikan peran akunmu.
          </p>
        </div>

        <div className="md3-card-high p-6 sm:p-8">
          <OwnerLoginForm nextPath={nextPath} />
        </div>

        <p className="text-center text-sm text-muted-foreground">
          Belum punya kartu Go Review?{" "}
          <Link
            href="/aktivasi"
            className="font-medium text-[var(--md-sys-color-primary)] underline underline-offset-2"
          >
            Aktivasi kartu
          </Link>
        </p>
      </div>
    </main>
  );
}
