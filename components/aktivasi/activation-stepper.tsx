import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export type ActivationStep = {
  id: number;
  title: string;
  description: string;
};

type StepStatus = "done" | "current" | "upcoming";

type ActivationStepperProps = {
  steps: ActivationStep[];
  currentStep: number;
  onStepSelect?: (stepId: number) => void;
  className?: string;
};

function stepStatus(stepId: number, currentStep: number): StepStatus {
  if (stepId < currentStep) {
    return "done";
  }

  if (stepId === currentStep) {
    return "current";
  }

  return "upcoming";
}

const markerTone: Record<StepStatus, string> = {
  done: "bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] shadow-[var(--md-sys-elevation-1)]",
  current:
    "bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)] ring-2 ring-[var(--md-sys-color-primary)] ring-offset-2 ring-offset-[var(--md-sys-color-surface-container-low)]",
  upcoming:
    "border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-highest)] text-[var(--md-sys-color-on-surface-variant)]",
};

const labelTone: Record<StepStatus, string> = {
  done: "text-[var(--md-sys-color-on-surface)]",
  current: "text-[var(--md-sys-color-primary)]",
  upcoming: "text-muted-foreground",
};

export function ActivationStepper({
  steps,
  currentStep,
  onStepSelect,
  className,
}: ActivationStepperProps) {
  const activeStep = steps.find((step) => step.id === currentStep) ?? steps[0];
  const progress = Math.round((currentStep / steps.length) * 100);

  return (
    <div className={cn("space-y-4", className)}>
      <div className="sm:hidden">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-sm font-semibold text-[var(--md-sys-color-primary)]">
            Langkah {currentStep} dari {steps.length}
          </p>
          <p className="text-xs text-muted-foreground">{progress}%</p>
        </div>
        <p className="mt-1 text-base font-semibold text-foreground">{activeStep.title}</p>
        <p className="mt-1 text-sm text-muted-foreground">{activeStep.description}</p>
        <div
          className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--md-sys-color-surface-container-highest)]"
          role="progressbar"
          aria-valuemin={1}
          aria-valuemax={steps.length}
          aria-valuenow={currentStep}
          aria-valuetext={"Langkah " + currentStep + " dari " + steps.length + ": " + activeStep.title}
        >
          <span
            className="block h-full rounded-full bg-[var(--md-sys-color-primary)] transition-[width] duration-300 ease-out"
            style={{ width: progress + "%" }}
          />
        </div>
      </div>

      <ol className="hidden items-start sm:flex" aria-label="Langkah aktivasi kartu">
        {steps.map((step, index) => {
          const status = stepStatus(step.id, currentStep);
          const canNavigate = Boolean(onStepSelect) && step.id < currentStep;

          return (
            <li
              key={step.id}
              className={cn("flex items-start", index > 0 && "min-w-0 flex-1")}
            >
              {index > 0 ? (
                <span
                  aria-hidden="true"
                  className={cn(
                    "mt-5 h-1 min-w-4 flex-1 rounded-full transition-colors duration-300",
                    status === "upcoming"
                      ? "bg-[var(--md-sys-color-outline-variant)]"
                      : "bg-[var(--md-sys-color-primary)]",
                  )}
                />
              ) : null}

              <div className="flex w-28 shrink-0 flex-col items-center gap-2 px-1 text-center lg:w-36">
                <button
                  type="button"
                  disabled={!canNavigate}
                  onClick={canNavigate ? () => onStepSelect?.(step.id) : undefined}
                  aria-current={status === "current" ? "step" : undefined}
                  aria-label={"Langkah " + step.id + ": " + step.title}
                  className={cn(
                    "md3-state-layer flex size-11 items-center justify-center rounded-full text-sm font-semibold",
                    markerTone[status],
                    canNavigate ? "cursor-pointer" : "cursor-default",
                  )}
                >
                  {status === "done" ? (
                    <Check className="size-5" aria-hidden="true" />
                  ) : (
                    step.id
                  )}
                </button>

                <span className={cn("text-xs font-semibold leading-tight", labelTone[status])}>
                  {step.title}
                </span>
                <span className="hidden text-[11px] leading-snug text-muted-foreground lg:block">
                  {step.description}
                </span>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
