import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { cards } from "@/db/schema";
import { isValidActivationCode, isValidCardId, type ActivationCardStatus } from "@/lib/activation";
import { matchesActivationCode } from "@/lib/activation-server";

/**
 * Klaim kartu oleh pemilik usaha.
 *
 * Berbeda dari aktivasi: klaim tidak mengubah tujuan kartu, hanya menautkannya
 * ke akun supaya pemilik bisa memantau tap/scan dan mengubah tujuan nanti.
 * Buktinya sama — Kode Aktivasi yang tercetak pada kartu fisik.
 */

export type ClaimedCard = {
  cardId: string;
  status: ActivationCardStatus;
  businessName: string | null;
};

export type ClaimCardResult =
  | { ok: true; card: ClaimedCard; alreadyMine: boolean }
  | { ok: false; message: string };

const MISMATCH_MESSAGE =
  "Card ID dan Kode Aktivasi tidak cocok. Periksa kembali kode yang tertera pada kartu.";

export async function claimCard(
  cardIdInput: string,
  activationCode: string,
  ownerUserId: string,
): Promise<ClaimCardResult> {
  const cardId = cardIdInput.trim().toUpperCase();

  if (!isValidCardId(cardId) || !isValidActivationCode(activationCode)) {
    return { ok: false, message: MISMATCH_MESSAGE };
  }

  const [card] = await db.select().from(cards).where(eq(cards.cardId, cardId)).limit(1);

  if (!card || !matchesActivationCode(activationCode, card.activationCodeHash)) {
    return { ok: false, message: MISMATCH_MESSAGE };
  }

  if (card.status === "nonaktif") {
    return {
      ok: false,
      message: "Kartu ini dinonaktifkan. Hubungi tim Go Review untuk bantuan.",
    };
  }

  const summary: ClaimedCard = {
    cardId: card.cardId,
    status: card.status,
    businessName: card.businessName,
  };

  if (card.ownerUserId === ownerUserId) {
    return { ok: true, card: summary, alreadyMine: true };
  }

  if (card.ownerUserId) {
    return {
      ok: false,
      message:
        "Kartu ini sudah terdaftar atas akun lain. Hubungi tim Go Review untuk memindahkannya.",
    };
  }

  await db
    .update(cards)
    .set({ ownerUserId, updatedAt: new Date() })
    .where(eq(cards.cardId, cardId));

  return { ok: true, card: summary, alreadyMine: false };
}
