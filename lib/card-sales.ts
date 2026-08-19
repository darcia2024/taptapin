import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { cards, customers } from "@/db/schema";
import { isValidCardId } from "@/lib/activation";

/**
 * Pencatatan penjualan kartu oleh admin.
 *
 * Ini langkah yang menjembatani "kartu dibuat" (netral) dengan "kartu
 * diaktifkan" (aktif) — mencatat siapa yang membeli kartu netral, dan
 * memindahkan statusnya ke `terjual`. Tanpa ini, kartu netral tidak pernah
 * punya jejak pembeli sebelum diaktifkan.
 */

export type SaleBuyer = {
  name: string;
  email: string;
  phone: string;
};

export type CardSaleSummary = {
  cardId: string;
  status: (typeof cards.$inferSelect)["status"];
  buyer: SaleBuyer;
};

export type RecordCardSaleResult =
  | { ok: true; sale: CardSaleSummary }
  | { ok: false; message: string };

export async function recordCardSale(
  cardIdInput: string,
  buyer: SaleBuyer,
): Promise<RecordCardSaleResult> {
  const cardId = cardIdInput.trim().toUpperCase();

  if (!isValidCardId(cardId)) {
    return { ok: false, message: "Format Card ID belum benar." };
  }

  if (!buyer.name.trim()) {
    return { ok: false, message: "Nama pembeli wajib diisi." };
  }

  if (!buyer.email.trim() && !buyer.phone.trim()) {
    return { ok: false, message: "Isi email atau nomor telepon pembeli, minimal salah satu." };
  }

  const [card] = await db.select().from(cards).where(eq(cards.cardId, cardId)).limit(1);

  if (!card) {
    return { ok: false, message: "Card ID " + cardId + " tidak ditemukan." };
  }

  if (card.status !== "netral") {
    return {
      ok: false,
      message:
        "Kartu ini berstatus " +
        card.status +
        ", bukan netral — penjualan cuma bisa dicatat untuk kartu yang belum pernah terjual.",
    };
  }

  const purchasedAt = new Date();

  try {
    await db.insert(customers).values({
      name: buyer.name.trim(),
      email: buyer.email.trim() || null,
      phone: buyer.phone.trim() || null,
      cardId: card.id,
      purchasedAt,
    });
  } catch {
    // customers.cardId itu unique — kartu yang seharusnya netral tapi ternyata
    // sudah punya baris pembeli (data tidak konsisten) berakhir di sini,
    // bukan sebagai 500 mentah.
    return {
      ok: false,
      message: "Kartu ini sudah punya catatan pembeli sebelumnya. Hubungi tim teknis.",
    };
  }

  await db
    .update(cards)
    .set({ status: "terjual", updatedAt: purchasedAt })
    .where(eq(cards.id, card.id));

  return {
    ok: true,
    sale: {
      cardId: card.cardId,
      status: "terjual",
      buyer: {
        name: buyer.name.trim(),
        email: buyer.email.trim(),
        phone: buyer.phone.trim(),
      },
    },
  };
}
