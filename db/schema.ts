import { relations, sql } from "drizzle-orm";
import { index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export const cardStatus = ["netral", "terjual", "aktif", "nonaktif"] as const;
export const scanEventType = ["nfc", "qr"] as const;
export const adminRole = ["superadmin", "staff"] as const;

export const user = sqliteTable(
  "user",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    email: text("email").notNull(),
    emailVerified: integer("email_verified", { mode: "boolean" }).notNull().default(false),
    image: text("image"),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (table) => ({
    emailIdx: uniqueIndex("user_email_idx").on(table.email),
  }),
);

export const session = sqliteTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: integer("expires_at", { mode: "timestamp" }).notNull(),
    token: text("token").notNull(),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (table) => ({
    tokenIdx: uniqueIndex("session_token_idx").on(table.token),
    userIdx: index("session_user_id_idx").on(table.userId),
  }),
);

export const account = sqliteTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    issuer: text("issuer"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: integer("access_token_expires_at", { mode: "timestamp" }),
    refreshTokenExpiresAt: integer("refresh_token_expires_at", { mode: "timestamp" }),
    scope: text("scope"),
    password: text("password"),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (table) => ({
    userIdx: index("account_user_id_idx").on(table.userId),
    providerAccountIdx: uniqueIndex("account_provider_account_idx").on(
      table.providerId,
      table.accountId,
    ),
  }),
);

export const verification = sqliteTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: integer("expires_at", { mode: "timestamp" }).notNull(),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (table) => ({
    identifierIdx: index("verification_identifier_idx").on(table.identifier),
  }),
);

export const adminUsers = sqliteTable(
  "admin_users",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    email: text("email").notNull(),
    passwordHash: text("password_hash").notNull(),
    role: text("role", { enum: adminRole }).notNull().default("staff"),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (table) => ({
    emailIdx: uniqueIndex("admin_users_email_idx").on(table.email),
  }),
);

export const cards = sqliteTable(
  "cards",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    cardId: text("card_id").notNull(),
    activationCodeHash: text("activation_code_hash").notNull(),
    status: text("status", { enum: cardStatus }).notNull().default("netral"),
    businessName: text("business_name"),
    googlePlaceId: text("google_place_id"),
    reviewUrl: text("review_url"),
    ownerUserId: text("owner_user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    managedByAdminId: integer("managed_by_admin_id").references(() => adminUsers.id, {
      onDelete: "set null",
    }),
    activatedAt: integer("activated_at", { mode: "timestamp" }),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (table) => ({
    cardIdIdx: uniqueIndex("cards_card_id_idx").on(table.cardId),
    statusIdx: index("cards_status_idx").on(table.status),
    businessIdx: index("cards_business_name_idx").on(table.businessName),
    ownerUserIdx: index("cards_owner_user_id_idx").on(table.ownerUserId),
    ownerStatusIdx: index("cards_owner_status_idx").on(table.ownerUserId, table.status),
    managedByAdminIdx: index("cards_managed_by_admin_id_idx").on(table.managedByAdminId),
  }),
);

export const customers = sqliteTable(
  "customers",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    name: text("name").notNull(),
    email: text("email"),
    phone: text("phone"),
    cardId: integer("card_id")
      .notNull()
      .references(() => cards.id, { onDelete: "cascade" }),
    purchasedAt: integer("purchased_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (table) => ({
    cardIdx: uniqueIndex("customers_card_id_idx").on(table.cardId),
    emailIdx: index("customers_email_idx").on(table.email),
  }),
);

export const scanEvents = sqliteTable(
  "scan_events",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    cardId: integer("card_id")
      .notNull()
      .references(() => cards.id, { onDelete: "cascade" }),
    eventType: text("event_type", { enum: scanEventType }).notNull(),
    userAgent: text("user_agent"),
    ipHash: text("ip_hash"),
    referer: text("referer"),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (table) => ({
    cardCreatedAtIdx: index("scan_events_card_created_at_idx").on(table.cardId, table.createdAt),
    cardEventCreatedAtIdx: index("scan_events_card_event_created_at_idx").on(
      table.cardId,
      table.eventType,
      table.createdAt,
    ),
    eventTypeIdx: index("scan_events_event_type_idx").on(table.eventType),
    createdAtIdx: index("scan_events_created_at_idx").on(table.createdAt),
  }),
);

/**
 * Penghitung pemakaian API pihak ketiga yang berbayar (mis. Google Places),
 * per kunci per periode — contoh key: "places_text_search:2026-08". Dibaca
 * lewat database (bukan variabel di memori) supaya hitungannya tidak hilang
 * kalau server restart, dan tetap benar begitu nanti pindah ke Postgres
 * multi-instance.
 */
export const apiUsageCounters = sqliteTable("api_usage_counters", {
  key: text("key").primaryKey(),
  count: integer("count").notNull().default(0),
  updatedAt: integer("updated_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
});

export const adminUsersRelations = relations(adminUsers, ({ many }) => ({
  managedCards: many(cards),
}));

export const userRelations = relations(user, ({ many }) => ({
  sessions: many(session),
  accounts: many(account),
  ownedCards: many(cards),
}));

export const sessionRelations = relations(session, ({ one }) => ({
  user: one(user, {
    fields: [session.userId],
    references: [user.id],
  }),
}));

export const accountRelations = relations(account, ({ one }) => ({
  user: one(user, {
    fields: [account.userId],
    references: [user.id],
  }),
}));

export const cardsRelations = relations(cards, ({ one, many }) => ({
  customer: one(customers),
  scanEvents: many(scanEvents),
  ownerUser: one(user, {
    fields: [cards.ownerUserId],
    references: [user.id],
  }),
  managedByAdmin: one(adminUsers, {
    fields: [cards.managedByAdminId],
    references: [adminUsers.id],
  }),
}));

export const customersRelations = relations(customers, ({ one }) => ({
  card: one(cards, {
    fields: [customers.cardId],
    references: [cards.id],
  }),
}));

export const scanEventsRelations = relations(scanEvents, ({ one }) => ({
  card: one(cards, {
    fields: [scanEvents.cardId],
    references: [cards.id],
  }),
}));

export type AdminUser = typeof adminUsers.$inferSelect;
export type NewAdminUser = typeof adminUsers.$inferInsert;
export type AuthUser = typeof user.$inferSelect;
export type NewAuthUser = typeof user.$inferInsert;
export type Card = typeof cards.$inferSelect;
export type NewCard = typeof cards.$inferInsert;
export type Customer = typeof customers.$inferSelect;
export type NewCustomer = typeof customers.$inferInsert;
export type ScanEvent = typeof scanEvents.$inferSelect;
export type NewScanEvent = typeof scanEvents.$inferInsert;
export type ApiUsageCounter = typeof apiUsageCounters.$inferSelect;
