import type { Metadata } from "next";
import { ArrowLeft, CreditCard, QrCode, ShieldX, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CardDestinationManager } from "@/components/kartu/card-destination-manager";
import { baseBusinessName, getCardDestination } from "@/lib/card-destination";
import {
  OwnerAuthError,
  getOwnerSession,
  requireOwnerCardAccess,
} from "@/lib/owner-authorization";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Pengaturan Kartu | Go Review",
  description: "Ubah tujuan kartu Go Review tanpa mencetak ulang kartu fisik.",
};

type PageProps = {
  params: Promise<{ cardId: string }>;
};

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-screen md3-surface px-4 py-5 md:px-8">
      <div className="mx-auto max-w-3xl space-y-6">{children}</div>
    </main>
  );
}

function Notice({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: typeof TriangleAlert;
  title: string;
  description: string;
  action: React.ReactNode;
}) {
  return (
    <section className="md3-card-high flex flex-col items-center gap-4 p-8 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-[var(--md-sys-color-surface-container-highest)] text-[var(--md-sys-color-on-surface-variant)]">
        <Icon className="size-7" aria-hidden="true" />
      </span>
      <h2 className="text-xl font-semibold text-foreground">{title}</h2>
      <p className="max-w-md text-sm text-muted-foreground">{description}</p>
      {action}
    </section>
  );
}

/** `requireOwnerCardAccess` sekaligus memeriksa sesi dan kepemilikan kartu. */
async function viewerOwnsCard(cardId: string): Promise<boolean> {
  try {
    await requireOwnerCardAccess(cardId);
    return true;
  } catch (error) {
    if (error instanceof OwnerAuthError) {
      return false;
    }

    throw error;
  }
}

export default async function CardSettingsPage({ params }: PageProps) {
  const { cardId } = await params;
  const normalizedCardId = cardId.trim().toUpperCase();

  const session = await getOwnerSession();

  if (!session) {
    redirect("/masuk?next=" + encodeURIComponent("/kartu/" + cardId));
  }

  const header = (
    <header className="md3-card-high p-6">
      <Link href="/dashboard-pemilik-usaha" className="md3-button-tonal">
        <ArrowLeft className="size-4" aria-hidden="true" />
        Kembali ke dashboard
      </Link>

      <div className="mt-4 flex items-center gap-3">
        <div className="flex size-10 items-center justify-center rounded-2xl bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]">
          <CreditCard className="size-5" aria-hidden="true" />
        </div>
        <div>
          <p className="text-sm font-semibold text-[var(--md-sys-color-primary)]">Go Review</p>
          <p className="text-sm text-muted-foreground">Pengaturan kartu</p>
        </div>
      </div>

      <h1 className="mt-4 text-3xl font-semibold leading-tight text-foreground md:text-4xl">
        {normalizedCardId}
      </h1>
      <p className="mt-2 max-w-xl text-sm text-muted-foreground">
        Masuk sebagai <span className="font-medium">{session.user.email}</span>. Ubah bisnis
        tujuan atau pindahkan kartu ke cabang lain tanpa mengganti kartu fisik.
      </p>
    </header>
  );

  if (!(await viewerOwnsCard(normalizedCardId))) {
    return (
      <Shell>
        {header}
        <Notice
          icon={ShieldX}
          title="Kartu ini bukan milik akun kamu"
          description={
            "Kartu " +
            normalizedCardId +
            " tidak terdaftar atas akun ini. Periksa kembali Card ID, atau masuk dengan akun pemilik kartu tersebut."
          }
          action={
            <Link href="/dashboard-pemilik-usaha" className="md3-button-filled">
              Lihat kartu saya
            </Link>
          }
        />
      </Shell>
    );
  }

  const destination = await getCardDestination(normalizedCardId);

  if (
    !destination ||
    destination.status !== "aktif" ||
    !destination.businessName ||
    !destination.googlePlaceId
  ) {
    return (
      <Shell>
        {header}
        <Notice
          icon={TriangleAlert}
          title="Kartu belum aktif"
          description="Tujuan kartu baru bisa diatur setelah kartu terhubung ke sebuah bisnis. Selesaikan aktivasi lebih dulu."
          action={
            <Link href="/aktivasi" className="md3-button-filled">
              <QrCode className="size-4" aria-hidden="true" />
              Aktifkan kartu ini
            </Link>
          }
        />
      </Shell>
    );
  }

  return (
    <Shell>
      {header}
      <CardDestinationManager
        destination={destination}
        currentBaseName={baseBusinessName(destination.businessName)}
      />
    </Shell>
  );
}
