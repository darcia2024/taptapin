"use client";

import { AlertCircle, LogIn, Loader2, Lock, Mail } from "lucide-react";
import { useId, useState, type FormEvent } from "react";
import { cn } from "@/lib/utils";

type OwnerLoginFormProps = {
  /** Halaman yang dituju setelah berhasil masuk. */
  nextPath: string;
};

export function OwnerLoginForm({ nextPath }: OwnerLoginFormProps) {
  const emailFieldId = useId();
  const passwordFieldId = useId();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    if (!email.trim() || !password) {
      setError("Email dan kata sandi wajib diisi.");
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const response = await fetch("/api/auth/sign-in/email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });

      if (!response.ok) {
        setError("Email atau kata sandi salah. Coba periksa lagi.");
        setIsSubmitting(false);
        return;
      }

      // Sengaja tidak melepas status "memeriksa" di jalur sukses — halaman
      // langsung berpindah, jadi tombol tetap terkunci sampai itu terjadi.

      // Navigasi penuh, bukan router.replace: tujuan bisa berupa halaman yang
      // hanya melakukan redirect di server (mis. /lanjut yang memilah peran),
      // dan navigasi klien tidak menuntaskan redirect semacam itu.
      window.location.assign(nextPath);
    } catch {
      setError("Tidak bisa menghubungi server. Periksa koneksi lalu coba lagi.");
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <div className="space-y-2">
        <label
          htmlFor={emailFieldId}
          className="flex items-center gap-2 text-sm font-semibold text-foreground"
        >
          <Mail className="size-4 text-muted-foreground" aria-hidden="true" />
          Email
        </label>
        <input
          id={emailFieldId}
          type="email"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            setError(null);
          }}
          placeholder="nama@usaha.id"
          autoComplete="email"
          className="md3-field w-full px-4 text-sm outline-none"
        />
      </div>

      <div className="space-y-2">
        <label
          htmlFor={passwordFieldId}
          className="flex items-center gap-2 text-sm font-semibold text-foreground"
        >
          <Lock className="size-4 text-muted-foreground" aria-hidden="true" />
          Kata sandi
        </label>
        <input
          id={passwordFieldId}
          type="password"
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            setError(null);
          }}
          placeholder="••••••••"
          autoComplete="current-password"
          className="md3-field w-full px-4 text-sm outline-none"
        />
      </div>

      {error ? (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-[20px] bg-[var(--md-sys-color-error-container)] p-4 text-sm text-[var(--md-sys-color-on-error-container)]"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>{error}</p>
        </div>
      ) : null}

      <button
        type="submit"
        disabled={isSubmitting}
        className={cn("md3-button-filled w-full", isSubmitting && "opacity-70")}
      >
        {isSubmitting ? (
          <>
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            Memeriksa
          </>
        ) : (
          <>
            <LogIn className="size-4" aria-hidden="true" />
            Masuk
          </>
        )}
      </button>
    </form>
  );
}
