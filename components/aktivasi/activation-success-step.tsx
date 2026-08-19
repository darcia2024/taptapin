"use client";

import {
  BadgeCheck,
  Check,
  Copy,
  CreditCard,
  ExternalLink,
  LayoutDashboard,
  LogIn,
  MapPin,
  RotateCcw,
  SmartphoneNfc,
  UserCheck,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { CardQrCode } from "@/components/qr/card-qr-code";
import type {
  ActivationSummary,
} from "@/lib/activation";
import { cn } from "@/lib/utils";

type ActivationSuccessStepProps = {
  activation: ActivationSummary;
  onActivateAnother: () => void;
};

const nextSteps = [
  {
    icon: SmartphoneNfc,
    title: "Tempel kartu di kasir",
    detail: "Letakkan di titik yang mudah dijangkau pelanggan saat membayar.",
  },
  {
    icon: MapPin,
    title: "Uji sekali tap atau scan",
    detail: "Pastikan halaman review bisnis benar-benar terbuka di HP pelanggan.",
  },
  {
    icon: LayoutDashboard,
    title: "Pantau dari dashboard",
    detail: "Jumlah tap dan scan kartu ini langsung tercatat di dashboard Go Review.",
  },
];

export function ActivationSuccessStep({
  activation,
  onActivateAnother,
}: ActivationSuccessStepProps) {
  const [isCopied, setIsCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(activation.redirectUrl);
      setIsCopied(true);
      window.setTimeout(() => setIsCopied(false), 2000);
    } catch {
      setIsCopied(false);
    }
  }

  return (
    <div className="space-y-5">
      <section className="flex flex-col items-center gap-3 rounded-[28px] bg-[var(--md-sys-color-primary-container)] p-6 text-center text-[var(--md-sys-color-on-primary-container)] sm:p-8">
        <span className="flex size-16 items-center justify-center rounded-full bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)]">
          <BadgeCheck className="size-8" aria-hidden="true" />
        </span>
        <h3 className="text-2xl font-semibold leading-tight">Kartu berhasil diaktifkan</h3>
        <p className="max-w-md text-sm opacity-90">
          Kartu <span className="font-semibold">{activation.cardId}</span> sekarang
          mengarah ke halaman review{" "}
          <span className="font-semibold">{activation.businessName}</span>. Satu tap,
          langsung review.
        </p>
        <span className="md3-chip inline-flex items-center gap-2 border-transparent bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)]">
          <Check className="size-3.5" aria-hidden="true" />
          Status: aktif
        </span>
      </section>

      <section className="rounded-[24px] border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-low)] p-5">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <CreditCard className="size-4 text-[var(--md-sys-color-primary)]" aria-hidden="true" />
          Ringkasan aktivasi
        </h3>
        <dl className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-0.5">
            <dt className="text-xs text-muted-foreground">Card ID</dt>
            <dd className="text-sm font-medium text-foreground">{activation.cardId}</dd>
          </div>
          <div className="flex flex-col gap-0.5">
            <dt className="text-xs text-muted-foreground">Waktu aktivasi</dt>
            <dd className="text-sm font-medium text-foreground">{activation.activatedAt}</dd>
          </div>
          <div className="flex flex-col gap-0.5">
            <dt className="text-xs text-muted-foreground">Bisnis tujuan</dt>
            <dd className="text-sm font-medium text-foreground">{activation.businessName}</dd>
          </div>
          <div className="flex flex-col gap-0.5">
            <dt className="text-xs text-muted-foreground">Alamat</dt>
            <dd className="text-sm font-medium text-foreground">{activation.address}</dd>
          </div>
        </dl>

        <div className="mt-5 rounded-[20px] bg-[var(--md-sys-color-surface-container)] p-4">
          <p className="text-xs text-muted-foreground">Link yang tertanam pada kartu</p>
          <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="min-w-0 break-all text-sm font-medium text-foreground">
              {activation.redirectUrl}
            </p>
            <button
              type="button"
              onClick={handleCopy}
              className="md3-button-tonal shrink-0"
              aria-label={"Salin link kartu " + activation.redirectUrl}
            >
              {isCopied ? (
                <>
                  <Check className="size-4" aria-hidden="true" />
                  Tersalin
                </>
              ) : (
                <>
                  <Copy className="size-4" aria-hidden="true" />
                  Salin link
                </>
              )}
            </button>
          </div>
          <p aria-live="polite" className="sr-only">
            {isCopied ? "Link kartu tersalin." : ""}
          </p>
        </div>

        <a
          href={activation.reviewUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="md3-state-layer mt-3 flex items-center justify-between gap-3 rounded-[20px] border border-[var(--md-sys-color-outline-variant)] p-4 text-sm"
        >
          <span className="min-w-0">
            <span className="block font-medium text-foreground">
              Coba buka halaman review
            </span>
            <span className="mt-0.5 block break-all text-xs text-muted-foreground">
              {activation.reviewUrl}
            </span>
          </span>
          <ExternalLink
            className="size-4 shrink-0 text-[var(--md-sys-color-primary)]"
            aria-hidden="true"
          />
        </a>
      </section>

      {activation.linkedToAccount ? (
        <section className="flex items-start gap-3 rounded-[24px] bg-[var(--md-sys-color-secondary-container)] p-5 text-sm text-[var(--md-sys-color-on-secondary-container)]">
          <UserCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p className="min-w-0">
            Kartu ini sudah tertaut ke akun kamu. Statistik tap dan scan-nya langsung terlihat
            di dashboard pemilik usaha.
          </p>
        </section>
      ) : (
        <section className="rounded-[24px] border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container)] p-5 text-sm">
          <p className="font-medium text-foreground">Kartu belum tertaut ke akun pemilik</p>
          <p className="mt-1 text-muted-foreground">
            Kartu sudah aktif dan siap dipakai, tapi belum muncul di dashboard pemilik mana
            pun. Pemilik usaha bisa masuk lalu mengaktifkan kartunya sendiri agar tertaut.
          </p>
          <Link href="/masuk" className="md3-button-tonal mt-3">
            <LogIn className="size-4" aria-hidden="true" />
            Masuk sebagai pemilik
          </Link>
        </section>
      )}

      <CardQrCode cardId={activation.cardId} businessName={activation.businessName} />

      <section className="rounded-[24px] bg-[var(--md-sys-color-surface-container)] p-5">
        <h3 className="text-sm font-semibold text-foreground">Langkah selanjutnya</h3>
        <ul className="mt-4 space-y-4">
          {nextSteps.map((item) => (
            <li key={item.title} className="flex items-start gap-3">
              <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)]">
                <item.icon className="size-4" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-medium text-foreground">
                  {item.title}
                </span>
                <span className="mt-0.5 block text-sm text-muted-foreground">
                  {item.detail}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <div className={cn("flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between")}>
        <button
          type="button"
          onClick={onActivateAnother}
          className="md3-button-tonal w-full sm:w-auto"
        >
          <RotateCcw className="size-4" aria-hidden="true" />
          Aktifkan kartu lain
        </button>

        <Link
          href={activation.linkedToAccount ? "/dashboard-pemilik-usaha" : "/"}
          className="md3-button-filled w-full sm:w-auto"
        >
          <LayoutDashboard className="size-4" aria-hidden="true" />
          {activation.linkedToAccount ? "Ke dashboard saya" : "Ke dashboard admin"}
        </Link>
      </div>
    </div>
  );
}
