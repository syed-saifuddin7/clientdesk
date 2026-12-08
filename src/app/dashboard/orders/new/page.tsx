
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  UserRound,
  Loader2,
  ArrowRight,
  Building2,
  Mail,
  Phone,
  Search,
  X,
} from "lucide-react";

type Customer = {
  id: number | string;
  name: string;
  email?: string;
  company?: string;
  phone?: string;
};

export default function NewOrderPage() {
  const router = useRouter();

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [customerId, setCustomerId] = useState("");
  const [search, setSearch] = useState("");
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch customers
  useEffect(() => {
    let cancelled = false;

    async function loadCustomers() {
      try {
        setLoading(true);

        const response = await fetch("/api/customers");
        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.error || "Failed to load customers."
          );
        }

        if (!cancelled) {
          setCustomers(
            Array.isArray(data) ? data : data.customers || []
          );
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Something went wrong."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadCustomers();

    return () => {
      cancelled = true;
    };
  }, []);

  // Selected customer
  const selectedCustomer = customers.find(
    (customer) => String(customer.id) === customerId
  );

  // Filter customers while typing
  const filteredCustomers = customers.filter((customer) => {
    const query = search.toLowerCase().trim();

    return (
      customer.name.toLowerCase().includes(query) ||
      (customer.company || "").toLowerCase().includes(query) ||
      (customer.email || "").toLowerCase().includes(query)
    );
  });

  // Select a customer
  function handleSelectCustomer(customer: Customer) {
    setCustomerId(String(customer.id));
    setSearch(customer.name);
    setDropdownOpen(false);
  }

  // Confirm customer and continue
  function handleConfirm() {
    if (!customerId) return;

    router.push(`/dashboard/orders/new/${customerId}`);
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-4 sm:p-6 lg:p-8">

      {/* Header */}
      <div>
        <Link
          href="/dashboard/orders"
          className="mb-4 inline-flex items-center gap-2 text-sm text-muted-foreground transition hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Orders
        </Link>

        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-500/10">
            <UserRound className="h-5 w-5 text-blue-500" />
          </div>

          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              Create Order
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Select a customer to create a new order.
            </p>
          </div>
        </div>
      </div>

      {/* Customer Selection Card */}
      <section className="space-y-6 rounded-xl border border-border bg-card p-5 sm:p-7">

        <div>
          <h2 className="font-semibold">
            Select Customer
          </h2>

          <p className="mt-1 text-sm text-muted-foreground">
            Choose the customer for whom you want to create this order.
          </p>
        </div>

        {/* Loading */}
        {loading ? (
          <div className="flex items-center gap-2 py-6 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading customers...
          </div>
        ) : error ? (
          <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-500">
            {error}
          </div>
        ) : customers.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border px-4 py-8 text-center">
            <UserRound className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />

            <p className="font-medium">
              No customers found
            </p>

            <p className="mt-1 text-sm text-muted-foreground">
              Add a customer before creating an order.
            </p>

            <Link
              href="/dashboard/customers"
              className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-blue-600 hover:underline"
            >
              Go to Customers
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <div className="space-y-4">

            {/* Searchable Customer Selector */}
            <div className="space-y-2">
              <label
                htmlFor="customer-search"
                className="text-sm font-medium"
              >
                Customer <span className="text-red-500">*</span>
              </label>

              <div className="relative">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

                  <input
                    id="customer-search"
                    type="text"
                    value={search}
                    onFocus={() => setDropdownOpen(true)}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setCustomerId("");
                      setDropdownOpen(true);
                    }}
                    placeholder="Search by name, company or email..."
                    autoComplete="off"
                    className="h-11 w-full rounded-lg border border-input bg-background pl-10 pr-10 text-sm outline-none transition focus:ring-2 focus:ring-ring"
                  />

                  {search && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearch("");
                        setCustomerId("");
                        setDropdownOpen(true);
                      }}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition hover:text-foreground"
                      aria-label="Clear search"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>

                {/* Dropdown Results */}
                {dropdownOpen && (
                  <>
                    <button
                      type="button"
                      aria-label="Close customer results"
                      className="fixed inset-0 z-10 cursor-default"
                      onClick={() => setDropdownOpen(false)}
                    />

                    <div className="absolute z-20 mt-2 max-h-64 w-full overflow-y-auto rounded-lg border border-border bg-card shadow-lg">
                      {filteredCustomers.length > 0 ? (
                        filteredCustomers.map((customer) => (
                          <button
                            key={customer.id}
                            type="button"
                            onClick={() =>
                              handleSelectCustomer(customer)
                            }
                            className="flex w-full flex-col items-start gap-1 border-b border-border px-4 py-3 text-left transition last:border-0 hover:bg-accent"
                          >
                            <span className="text-sm font-medium">
                              {customer.name}
                            </span>

                            {customer.company && (
                              <span className="text-xs text-muted-foreground">
                                {customer.company}
                              </span>
                            )}

                            {customer.email && (
                              <span className="text-xs text-muted-foreground">
                                {customer.email}
                              </span>
                            )}
                          </button>
                        ))
                      ) : (
                        <p className="px-4 py-5 text-center text-sm text-muted-foreground">
                          No matching customers found.
                        </p>
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Selected Customer Preview */}
            {selectedCustomer && (
              <div className="space-y-3 rounded-lg border border-border bg-muted/30 p-4">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Selected Customer
                  </p>

                  <h3 className="mt-1 text-lg font-semibold">
                    {selectedCustomer.name}
                  </h3>
                </div>

                {selectedCustomer.company && (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Building2 className="h-4 w-4 shrink-0" />
                    {selectedCustomer.company}
                  </div>
                )}

                {selectedCustomer.email && (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Mail className="h-4 w-4 shrink-0" />
                    {selectedCustomer.email}
                  </div>
                )}

                {selectedCustomer.phone && (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Phone className="h-4 w-4 shrink-0" />
                    {selectedCustomer.phone}
                  </div>
                )}
              </div>
            )}

            {/* Confirm Button */}
            {selectedCustomer && (
              <div className="flex justify-end border-t border-border pt-5">
                <button
                  type="button"
                  onClick={handleConfirm}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 text-sm font-medium text-white transition hover:bg-blue-700"
                >
                  Confirm Customer
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            )}

          </div>
        )}
      </section>
    </div>
  );
}
