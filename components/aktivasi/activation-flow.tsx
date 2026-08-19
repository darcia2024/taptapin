"use client";

import {
  ArrowLeft,
  BadgeCheck,
  CreditCard,
  KeyRound,
  MapPin,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";
import {
  ActivationStepper,
  type ActivationStep,
} from "@/components/aktivasi/activation-stepper";
import { ActivationConfirmStep } from "@/components/aktivasi/activation-confirm-step";
import { ActivationSuccessStep } from "@/components/aktivasi/activation-success-step";
import { BusinessSearchStep } from "@/components/aktivasi/business-search-step";
import { CardCodeForm } from "@/components/aktivasi/card-code-form";
import type {
  ActivationCard,
  ActivationSummary,
  BusinessPlace,
} from "@/lib/activation";

type ActivationStepDefinition = ActivationStep & {
  icon: LucideIcon;
  heading: string;
  hint: string;
};

const activationSteps: ActivationStepDefinition[] = [
  {
    id: 1,
    title: "Kode Kartu",
    description: "Masukkan Card ID dan Kode Aktivasi Unik.",
    icon: KeyRound,
    heading: "Masukkan Card ID & Kode Aktivasi Unik",
    hint: "Kode unik tertera pada bagian belakang kartu Go Review dan hanya bisa dipakai satu kali.",
  },
  {
    id: 2,
    title: "Pilih Bisnis",
    description: "Cari usaha di Google Maps.",
    icon: MapPin,
    heading: "Pilih bisnis tujuan kartu",
    hint: "Cari nama usaha di Google Maps, lalu pilih lokasi yang sesuai agar link review mengarah dengan benar.",
  },
  {
    id: 3,
    title: "Konfirmasi",
    description: "Tinjau data sebelum kartu diaktifkan.",
    icon: ShieldCheck,
    heading: "Konfirmasi aktivasi",
    hint: "Periksa kembali data kartu dan bisnis. Setelah dikonfirmasi, kartu langsung terhubung ke link review.",
  },
  {
    id: 4,
    title: "Status Aktivasi",
    description: "Kartu aktif dan siap dipakai.",
    icon: BadgeCheck,
    heading: "Status aktivasi",
    hint: "Kartu berstatus aktif dan siap ditempel di kasir. Satu tap, langsung review.",
  },
];

const firstStep = activationSteps[0].id;
const lastStep = activationSteps[activationSteps.length - 1].id;

type Viewer = { name: string; email: string } | null;

type ActivationFlowProps = {
  viewer: Viewer;
};

export function ActivationFlow({ viewer }: ActivationFlowProps) {
  const [currentStep, setCurrentStep] = useState(firstStep);
  const [verifiedCard, setVerifiedCard] = useState<ActivationCard | null>(null);
  const [activationCode, setActivationCode] = useState("");
  const [selectedBusiness, setSelectedBusiness] = useState<BusinessPlace | null>(null);
  const [activationSummary, setActivationSummary] = useState<ActivationSummary | null>(null);

  const activeStep =
    activationSteps.find((step) => step.id === currentStep) ?? activationSteps[0];
  const isFirstStep = currentStep === firstStep;

  function goToStep(stepId: number) {
    setCurrentStep(Math.min(Math.max(stepId, firstStep), lastStep));
  }

  function resetFlow() {
    setVerifiedCard(null);
    setActivationCode("");
    setSelectedBusiness(null);
    setActivationSummary(null);
    setCurrentStep(firstStep);
  }

  function handleVerified(card: ActivationCard, code: string) {
    setVerifiedCard(card);
    setActivationCode(code);
    goToStep(currentStep + 1);
  }

  function handleActivated(summary: ActivationSummary) {
    setActivationSummary(summary);
    goToStep(lastStep);
  }

  return (
    <div className="space-y-6">
      <section className="md3-card p-5 md:p-6">
        <ActivationStepper
          steps={activationSteps}
          currentStep={currentStep}
          onStepSelect={activationSummary ? undefined : goToStep}
        />
      </section>

      <section className="md3-card-high p-5 md:p-8">
        <div className="flex items-start gap-4">
          <div className="hidden size-12 shrink-0 items-center justify-center rounded-[18px] bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)] sm:flex">
            <activeStep.icon className="size-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[var(--md-sys-color-primary)]">
              Langkah {currentStep} dari {activationSteps.length}
            </p>
            <h2 className="mt-1 text-2xl font-semibold leading-tight text-foreground md:text-3xl">
              {activeStep.heading}
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{activeStep.hint}</p>

            {!isFirstStep && verifiedCard ? (
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span className="md3-chip md3-chip-selected inline-flex items-center gap-2">
                  <CreditCard className="size-3.5" aria-hidden="true" />
                  {verifiedCard.cardId}
                </span>
                {verifiedCard.ownerName ? (
                  <span className="md3-chip inline-flex items-center">
                    {verifiedCard.ownerName}
                  </span>
                ) : null}
                {currentStep > 2 && selectedBusiness ? (
                  <span className="md3-chip md3-chip-selected inline-flex items-center gap-2">
                    <MapPin className="size-3.5" aria-hidden="true" />
                    {selectedBusiness.name}
                  </span>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>

        <div className="mt-6">
          {currentStep === 1 ? (
            <CardCodeForm
              onVerified={handleVerified}
              defaultCardId={verifiedCard?.cardId ?? ""}
              defaultActivationCode={activationCode}
            />
          ) : currentStep === 2 ? (
            <BusinessSearchStep
              selected={selectedBusiness}
              onSelect={setSelectedBusiness}
              onBack={() => goToStep(currentStep - 1)}
              onContinue={() => goToStep(currentStep + 1)}
            />
          ) : currentStep === 3 && verifiedCard && selectedBusiness ? (
            <ActivationConfirmStep
              card={verifiedCard}
              activationCode={activationCode}
              business={selectedBusiness}
              viewer={viewer}
              onBack={() => goToStep(currentStep - 1)}
              onActivated={handleActivated}
            />
          ) : currentStep === 4 && activationSummary ? (
            <ActivationSuccessStep
              activation={activationSummary}
              onActivateAnother={resetFlow}
            />
          ) : (
            <div className="rounded-[24px] border border-dashed border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container)] p-6 text-center">
              <p className="text-sm font-semibold text-[var(--md-sys-color-on-surface-variant)]">
                Data aktivasi belum lengkap
              </p>
              <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
                Ulangi dari langkah pertama dengan memasukkan Card ID dan Kode Aktivasi Unik
                yang tertera pada kartu.
              </p>
              <button type="button" onClick={resetFlow} className="md3-button-tonal mt-4">
                <ArrowLeft className="size-4" aria-hidden="true" />
                Mulai dari langkah 1
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
