
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import {
  Users,
  UserCheck,
  UserX,
  UserPlus,
  ArrowRight,
  Building2,
} from "lucide-react";

type Customer = {
  id: number | string;
  name: string;
  email: string;
  company: string;
  phone: string;
  status: "Active" | "Inactive";
};

export default function Dashboard() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;

    async function fetchCustomers() {
      try {
        const response = await fetch("/api/customers");

        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error || "Failed to load dashboard data");
        }

        const data: Customer[] = await response.json();

        if (!ignore) {
          setCustomers(data);
        }
      } catch (error) {
        if (!ignore) {
          setError(
            error instanceof Error
              ? error.message
              : "Something went wrong"
          );
        }
      } finally {
        if (!ignore) {
          setIsLoading(false);
        }
      }
    }

    fetchCustomers();

    return () => {
      ignore = true;
    };
  }, []);

  const activeCount = customers.filter(
    (customer) => customer.status === "Active"
  ).length;

  const inactiveCount = customers.length - activeCount;

  const summaryCards = [
    {
      title: "Total Customers",
      value: customers.length,
      icon: Users,
      color: "text-blue-500 dark:text-blue-400",
      iconBackground: "bg-blue-500/10",
    },
    {
      title: "Active Customers",
      value: activeCount,
      icon: UserCheck,
      color: "text-green-600 dark:text-green-400",
      iconBackground: "bg-green-500/10",
    },
    {
      title: "Inactive Customers",
      value: inactiveCount,
      icon: UserX,
      color: "text-red-500 dark:text-red-400",
      iconBackground: "bg-red-500/10",
    },
  ];

  return (
    <div className="space-y-8">
      {/* Welcome Heading */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">
          Dashboard Overview
        </h1>
        <p className="mt-2 text-muted-foreground">
          Check out what is happening with your customers.
        </p>
      </div>

      {/* Error Message */}
      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-600 dark:text-red-400">
          {error}
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {summaryCards.map((card) => {
          const Icon = card.icon;

          return (
            <div
              key={card.title}
              className="rounded-xl border border-border bg-card p-5 text-card-foreground shadow-sm transition-colors"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-muted-foreground">
                  {card.title}
                </p>

                <div className={`rounded-lg p-2.5 ${card.iconBackground}`}>
                  <Icon className={card.color} size={21} />
                </div>
              </div>

              <h2 className="mt-4 text-3xl font-bold">
                {isLoading ? "..." : card.value}
              </h2>
            </div>
          );
        })}
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="mb-4 text-xl font-semibold">
          Quick Actions
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Link
            href="/dashboard/customers"
            className="flex items-center justify-between gap-4 rounded-xl border border-border bg-card p-5 text-card-foreground shadow-sm transition hover:border-blue-500/50 hover:bg-accent"
          >
            <div className="flex items-center gap-4">
              <div className="rounded-lg bg-blue-500/10 p-3">
                <UserPlus className="text-blue-500 dark:text-blue-400" size={22} />
              </div>

              <div>
                <p className="font-semibold">Manage Customers</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Add, edit and manage your customers
                </p>
              </div>
            </div>

            <ArrowRight size={18} className="shrink-0 text-muted-foreground" />
          </Link>

          <Link
            href="/dashboard/analytics"
            className="flex items-center justify-between gap-4 rounded-xl border border-border bg-card p-5 text-card-foreground shadow-sm transition hover:border-blue-500/50 hover:bg-accent"
          >
            <div className="flex items-center gap-4">
              <div className="rounded-lg bg-purple-500/10 p-3">
                <Building2 className="text-purple-500 dark:text-purple-400" size={22} />
              </div>

              <div>
                <p className="font-semibold">View Analytics</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Explore your customer insights
                </p>
              </div>
            </div>

            <ArrowRight size={18} className="shrink-0 text-muted-foreground" />
          </Link>
        </div>
      </div>

      {/* Recent Customers */}
      <div className="overflow-hidden rounded-xl border border-border bg-card text-card-foreground shadow-sm">
        <div className="flex items-center justify-between gap-3 border-b border-border p-5">
          <div>
            <h2 className="text-xl font-semibold">
              Recent Customers
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Your latest customer records
            </p>
          </div>

          <Link
            href="/dashboard/customers"
            className="flex items-center gap-2 text-sm font-medium text-blue-500 hover:text-blue-600 dark:text-blue-400 dark:hover:text-blue-300"
          >
            View All
            <ArrowRight size={16} />
          </Link>
        </div>

        {isLoading ? (
          <p className="p-6 text-center text-muted-foreground">
            Loading customers...
          </p>
        ) : error ? (
          <p className="p-6 text-center text-muted-foreground">
            Unable to load recent customers.
          </p>
        ) : customers.length === 0 ? (
          <div className="p-10 text-center">
            <Users
              size={32}
              className="mx-auto mb-3 text-muted-foreground"
            />

            <p className="font-medium">No customers yet</p>

            <p className="mt-1 text-sm text-muted-foreground">
              Add your first customer to get started.
            </p>

            <Link
              href="/dashboard/customers"
              className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-blue-500 hover:text-blue-600 dark:text-blue-400 dark:hover:text-blue-300"
            >
              <UserPlus size={16} />
              Add Customer
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {customers.slice(0, 5).map((customer) => (
              <div
                key={customer.id}
                className="flex flex-col justify-between gap-3 p-5 transition hover:bg-accent sm:flex-row sm:items-center"
              >
                <div>
                  <p className="font-medium">{customer.name}</p>

                  <p className="mt-1 text-sm text-muted-foreground">
                    {customer.email}
                  </p>

                  <p className="mt-1 text-xs text-muted-foreground">
                    {customer.company}
                  </p>
                </div>

                <span
                  className={`w-fit rounded-full px-3 py-1 text-xs font-medium ${
                    customer.status === "Active"
                      ? "bg-green-500/10 text-green-700 dark:text-green-400"
                      : "bg-red-500/10 text-red-700 dark:text-red-400"
                  }`}
                >
                  {customer.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
