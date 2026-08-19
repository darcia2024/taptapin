/**
 * Isi database dengan akun pemilik, kartu, pembeli, dan event scan untuk pengembangan.
 *
 * Jalankan dengan `npm run db:seed`. Skrip ini menghapus isi tabel operasional
 * dan akun lebih dulu, jadi jangan dipakai pada database produksi.
 */

import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { account, adminUsers, cards, customers, scanEvents, session, user } from "@/db/schema";
import { buildReviewUrl } from "@/lib/activation";
import { hashActivationCode } from "@/lib/activation-server";
import { auth } from "@/lib/auth";

/** Kata sandi seragam untuk semua akun contoh — hanya untuk pengembangan lokal. */
const DEMO_PASSWORD = "goreview123";

type SeedOwner = {
  name: string;
  email: string;
};

type SeedAdmin = SeedOwner & {
  role: (typeof adminUsers.$inferInsert)["role"];
  /** Kalau tidak diisi, pakai DEMO_PASSWORD seperti akun contoh lainnya. */
  password?: string;
};

const seedAdmins: SeedAdmin[] = [
  {
    name: "Daru Fahma",
    email: "daru.fahma@gmail.com",
    role: "superadmin",
    password: "050900",
  },
  { name: "Staff Go Review", email: "staff@goreview.id", role: "staff" },
];

const seedOwners: SeedOwner[] = [
  { name: "Raka Pradana", email: "raka@kopipagi.id" },
  { name: "Mira Santoso", email: "mira@laundrykilat.id" },
];

type SeedCard = {
  cardId: string;
  activationCode: string;
  status: (typeof cards.$inferInsert)["status"];
  businessName?: string;
  googlePlaceId?: string;
  activatedAt?: Date;
  /** Email pemilik yang mengelola kartu ini. */
  ownerEmail?: string;
  buyer?: {
    name: string;
    email: string;
    phone: string;
    purchasedAt: Date;
  };
};

const seedCards: SeedCard[] = [
  {
    cardId: "GR-2408-0019",
    activationCode: "119203",
    status: "aktif",
    businessName: "Kopi Pagi Menteng",
    googlePlaceId: "ChIJgo-review-0001",
    activatedAt: new Date("2026-08-02T09:15:00+07:00"),
    ownerEmail: "raka@kopipagi.id",
    buyer: {
      name: "Raka Pradana",
      email: "raka@kopipagi.id",
      phone: "0812-4400-1930",
      purchasedAt: new Date("2026-08-02T08:00:00+07:00"),
    },
  },
  {
    cardId: "GR-2408-0020",
    activationCode: "204118",
    status: "aktif",
    businessName: "Laundry Kilat Bu Mira",
    googlePlaceId: "ChIJgo-review-0003",
    activatedAt: new Date("2026-08-17T14:40:00+07:00"),
    ownerEmail: "mira@laundrykilat.id",
    buyer: {
      name: "Mira Santoso",
      email: "mira@laundrykilat.id",
      phone: "0813-2210-9041",
      purchasedAt: new Date("2026-08-15T10:20:00+07:00"),
    },
  },
  {
    cardId: "GR-2408-0021",
    activationCode: "482913",
    status: "terjual",
    buyer: {
      name: "Hendra Wijaya",
      email: "hendra@sidomakan.id",
      phone: "0815-9002-4022",
      purchasedAt: new Date("2026-08-14T11:05:00+07:00"),
    },
  },
  {
    cardId: "GR-2408-0022",
    activationCode: "735204",
    status: "terjual",
    buyer: {
      name: "Nadia Putri",
      email: "nadia@kedaisari.id",
      phone: "0821-7738-5001",
      purchasedAt: new Date("2026-08-12T16:30:00+07:00"),
    },
  },
  {
    cardId: "GR-2408-0050",
    activationCode: "304050",
    status: "netral",
  },
  {
    cardId: "GR-2408-0033",
    activationCode: "610478",
    status: "aktif",
    businessName: "Kopi Pagi Menteng — Cabang Tebet",
    googlePlaceId: "ChIJgo-review-0002",
    activatedAt: new Date("2026-08-16T10:10:00+07:00"),
    ownerEmail: "raka@kopipagi.id",
    buyer: {
      name: "Raka Pradana",
      email: "raka@kopipagi.id",
      phone: "0812-4400-1930",
      purchasedAt: new Date("2026-08-16T09:45:00+07:00"),
    },
  },
  {
    cardId: "GR-2408-0040",
    activationCode: "998211",
    status: "nonaktif",
  },
];

function scanEventsFor(cardRowId: number, total: number) {
  const now = Date.now();

  return Array.from({ length: total }, (_, index) => ({
    cardId: cardRowId,
    eventType: index % 3 === 0 ? ("qr" as const) : ("nfc" as const),
    createdAt: new Date(now - index * 37 * 60 * 1000),
  }));
}

async function createOwner(owner: SeedOwner, password = DEMO_PASSWORD): Promise<string | null> {
  await auth.api.signUpEmail({
    body: {
      name: owner.name,
      email: owner.email,
      password,
    },
  });

  const [row] = await db
    .select({ id: user.id })
    .from(user)
    .where(eq(user.email, owner.email))
    .limit(1);

  return row?.id ?? null;
}

async function seed() {
  await db.delete(scanEvents);
  await db.delete(customers);
  await db.delete(cards);
  await db.delete(session);
  await db.delete(account);
  await db.delete(adminUsers);
  await db.delete(user);

  // Admin memakai login Better Auth yang sama; barisnya di admin_users cuma
  // menandai peran. Kata sandi tetap dipegang Better Auth, bukan kolom ini.
  for (const admin of seedAdmins) {
    await createOwner(admin, admin.password);
    await db.insert(adminUsers).values({
      email: admin.email,
      passwordHash: "dikelola-better-auth",
      role: admin.role,
    });
  }

  const ownerIdByEmail = new Map<string, string>();

  for (const owner of seedOwners) {
    const ownerId = await createOwner(owner);

    if (ownerId) {
      ownerIdByEmail.set(owner.email, ownerId);
    }
  }

  for (const entry of seedCards) {
    const [inserted] = await db
      .insert(cards)
      .values({
        cardId: entry.cardId,
        activationCodeHash: hashActivationCode(entry.activationCode),
        status: entry.status,
        businessName: entry.businessName ?? null,
        googlePlaceId: entry.googlePlaceId ?? null,
        reviewUrl: entry.googlePlaceId ? buildReviewUrl(entry.googlePlaceId) : null,
        activatedAt: entry.activatedAt ?? null,
        ownerUserId: entry.ownerEmail ? (ownerIdByEmail.get(entry.ownerEmail) ?? null) : null,
      })
      .returning({ id: cards.id });

    if (!inserted) {
      continue;
    }

    if (entry.buyer) {
      await db.insert(customers).values({
        name: entry.buyer.name,
        email: entry.buyer.email,
        phone: entry.buyer.phone,
        cardId: inserted.id,
        purchasedAt: entry.buyer.purchasedAt,
      });
    }

    if (entry.status === "aktif") {
      await db.insert(scanEvents).values(scanEventsFor(inserted.id, 24));
    }
  }

  console.log("Seed selesai: " + seedCards.length + " kartu, " + ownerIdByEmail.size + " akun pemilik.");
  console.log("");
  console.log("Akun admin:");

  for (const admin of seedAdmins) {
    console.log(
      "  " +
        admin.email.padEnd(24) +
        " sandi: " +
        (admin.password ?? DEMO_PASSWORD).padEnd(14) +
        " peran: " +
        admin.role,
    );
  }

  console.log("");
  console.log("Akun pemilik (kata sandi: " + DEMO_PASSWORD + "):");

  for (const owner of seedOwners) {
    const owned = seedCards
      .filter((card) => card.ownerEmail === owner.email)
      .map((card) => card.cardId)
      .join(", ");

    console.log("  " + owner.email.padEnd(24) + " kartu: " + (owned || "-"));
  }

  console.log("");
  console.log("Kode aktivasi:");

  for (const entry of seedCards) {
    console.log("  " + entry.cardId + "  " + entry.activationCode + "  (" + entry.status + ")");
  }
}

seed()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Seed gagal:", error);
    process.exit(1);
  });
