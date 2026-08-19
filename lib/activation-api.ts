/**
 * Pemanggilan API aktivasi dari browser.
 *
 * Tanda tangan fungsi di sini sengaja sama dengan stub yang dipakai saat layer
 * frontend dibangun, jadi komponen langkah aktivasi tidak perlu berubah bentuk.
 */

import type {
  ActivateCardInput,
  ActivateCardResult,
  BusinessPlace,
  VerifyActivationInput,
  VerifyActivationResult,
} from "@/lib/activation";
import { MIN_BUSINESS_QUERY_LENGTH } from "@/lib/activation";

const NETWORK_ERROR_MESSAGE =
  "Tidak bisa menghubungi server Go Review. Periksa koneksi lalu coba lagi.";

export async function verifyActivationCode({
  cardId,
  activationCode,
}: VerifyActivationInput): Promise<VerifyActivationResult> {
  try {
    const response = await fetch("/api/activation/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cardId, activationCode }),
    });

    return (await response.json()) as VerifyActivationResult;
  } catch {
    return { ok: false, reason: "request-failed", message: NETWORK_ERROR_MESSAGE };
  }
}

export async function searchBusinesses(query: string): Promise<BusinessPlace[]> {
  const trimmed = query.trim();

  if (trimmed.length < MIN_BUSINESS_QUERY_LENGTH) {
    return [];
  }

  try {
    const response = await fetch(
      "/api/activation/businesses?query=" + encodeURIComponent(trimmed),
    );

    if (!response.ok) {
      return [];
    }

    const payload = (await response.json()) as { results?: BusinessPlace[] };

    return payload.results ?? [];
  } catch {
    return [];
  }
}

export async function activateCard({
  cardId,
  activationCode,
  business,
}: ActivateCardInput): Promise<ActivateCardResult> {
  try {
    const response = await fetch("/api/activation/activate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cardId, activationCode, business }),
    });

    return (await response.json()) as ActivateCardResult;
  } catch {
    return { ok: false, message: NETWORK_ERROR_MESSAGE };
  }
}
