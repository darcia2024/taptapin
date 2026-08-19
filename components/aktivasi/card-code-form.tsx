"use client";

import { AlertCircle, ArrowRight, CreditCard, KeyRound, Loader2 } from "lucide-react";
import { useId, useState, type FormEvent } from "react";
import {
  ACTIVATION_CODE_LENGTH,
  ACTIVATION_CODE_PATTERN,
  CARD_ID_PATTERN,
  CARD_ID_PLACEHOLDER,
  formatActivationCode,
  formatCardId,
  type ActivationCard,
} from "@/lib/activation";
import {
  verifyActivationCode,
} from "@/lib/activation-api";
import { cn } from "@/lib/utils";

type CardCodeFormProps = {
  onVerified: (card: ActivationCard, activationCode: string) => void;
  defaultCardId?: string;
  defaultActivationCode?: string;
};

type FieldErrors = {
  cardId?: string;
  activationCode?: string;
};

function validate(cardId: string, activationCode: string): FieldErrors {
  const errors: FieldErrors = {};

  if (!cardId) {
    errors.cardId = "Card ID wajib diisi.";
  } else if (!CARD_ID_PATTERN.test(cardId)) {
    errors.cardId = "Format Card ID belum benar. Contoh: " + CARD_ID_PLACEHOLDER + ".";
  }

  if (!activationCode) {
    errors.activationCode = "Kode Aktivasi wajib diisi.";
  } else if (!ACTIVATION_CODE_PATTERN.test(activationCode)) {
    errors.activationCode = "Kode Aktivasi terdiri dari " + ACTIVATION_CODE_LENGTH + " digit angka.";
  }

  return errors;
}

export function CardCodeForm({
  onVerified,
  defaultCardId = "",
  defaultActivationCode = "",
}: CardCodeFormProps) {
  const cardIdFieldId = useId();
  const activationCodeFieldId = useId();

  const [cardId, setCardId] = useState(defaultCardId);
  const [activationCode, setActivationCode] = useState(defaultActivationCode);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isVerifying) {
      return;
    }

    const nextErrors = validate(cardId, activationCode);
    setFieldErrors(nextErrors);
    setFormError(null);

    if (nextErrors.cardId || nextErrors.activationCode) {
      return;
    }

    setIsVerifying(true);

    try {
      const result = await verifyActivationCode({ cardId, activationCode });

      if (!result.ok) {
        setFormError(result.message);
        return;
      }

      onVerified(result.card, activationCode);
    } finally {
      setIsVerifying(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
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
            name="cardId"
            value={cardId}
            onChange={(event) => {
              setCardId(formatCardId(event.target.value));
              setFieldErrors((current) => ({ ...current, cardId: undefined }));
              setFormError(null);
            }}
            placeholder={CARD_ID_PLACEHOLDER}
            autoComplete="off"
            inputMode="text"
            spellCheck={false}
            aria-invalid={Boolean(fieldErrors.cardId)}
            aria-describedby={
              fieldErrors.cardId ? cardIdFieldId + "-error" : cardIdFieldId + "-hint"
            }
            className={cn(
              "md3-field w-full px-4 text-sm tracking-[0.14em] outline-none",
              fieldErrors.cardId &&
                "border-[var(--md-sys-color-on-error-container)] bg-[var(--md-sys-color-error-container)]",
            )}
          />
          {fieldErrors.cardId ? (
            <p
              id={cardIdFieldId + "-error"}
              className="text-xs font-medium text-[var(--md-sys-color-on-error-container)]"
            >
              {fieldErrors.cardId}
            </p>
          ) : (
            <p id={cardIdFieldId + "-hint"} className="text-xs text-muted-foreground">
              Tercetak di bagian depan kartu.
            </p>
          )}
        </div>

        <div className="space-y-2">
          <label
            htmlFor={activationCodeFieldId}
            className="flex items-center gap-2 text-sm font-semibold text-foreground"
          >
            <KeyRound className="size-4 text-muted-foreground" aria-hidden="true" />
            Kode Aktivasi Unik
          </label>
          <input
            id={activationCodeFieldId}
            name="activationCode"
            value={activationCode}
            onChange={(event) => {
              setActivationCode(formatActivationCode(event.target.value));
              setFieldErrors((current) => ({ ...current, activationCode: undefined }));
              setFormError(null);
            }}
            placeholder="123456"
            autoComplete="one-time-code"
            inputMode="numeric"
            maxLength={ACTIVATION_CODE_LENGTH}
            aria-invalid={Boolean(fieldErrors.activationCode)}
            aria-describedby={
              fieldErrors.activationCode
                ? activationCodeFieldId + "-error"
                : activationCodeFieldId + "-hint"
            }
            className={cn(
              "md3-field w-full px-4 text-sm tracking-[0.4em] outline-none",
              fieldErrors.activationCode &&
                "border-[var(--md-sys-color-on-error-container)] bg-[var(--md-sys-color-error-container)]",
            )}
          />
          {fieldErrors.activationCode ? (
            <p
              id={activationCodeFieldId + "-error"}
              className="text-xs font-medium text-[var(--md-sys-color-on-error-container)]"
            >
              {fieldErrors.activationCode}
            </p>
          ) : (
            <p id={activationCodeFieldId + "-hint"} className="text-xs text-muted-foreground">
              {ACTIVATION_CODE_LENGTH} digit angka, hanya bisa dipakai satu kali.
            </p>
          )}
        </div>
      </div>

      {formError ? (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-[20px] bg-[var(--md-sys-color-error-container)] p-4 text-sm text-[var(--md-sys-color-on-error-container)]"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>{formError}</p>
        </div>
      ) : null}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-end">
        <button
          type="submit"
          disabled={isVerifying}
          className={cn("md3-button-filled w-full sm:w-auto", isVerifying && "opacity-70")}
        >
          {isVerifying ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              Memeriksa kode
            </>
          ) : (
            <>
              Periksa &amp; lanjut
              <ArrowRight className="size-4" aria-hidden="true" />
            </>
          )}
        </button>
      </div>

      <p aria-live="polite" className="sr-only">
        {isVerifying ? "Sedang memeriksa Card ID dan Kode Aktivasi." : ""}
      </p>
    </form>
  );
}
