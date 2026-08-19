/**
 * Konstanta auth yang aman diimpor dari client maupun server.
 *
 * Terpisah dari `lib/auth.ts` karena file itu menarik `db/client.ts` (Node.js
 * only, lewat driver SQLite) — mengimpornya langsung dari komponen "use client"
 * akan ikut membawa modul server itu ke bundle browser.
 */
export const MIN_PASSWORD_LENGTH = 6;
