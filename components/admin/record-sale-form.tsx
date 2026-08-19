"use client";

import { AlertCircle, Check, CreditCard, Loader2, ShoppingBag } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useId, useState, type FormEvent } from "react";
import { CARD_ID_PLACEHOLDER, formatCardId, isValidCardId } from "@/lib/activation";
import { cn } from "@/lib/utils";

type SellResponse =
  | { ok: true; sale: { cardId: string; status: string; buyer: { name: string } } }
  | { ok: false; message: string };

export function RecordSaleForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const cardIdFieldId = useId();
  const nameFieldId = useId();
  const emailFieldId = useId();
  const phoneFieldId = useId();

  const [cardId, setCardId] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    const prefill = searchParams.get("cardId");

    if (prefill) {
      setCardId(formatCardId(prefill));
    }
  }, [searchParams]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    if (!isValidCardId(cardId)) {
      setError("Format Card ID belum benar. Contoh: " + CARD_ID_PLACEHOLDER + ".");
      return;
    }

    if (!name.trim()) {
      setError("Nama pembeli wajib diisi.");
      return;
    }

    if (!email.trim() && !phone.trim()) {
      setError("Isi email atau nomor telepon, minimal salah satu.");
      return;
    }

    setIsSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      const response = await fetch(
        "/api/admin/cards/" + encodeURIComponent(cardId) + "/sell",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, email, phone }),
        },
      );

      const payload = (await response.json()) as SellResponse;

      if (!payload.ok) {
        setError(payload.message);
        return;
      }

      setSuccess(
        "Kartu " +
          payload.sale.cardId +
          " tercatat terjual ke " +
          payload.sale.buyer.name +
          ".",
      );
      setCardId("");
      setName("");
      setEmail("");
      setPhone("");
      router.refresh();
    } catch {
      setError("Tidak bisa menghubungi server. Periksa koneksi lalu coba lagi.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="md3-card-high p-5 md:p-8">
      <h2 className="flex items-center gap-2 text-lg font-semibold text-foreground">
        <ShoppingBag className="size-4 text-[var(--md-sys-color-primary)]" aria-hidden="true" />
        Catat penjualan kartu
      </h2>
      <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
        Setelah kartu netral terjual ke UMKM, catat pembelinya di sini. Statusnya berubah
        jadi <span className="font-medium">terjual</span> dan siap diaktifkan.
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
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
            className="md3-field w-full px-4 text-sm tracking-[0.14em] outline-none md:max-w-xs"
          />
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <div className="space-y-2">
            <label htmlFor={nameFieldId} className="text-sm font-semibold text-foreground">
              Nama pembeli
            </label>
            <input
              id={nameFieldId}
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setError(null);
                setSuccess(null);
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
                setSuccess(null);
              }}
              placeholder="nama@usaha.id"
              autoComplete="off"
              className="md3-field w-full px-4 text-sm outline-none"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor={phoneFieldId} className="text-sm font-semibold text-foreground">
              Telepon
            </label>
            <input
              id={phoneFieldId}
              value={phone}
              onChange={(event) => {
                setPhone(event.target.value);
                setError(null);
                setSuccess(null);
              }}
              placeholder="08xx-xxxx-xxxx"
              autoComplete="off"
              className="md3-field w-full px-4 text-sm outline-none"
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
                Menyimpan
              </>
            ) : (
              <>
                <ShoppingBag className="size-4" aria-hidden="true" />
                Catat penjualan
              </>
            )}
          </button>
        </div>
      </form>
    </section>
  );
}
