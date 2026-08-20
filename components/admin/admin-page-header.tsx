import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { QrCode } from "lucide-react";
import type { AdminIdentity } from "@/lib/admin-authorization";

type AdminPageHeaderProps = {
  icon: LucideIcon;
  eyebrow: string;
  title: string;
  description?: string;
  admin: Pick<AdminIdentity, "email" | "role">;
};

/**
 * Bar atas yang sama untuk semua halaman admin. Sengaja tidak ada kotak
 * pencarian/lonceng notifikasi seperti versi lama — dua elemen itu belum
 * pernah benar-benar tersambung ke apa pun (tidak ada onChange/onClick),
 * jadi dihapus daripada dibiarkan terlihat interaktif padahal tidak berfungsi.
 */
export function AdminPageHeader({
  icon: Icon,
  eyebrow,
  title,
  description,
  admin,
}: AdminPageHeaderProps) {
  return (
    <header className="sticky top-0 z-10 bg-[var(--md-sys-color-surface)]/92 px-4 py-4 backdrop-blur md:px-8">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <div className="hidden size-10 items-center justify-center rounded-2xl bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)] md:flex">
              <Icon className="size-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[var(--md-sys-color-primary)]">TapTapin</p>
              <p className="text-sm text-muted-foreground">{eyebrow}</p>
            </div>
          </div>
          <h1 className="mt-4 text-3xl font-semibold leading-tight text-foreground md:text-4xl">
            {title}
          </h1>
          {description ? (
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{description}</p>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          <span className="hidden text-sm text-muted-foreground lg:inline">
            {admin.email} · {admin.role}
          </span>
          <Link href="/akun" className="md3-button-tonal hidden md:inline-flex">
            Akun saya
          </Link>
          <Link href="/keluar" className="md3-button-tonal hidden md:inline-flex">
            Keluar
          </Link>
          <Link href="/aktivasi" className="md3-button-filled">
            <QrCode className="size-4" aria-hidden="true" />
            Aktivasi kartu
          </Link>
        </div>
      </div>
    </header>
  );
}
