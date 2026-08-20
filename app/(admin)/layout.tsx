import type { ReactNode } from "react";
import { AdminNavBar, AdminNavRail, AdminNavSpacer } from "@/components/admin/admin-nav";

/**
 * Shell yang sama untuk semua halaman admin (dashboard, buat kartu, pemilik
 * usaha). Rail/bilah navigasi dirender di sini, sekali, supaya tidak lagi
 * hilang-muncul tiap pindah halaman -- sebelumnya tiap page.tsx merender
 * ulang navigasinya sendiri-sendiri, dan dua dari tiga halaman bahkan tidak
 * menyertakan rail desktopnya sama sekali.
 */
export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen md3-surface">
      <AdminNavRail />

      <div className="flex min-w-0 flex-1 flex-col">
        {children}
        <AdminNavSpacer />
      </div>

      <AdminNavBar />
    </div>
  );
}
