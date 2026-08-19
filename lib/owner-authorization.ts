import { and, eq, or } from "drizzle-orm";
import { headers } from "next/headers";
import { db } from "@/db/client";
import { cards } from "@/db/schema";
import { auth } from "@/lib/auth";

export class OwnerAuthError extends Error {
  constructor(
    message: string,
    public readonly status: 401 | 403 | 404,
  ) {
    super(message);
    this.name = "OwnerAuthError";
  }
}

export async function getOwnerSession() {
  return auth.api.getSession({
    headers: await headers(),
  });
}

export async function requireOwnerSession() {
  const session = await getOwnerSession();

  if (!session) {
    throw new OwnerAuthError("Owner session is required.", 401);
  }

  return session;
}

export async function requireOwnerCardAccess(cardRef: string) {
  const session = await requireOwnerSession();
  const numericId = Number(cardRef);

  const [card] = await db
    .select({
      id: cards.id,
      cardId: cards.cardId,
      ownerUserId: cards.ownerUserId,
    })
    .from(cards)
    .where(
      and(
        eq(cards.ownerUserId, session.user.id),
        Number.isInteger(numericId)
          ? or(eq(cards.id, numericId), eq(cards.cardId, cardRef))
          : eq(cards.cardId, cardRef),
      ),
    )
    .limit(1);

  if (!card) {
    throw new OwnerAuthError("Owner cannot access this card.", 404);
  }

  return card;
}
