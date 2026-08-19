"use client";

import { Search, Users } from "lucide-react";
import { useMemo, useState } from "react";

export type Customer = {
  name: string;
  cardId: string;
  businessName: string;
  contact: string;
  phone: string;
};

type CustomerListProps = {
  customers: Customer[];
};

export function CustomerList({ customers }: CustomerListProps) {
  const [query, setQuery] = useState("");

  const filteredCustomers = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    if (!normalizedQuery) {
      return customers;
    }

    return customers.filter((customer) =>
      [
        customer.name,
        customer.cardId,
        customer.businessName,
        customer.contact,
        customer.phone,
      ].some((value) => value.toLowerCase().includes(normalizedQuery)),
    );
  }, [customers, query]);

  return (
    <section className="md3-card p-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">Pelanggan terbaru</h2>
          <p className="mt-1 text-sm text-muted-foreground">Pembeli kartu aktif</p>
        </div>
        <div className="flex size-10 items-center justify-center rounded-[18px] bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)]">
          <Users className="size-5" />
        </div>
      </div>

      <div className="relative mt-4">
        <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="md3-field w-full pl-11 pr-3 text-sm outline-none"
          placeholder="Cari pelanggan"
        />
      </div>

      <div className="mt-4 space-y-4">
        {filteredCustomers.map((customer) => (
          <div key={customer.cardId} className="flex items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-[18px] bg-[var(--md-sys-color-secondary-container)] text-sm font-semibold text-[var(--md-sys-color-on-secondary-container)]">
              {customer.name
                .split(" ")
                .slice(0, 2)
                .map((part) => part[0])
                .join("")}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{customer.name}</p>
              <p className="truncate text-xs text-muted-foreground">
                {customer.cardId} | {customer.businessName}
              </p>
              <p className="truncate text-xs text-muted-foreground">{customer.contact}</p>
              <p className="truncate text-xs text-muted-foreground">{customer.phone}</p>
            </div>
          </div>
        ))}
      </div>

      {filteredCustomers.length === 0 && (
        <div className="mt-4 rounded-[20px] border border-dashed border-[var(--md-sys-color-outline-variant)] px-3 py-6 text-center">
          <p className="text-sm font-medium">Pelanggan tidak ditemukan</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Coba nama, email, atau Card ID lain.
          </p>
        </div>
      )}
    </section>
  );
}
