"use client";

import { AlertCircle, Check, KeyRound, Loader2, Lock } from "lucide-react";
import { useId, useState, type FormEvent } from "react";
import { MIN_PASSWORD_LENGTH } from "@/lib/auth-config";
import { cn } from "@/lib/utils";

export function ChangePasswordForm() {
  const currentFieldId = useId();
  const newFieldId = useId();
  const confirmFieldId = useId();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDone, setIsDone] = useState(false);

  function reset() {
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    setIsDone(false);

    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      setError("Kata sandi baru minimal " + MIN_PASSWORD_LENGTH + " karakter.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Konfirmasi kata sandi belum sama.");
      return;
    }

    if (newPassword === currentPassword) {
      setError("Kata sandi baru harus berbeda dari yang lama.");
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const response = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword,
          newPassword,
          // Sesi di perangkat lain diputus, supaya sandi lama benar-benar mati.
          revokeOtherSessions: true,
        }),
      });

      if (!response.ok) {
        // Better Auth menjawab 400 dengan code INVALID_PASSWORD saat sandi lama salah.
        const payload = (await response.json().catch(() => null)) as {
          code?: string;
        } | null;

        setError(
          payload?.code === "INVALID_PASSWORD"
            ? "Kata sandi saat ini salah."
            : "Gagal mengganti kata sandi. Coba lagi.",
        );
        return;
      }

      setIsDone(true);
      reset();
    } catch {
      setError("Tidak bisa menghubungi server. Periksa koneksi lalu coba lagi.");
    } finally {
      setIsSubmitting(false);
    }
  }

  const fields = [
    {
      id: currentFieldId,
      label: "Kata sandi saat ini",
      value: currentPassword,
      setValue: setCurrentPassword,
      autoComplete: "current-password",
    },
    {
      id: newFieldId,
      label: "Kata sandi baru",
      value: newPassword,
      setValue: setNewPassword,
      autoComplete: "new-password",
    },
    {
      id: confirmFieldId,
      label: "Ulangi kata sandi baru",
      value: confirmPassword,
      setValue: setConfirmPassword,
      autoComplete: "new-password",
    },
  ];

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {fields.map((field) => (
        <div key={field.id} className="space-y-2">
          <label
            htmlFor={field.id}
            className="flex items-center gap-2 text-sm font-semibold text-foreground"
          >
            <Lock className="size-4 text-muted-foreground" aria-hidden="true" />
            {field.label}
          </label>
          <input
            id={field.id}
            type="password"
            value={field.value}
            onChange={(event) => {
              field.setValue(event.target.value);
              setError(null);
              setIsDone(false);
            }}
            autoComplete={field.autoComplete}
            className="md3-field w-full px-4 text-sm outline-none"
          />
        </div>
      ))}

      <p className="text-xs text-muted-foreground">
        Minimal {MIN_PASSWORD_LENGTH} karakter. Setelah diganti, sesi di perangkat lain akan
        diputus.
      </p>

      {error ? (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-[20px] bg-[var(--md-sys-color-error-container)] p-4 text-sm text-[var(--md-sys-color-on-error-container)]"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>{error}</p>
        </div>
      ) : null}

      {isDone ? (
        <div
          role="status"
          className="flex items-start gap-3 rounded-[20px] bg-[var(--md-sys-color-secondary-container)] p-4 text-sm text-[var(--md-sys-color-on-secondary-container)]"
        >
          <Check className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>Kata sandi berhasil diganti. Pakai yang baru saat masuk berikutnya.</p>
        </div>
      ) : null}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isSubmitting}
          className={cn("md3-button-filled w-full sm:w-auto", isSubmitting && "opacity-70")}
        >
          {isSubmitting ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              Menyimpan
            </>
          ) : (
            <>
              <KeyRound className="size-4" aria-hidden="true" />
              Ganti kata sandi
            </>
          )}
        </button>
      </div>
    </form>
  );
}
