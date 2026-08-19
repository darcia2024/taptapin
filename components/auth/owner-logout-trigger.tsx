"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

export function OwnerLogoutTrigger() {
  const router = useRouter();
  const hasRun = useRef(false);
  const [message, setMessage] = useState("Sedang mengeluarkan akun…");

  useEffect(() => {
    if (hasRun.current) {
      return;
    }

    hasRun.current = true;

    async function signOut() {
      try {
        await fetch("/api/auth/sign-out", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: "{}",
        });
        setMessage("Berhasil keluar. Mengarahkan ke halaman masuk…");
      } catch {
        setMessage("Gagal keluar. Mengarahkan ke halaman masuk…");
      }

      router.replace("/masuk");
      router.refresh();
    }

    void signOut();
  }, [router]);

  return (
    <p aria-live="polite" className="text-sm text-muted-foreground">
      {message}
    </p>
  );
}
