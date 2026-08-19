import { buildReviewUrl, type BusinessPlace } from "@/lib/activation";
import { checkAndIncrementMonthlyUsage } from "@/lib/api-usage";

/**
 * Pencarian bisnis untuk langkah "Pilih Bisnis".
 *
 * Kalau `GOOGLE_MAPS_API_KEY` tersedia, pencarian memakai Google Places API
 * (Text Search). Tanpa kunci itu, pencarian jatuh ke katalog lokal di bawah agar
 * alur aktivasi tetap bisa dijalankan dan diuji saat pengembangan.
 */

const PLACES_ENDPOINT = "https://places.googleapis.com/v1/places:searchText";

/**
 * Sengaja TIDAK minta `places.rating` / `places.userRatingCount` — dua field
 * itu masuk tingkat harga "Enterprise" (kuota gratis cuma 1.000/bulan, harga
 * lebih tinggi). Field di bawah ini semuanya tingkat "Essentials"/"Pro" (kuota
 * gratis 5.000/bulan), dan itu sudah cukup untuk memilih bisnis yang benar —
 * bintang rating cuma pemanis, bukan kebutuhan alur aktivasi.
 */
const FIELD_MASK = [
  "places.id",
  "places.displayName",
  "places.formattedAddress",
  "places.primaryTypeDisplayName",
].join(",");

/** Kuota gratis Places API (New) tingkat Pro: 5.000 panggilan/bulan. Batas
 * aman ini sengaja diberi jarak besar dari itu supaya tidak akan pernah
 * benar-benar sampai ke baris yang berbayar, apa pun yang terjadi. */
const MONTHLY_SAFETY_CAP = 4000;
const USAGE_COUNTER_KEY = "places_text_search";

type PlacesApiPlace = {
  id?: string;
  displayName?: { text?: string };
  formattedAddress?: string;
  primaryTypeDisplayName?: { text?: string };
};

type PlacesApiResponse = {
  places?: PlacesApiPlace[];
};

const localCatalog: BusinessPlace[] = [
  {
    placeId: "ChIJgo-review-0001",
    name: "Kopi Pagi Menteng",
    address: "Jl. Cikini Raya No. 24, Menteng, Jakarta Pusat",
    category: "Kedai kopi",
    rating: 4.7,
    reviewCount: 412,
    reviewUrl: buildReviewUrl("ChIJgo-review-0001"),
  },
  {
    placeId: "ChIJgo-review-0002",
    name: "Kopi Pagi Menteng — Cabang Tebet",
    address: "Jl. Tebet Raya No. 8, Tebet, Jakarta Selatan",
    category: "Kedai kopi",
    rating: 4.5,
    reviewCount: 188,
    reviewUrl: buildReviewUrl("ChIJgo-review-0002"),
  },
  {
    placeId: "ChIJgo-review-0003",
    name: "Laundry Kilat Bu Mira",
    address: "Jl. Ahmad Yani No. 112, Bekasi Selatan, Bekasi",
    category: "Jasa laundry",
    rating: 4.8,
    reviewCount: 236,
    reviewUrl: buildReviewUrl("ChIJgo-review-0003"),
  },
  {
    placeId: "ChIJgo-review-0004",
    name: "Bakso Sido Roso",
    address: "Jl. Margonda Raya No. 47, Beji, Depok",
    category: "Rumah makan",
    rating: 4.6,
    reviewCount: 903,
    reviewUrl: buildReviewUrl("ChIJgo-review-0004"),
  },
  {
    placeId: "ChIJgo-review-0005",
    name: "Kedai Sari Rasa",
    address: "Jl. MH Thamrin No. 5, Cikokol, Tangerang",
    category: "Rumah makan",
    rating: 4.4,
    reviewCount: 157,
    reviewUrl: buildReviewUrl("ChIJgo-review-0005"),
  },
  {
    placeId: "ChIJgo-review-0006",
    name: "Ayam Bakar Limas",
    address: "Jl. Raya Bogor KM 30, Cimanggis, Depok",
    category: "Rumah makan",
    rating: 4.3,
    reviewCount: 612,
    reviewUrl: buildReviewUrl("ChIJgo-review-0006"),
  },
  {
    placeId: "ChIJgo-review-0007",
    name: "Klinik Gigi Senyum",
    address: "Jl. Boulevard Raya No. 19, Kelapa Gading, Jakarta Utara",
    category: "Klinik gigi",
    rating: 4.9,
    reviewCount: 274,
    reviewUrl: buildReviewUrl("ChIJgo-review-0007"),
  },
  {
    placeId: "ChIJgo-review-0008",
    name: "Barbershop Rapi Jali",
    address: "Jl. Kemang Raya No. 3, Mampang, Jakarta Selatan",
    category: "Barbershop",
    rating: 4.6,
    reviewCount: 341,
    reviewUrl: buildReviewUrl("ChIJgo-review-0008"),
  },
];

function searchLocalCatalog(query: string): BusinessPlace[] {
  const keyword = query.toLowerCase();

  return localCatalog.filter((business) =>
    [business.name, business.address, business.category]
      .join(" ")
      .toLowerCase()
      .includes(keyword),
  );
}

function toBusinessPlace(place: PlacesApiPlace): BusinessPlace | null {
  if (!place.id || !place.displayName?.text) {
    return null;
  }

  return {
    placeId: place.id,
    name: place.displayName.text,
    address: place.formattedAddress ?? "Alamat tidak tersedia",
    category: place.primaryTypeDisplayName?.text ?? "Bisnis",
    // Sengaja tidak diminta ke API (lihat catatan FIELD_MASK) — null, bukan 0,
    // supaya UI tahu bedanya "tidak diambil" dan "rating beneran nol".
    rating: null,
    reviewCount: null,
    reviewUrl: buildReviewUrl(place.id),
  };
}

async function searchGooglePlaces(query: string, apiKey: string): Promise<BusinessPlace[]> {
  const response = await fetch(PLACES_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": apiKey,
      "X-Goog-FieldMask": FIELD_MASK,
    },
    body: JSON.stringify({
      textQuery: query,
      languageCode: "id",
      regionCode: "ID",
      maxResultCount: 10,
    }),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Google Places merespons " + response.status);
  }

  const payload = (await response.json()) as PlacesApiResponse;

  return (payload.places ?? [])
    .map(toBusinessPlace)
    .filter((place): place is BusinessPlace => place !== null);
}

export type BusinessSearchSource = "google-places" | "local-catalog" | "quota-guard" | "none";

export type BusinessSearchResult = {
  results: BusinessPlace[];
  /** Sumber yang BENERAN dipakai untuk pencarian ini, bukan tebakan dari konfigurasi. */
  source: BusinessSearchSource;
};

export async function searchBusinessPlaces(query: string): Promise<BusinessSearchResult> {
  const trimmed = query.trim();

  if (!trimmed) {
    return { results: [], source: "none" };
  }

  const apiKey = process.env.GOOGLE_MAPS_API_KEY;

  if (!apiKey) {
    return { results: searchLocalCatalog(trimmed), source: "local-catalog" };
  }

  const usage = await checkAndIncrementMonthlyUsage(USAGE_COUNTER_KEY, MONTHLY_SAFETY_CAP);

  if (!usage.allowed) {
    console.error(
      "Batas aman Places API bulan ini tercapai (" +
        usage.count +
        "/" +
        MONTHLY_SAFETY_CAP +
        "). Memakai katalog lokal, TIDAK memanggil Google.",
    );
    return { results: searchLocalCatalog(trimmed), source: "quota-guard" };
  }

  try {
    return { results: await searchGooglePlaces(trimmed, apiKey), source: "google-places" };
  } catch (error) {
    console.error("Pencarian Google Places gagal, memakai katalog lokal.", error);
    return { results: searchLocalCatalog(trimmed), source: "local-catalog" };
  }
}
