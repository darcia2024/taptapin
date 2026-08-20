/**
 * Tipe, pola, dan helper format untuk alur aktivasi kartu.
 *
 * Modul ini aman dipakai di client maupun server — tidak mengimpor apa pun dari
 * Node.js atau database. Logika server ada di `lib/activation-server.ts`, dan
 * pemanggilan API dari browser ada di `lib/activation-api.ts`.
 */

export type ActivationCardStatus = "netral" | "terjual" | "aktif" | "nonaktif";

export type ActivationCard = {
  cardId: string;
  status: ActivationCardStatus;
  ownerName: string | null;
  businessName: string | null;
  purchasedAt: string | null;
};

export type BusinessPlace = {
  placeId: string;
  name: string;
  address: string;
  category: string;
  /**
   * `null` kalau sumbernya Google Places API asli — field ini sengaja tidak
   * diminta di sana karena masuk tingkat harga "Enterprise" (paling mahal,
   * kuota gratis paling kecil). Katalog lokal (mode tanpa API key) tetap
   * mengisinya untuk keperluan demo.
   */
  rating: number | null;
  reviewCount: number | null;
  /** Link tujuan untuk menulis review di Google. */
  reviewUrl: string;
};

export type ActivationSummary = {
  cardId: string;
  businessName: string;
  address: string;
  placeId: string;
  reviewUrl: string;
  /** Link milik TapTapin yang tertanam pada kartu NFC/QR. */
  redirectUrl: string;
  activatedAt: string;
  /** True kalau kartu tertaut ke akun pemilik, jadi muncul di dashboard pemilik. */
  linkedToAccount: boolean;
};

export type VerifyActivationInput = {
  cardId: string;
  activationCode: string;
};

export type VerifyActivationFailureReason =
  | "not-found"
  | "already-active"
  | "card-disabled"
  | "request-failed";

export type VerifyActivationResult =
  | { ok: true; card: ActivationCard }
  | { ok: false; reason: VerifyActivationFailureReason; message: string };

export type ActivateCardInput = {
  cardId: string;
  activationCode: string;
  business: BusinessPlace;
};

export type ActivateCardResult =
  | { ok: true; activation: ActivationSummary }
  | { ok: false; message: string };

/** Format Card ID yang dicetak pada kartu, contoh: GR-2408-0022. */
export const CARD_ID_PATTERN = /^GR-\d{4}-\d{4}$/;

/** Kode Aktivasi Unik berupa 6 digit angka. */
export const ACTIVATION_CODE_PATTERN = /^\d{6}$/;

export const CARD_ID_PLACEHOLDER = "GR-2408-0022";
export const ACTIVATION_CODE_LENGTH = 6;
export const MIN_BUSINESS_QUERY_LENGTH = 3;

const DEFAULT_BASE_URL = "https://taptapin.vercel.app";

/**
 * Domain yang tercetak pada kartu fisik. Bisa diarahkan ke server lokal saat
 * pengembangan lewat `NEXT_PUBLIC_GO_REVIEW_BASE_URL`, supaya QR benar-benar
 * bisa dipindai dan diuji sebelum kartu dicetak.
 */
export function goReviewBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_GO_REVIEW_BASE_URL?.trim();

  return (configured || DEFAULT_BASE_URL).replace(/\/+$/, "");
}

export function buildRedirectUrl(cardId: string): string {
  return goReviewBaseUrl() + "/c/" + cardId.toLowerCase();
}

/** URL yang di-encode ke dalam QR; `src=qr` memisahkan statistik scan dari tap NFC. */
export function buildQrUrl(cardId: string): string {
  return buildRedirectUrl(cardId) + "?src=qr";
}

export function buildReviewUrl(placeId: string): string {
  return "https://search.google.com/local/writereview?placeid=" + placeId;
}

/** Rapikan input pengguna menjadi format GR-XXXX-XXXX selagi mengetik. */
export function formatCardId(raw: string): string {
  const cleaned = raw.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 10);
  const prefix = cleaned.slice(0, 2);
  const digits = cleaned.slice(2);

  if (!digits) {
    return prefix;
  }

  if (digits.length <= 4) {
    return prefix + "-" + digits;
  }

  return prefix + "-" + digits.slice(0, 4) + "-" + digits.slice(4);
}

/** Kode aktivasi hanya menerima angka. */
export function formatActivationCode(raw: string): string {
  return raw.replace(/\D/g, "").slice(0, ACTIVATION_CODE_LENGTH);
}

export function isValidCardId(value: string): boolean {
  return CARD_ID_PATTERN.test(value);
}

export function isValidActivationCode(value: string): boolean {
  return ACTIVATION_CODE_PATTERN.test(value);
}

export function formatActivationTimestamp(date: Date): string {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "long",
    timeStyle: "short",
  }).format(date);
}
