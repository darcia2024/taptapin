"use client";

import { AlertCircle, Check, CreditCard, KeyRound, Loader2, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useState, type FormEvent } from "react";
import {
  ACTIVATION_CODE_LENGTH,
  CARD_ID_PLACEHOLDER,
  formatActivationCode,
  formatCardId,
  isValidActivationCode,
  isValidCardId,
} from "@/lib/activation";
import { cn } from "@/lib/utils";

type ClaimResponse =
  | {
      ok: true;
      card: { cardId: string; status: string; businessName: string | null };
      alreadyMine: boolean;
    }
  | { ok: false; message: string };

export function CardClaimForm() {
  const router = useRouter();
  const cardIdFieldId = useId();
  const codeFieldId = useId();

  const [cardId, setCardId] = useState("");
  const [activationCode, setActivationCode] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    if (!isValidCardId(cardId) || !isValidActivationCode(activationCode)) {
      setError(
        "Lengkapi Card ID (contoh " +
          CARD_ID_PLACEHOLDER +
          ") dan Kode Aktivasi " +
          ACTIVATION_CODE_LENGTH +
          " digit.",
      );
      return;
    }

    setIsSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      const response = await fetch("/api/cards/claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cardId, activationCode }),
      });

      const payload = (await response.json()) as ClaimResponse;

      if (!payload.ok) {
        setError(payload.message);
        return;
      }

      setSuccess(
        payload.alreadyMine
          ? "Kartu " + payload.card.cardId + " memang sudah terdaftar atas akun kamu."
          : "Kartu " +
              payload.card.cardId +
              " berhasil ditambahkan ke akun kamu" +
              (payload.card.businessName ? " (" + payload.card.businessName + ")" : "") +
              ".",
      );
      setCardId("");
      setActivationCode("");
      router.refresh();
    } catch {
      setError("Tidak bisa menghubungi server. Periksa koneksi lalu coba lagi.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <label
            htmlFor={cardIdFieldId}
            className="flex items-center gap-2 text-sm font-semibold text-foreground"
          >
            <CreditCard className="size-4 text-muted-foreground" aria-hidden="true" />
            Card ID
          </label>
          <input
            id={cardIdFieldId}
            value={cardId}
            onChange={(event) => {
              setCardId(formatCardId(event.target.value));
              setError(null);
              setSuccess(null);
            }}
            placeholder={CARD_ID_PLACEHOLDER}
            autoComplete="off"
            spellCheck={false}
            className="md3-field w-full px-4 text-sm tracking-[0.14em] outline-none"
          />
        </div>

        <div className="space-y-2">
          <label
            htmlFor={codeFieldId}
            className="flex items-center gap-2 text-sm font-semibold text-foreground"
          >
            <KeyRound className="size-4 text-muted-foreground" aria-hidden="true" />
            Kode Aktivasi
          </label>
          <input
            id={codeFieldId}
            value={activationCode}
            onChange={(event) => {
              setActivationCode(formatActivationCode(event.target.value));
              setError(null);
              setSuccess(null);
            }}
            placeholder="123456"
            inputMode="numeric"
            autoComplete="off"
            maxLength={ACTIVATION_CODE_LENGTH}
            className="md3-field w-full px-4 text-sm tracking-[0.4em] outline-none"
          />
        </div>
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

      {success ? (
        <div
          role="status"
          className="flex items-start gap-3 rounded-[20px] bg-[var(--md-sys-color-secondary-container)] p-4 text-sm text-[var(--md-sys-color-on-secondary-container)]"
        >
          <Check className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>{success}</p>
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
              Memeriksa kartu
            </>
          ) : (
            <>
              <Plus className="size-4" aria-hidden="true" />
              Tambahkan kartu
            </>
          )}
        </button>
      </div>
    </form>
  );
}
