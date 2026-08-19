"use client";

import {
  AlertCircle,
  Check,
  Copy,
  CreditCard,
  KeyRound,
  Loader2,
  RotateCcw,
  UserPlus,
  Users,
} from "lucide-react";
import { useId, useState } from "react";
import { cn } from "@/lib/utils";

type OwnerAccount = {
  userId: string;
  name: string;
  email: string;
  cardCount: number;
  activeCardCount: number;
  createdAt: string;
};

type CreateResponse =
  | { ok: true; owner: OwnerAccount; temporaryPassword: string }
  | { ok: false; message: string };

type ResetResponse =
  | { ok: true; email: string; name: string; temporaryPassword: string }
  | { ok: false; message: string };

type OwnerAccountManagerProps = {
  initialOwners: OwnerAccount[];
};

export function OwnerAccountManager({ initialOwners }: OwnerAccountManagerProps) {
  const nameFieldId = useId();
  const emailFieldId = useId();

  const [owners, setOwners] = useState(initialOwners);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<{
    name: string;
    email: string;
    password: string;
    judul: string;
  } | null>(null);
  const [isCopied, setIsCopied] = useState(false);
  const [resettingId, setResettingId] = useState<string | null>(null);

  async function handleReset(owner: OwnerAccount) {
    if (resettingId) {
      return;
    }

    setResettingId(owner.userId);
    setError(null);
    setCreated(null);

    try {
      const response = await fetch(
        "/api/admin/owners/" + encodeURIComponent(owner.userId) + "/reset-password",
        { method: "POST" },
      );

      const payload = (await response.json()) as ResetResponse;

      if (!payload.ok) {
        setError(payload.message);
        return;
      }

      setCreated({
        name: payload.name,
        email: payload.email,
        password: payload.temporaryPassword,
        judul: "Kata sandi baru untuk " + payload.name,
      });
    } catch {
      setError("Tidak bisa menghubungi server. Periksa koneksi lalu coba lagi.");
    } finally {
      setResettingId(null);
    }
  }

  async function handleSubmit() {
    if (isSubmitting) {
      return;
    }

    setIsSubmitting(true);
    setError(null);
    setCreated(null);

    try {
      const response = await fetch("/api/admin/owners", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email }),
      });

      const payload = (await response.json()) as CreateResponse;

      if (!payload.ok) {
        setError(payload.message);
        return;
      }

      setCreated({
        name: payload.owner.name,
        email: payload.owner.email,
        password: payload.temporaryPassword,
        judul: "Serahkan kata sandi ini sekarang",
      });
      setOwners((current) =>
        [...current, payload.owner].sort((a, b) => a.name.localeCompare(b.name)),
      );
      setName("");
      setEmail("");
    } catch {
      setError("Tidak bisa menghubungi server. Periksa koneksi lalu coba lagi.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleCopy() {
    if (!created) {
      return;
    }

    try {
      await navigator.clipboard.writeText(created.email + " / " + created.password);
      setIsCopied(true);
      window.setTimeout(() => setIsCopied(false), 2000);
    } catch {
      setError("Tidak bisa menyalin otomatis. Salin manual dari teks di atas.");
    }
  }

  return (
    <div className="space-y-6">
      <section className="md3-card-high p-5 md:p-8">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-foreground">
          <UserPlus className="size-4 text-[var(--md-sys-color-primary)]" aria-hidden="true" />
          Daftarkan pemilik usaha
        </h2>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          Akun ini dipakai pemilik UMKM untuk memantau tap dan scan kartunya, serta mengubah
          tujuan kartu. Kata sandi awal dibuat otomatis dan hanya tampil sekali.
        </p>

        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <label htmlFor={nameFieldId} className="text-sm font-semibold text-foreground">
              Nama pemilik
            </label>
            <input
              id={nameFieldId}
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setError(null);
              }}
              placeholder="Contoh: Hendra Wijaya"
              autoComplete="off"
              className="md3-field w-full px-4 text-sm outline-none"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor={emailFieldId} className="text-sm font-semibold text-foreground">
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
              autoComplete="off"
              className="md3-field w-full px-4 text-sm outline-none"
            />
          </div>
        </div>

        {error ? (
          <div
            role="alert"
            className="mt-4 flex items-start gap-3 rounded-[20px] bg-[var(--md-sys-color-error-container)] p-4 text-sm text-[var(--md-sys-color-on-error-container)]"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <p>{error}</p>
          </div>
        ) : null}

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={handleSubmit}
            disabled={isSubmitting}
            className={cn("md3-button-filled w-full sm:w-auto", isSubmitting && "opacity-70")}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                Membuat akun
              </>
            ) : (
              <>
                <UserPlus className="size-4" aria-hidden="true" />
                Buat akun pemilik
              </>
            )}
          </button>
        </div>
      </section>

      {created ? (
        <section
          role="alert"
          className="rounded-[24px] bg-[var(--md-sys-color-error-container)] p-5 text-sm text-[var(--md-sys-color-on-error-container)]"
        >
          <p className="flex items-center gap-2 font-semibold">
            <KeyRound className="size-4" aria-hidden="true" />
            {created.judul}
          </p>
          <p className="mt-1">
            Kata sandi hanya tampil sekali. Setelah halaman ini ditutup, akun harus direset
            untuk mendapat kata sandi baru.
          </p>

          <div className="mt-4 flex flex-col gap-3 rounded-[20px] bg-[var(--md-sys-color-surface-container-low)] p-4 text-foreground sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">{created.name}</p>
              <p className="break-all text-sm font-medium">{created.email}</p>
              <p className="mt-1 break-all font-mono text-base font-semibold tracking-wider">
                {created.password}
              </p>
            </div>
            <button type="button" onClick={handleCopy} className="md3-button-tonal shrink-0">
              {isCopied ? (
                <>
                  <Check className="size-4" aria-hidden="true" />
                  Tersalin
                </>
              ) : (
                <>
                  <Copy className="size-4" aria-hidden="true" />
                  Salin
                </>
              )}
            </button>
          </div>
        </section>
      ) : null}

      <section className="md3-card-high p-5 md:p-6">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-foreground">
          <Users className="size-4 text-[var(--md-sys-color-primary)]" aria-hidden="true" />
          Pemilik terdaftar ({owners.length})
        </h2>

        {owners.length === 0 ? (
          <p className="mt-4 rounded-[20px] border border-dashed border-[var(--md-sys-color-outline-variant)] px-4 py-8 text-center text-sm text-muted-foreground">
            Belum ada akun pemilik usaha.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[520px] border-collapse text-left text-sm">
              <thead className="bg-[var(--md-sys-color-surface-container-highest)] text-xs text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">Nama</th>
                  <th className="px-4 py-3 font-medium">Email</th>
                  <th className="px-4 py-3 text-right font-medium">Kartu</th>
                  <th className="px-4 py-3 text-right font-medium">Aktif</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {owners.map((owner) => (
                  <tr
                    key={owner.userId}
                    className="border-t border-[var(--md-sys-color-outline-variant)]"
                  >
                    <td className="px-4 py-3 font-medium">{owner.name}</td>
                    <td className="px-4 py-3 break-all text-muted-foreground">
                      {owner.email}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className="inline-flex items-center gap-1 font-medium">
                        <CreditCard className="size-3.5 text-muted-foreground" aria-hidden="true" />
                        {owner.cardCount}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-medium">
                      {owner.activeCardCount}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleReset(owner)}
                        disabled={resettingId !== null}
                        aria-label={"Reset kata sandi " + owner.name}
                        className={cn(
                          "md3-chip inline-flex items-center gap-1",
                          resettingId === owner.userId && "opacity-60",
                        )}
                      >
                        {resettingId === owner.userId ? (
                          <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                        ) : (
                          <RotateCcw className="size-3.5" aria-hidden="true" />
                        )}
                        Reset sandi
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
