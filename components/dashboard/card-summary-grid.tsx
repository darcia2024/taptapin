import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type CardSummaryItem = {
  label: string;
  value: string;
  change: string;
  icon: LucideIcon;
  tone: string;
};

type CardSummaryGridProps = {
  items: CardSummaryItem[];
};

export function CardSummaryGrid({ items }: CardSummaryGridProps) {
  return (
    <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {items.map((card) => (
        <article
          key={card.label}
          className="md3-card p-5 transition-shadow hover:shadow-[var(--md-sys-elevation-2)]"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm text-muted-foreground">{card.label}</p>
              <p className="mt-2 text-4xl font-semibold leading-none">{card.value}</p>
            </div>
            <div className={cn("rounded-[18px] p-3", card.tone)}>
              <card.icon className="size-5" />
            </div>
          </div>
          <p className="mt-4 text-sm text-muted-foreground">{card.change}</p>
        </article>
      ))}
    </section>
  );
}
