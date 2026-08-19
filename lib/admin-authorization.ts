import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { adminUsers } from "@/db/schema";
import { getOwnerSession } from "@/lib/owner-authorization";

/**
 * Otorisasi admin.
 *
 * Login tetap satu pintu lewat Better Auth. Sebuah akun dianggap admin kalau
 * emailnya terdaftar di tabel `admin_users` — tabel itu yang memegang peran
 * (`superadmin` / `staff`), sementara kata sandinya tetap dikelola Better Auth.
 */

export type AdminRole = (typeof adminUsers.$inferSelect)["role"];

export type AdminIdentity = {
  adminId: number;
  userId: string;
  name: string;
  email: string;
  role: AdminRole;
};

export class AdminAuthError extends Error {
  constructor(
    message: string,
    public readonly status: 401 | 403,
  ) {
    super(message);
    this.name = "AdminAuthError";
  }
}

export const ADMIN_ERROR_MESSAGES: Record<401 | 403, string> = {
  401: "Masuk sebagai admin Go Review dulu.",
  403: "Akun ini bukan admin Go Review.",
};

export async function getAdminSession(): Promise<AdminIdentity | null> {
  const session = await getOwnerSession();

  if (!session) {
    return null;
  }

  const [admin] = await db
    .select({ id: adminUsers.id, role: adminUsers.role })
    .from(adminUsers)
    .where(eq(adminUsers.email, session.user.email))
    .limit(1);

  if (!admin) {
    return null;
  }

  return {
    adminId: admin.id,
    userId: session.user.id,
    name: session.user.name,
    email: session.user.email,
    role: admin.role,
  };
}

export async function requireAdmin(): Promise<AdminIdentity> {
  const session = await getOwnerSession();

  if (!session) {
    throw new AdminAuthError(ADMIN_ERROR_MESSAGES[401], 401);
  }

  const admin = await getAdminSession();

  if (!admin) {
    throw new AdminAuthError(ADMIN_ERROR_MESSAGES[403], 403);
  }

  return admin;
}

/** Ubah AdminAuthError menjadi respons JSON; lempar ulang error lain. */
export function adminErrorResponse(error: unknown) {
  if (error instanceof AdminAuthError) {
    return Response.json({ ok: false, message: error.message }, { status: error.status });
  }

  throw error;
}

/** Apakah email ini terdaftar sebagai admin? Dipakai saat menentukan tujuan setelah login. */
export async function isAdminEmail(email: string): Promise<boolean> {
  const [admin] = await db
    .select({ id: adminUsers.id })
    .from(adminUsers)
    .where(eq(adminUsers.email, email))
    .limit(1);

  return Boolean(admin);
}
