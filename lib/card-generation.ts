import { randomInt } from "node:crypto";
import { desc, like } from "drizzle-orm";
import { db } from "@/db/client";
import { cards } from "@/db/schema";
import { ACTIVATION_CODE_LENGTH, buildQrUrl, buildRedirectUrl } from "@/lib/activation";
import { hashActivationCode } from "@/lib/activation-server";

export type GeneratedCard = {
  cardId: string;
  /** Kode aktivasi teks polos — HANYA tersedia saat pembuatan, tidak bisa diambil lagi. */
  activationCode: string;
  /** Link yang ditulis ke tag NFC. */
  nfcUrl: string;
  /** Link yang di-encode ke QR (sama, plus penanda sumber). */
  qrUrl: string;
};

export const MAX_BATCH_SIZE = 200;

/** Prefix batch mengikuti tahun-bulan pembuatan, contoh: GR-2608-XXXX. */
export function currentBatchPrefix(now: Date): string {
  const year = String(now.getFullYear()).slice(-2);
  const month = String(now.getMonth() + 1).padStart(2, "0");

  return "GR-" + year + month;
}

function randomActivationCode(): string {
  let code = "";

  for (let index = 0; index < ACTIVATION_CODE_LENGTH; index += 1) {
    code += String(randomInt(0, 10));
  }

  return code;
}

/** Nomor urut terakhir yang sudah dipakai pada prefix batch ini. */
async function lastSequenceFor(prefix: string): Promise<number> {
  const [row] = await db
    .select({ cardId: cards.cardId })
    .from(cards)
    .where(like(cards.cardId, prefix + "-%"))
    .orderBy(desc(cards.cardId))
    .limit(1);

  if (!row) {
    return 0;
  }

  const sequence = Number(row.cardId.slice(prefix.length + 1));

  return Number.isInteger(sequence) ? sequence : 0;
}

export type GenerateCardsResult =
  | { ok: true; batchPrefix: string; cards: GeneratedCard[] }
  | { ok: false; message: string };

/**
 * Buat sejumlah kartu netral baru.
 *
 * Kode aktivasi disimpan sebagai hash, jadi teks polosnya hanya dikembalikan
 * sekali di sini — itulah yang harus diserahkan ke percetakan kartu.
 */
export async function generateCards(
  quantity: number,
  now = new Date(),
): Promise<GenerateCardsResult> {
  if (!Number.isInteger(quantity) || quantity < 1) {
    return { ok: false, message: "Jumlah kartu harus berupa angka minimal 1." };
  }

  if (quantity > MAX_BATCH_SIZE) {
    return {
      ok: false,
      message: "Maksimal " + MAX_BATCH_SIZE + " kartu per batch.",
    };
  }

  const prefix = currentBatchPrefix(now);
  const startSequence = await lastSequenceFor(prefix);

  if (startSequence + quantity > 9999) {
    return {
      ok: false,
      message:
        "Nomor urut batch " + prefix + " sudah hampir penuh. Kurangi jumlah kartu.",
    };
  }

  const generated: GeneratedCard[] = [];

  for (let index = 1; index <= quantity; index += 1) {
    const cardId = prefix + "-" + String(startSequence + index).padStart(4, "0");
    const activationCode = randomActivationCode();

    await db.insert(cards).values({
      cardId,
      activationCodeHash: hashActivationCode(activationCode),
      status: "netral",
      createdAt: now,
      updatedAt: now,
    });

    generated.push({
      cardId,
      activationCode,
      nfcUrl: buildRedirectUrl(cardId),
      qrUrl: buildQrUrl(cardId),
    });
  }

  return { ok: true, batchPrefix: prefix, cards: generated };
}
