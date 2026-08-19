import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { cards } from "@/db/schema";
import {
  buildRedirectUrl,
  buildReviewUrl,
  formatActivationTimestamp,
  type ActivationCardStatus,
  type BusinessPlace,
} from "@/lib/activation";

export type CardDestination = {
  cardId: string;
  status: ActivationCardStatus;
  businessName: string | null;
  googlePlaceId: string | null;
  reviewUrl: string | null;
  activatedAt: string | null;
  redirectUrl: string;
};

export type UpdateDestinationResult =
  | { ok: true; destination: CardDestination }
  | { ok: false; status: 404 | 409; message: string };

/**
 * Nama dasar sebuah bisnis, tanpa penanda cabang.
 * "Kopi Pagi Menteng — Cabang Tebet" menjadi "Kopi Pagi Menteng".
 */
export function baseBusinessName(businessName: string): string {
  return businessName.split(/\s+[—–-]\s+/)[0].trim();
}

function toDestination(row: {
  cardId: string;
  status: ActivationCardStatus;
  businessName: string | null;
  googlePlaceId: string | null;
  reviewUrl: string | null;
  activatedAt: Date | null;
}): CardDestination {
  return {
    cardId: row.cardId,
    status: row.status,
    businessName: row.businessName,
    googlePlaceId: row.googlePlaceId,
    reviewUrl: row.reviewUrl,
    activatedAt: row.activatedAt ? formatActivationTimestamp(row.activatedAt) : null,
    redirectUrl: buildRedirectUrl(row.cardId),
  };
}

const destinationColumns = {
  cardId: cards.cardId,
  status: cards.status,
  businessName: cards.businessName,
  googlePlaceId: cards.googlePlaceId,
  reviewUrl: cards.reviewUrl,
  activatedAt: cards.activatedAt,
};

export async function getCardDestination(cardId: string): Promise<CardDestination | null> {
  const normalized = cardId.trim().toUpperCase();

  const [row] = await db
    .select(destinationColumns)
    .from(cards)
    .where(eq(cards.cardId, normalized))
    .limit(1);

  return row ? toDestination(row) : null;
}

/**
 * Arahkan kartu yang sudah aktif ke bisnis lain — dipakai untuk "Ganti Bisnis"
 * maupun "Pindah ke Cabang". Kartu fisik tidak berubah; hanya tujuannya.
 */
export async function updateCardDestination(
  cardId: string,
  business: BusinessPlace,
): Promise<UpdateDestinationResult> {
  const normalized = cardId.trim().toUpperCase();
  const existing = await getCardDestination(normalized);

  if (!existing) {
    return { ok: false, status: 404, message: "Kartu tidak ditemukan." };
  }

  if (existing.status !== "aktif") {
    return {
      ok: false,
      status: 409,
      message:
        "Tujuan kartu hanya bisa diubah setelah kartu aktif. Selesaikan aktivasi lebih dulu.",
    };
  }

  const reviewUrl = business.reviewUrl || buildReviewUrl(business.placeId);

  await db
    .update(cards)
    .set({
      businessName: business.name,
      googlePlaceId: business.placeId,
      reviewUrl,
      updatedAt: new Date(),
    })
    .where(eq(cards.cardId, normalized));

  const updated = await getCardDestination(normalized);

  return updated
    ? { ok: true, destination: updated }
    : { ok: false, status: 404, message: "Kartu tidak ditemukan." };
}
