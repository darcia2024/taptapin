"use client";

import { CreditCard, LayoutDashboard, LogOut, QrCode, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

/**
 * Navigasi admin dalam dua bentuk:
 * - Rail vertikal di layar lebar (>= lg)
 * - Bilah bawah di layar kecil, karena rail-nya tersembunyi di sana
 *
 * Keduanya memakai daftar tujuan yang sama supaya tidak pernah beda isi.
 */

const destinations = [
  { label: "Dashboard", icon: LayoutDashboard, href: "/" },
  { label: "Buat kartu", icon: CreditCard, href: "/kartu-baru" },
  { label: "Aktivasi", icon: QrCode, href: "/aktivasi" },
  { label: "Pemilik", icon: Users, href: "/pemilik" },
  { label: "Keluar", icon: LogOut, href: "/keluar" },
];

function isActive(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

export function AdminNavRail() {
  const pathname = usePathname();

  return (
    <aside className="hidden w-24 shrink-0 px-3 py-5 lg:block">
      <div className="flex items-center gap-3 px-2">
        <div className="flex size-14 items-center justify-center rounded-[20px] bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] shadow-[var(--md-sys-elevation-1)]">
          <QrCode className="size-5" aria-hidden="true" />
        </div>
      </div>

      <nav className="mt-8 space-y-3" aria-label="Navigasi admin samping">
        {destinations.map((item) => {
          const active = isActive(pathname, item.href);

          return (
            <Link
              key={item.label}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "md3-state-layer flex w-full flex-col items-center gap-1 rounded-[24px] px-2 py-2 text-center text-[11px] font-medium text-muted-foreground",
                active &&
                  "bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)]",
              )}
            >
              <item.icon className="size-5" aria-hidden="true" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}

export function AdminNavBar() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navigasi admin bawah"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-low)] pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <ul className="mx-auto flex max-w-lg items-stretch justify-between px-1">
        {destinations.map((item) => {
          const active = isActive(pathname, item.href);

          return (
            <li key={item.label} className="min-w-0 flex-1">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className="flex flex-col items-center gap-1 px-1 py-2 text-center"
              >
                <span
                  className={cn(
                    "flex h-8 w-full max-w-[64px] items-center justify-center rounded-full transition-colors",
                    active
                      ? "bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)]"
                      : "text-[var(--md-sys-color-on-surface-variant)]",
                  )}
                >
                  <item.icon className="size-5" aria-hidden="true" />
                </span>
                <span
                  className={cn(
                    "block w-full truncate text-[11px] font-medium",
                    active
                      ? "text-[var(--md-sys-color-on-surface)]"
                      : "text-muted-foreground",
                  )}
                >
                  {item.label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Ruang kosong supaya konten terakhir tidak tertutup bilah bawah. */
export function AdminNavSpacer() {
  return <div aria-hidden="true" className="h-24 lg:hidden" />;
}
